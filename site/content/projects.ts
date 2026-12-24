export type Project = {
  slug: string;
  name: string;
  tag: string;
  blurb: string;
  chips: string[];
  /* icons circling the planet: inner ring, then outer ring (names match /public/ic/<name>.svg) */
  orbit: [string[], string[]];
  facts: { big: string; small: string }[];
  alt: string;
  /* the project's own site, shown as a button beside the name */
  site?: string;
};

export const projects: Project[] = [
  {
    slug: "sangrakshan",
    name: "Sangrakshan",
    tag: "XR · Smart India Hackathon winner",
    blurb: "A multiplayer VR simulator that trains NDRF responders for chemical, biological, radiological and nuclear emergencies.",
    chips: ["Unity", "Unreal", "MediaPipe", "Django"],
    orbit: [["unity", "unreal", "mediapipe"], ["django", "mern", "blender"]],
    facts: [
      { big: "₹24L", small: "government funding" },
      { big: "1,000+", small: "NDRF personnel trained" },
      { big: "Lead", small: "my role" },
    ],
    alt: "Sangrakshan VR training simulator",
  },
  {
    slug: "accessway",
    name: "AccessWay",
    tag: "AR · AI · World Governments Summit 2025",
    blurb: "AR navigation and a community platform for people with disabilities, with AI voice guidance and crowdsourced accessibility data.",
    chips: ["ARCore", "Unity", "Flutter", "Firebase"],
    orbit: [["arcore", "unity", "flutter"], ["firebase", "mongodb", "blender"]],
    facts: [
      { big: "Bronze", small: "Global Best M-Gov Award" },
      { big: "Dubai", small: "honoured by the UAE VP" },
    ],
    alt: "AccessWay accessibility platform",
    site: "https://www.accessway.xyz/",
  },
  {
    slug: "cryptxchange",
    name: "CRYPTXCHANGE",
    tag: "Web3 · AI · Scale +91 top 3",
    blurb: "A DeFi platform with multi-chain swaps, AI fraud detection, biometric sign-in and a gamified crypto academy.",
    chips: ["MERN", "Solidity", "Web3.js", "TensorFlow"],
    orbit: [["solidity", "web3", "tensorflow"], ["mern", "react", "mongodb"]],
    facts: [
      { big: "Top 3", small: "of 5000+ teams" },
      { big: "Web3", small: "plus AI threat detection" },
    ],
    alt: "CRYPTXCHANGE DeFi platform",
  },
  {
    slug: "herbalreet",
    name: "Herbal-Reet",
    tag: "XR · AI · Ayurvedic metaverse",
    blurb: "A metaverse for exploring medicinal plants, with AR plant identification, AI-guided botany and yoga sessions with posture feedback.",
    chips: ["Unity", "Blender", "MERN", "Gemini", "Spark AR"],
    orbit: [["unity", "blender", "sparkar"], ["mern", "gemini"]],
    facts: [
      { big: "Ayurveda", small: "regionally acclaimed" },
      { big: "AR + AI", small: "plants and posture" },
    ],
    alt: "Herbal-Reet metaverse garden",
  },
  {
    slug: "envirobot",
    name: "Enviro-Bot",
    tag: "AI · Sustainability chatbot",
    blurb: "An AI chatbot that guides people toward eco-friendly habits, with carbon-footprint tracking and community challenges.",
    chips: ["Flutter", "TensorFlow", "Flask", "Unity", "GPT-3"],
    orbit: [["flutter", "tensorflow", "flask"], ["unity", "gpt3"]],
    facts: [
      { big: "Climate", small: "environmental innovation" },
      { big: "Chat", small: "personalised guidance" },
    ],
    alt: "Enviro-Bot app screens",
  },
  {
    slug: "logigreen",
    name: "LogiGreen",
    tag: "AI · AR · Sustainable logistics",
    blurb: "A logistics platform that optimises routes for lower emissions and uses AR to simulate eco-friendly packaging.",
    chips: ["React Native", "MERN", "TensorFlow", "ARCore", "Solidity"],
    orbit: [["react", "mern", "tensorflow"], ["arcore", "solidity"]],
    facts: [
      { big: "Routes", small: "AI fuel and emission cuts" },
      { big: "AR", small: "packaging simulation" },
    ],
    alt: "LogiGreen app screens",
  },
];
