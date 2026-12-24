/* Runs the open Kokoro voice model inside the visitor's browser, off the main thread.
   Nothing is sent to a server: the model is downloaded once and cached by the browser. */
import { KokoroTTS } from "kokoro-js";

const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
const VOICE = "af_heart";

type In = { type: "load" } | { type: "say"; id: number; text: string } | { type: "stop" };

let tts: KokoroTTS | null = null;
let loading: Promise<void> | null = null;
let current = 0;

const post = (msg: unknown, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(msg, transfer);

const load = () =>
  (loading ??= KokoroTTS.from_pretrained(MODEL, {
    dtype: "q8",
    device: "wasm",
    progress_callback: (p) => {
      const e = p as { status?: string; file?: string; loaded?: number; total?: number };
      if (e.status === "progress" && e.file?.endsWith(".onnx") && e.total) post({ type: "progress", pct: Math.round(((e.loaded ?? 0) / e.total) * 100) });
    },
  }).then(
    (model) => {
      tts = model;
      post({ type: "ready" });
    },
    (err) => {
      loading = null;
      post({ type: "error", message: String(err) });
    },
  ));

/* Short pieces: the model makes audio only a little faster than it plays, so a long sentence
   would mean a long silence before the first word. Break at commas once a piece has enough words. */
const chunks = (text: string) => {
  const out: string[] = [];
  for (const sentence of text.match(/[^.!?]+[.!?]*/g) ?? [text]) {
    let piece = "";
    for (const clause of sentence.split(/(?<=[,;:])\s+/)) {
      piece = piece ? `${piece} ${clause}` : clause;
      if (piece.trim().split(/\s+/).length >= 6) {
        out.push(piece.trim());
        piece = "";
      }
    }
    if (piece.trim()) out.push(piece.trim());
  }
  return out;
};

self.onmessage = async (e: MessageEvent<In>) => {
  const msg = e.data;
  if (msg.type === "stop") return void current++;
  if (msg.type === "load") return void load();
  const id = (current = msg.id);
  await load();
  if (!tts) return;
  /* one sentence at a time, so the first words play while the rest is still being made */
  const parts = chunks(msg.text);
  for (const part of parts) {
    if (current !== id) return;
    try {
      const out = await tts.generate(part, { voice: VOICE });
      if (current !== id) return;
      const samples = out.audio as Float32Array;
      post({ type: "audio", id, samples, rate: out.sampling_rate }, [samples.buffer]);
    } catch (err) {
      return post({ type: "error", message: String(err) });
    }
  }
};
