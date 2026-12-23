/* Backwaters scene: one full-page WebGL shader behind the content.
   The horizon is glued to the baseline of the hero name; everything below it is water.
   main.js sets the time of day (html[data-phase]) and calls window.scene.drop() for ripples. */
(() => {
  "use strict";
  const canvas = document.getElementById("scene-canvas");
  const gl = canvas && canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return;
  const root = document.documentElement;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const DROPS = 8;

  const frag = `
  precision highp float;
  uniform vec2 R; uniform float K, T, H, H0, rise, night, refl, sr;
  uniform vec3 s1, s2, w1, w2, sunc, ink; uniform vec2 sun; uniform vec4 nb; uniform sampler2D tx; uniform vec3 drops[${DROPS}];
  /* low-gain hash: neighbouring cells must agree exactly or the water shows seams */
  float hash(vec2 p){ p = mod(p, 289.); vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
  float hills(float x, float a, float s){ return a * (.35 + noise(vec2(x * s, a)) + .3 * noise(vec2(x * s * 3.7, a + 9.))); }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, R.y * K - gl_FragCoord.y) / K;
    vec3 c;
    vec2 sp = vec2(sun.x, H - sun.y * rise + sr * 1.3 * (1. - rise));
    if (p.y < H) {
      float t = clamp(1. - (H - p.y) / H0, 0., 1.);
      c = mix(s1, s2, t * t * (3. - 2. * t));
      vec2 g = floor(p / 26.); float h = hash(g);
      vec2 o = (vec2(hash(g + 3.1), hash(g + 7.7)) * .7 + .15) * 26.;
      c += night * step(.8, h) * smoothstep(1.7, .3, length(p - g * 26. - o)) * (.55 + .45 * sin(T * 1.5 + h * 90.)) * (1. - t * .8);
      float d = length(p - sp);
      c = mix(c, sunc, .42 * exp(-max(d - sr, 0.) / (sr * .8)));
      c = mix(c, sunc, smoothstep(.8, -.8, d - sr));
      float up = H - p.y;
      c = mix(c, mix(s2, ink, .16), smoothstep(-.8, .8, hills(p.x, 58., .0042) - up));
      c = mix(c, mix(s2, ink, .32), smoothstep(-.8, .8, hills(p.x + 400., 26., .009) - up));
    } else {
      float d = p.y - H, near = exp(-d / 260.), k = d / (d + 260.);
      float ring = 0.;
      for (int i = 0; i < ${DROPS}; i++) {
        float a = drops[i].z; if (a > 4.) continue;
        float r = length((p - vec2(drops[i].x, drops[i].y + H)) * vec2(1., 1.7)) - a * 120.;
        ring += sin(r * .11) * exp(-abs(r) * .035) * exp(-a * 1.1) * smoothstep(0., .15, a);
      }
      float fy = mix(.16, .022, k);
      float n = noise(vec2(p.x * .009 + T * .10, d * fy - T * .45));
      float m = noise(vec2(p.x * .021 - T * .14, d * fy * 2.3 - T * .8));
      float wob = (n - .5) * mix(8., 46., k) + (m - .5) * 10. + ring * 16.;
      c = mix(w1, w2, clamp(p.y / R.y, 0., 1.));
      float line = smoothstep(.56, .74, n * .62 + m * .38);
      c = mix(c, mix(sunc, vec3(1.), .55), line * mix(.05, .30, near));
      c = mix(c, w2 * .86, smoothstep(.46, .24, n) * mix(.10, .28, near));
      vec2 q = vec2(p.x + wob, H - d * 1.15);
      float disc = smoothstep(3., -3., length(q - sp) - sr) + .5 * smoothstep(sr * .9, 0., abs(q.x - sp.x)) * near * rise;
      c = mix(c, sunc, clamp(disc, 0., 1.) * .62 * smoothstep(.22, .5, m * .5 + n * .5) * exp(-d / 420.));
      float dd = d * 1.3 / nb.w;
      vec2 uv = vec2((p.x + wob * .55 - nb.x) / nb.z, 1. - dd);
      if (dd < 1. && uv.x > 0. && uv.x < 1.) c = mix(c, ink, texture2D(tx, uv).a * refl * .62 * (1. - dd));
      float away = smoothstep(0., -R.y, H);
      float path = smoothstep(R.x * .16, 0., abs(p.x + wob * 2. - R.x * .8));
      c = mix(c, sunc, night * away * path * smoothstep(.5, .66, m * .55 + n * .45) * (R.x > 700. ? .3 : .14));
      c += ring * .085;
    }
    c += (hash(gl_FragCoord.xy + fract(T)) - .5) * .022;
    gl_FragColor = vec4(c, 1.);
  }`;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }"));
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error("scene shader:", gl.getProgramInfoLog(prog) || "failed"); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, "a");
  gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  const loc = {};
  const u = (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(prog, n)));

  /* Time of day */
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const P = {
    dawn:   { s1: "#f7a98b", s2: "#ffe2b3", w1: "#ffcf9e", w2: "#f8a284", sunc: "#ff5230", ink: "#2a1038", night: 0 },
    noon:   { s1: "#8fd6d0", s2: "#e4f7e6", w1: "#c4efe3", w2: "#93d9d1", sunc: "#fff6cf", ink: "#2a1038", night: 0 },
    golden: { s1: "#ffb95e", s2: "#ffe6ac", w1: "#ffdc92", w2: "#ffbd66", sunc: "#fff3cf", ink: "#2a1038", night: 0 },
    dusk:   { s1: "#2f1350", s2: "#a8385f", w1: "#5e1f5f", w2: "#2f1350", sunc: "#ff8a5c", ink: "#fff1e4", night: 0 },
    night:  { s1: "#060a24", s2: "#2b3a7a", w1: "#141f55", w2: "#070b27", sunc: "#fdeec4", ink: "#f1f3ff", night: 1 },
  };
  for (const k in P) for (const c in P[k]) if (c !== "night") P[k][c] = hex(P[k][c]);
  const want = () => P[root.classList.contains("dark-mode") ? "night" : root.dataset.phase] || P.dawn;
  const cur = JSON.parse(JSON.stringify(want()));

  /* Hero name: measured from the page, drawn to a texture for its reflection */
  const name = document.getElementById("hero-name");
  const base = document.getElementById("waterline");
  const text = document.createElement("canvas");
  const tex = gl.createTexture();
  let W = 0, V = 0, K = 1, horizon = 0, box = [0, 0, 1, 1];
  const measure = () => {
    W = root.clientWidth; V = window.innerHeight;
    K = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / (W * V)));
    canvas.width = Math.round(W * K); canvas.height = Math.round(V * K);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const b = base.getBoundingClientRect(), n = name.getBoundingClientRect(), cs = getComputedStyle(name);
    const size = parseFloat(cs.fontSize);
    horizon = b.bottom + window.scrollY;
    text.width = Math.ceil(n.width); text.height = Math.ceil(size * 0.85);
    const ctx = text.getContext("2d");
    ctx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = cs.letterSpacing;
    ctx.fillText(name.dataset.text, 0, text.height);
    box = [n.left, 0, text.width, text.height];
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, text);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
  };

  /* Ripples, kept in page space so they scroll with the water */
  const drops = Array.from({ length: DROPS }, () => [0, 0, -99]);
  let next = 0;
  const now = () => performance.now() / 1000;
  const drop = (x, y) => {
    const d = y + window.scrollY - horizon;
    if (d < 4) return;
    drops[next] = [x, d, now()];
    next = (next + 1) % DROPS;
  };
  const scene = (window.scene = { rise: still.matches ? 1 : 0, reflect: still.matches ? 1 : 0, drop, measure: () => { measure(); draw(); }, redraw: () => draw(true) });

  let last = now();
  function draw(snap) {
    const t = now(), to = want(), e = snap || still.matches ? 1 : 1 - Math.exp(-(t - last) * 2.6);
    last = t;
    for (const k of ["s1", "s2", "w1", "w2", "sunc", "ink"]) {
      for (let i = 0; i < 3; i++) cur[k][i] += (to[k][i] - cur[k][i]) * e;
      gl.uniform3fv(u(k), cur[k]);
    }
    cur.night += (to.night - cur.night) * e;
    const r0 = Math.min(W * 0.17, V * 0.2), sr = r0 * (1 - 0.45 * cur.night);   // the moon is smaller and rides above the name
    gl.uniform1f(u("night"), cur.night);
    gl.uniform2f(u("R"), W, V);
    gl.uniform1f(u("K"), K);
    gl.uniform1f(u("T"), still.matches ? 12 : t % 1000);
    gl.uniform1f(u("H"), horizon - window.scrollY);
    gl.uniform1f(u("H0"), horizon);
    gl.uniform1f(u("sr"), sr);
    gl.uniform2f(u("sun"), W * 0.66, r0 * (0.95 + 0.75 * cur.night));
    gl.uniform1f(u("rise"), scene.rise);
    gl.uniform1f(u("refl"), scene.reflect);
    gl.uniform4f(u("nb"), box[0], box[1], box[2], box[3]);
    gl.uniform3fv(u("drops"), drops.flatMap(([x, y, s]) => [x, y, t - s]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const loop = () => { if (!document.hidden) draw(); requestAnimationFrame(loop); };

  measure();
  draw(true);
  root.classList.add("has-scene");
  document.fonts?.ready.then(scene.measure);
  window.addEventListener("load", scene.measure);
  let rs;
  window.addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(scene.measure, 80); });
  if (still.matches) {
    let q = false;
    window.addEventListener("scroll", () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; draw(); }); } }, { passive: true });
  } else {
    let px = 0, py = 0;
    window.addEventListener("pointermove", (e) => {
      if (Math.hypot(e.clientX - px, e.clientY - py) < 110) return;
      px = e.clientX; py = e.clientY; drop(px, py);
    }, { passive: true });
    window.addEventListener("pointerdown", (e) => drop(e.clientX, e.clientY), { passive: true });
    loop();
  }
})();
