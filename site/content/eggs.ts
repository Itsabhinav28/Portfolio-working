/* The chat's playful side: joke links and page effects.
   The model never writes a URL or runs anything itself. It picks a name from these lists and the site does the rest. */

export const gagLinks = {
  rickroll: { label: "You can find it here", href: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
} as const;
export type GagId = keyof typeof gagLinks;
export const GAG_IDS = Object.keys(gagLinks) as GagId[];

export const EFFECTS = ["barrel_roll", "warp", "contact"] as const;
export type Effect = (typeof EFFECTS)[number];

type Egg = { match: RegExp; answer: string; effect?: Effect };

/* Typed commands with a fixed reply. They never reach the model, so they also work when it is offline. */
const eggs: Egg[] = [
  { match: /^sudo\s+hire(\s+(abhinav|him))?\b/, answer: "Permission granted. Root access to one engineer approved. Opening the contact form.", effect: "contact" },
  { match: /^(sudo\s+)?rm\s+-rf\b/, answer: "Nice try. The spaceman keeps backups, and they are in orbit." },
  { match: /^(do\s+)?a?\s*barrel\s*roll\b|^do\s+a\s+(flip|spin)\b/, answer: "Hold on to something.", effect: "barrel_roll" },
  { match: /^(engage\s+|go\s+(to\s+)?)?(warp(\s+speed)?|hyperdrive|light\s*speed)\b|^punch\s+it\b/, answer: "Engaging warp drive. Keep your arms inside the browser.", effect: "warp" },
  { match: /^sudo\b/, answer: "You are not in the sudoers file. This incident will be reported to Abhinav. (Try: sudo hire abhinav)" },
  { match: /^(ls|pwd|whoami|cat\s+\S+)$/, answer: "guest@abhinav.ai: this is a chat, not a shell. Though if you are testing me: sudo hire abhinav works." },
  { match: /^(hello|hi)\s+world\b/, answer: "Hello, developer. Exit code 0." },
  { match: /^(up\s*){2}(down\s*){2}(left\s*right\s*){2}b\s*a\b/, answer: "Cheat code accepted. Thirty extra lives, all of them spent shipping.", effect: "warp" },
];

export function eggFor(question: string): { answer: string; effect?: Effect } | null {
  const q = question.toLowerCase().replace(/[!?.,]+$/g, "").replace(/\s+/g, " ").trim();
  const hit = eggs.find((e) => e.match.test(q));
  return hit ? { answer: hit.answer, effect: hit.effect } : null;
}
