import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { runtime } from "@/lib/runtime";
import { initOrbits } from "./orbits";
import { initPortrait } from "./portrait";
import { buildScenes } from "./scenes";
import { resetWorld, Scope, world } from "./scope";
import { initSky } from "./sky";
import { initSpaceman } from "./spaceman";

/* Starts every animation on the page and returns one function that undoes all of it.
   With reduced motion on, nothing here runs except laying out the tech-icon orbits: the page is a plain readable document. */
export function startMotion(): () => void {
  const scope = new Scope();
  const orbits = initOrbits(scope);
  if (document.documentElement.classList.contains("rm")) return () => scope.dispose();

  gsap.registerPlugin(ScrollTrigger);
  resetWorld();
  const fine = window.matchMedia("(hover:hover)").matches;

  /* smooth scrolling drives every scroll-linked scene */
  const lenis = new Lenis({
    lerp: 0.085,
    /* among the projects a hard flick may not run far ahead of what is on screen, so they pass at one steady pace */
    virtualScroll(d) {
      if (runtime.calm && d.event.type === "wheel") {
        const way = Math.sign(d.deltaY), ahead = (lenis.targetScroll - lenis.animatedScroll) * way;
        d.deltaY = way * Math.min(Math.abs(d.deltaY), Math.max(0, window.innerHeight * 0.45 - ahead));
      }
      return true;
    },
  });
  runtime.lenis = lenis;
  lenis.on("scroll", ScrollTrigger.update);
  scope.tick((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  scope.add(() => {
    lenis.destroy();
    runtime.lenis = null;
  });

  scope.tick((t) => orbits.draw(t));
  ScrollTrigger.addEventListener("refresh", orbits.measure);
  scope.add(() => ScrollTrigger.removeEventListener("refresh", orbits.measure));

  initSky(scope);
  initPortrait(scope);
  initSpaceman(scope);

  const ctx = gsap.context(() => buildScenes(scope, orbits, lenis, fine));
  scope.add(() => ctx.revert());

  /* the contact form's "transmit": a shockwave across the sky */
  runtime.signal = () => {
    gsap.fromTo(world.light, { nova: 0.9 }, { nova: 0, duration: 1.8, ease: "power2.out" });
    gsap.fromTo(world.warp, { boost: 0.05 }, { boost: 0, duration: 1.6, ease: "power2.out" });
  };
  scope.add(() => (runtime.signal = null));

  /* a far menu jump: fade out, move, put every scroll scene in its final state, fade back in.
     Scrolling there instead would race through all the sections in between. */
  const main = document.querySelector("main")!;
  let hop: gsap.core.Timeline | null = null;
  const land = (y: number) => {
    lenis.scrollTo(y, { immediate: true, force: true });
    ScrollTrigger.update();
    for (const s of ScrollTrigger.getAll()) {
      /* only scenes with a catch-up delay have a tween here; the rest are already in place */
      const lag: unknown = s.getTween();
      if (lag instanceof gsap.core.Tween) lag.progress(1);
    }
  };
  runtime.jump = (y) => {
    if (!hop?.isActive() && Math.abs(y - window.scrollY) < window.innerHeight * 1.2) return false;
    hop?.kill();
    hop = gsap
      .timeline()
      .to(main, { opacity: 0, duration: 0.22, ease: "power1.in" })
      .add(() => land(y))
      .fromTo(world.warp, { boost: 0.05 }, { boost: 0, duration: 0.9, ease: "power2.out", immediateRender: false })
      .to(main, { opacity: 1, duration: 0.4, ease: "power1.out", clearProps: "opacity" }, "<.05");
    return true;
  };
  scope.add(() => {
    hop?.kill();
    main.style.opacity = "";
    runtime.jump = null;
  });

  /* Turning a phone or resizing the window changes the page height, so the same pixel is a different section.
     Remember how far into which section the visitor is, and put them back there once everything is measured again. */
  const sections = [...main.querySelectorAll<HTMLElement>("section[id]")];
  let place: { el: HTMLElement; part: number } | null = null, width = window.innerWidth, settle = 0;
  lenis.on("scroll", () => {
    if (window.innerWidth !== width) return;
    const el = sections.findLast((s) => s.getBoundingClientRect().top <= 1);
    const r = el?.getBoundingClientRect();
    place = el && r ? { el, part: -r.top / r.height } : null;
  });
  scope.on(window, "resize", () => {
    if (window.innerWidth === width && !settle) return;
    window.clearTimeout(settle);
    settle = window.setTimeout(() => {
      settle = 0;
      ScrollTrigger.refresh();
      lenis.resize();
      if (place) {
        const r = place.el.getBoundingClientRect();
        land(r.top + window.scrollY + place.part * r.height);
      }
      width = window.innerWidth;
    }, 300);
  });
  scope.add(() => window.clearTimeout(settle));

  /* pinned sections are measured again once fonts and images have settled */
  const refresh = () => !scope.disposed && ScrollTrigger.refresh();
  scope.on(window, "load", refresh);
  void document.fonts?.ready.then(refresh);

  return () => scope.dispose();
}
