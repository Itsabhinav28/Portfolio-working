import { ScrollTrigger } from "gsap/ScrollTrigger";
import { $, world, type Scope } from "./scope";

type Star = { hx: number; hy: number; z: number; b: number; ox: number; oy: number; vx: number; vy: number; ph: number; k: number };

/* The hero portrait: a face drawn in stars from a brightness map, with a ring of stars in orbit around it.
   The stars fly in when the intro ends, twinkle, and scatter away from the cursor. */
export function initPortrait(scope: Scope) {
  const card = $(".starp");
  const cv = $<HTMLCanvasElement>("#starp");
  const c = cv.getContext("2d")!;
  const im = new Image();
  im.src = "/portrait-map.png";
  im.onload = () => {
    if (scope.disposed) return;
    const N = im.width;
    const o = document.createElement("canvas");
    o.width = o.height = N;
    const oc = o.getContext("2d")!;
    oc.drawImage(im, 0, 0);
    const d = oc.getImageData(0, 0, N, N).data;
    const P: Star[] = [];
    const add = (hx: number, hy: number, z: number, b: number) => {
      const an = Math.random() * 6.2832, rd = 0.5 + Math.random() * 1.4;
      P.push({ hx, hy, z, b: Math.min(1, b), ox: Math.cos(an) * rd, oy: Math.sin(an) * rd, vx: 0, vy: 0, ph: Math.random() * 6.28, k: 0.02 + Math.random() * 0.045 });
    };
    /* map channels: red = brightness, green = edges, alpha = where the subject is */
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const k = (y * N + x) * 4, a = d[k + 3] / 255;
        if (a < 0.05) continue;
        const l = d[k] / 255;
        const b = Math.max(Math.pow(l, 1.25) * 1.05, (d[k + 1] / 255) * 0.95, 0.14) * a;
        if (Math.random() > 0.3 + b * 0.7) continue;
        add((x + Math.random()) / N - 0.5, (y + Math.random()) / N - 0.5, (Math.random() - 0.5) * 0.02, b);
      }
    const NF = P.length;
    for (let i = 0; i < 460; i++) {
      const a1 = Math.random() * 6.2832, r = 0.52 + Math.random() * 0.2;
      add(Math.cos(a1) * r, (Math.random() - 0.5) * 0.16 + Math.cos(a1) * r * 0.25, Math.sin(a1) * r, 0.25 + Math.random() * 0.5);
    }
    card.classList.add("on");
    /* the portrait is a different size from the photo it replaces, which moves everything below it */
    ScrollTrigger.refresh();
    scope.add(() => card.classList.remove("on"));

    const D = Math.min(window.devicePixelRatio || 1, 2);
    let S0 = 0, mxp = -9, myp = -9, vis = true, yaw = 0, pit = 0, ty = 0, tp = 0, inside = false;
    const size = () => {
      S0 = cv.offsetWidth;
      cv.width = cv.height = Math.round(S0 * D);
    };
    size();
    scope.on(window, "resize", size);
    scope.on<PointerEvent>(window, "pointermove", (e) => {
      const r = card.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const nx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth, ny = (e.clientY - (r.top + r.height / 2)) / window.innerHeight, m = inside ? 0.25 : 1;
      ty = Math.max(-0.13, Math.min(0.13, nx * 0.3)) * m;
      tp = Math.max(-0.09, Math.min(0.09, -ny * 0.25)) * m;
    });
    scope.on<PointerEvent>(card, "pointermove", (e) => {
      inside = true;
      const r = card.getBoundingClientRect();
      mxp = (e.clientX - r.left) / r.width;
      myp = (e.clientY - r.top) / r.height;
    });
    scope.on(card, "pointerleave", () => {
      inside = false;
      mxp = myp = -9;
    });
    const io = new IntersectionObserver((e) => (vis = e[0].isIntersecting));
    io.observe(card);
    scope.add(() => io.disconnect());

    const COL = ["#a5f3fc", "#c4b5fd", "#f0abfc", "#ffffff"];
    scope.tick((t) => {
      if (!vis || !S0) return;
      const W = cv.width, sc = W / 1.4, off = (W * 0.2) / 1.4;
      c.clearRect(0, 0, W, W);
      c.globalCompositeOperation = "lighter";
      yaw += (ty - yaw) * 0.06;
      pit += (tp - pit) * 0.06;
      const hy = t * 0.22, hc = Math.cos(hy), hs = Math.sin(hy);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
      for (let i = 0; i < P.length; i++) {
        const q = P[i], ring = i >= NF;
        const x0 = ring ? q.hx * hc + q.z * hs : q.hx, z0 = ring ? -q.hx * hs + q.z * hc : q.z;
        const X = x0 * cy + z0 * sy, Z1 = -x0 * sy + z0 * cy, Y = q.hy * cp - Z1 * sp, Z = q.hy * sp + Z1 * cp, per = 1 / (1 - Z * 0.75);
        let px = 0.5 + X * per, py = 0.5 + Y * per;
        if (world.introDone) {
          q.vx -= q.ox * q.k;
          q.vy -= q.oy * q.k;
          const dx = px + q.ox - mxp, dy = py + q.oy - myp, dd = dx * dx + dy * dy;
          if (dd < 0.03) {
            const f = ((0.03 - dd) * 1.4) / (Math.sqrt(dd) + 0.02);
            q.vx += dx * f;
            q.vy += dy * f;
          }
          q.vx *= 0.82;
          q.vy *= 0.82;
          q.ox += q.vx;
          q.oy += q.vy;
        } else {
          q.ox += Math.cos(q.ph) * 0.0006;
          q.oy += Math.sin(q.ph) * 0.0006;
        }
        px += q.ox;
        py += q.oy;
        const tw = 0.72 + 0.28 * Math.sin(t * 2.2 + q.ph), dep = ring ? Math.max(0.15, Math.min(1.3, 0.7 + Z * 1.2)) : 1, sz = (0.9 + q.b * 1.7) * D * per;
        c.globalAlpha = Math.min(1, q.b * tw * 1.5 * dep);
        c.fillStyle = q.b > 0.8 ? COL[3] : COL[Math.max(0, Math.min(2, ((q.hx + 0.5) * 3) | 0))];
        c.fillRect(off + px * sc - sz / 2, off + py * sc - sz / 2, sz, sz);
      }
      c.globalAlpha = 1;
    });
  };
}
