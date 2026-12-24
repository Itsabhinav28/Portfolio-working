/* The natural voice: an open model (Kokoro) that runs in the visitor's browser.
   It is a one-time download of about 90 MB, so it loads only after someone turns sound on. */

type Out = { type: "progress"; pct: number } | { type: "ready" } | { type: "error"; message: string } | { type: "audio"; id: number; samples: Float32Array; rate: number };
export type VoiceState = { phase: "off" | "loading" | "ready" | "failed"; pct: number };

let worker: Worker | null = null;
let ctx: AudioContext | null = null;
let state: VoiceState = { phase: "off", pct: 0 };
let listener: (s: VoiceState) => void = () => {};
let sayId = 0;
let nextAt = 0;
const playing = new Set<AudioBufferSourceNode>();

const set = (s: VoiceState) => {
  state = s;
  listener(s);
};

const play = (samples: Float32Array, rate: number) => {
  if (!ctx) return;
  const buf = ctx.createBuffer(1, samples.length, rate);
  buf.getChannelData(0).set(samples);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  nextAt = Math.max(ctx.currentTime + 0.02, nextAt);
  src.start(nextAt);
  nextAt += buf.duration + 0.05;
  playing.add(src);
  src.onended = () => playing.delete(src);
};

export const voice = {
  /* laptops and desktops only: the model is too heavy for most phones */
  supported: () => typeof Worker !== "undefined" && typeof WebAssembly !== "undefined" && window.matchMedia("(pointer:fine)").matches,
  onChange(fn: (s: VoiceState) => void) {
    listener = fn;
    fn(state);
  },
  /* call from a click or tap, so the browser lets audio play */
  start() {
    ctx ??= new AudioContext();
    void ctx.resume();
    if (worker || state.phase === "failed") return;
    worker = new Worker(new URL("./voice.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<Out>) => {
      const m = e.data;
      if (m.type === "progress") set({ phase: "loading", pct: Math.max(state.pct, m.pct) });
      else if (m.type === "ready") set({ phase: "ready", pct: 100 });
      else if (m.type === "error") {
        if (state.phase !== "ready") set({ phase: "failed", pct: 0 });
      } else if (m.id === sayId) play(m.samples, m.rate);
    };
    worker.onerror = () => set({ phase: "failed", pct: 0 });
    set({ phase: "loading", pct: 0 });
    worker.postMessage({ type: "load" });
  },
  /* true when the natural voice took the job; false means use the browser's own voice */
  say(text: string) {
    if (state.phase !== "ready" || !worker || !ctx) return false;
    voice.stop();
    worker.postMessage({ type: "say", id: ++sayId, text });
    return true;
  },
  stop() {
    sayId++;
    worker?.postMessage({ type: "stop" });
    playing.forEach((s) => {
      try { s.stop(); } catch {}
    });
    playing.clear();
    nextAt = 0;
  },
};
