/* The natural voice: an open model (Kokoro) that runs in the visitor's browser.
   It is a one-time download of about 90 MB, so it loads only after someone turns sound on. */

type Out =
  | { type: "progress"; pct: number }
  | { type: "ready"; speed: number }
  | { type: "error"; message: string }
  | { type: "filler"; samples: Float32Array; rate: number }
  | { type: "audio"; id: number; n: number; samples: Float32Array; rate: number }
  | { type: "done"; id: number };
export type VoiceState = { phase: "off" | "loading" | "ready" | "failed" | "slow"; pct: number };

let worker: Worker | null = null;
let ctx: AudioContext | null = null;
let meter: AnalyserNode | null = null;
let bins: Uint8Array<ArrayBuffer> | null = null;
let state: VoiceState = { phase: "off", pct: 0 };
let onState: (s: VoiceState) => void = () => {};
let onTalk: (talking: boolean) => void = () => {};
let sayId = 0;
let nextAt = 0;
let making = false;
let talking = false;
let lastFiller = -1;
/* when each spoken piece plays and how many words it holds, to know which word is being said */
let line: { at: number; dur: number; n: number }[] = [];
let total = 0;
const fillers: AudioBuffer[] = [];
const playing = new Set<AudioBufferSourceNode>();

const set = (s: VoiceState) => {
  state = s;
  onState(s);
};
const talk = (now: boolean) => {
  if (now === talking) return;
  talking = now;
  onTalk(now);
};
const settle = () => {
  if (!making && playing.size === 0) talk(false);
};

const buffer = (samples: Float32Array, rate: number) => {
  const buf = ctx!.createBuffer(1, samples.length, rate);
  buf.getChannelData(0).set(samples);
  return buf;
};
const play = (buf: AudioBuffer, gap = 0.04, n = 0) => {
  if (!ctx || !meter) return;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(meter);
  nextAt = Math.max(ctx.currentTime + 0.02, nextAt);
  src.start(nextAt);
  if (n) line.push({ at: nextAt, dur: buf.duration, n });
  nextAt += buf.duration + gap;
  playing.add(src);
  src.onended = () => {
    playing.delete(src);
    settle();
  };
  talk(true);
};

export const voice = {
  /* laptops and desktops only: the model is too heavy for most phones */
  supported: () => typeof Worker !== "undefined" && typeof WebAssembly !== "undefined" && window.matchMedia("(pointer:fine)").matches,
  ready: () => state.phase === "ready",
  onChange(fn: (s: VoiceState) => void) {
    onState = fn;
    fn(state);
  },
  onTalking(fn: (talking: boolean) => void) {
    onTalk = fn;
  },
  /* call from a click or tap, so the browser lets audio play */
  start() {
    if (!ctx) {
      ctx = new AudioContext();
      meter = ctx.createAnalyser();
      meter.fftSize = 256;
      meter.smoothingTimeConstant = 0.7;
      bins = new Uint8Array(meter.frequencyBinCount);
      meter.connect(ctx.destination);
    }
    void ctx.resume();
    if (worker || state.phase === "failed" || state.phase === "slow") return;
    worker = new Worker(new URL("./voice.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<Out>) => {
      const m = e.data;
      if (m.type === "progress") set({ phase: "loading", pct: Math.max(state.pct, m.pct) });
      else if (m.type === "ready") set({ phase: m.speed >= 1.1 ? "ready" : "slow", pct: 100 });
      else if (m.type === "filler") fillers.push(buffer(m.samples, m.rate));
      else if (m.type === "error") {
        making = false;
        settle();
        if (state.phase !== "ready") set({ phase: "failed", pct: 0 });
      } else if (m.id !== sayId) return;
      else if (m.type === "audio") play(buffer(m.samples, m.rate), 0.04, m.n);
      else {
        making = false;
        settle();
      }
    };
    worker.onerror = () => set({ phase: "failed", pct: 0 });
    set({ phase: "loading", pct: 0 });
    worker.postMessage({ type: "load" });
  },
  /* a short ready-made line, played at once while the answer is still being fetched */
  filler() {
    if (state.phase !== "ready" || !fillers.length || playing.size) return;
    let i = Math.floor(Math.random() * fillers.length);
    if (i === lastFiller) i = (i + 1) % fillers.length;
    lastFiller = i;
    play(fillers[i], 0.25);
  },
  /* true when the natural voice took the job; false means use the browser's own voice.
     Anything already playing (a filler) finishes first. */
  say(text: string) {
    if (state.phase !== "ready" || !worker || !ctx) return false;
    making = true;
    line = [];
    total = text.trim().split(/\s+/).length;
    talk(true);
    worker.postMessage({ type: "say", id: ++sayId, text });
    return true;
  },
  stop() {
    sayId++;
    making = false;
    worker?.postMessage({ type: "stop" });
    playing.forEach((s) => {
      s.onended = null;
      try { s.stop(); } catch {}
    });
    playing.clear();
    nextAt = 0;
    talk(false);
  },
  /* how far through the answer the voice is, 0 to 1 */
  progress() {
    if (!ctx || !total) return 0;
    const t = ctx.currentTime;
    let said = 0;
    for (const c of line) {
      if (t >= c.at + c.dur) said += c.n;
      else {
        if (t > c.at) said += (c.n * (t - c.at)) / c.dur;
        break;
      }
    }
    return Math.min(1, said / total);
  },
  /* how loud the voice is right now, 0 to 1, for the orb */
  level() {
    if (!meter || !bins || !talking) return 0;
    meter.getByteFrequencyData(bins);
    let sum = 0;
    for (let i = 2; i < 48; i++) sum += bins[i];
    return Math.min(1, sum / 46 / 150);
  },
};
