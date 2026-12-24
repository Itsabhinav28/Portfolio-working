/* How loud the visitor is, for the orb while it listens. Chrome and Edge on desktop only:
   elsewhere opening the microphone twice can cut speech recognition off, so the orb just breathes. */

let stream: MediaStream | null = null;
let ctx: AudioContext | null = null;
let meter: AnalyserNode | null = null;
let bins: Uint8Array<ArrayBuffer> | null = null;
let wanted = false;

export const micLevel = {
  async start() {
    wanted = true;
    if (stream || !/Chrome|Edg/.test(navigator.userAgent) || !window.matchMedia("(pointer:fine)").matches) return;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!wanted || stream) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      ctx = new AudioContext();
      meter = ctx.createAnalyser();
      meter.fftSize = 256;
      meter.smoothingTimeConstant = 0.6;
      bins = new Uint8Array(meter.frequencyBinCount);
      ctx.createMediaStreamSource(s).connect(meter);
    } catch {}
  },
  stop() {
    wanted = false;
    stream?.getTracks().forEach((t) => t.stop());
    void ctx?.close();
    stream = ctx = meter = bins = null;
  },
  /* 0 to 1, or -1 when there is no reading and the orb should animate on its own */
  level() {
    if (!meter || !bins) return -1;
    meter.getByteFrequencyData(bins);
    let sum = 0;
    for (let i = 2; i < 48; i++) sum += bins[i];
    return Math.min(1, sum / 46 / 110);
  },
};
