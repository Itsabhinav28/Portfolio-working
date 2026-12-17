export type Mission = {
  company: string;
  note?: string;
  role: string;
  dates: string;
  year: number;
  summary: string;
  /* [label, icon name in /public/ic] */
  stack: [string, string][];
  hue: string;
  logo: string;
  logoFull?: boolean;
  short: string;
};

/* Oldest first: the flight path on the page runs left to right in this order. */
export const missions: Mission[] = [
  {
    company: "XR-VERSE",
    role: "Founding Member, XR Developer",
    dates: "Apr 2024 – Present",
    year: 2024,
    summary: "AR/VR solutions for businesses; pitched to 50+ clients.",
    stack: [["Unity", "unity"], ["Flutter", "flutter"], ["Web3.js", "web3"], ["Solidity", "solidity"]],
    hue: "#fde68a",
    logo: "/logos/co-xrverse.jpg",
    logoFull: true,
    short: "XR-VERSE",
  },
  {
    company: "ONDC",
    role: "Software Development Intern",
    dates: "Dec 2024 – Apr 2025",
    year: 2024,
    summary: "Deployed an ONDC-compliant WooCommerce adaptor with API translation, order lifecycle handling and seller dashboards, scaling to 1,000+ SKU sync and cutting onboarding time by 35%.",
    stack: [["React", "react"], ["Node.js", "expressjs"], ["Django", "django"], ["PostgreSQL", "postgresql"], ["Jest", "jest"]],
    hue: "#67e8f9",
    logo: "/logos/co-ondc.png",
    short: "ONDC",
  },
  {
    company: "Persistent Systems",
    role: "Software Development Intern",
    dates: "Jun 2025 – Sep 2025",
    year: 2025,
    summary: "Designed an agent-based AI orchestration framework with LangChain and vector databases: task routing, state persistence and workflow optimisation, cutting manual intervention by 70%.",
    stack: [["LangChain", "langchain"], ["LlamaIndex", "llamaindex"], ["OpenAI", "openai"], ["Pinecone", "pinecone"], ["Docker", "docker"]],
    hue: "#22d3ee",
    logo: "/logos/co-persistent.png",
    short: "Persistent Systems",
  },
  {
    company: "NDRF, Ministry of Home Affairs",
    role: "Project Lead, Sangrakshan",
    dates: "Sep 2025 – May 2026",
    year: 2025,
    summary: "Directed a VR-based CBRN disaster-training simulator with real-time multiplayer drills, posture tracking and AI-assisted guidance, deployed across NDRF units to train 1,000+ personnel.",
    stack: [["Unity", "unity"], ["Unreal", "unreal"], ["SteamVR", "steamvr"], ["Blender", "blender"]],
    hue: "#f0abfc",
    logo: "/logos/co-ndrf.png",
    short: "NDRF",
  },
  {
    company: "Aspora",
    note: "(YC W22)",
    role: "Software Development Engineer Intern",
    dates: "Jun 2026 – Present",
    year: 2026,
    summary: "Java microservices for cross-border remittance: 800K+ users and $4B+ annual volume across 4 corridors. Built idempotent transaction-lifecycle APIs, payout-partner integrations and webhook retry reconciliation.",
    stack: [["Java", "java"], ["Spring Boot", "spring"], ["Kotlin", "kotlin"], ["TypeScript", "typescript"], ["Next.js", "nextjs"], ["Go", "go"], ["Terraform", "terraform"]],
    hue: "#a78bfa",
    logo: "/logos/co-aspora.png",
    short: "Aspora",
  },
];

const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
export const missionCountWord = words[missions.length] ?? String(missions.length);
