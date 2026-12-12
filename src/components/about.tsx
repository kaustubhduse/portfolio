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
      }}
      className="w-full"
    >
      <motion.div
        variants={fadeIn("right", "spring", 0.5 * index, 0.75)}
        className="w-full green-pink-gradient p-[1px] rounded-[20px] shadow-card"
      >
        <div className="bg-tertiary rounded-[20px] py-5 px-12 min-h-[280px] flex justify-evenly items-center flex-col">
          <img src={icon} alt={title} className="w-16 h-16 object-contain" />
          <h3 className="text-white text-[20px] font-bold text-center">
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
          className="empty-4 text-secondary text-[17px] max-w-3xl leading-[30px]"
        >
          I'm a Backend Developer at Wiingy, with a Computer Science degree
          from IIIT Vadodara. I work mostly in TypeScript and Node.js,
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
        <div className="mt-20 grid grid-cols-1 gap-10 xs:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service, i) => (
            <ServiceCard key={service.title} index={i} {...service} />
          ))}
        </div>
      </>
    </SectionWrapper>
  );
};
