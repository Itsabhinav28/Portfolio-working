"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/runtime";

export type VoicePhase = "idle" | "listening" | "thinking" | "speaking";

const LABEL: Record<VoicePhase, string> = {
  idle: "tap the orb to talk",
  listening: "listening",
  thinking: "thinking",
  speaking: "speaking",
};
const ORB_ACTION: Record<VoicePhase, string> = {
  idle: "Start talking",
  listening: "Stop listening and send",
  thinking: "Thinking",
  speaking: "Interrupt and talk",
};

/* The talking orb: it turns slowly while idle, swells with your voice while it listens,
   spins up while it thinks, and pulses with its own voice while it speaks. */
export function VoiceStage({ phase, caption, words, progress, note, level, onOrb, onExit, children }: {
  phase: VoicePhase;
  caption: string;
  /* the answer as words: each lights up as it is spoken */
  words?: string[];
  /* how far through the answer the voice is, 0 to 1 */
  progress: () => number;
  note?: string;
  /* loudness 0 to 1, or -1 when there is no reading */
  level: () => number;
  onOrb: () => void;
  onExit: () => void;
  children?: ReactNode;
}) {
  const orb = useRef<HTMLButtonElement>(null);
  const text = useRef<HTMLDivElement>(null);
  /* follow the words as they appear, so a long answer never runs off the screen */
  useEffect(() => {
    if (text.current && phase !== "idle" && !words) text.current.scrollTop = text.current.scrollHeight;
  }, [caption, phase, words]);
  const line = useRef<HTMLParagraphElement>(null);
  const progressRef = useRef(progress);
  const lit = useRef(-1);
  useEffect(() => {
    lit.current = -1;
  }, [words]);
  const phaseRef = useRef(phase);
  const levelRef = useRef(level);
  useEffect(() => {
    phaseRef.current = phase;
    levelRef.current = level;
    progressRef.current = progress;
  });

  useEffect(() => {
    const still = prefersReducedMotion();
    let raf = 0;
    let shown = 0;
    const tick = (t: number) => {
      /* light the words up to the one being spoken, and keep that one in view */
      const spans = line.current?.children;
      if (spans?.length) {
        const at = Math.min(spans.length, Math.floor(progressRef.current() * spans.length));
        if (at !== lit.current) {
          for (let i = Math.max(0, Math.min(at, lit.current) - 1); i < spans.length && i <= Math.max(at, lit.current); i++) spans[i].className = i < at ? "said" : i === at ? "now" : "";
          lit.current = at;
          const now = spans[Math.min(at, spans.length - 1)] as HTMLElement;
          const box = text.current;
          if (box && at < spans.length) box.scrollTop = now.offsetTop - box.offsetTop - box.clientHeight * 0.45;
        }
      }
      raf = requestAnimationFrame(tick);
      if (still) return;
      const p = phaseRef.current;
      let target = 0;
      if (p === "listening" || p === "speaking") {
        const live = levelRef.current();
        /* no reading: breathe, a little livelier when it is the one talking */
        target = live >= 0 ? live : p === "speaking" ? 0.4 + 0.3 * Math.sin(t / 130) * Math.sin(t / 470) : 0.16 + 0.1 * Math.sin(t / 380);
      } else if (p === "thinking") target = 0.2 + 0.12 * Math.sin(t / 160);
      shown += (target - shown) * (target > shown ? 0.35 : 0.12);
      orb.current?.style.setProperty("--lvl", shown.toFixed(3));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="vstage">
      <button type="button" className={`vorb ${phase}`} ref={orb} onClick={onOrb} aria-label={ORB_ACTION[phase]} disabled={phase === "thinking"}>
        <span className="ticks" />
        <span className="halo" />
        <span className="vr r3" />
        <span className="vr r1" />
        <span className="vr r2" />
        <span className="core" />
      </button>
      <div className={`vstate ${phase}`} aria-live="polite">
        <i />
        {LABEL[phase]}
      </div>
      <div className="vtext" ref={text} data-lenis-prevent>
        {words ? (
          <p className="vcap kara" ref={line} key={words.length + words[0]}>
            {words.map((w, i) => (
              <span key={i}>{w} </span>
            ))}
          </p>
        ) : (
          <p className={`vcap${phase === "listening" ? " you" : ""}`}>{caption}</p>
        )}
        {children}
      </div>
      {note ? <div className="vnote">{note}</div> : null}
      <button type="button" className="vexit" onClick={onExit}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <rect x="3" y="6.5" width="18" height="11" rx="2.5" />
          <path d="M7 10.5h.01M11 10.5h.01M15 10.5h.01M17.5 10.5h.01M8 14h8" />
        </svg>
        Type instead
      </button>
    </div>
  );
}
