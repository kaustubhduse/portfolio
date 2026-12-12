import { motion } from "framer-motion";

import { ResumeButton } from "./resume-button";
import { SolarSystemCanvas } from "./canvas";
import { styles } from "../styles";
import { cn } from "../utils/lib";
import { revealUp, staggerContainer } from "../utils/motion";

// Hero
export const Hero = () => {
  return (
    // h-screen is 100vh, which on iOS and Android counts the space behind the
    // address bar - so the buttons sat below the fold until the bar hid
    // itself. svh is the small viewport: the part always actually visible.
    // min-h, not h, so the section can still grow if the copy wraps further.
    <section className="relative mx-auto min-h-svh w-full touch-pan-y sm:h-screen">
      <div
        className={cn(
          styles.paddingX,
          "absolute inset-0 top-24 sm:top-30 max-w-7xl mx-auto flex flex-row items-start gap-3 sm:gap-5 z-10 pointer-events-auto md:pointer-events-none",
        )}
      >
        {/* Title */}
        <div className="flex flex-col justify-center items-center mt-5">
          <motion.div
            className="w-5 h-5 rounded-full bg-[#915eff]"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 }}
          />
          <motion.div
            className="w-1 sm:h-80 h-40 violet-gradient origin-top"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
          />
        </div>

        {/* About Me */}
        <motion.div
          className="pointer-events-auto"
          variants={staggerContainer(0.12, 0.15)}
          initial="hidden"
          animate="show"
        >
          <motion.h1
            variants={revealUp(0, 24)}
            className={cn(styles.heroHeadText, "text-white")}
          >
            Hi, I'm <span className="text-[#915eff]">Kaustubh</span>
          </motion.h1>
          <motion.p
            variants={revealUp()}
            className={cn(styles.heroSubText, "mt-2 text-white-100")}
          >
            I build scalable backends, event-driven{" "}
            <br className="sm:block hidden" />
            services and real-time APIs
          </motion.p>
          {/* Kept as a smaller second line: the headline claim stays backend,
              while still showing the AI and frontend work. */}
          <motion.p
            variants={revealUp()}
            className="mt-3 max-w-xl text-[14px] leading-[22px] text-secondary sm:text-[16px] sm:leading-[26px]"
          >
            Backend-focused, with AI/LLM features and React frontends in the
            mix.
          </motion.p>

          <motion.div
            variants={revealUp()}
            className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-4"
          >
            <ResumeButton />
            <a
              href="#contact"
              className="inline-flex items-center gap-2 rounded-xl border border-secondary/30 px-4 py-2.5 text-[14px] font-medium text-secondary transition-colors duration-200 hover:border-[#915eff]/60 hover:text-white sm:px-5 sm:py-3 sm:text-[15px]"
            >
              Get in touch
            </a>
          </motion.div>
        </motion.div>
      </div>

      {/* Live distributed-system model */}
      <SolarSystemCanvas />
    </section>
  );
};
