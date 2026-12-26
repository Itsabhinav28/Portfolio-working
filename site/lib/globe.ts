/* A dotted Earth drawn by one shader on a flat square: no 3D library and no geometry, so it stays sharp at any size.
   India can lift out of the surface as a glowing plate. Map data: Natural Earth (public domain), India's own boundaries.
   land.png is a flat world map; india.png stores the distance to India's border, which keeps the outline crisp. */
const VERT = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0,1); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D land,india; uniform float R,px,t,open,pin,flash,st; uniform vec2 at,city;
const float D=57.29578;
/* a point on the sphere, as longitude and latitude in degrees */
vec2 geo(vec3 n){ float s=sin(at.y),c=cos(at.y); return vec2(at.x+atan(n.x,n.z*c-n.y*s),asin(clamp(n.y*c+n.z*s,-1.,1.)))*D; }
/* degrees inside India's border; negative outside */
float border(vec2 g){ g.x=mod(g.x+180.,360.)-180.; vec2 u=vec2((g.x-66.)/34.,(39.-g.y)/34.); if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return -3.; return (textureLod(india,u,0.).r-.5)*6.; }
/* the country widens as it rises, like a picture thrown out of a projector */
const vec2 MID=vec2(80.,22.); vec2 widen(vec2 g,float m){ return MID+(vec2(mod(g.x+180.,360.)-180.,g.y)-MID)/m; }
/* evenly spaced dots in rings of latitude; hands back the dot's centre and how much of it covers this pixel */
vec3 dot_(vec2 g,float s,float aa,float size){ float la=(floor(g.y/s)+.5)*s, c=cos(la/D), n=max(1.,floor(360.*c/s)), f=fract((g.x+180.)/360.)*n, k=floor(f)+.5;
  float d=length(vec2((f-k)/n*360.*c,g.y-la)); return vec3(k/n*360.-180.,la,smoothstep(s*size+aa,s*size-aa,d)); }
