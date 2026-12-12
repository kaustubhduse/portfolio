import type { Config } from "@netlify/functions";
import { Resend } from "resend";

import {
  CONTACT_EMAIL_FALLBACK,
  CONTACT_OWNER_NAME,
  CONTACT_RECAPTCHA_ACTION,
  isConfiguredValue,
  validateContactForm,
} from "../../src/lib/contact";

type RecaptchaVerifyResponse = {
  success: boolean;
  score?: number;
  action?: string;
  "error-codes"?: string[];
};

type ContactRequestBody = {
  name?: unknown;
  email?: unknown;
  message?: unknown;
  recaptchaToken?: unknown;
};

const json = (body: unknown, status = 200) => Response.json(body, { status });

/** Form input is untrusted; never drop it into an email body raw. */
const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getClientIp = (request: Request): string | undefined => {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim();
  }

  return (
    request.headers.get("x-nf-client-connection-ip") ??
    request.headers.get("x-real-ip") ??
    undefined
  );
};

const verifyRecaptcha = async (
  token: string,
  remoteIp?: string,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> => {
  const secret = process.env.RECAPTCHA_SECRET_KEY as string;
  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);

  let data: RecaptchaVerifyResponse;
  try {
    const response = await fetch(
      "https://www.google.com/recaptcha/api/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      },
    );
    data = (await response.json()) as RecaptchaVerifyResponse;
  } catch (error) {
    console.error("reCAPTCHA verification request failed:", error);
    return {
      ok: false,
      status: 502,
      error: "Unable to verify reCAPTCHA. Please try again.",
    };
  }

  const minScore = Number(process.env.RECAPTCHA_MIN_SCORE ?? "0.5");
  const score = data.score ?? 0;

  if (
    !data.success ||
    data.action !== CONTACT_RECAPTCHA_ACTION ||
    Number.isNaN(minScore) ||
    score < minScore
  ) {
    console.error("reCAPTCHA verification failed:", {
      success: data.success,
      action: data.action,
      errorCodes: data["error-codes"],
    });
    return {
      ok: false,
      status: 403,
      error: "reCAPTCHA verification failed. Please try again.",
    };
  }

  return { ok: true };
};

/* -------------------------------------------------------------------------- */
/*  Email bodies                                                               */
/* -------------------------------------------------------------------------- */

const BG = "#0f0c1d";
const CARD = "#171331";
const TEXT = "#ece9f6";
const MUTED = "#a9a2c8";
const ACCENT = "#915eff";

const shell = (inner: string) => `
<div style="margin:0;padding:32px 16px;background:${BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:${CARD};border-radius:16px;padding:32px;color:${TEXT};">
    ${inner}
  </div>
</div>`;

const ownerEmailHtml = (name: string, email: string, message: string) =>
  shell(`
    <p style="margin:0 0 4px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:${ACCENT};">Portfolio contact form</p>
    <h1 style="margin:0 0 24px;font-size:22px;font-weight:700;color:${TEXT};">New message from ${escapeHtml(name)}</h1>

    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr>
        <td style="padding:8px 0;color:${MUTED};width:80px;">Name</td>
        <td style="padding:8px 0;color:${TEXT};">${escapeHtml(name)}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:${MUTED};">Email</td>
        <td style="padding:8px 0;"><a href="mailto:${escapeHtml(email)}" style="color:${ACCENT};">${escapeHtml(email)}</a></td>
      </tr>
    </table>

    <div style="margin:24px 0 0;padding:18px;background:${BG};border-left:3px solid ${ACCENT};border-radius:8px;">
      <p style="margin:0;font-size:15px;line-height:1.6;color:${TEXT};white-space:pre-wrap;">${escapeHtml(message)}</p>
    </div>

    <p style="margin:24px 0 0;font-size:12px;color:${MUTED};">Reply directly to this email to answer ${escapeHtml(name)}.</p>
  `);

const visitorEmailHtml = (name: string, message: string) =>
  shell(`
    <h1 style="margin:0 0 16px;font-size:22px;font-weight:700;color:${TEXT};">Thanks for reaching out, ${escapeHtml(name)}</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:${MUTED};">
      Your message landed safely and I'll get back to you shortly.
    </p>

    <div style="margin:0 0 24px;padding:18px;background:${BG};border-left:3px solid ${ACCENT};border-radius:8px;">
      <p style="margin:0 0 6px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${ACCENT};">What you sent</p>
      <p style="margin:0;font-size:15px;line-height:1.6;color:${TEXT};white-space:pre-wrap;">${escapeHtml(message)}</p>
    </div>

    <p style="margin:0;font-size:15px;color:${TEXT};">
      — ${CONTACT_OWNER_NAME}<br />
      <span style="color:${MUTED};font-size:13px;">Backend Developer</span>
    </p>
  `);

