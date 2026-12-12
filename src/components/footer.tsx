import { motion } from "framer-motion";
import { Link } from "react-router-dom";

import { SOCIALS } from "../constants";
import { ResumeButton } from "./resume-button";
import { styles } from "../styles";
import { cn } from "../utils/lib";
import { revealUp, staggerContainer } from "../utils/motion";

// Footer
const Footer = () => {
  return (
    <motion.nav
      variants={staggerContainer(0.08)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.4 }}
      className={cn(
        styles.paddingX,
        "w-full flex items-center py-8 bg-primary border-t border-t-secondary/5"
      )}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-6 text-center sm:flex-row sm:justify-between sm:gap-8 sm:text-left">
        <motion.p
          variants={revealUp()}
          className="order-2 text-[13px] font-bold text-white sm:order-1 sm:text-base"
        >
          &copy; Kaustubh Duse {new Date().getFullYear()}. All rights
          reserved.
        </motion.p>

        <motion.div
          variants={revealUp()}
          className="order-1 flex flex-wrap items-center justify-center gap-5 sm:order-2 sm:gap-8"
        >
          <ResumeButton variant="ghost" />

          {/* Socials */}
          <ul className="flex list-none flex-row gap-6 sm:gap-8">
            {SOCIALS.map((social) => (
              <li
                key={social.name}
                className="text-secondary font-poppins font-medium cursor-pointer text-[16px] opacity-80 transition-all duration-200 hover:-translate-y-0.5 hover:opacity-100"
              >
                <Link to={social.link} target="_blank" rel="noreferrer noopener">
                  <img src={social.icon} alt={social.name} className="h-6 w-6" />
                </Link>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </motion.nav>
  );
};

export default Footer;
