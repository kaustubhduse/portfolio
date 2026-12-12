import { Tilt } from "react-tilt";
import { motion } from "framer-motion";

import { SERVICES } from "../constants";
import { SectionWrapper } from "../hoc";
import { styles } from "../styles";
import { fadeIn, textVariant } from "../utils/motion";

type ServiceCardProps = {
  index: number;
  title: string;
  icon: string;
};

// Service Card
const ServiceCard = ({ index, title, icon }: ServiceCardProps) => {
  return (
    <Tilt
      options={{
        max: 45,
        scale: 1,
        speed: 450,
        gyroscope: false,
      }}
      className="w-full"
    >
      <motion.div
        // 0.5s of stagger per card was fine for 4; with 6 the last one arrived
        // nearly three seconds late, so the step is tighter and capped.
        variants={fadeIn("right", "spring", Math.min(index * 0.15, 0.75), 0.75)}
        className="group w-full green-pink-gradient p-[1px] rounded-[20px] shadow-card"
      >
        <div className="relative isolate flex min-h-[142px] flex-col items-center justify-center gap-3 overflow-hidden rounded-[20px] bg-tertiary px-3 py-5 sm:min-h-[220px] sm:gap-5 sm:px-6 lg:min-h-[280px] lg:justify-evenly lg:gap-0 lg:px-8">
          {/* Purple bloom, lit on hover. -z-10 keeps it under the icon and
              label; pointer-events-none keeps it out of the hover test. */}
          <span
            aria-hidden
            className="pointer-events-none absolute -z-10 left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 blur-[2px] transition-opacity duration-500 group-hover:opacity-100"
            style={{
              background:
                "radial-gradient(circle, rgba(145,94,255,0.26) 0%, rgba(145,94,255,0.10) 42%, rgba(145,94,255,0) 70%)",
            }}
          />
          <img
            src={icon}
            alt=""
            className="h-11 w-11 object-contain transition-transform duration-300 group-hover:scale-110 sm:h-14 sm:w-14 lg:h-16 lg:w-16"
          />
          <h3 className="text-center text-[13px] font-bold leading-tight text-white sm:text-[17px] lg:text-[20px]">
            {title}
          </h3>
        </div>
      </motion.div>
    </Tilt>
  );
};

// About
export const About = () => {
  return (
    <SectionWrapper idName="about">
      <>
        {/* Title */}
        <motion.div variants={textVariant()}>
          <p className={styles.sectionSubText}>Introduction</p>
          <h2 className={styles.sectionHeadText}>Overview.</h2>
        </motion.div>

        {/* Body */}
        <motion.p
          variants={fadeIn(undefined, undefined, 0.1, 1)}
          className="mt-4 max-w-3xl text-[15px] leading-[26px] text-secondary sm:text-[17px] sm:leading-[30px]"
        >
          I'm a Backend Developer at Wiingy with 1+ years of industry
          experience, and a Computer Science degree from IIIT Vadodara. I work
          mostly in TypeScript and Node.js,
          building event-driven services, real-time APIs and the queueing,
          caching and scheduling layers that keep them fast under load — Redis,
          BullMQ, RabbitMQ, MySQL and PostgreSQL. I've shipped production systems
          that process thousands of meeting events a day, and I'm comfortable
          taking a service all the way to AWS EKS with Docker, Kubernetes and a
          Jenkins/ArgoCD pipeline behind it. I also work either side of the
          API — RAG and LLM features with LangChain, and React/Next.js
          frontends — so I can take a feature from schema to screen on my own.
          Backend is where I go deepest, but I'm not handing off at the
          boundary. Let's build something that holds up in production.
        </motion.p>

        {/* Service Card */}
        <div className="mt-10 grid grid-cols-2 gap-4 sm:mt-14 sm:gap-6 lg:mt-20 lg:grid-cols-3 lg:gap-10">
          {SERVICES.map((service, i) => (
            <ServiceCard key={service.title} index={i} {...service} />
          ))}
        </div>
      </>
    </SectionWrapper>
  );
};
