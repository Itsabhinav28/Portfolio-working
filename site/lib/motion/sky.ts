import { $, world, type Scope } from "./scope";

/* One fixed starfield behind everything. It flies forward, warps with scroll speed and leans to the cursor.
   A second, blurred canvas paints the soft light: aurora ribbons, nebula clouds, a shockwave and a planet-rise glow. */
export function initSky(scope: Scope) {
  const cv = $<HTMLCanvasElement>("#sky");
  const cx = cv.getContext("2d")!;
  const fx = $<HTMLCanvasElement>("#fx");
  const fc = fx.getContext("2d")!;
  const D = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0, H = 0, FW = 0, FH = 0;

  const stars = Array.from({ length: window.innerWidth < 700 ? 260 : 520 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), h: Math.random() }));
  function size() {
    W = cv.width = window.innerWidth * D;
    H = cv.height = window.innerHeight * D;
    FW = fx.width = Math.ceil(window.innerWidth / 6);
    FH = fx.height = Math.ceil(window.innerHeight / 6);
  }
  size();
  scope.on(window, "resize", size);

  const S = world.light;
  const ribbons = ["#8b5cf6", "#ec4899", "#06b6d4", "#22d3ee"];
  const blobs: [number, number, number, string, number][] = [
    [0.2, 0.3, 0.55, "#7c3aed", 0.11],
    [0.75, 0.25, 0.5, "#db2777", 0.08],
    [0.55, 0.7, 0.6, "#0891b2", 0.1],
    [0.15, 0.8, 0.45, "#4f46e5", 0.13],
    [0.85, 0.75, 0.5, "#9333ea", 0.07],
    [0.45, 0.35, 0.4, "#0e7490", 0.09],
  ];
  function drawLight(t: number) {
    fc.clearRect(0, 0, FW, FH);
    fc.globalCompositeOperation = "lighter";
    if (S.aurora > 0.01) {
      for (let k = 0; k < 4; k++) {
        fc.beginPath();
        const amp = FH * 0.085;
        const base = FH * (0.5 + (k - 1.5) * 0.05);
        for (let x = -4; x <= FW + 4; x += 4) {
          const y = base + Math.sin((x / FW) * 5 + t * 0.9 + k * 1.3) * amp + Math.sin((x / FW) * 11 - t * 0.6 + k) * amp * 0.35;
          if (x > -4) fc.lineTo(x, y);
          else fc.moveTo(x, y);
        }
        fc.strokeStyle = ribbons[k];
        fc.globalAlpha = 0.6 * S.aurora;
        fc.lineWidth = FH * 0.12;
        fc.stroke();
      }
    }
    if (S.nebula > 0.01) {
      blobs.forEach((b, i) => {
        const x = FW * (b[0] + Math.sin(t * b[4] * 3 + i) * 0.1);
        const y = FH * (b[1] + Math.cos(t * b[4] * 4 + i) * 0.1);
        const r = FH * b[2];
        const g = fc.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, b[3]);
        g.addColorStop(1, "rgba(0,0,0,0)");
        fc.globalAlpha = S.nebula * 0.75;
        fc.fillStyle = g;
        fc.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
    if (S.nova > 0.01) {
      const r = Math.max(FW, FH) * (1.05 - S.nova) * 0.9 + 2;
      const g = fc.createRadialGradient(FW / 2, FH / 2, r * 0.55, FW / 2, FH / 2, r);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.75, "#f5d0fe");
      g.addColorStop(0.9, "#22d3ee");
      g.addColorStop(1, "rgba(0,0,0,0)");
      fc.globalAlpha = S.nova;
      fc.fillStyle = g;
      fc.fillRect(0, 0, FW, FH);
    }
    if (S.dawn > 0.01) {
      const g = fc.createRadialGradient(FW / 2, FH * 1.25, FH * 0.35, FW / 2, FH * 1.25, FH * 1.05);
      g.addColorStop(0, "#22d3ee");
      g.addColorStop(0.35, "#8b5cf6");
      g.addColorStop(0.7, "#ec4899");
      g.addColorStop(1, "rgba(0,0,0,0)");
      fc.globalAlpha = S.dawn * 0.55;
      fc.fillStyle = g;
      fc.fillRect(0, 0, FW, FH);
    }
    fc.globalAlpha = 1;
  }

  const meteors: { x: number; y: number; l: number }[] = [];
  let nextMeteor = 2;
  let lastY = window.scrollY, vel = 0, tx = 0, ty = 0;
  const P = world.pointer;
  scope.on<PointerEvent>(window, "pointermove", (e) => {
    tx = e.clientX / window.innerWidth - 0.5;
    ty = e.clientY / window.innerHeight - 0.5;
  });

  scope.tick(() => {
    const y = window.scrollY;
    vel += (y - lastY - vel) * 0.12;
    lastY = y;
    P.x += (tx - P.x) * 0.05;
    P.y += (ty - P.y) * 0.05;
    const sp = 0.0009 + Math.min(Math.abs(vel), 90) * 0.00042 + world.warp.boost;
    const dir = vel < -1 ? -1 : 1;
    const T = performance.now() / 1000;
    drawLight(T);
    /* near the black hole the whole field slowly swirls */
    const sw = S.hole * 0.006, cs = Math.cos(sw), sn = Math.sin(sw);
    cx.clearRect(0, 0, W, H);
    const ox = W / 2 - P.x * W * 0.12, oy = H / 2 - P.y * H * 0.12;
    cx.lineCap = "round";
    for (const s of stars) {
      const pz = s.z;
      s.z -= sp * dir;
      if (sw) {
        const X = s.x * cs - s.y * sn;
        s.y = s.x * sn + s.y * cs;
        s.x = X;
      }
      if (s.z <= 0.02) {
        s.z = 1;
        s.x = Math.random() * 2 - 1;
        s.y = Math.random() * 2 - 1;
      } else if (s.z > 1) s.z = 0.03;
      const x = (s.x / s.z) * W * 0.5 + ox, yy = (s.y / s.z) * H * 0.5 + oy;
      if (x < 0 || x > W || yy < 0 || yy > H) continue;
      const jumped = Math.abs(s.z - pz) > 0.5;
      const px = jumped ? x : (s.x / pz) * W * 0.5 + ox, py = jumped ? yy : (s.y / pz) * H * 0.5 + oy;
      const a = Math.min(1, (1 - s.z) * 1.3);
      cx.strokeStyle = s.h < 0.25 ? `rgba(167,139,250,${a})` : s.h < 0.4 ? `rgba(103,232,249,${a})` : `rgba(255,255,255,${a})`;
      cx.lineWidth = (1 - s.z) * 2.2 * D;
      cx.beginPath();
      cx.moveTo(px, py);
      cx.lineTo(x + 0.1, yy + 0.1);
      cx.stroke();
    }
    /* shooting stars */
    if (T > nextMeteor) {
      nextMeteor = T + 1.5 + Math.random() * 3;
      meteors.push({ x: Math.random() * W, y: Math.random() * H * 0.5, l: 0 });
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.l += 0.035;
      m.x += W * 0.012;
      m.y += H * 0.007;
      const a = Math.sin(Math.min(1, m.l) * Math.PI);
      const g = cx.createLinearGradient(m.x, m.y, m.x - W * 0.09, m.y - H * 0.052);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(1, "rgba(103,232,249,0)");
      cx.strokeStyle = g;
      cx.lineWidth = 2 * D;
      cx.beginPath();
      cx.moveTo(m.x, m.y);
      cx.lineTo(m.x - W * 0.09, m.y - H * 0.052);
      cx.stroke();
      if (m.l >= 1) meteors.splice(i, 1);
    }
  });
  scope.add(() => {
    cx.clearRect(0, 0, W, H);
    fc.clearRect(0, 0, FW, FH);
  });
}
