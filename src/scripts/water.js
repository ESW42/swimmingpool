// Bassin interactif : simulation de hauteur d'eau (équation d'onde sur une grille),
// réfraction d'un fond en mosaïque, caustiques et reflet du soleil.
// WebGL2 seul, aucune dépendance. Le canvas est décoratif (aria-hidden) :
// le texte de la page ne dépend jamais de lui.

const VERT = `#version 300 es
in vec2 p;
out vec2 vUv;
void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

// Mise à jour de la surface : r = hauteur, g = vitesse
const SIM = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uState;
uniform vec2 uTexel;
out vec4 o;
void main(){
  vec4 s = texture(uState, vUv);
  float avg = (
    texture(uState, vUv + vec2(uTexel.x, 0.0)).r +
    texture(uState, vUv - vec2(uTexel.x, 0.0)).r +
    texture(uState, vUv + vec2(0.0, uTexel.y)).r +
    texture(uState, vUv - vec2(0.0, uTexel.y)).r) * 0.25;
  s.g += (avg - s.r) * 2.0;
  s.g *= 0.986;
  s.r += s.g;
  s.r *= 0.9985;
  o = s;
}`;

// Une goutte : bosse en cosinus centrée sur uCenter
const DROP = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uState;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uStrength;
uniform float uAspect;
out vec4 o;
void main(){
  vec4 s = texture(uState, vUv);
  vec2 d = vUv - uCenter; d.x *= uAspect;
  float drop = max(0.0, 1.0 - length(d) / uRadius);
  drop = 0.5 - cos(drop * 3.14159265) * 0.5;
  s.r += drop * uStrength;
  o = s;
}`;

// Rendu : fond en pierre, absorption de la lumière selon la profondeur, caustiques, reflet
const RENDER = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uState;
uniform vec2 uTexel;
uniform vec2 uRes;
uniform float uTime;
uniform float uFill;
uniform float uSim;
out vec4 o;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }

// réseau de caustiques (déformations successives)
float caustic(vec2 uv, float t){
  vec2 p = mod(uv * 6.2831, 6.2831) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 5; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 5.0;
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 8.0);
}

// fond : dalles de pierre reconstituée 60 x 40, joints fins, grain léger
vec3 stoneFloor(vec2 q){
  vec2 t = q * vec2(5.0, 7.5);
  t.x += step(1.0, mod(floor(t.y), 2.0)) * 0.5;
  vec2 f = fract(t), c = floor(t);
  float h = hash(c);
  vec3 base = mix(vec3(0.86, 0.84, 0.78), vec3(0.92, 0.90, 0.85), h);
  base *= 0.94 + 0.08 * noise(q * 60.0) + 0.04 * noise(q * 9.0);
  float j = smoothstep(0.0, 0.012, f.x) * smoothstep(1.0, 0.988, f.x) * smoothstep(0.0, 0.018, f.y) * smoothstep(1.0, 0.982, f.y);
  return base * mix(0.9, 1.0, j);
}

void main(){
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;

  float hC = texture(uState, uv).r;
  float hX = texture(uState, uv + vec2(uTexel.x, 0.0)).r - texture(uState, uv - vec2(uTexel.x, 0.0)).r;
  float hY = texture(uState, uv + vec2(0.0, uTexel.y)).r - texture(uState, uv - vec2(0.0, uTexel.y)).r;
  vec3 n = normalize(vec3(-hX * 7.0 * uSim, -hY * 7.0 * uSim, 1.0));

  // houle lente permanente
  vec2 w = vec2(uv.x * aspect, uv.y);
  float sw = noise(w * 3.0 + vec2(uTime * 0.12, uTime * 0.07)) - 0.5;
  float sw2 = noise(w * 7.0 - vec2(uTime * 0.18, -uTime * 0.11)) - 0.5;
  n = normalize(n + vec3(sw * 0.05 + sw2 * 0.03, sw2 * 0.05 - sw * 0.02, 0.0));

  // profondeur : petit bain à gauche, grand bain à droite
  float depth = mix(1.5, 3.1, smoothstep(0.05, 0.95, uv.x));
  vec2 refr = w + n.xy * 0.06 * depth;
  vec3 col = stoneFloor(refr);

  // ombre portée de la margelle (soleil en haut à gauche), bord net
  float shTop = smoothstep(0.075, 0.068, 1.0 - refr.y);
  float shLeft = smoothstep(0.05, 0.044, refr.x);
  float shadow = max(shTop, shLeft);

  // caustiques, absentes dans l'ombre, plus fortes là où la surface se creuse
  float t = uTime * 0.5;
  float cs = caustic(refr * 1.5, t) * 0.75 + caustic(refr * 2.4 + 3.1, t * 1.15) * 0.5;
  cs *= 1.0 + clamp(-hC * 22.0, -0.7, 1.6) * uSim;
  col += vec3(1.0, 0.99, 0.94) * cs * 1.0 * (1.0 - shadow);
  col *= mix(1.0, 0.66, shadow);

  // absorption : le rouge disparaît d'abord, ce qui donne le turquoise
  vec3 absorb = vec3(0.55, 0.13, 0.10);
  col *= exp(-absorb * depth * 1.15);
  col = mix(col, vec3(0.03, 0.30, 0.37), 0.1 * depth);
  col += vec3(0.9, 0.97, 0.96) * cs * 0.22 * (1.0 - shadow);
  col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 0.86);

  // surface : reflet du ciel en incidence rasante, scintillement du soleil
  vec3 V = vec3(0.0, 0.0, 1.0);
  float fres = pow(1.0 - max(dot(n, V), 0.0), 2.4);
  col += vec3(0.82, 0.93, 0.96) * fres * 0.7;
  vec3 L = normalize(vec3(-0.4, 0.5, 0.77));
  float spec = pow(max(dot(n, normalize(L + V)), 0.0), 420.0);
  col += vec3(1.0, 0.98, 0.9) * spec * 2.2;

  // arrivée : la ligne d'eau monte depuis le bas du bassin
  float level = uFill * 1.08 - 0.04;
  float wet = smoothstep(level + 0.01, level - 0.01, 1.0 - uv.y);
  vec3 dry = stoneFloor(w) * mix(0.66, 1.0, 1.0 - max(smoothstep(0.075, 0.068, 1.0 - uv.y), smoothstep(0.05, 0.044, uv.x)));
  col = mix(dry, col, wet);
  col += vec3(1.0) * smoothstep(0.01, 0.0, abs((1.0 - uv.y) - level)) * 0.4 * (1.0 - step(1.0, uFill));

  // légère courbe de tons
  col = pow(col, vec3(1.08));
  o = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
  return s;
}
function program(gl, vs, fsSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.bindAttribLocation(p, 0, 'p');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i);
    u[info.name] = gl.getUniformLocation(p, info.name);
  }
  return { p, u };
}

export function initWater(canvas, { fillOnStart = true, interactive = true, ambient = true } = {}) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  // Rendu logiciel (pas de GPU) : on garde l'image fixe, la simulation coûterait trop cher.
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer) && !/[?&]webgl=force/.test(location.search)) return null;

  const floatOk = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');

  let vs, sim, drop, render;
  try {
    vs = compile(gl, gl.VERTEX_SHADER, VERT);
    render = program(gl, vs, RENDER);
    if (floatOk) {
      sim = program(gl, vs, SIM);
      drop = program(gl, vs, DROP);
    }
  } catch (e) {
    return null;
  }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const SIM_W = coarse ? 160 : 256;
  let simW = SIM_W, simH = SIM_W;
  let targets = [];

  function makeTarget(w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb };
  }

  let simOn = false;
  if (sim) {
    targets = [makeTarget(simW, simH), makeTarget(simW, simH)];
    simOn = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  if (!simOn) {
    // pas de rendu flottant : texture neutre, caustiques seules
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    targets = [{ tex: t }, { tex: t }];
  }

  let aspect = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75);
    const w = Math.max(2, Math.round(r.width * dpr));
    const h = Math.max(2, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    aspect = r.width / Math.max(1, r.height);
    if (simOn) {
      const nh = Math.max(64, Math.round(SIM_W / Math.max(aspect, 0.4)));
      if (nh !== simH) {
        simW = SIM_W; simH = nh;
        targets.forEach((t) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); });
        targets = [makeTarget(simW, simH), makeTarget(simW, simH)];
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
    }
    if (!running) draw(lastT);
  }

  function pass(prog, setup) {
    const src = targets[0], dst = targets[1];
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
    gl.viewport(0, 0, simW, simH);
    gl.useProgram(prog.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(prog.u.uState, 0);
    setup && setup(prog.u);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    targets = [dst, src];
  }

  const drops = [];
  function addDrop(x, y, radius, strength) {
    if (!simOn) return;
    drops.push([x, y, radius, strength]);
    if (!running) frameOnce();
  }

  let fill = fillOnStart && !reduce.matches ? 0 : 1;
  let fillStart = performance.now();
  let lastT = 0;

  function draw(t) {
    lastT = t;
    if (simOn) {
      while (drops.length) {
        const [x, y, r, s] = drops.shift();
        pass(drop, (u) => {
          gl.uniform2f(u.uCenter, x, y);
          gl.uniform1f(u.uRadius, r);
          gl.uniform1f(u.uStrength, s);
          gl.uniform1f(u.uAspect, aspect);
        });
      }
      if (!reduce.matches) {
        pass(sim, (u) => gl.uniform2f(u.uTexel, 1 / simW, 1 / simH));
        pass(sim, (u) => gl.uniform2f(u.uTexel, 1 / simW, 1 / simH));
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(render.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, targets[0].tex);
    gl.uniform1i(render.u.uState, 0);
    gl.uniform2f(render.u.uTexel, 1 / simW, 1 / simH);
    gl.uniform2f(render.u.uRes, canvas.width, canvas.height);
    gl.uniform1f(render.u.uTime, reduce.matches ? 12.0 : t / 1000);
    gl.uniform1f(render.u.uFill, fill);
    gl.uniform1f(render.u.uSim, simOn ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  let running = false;
  let visible = true;
  let raf = 0;
  let nextAmbient = 0;

  function loop(t) {
    raf = 0;
    if (!running) return;
    if (fill < 1) {
      const k = Math.min(1, (t - fillStart) / 1300);
      fill = 1 - Math.pow(1 - k, 3);
      if (k >= 1) { fill = 1; addDrop(0.62, 0.55, 0.09, 0.05); }
    }
    if (ambient && t > nextAmbient) {
      addDrop(Math.random(), Math.random(), 0.018 + Math.random() * 0.02, (Math.random() < 0.5 ? -1 : 1) * 0.012);
      nextAmbient = t + 900 + Math.random() * 1800;
    }
    draw(t);
    raf = requestAnimationFrame(loop);
  }
  function frameOnce() {
    if (!raf) raf = requestAnimationFrame((t) => { raf = 0; draw(t); });
  }
  function start() {
    if (running || reduce.matches || !visible || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  // pointeur : une traînée de petites gouttes, espacées
  let lastDrop = 0, lx = -1, ly = -1;
  function onMove(e) {
    if (!interactive) return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = 1 - (e.clientY - r.top) / r.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    const now = performance.now();
    const dist = Math.hypot((x - lx) * aspect, y - ly);
    if (now - lastDrop > 24 && dist > 0.008) {
      addDrop(x, y, coarse ? 0.035 : 0.026, e.pointerType === 'touch' ? 0.03 : 0.018);
      lastDrop = now; lx = x; ly = y;
      if (reduce.matches) frameOnce();
    }
  }
  function onDown(e) {
    if (!interactive) return;
    const r = canvas.getBoundingClientRect();
    addDrop((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, 0.05, 0.06);
  }
  const target = canvas.parentElement || canvas;
  target.addEventListener('pointermove', onMove, { passive: true });
  target.addEventListener('pointerdown', onDown, { passive: true });

  const io = new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    visible ? start() : stop();
  }, { rootMargin: '80px' });
  io.observe(canvas);

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  reduce.addEventListener('change', () => {
    if (reduce.matches) { stop(); fill = 1; frameOnce(); } else start();
  });

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); canvas.dataset.lost = '1'; });

  resize();
  // bruit de départ pour que l'eau vive tout de suite
  for (let i = 0; i < 6; i++) addDrop(Math.random(), Math.random(), 0.03, 0.01 * (i % 2 ? 1 : -1));
  draw(0);
  canvas.classList.add('is-live');
  start();
  if (reduce.matches) frameOnce();

  return {
    addDrop,
    setPaused(p) { p ? stop() : start(); },
  };
}
