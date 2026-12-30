import { createGlobe, project, SIZE, type GlobeView } from "./globe";

const DELHI = { lat: 28.61, lon: 77.21 };
/* the resting view: a little south-west of India, so the raised country leans towards the reader */
const HOME = { lon: 71, lat: 12 };
const LINES = 42;
const COLOURS = [[139, 92, 246], [59, 130, 246], [103, 232, 249]];
const shade = (k: number) => {
  const i = Math.min(1, Math.floor(k * 2)), f = k * 2 - i;
  return COLOURS[i].map((v, j) => Math.round(v + (COLOURS[i + 1][j] - v) * f)).join();
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => ((v = clamp(v)), v * v * (3 - 2 * v));
/* gathers speed gently, then takes most of its time slowing down */
const land = (v: number) => ((v = clamp(v)), v < 0.18 ? 0.2477 * (v / 0.18) ** 2 : 1 - 0.7523 * ((1 - v) / 0.82) ** 3);
const pop = (v: number) => ((v = clamp(v) - 1), 1 + 2.4 * v * v * v + 1.4 * v * v);

type Parts = { section: HTMLElement; lines: HTMLCanvasElement; globe: HTMLCanvasElement; tag: HTMLElement; button: HTMLElement | null };

/* The Earth spins from the visitor's side of the world to India, India rises out of it, and a bundle of signals runs
   from Delhi to the "Book a call" button. The closer the pointer is to the button, the more the signals agree. */
export function startContactScene({ section, lines, globe, tag, button }: Parts) {
  const x = lines.getContext("2d")!;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, touch = window.matchMedia("(hover:none)").matches;
  /* the visitor's longitude, near enough, from their clock: nothing is looked up or sent anywhere */
  const visitor = -new Date().getTimezoneOffset() / 4;
  const spin = 360 + ((((visitor - HOME.lon) % 360) + 360) % 360) * (Math.abs(visitor - HOME.lon) < 20 ? 0 : 1);

  let W = 0, H = 0, D = 1, wide = true, bx = 0, by = 0, bl = 0, gx = 0, gy = 0, gr = 0;
  let age = still ? 99 : 0, time = 0, was = 0, raf = 0, seen = false, stopped = false;
  let agree = 0, to = 0, pulse = 9, flash = 0;
  const drag = { on: false, lon: 0, lat: 0, x: 0, y: 0, idle: 9 };
  let earth: Awaited<ReturnType<typeof createGlobe>> = null;

  /* layout positions, unaffected by any transform an animation applies */
  const place = (el: HTMLElement) => {
    let left = 0, top = 0;
    for (let e: HTMLElement | null = el; e && e !== section; e = e.offsetParent as HTMLElement | null) {
      left += e.offsetLeft;
      top += e.offsetTop;
    }
    return { left, top, w: el.offsetWidth, h: el.offsetHeight };
  };
  const fit = () => {
    D = Math.min(window.devicePixelRatio || 1, 2);
    W = section.clientWidth;
    H = section.clientHeight;
    lines.width = W * D;
    lines.height = H * D;
    wide = window.innerWidth > 900 || window.matchMedia("(orientation:landscape) and (max-height:500px)").matches;
    if (button) {
      const b = place(button);
      bl = b.left + b.w / 2;
      bx = b.left + b.w;
      by = b.top + b.h / 2;
    }
    const g = place(globe);
    gx = g.left + g.w / 2;
    gy = g.top + g.h / 2;
    gr = g.w * SIZE;
    if (still) frame(performance.now());
  };

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.04, (now - was) / 1000 || 0.016);
    was = now;
    if (!still) time += dt;
    if (earth && !still) age += dt;
    pulse += dt;
    flash *= Math.exp(-dt * 2.4);
    if (pulse - dt < 0.8 && pulse >= 0.8) flash = 1;
    if (!drag.on && (drag.idle += dt) > 1.1) {
      const k = 1 - Math.exp(-dt * 2.6);
      drag.lon -= drag.lon * k;
      drag.lat -= drag.lat * k;
    }

    const v: GlobeView = {
      lon: HOME.lon + spin * (1 - land(age / 4.2)) + drag.lon + (still ? 0 : Math.sin(time * 0.35) * 1.6),
      lat: HOME.lat * smooth(age / 3.8) + drag.lat,
      zoom: 0.82 + 0.18 * smooth(age / 3.8),
      open: age < 3.3 ? 0 : pop((age - 3.3) / 0.95),
      pin: smooth((age - 4) / 0.5),
      flash,
      time,
    };
    earth?.draw(v);

    x.setTransform(D, 0, 0, D, 0, 0);
    x.clearRect(0, 0, W, H);
    const c = project(DELHI.lat, DELHI.lon, v), cx = gx + c.x * gr, cy = gy - c.y * gr, facing = smooth(c.z * 5);
    tag.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`;
    tag.style.opacity = String(earth ? v.pin * facing : 0);

    if (button) {
      const goal = pulse < 1.3 || still ? 1 : touch ? 0.5 + 0.5 * Math.sin(time * 0.7) : to;
      agree += (goal - agree) * (still ? 1 : 1 - Math.exp(-dt * 3.2));
      const g = smooth(agree), reach = smooth((age - 4.1) / 1.3), end = wide ? cx : W + 10, ey = wide ? cy : by, start = end + (-10 - end) * reach;
      if (reach > 0) signals(g, start, end, ey, wide ? 0.35 + 0.65 * facing : 1);
    }
    if (seen && !still && !stopped) raf = requestAnimationFrame(frame);
  }

  function signals(g: number, start: number, end: number, ey: number, alpha: number) {
    const step = wide ? 8 : 5, calm = wide ? 1 : 0.5, run = Math.max(1, end - bx), hitAt = bx + (pulse / 0.8) * run;
    x.globalCompositeOperation = "lighter";
    x.lineWidth = 1.15;
    for (let i = 0; i < LINES; i++) {
      const k = i / (LINES - 1), s = (k - 0.5) * 2, ph = i * 2.399, f = 1.1 + ((i * 7) % 11) * 0.17;
      x.beginPath();
      for (let X = start, first = true; ; X = Math.min(end, X + step), first = false) {
        const u = (X - bl) / W, way = clamp((X - bx) / run), hold = wide ? 1 - way * way * way : 1;
        const wild = (Math.sin(u * 9 * calm * f + time * (0.5 + k * 0.5) + ph) + 0.6 * Math.sin(u * 17 * calm * f - time * 0.8 + ph * 2)) * 24 + s * 26;
        const one = Math.sin(u * 15 * calm + time * 2.1) * 15 + s * 5;
        const d = X - hitAt, hit = pulse < 1 ? Math.exp((-d * d) / 7000) * Math.sin(d * 0.055) * 34 : 0;
        const y = by + (ey - by) * (wide ? smooth(way) : 0) + (wild * (1 - g) + one * g + hit) * hold;
        if (first) x.moveTo(X, y);
        else x.lineTo(X, y);
        if (X >= end) break;
      }
      x.strokeStyle = `rgba(${shade(k)},${((0.24 + 0.1 * g) * alpha).toFixed(3)})`;
      x.stroke();
    }
    x.globalCompositeOperation = "source-over";
  }

  const ac = new AbortController(), opt = { signal: ac.signal, passive: true };
  window.addEventListener("pointermove", (e) => {
    if (!seen) return;
    if (drag.on) {
      const k = 57.3 / Math.max(60, gr);
      drag.lon -= (e.clientX - drag.x) * k;
      drag.lat = Math.max(-60, Math.min(60, drag.lat + (e.clientY - drag.y) * k));
      drag.x = e.clientX;
      drag.y = e.clientY;
    } else if (button) {
      const r = button.getBoundingClientRect();
      const dx = Math.max(0, Math.abs(e.clientX - r.left - r.width / 2) - r.width / 2), dy = Math.max(0, Math.abs(e.clientY - r.top - r.height / 2) - r.height / 2);
      to = Math.max(0, 1 - Math.hypot(dx * 0.75, dy * 1.3) / Math.min(W * 0.36, 420));
    }
  }, opt);
  globe.addEventListener("pointerdown", (e) => {
    const b = globe.getBoundingClientRect();
    if (still || age < 4 || Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) > gr * 1.05) return;
    Object.assign(drag, { on: true, x: e.clientX, y: e.clientY });
  }, opt);
  const release = () => {
    if (drag.on) Object.assign(drag, { on: false, idle: 0 });
  };
  window.addEventListener("pointerup", release, opt);
  window.addEventListener("pointercancel", release, opt);
  button?.addEventListener("focus", () => void (to = 1), opt);
  button?.addEventListener("blur", () => void (to = 0), opt);

  const wake = () => {
    if (raf || stopped || !seen) return;
    was = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(section);
  ro.observe(globe);
  /* it starts once the globe is properly in view, and is ready to play again after you leave */
  const io = new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= 0.3) {
      seen = true;
      wake();
    } else if (!e.isIntersecting) {
      seen = false;
      if (!still) age = 0;
    }
  }, { threshold: [0, 0.3] });
  io.observe(globe);
  const io2 = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) seen = false;
    else if (age > 0) {
      seen = true;
      wake();
    }
  });
  io2.observe(section);

  createGlobe(globe, DELHI)
    .then((g) => {
      if (stopped) return;
      earth = g;
      if (still) fit();
    })
    .catch((err) => console.error("The globe could not load.", err));

  return {
    pulse: () => void (pulse = 0),
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      ac.abort();
      ro.disconnect();
      io.disconnect();
      io2.disconnect();
    },
  };
}
