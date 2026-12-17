"use client";

import { useEffect } from "react";

/* Loads the animation layer after the page is interactive, so the content is readable first. */
export function Motion() {
  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    import("@/lib/motion")
      .then((m) => {
        if (!cancelled) stop = m.startMotion();
      })
      .catch((err) => {
        /* if the animation code cannot load, fall back to the plain page instead of leaving the intro curtain up */
        console.error(err);
        document.documentElement.classList.add("rm");
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);
  return null;
}
