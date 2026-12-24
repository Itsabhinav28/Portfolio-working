"use client";

/* eslint-disable @next/next/no-img-element */
import gsap from "gsap";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { starters, type AgentAnswer, type AgentCard } from "@/content/agent";
import { agentBus } from "@/lib/agent-bus";
import { finePointer, goTo, prefersReducedMotion, runtime } from "@/lib/runtime";
import { world } from "@/lib/motion/scope";
import { voice, type VoiceState } from "@/lib/voice";
import type { Effect } from "@/content/eggs";
import type { SectionId } from "@/content/site";

type Msg =
  | { id: number; role: "me"; text: string }
  | { id: number; role: "bot"; phase: "thinking" | "typing" | "done"; text: string; full?: AgentAnswer };

const IDLE = "online · answers from Abhinav's profile";
const BASIC = "basic mode · AI engine offline, answers are simple lookups";
const OFFLINE: AgentAnswer = {
  answer: "I couldn't reach my answer engine just now. Try one of the suggested questions, or write to Abhinav directly from the contact section.",
  sources: [{ label: "Contact", to: "contact" }],
};

/* the browser's own speech engines: free, no key, nothing on our server */
type Recognizer = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
const recognizerClass = () => {
  const w = window as unknown as { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const pickVoice = () => {
  const en = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  return en.find((v) => /natural|google uk english male|daniel|samantha/i.test(v.name)) ?? en.find((v) => v.default) ?? en[0];
};

export function AgentConsole() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<string[]>([]);
  const [basic, setBasic] = useState(false);
  const [canHear, setCanHear] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const [sound, setSound] = useState(false);
  const [micNote, setMicNote] = useState("");
  const [natural, setNatural] = useState<VoiceState>({ phase: "off", pct: 0 });

  const drawer = useRef<HTMLElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const from = useRef<HTMLElement | null>(null);
  const first = useRef(true);
  const nextId = useRef(1);
  const busyRef = useRef(false);
  const timers = useRef<number[]>([]);
  const gagUsed = useRef(false);
  const msgsRef = useRef<Msg[]>([]);
  msgsRef.current = msgs;
  const rec = useRef<Recognizer | null>(null);
  const soundRef = useRef(false);
  soundRef.current = sound;

  /* read an answer aloud, one sentence at a time so long answers are not cut off */
  const say = (text: string) => {
    if (!soundRef.current) return;
    /* the natural voice when it is loaded, the browser's own voice until then */
    if (voice.say(text) || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const v = pickVoice();
    for (const part of text.match(/[^.!?]+[.!?]*/g) ?? [text]) {
      const u = new SpeechSynthesisUtterance(part.trim());
      if (v) u.voice = v;
      u.lang = v?.lang ?? "en-US";
      u.rate = 1.03;
      window.speechSynthesis.speak(u);
    }
  };
  const hush = () => {
    voice.stop();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  };

  const patch = (id: number, change: Partial<Extract<Msg, { role: "bot" }>>) =>
    setMsgs((list) => list.map((m) => (m.id === id && m.role === "bot" ? { ...m, ...change } : m)));

  /* page effects an answer can set off */
  const play = (effect: Effect) => {
    if (effect === "contact") {
      timers.current.push(window.setTimeout(() => { setOpen(false); goTo("contact"); }, 1400));
      return;
    }
    if (prefersReducedMotion()) return;
    if (effect === "barrel_roll") {
      gsap.fromTo(drawer.current, { rotation: 0 }, { rotation: 360, duration: 1.2, ease: "power2.inOut", clearProps: "rotation", overwrite: "auto" });
      gsap.to(world.spin, { y: world.spin.y + Math.PI * 4, duration: 1.4, ease: "power2.inOut" });
    } else {
      /* let the sky show through the chat's backdrop while the stars rush past */
      gsap.timeline().to(world.warp, { boost: 0.11, duration: 0.9, ease: "power2.in" }).to(world.warp, { boost: 0, duration: 1.6, ease: "power2.out" }, "+=1.8");
      gsap.timeline().to(scrim.current, { opacity: 0.15, duration: 0.6 }).to(scrim.current, { opacity: 1, duration: 0.9 }, "+=3");
    }
  };

  /* ask a question: a suggested one answers from local data, anything else goes to the server */
  const ask = useCallback(async (question: string, starter?: AgentAnswer) => {
    if (busyRef.current) return;
    hush();
    busyRef.current = true;
    setBusy(true);
    setOpen(true);
    setAsked((a) => (a.includes(question) ? a : [...a, question]));

    const history = msgsRef.current
      .filter((m) => m.role === "me" || m.phase === "done")
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));
    const meId = nextId.current++;
    const botId = nextId.current++;
    setMsgs((list) => [...list, { id: meId, role: "me", text: question }, { id: botId, role: "bot", phase: "thinking", text: "" }]);

    const reduced = prefersReducedMotion();
    let full: AgentAnswer;
    if (starter) {
      if (!reduced) await new Promise((r) => timers.current.push(window.setTimeout(r, 850)));
      full = starter;
    } else {
      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, history, gagUsed: gagUsed.current }),
        });
        const data = (await res.json()) as Partial<AgentAnswer> & { mode?: string };
        if (data.mode !== "egg") setBasic(data.mode === "basic");
        if (data.link) gagUsed.current = true;
        full = typeof data.answer === "string" && data.answer ? { answer: data.answer, sources: data.sources ?? [], cards: data.cards, fit: data.fit, link: data.link, effect: data.effect } : OFFLINE;
      } catch {
        full = OFFLINE;
      }
    }

    const finish = () => {
      patch(botId, { phase: "done", text: full.answer, full });
      busyRef.current = false;
      setBusy(false);
      if (full.effect) play(full.effect);
    };
    say(full.answer);
    if (reduced) return finish();

    const words = full.answer.split(" ");
    let i = 0;
    patch(botId, { phase: "typing", text: "" });
    const t = window.setInterval(() => {
      i++;
      patch(botId, { text: words.slice(0, i).join(" ") });
      if (i >= words.length) {
        window.clearInterval(t);
        finish();
      }
    }, 32);
    timers.current.push(t);
  }, []);

  /* voice: show the controls only where the browser has them */
  useEffect(() => {
    setCanHear(!!recognizerClass());
    setCanSpeak("speechSynthesis" in window || voice.supported());
    voice.onChange(setNatural);
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
    return () => {
      rec.current?.abort();
      hush();
    };
  }, []);
  useEffect(() => {
    if (open) return;
    rec.current?.abort();
    hush();
  }, [open]);

  const toggleMic = () => {
    if (listening) return rec.current?.stop();
    const Rec = recognizerClass();
    if (!Rec || busyRef.current) return;
    hush();
    setMicNote("");
    setSound(true);
    soundRef.current = true;
    if (voice.supported()) voice.start();
    const r = new Rec();
    rec.current = r;
    r.lang = "en-IN";
    r.interimResults = true;
    r.continuous = false;
    let heard = "";
    r.onresult = (e) => {
      heard = Array.from(e.results, (x) => x[0].transcript).join(" ").trim();
      if (input.current) input.current.value = heard;
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setMicNote("Microphone is blocked. Allow it in your browser to talk.");
      else if (e.error === "no-speech") setMicNote("I didn't catch that. Tap the mic and try again.");
    };
    r.onend = () => {
      setListening(false);
      rec.current = null;
      if (!heard || !input.current) return;
      input.current.value = "";
      const known = starters.find((s) => s.q.toLowerCase() === heard.toLowerCase());
      void ask(heard.slice(0, 400), known);
    };
    try {
      r.start();
      setListening(true);
    } catch {
      setMicNote("Couldn't start the microphone.");
    }
  };

  const toggleSound = () => {
    if (sound) hush();
    else if (voice.supported()) voice.start();
    setSound(!sound);
  };

  /* buttons anywhere on the page, and the keyboard */
  useEffect(() => {
    const off = agentBus.subscribe((e) => {
      if (e.type === "close") return setOpen(false);
      if (e.from) from.current = e.from;
      if (e.type === "toggle") return setOpen((v) => !v);
      if (e.starter !== undefined && starters[e.starter]) void ask(starters[e.starter].q, starters[e.starter]);
      else setOpen(true);
    });
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const pending = timers.current;
    return () => {
      off();
      window.removeEventListener("keydown", onKey);
      pending.forEach((t) => window.clearTimeout(t));
    };
  }, [ask]);

  /* the console grows out of whatever was pressed and shrinks back into it */
  useEffect(() => {
    const d = drawer.current;
    const s = scrim.current;
    if (!d || !s) return;
    if (first.current) {
      first.current = false;
      gsap.set([d, s], { autoAlpha: 0 });
      return;
    }
    runtime.lenis?.[open ? "stop" : "start"]();
    document.querySelector("main")?.toggleAttribute("inert", open);

    if (prefersReducedMotion()) {
      gsap.set([d, s], { autoAlpha: open ? 1 : 0, x: 0, y: 0, scale: 1 });
    } else {
      let dx = 0;
      let dy = 40;
      if (from.current?.isConnected) {
        const r = from.current.getBoundingClientRect();
        dx = (r.left + r.width / 2 - window.innerWidth / 2) * 0.8;
        dy = (r.top + r.height / 2 - window.innerHeight / 2) * 0.8;
      }
      gsap.to(s, { autoAlpha: open ? 1 : 0, duration: 0.45, overwrite: true });
      if (open) {
        gsap.fromTo(d, { x: dx, y: dy, scale: 0.12, autoAlpha: 0, borderRadius: 80 }, { x: 0, y: 0, scale: 1, autoAlpha: 1, borderRadius: 28, duration: 0.75, ease: "expo.out", overwrite: true });
        const hello = d.querySelectorAll(".hello > *, .qcard");
        if (hello.length) gsap.fromTo(hello, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, delay: 0.18, ease: "power3.out", overwrite: true });
      } else {
        gsap.to(d, { x: dx, y: dy, scale: 0.12, autoAlpha: 0, borderRadius: 80, duration: 0.45, ease: "power3.in", overwrite: true });
      }
    }
    if (open) {
      const t = window.setTimeout(() => finePointer() && input.current?.focus(), 350);
      return () => window.clearTimeout(t);
    }
    from.current?.focus?.({ preventScroll: true });
  }, [open]);

  /* keep the newest line in view */
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [msgs]);

  const jump = (to: SectionId, item?: AgentCard["item"]) => {
    setOpen(false);
    goTo(to, item);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const v = input.current?.value.trim();
    if (!v || !input.current) return;
    input.current.value = "";
    const known = starters.find((s) => s.q.toLowerCase() === v.toLowerCase());
    void ask(v.slice(0, 400), known);
  };

  const rest = starters.filter((s) => !asked.includes(s.q));

  return (
    <>
      <div className="scrim" ref={scrim} onClick={() => setOpen(false)} />
      <aside className={`drawer${busy ? " busy" : ""}`} ref={drawer} role="dialog" aria-modal="true" aria-label="AI agent chat" aria-hidden={!open}>
        <div className="dh">
          <span className="orb" aria-hidden="true" />
          <span className="who">
            <b>abhinav.ai</b>
            <span>{listening ? "listening… speak now" : busy ? "thinking…" : micNote || (sound && natural.phase === "loading" ? `loading natural voice… ${natural.pct}% (one time)` : basic ? BASIC : IDLE)}</span>
          </span>
          <kbd>esc</kbd>
          {canSpeak ? (
            <button type="button" className={`snd${sound ? " on" : ""}`} aria-label={sound ? "Turn spoken answers off" : "Turn spoken answers on"} aria-pressed={sound} title={sound ? "Spoken answers on" : "Spoken answers off"} onClick={toggleSound}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                {sound ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
              </svg>
            </button>
          ) : null}
          <button type="button" aria-label="Close chat" onClick={() => setOpen(false)}>
            ✕
          </button>
        </div>

        <div className="log" ref={log} data-lenis-prevent aria-live="polite">
          {msgs.length === 0 ? (
            <div className="hello">
              <h3>Ask me anything about Abhinav.</h3>
              <p>I answer from his real work: roles, projects, stack and awards. Start with one of these, or type your own.</p>
              <div className="qgrid">
                {starters.map((s) => (
                  <button type="button" className="qcard" key={s.q} onClick={() => void ask(s.q, s)}>
                    <small>{s.tag}</small>
                    <b>{s.q}</b>
                    <i>↗</i>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            msgs.map((m) =>
              m.role === "me" ? (
                <div className="msg me" key={m.id}>
                  {m.text}
                </div>
              ) : (
                <div className="row" key={m.id}>
                  <span className={`orb sm${m.phase === "done" ? "" : " live"}`} aria-hidden="true" />
                  <div className="body">
                    {m.phase === "thinking" ? (
                      <div className="think">
                        <u>
                          <i />
                          <i />
                          <i />
                        </u>
                        <span>scanning Abhinav&apos;s profile</span>
                      </div>
                    ) : (
                      <div className={`msg${m.phase === "typing" ? " typing" : ""}`}>{m.text}</div>
                    )}
                    {m.phase === "done" && m.full ? <Extras a={m.full} jump={jump} /> : null}
                  </div>
                </div>
              ),
            )
          )}
        </div>

        <div className="sug">
          {!busy && asked.length > 0
            ? rest.map((s) => (
                <button type="button" key={s.q} onClick={() => void ask(s.q, s)}>
                  {s.q}
                </button>
              ))
            : null}
        </div>

        <form className="inp" onSubmit={onSubmit}>
          <label htmlFor="q" className="sr">
            Ask a question
          </label>
          <input ref={input} id="q" type="text" placeholder={listening ? "Listening…" : canHear ? "Ask, or tap the mic to talk…" : "Ask about roles, projects, stack…"} autoComplete="off" maxLength={400} />
          {canHear ? (
            <button type="button" className={`mic${listening ? " rec" : ""}`} aria-label={listening ? "Stop listening" : "Ask by voice"} aria-pressed={listening} disabled={busy && !listening} onClick={toggleMic}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="3.5" width="6" height="11" rx="3" />
                <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" />
              </svg>
            </button>
          ) : null}
          <button type="submit" aria-label="Send" disabled={busy}>
            ↑
          </button>
        </form>
      </aside>
    </>
  );
}

/* what follows an answer: a fit report, a card that jumps to the source, and source links */
function Extras({ a, jump }: { a: AgentAnswer; jump: (to: SectionId, item?: AgentCard["item"]) => void }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setGrown(true)));
    return () => cancelAnimationFrame(r);
  }, []);
  return (
    <>
      {a.fit ? (
        <div className="fit pop">
          {a.fit.map(([label, pct]) => (
            <div key={label}>
              <span>
                {label} · {pct}%
              </span>
              <u>
                <i style={{ width: grown ? `${pct}%` : 0 }} />
              </u>
            </div>
          ))}
        </div>
      ) : null}
      {a.cards?.length ? (
        <div className="mcards pop">
          {a.cards.map((c) => (
            <button type="button" className="mcard" key={c.title} onClick={() => jump(c.to, c.item)}>
              <img className={c.logo ? "logo" : undefined} src={c.img} alt="" />
              <span>
                <b>{c.title}</b>
                <small>{c.sub}</small>
              </span>
              <i>→</i>
            </button>
          ))}
        </div>
      ) : null}
      {a.link ? (
        <div className="src pop">
          <a href={a.link.href} target="_blank" rel="noopener noreferrer">
            {a.link.label} ↗
          </a>
        </div>
      ) : null}
      {a.sources.length ? (
        <div className="src pop">
          {a.sources.map((s) => (
            <button type="button" key={s.to} onClick={() => jump(s.to)}>
              ↗ {s.label}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}