void over(inout vec4 a,vec3 c,float k){ a=vec4(mix(a.rgb,c,k),a.a+(1.-a.a)*k); }
void main(){
  vec2 p=(uv-.5)/R; float r=length(p); vec4 s=vec4(0);
  vec3 cy=vec3(.40,.91,.98), vi=vec3(.55,.36,.96), bl=vec3(.33,.50,1.);
  float g=clamp(.5+(p.x*.6-p.y)*.42,0.,1.); vec3 hue=g<.5?mix(cy,bl,g*2.):mix(bl,vi,g*2.-1.);
  float edge=px/R;
  if(r<1.+edge){
    float z=sqrt(max(0.,1.-r*r)); vec3 n=vec3(p,z); vec2 ll=geo(n);
    float aa=D*edge/max(z,.22)*.75, rim=pow(1.-z,2.6);
    s=vec4(mix(vec3(.014,.018,.055),vec3(.03,.045,.14),clamp(.5+p.y*.5-p.x*.35,0.,1.)),.90);
    s.rgb+=hue*rim*.62;
    vec3 d=dot_(ll,st,aa,.30); float on=step(.5,textureLod(land,vec2(d.x/360.+.5,.5-d.y/180.),0.).r), home=step(0.,border(d.xy));
    float fade=smoothstep(.02,.6,z);
    over(s,mix(hue,vec3(.80,.88,1.),.30)*(.5+.5*z),d.z*on*fade*mix(.92,.5,open)*(1.-home*open));
    /* the place India has risen from */
    float b=border(ll); over(s,vec3(.01,.012,.04),smoothstep(-.1,.1,b)*open*.7); over(s,cy,smoothstep(.16+aa,.04,abs(b))*open*.28);
    s*=smoothstep(1.+edge,1.-edge,r);
  }
  /* air: a thin bright line and a soft glow, stronger towards the light */
  float light=.55+.45*dot(normalize(p+1e-4),normalize(vec2(-.5,.85)));
  float air=r>1.?exp(-(r-1.)*9.)*.55+exp(-(r-1.)*46.)*.5:0.; air*=light*smoothstep(1.38,1.05,r);
  s.rgb+=hue*air*(1.-s.a); s.a+=(1.-s.a)*air*.6;
  /* India, rising: faint walls, then the lit plate on top */
  if(open>.002){ float H=.16*open; const int N=16;
    for(int i=0;i<=N;i++){ float k=float(i)/float(N), q=1.+H*k; if(r>=q) continue;
      vec3 n=vec3(p,sqrt(q*q-r*r))/q; float m=1.+.62*open*k; vec2 ll=widen(geo(n),m); float b=border(ll), aa=D*edge/max(n.z,.3)*.8/m;
      if(i<N){ over(s,mix(vi,cy,k),smoothstep(.30+aa,.03,abs(b-.1))*(.05+.09*k)*min(1.,open)); continue; }
      float in_=smoothstep(-aa,aa,b); over(s,mix(vec3(.10,.13,.42),vec3(.07,.38,.56),clamp((ll.y-8.)/28.,0.,1.)),in_*.80*min(1.,open));
      vec3 d=dot_(ll,st*.44,aa,.29); over(s,vec3(.86,.98,1.),d.z*step(.12,border(d.xy))*.8*open);
      over(s,vec3(.86,.99,1.),smoothstep(.13+aa,.03,abs(b))*open); s.rgb+=cy*exp(-abs(b)*2.4)*.30*open;
      float a=length((ll-city*D)*vec2(cos(city.y),1.));
      for(int j=0;j<3;j++){ float f=fract(t*.32+float(j)/3.); s.rgb+=vec3(.75,.96,1.)*smoothstep(.55,.0,abs(a-f*8.))*(1.-f)*(1.-f)*.55*pin; }
      s.rgb+=vec3(1.,.98,.95)*exp(-a*a*2.6)*pin+cy*exp(-a*a*.03)*flash*.9; s.a=max(s.a,min(1.,max(s.r,max(s.g,s.b)))); }
  }
  o=vec4(s.rgb*1.,s.a);
}`;

export const RAD = Math.PI / 180;
/* how much of the square the Earth's radius takes; the rest is room for its glow */
export const SIZE = 0.36;
/* how far India stands above the ground, in Earth radii, and how much it widens (both match the shader) */
const LIFT = 0.16, WIDEN = 0.62, MID = { lat: 22, lon: 80 };

export type GlobeView = { lon: number; lat: number; zoom: number; open: number; pin: number; flash: number; time: number };

/* where a place on the risen India appears, in Earth radii from the middle of the globe (y up); z below 0 is the far side */
export function project(lat: number, lon: number, v: Pick<GlobeView, "lon" | "lat" | "open" | "zoom">) {
  const m = 1 + WIDEN * v.open, la = (MID.lat + (lat - MID.lat) * m) * RAD, l = (MID.lon + (lon - MID.lon) * m - v.lon) * RAD, s = Math.sin(v.lat * RAD), c = Math.cos(v.lat * RAD);
  const x = Math.cos(la) * Math.sin(l), y = Math.sin(la), z = Math.cos(la) * Math.cos(l), k = (1 + LIFT * v.open) * v.zoom;
  return { x: x * k, y: (y * c - z * s) * k, z: y * s + z * c };
}

export async function createGlobe(canvas: HTMLCanvasElement, city: { lat: number; lon: number }) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const load = async (src: string) => createImageBitmap(await (await fetch(src)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const [land, india] = await Promise.all([load("/globe/land.png"), load("/globe/india.png")]);
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "a");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.error("Globe shader failed:", gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)));
    return null;
  }
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  [land, india].forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, i ? gl.CLAMP_TO_EDGE : gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  });
  const u = (n: string) => gl.getUniformLocation(p, n);
  const U = { R: u("R"), px: u("px"), t: u("t"), open: u("open"), pin: u("pin"), flash: u("flash"), st: u("st"), at: u("at") };
  gl.uniform1i(u("land"), 0);
  gl.uniform1i(u("india"), 1);
  gl.uniform2f(u("city"), city.lon * RAD, city.lat * RAD);
  return {
    draw(v: GlobeView) {
      const css = canvas.clientWidth, n = Math.round(css * Math.min(window.devicePixelRatio || 1, 2));
      if (!n) return;
      if (canvas.width !== n) canvas.width = canvas.height = n;
      gl.useProgram(p);
      gl.viewport(0, 0, n, n);
      gl.uniform1f(U.R, SIZE * v.zoom);
      gl.uniform1f(U.px, 1 / n);
      gl.uniform1f(U.t, v.time);
      gl.uniform1f(U.open, v.open);
      gl.uniform1f(U.pin, v.pin);
      gl.uniform1f(U.flash, v.flash);
      /* wider spacing on a small globe, so the dots stay dots */
      gl.uniform1f(U.st, css < 520 ? 2.6 : 1.8);
      gl.uniform2f(U.at, v.lon * RAD, v.lat * RAD);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
