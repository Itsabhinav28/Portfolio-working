/* Everything on the page that is "about Abhinav" lives in this folder.
   Change a job, a stat or a link here and the page and the AI agent both pick it up. */

import { missionCountWord } from "./experience";

export type SectionId = "home" | "about" | "work" | "path" | "awards" | "agent" | "contact";

export const profile = {
  name: ["Abhinav", "Mishra"] as const,
  fullName: "Abhinav Mishra",
  quote: "Real artists ship.",
  rolePrefix: "Ships real products as a",
  roles: ["Software Engineer", "Backend Developer", "Android Developer", "XR Developer", "AI Builder"],
  lede: "I take ideas from a whiteboard sketch to something real people depend on. Immersive worlds, AI agents, systems that move money: the domain changes, the bar doesn't.",
  email: "contact.mishraabhinav@gmail.com",
  location: "Delhi, India · IST",
  graduation: 2027,
  socials: [
    { label: "GitHub", href: "https://github.com/Itsabhinav28" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/mishra-abhinav05/" },
  ],
  stats: [
    { value: 20, suffix: "+", label: "platforms delivered" },
    { value: 10, suffix: "+", label: "hackathon wins" },
    { value: 27, prefix: "₹", suffix: "L+", label: "funding secured" },
  ] as { value: number; prefix?: string; suffix?: string; label: string }[],
};

export const nav: { id: SectionId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "work", label: "Projects" },
  { id: "path", label: "Experience" },
  { id: "awards", label: "Awards" },
  { id: "agent", label: "Ask AI" },
  { id: "contact", label: "Contact" },
];

/* The about line. `grad` words get the gradient. */
export const story: { text: string; grad?: boolean }[] = [
  { text: "I started in" },
  { text: "XR", grad: true },
  { text: "with a VR simulator that trains disaster responders. Today I build" },
  { text: "fintech", grad: true },
  { text: "at Aspora. I like work where the hard part is making it real." },
];

/* Each skill group is a small sun with tech icons in orbit. Icon names match /public/ic/<name>.svg */
export const skills: { title: string; hue: string; icons: string[]; line: string }[] = [
  { title: "Backend", hue: "#8b5cf6", icons: ["java", "django", "go", "postgresql", "expressjs", "mongodb"], line: "Java · Go · Node.js · Django · PostgreSQL" },
  { title: "Mobile and web", hue: "#06b6d4", icons: ["kotlin", "typescript", "react", "nextjs", "flutter"], line: "Kotlin · TypeScript · React · Next.js · Flutter" },
  { title: "AI and agents", hue: "#ec4899", icons: ["langchain", "llamaindex", "openai", "gemini", "pinecone"], line: "LangChain · LlamaIndex · OpenAI · Gemini · Pinecone" },
  { title: "XR", hue: "#22d3ee", icons: ["unity", "unreal", "arcore", "mediapipe", "blender"], line: "Unity · Unreal · OpenXR · ARCore · MediaPipe" },
  { title: "Infra and Web3", hue: "#a78bfa", icons: ["docker", "terraform", "solidity", "argocd", "web3"], line: "Docker · Terraform · Argo CD · Solidity" },
];

/* What the corner guide says, and which light fills the sky, in each section. */
export const scenes: Record<SectionId, { light: Partial<Record<"aurora" | "nebula" | "dawn" | "hole", number>>; tip: string }> = {
  home: { light: { aurora: 0.38 }, tip: "Welcome aboard. Scroll to launch." },
  about: { light: { nebula: 1 }, tip: "This nebula is where my skills formed." },
  work: { light: { nebula: 0.16 }, tip: "Each planet is a project. Keep scrolling to land on it." },
  path: { light: { aurora: 0.2, nebula: 0.22 }, tip: `${missionCountWord} missions so far. Scroll to fly the route.` },
  awards: { light: { nebula: 0.3 }, tip: "Each win opens through its own name. Keep scrolling." },
  agent: { light: { hole: 1, nebula: 0.12 }, tip: "This is where I live. Ask me anything." },
  contact: { light: { dawn: 0.3, aurora: 0.16, nebula: 0.3 }, tip: "Signal is open. Say hello." },
};

/* "Book a call" opens this public Google Calendar booking page. Set the variable to another link to change it, or to nothing to hide the button. */
export const booking = {
  url: process.env.NEXT_PUBLIC_BOOKING_URL ?? "https://calendar.app.google/kLrxETwRxyX7QLSR6",
  timeZone: "Asia/Kolkata",
  city: "Delhi",
};
export const showCall = !!booking.url;

/* EmailJS identifiers are public by design (they already ship in the old site's browser code). */
export const emailjs = {
  serviceId: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ?? "service_wd73paf",
  templateId: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID ?? "template_q43gi9o",
  publicKey: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ?? "rR40-fTf6WfQZmONi",
};

/* Shown on /credits, which the footer links to. */
export const credits = [
  { what: "3D spaceman model", author: "wallmasterr", licence: "CC BY 4.0", licenceUrl: "https://creativecommons.org/licenses/by/4.0/" },
];
