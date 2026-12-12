import { ResumeButton } from "./resume-button";
import { SolarSystemCanvas } from "./canvas";
import { styles } from "../styles";
import { cn } from "../utils/lib";

// Hero
export const Hero = () => {
  return (
    <section className="relative w-full h-screen mx-auto touch-pan-y">
      <div
        className={cn(
          styles.paddingX,
          "absolute inset-0 top-30 max-w-7xl mx-auto flex flex-row items-start gap-5 z-10 pointer-events-auto md:pointer-events-none",
        )}
      >
        {/* Title */}
        <div className="flex flex-col justify-center items-center mt-5">
          <div className="w-5 h-5 rounded-full bg-[#915eff]" />
          <div className="w-1 sm:h-80 h-40 violet-gradient" />
        </div>

        {/* About Me */}
        <div className="pointer-events-auto">
          <h1 className={cn(styles.heroHeadText, "text-white")}>
            Hi, I'm <span className="text-[#915eff]">Kaustubh</span>
          </h1>
          <p className={cn(styles.heroSubText, "mt-2 text-white-100")}>
            I build scalable backends, event-driven{" "}
            <br className="sm:block hidden" />
            services and real-time APIs
          </p>
          {/* Kept as a smaller second line: the headline claim stays backend,
              while still showing the AI and frontend work. */}
          <p className="mt-3 max-w-xl text-[14px] leading-[22px] text-secondary sm:text-[16px] sm:leading-[26px]">
            Backend-focused, with AI/LLM features and React frontends in the
            mix.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <ResumeButton />
            <a
              href="#contact"
              className="inline-flex items-center gap-2 rounded-xl border border-secondary/30 px-5 py-3 text-[15px] font-medium text-secondary transition-colors duration-200 hover:border-[#915eff]/60 hover:text-white"
            >
              Get in touch
            </a>
          </div>
        </div>
      </div>

      {/* Live distributed-system model */}
      <SolarSystemCanvas />
    </section>
  );
};
