// Contains constant data for using in website
// ! Don't remove anything from here if not sure

import {
  aiService,
  backendService,
  cloudService,
  databaseService,
  distributedService,
  frontendService,
  amazonwebservices,
  docker,
  express,
  git,
  javascript,
  jenkins,
  kubernetes,
  mongodb,
  mysql,
  nextjs,
  nodejs,
  postgresql,
  rabbitmq,
  reactjs,
  redis,
  socketio,
  typescript,
  wiingy,
  linkedin,
  github,
} from "../assets";

// Personal details
export const PERSONAL = {
  firstName: "Kaustubh",
  fullName: "Kaustubh Duse",
  role: "Backend Developer",
  email: "kaustubhduse2004@gmail.com",
  /** Served straight from /public, so the link works in dev and production. */
  resume: "/Kaustubh_Duse_Resume.pdf",
  resumeFileName: "Kaustubh_Duse_Resume.pdf",
} as const;

// Navbar Links
export const NAV_LINKS = [
  {
    id: "about",
    title: "About",
    link: null,
  },
  {
    id: "work",
    title: "Work",
    link: null,
  },
  {
    id: "projects",
    title: "Projects",
    link: null,
  },
  {
    id: "contact",
    title: "Contact",
    link: null,
  },
  {
    id: "linkedin",
    title: "LinkedIn",
    link: "https://www.linkedin.com/in/kaustubhduse",
  },
  {
    id: "github",
    title: "GitHub",
    link: "https://github.com/kaustubhduse",
  },
] as const;

// Services
export const SERVICES = [
  {
    title: "Backend Development",
    icon: backendService,
  },
  {
    title: "Distributed Systems",
    icon: distributedService,
  },
  {
    title: "Cloud & DevOps",
    icon: cloudService,
  },
  {
    title: "AI / LLM Integration",
    icon: aiService,
  },
  {
    title: "Database & Caching",
    icon: databaseService,
  },
  {
    title: "Frontend Development",
    icon: frontendService,
  },
] as const;

// Technologies, grouped so the stack reads as three decisions rather than
// seventeen logos. Order inside a group runs most-used first.
export const TECH_GROUPS = [
  {
    title: "Languages & Frameworks",
    blurb: "What I write services and interfaces in.",
    items: [
      { name: "TypeScript", icon: typescript },
      { name: "JavaScript", icon: javascript },
      { name: "Node.js", icon: nodejs },
      { name: "Express", icon: express },
      { name: "React", icon: reactjs },
      { name: "Next.js", icon: nextjs },
    ],
  },
  {
    title: "Databases & Brokers",
    blurb: "Where state lives and how work moves between services.",
    items: [
      { name: "PostgreSQL", icon: postgresql },
      { name: "MySQL", icon: mysql },
      { name: "MongoDB", icon: mongodb },
      { name: "Redis", icon: redis },
      { name: "RabbitMQ", icon: rabbitmq },
      { name: "Socket.IO", icon: socketio },
    ],
  },
  {
    title: "Cloud & DevOps",
    blurb: "How it ships and stays up.",
    items: [
      { name: "AWS", icon: amazonwebservices },
      { name: "Docker", icon: docker },
      { name: "Kubernetes", icon: kubernetes },
      { name: "Jenkins", icon: jenkins },
      { name: "Git", icon: git },
    ],
  },
] as const;

// Experiences
export const EXPERIENCES = [
  {
    title: "Backend Developer",
    company_name: "Wiingy",
    icon: wiingy,
    iconBg: "#1d1836",
    date: "Jul 2026 - Present",
    points: [
      "Integrated Google Meet API, Google Workspace Events API and Google Cloud Pub/Sub to process 1K+ meeting events per day in real time, tracking attendance, join times and session durations.",
      "Enabled real-time tutor payout calculation using event-driven meeting webhooks, replacing audit-log polling and cutting payout data delay from 2 hours to near real time.",
      "Redesigned the home-page recommendation engine for personalized student feeds, and built a trial-offer popup system triggered by browsing activity and interests.",
      "Introduced a new student lifecycle stage and internal CRM tooling for the sales and operations teams.",
    ],
  },
  {
    title: "Backend Developer Intern",
    company_name: "Wiingy",
    icon: wiingy,
    iconBg: "#1d1836",
    date: "Feb 2026 - Jun 2026",
    points: [
      "Developed and maintained the Demo Allocation Algorithm, implementing tutor-assignment logic with TypeScript, Redis, MySQL and BullMQ, reducing manual effort by 90%.",
      "Designed the Impression Tracking System using Redis Streams from scratch, enabling product analytics and measurement of AI feature adoption.",
      "Redesigned the Event Scheduler so product notifications were delivered at the intended local time for each user.",
    ],
  },
] as const;

