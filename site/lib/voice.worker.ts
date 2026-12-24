/* Runs the open Kokoro voice model inside the visitor's browser, off the main thread.
   Nothing is sent to a server: the model is downloaded once and cached by the browser. */
import { KokoroTTS } from "kokoro-js";
import { env } from "@huggingface/transformers";

/* the default is 4 threads; use more of the machine, but leave room for the page itself */
const wasm = env.backends.onnx.wasm;
if (wasm) wasm.numThreads = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 2));

const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
const VOICE = "af_heart";
/* short lines spoken at once while the real answer is still on its way */
const FILLERS = ["Let me check.", "One moment.", "Let me look that up.", "Hmm, let me see."];

type In = { type: "load" } | { type: "say"; id: number; text: string } | { type: "stop" };

let tts: KokoroTTS | null = null;
let loading: Promise<void> | null = null;
let current = 0;

const post = (msg: unknown, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(msg, transfer);

const speak = async (text: string) => {
  const out = await tts!.generate(text, { voice: VOICE });
  return { samples: out.audio as Float32Array, rate: out.sampling_rate as number };
};

const load = () =>
  (loading ??= KokoroTTS.from_pretrained(MODEL, {
    dtype: "q8",
    device: "wasm",
    progress_callback: (p) => {
      const e = p as { status?: string; file?: string; loaded?: number; total?: number };
      if (e.status === "progress" && e.file?.endsWith(".onnx") && e.total) post({ type: "progress", pct: Math.round(((e.loaded ?? 0) / e.total) * 100) });
    },
  }).then(
    async (model) => {
      tts = model;
      /* the first run is the slow one, so spend it on a filler before anyone is waiting */
      try {
        const first = await speak(FILLERS[0]);
        post({ type: "filler", ...first }, [first.samples.buffer]);
      } catch {}
      /* time a second line: seconds of speech made per second of work. Under about 1.1 the voice
         cannot keep up with itself and would stutter, so the page uses the browser's voice instead. */
      let speed = 2;
      try {
        const t0 = performance.now();
        const probe = await speak("Abhinav builds backend systems and immersive products.");
        speed = probe.samples.length / probe.rate / ((performance.now() - t0) / 1000);
      } catch {}
      post({ type: "ready", speed });
      void moreFillers();
    },
    (err) => {
      loading = null;
      post({ type: "error", message: String(err) });
    },
  ));

/* the rest of the fillers are made in quiet moments, never while an answer is waiting */
let answering = false;
const moreFillers = async () => {
  for (const line of FILLERS.slice(1)) {
    while (answering) await new Promise((r) => setTimeout(r, 400));
    try {
      const f = await speak(line);
      post({ type: "filler", ...f }, [f.samples.buffer]);
    } catch {}
  }
};

const JOINERS = new Set(["and", "but", "or", "for", "to", "of", "in", "at", "on", "with", "where", "which", "that", "who", "from", "as", "by", "while", "when", "because", "including", "under", "into"]);

/* The model makes audio only a little faster than it plays (about 1.4x here). So the first piece
   is about five words, to start speaking quickly, and each next piece is at most 1.3 times the one
   before it: it is ready by the time that one has finished playing, so there are no silent gaps.
   Pieces end at punctuation where they can, otherwise just before a joining word. */
const chunks = (text: string) => {
  const all = text.trim().split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let budget = 5;
  let i = 0;
  while (i < all.length) {
    const left = all.length - i;
    let take = Math.min(Math.round(budget), left);
    if (left - take < 3) take = left;
    else {
      const min = Math.max(3, Math.floor(take * 0.6));
      let cut = 0;
      for (let n = take; n >= min && !cut; n--) if (/[.!?,;:]$/.test(all[i + n - 1])) cut = n;
      for (let n = take; n >= min && !cut; n--) if (JOINERS.has(all[i + n].toLowerCase())) cut = n;
      if (cut) take = cut;
    }
    out.push(all.slice(i, i + take).join(" "));
    i += take;
    budget = Math.min(22, Math.max(5, take * 1.3));
  }
  return out;
};

self.onmessage = async (e: MessageEvent<In>) => {
  const msg = e.data;
  if (msg.type === "stop") {
    answering = false;
    return void current++;
  }
  if (msg.type === "load") return void load();
  const id = (current = msg.id);
  await load();
  if (!tts) return;
  answering = true;
  const mine = () => current === id;
  for (const part of chunks(msg.text)) {
    if (!mine()) return;
    try {
      const a = await speak(part);
      if (!mine()) return;
      post({ type: "audio", id, n: part.split(/\s+/).length, ...a }, [a.samples.buffer]);
    } catch (err) {
      answering = false;
      return post({ type: "error", message: String(err) });
    }
  }
  answering = false;
  post({ type: "done", id });
};