/* -------------------------------------------------------------------------- */
/*  Handler                                                                    */
/* -------------------------------------------------------------------------- */

export default async (request: Request) => {
  let payload: ContactRequestBody;
  try {
    payload = (await request.json()) as ContactRequestBody;
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const name = typeof payload.name === "string" ? payload.name : "";
  const email = typeof payload.email === "string" ? payload.email : "";
  const message = typeof payload.message === "string" ? payload.message : "";
  const recaptchaToken =
    typeof payload.recaptchaToken === "string" ? payload.recaptchaToken : "";

  const validationError = validateContactForm({ name, email, message });
  if (validationError) {
    return json({ error: validationError }, 400);
  }

  // Spam protection is enforced only when a real secret is present. With the
  // placeholder still in .env the form stays usable rather than failing shut.
  const recaptchaEnabled = isConfiguredValue(process.env.RECAPTCHA_SECRET_KEY);

  if (recaptchaEnabled) {
    if (!recaptchaToken) {
      return json({ error: "reCAPTCHA token is missing." }, 400);
    }

    const recaptchaResult = await verifyRecaptcha(
      recaptchaToken,
      getClientIp(request),
    );
    if (!recaptchaResult.ok) {
      return json({ error: recaptchaResult.error }, recaptchaResult.status);
    }
  } else {
    console.warn(
      "RECAPTCHA_SECRET_KEY is not configured - accepting the submission without spam protection.",
    );
  }

  const apiKey = process.env.RESEND_API_KEY;

  // Where the message lands. The fallback is the owner's address, so a missing
  // env var can never silently send the mail somewhere else.
  const ownerEmail = process.env.CONTACT_TO_EMAIL || CONTACT_EMAIL_FALLBACK;

  // Resend's shared sender works with no domain setup, but it can only deliver
  // to the address that owns the Resend account.
  const from =
    process.env.RESEND_FROM_EMAIL ||
    `${CONTACT_OWNER_NAME} <onboarding@resend.dev>`;

  if (!isConfiguredValue(apiKey)) {
    console.error(
      "RESEND_API_KEY is missing or still the placeholder - add a real key from https://resend.com/api-keys",
    );
    return json(
      { error: "Email is not set up yet. Please reach out on LinkedIn or GitHub." },
      503,
    );
  }

  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  const trimmedMessage = message.trim();

  const resend = new Resend(apiKey as string);

  // 1. The message itself. This one must succeed.
  try {
    const { error } = await resend.emails.send({
      from,
      to: ownerEmail,
      replyTo: trimmedEmail,
      subject: `New portfolio message from ${trimmedName}`,
      html: ownerEmailHtml(trimmedName, trimmedEmail, trimmedMessage),
      text: `New portfolio message\n\nName: ${trimmedName}\nEmail: ${trimmedEmail}\n\n${trimmedMessage}`,
    });

    if (error) {
      console.error("Resend send failed:", error);
      return json({ error: "Failed to send message. Please try again." }, 502);
    }
  } catch (error) {
    console.error("Unexpected error while sending email:", error);
    return json({ error: "Failed to send message. Please try again." }, 500);
  }

  // 2. Courtesy auto-reply to the visitor. Opt-in, because the shared Resend
  //    sender cannot deliver to arbitrary addresses - and a failure here must
  //    never make a delivered message look like it failed.
  if (process.env.CONTACT_SEND_AUTOREPLY === "true") {
    try {
      const { error } = await resend.emails.send({
        from,
        to: trimmedEmail,
        replyTo: ownerEmail,
        subject: `Thanks for reaching out, ${trimmedName}`,
        html: visitorEmailHtml(trimmedName, trimmedMessage),
        text: `Thanks for reaching out, ${trimmedName}.\n\nYour message landed safely and I'll get back to you shortly.\n\nWhat you sent:\n${trimmedMessage}\n\n- ${CONTACT_OWNER_NAME}`,
      });

      if (error) console.error("Auto-reply failed (message still sent):", error);
    } catch (error) {
      console.error("Auto-reply threw (message still sent):", error);
    }
  }

  return json({ ok: true });
};

export const config: Config = {
  path: "/api/contact",
  method: "POST",
};
