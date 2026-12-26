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
        d.deltaY = way * Math.min(Math.abs(d.deltaY), Math.max(0, window.innerHeight * 0.26 - ahead));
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

  /* pinned sections are measured again once fonts and images have settled */
  const refresh = () => !scope.disposed && ScrollTrigger.refresh();
  scope.on(window, "load", refresh);
  void document.fonts?.ready.then(refresh);

  return () => scope.dispose();
}