// Projects
export const PROJECTS = [
  {
    name: "SportSync Event Platform",
    description:
      "Five decoupled microservices (Auth, User, Events, Auction, Live Score) deployed on AWS EKS. Concurrent bidding is race-free thanks to an atomic Redis + Lua compare-and-set, with live updates over Socket.IO and async participant sync over RabbitMQ.",
    tags: [
      {
        name: "microservices",
        color: "blue-text-gradient",
      },
      {
        name: "kubernetes",
        color: "green-text-gradient",
      },
      {
        name: "aws-eks",
        color: "pink-text-gradient",
      },
      {
        name: "redis-lua",
        color: "orange-text-gradient",
      },
      {
        name: "rabbitmq",
        color: "violet-text-gradient",
      },
      {
        name: "socketio",
        color: "blue-text-gradient",
      },
      {
        name: "nodejs",
        color: "green-text-gradient",
      },
      {
        name: "express",
        color: "pink-text-gradient",
      },
      {
        name: "postgresql",
        color: "orange-text-gradient",
      },
      {
        name: "docker",
        color: "violet-text-gradient",
      },
      {
        name: "jenkins",
        color: "blue-text-gradient",
      },
      {
        name: "argocd",
        color: "green-text-gradient",
      },
      {
        name: "prometheus",
        color: "pink-text-gradient",
      },
      {
        name: "grafana",
        color: "orange-text-gradient",
      },
    ],
    /** Nodes of the data-flow diagram drawn on the card. */
    architecture: ["Client", "API Gateway", "Redis + Lua", "RabbitMQ", "Socket.IO"],
    metrics: ["5 microservices", "Race-free bidding", "AWS EKS"],
    source_code_link: "https://github.com/kaustubhduse/SportSync",
    live_site_link: "https://sportsync-engineering.vercel.app",
  },
  {
    name: "Medical Report Intelligence",
    description:
      "A RAG-based medical chatbot built with LangChain and Mixtral 8x7B that summarizes patient reports and answers questions about them in natural language. Report text is extracted with PyPDF2 and indexed in FAISS, reaching ~92% health-metric extraction accuracy on a 20-report test set.",
    tags: [
      {
        name: "rag",
        color: "blue-text-gradient",
      },
      {
        name: "langchain",
        color: "green-text-gradient",
      },
      {
        name: "faiss",
        color: "pink-text-gradient",
      },
      {
        name: "nodejs",
        color: "orange-text-gradient",
      },
      {
        name: "reactjs",
        color: "violet-text-gradient",
      },
      {
        name: "mongodb",
        color: "blue-text-gradient",
      },
      {
        name: "pypdf2",
        color: "green-text-gradient",
      },
      {
        name: "streamlit",
        color: "pink-text-gradient",
      },
    ],
    /** Nodes of the data-flow diagram drawn on the card. */
    architecture: ["PDF", "PyPDF2", "FAISS", "LangChain", "Answer"],
    metrics: ["~92% extraction accuracy", "20-report test set"],
    source_code_link: "https://github.com/kaustubhduse/Medical-Report-Analyzer",
    live_site_link: null,
  },
  {
    name: "SAP O2C Graph Chat",
    description:
      "A conversational interface over SAP order-to-cash data. Business questions are answered by traversing a graph representation of the process instead of hand-written SQL, so users can explore orders, deliveries and invoices in plain language.",
    tags: [
      {
        name: "llm",
        color: "blue-text-gradient",
      },
      {
        name: "knowledge-graph",
        color: "green-text-gradient",
      },
      {
        name: "python",
        color: "pink-text-gradient",
      },
      {
        name: "graph-traversal",
        color: "orange-text-gradient",
      },
      {
        name: "order-to-cash",
        color: "violet-text-gradient",
      },
      {
        name: "vercel",
        color: "blue-text-gradient",
      },
    ],
    /** Nodes of the data-flow diagram drawn on the card. */
    architecture: ["Question", "LLM", "Knowledge graph", "Traversal", "Answer"],
    metrics: ["No hand-written SQL", "Plain-language queries"],
    source_code_link: "https://github.com/kaustubhduse/sap-o2c-graph-chat",
    live_site_link: "https://sap-o2c-graph-chat.vercel.app",
  },
  {
    name: "AI Voice Tutor",
    description:
      "A voice-first tutoring app with a Node.js backend and a separate React frontend. Students speak their questions and get spoken explanations back, with the session state and transcripts handled server-side.",
    tags: [
      {
        name: "realtime-voice",
        color: "blue-text-gradient",
      },
      {
        name: "nodejs",
        color: "green-text-gradient",
      },
      {
        name: "speech-to-text",
        color: "pink-text-gradient",
      },
      {
        name: "reactjs",
        color: "orange-text-gradient",
      },
      {
        name: "rest-api",
        color: "violet-text-gradient",
      },
      {
        name: "javascript",
        color: "blue-text-gradient",
      },
      {
        name: "vercel",
        color: "green-text-gradient",
      },
    ],
    /** Nodes of the data-flow diagram drawn on the card. */
    architecture: ["Mic", "Speech-to-text", "Tutor API", "Spoken reply"],
    metrics: ["Voice in, voice out", "Server-side session state"],
    source_code_link: "https://github.com/kaustubhduse/AI-Voice-Tutor-Backend",
    live_site_link: "https://ai-voice-tutor-frontend.vercel.app",
  },
  {
    name: "Loan Eligibility Engine",
    description:
      "A rules-driven engine that scores loan applications against configurable eligibility criteria, so the policy lives in data rather than in branching code and can be changed without a redeploy.",
    tags: [
      {
        name: "rules-engine",
        color: "blue-text-gradient",
      },
      {
        name: "python",
        color: "green-text-gradient",
      },
      {
        name: "data-pipeline",
        color: "pink-text-gradient",
      },
      {
        name: "eligibility-scoring",
        color: "orange-text-gradient",
      },
      {
        name: "automation",
        color: "violet-text-gradient",
      },
    ],
    /** Nodes of the data-flow diagram drawn on the card. */
    architecture: ["Applications", "Rules engine", "Eligibility score", "Decision"],
    metrics: ["Policy lives in data", "No redeploy to change rules"],
    source_code_link: "https://github.com/kaustubhduse/Loan-eligibility-engine",
    live_site_link: null,
  },
] as const;

export const SOCIALS = [
  {
    name: "Linkedin",
    icon: linkedin,
    link: "https://www.linkedin.com/in/kaustubhduse",
  },
  {
    name: "GitHub",
    icon: github,
    link: "https://github.com/kaustubhduse",
  },
] as const;
