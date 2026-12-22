import { awards, moreWins } from "./awards";
import { missions } from "./experience";
import { projects } from "./projects";
import { profile, skills, type SectionId } from "./site";
import type { Effect } from "./eggs";
import { approach, awardNotes, clarifications, education, headline, leadership, otherProjects, projectDetails, resumeSkills, roleDetails } from "./knowledge";

export type ItemKind = "project" | "role" | "award";
/* a card links to one exact thing on the page: the nth project, role or award */
export type AgentCard = { img: string; logo?: boolean; title: string; sub: string; to: SectionId; item?: { kind: ItemKind; index: number } };
export type AgentSource = { label: string; to: SectionId };
export type AgentAnswer = {
  answer: string;
  fit?: [string, number][];
  cards?: AgentCard[];
  sources: AgentSource[];
  /* a joke link from the approved list in eggs.ts */
  link?: { label: string; href: string };
  /* something the page does when the answer lands */
  effect?: Effect;
};
export type Starter = AgentAnswer & { q: string; tag: string };

export const sectionLabels: Record<SectionId, string> = {
  home: "Home",
  about: "Stack",
  work: "Projects",
  path: "Experience",
  awards: "Awards",
  agent: "Ask AI",
  contact: "Contact",
};

export const projectCard = (index: number): AgentCard => {
  const p = projects[index];
  return { img: `/projects/${p.slug}.jpg`, title: p.name, sub: p.tag, to: "work", item: { kind: "project", index } };
};
export const roleCard = (index: number): AgentCard => {
  const m = missions[index];
  return { img: m.logo, logo: !m.logoFull, title: `${m.company}${m.note ? " " + m.note : ""}`, sub: `${m.role} · ${m.dates}`, to: "path", item: { kind: "role", index } };
};
export const awardCard = (index: number): AgentCard => {
  const a = awards[index];
  return { img: a.image, title: a.title, sub: `${a.rank} · ${a.where}`, to: "awards", item: { kind: "award", index } };
};

/* other ways an answer may refer to something, besides its exact name */
const aliases: Record<string, string[]> = {
  "Herbal-Reet": ["herbal reet", "herbalreet"],
  "Enviro-Bot": ["envirobot", "enviro bot"],
  "XR-VERSE": ["xr verse", "xrverse"],
  NDRF: ["national disaster response force"],
  ONDC: ["open network for digital commerce"],
  "Global Best M-Gov Award, for India": ["m-gov", "world governments summit", "world government summit"],
  "Smart India Hackathon": ["sih 2023", "sih winner"],
  "Scale +91 Hackathon": ["scale +91", "scale+91"],
};
const namesOf = (name: string) => [name.split(",")[0].toLowerCase(), ...(aliases[name] ?? [])];

/* Finds every project, role and award an answer mentions and returns a card for each, in the order they appear. */
export function cardsFor(text: string, max = 3): AgentCard[] {
  const t = text.toLowerCase();
  const first = (names: string[]) => Math.min(...names.map((n) => t.indexOf(n)).filter((i) => i >= 0), Infinity);
  const found: { at: number; card: AgentCard }[] = [];
  projects.forEach((p, i) => found.push({ at: first(namesOf(p.name)), card: projectCard(i) }));
  missions.forEach((m, i) => found.push({ at: first(namesOf(m.short)), card: roleCard(i) }));
  awards.forEach((a, i) => found.push({ at: first(namesOf(a.title)), card: awardCard(i) }));
  return found.filter((f) => f.at < Infinity).sort((x, y) => x.at - y.at).slice(0, max).map((f) => f.card);
}

