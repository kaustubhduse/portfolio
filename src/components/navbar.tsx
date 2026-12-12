import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

import { logo, menu, close } from "../assets";
import { NAV_LINKS } from "../constants";
import { styles } from "../styles";
import { cn } from "../utils/lib";

// Navbar
export const Navbar = () => {
  // state variables
  const [active, setActive] = useState("");
  const [toggle, setToggle] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(false);

  /**
   * `active` used to update only when a link was clicked, so scrolling the
   * page by hand left the nav pointing at the wrong section - or at nothing.
   * It now follows the scroll position.
   *
   * Sections are found through their hash anchor's parent, because the id
   * lives on the offset span that SectionWrapper renders, not on the section.
   */
  useEffect(() => {
    const ids = NAV_LINKS.filter((link) => !link.link).map((link) => link.id);
    let frame = 0;

    const read = () => {
      frame = 0;
      setIsAtBottom(window.scrollY > 10);

      // A section counts as current once it crosses the upper third of the
      // viewport, which is roughly where the eye sits while reading.
      const line = window.innerHeight * 0.35;
      let current = "";

      for (const id of ids) {
        const section = document.getElementById(id)?.parentElement;
        if (!section) continue;

        const { top, bottom } = section.getBoundingClientRect();
        if (top <= line && bottom > line) {
          current = id;
          break;
        }
      }

      setActive(current);
    };

    // Coalesce to one read per frame: scroll fires far faster than paint.
    const handleScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(read);
    };

    read();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        styles.paddingX,
        "w-full flex items-center py-5 fixed top-0 z-20 transition-colors duration-300",
        isAtBottom
          ? "bg-primary/80 backdrop-blur-md shadow-lg shadow-black/30"
          : "bg-primary",
      )}
    >
      <div className="w-full flex justify-between items-center max-w-7xl mx-auto">
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2"
          onClick={() => {
            setActive("");
            window.scrollTo(0, 0);
          }}
        >
          <img src={logo} alt="Logo" className="w-9 h-9 object-contain" />
          <p className="text-white text-[18px] font-bold cursor-pointer flex">
            Kaustubh&nbsp;
            <span className="sm:block hidden">| Backend Developer</span>
          </p>
        </Link>

        {/* Nav Links (Desktop) */}
        <ul className="list-none hidden sm:flex flex-row items-center gap-10">
          {NAV_LINKS.map((link) => (
            <li
              key={link.id}
              className={cn(
                active === link.id ? "text-white" : "text-secondary",
                "relative hover:text-white text-[18px] font-medium cursor-pointer transition-colors duration-200",
              )}
            >
              {link.link ? (
                <a href={link.link} target="_blank" rel="noreferrer noopener">
                  {link.title}
                </a>
              ) : (
                <a href={`#${link.id}`}>{link.title}</a>
              )}

              {/* layoutId lets framer move one underline between links
                  instead of cross-fading five separate ones. */}
              {active === link.id && (
                <motion.span
                  layoutId="nav-underline"
                  className="absolute -bottom-1.5 left-0 h-0.5 w-full rounded-full bg-[#915eff]"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </li>
          ))}
        </ul>

        {/* Hamburger Menu (Mobile) */}
        <div className="sm:hidden flex flex-1 justify-end items-center">
          <img
            src={toggle ? close : menu}
            alt="Menu"
            className="w-7 h-7 object-contain cursor-pointer"
            onClick={() => setToggle(!toggle)}
          />

          <div
            className={cn(
              !toggle ? "hidden" : "flex",
              "p-6 black-gradient absolute top-20 right-0 mx-4 my-2 min-w-35 z-10 rounded-xl",
            )}
          >
            {/* Nav Links (Mobile) */}
            <ul className="list-none flex justify-end items-start flex-col gap-4">
              {NAV_LINKS.map((link) => (
                <li
                  key={link.id}
                  className={cn(
                    active === link.id ? "text-white" : "text-secondary",
                    "font-poppins font-medium cursor-pointer text-[16px] transition-colors duration-200",
                  )}
                  onClick={() => !link.link && setToggle(false)}
                >
                  {link.link ? (
                    <a
                      href={link.link}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      {link.title}
                    </a>
                  ) : (
                    <a href={`#${link.id}`}>{link.title}</a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </motion.nav>
  );
};
