import { sectionLabels, starters, type AgentAnswer } from "@/content/agent";
import { awards, moreWins } from "@/content/awards";
import { missions } from "@/content/experience";
import { projects } from "@/content/projects";
import { profile, skills, type SectionId } from "@/content/site";
import { education, leadership, otherProjects, projectDetails, resumeSkills } from "@/content/knowledge";

const src = (...ids: SectionId[]) => ids.map((to) => ({ label: sectionLabels[to], to }));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+ ]/g, " ");

/* Answers from the page's own data with no model. Used when there is no API key, the model fails, or the visitor is rate limited. */
export function localAnswer(question: string): AgentAnswer {
  const q = norm(question);
  const has = (...words: string[]) => words.some((w) => q.includes(w));

  const starter = starters.find((s) => norm(s.q) === q.trim());
  if (starter) return starter;

  const project = projects.find((p) => q.includes(norm(p.name).trim()) || q.includes(p.slug));
  if (project)
    return {
      answer: `${project.name}: ${project.blurb} Built with ${project.chips.join(", ")}. ${project.facts.map((f) => `${f.big} (${f.small})`).join(", ")}.`,
      sources: src("work"),
    };

  const mission = [...missions].reverse().find((m) => q.includes(norm(m.short).trim()) || q.includes(norm(m.company).split(" ")[0]));
  if (mission)
    return {
      answer: `${mission.role} at ${mission.company}${mission.note ? " " + mission.note : ""}, ${mission.dates}. ${mission.summary}`,
      sources: src("path"),
    };

  /* "which projects use Python?": match a technology against every project's and role's real stack */
  const techs = [...new Set(Object.values(resumeSkills).flatMap((v) => v.split(/, | \(|\)/)).map((t) => t.trim().toLowerCase()).filter((t) => t.length > 1))];
  const tech = techs.sort((x, y) => y.length - x.length).find((t) => new RegExp(`(^|[^a-z])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(question.toLowerCase()));
  if (tech) {
    const uses = (stack: string) => stack.toLowerCase().includes(tech);
    const hits = [
      ...projects.filter((p) => uses(projectDetails[p.slug]?.stack ?? p.chips.join(", "))).map((p) => p.name),
      ...otherProjects.filter((o) => uses(o.stack ?? "")).map((o) => o.name),
    ];
    const jobs = missions.filter((m) => uses(m.stack.map((x) => x[0]).join(", "))).map((m) => m.company);
    const label = tech.length <= 3 ? tech.toUpperCase() : tech[0].toUpperCase() + tech.slice(1);
    if (hits.length || jobs.length)
      return {
        answer: `${label} shows up in ${hits.length ? `these projects: ${hits.join(", ")}` : "no featured project"}${jobs.length ? `${hits.length ? ", and" : ", but"} he used it at ${jobs.join(", ")}` : ""}.`,
        sources: src(...(hits.length ? (["work"] as const) : []), ...(jobs.length ? (["path"] as const) : [])),
      };
    return { answer: `${label} is on Abhinav's skill list, but none of the projects here name it in their stack.`, sources: src("about") };
  }
  if (has("education", "college", "university", "degree", "study", "studies", "cgpa", "graduat"))
    return { answer: `${education.degree} at ${education.school}, ${education.dates}. CGPA ${education.cgpa}.`, sources: src("about") };
  if (has("leader", "club", "society", "mentor", "community"))
    return { answer: leadership.join(" "), sources: src("about") };
  if (has("award", "win", "won", "hackathon", "prize", "achievement"))
    return {
      answer: `Abhinav has ${profile.stats[1].value}+ hackathon wins. Highlights: ${awards.map((a) => `${a.rank} at ${a.title} (${a.where})`).join("; ")}. Also ${moreWins.slice(0, 4).join("; ")}.`,
      sources: src("awards"),
    };
  if (has("skill", "stack", "tech", "language", "framework", "tools"))
    return { answer: `His stack by area. ${skills.map((s) => `${s.title}: ${s.line.replaceAll(" · ", ", ")}`).join(". ")}.`, sources: src("about") };
  if (has("experience", "work", "job", "intern", "career", "role", "current", "now", "doing"))
    return {
      answer: `Abhinav has flown ${missions.length} missions. ${[...missions].reverse().map((m) => `${m.role} at ${m.company} (${m.dates})`).join("; ")}.`,
      sources: src("path"),
    };
  if (has("project", "built", "build", "portfolio"))
    return { answer: `Six featured projects: ${projects.map((p) => `${p.name} (${p.tag})`).join("; ")}.`, sources: src("work") };
  if (has("contact", "email", "reach", "hire", "linkedin", "github", "resume", "cv"))
    return {
      answer: `You can reach Abhinav at ${profile.email}, or through the form in the contact section. He is also on ${profile.socials.map((s) => s.label).join(" and ")}.`,
      sources: src("contact"),
    };
  if (has("who", "about", "introduce", "summary", "tell me"))
    return {
      answer: `${profile.fullName} is a software engineer based in ${profile.location.split(" ·")[0]}. ${profile.lede} Right now he is ${missions[missions.length - 1].role} at ${missions[missions.length - 1].company}.`,
      sources: src("about", "path"),
    };
  return {
    answer: "My AI engine is busy right now, so I can only do simple lookups. Ask again in a minute, or name a project, company, skill or award and I'll pull up what I have.",
    sources: src("work", "path"),
  };
}
