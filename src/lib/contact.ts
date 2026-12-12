export const CONTACT_RECAPTCHA_ACTION = "contact";

/**
 * True when an env var holds a real value rather than a leftover placeholder.
 *
 * The shipped .env.example uses runs of "X" and "re_xxxx..." as stand-ins. Sent
 * to Google or Resend verbatim those produce opaque failures ("Invalid site
 * key"), so treat them as "not configured" and degrade cleanly instead.
 */
export const isConfiguredValue = (value?: string | null): boolean => {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return false;
  if (/^x+$/i.test(trimmed)) return false;
  if (/^re_x+$/i.test(trimmed)) return false;
  if (/^(your|example|changeme)\b/i.test(trimmed)) return false;
  if (trimmed.includes("example.com")) return false;
  return true;
};

export const CONTACT_OWNER_NAME = "Kaustubh Duse";

/** Every contact submission lands here unless CONTACT_TO_EMAIL overrides it. */
export const CONTACT_EMAIL_FALLBACK = "kaustubhduse2004@gmail.com";

export const EMAIL_REGEX =
  /^(([^<>()[\]\\.,;:\s@\"]+(\.[^<>()[\]\\.,;:\s@\"]+)*)|(\".+\"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

export type ContactFormFields = {
  name: string;
  email: string;
  message: string;
};

export type ContactFormError =
  | "Invalid Name"
  | "Invalid E-mail"
  | "Invalid Message";

export const isValidContactName = (name: string): boolean => {
  const trimmed = name.trim();
  return trimmed.length >= 3 && trimmed.length <= 200;
};

export const isValidContactEmail = (email: string): boolean => {
  const trimmed = email.trim();
  return trimmed.length <= 100 && Boolean(trimmed.toLowerCase().match(EMAIL_REGEX));
};

export const isValidContactMessage = (message: string): boolean => {
  const trimmed = message.trim();
  return trimmed.length >= 5 && trimmed.length <= 500;
};

export const validateContactForm = ({
  name,
  email,
  message,
}: ContactFormFields): ContactFormError | null => {
  if (!isValidContactName(name)) {
    return "Invalid Name";
  }

  if (!isValidContactEmail(email)) {
    return "Invalid E-mail";
  }

  if (!isValidContactMessage(message)) {
    return "Invalid Message";
  }

  return null;
};
