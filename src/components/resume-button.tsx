import { PERSONAL } from "../constants";
import { cn } from "../utils/lib";

const DownloadIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M12 3v12" />
    <path d="m7 10 5 5 5-5" />
    <path d="M5 21h14" />
  </svg>
);

type ResumeButtonProps = {
  /** solid = primary call to action, ghost = quieter nav/footer treatment. */
  variant?: "solid" | "ghost";
  className?: string;
};

export const ResumeButton = ({
  variant = "solid",
  className,
}: ResumeButtonProps) => (
  <a
    href={PERSONAL.resume}
    download={PERSONAL.resumeFileName}
    // Opens in a new tab for anyone whose browser previews PDFs instead.
    target="_blank"
    rel="noreferrer noopener"
    title={`Download ${PERSONAL.fullName}'s resume (PDF)`}
    className={cn(
      "group inline-flex items-center gap-2 rounded-xl font-medium transition-all duration-200 outline-hidden focus-visible:ring-2 focus-visible:ring-[#915eff] focus-visible:ring-offset-2 focus-visible:ring-offset-primary",
      variant === "solid"
        ? "bg-[#915eff] text-white px-5 py-2.5 text-[14px] sm:px-6 sm:py-3 sm:text-[15px] shadow-lg shadow-[#915eff]/25 hover:bg-[#a078ff] hover:shadow-[#915eff]/40 hover:-translate-y-0.5 active:translate-y-0"
        : "border border-secondary/30 text-secondary px-4 py-2 text-[14px] hover:border-[#915eff]/60 hover:text-white",
      className,
    )}
  >
    <DownloadIcon className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-y-0.5" />
    {/* "Download Resume" plus "Get in touch" overflow a 375px row and wrap to
        two lines, which pushed the hero copy down into the canvas band. */}
    <span className="xs:hidden">Resume</span>
    <span className="hidden xs:inline">Download Resume</span>
  </a>
);
