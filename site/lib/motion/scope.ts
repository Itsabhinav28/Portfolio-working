import gsap from "gsap";

/* Collects every listener, ticker and timer the motion layer starts, so it can all be undone in one call. */
export class Scope {
  private ac = new AbortController();
  private ticks: gsap.TickerCallback[] = [];
  private timers: number[] = [];
  private undo: (() => void)[] = [];
  disposed = false;

  on<E extends Event = Event>(target: EventTarget, type: string, fn: (e: E) => void, opts?: AddEventListenerOptions | boolean) {
    const o = typeof opts === "boolean" ? { capture: opts } : opts;
    target.addEventListener(type, fn as EventListener, { ...o, signal: this.ac.signal });
  }
  tick(fn: gsap.TickerCallback) {
    gsap.ticker.add(fn);
    this.ticks.push(fn);
  }
  interval(fn: () => void, ms: number) {
    const t = window.setInterval(fn, ms);
    this.timers.push(t);
    return t;
  }
  add(fn: () => void) {
    this.undo.push(fn);
  }
  dispose() {
    this.disposed = true;
    this.ac.abort();
    this.ticks.forEach((t) => gsap.ticker.remove(t));
    this.timers.forEach((t) => window.clearInterval(t));
    this.undo.reverse().forEach((f) => f());
  }
}

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

/* Values the scenes share: how much of each light is in the sky, the warp boost, the pointer. */
export const world = {
  light: { aurora: 1, nebula: 0, nova: 0, dawn: 0, hole: 0 },
  warp: { boost: 0 },
  pointer: { x: 0, y: 0 },
  introDone: false,
  /* the spaceman's drag rotation */
  spin: { x: 0, y: 0, drag: false, moved: false },
};
export function resetWorld() {
  Object.assign(world.light, { aurora: 1, nebula: 0, nova: 0, dawn: 0, hole: 0 });
  world.warp.boost = 0;
  world.introDone = false;
}
