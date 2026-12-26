import type { Scope } from "./scope";

/* The project logos, made of light that behaves like smoke. A small fluid simulation carries glowing density which is
   always drawn back towards the current logo: it holds that shape, can be stirred with the pointer, and can let go and
   gather into the next one. One canvas serves every project; it moves into whichever planet is on screen. */

const VERT = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0,1); }`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 uv; out vec4 o;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=.5; } return s; }
`;
const SRC = {
  /* carry the velocity along itself, add drifting eddies, a lift while the logo lets go, and the pointer's push */
  force: `uniform sampler2D v; uniform float dt,t,wild,lift; uniform vec4 ptr;
  vec2 eddy(vec2 p){ float e=.02; float a=fbm(p+vec2(0,e)),b=fbm(p-vec2(0,e)),c=fbm(p+vec2(e,0)),d=fbm(p-vec2(e,0)); return vec2(a-b,d-c)/(2.*e); }
  void main(){ vec2 w=texture(v,uv-dt*texture(v,uv).xy).xy*exp(-dt*1.7);
    w+=dt*eddy(uv*4.5+vec2(0,-t*.35)+t*.07)*(.045+wild*1.5); w.y+=dt*lift;
    vec2 d=uv-ptr.xy; w+=ptr.zw*exp(-dot(d,d)/.0072);
    vec2 edge=smoothstep(vec2(0),vec2(.06),uv)*smoothstep(vec2(0),vec2(.06),1.-uv); o=vec4(w*edge.x*edge.y,0,1); }`,
  div: `uniform sampler2D v; uniform vec2 px; void main(){ float l=texture(v,uv-vec2(px.x,0)).x,r=texture(v,uv+vec2(px.x,0)).x,b=texture(v,uv-vec2(0,px.y)).y,u=texture(v,uv+vec2(0,px.y)).y; o=vec4(.5*(r-l+u-b),0,0,1); }`,
  press: `uniform sampler2D p,d; uniform vec2 px; void main(){ float l=texture(p,uv-vec2(px.x,0)).x,r=texture(p,uv+vec2(px.x,0)).x,b=texture(p,uv-vec2(0,px.y)).x,u=texture(p,uv+vec2(0,px.y)).x; o=vec4((l+r+b+u-texture(d,uv).x)*.25,0,0,1); }`,
  grad: `uniform sampler2D v,p; uniform vec2 px; void main(){ float l=texture(p,uv-vec2(px.x,0)).x,r=texture(p,uv+vec2(px.x,0)).x,b=texture(p,uv-vec2(0,px.y)).x,u=texture(p,uv+vec2(0,px.y)).x; o=vec4(texture(v,uv).xy-.5*vec2(r-l,u-b),0,1); }`,
  /* the logo is brighter at its edges, so solid areas read as a hologram and not a sticker */
  dye: `uniform sampler2D v,d,mask; uniform float dt,hold,rise,t;
  void main(){ float a=texture(d,uv-dt*texture(v,uv).xy).x;
    float m=texture(mask,uv).a, near=textureLod(mask,uv,4.).a;
    float s=m*clamp(.34+1.5*(1.-near),0.,1.25)*(.86+.28*fbm(uv*7.+vec2(0,-t*.5)));
    float y=rise*1.3-.15; s*=1.-smoothstep(y-.12,y+.02,uv.y+.05*(noise(uv*9.+t)-.5));
    float k=s>a?4.2*hold:mix(1.15,2.1,hold); o=vec4(mix(a,s,1.-exp(-k*dt)),0,0,1); }`,
  /* drawn over the page's own sky, in the site's cyan, violet and pink */
  view: `uniform sampler2D d; uniform float t,rows; uniform vec2 par;
  float tap(vec2 u){ vec2 b=smoothstep(vec2(0),vec2(.04),u)*smoothstep(vec2(0),vec2(.04),1.-u); return textureLod(d,u,.4).x*b.x*b.y; }
  float soft(vec2 u,float l){ vec2 n=vec2(textureSize(d,int(l))); vec2 x=u*n-.5,f=fract(x); x-=f; vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3; vec2 g0=w0+w1,g1=w2+w3,a=(x+.5+w1/g0-1.)/n,e=(x+.5+w3/g1+1.)/n;
    float v=g0.y*(g0.x*textureLod(d,a,l).x+g1.x*textureLod(d,vec2(e.x,a.y),l).x)+g1.y*(g0.x*textureLod(d,vec2(a.x,e.y),l).x+g1.x*textureLod(d,e,l).x);
    vec2 m=smoothstep(vec2(0),vec2(.2),u)*smoothstep(vec2(0),vec2(.2),1.-u); return v*m.x*m.y; }
  void main(){ vec2 p=uv-.5, q=p-par*.014; float body=0.;
    for(int k=0;k<5;k++){ float f=float(k)-2.; body+=tap(q*(1.+f*.0055)+.5+par*f*.004)*(f==0.?.4:.15); }
    float near=soft(q+.5,3.), wide=soft(q+.5,5.);
    float g=clamp(.5+(p.x-p.y)*.95,0.,1.); vec3 light=g<.55?mix(vec3(.60,.94,1.),vec3(.64,.54,1.),g/.55):mix(vec3(.64,.54,1.),vec3(.95,.66,1.),(g-.55)/.45);
    float scan=.93+.07*sin(uv.y*rows*1.4);
    vec3 col=light*(body*1.05*scan+near*.7+wide*1.1)+vec3(1.)*pow(body,2.)*.42*scan;
    col=1.-exp(-col*1.25); o=vec4(col,max(col.r,max(col.g,col.b))); }`,
};
type Pass = keyof typeof SRC;
type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };

/* a logo takes 0.55 s to let go, then about 1.3 s to rise again */
const LET_GO = 0.55;

export type Hologram = { show(index: number, on: boolean): void };

/* `homes` are the planets, in order; `logos` the matching image paths. Returns null when the browser cannot run it,
   and the page keeps its drawn logos. */
export function initHologram(scope: Scope, stage: HTMLElement, homes: HTMLElement[], logos: string[]): Hologram | null {
  const canvas = document.createElement("canvas");
  canvas.className = "holo";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, powerPreference: "high-performance" })!;
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;
  const drop = () => gl.getExtension("WEBGL_lose_context")?.loseContext();

  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const DYE = small ? 512 : 896, VEL = small ? 112 : 176, MASK = small ? 512 : 1024;

  const progs = {} as Record<Pass, { p: WebGLProgram; u: Record<string, [WebGLUniformLocation, number]> }>;
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  for (const k of Object.keys(SRC) as Pass[]) {
    const p = gl.createProgram()!;
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, HEAD + SRC[k]));
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error("Hologram shader failed:", k, gl.getProgramInfoLog(p));
      drop();
      return null;
    }
    const u: Record<string, [WebGLUniformLocation, number]> = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const { name, type } = gl.getActiveUniform(p, i)!;
      u[name] = [gl.getUniformLocation(p, name)!, type];
    }
    progs[k] = { p, u };
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const clamp = () => {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const target = (n: number, mips = false): Target => {
    const tex = gl.createTexture()!, fb = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(n)) + 1 : 1, gl.RGBA16F, n, n);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    clamp();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w: n, h: n };
  };
  const pair = (n: number, mips = false) => {
    const o = { r: target(n, mips), w: target(n, mips), swap: () => void ([o.r, o.w] = [o.w, o.r]) };
    return o;
  };
  const vel = pair(VEL), pre = pair(VEL), dv = target(VEL), dye = pair(DYE, true), px = [1 / VEL, 1 / VEL];

  function draw(name: Pass, out: Target | null, set: Record<string, number | number[] | WebGLTexture>) {
    const { p, u } = progs[name];
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out?.fb ?? null);
    gl.viewport(0, 0, out?.w ?? canvas.width, out?.h ?? canvas.height);
    let unit = 0;
    for (const [k, v] of Object.entries(set)) {
      if (!u[k]) continue;
      const [loc, type] = u[k];
      if (type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v as WebGLTexture);
        gl.uniform1i(loc, unit++);
      } else if (typeof v === "number") gl.uniform1f(loc, v);
      else if ((v as number[]).length === 2) gl.uniform2fv(loc, v as number[]);
      else gl.uniform4fv(loc, v as number[]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* a logo becomes a shape, with room around it to drift */
  function shape(img?: ImageBitmap) {
    const c = document.createElement("canvas");
    c.width = c.height = img ? MASK : 2;
    if (img) c.getContext("2d")!.drawImage(img, MASK * 0.24, MASK * 0.24, MASK * 0.52, MASK * 0.52);
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    clamp();
    return tex;
  }
  const blank = shape();
  const shapes: (WebGLTexture | undefined)[] = [];
  let home = -1, wanted = 0, on = true;
  let cur = blank, since = 9, clock = 0;
  const ptr = { x: 0, y: 0, vx: 0, vy: 0, last: 0 };
  let par = [0, 0], parTo = [0, 0];

  /* what the light should be right now; a change asked for in the middle of another simply redirects it */
  const goal = () => (on ? (shapes[wanted] ?? blank) : blank);

  function step(dt: number) {
    clock += dt;
    since += dt;
    const next = goal();
    if (next !== cur) {
      if (cur === blank) {
        cur = next;
        since = LET_GO;
      } else if (since > LET_GO + 0.2) since = 0;
      else if (since >= LET_GO || next === blank) {
        cur = next;
        since = LET_GO;
      }
    }
    const leaving = next !== cur || cur === blank;
    const after = since - LET_GO;
    const loose = leaving ? 1 : Math.max(0, 1 - after / 0.7) * 0.35;
    const r = leaving ? 0 : Math.min(1, Math.max(0, after / 1.25)), rise = 1 - (1 - r) * (1 - r);
    par = par.map((v, i) => v + (parTo[i] - v) * (1 - Math.exp(-dt * 2.5)));
    draw("force", vel.w, { v: vel.r.tex, dt, t: clock, wild: loose, lift: leaving ? 0.6 : 0, ptr: [ptr.x, ptr.y, ptr.vx, ptr.vy] });
    vel.swap();
    ptr.vx = ptr.vy = 0;
    draw("div", dv, { v: vel.r.tex, px });
    for (let i = 0; i < 14; i++) {
      draw("press", pre.w, { p: pre.r.tex, d: dv.tex, px });
      pre.swap();
    }
    draw("grad", vel.w, { v: vel.r.tex, p: pre.r.tex, px });
    vel.swap();
    draw("dye", dye.w, { v: vel.r.tex, d: dye.r.tex, mask: leaving ? blank : cur, dt, hold: leaving ? 0 : rise, rise: leaving ? 1 : rise, t: clock });
    dye.swap();
  }
  function paint() {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, dye.r.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    draw("view", null, { d: dye.r.tex, t: clock, rows: canvas.clientHeight, par });
  }

  const resize = () => {
    const n = Math.round(canvas.offsetWidth * Math.min(window.devicePixelRatio || 1, 2));
    if (n && canvas.width !== n) canvas.width = canvas.height = n;
  };
  scope.on(window, "resize", resize);
  scope.on<PointerEvent>(window, "pointermove", (e) => {
    if (!seen || !on) return;
    const b = canvas.getBoundingClientRect();
    if (b.width < 80) return;
    const x = (e.clientX - b.left) / b.width, y = 1 - (e.clientY - b.top) / b.height, now = performance.now(), dt = Math.max(8, now - ptr.last) / 1000;
    if (dt < 0.12) {
      ptr.vx += ((x - ptr.x) / dt) * 0.05;
      ptr.vy += ((y - ptr.y) / dt) * 0.05;
      const m = Math.hypot(ptr.vx, ptr.vy);
      if (m > 0.55) {
        ptr.vx *= 0.55 / m;
        ptr.vy *= 0.55 / m;
      }
    }
    Object.assign(ptr, { x, y, last: now });
    parTo = [(e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2];
  });

  /* it only runs while the section is on screen, and rests once the light has gone behind a photo */
  let seen = false, was = 0, dead = false;
  const io = new IntersectionObserver(([e]) => void (seen = e.isIntersecting));
  io.observe(stage);
  scope.tick((time) => {
    const dt = Math.min(0.033, time - was);
    was = time;
    if (!seen || dead || dt <= 0 || (cur === blank && goal() === blank && since > 3)) return;
    step(dt);
    paint();
  });

  const stop = () => {
    dead = true;
    canvas.remove();
    stage.classList.remove("holo-on");
  };
  canvas.addEventListener("webglcontextlost", stop);
  scope.add(() => {
    io.disconnect();
    stop();
    drop();
  });
  logos.forEach(async (src, i) => {
    try {
      const img = await createImageBitmap(await (await fetch(src)).blob());
      if (!dead) shapes[i] = shape(img);
    } catch (err) {
      console.error("Could not load a project logo.", err);
    }
  });

  stage.classList.add("holo-on");
  return {
    show(index, visible) {
      if (dead) return;
      if (index !== home) {
        home = index;
        homes[index].appendChild(canvas);
        resize();
      }
      wanted = index;
      on = visible;
    },
  };
}