/* Hand-written answers for the suggested questions. They are instant and never call the model. */
export const starters: Starter[] = [
  {
    q: "What does he do at Aspora?",
    tag: "Current role",
    answer: "Abhinav is a Software Development Engineer Intern at Aspora (YC W22), a cross-border remittance platform with 800K+ users and $4B+ in annual volume across 4 corridors. He builds Java microservices: idempotent transaction-lifecycle APIs, payout-partner integrations and webhook retry reconciliation.",
    cards: [roleCard(missions.length - 1)],
    sources: [{ label: "Experience", to: "path" }, { label: "Stack", to: "about" }],
  },
  {
    q: "Match him to a backend role",
    tag: "Fit report",
    answer: `Fit report for a backend engineer role. Strong on production Java services and API design. Thinner on years of experience, since he graduates in ${profile.graduation}.`,
    fit: [["Java services in production", 88], ["Databases and API design", 80], ["Infra: Docker, Terraform", 62]],
    sources: [{ label: "Experience", to: "path" }],
  },
  {
    q: "Tell me about Sangrakshan",
    tag: "Flagship project",
    answer: "A multiplayer VR simulator that trains NDRF responders for CBRN emergencies. It won Smart India Hackathon 2023, received ₹24 lakh in government funding and was deployed across NDRF units to train 1,000+ personnel. Abhinav led the project.",
    cards: [projectCard(0), awardCard(1)],
    sources: [{ label: "Projects", to: "work" }, { label: "Awards", to: "awards" }],
  },
  {
    q: "Biggest award?",
    tag: "Recognition",
    answer: "The Global Best M-Gov Award 2025, Bronze for India, for AccessWay. It was presented by the UAE Vice President at the World Governments Summit in Dubai.",
    cards: [awardCard(0), projectCard(1)],
    sources: [{ label: "Awards", to: "awards" }],
  },
];

/* The only facts the model is given. Built from the same data the page renders. */
export function profileBrief(): string {
  const L: string[] = [];
  L.push(`NAME: ${profile.fullName}. Based in ${profile.location}.`);
  L.push(`HEADLINE: ${headline}`);
  L.push(`IN HIS WORDS: ${profile.lede}`);
  L.push(`EDUCATION: ${education.degree}, ${education.school}, ${education.dates}. CGPA ${education.cgpa}. ${education.note}`);
  L.push(`CONTACT: ${profile.email}; ${profile.socials.map((s) => `${s.label} ${s.href}`).join("; ")}`);

  L.push("", "EXPERIENCE (oldest first; the last one is his current role):");
  for (const m of missions) {
    L.push(`- ${m.company}${m.note ? " " + m.note : ""} — ${m.role}, ${m.dates}. ${m.summary} Stack: ${m.stack.map((s) => s[0]).join(", ")}.`);
    const extra = Object.entries(roleDetails).find(([k]) => m.company.includes(k) || m.short.includes(k));
    for (const d of extra?.[1] ?? []) L.push(`    · ${d}`);
  }

  L.push("", "FEATURED PROJECTS:");
  for (const p of projects) {
    const d = projectDetails[p.slug];
    L.push(`- ${p.name} (${p.tag}). ${p.blurb} ${p.facts.map((f) => `${f.big} ${f.small}`).join("; ")}.`);
    L.push(`    · Full stack: ${d?.stack ?? p.chips.join(", ")}`);
    for (const f of d?.features ?? []) L.push(`    · ${f}`);
    if (d?.link) L.push(`    · Link: ${d.link}`);
  }
  L.push("", "OTHER PROJECTS (not shown on the page):");
  for (const o of otherProjects) L.push(`- ${o.name}: ${o.what}${o.stack ? ` Stack: ${o.stack}.` : ""}${o.result ? ` ${o.result}` : ""}`);

  L.push("", "AWARDS:");
  for (const a of awards) L.push(`- ${a.rank}, ${a.title} (${a.where}). ${a.detail}`);
  for (const w of moreWins) L.push(`- ${w}`);
  L.push("AWARD CONTEXT:");
  for (const n of awardNotes) L.push(`- ${n}`);

  L.push("", "SKILLS:");
  for (const [k, v] of Object.entries(resumeSkills)) L.push(`- ${k}: ${v}`);
  for (const s of skills) L.push(`- ${s.title} (as grouped on the site): ${s.line.replaceAll(" · ", ", ")}`);

  L.push("", "LEADERSHIP:");
  for (const l of leadership) L.push(`- ${l}`);
  L.push("", "HOW HE WORKS AND WHAT HE WANTS:");
  for (const l of approach) L.push(`- ${l}`);
  L.push("", "CLARIFICATIONS:");
  for (const l of clarifications) L.push(`- ${l}`);
  return L.join("\n");
}
