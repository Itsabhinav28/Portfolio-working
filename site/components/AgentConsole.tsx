"use client";

/* eslint-disable @next/next/no-img-element */
import gsap from "gsap";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { starters, type AgentAnswer, type AgentCard } from "@/content/agent";
import { agentBus } from "@/lib/agent-bus";
import { finePointer, goTo, prefersReducedMotion, runtime } from "@/lib/runtime";
import { world } from "@/lib/motion/scope";
import { voice, type VoiceState } from "@/lib/voice";
import { micLevel } from "@/lib/mic-level";
import { VoiceStage, type VoicePhase } from "./VoiceStage";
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
  onaudiostart: (() => void) | null;
};
const recognizerClass = () => {
  const w = window as unknown as { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const pickVoice = () => {
  const en = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  return en.find((v) => /natural|google uk english male|daniel|samantha/i.test(v.name)) ?? en.find((v) => v.default) ?? en[0];
};

/* what the voice should actually say: no symbols, and addresses read the way a person reads them */
const forSpeech = (text: string) =>
  text
    .replace(/[*_#`→↗]/g, " ")
    .replace(/(\w)@(\w)/g, "$1 at $2")
    .replace(/(\w)\.(com|in|app|ai|dev|io|org)\b/g, "$1 dot $2")
    .replace(/&/g, " and ")
    .replace(/\s+/g, " ")
    .trim();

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
  const [voiceMode, setVoiceMode] = useState(false);
  const [talking, setTalking] = useState(false);
  const [heard, setHeard] = useState("");
  const [spoken, setSpoken] = useState("");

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

  const voiceModeRef = useRef(false);
  voiceModeRef.current = voiceMode;
  /* in voice mode: listen again once the answer has been spoken */
  const relisten = useRef(false);
  const browserTalk = useRef(0);
  /* set when listening is cancelled, so half-heard words are thrown away instead of sent */
  const discard = useRef(false);
  /* where the browser's own voice is in the answer, in words */
  const bro = useRef({ total: 1, base: 0, at: 0, word: -1 });

  /* read an answer aloud: the natural voice when it is loaded, the browser's own voice until then */
  const say = (raw: string) => {
    if (!soundRef.current) return;
    const text = forSpeech(raw);
    setSpoken(raw);
    relisten.current = voiceModeRef.current;
    if (voice.say(text) || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const v = pickVoice();
    const parts = text.match(/[^.!?]+[.!?]*/g) ?? [text];
    const token = ++browserTalk.current;
    const over = () => token === browserTalk.current && setTalking(false);
    const count = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
    bro.current = { total: Math.max(1, count(text)), base: 0, at: 0, word: -1 };
    let before = 0;
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part.trim());
      const base = before;
      before += count(part);
      u.onstart = () => token === browserTalk.current && (bro.current = { ...bro.current, base, at: performance.now(), word: -1 });
      /* exact word positions where the browser reports them, a steady estimate where it does not */
      u.onboundary = (e) => token === browserTalk.current && (bro.current.word = base + count(part.trim().slice(0, e.charIndex)));
      if (v) u.voice = v;
      u.lang = v?.lang ?? "en-US";
      u.rate = 1.03;
      if (i === parts.length - 1) u.onend = u.onerror = over;
      window.speechSynthesis.speak(u);
    });
    setTalking(true);
    /* some phones never report that speech ended, so check for ourselves */
    const watch = window.setInterval(() => {
      if (token !== browserTalk.current) return window.clearInterval(watch);
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) return;
      window.clearInterval(watch);
      over();
    }, 500);
    timers.current.push(watch);
  };
  const hush = () => {
    browserTalk.current++;
    voice.stop();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setTalking(false);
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
    setMicNote("");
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
      if (!reduced && !soundRef.current) await new Promise((r) => timers.current.push(window.setTimeout(r, 850)));
      full = starter;
    } else {
      /* if the answer is taking a moment, say a short line at once so there is no dead air */
      const filler = window.setTimeout(() => soundRef.current && voice.filler(), 350);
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
      window.clearTimeout(filler);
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
    voice.onTalking(setTalking);
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
    return () => {
      discard.current = true;
      rec.current?.abort();
      micLevel.stop();
      hush();
    };
  }, []);
  useEffect(() => {
    if (open) return;
    relisten.current = false;
    discard.current = true;
    rec.current?.abort();
    hush();
    setVoiceMode(false);
  }, [open]);

  const listen = () => {
    const Rec = recognizerClass();
    if (!Rec || busyRef.current || rec.current) return;
    hush();
    relisten.current = false;
    discard.current = false;
    setMicNote("");
    setHeard("");
    const r = new Rec();
    rec.current = r;
    r.lang = "en-IN";
    r.interimResults = true;
    r.continuous = false;
    let said = "";
    /* Safari says nothing at all when the microphone is refused, so give up if it never opens.
       Hearing anything at all also counts as open, for browsers that do not report the mic starting. */
    let live = false;
    r.onresult = (e) => {
      live = true;
      said = Array.from(e.results, (x) => x[0].transcript).join(" ").trim();
      setHeard(said);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setMicNote("Microphone is blocked. Allow it in your browser to talk.");
      else if (e.error === "no-speech") setMicNote("I didn't catch that. Tap the orb and try again.");
      else if (e.error !== "aborted") setMicNote("Voice input isn't working in this browser right now. You can type instead.");
    };
    r.onaudiostart = () => { live = true; };
    const giveUp = window.setTimeout(() => {
      if (live || rec.current !== r) return;
      discard.current = true;
      r.abort();
      r.onend?.();
      setMicNote("I can't reach the microphone. Allow it in your browser settings, or type instead.");
    }, 9000);
    timers.current.push(giveUp);
    r.onend = () => {
      window.clearTimeout(giveUp);
      if (rec.current !== r) return;
      setListening(false);
      micLevel.stop();
      rec.current = null;
      if (!said || discard.current) return;
      const known = starters.find((s) => s.q.toLowerCase().replace(/\W/g, "") === said.toLowerCase().replace(/\W/g, ""));
      void ask(said.slice(0, 400), known);
    };
    try {
      r.start();
      setListening(true);
      void micLevel.start();
    } catch {
      rec.current = null;
      setMicNote("Couldn't start the microphone.");
    }
  };

  /* voice mode: the orb takes over the chat and the conversation runs hands-free */
  const enterVoice = () => {
    setVoiceMode(true);
    setSound(true);
    soundRef.current = true;
    if (voice.supported()) voice.start();
    listen();
  };
  const exitVoice = () => {
    relisten.current = false;
    discard.current = true;
    rec.current?.abort();
    hush();
    setVoiceMode(false);
  };
  const onOrb = () => {
    if (listening) return rec.current?.stop();
    if (talking) {
      /* interrupt: stop talking now, and listen as soon as the answer has finished printing */
      hush();
      if (!busyRef.current) return listen();
      relisten.current = true;
      return;
    }
    if (!busyRef.current) listen();
  };
  /* voice mode takes the whole screen: the page fades out and the stars rush past once */
  useEffect(() => {
    const el = document.documentElement;
    /* the fade is switched on only around voice mode: left on always, it breaks the intro's entrance of the nav and the astronaut */
    let t = 0;
    if (voiceMode) el.classList.add("vfade");
    else t = window.setTimeout(() => el.classList.remove("vfade"), 800);
    el.classList.toggle("voice", voiceMode);
    if (voiceMode && !prefersReducedMotion()) gsap.timeline().to(world.warp, { boost: 0.09, duration: 0.5, ease: "power2.in" }).to(world.warp, { boost: 0, duration: 1.4, ease: "power2.out" });
    return () => {
      window.clearTimeout(t);
      el.classList.remove("voice");
    };
  }, [voiceMode]);
  useEffect(() => {
    if (!voiceMode || !relisten.current || talking || busy || listening) return;
    relisten.current = false;
    const t = window.setTimeout(listen, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceMode, talking, busy, listening]);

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

  /* what the orb shows */
  const phase: VoicePhase = listening ? "listening" : talking ? "speaking" : busy ? "thinking" : "idle";
  const lastBot = msgs.findLast((m) => m.role === "bot") as Extract<Msg, { role: "bot" }> | undefined;
  const lastMe = msgs.findLast((m) => m.role === "me");
  const caption =
    phase === "listening" ? heard || "I'm listening. Ask me about Abhinav."
    : lastBot?.phase === "thinking" ? `“${lastMe?.text ?? ""}”`
    : lastBot ? lastBot.text
    : micNote || "Tap the orb and ask me anything about Abhinav.";
  const stageNote = micNote && phase === "idle" && lastBot ? micNote
    : basic ? "AI answers are paused for a few minutes (visitor limit). Until then I answer from a simpler lookup."
    : natural.phase === "loading" ? `loading the natural voice… ${natural.pct}% (one time, using the basic voice until then)` : "";
  const stageProgress = () => {
    if (!talking) return 1;
    if (voice.ready()) return voice.progress();
    const b = bro.current;
    if (!b.at) return 0;
    const word = b.word >= 0 ? b.word : b.base + ((performance.now() - b.at) / 1000) * 2.7;
    return Math.min(1, word / b.total);
  };
  /* the answer being spoken, word by word, once there is one */
  const stageWords = phase !== "listening" && lastBot && lastBot.phase !== "thinking" && spoken ? spoken.split(/\s+/) : undefined;
  const stageLevel = () => (listening ? micLevel.level() : voice.ready() ? voice.level() : -1);

  return (
    <>
      <div className="scrim" ref={scrim} onClick={() => setOpen(false)} />
      <aside className={`drawer${busy ? " busy" : ""}${voiceMode ? " voice" : ""}`} ref={drawer} role="dialog" aria-modal="true" aria-label="AI agent chat" aria-hidden={!open}>
        <div className="dh">
          <span className="orb" aria-hidden="true" />
          <span className="who">
            <b>abhinav.ai</b>
            <span>{listening ? "listening… speak now" : busy ? "thinking…" : talking ? "speaking…" : micNote || (sound && natural.phase === "loading" ? `loading natural voice… ${natural.pct}% (one time)` : basic ? BASIC : IDLE)}</span>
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
          <button type="button" className="x" aria-label="Close chat" onClick={() => setOpen(false)}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {voiceMode ? (
          <VoiceStage phase={phase} caption={caption} words={stageWords} progress={stageProgress} note={stageNote} level={stageLevel} onOrb={onOrb} onExit={exitVoice}>
            {phase !== "listening" && lastBot?.phase === "done" && lastBot.full ? <Extras a={lastBot.full} jump={jump} /> : null}
          </VoiceStage>
        ) : (
          <>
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
            <input ref={input} id="q" type="text" placeholder={canHear ? "Ask, or press Talk…" : "Ask about roles, projects, stack…"} autoComplete="off" maxLength={400} />
            {canHear ? (
              <button type="button" className="talk" aria-label="Talk to the agent by voice" disabled={busy} onClick={enterVoice}>
                <span className="orb" aria-hidden="true" />
                <b>Talk</b>
              </button>
            ) : null}
            <button type="submit" aria-label="Send" disabled={busy}>
              ↑
            </button>
          </form>
          </>
        )}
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
