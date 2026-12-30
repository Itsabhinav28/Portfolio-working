import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { scenes, type SectionId } from "@/content/site";
import type { initOrbits } from "./orbits";
import { runtime } from "@/lib/runtime";
import { projects } from "@/content/projects";
import { initHologram } from "./hologram";
import { $, $$, world, type Scope } from "./scope";

type Orbits = ReturnType<typeof initOrbits>;
const two = (n: number) => String(n).padStart(2, "0");

/* Everything here runs inside a gsap.context, so one revert() undoes it all. */
export function buildScenes(scope: Scope, orbits: Orbits, lenis: Lenis | null, fine: boolean) {
  const S = world.light, K = world.warp;
  const root = document.documentElement;

  /* ---------- intro: counter, the name zooms through you, then the hero assembles ---------- */
  lenis?.stop();
  const pre = $("#pre"), preN = $(".n", pre), preF = $(".f", pre), num = { v: 0 };
  const stats = $$(".stats b");
  gsap
    .timeline({ defaults: { ease: "expo.out" } })
    .to(num, {
      v: 100,
      duration: 2.1,
      ease: "power2.inOut",
      onUpdate() {
        preN.textContent = String(Math.round(num.v));
        preF.style.clipPath = `inset(0 ${100 - num.v}% 0 0)`;
      },
    })
    .to(".pn", { scale: 1.08, duration: 0.35, ease: "power2.out" })
    .to(".pn", { scale: 16, opacity: 0, duration: 0.9, ease: "expo.in" })
    .to("#pre .mono", { opacity: 0, duration: 0.3 }, "<")
    .to(K, { boost: 0.06, duration: 0.7, ease: "power3.in" }, "<")
    .add(() => {
      root.classList.add("go");
      world.introDone = true;
    })
    .to(K, { boost: 0, duration: 1.6, ease: "expo.out" })
    .to(S, { aurora: 0.38, duration: 1.6, ease: "power2.out" }, "<")
    .from(".name .ch", { yPercent: 120, rotateX: -80, opacity: 0, duration: 1.1, stagger: 0.045 }, "<.05")
    .from(".hi", { y: 40, opacity: 0, filter: "blur(12px)", duration: 1, stagger: 0.09 }, "-=.8")
    .from(".nav", { y: -80, opacity: 0, duration: 0.8 }, "-=.9")
    .from(".guide", { y: 140, opacity: 0, duration: 1, ease: "back.out(1.6)" }, "-=.6")
    .add(() => {
      pre.style.display = "none";
      lenis?.start();
      for (const b of stats) {
        const o = { v: 0 }, end = +b.dataset.n!;
        gsap.to(o, { v: end, duration: 1.6, ease: "power2.out", onUpdate: () => void (b.textContent = (b.dataset.p ?? "") + Math.round(o.v) + (b.dataset.s ?? "")) });
      }
    }, "-=.9");
  scope.add(() => {
    root.classList.remove("go");
    pre.style.display = "";
    preN.textContent = "0";
    preF.style.clipPath = "";
    for (const b of stats) b.textContent = (b.dataset.p ?? "") + b.dataset.n + (b.dataset.s ?? "");
  });

  /* rotating role word */
  const rot = $(".rot"), roles = rot.children.length;
  let ri = 0;
  scope.interval(() => {
    ri++;
    gsap.to(rot.children, {
      yPercent: -100 * ri,
      duration: 0.7,
      ease: "expo.inOut",
      onComplete() {
        if (ri >= roles - 1) {
          ri = 0;
          gsap.set(rot.children, { yPercent: 0 });
        }
      },
    });
  }, 2200);
  scope.add(() => gsap.set(rot.children, { clearProps: "all" }));

  /* hero drifts away as you leave it */
  gsap.to(".hero .l", { yPercent: -18, opacity: 0, scale: 0.94, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 25%", scrub: true } });
  gsap.to(".hero .r", { yPercent: -34, opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 25%", scrub: true } });
  gsap.to(".prog", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

  /* The pinned sections are measured in page order (refreshPriority 4 to 1). The projects one is rebuilt when a phone
     is rotated past 800px; without the order, the sections after it would be measured too early and overlap it. */

  /* ---------- about: pinned, words light up, then each skill system ignites ---------- */
  gsap
    .timeline({ scrollTrigger: { trigger: ".about", start: "top top", end: "+=220%", pin: true, refreshPriority: 4, scrub: 0.6 } })
    .to(".story .w", { opacity: 1, stagger: 0.08, ease: "none", duration: 0.3 })
    .from(".sysw", { y: 90, opacity: 0, stagger: 0.1, ease: "power3.out", duration: 0.45 }, "+=.1")
    .from(".systems .sun", { scale: 0, stagger: 0.1, ease: "back.out(3)", duration: 0.4 }, "<.05")
    .fromTo($$(".systems .mini").map((m) => orbits.of(m)), { g: 0 }, { g: 1, stagger: 0.1, ease: "back.out(1.8)", duration: 0.7 }, "<.1")
    .to({}, { duration: 0.4 });

  /* headings rise in */
  for (const h of $$(".rise")) gsap.from(h, { y: 90, opacity: 0, filter: "blur(14px)", duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 86%" } });

  /* each project, role and award gets a label on its timeline at the moment it is fully on screen,
     so a link can scroll straight to it */
  const lines: Partial<Record<"project" | "role" | "award", gsap.core.Timeline>> = {};
  runtime.itemY = (kind, index) => {
    const tl = lines[kind], st = tl?.scrollTrigger, at = tl?.labels[`item${index}`];
    return tl && st && at !== undefined ? Math.round(st.start + (st.end - st.start) * (at / tl.duration())) : null;
  };
  scope.add(() => (runtime.itemY = null));

  /* ---------- projects: fly to each planet, land, and the photo floods out from its centre ---------- */
  const holo = initHologram(scope, $(".stage"), $$(".panel .globe"), projects.map((p) => `/glyphs/glyph-${p.slug}.png`));
  const mm = gsap.matchMedia();
  /* a phone held sideways uses the wide layout even when it is under 800px across */
  mm.add({ wide: "(min-width:801px), (orientation:landscape) and (max-height:500px)", narrow: "(max-width:800px) and (orientation:portrait), (max-width:800px) and (min-height:501px)" }, (ctx) => {
    const at = ctx.conditions?.wide ? "74% 50%" : "50% 70%";
    const panels = $$(".panel");
    const beam = $(".beam i"), cnt = $("#cnt");
    gsap.set(panels.slice(1), { autoAlpha: 0 });
    /* when each logo starts to form, and when it lets go again as you fly into it */
    const forms: number[] = [], frees: number[] = [];
    const light = () => {
      const t = tl.time();
      let i = 0;
      while (i < panels.length - 1 && t >= forms[i + 1]) i++;
      cnt.textContent = two(i + 1);
      holo?.show(i, t < frees[i]);
    };
    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onUpdate: light,
      scrollTrigger: {
        trigger: ".stage",
        start: "top top",
        end: `+=${panels.length * 150}%`,
        pin: true,
        refreshPriority: 3,
        scrub: 0.7,
        onToggle: (s) => void (runtime.calm = s.isActive),
        onUpdate: (s) => void (beam.style.transform = `scaleY(${s.progress})`),
      },
    });
    panels.forEach((p, i) => {
      const media = $(".media", p), shade = $(".shade", p), facts = $$(".facts div", p), copy = $$(".copy > *", p), pl = $(".pl", p), fgi = $(".fgi", p), sys = orbits.of(pl);
      gsap.set(media, { clipPath: `circle(0% at ${at})` });
      gsap.set(facts, { y: 50, opacity: 0 });
      if (i > 0) {
        /* leave the last world at warp speed, then approach the next planet from far away */
        tl.to(panels[i - 1], { autoAlpha: 0, scale: 1.3, duration: 0.6, ease: "power2.in" })
          .to(K, { boost: 0.045, duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: 1 }, "<")
          .set(p, { autoAlpha: 1 });
        forms[i] = tl.duration();
        tl
          .fromTo(pl, { scale: 0.03, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, ease: "power3.out" })
          .fromTo(sys, { g: 0 }, { g: 1, duration: 0.8, ease: "back.out(1.7)" }, "<.3")
          .from(copy, { y: 70, opacity: 0, stagger: 0.08, duration: 0.6, ease: "power3.out" }, "<.25");
      } else forms[i] = 0;
      tl.to({}, { duration: i ? 1 : 0.6 });
      frees[i] = tl.duration() + 0.12;
      tl
        .to(pl, { scale: 5, opacity: 0, duration: 0.8, ease: "power2.in" })
        .to(media, { clipPath: `circle(150% at ${at})`, duration: 1 }, "<.15")
        .to(shade, { opacity: 1, duration: 1 }, "<")
        .fromTo($(".bgi", media), { scale: 1.3 }, { scale: 1, duration: 1 }, "<")
        .fromTo(fgi, { scale: 0.6, opacity: 0, y: 60 }, { scale: 1, opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, "<.35")
        .to(facts, { y: 0, opacity: 1, stagger: 0.1, duration: 0.5 }, "-=.45")
        .to({}, { duration: 0.9 })
        .addLabel(`item${i}`, "-=0.3");
    });
    light();
    lines.project = tl;
    return () => {
      runtime.calm = false;
      delete lines.project;
      orbits.systems.forEach((s) => (s.g = 1));
    };
  });

  /* ---------- experience: one flight path, one probe, one mission on screen at a time ---------- */
  const mzs = $$(".mz");
  const tfg = $<SVGPathElement>(".tfg"), len = tfg.getTotalLength(), wps = $$(".wp"), probe = $(".probe"), clip = $<SVGRectElement>("#tcr");
  /* waypoints are spread evenly along the path, however many missions there are */
  const WT = mzs.map((_, i) => (mzs.length > 1 ? 0.02 + (0.96 * i) / (mzs.length - 1) : 0.5));
  const PR = { t: WT[0] };
  wps.forEach((w, i) => {
    const q = tfg.getPointAtLength(len * WT[i]);
    w.style.left = q.x / 10 + "%";
    w.style.top = q.y / 2 + "%";
  });
  const setProbe = () => {
    const q = tfg.getPointAtLength(len * PR.t);
    probe.style.left = q.x / 10 + "%";
    probe.style.top = q.y / 2 + "%";
    clip.setAttribute("width", String(q.x));
    wps.forEach((w, i) => w.classList.toggle("on", PR.t >= WT[i] - 0.004));
  };
  setProbe();
  gsap.set(mzs.slice(1), { autoAlpha: 0 });
  const mtl = gsap.timeline({ scrollTrigger: { trigger: ".mis", start: "top top", end: `+=${mzs.length * 90}%`, pin: true, refreshPriority: 2, scrub: 0.6 } });
  mtl.to({}, { duration: 0.35 }).addLabel("item0", 0.15);
  lines.role = mtl;
  mzs.forEach((m, i) => {
    if (!i) return;
    const prev = mzs[i - 1];
    mtl
      .to(PR, { t: WT[i], duration: 1.1, ease: "power1.inOut", onUpdate: setProbe })
      .to($(".patch", prev), { rotateY: 90, scale: 0.7, duration: 0.4, ease: "power2.in" }, "<")
      .to([$(".mtxt", prev), $(".ghost", prev)], { y: -50, opacity: 0, duration: 0.4, ease: "power2.in" }, "<")
      .set(prev, { autoAlpha: 0 })
      .set(m, { autoAlpha: 1 })
      .from($(".patch", m), { rotateY: -90, scale: 0.7, duration: 0.5, ease: "back.out(1.6)" })
      .from($(".ghost", m), { x: 120, opacity: 0, duration: 0.5, ease: "power2.out" }, "<")
      .from($$(".mtxt > *:not(.payload)", m), { y: 40, opacity: 0, stagger: 0.06, duration: 0.4, ease: "power3.out" }, "<.05")
      .from($$(".payload li", m), { scale: 0, opacity: 0, stagger: 0.04, duration: 0.3, ease: "back.out(2.2)" }, "<.15")
      .to({}, { duration: 0.45 })
      .addLabel(`item${i}`, "-=0.25");
  });

  /* ---------- awards: the letters are a window onto the photo; they open while the same photo glides into its frame ---------- */
  const awA = $$(".aws"), awn = $("#awn");
  gsap.set(awA.slice(1), { autoAlpha: 0 });
  type Frame = { cx: number; cy: number; k: number; sx: number; sy: number };
  const frames: (Frame | null)[] = awA.map(() => null);
  const puts: (() => void)[] = [];
  function awFit() {
    const W = window.innerWidth, H = window.innerHeight, flat = W > H && H <= 500, mob = W < 800 && !flat;
    awA.forEach((a, i) => {
      const sv = $<SVGSVGElement>(".awsvg", a), ar = +sv.dataset.ar!, tx = $<SVGTextElement>(".amt", a);
      let fw = mob ? W * 0.88 : W * 0.5, fh = fw / ar;
      const mh = mob ? H * 0.3 : H * 0.62;
      if (fh > mh) {
        fh = mh;
        fw = fh * ar;
      }
      const fx = mob ? (W - fw) / 2 : W * 0.95 - fw, fy = mob ? H * 0.79 - fh : H * (flat ? 0.58 : 0.49) - fh / 2;
      sv.setAttribute("viewBox", `0 0 ${W} ${H}`);
      for (const e of [$<SVGElement>("image", a), $<SVGElement>(".amf", a), $<SVGElement>(".amc", a), $<SVGElement>(".amb", a)]) {
        e.setAttribute("x", String(fx));
        e.setAttribute("y", String(fy));
        e.setAttribute("width", String(fw));
        e.setAttribute("height", String(fh));
      }
      tx.setAttribute("x", String(fx + fw / 2));
      tx.setAttribute("y", String(fy + fh / 2));
      tx.setAttribute("font-size", String(Math.min((fw * 0.98) / ((tx.textContent ?? "").length * 0.64), fh * 0.8)));
      frames[i] = { cx: fx + fw / 2, cy: fy + fh / 2, k: mob ? 1 : Math.min(1.7, (W * 0.88) / fw), sx: W / 2, sy: mob ? fy + fh / 2 : H * 0.53 };
      puts[i]?.();
    });
  }
  const awT = gsap.timeline({
    scrollTrigger: {
      trigger: ".awstage",
      start: "top top",
      end: `+=${awA.length * 130}%`,
      pin: true,
      refreshPriority: 1,
      scrub: 0.6,
      onUpdate: (s) => void (awn.textContent = two(Math.min(awA.length, Math.floor(s.progress * awA.length * 0.999) + 1))),
    },
  });
  lines.award = awT;
  awA.forEach((a, i) => {
    /* s: how far the letters have opened, p: how far the photo has travelled to its frame */
    const q = { s: i ? 0.6 : 1, o: i ? 0 : 1, p: 0 };
    const tx = $<SVGTextElement>(".amt", a), flood = $<SVGElement>(".amf", a), border = $<SVGElement>(".amb", a), g = $<SVGGElement>(".amg", a), sv = $<SVGSVGElement>(".awsvg", a);
    const cnt = a.querySelector<HTMLElement>("[data-c]"), cv = { v: 0 };
    const put = () => {
      const F = frames[i];
      if (!F) return;
      const k = F.k + (1 - F.k) * q.p, x = F.sx + (F.cx - F.sx) * q.p, y = F.sy + (F.cy - F.sy) * q.p;
      g.setAttribute("transform", `translate(${x} ${y}) scale(${k}) translate(${-F.cx} ${-F.cy})`);
      tx.setAttribute("transform", `translate(${F.cx} ${F.cy}) scale(${q.s}) translate(${-F.cx} ${-F.cy})`);
      const fl = Math.max(0, Math.min(1, (q.s - 2.4) / 2.6));
      flood.setAttribute("opacity", String(fl));
      border.setAttribute("opacity", String(fl));
      sv.style.opacity = String(q.o);
    };
    puts[i] = put;
    if (i) awT.set(a, { autoAlpha: 1 }).to(q, { s: 1, o: 1, duration: 0.5, ease: "power2.out", onUpdate: put });
    awT
      .to({}, { duration: 0.25 })
      .to(q, { s: 5.2, duration: 1.2, ease: "power1.inOut", onUpdate: put })
      .to(q, { p: 1, duration: 1.2, ease: "power2.inOut", onUpdate: put }, "<")
      .from($$(".awinfo > *", a), { x: -50, opacity: 0, stagger: 0.08, duration: 0.5, ease: "power2.out" }, "-=.6")
      .from($(".awstat", a), { x: -50, opacity: 0, duration: 0.5, ease: "power2.out" }, "<.15");
    if (cnt) {
      const end = +cnt.dataset.c!;
      awT.fromTo(cv, { v: 0 }, { v: end, duration: 0.5, ease: "power1.out", onUpdate: () => void (cnt.textContent = Math.round(cv.v).toLocaleString("en-US")) }, "<");
      scope.add(() => (cnt.textContent = end.toLocaleString("en-US")));
    }
    awT.to({}, { duration: 0.6 }).addLabel(`item${i}`, "-=0.3");
    if (i < awA.length - 1) awT.to(a, { autoAlpha: 0, duration: 0.4, ease: "power1.inOut" });
  });
  awFit();
  scope.on(window, "resize", awFit);

  /* ---------- each section fades as the next one arrives, so its text never slides under the menu ---------- */
  const leave = (el: string, trigger: string, start: string, end: string) =>
    gsap.to(el, { opacity: 0, ease: "none", scrollTrigger: { trigger, start, end, scrub: true } });
  leave(".about", "#work", "top 95%", "top 45%");
  leave(".workhead", ".workhead", "top top", "+=170");
  leave(".stage", "#path", "top 95%", "top 40%");
  leave(".mis", "#awards", "top 95%", "top 50%");
  leave(".awstage", ".ticker", "top 95%", "top 50%");
  leave(".agent", "#contact", "top 90%", "top 45%");

  /* ---------- ask and contact reveals ---------- */
  gsap.from(".pr", { y: 60, opacity: 0, stagger: 0.1, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: ".prompts", start: "top 88%" } });
  gsap.from(".reach > *", { y: 50, opacity: 0, stagger: 0.12, duration: 1, ease: "expo.out", scrollTrigger: { trigger: ".reach", start: "top 95%" } });
  gsap.from(".bh", { scale: 0.25, rotate: -90, opacity: 0, ease: "none", scrollTrigger: { trigger: ".agent", start: "top 95%", end: "top 15%", scrub: true } });

  /* ---------- each section has its own light in the sky, and the guide explains it ---------- */
  const tip = $("#tip"), links = $$<HTMLAnchorElement>(".nav a"), pill = $(".nav .pill");
  let tipTimer = 0;
  const say = (text: string) => {
    window.clearInterval(tipTimer);
    let i = 0;
    tip.textContent = "";
    tipTimer = scope.interval(() => {
      tip.textContent = text.slice(0, ++i);
      if (i >= text.length) window.clearInterval(tipTimer);
    }, 22);
  };
  (Object.keys(scenes) as SectionId[]).forEach((id) => {
    ScrollTrigger.create({
      trigger: `#${id}`,
      start: "top 55%",
      end: "bottom 55%",
      onToggle(s) {
        if (!s.isActive) return;
        if (world.introDone || id !== "home") gsap.to(S, { aurora: 0, nebula: 0, dawn: 0, hole: 0, ...scenes[id].light, duration: 1.5, ease: "power2.out", overwrite: "auto" });
        say(scenes[id].tip);
        const a = links.find((n) => n.dataset.to === id);
        if (!a) return;
        links.forEach((n) => n.classList.toggle("act", n === a));
        gsap.to(pill, { x: a.offsetLeft, width: a.offsetWidth, duration: 0.5, ease: "expo.out" });
      },
    });
  });
  gsap.set(pill, { x: links[0].offsetLeft, width: links[0].offsetWidth });
  links[0].classList.add("act");
  /* the menu is smaller on a phone held sideways, so the highlight is placed again after a turn */
  scope.on(window, "resize", () => {
    const a = links.find((n) => n.classList.contains("act"));
    if (a) gsap.to(pill, { x: a.offsetLeft, width: a.offsetWidth, duration: 0.3, ease: "expo.out", overwrite: true });
  });
  scope.add(() => {
    links.forEach((n) => n.classList.remove("act"));
    tip.textContent = scenes.home.tip;
  });

  /* ---------- cursor and magnetic buttons ---------- */
  if (fine) {
    const c = $(".cur"), r = $(".ring");
    gsap.set([c, r], { xPercent: -50, yPercent: -50 });
    const cx = gsap.quickTo(c, "x", { duration: 0.08 }), cy = gsap.quickTo(c, "y", { duration: 0.08 });
    const rx = gsap.quickTo(r, "x", { duration: 0.35, ease: "power3" }), ry = gsap.quickTo(r, "y", { duration: 0.35, ease: "power3" });
    scope.on<PointerEvent>(window, "pointermove", (e) => {
      cx(e.clientX);
      cy(e.clientY);
      rx(e.clientX);
      ry(e.clientY);
    });
    for (const el of $$("[data-cur]")) {
      scope.on(el, "pointerenter", () => {
        r.classList.add("on");
        r.textContent = el.dataset.cur ?? "";
      });
      scope.on(el, "pointerleave", () => {
        r.classList.remove("on");
        r.textContent = "";
      });
    }
    for (const el of $$(".mag,.pr")) {
      const x = gsap.quickTo(el, "x", { duration: 0.5, ease: "elastic.out(1,.4)" }), y = gsap.quickTo(el, "y", { duration: 0.5, ease: "elastic.out(1,.4)" });
      scope.on<PointerEvent>(el, "pointermove", (e) => {
        const b = el.getBoundingClientRect();
        x((e.clientX - b.left - b.width / 2) * 0.3);
        y((e.clientY - b.top - b.height / 2) * 0.3);
      });
      scope.on(el, "pointerleave", () => {
        x(0);
        y(0);
      });
    }
  }
}
