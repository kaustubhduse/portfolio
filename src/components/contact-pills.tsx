import { motion } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";

import { PERSONAL, SOCIALS } from "../constants";
import { popIn, staggerContainer } from "../utils/motion";

/**
 * Quick paths out of the contact section for anyone who would rather not fill
 * in a form - which, for a recruiter working through twenty tabs, is most of
 * them.
 */

const PILL_CLASS =
  "group inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#100d25] px-3.5 py-2 text-[13px] font-medium text-secondary transition-all duration-200 hover:-translate-y-0.5 hover:border-[#915eff]/60 hover:text-white hover:shadow-[0_0_18px_-6px_rgba(145,94,255,0.7)] outline-hidden focus-visible:ring-2 focus-visible:ring-[#915eff]";

const CopyIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="h-3.5 w-3.5 opacity-70 transition-opacity group-hover:opacity-100"
  >
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const TickIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="h-3.5 w-3.5 text-[#915eff]"
  >
    <path d="m20 6-11 11-5-5" />
  </svg>
);

/**
 * navigator.clipboard is undefined outside a secure context, so a plain call
 * would throw on any http preview and the user would see nothing happen.
 */
const copyText = async (value: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }

    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
};

export const ContactPills = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyText(PERSONAL.email);

    if (!ok) {
      toast.error("Could not copy. Email: " + PERSONAL.email);
      return;
    }

    setCopied(true);
    toast.success("Email copied to clipboard.");
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      variants={staggerContainer(0.08, 0.1)}
      className="mt-6 flex max-w-full flex-wrap items-center gap-2"
    >
      <motion.button
        variants={popIn()}
        type="button"
        onClick={handleCopy}
        title={`Copy ${PERSONAL.email}`}
        aria-label={`Copy email address ${PERSONAL.email} to clipboard`}
        className={PILL_CLASS}
      >
        {copied ? <TickIcon /> : <CopyIcon />}
        <span className="max-w-[min(100%,13rem)] truncate sm:max-w-none">
          {PERSONAL.email}
        </span>
      </motion.button>

      {SOCIALS.map((social) => (
        <motion.a
          key={social.name}
          variants={popIn()}
          href={social.link}
          target="_blank"
          rel="noreferrer noopener"
          title={social.name}
          className={PILL_CLASS}
        >
          <img
            src={social.icon}
            alt=""
            className="h-4 w-4 object-contain opacity-80 transition-opacity group-hover:opacity-100"
          />
          {social.name}
        </motion.a>
      ))}
    </motion.div>
  );
};
