import { $$, type Scope } from "./scope";

export type OrbitSystem = {
  el: HTMLElement;
  /* growth, 0 to 1: scenes tween this to make the icons fly out from the centre */
  g: number;
  lastG: number;
  w: number;
  rings: { el: HTMLElement; rx: number; tilt: number }[];
  items: { chip: HTMLElement; rx: number; ry: number; a: number; sp: number }[];
};

/* Tech icons circle a planet or a sun and pass behind it. Markup comes from <Orbit>. */
export function initOrbits(scope: Scope) {
  const systems: OrbitSystem[] = $$("[data-orbit]").map((el) => ({
    el,
    g: 1,
    lastG: -1,
    w: 0,
    rings: $$(".ell", el).map((r) => ({ el: r, rx: +r.dataset.rx!, tilt: +r.dataset.tilt! })),
    items: $$(".chip", el).map((chip) => ({ chip, rx: +chip.dataset.rx!, ry: +chip.dataset.ry!, a: +chip.dataset.a!, sp: +chip.dataset.sp! })),
  }));
  const byEl = new Map(systems.map((s) => [s.el, s]));

  function measure() {
    for (const s of systems) {
      s.w = s.el.offsetWidth;
      for (const r of s.rings) {
        r.el.style.width = r.rx * 2 * s.w + "px";
        r.el.style.height = r.rx * 2 * r.tilt * s.w + "px";
      }
    }
  }
  function draw(t: number) {
    for (const s of systems) {
      if (!s.w) continue;
      for (const o of s.items) {
        const a = o.a + t * o.sp;
        const sn = Math.sin(a);
        const front = sn > 0;
        const sc = 0.8 + (0.2 * (sn + 1)) / 2;
        o.chip.style.transform = `translate(-50%,-50%) translate(${(Math.cos(a) * o.rx * s.w * s.g).toFixed(1)}px,${(sn * o.ry * s.w * s.g).toFixed(1)}px) scale(${(sc * Math.min(1, s.g)).toFixed(3)})`;
        o.chip.style.zIndex = front ? "4" : "1";
        o.chip.style.opacity = front ? "1" : ".6";
      }
      if (s.g !== s.lastG) {
        s.lastG = s.g;
        for (const r of s.rings) r.el.style.scale = String(s.g);
      }
    }
  }
  measure();
  draw(0);
  scope.on(window, "resize", measure);
  return { systems, of: (el: Element) => byEl.get(el as HTMLElement)!, measure, draw };
}
