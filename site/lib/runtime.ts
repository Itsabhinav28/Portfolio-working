import type Lenis from "lenis";
import type { ItemKind } from "@/content/agent";
import type { SectionId } from "@/content/site";

/* Small shared handles between the motion layer and the React components. */
export const runtime: {
  lenis: Lenis | null;
  /* fired when the contact form transmits: a shockwave across the sky */
  signal: (() => void) | null;
  /* where to scroll so the nth project, role or award is on screen; set by the motion layer */
  itemY: ((kind: ItemKind, index: number) => number | null) | null;
  /* takes far menu jumps straight there behind a short fade; false when the target is near enough to scroll to */
  jump: ((y: number) => boolean) | null;
  /* true while the projects are pinned: scrolling keeps an even top speed there */
  calm: boolean;
} = { lenis: null, signal: null, itemY: null, jump: null, calm: false };

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const finePointer = () => typeof window !== "undefined" && window.matchMedia("(hover:hover)").matches;

const ITEM_SELECTOR: Record<ItemKind, string> = { project: ".panel", role: ".mz", award: ".aws" };

/* Scrolls to a section, or to one exact project, role or award inside it. */
export function goTo(id: SectionId, item?: { kind: ItemKind; index: number }) {
  const section = document.getElementById(id);
  if (!section) return;
  let target: HTMLElement | number = section;
  if (item) {
    const y = runtime.itemY?.(item.kind, item.index);
    /* without the scroll animations (reduced motion) every item is an ordinary block on the page */
    target = y ?? document.querySelectorAll<HTMLElement>(ITEM_SELECTOR[item.kind])[item.index] ?? section;
  }
  const lenis = runtime.lenis;
  if (lenis) {
    /* the chat pauses smooth scrolling while it is open; make sure it is running again before the jump */
    lenis.start();
    const y = typeof target === "number" ? target : target.getBoundingClientRect().top + window.scrollY;
    if (runtime.jump?.(y)) return;
    lenis.scrollTo(target, { duration: 1.8, force: true });
  } else if (typeof target === "number") window.scrollTo({ top: target, behavior: "auto" });
  else target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
}
