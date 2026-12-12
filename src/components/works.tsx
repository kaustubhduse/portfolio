import { Tilt } from "react-tilt";
import { motion } from "framer-motion";
import { Fragment, useEffect, useState } from "react";

import { github, preview } from "../assets";
import { PROJECTS } from "../constants";
import { SectionWrapper } from "../hoc";
import { styles } from "../styles";
import { cn } from "../utils/lib";
import { fadeIn, popIn, staggerContainer, textVariant } from "../utils/motion";

type ProjectCardProps = (typeof PROJECTS)[number] & {
  index: number;
  enableTilt: boolean;
};

/**
 * The banner used to be a generated image repeating the project's title,
 * subtitle and stack - all three already sit directly beneath it. Drawing the
 * data flow instead means the preview carries information the card does not
 * already have, and it stays crisp at any size because it is markup, not a
 * raster.
 */
const FlowArrow = () => (
  <svg
    width="15"
    height="8"
    viewBox="0 0 15 8"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <path
      d="M0 4h12M9.5 1 12.5 4 9.5 7"
      stroke="#915eff"
      strokeOpacity="0.75"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ArchitectureDiagram = ({ nodes }: { nodes: readonly string[] }) => (
  <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0a0718]">
    {/* Blueprint grid, kept faint so the nodes stay the only thing you read. */}
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        backgroundImage:
          "linear-gradient(rgba(145,94,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(145,94,255,0.07) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
    />
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          "radial-gradient(ellipse at 50% 45%, rgba(145,94,255,0.16) 0%, rgba(145,94,255,0) 65%)",
      }}
    />

    <div className="relative flex h-full flex-col p-3.5">
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-[#ff5f57]/70" />
        <span className="h-2 w-2 rounded-full bg-[#febc2e]/70" />
        <span className="h-2 w-2 rounded-full bg-[#28c840]/70" />
        <span className="ml-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-secondary/70">
          data flow
        </span>
      </div>

      <div className="flex flex-1 flex-wrap content-center items-center justify-center gap-x-1.5 gap-y-2.5">
        {nodes.map((node, nodeIdx) => (
          <Fragment key={node}>
            {nodeIdx > 0 && <FlowArrow />}
            <span className="rounded-md border border-[#915eff]/30 bg-[#15112e]/90 px-2 py-1.5 text-center text-[10.5px] font-medium leading-tight text-white/90 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.8)] xs:px-2.5 xs:text-[11px]">
              {node}
            </span>
          </Fragment>
        ))}
      </div>
    </div>
  </div>
);

const cardClassName = "group bg-tertiary p-5 rounded-2xl sm:w-90 w-full";

// Project Card
const ProjectCard = ({
  index,
  name,
  description,
  tags,
  architecture,
  metrics,
  source_code_link,
  live_site_link,
  enableTilt,
}: ProjectCardProps) => {
  const content = (
    <>
      <div className="relative w-full h-57.5">
        {/* Work preview */}
        <ArchitectureDiagram nodes={architecture} />

        {/* Live Site */}
        <div className="absolute inset-0 flex justify-end m-3 transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
          {live_site_link && (
            <div
              onClick={() => window.open(live_site_link, "_blank", "noreferrer")}
              className="black-gradient w-10 h-10 rounded-full flex justify-center items-center cursor-pointer"
            >
              <img
                src={preview}
                alt="Live Site"
                title="Live Site"
                className="w-2/3 h-2/3 object-contain"
              />
            </div>
          )}

          {/* Github */}
          <div
            onClick={() =>
              window.open(source_code_link, "_blank", "noreferrer")
            }
            className={cn(
              "black-gradient w-10 h-10 rounded-full flex justify-center items-center cursor-pointer",
              live_site_link && "ml-2",
            )}
          >
            <img
              src={github}
              alt="Github"
              title="Github"
              className="w-1/2 h-1/2 object-contain"
            />
          </div>
        </div>
      </div>

      {/* Work Info */}
      <div className="mt-5">
        <h3 className="text-white font-bold text-[24px]">{name}</h3>
        <p className="mt-2 text-secondary text-[14px]">{description}</p>
      </div>

      {/* Impact */}
      <motion.div
        variants={staggerContainer(0.07, 0.15)}
        className="mt-4 flex flex-wrap gap-2"
      >
        {metrics.map((metric) => (
          <motion.span
            key={metric}
            variants={popIn()}
            className="rounded-full border border-[#915eff]/25 bg-[#915eff]/10 px-2.5 py-1 text-[11px] font-semibold leading-4 text-[#c9b6ff]"
          >
            {metric}
          </motion.span>
        ))}
      </motion.div>

      {/* Work Tag */}
      <motion.div
        variants={staggerContainer(0.03, 0.25)}
        className="mt-4 flex flex-wrap gap-x-2.5 gap-y-1"
      >
        {tags.map((tag, tagIdx) => (
          <motion.p
            key={`Tag-${tagIdx}`}
            variants={popIn()}
            className={cn(tag.color, "text-[13px] font-medium leading-6")}
          >
            #{tag.name}
          </motion.p>
        ))}
      </motion.div>
    </>
  );

  return (
    <motion.div variants={fadeIn("up", "spring", Math.min(index * 0.12, 0.6), 0.75)}>
      {enableTilt ? (
        <Tilt
          options={{
            max: 45,
            scale: 1,
            speed: 450,
            gyroscope: false,
          }}
          className={cardClassName}
        >
          {content}
        </Tilt>
      ) : (
        <div className={cardClassName}>{content}</div>
      )}
    </motion.div>
  );
};

// Works
export const Works = () => {
  const [enableTilt, setEnableTilt] = useState(
    () => window.matchMedia("(min-width: 768px)").matches,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const update = () => setEnableTilt(mediaQuery.matches);

    mediaQuery.addEventListener("change", update);
    return () => mediaQuery.removeEventListener("change", update);
  }, []);

  return (
    <SectionWrapper idName="projects">
      <>
        {/* Title */}
        <motion.div variants={textVariant()}>
          <p className={styles.sectionSubText}>My Work</p>
          <h2 className={styles.sectionHeadText}>Projects.</h2>
        </motion.div>

        {/* About */}
        <div className="w-full flex">
          <motion.p
            variants={fadeIn(undefined, undefined, 0.1, 1)}
            className="mt-3 text-secondary text-[17px] max-w-3xl leading-7.5"
          >
            These are the projects I keep coming back to — backend-heavy
            systems where the interesting part was concurrency, messaging or
            retrieval rather than the UI. Each one links to its repository, and
            to a live deployment where there is one.
          </motion.p>
        </div>

        {/* Project Card */}
        <div className="mt-14 flex flex-wrap justify-center gap-7 sm:mt-20 sm:justify-start">
          {PROJECTS.map((project, i) => (
            <ProjectCard
              key={`project-${i}`}
              index={i}
              enableTilt={enableTilt}
              {...project}
            />
          ))}
        </div>
      </>
    </SectionWrapper>
  );
};
