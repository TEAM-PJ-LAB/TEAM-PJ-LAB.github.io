/* =========================================================
   TeamPJ — home film
   One WebGL2 canvas behind the hero and the Portwright story,
   driven by scroll: the PJ mark in 3D, then one real fix
   carried from upstream into a vendor kernel.
   No libraries. The scene is drawn in linear light into an
   off-screen target (mirror image on the floor first), then
   bloomed, tone-mapped and grained on its way to the canvas.
   If WebGL2 is missing, html.hm-film-on is removed and the
   static layout in style.css takes over.
   ========================================================= */
(() => {
  'use strict';
  const html = document.documentElement, root = document.querySelector('[data-film]');
  if (!root || !html.classList.contains('hm-film-on')) return;
  const $ = (s, c = root) => c.querySelector(s), $$ = (s, c = root) => [...c.querySelectorAll(s)];
  const view = $('.hm-film__view'), canvas = $('canvas', view);
  const titleCap = $('.hm-cap--title'), stageHead = document.querySelector('.hm-stage__head');
  const moved = stageHead ? [$('.hm-stage__name', stageHead), $('.hm-stage__row', stageHead)].filter(Boolean) : [];
  let dead = false;
  const stop = () => {                       // back to the static page
    dead = true;
    html.classList.remove('hm-film-on');
    moved.forEach((el) => stageHead.insertBefore(el, stageHead.querySelector('.hm-pipe')));
  };
  let gl = null;
  try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); } catch (e) { /* no WebGL2 */ }
  if (!gl) { html.classList.remove('hm-film-on'); return; }

  /* ---------- Small maths ---------- */
  const { sin, cos, min, max, abs, PI, exp, sqrt, round } = Math;
  const sat = (v) => min(1, max(0, v));
  const seg = (v, a, b) => sat((v - a) / (b - a));
  const ss = (t) => t * t * (3 - 2 * t);
  const out3 = (t) => 1 - (1 - t) ** 3;
  const back = (t) => 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mulS = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => mulS(a, 1 / (sqrt(dot(a, a)) || 1));
  const qAxis = (x, y, z, a) => { const k = sin(a / 2) / (sqrt(x * x + y * y + z * z) || 1); return [x * k, y * k, z * k, cos(a / 2)]; };
  const qMul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qRot = (q, v) => { const t = add(cross(q, v), mulS(v, q[3])); return add(v, mulS(cross(q, t), 2)); };
  const Q0 = [0, 0, 0, 1], QY90 = qAxis(0, 1, 0, PI / 2), QFLAT = qAxis(1, 0, 0, -PI / 2);
  const perspective = (fovy, asp, n, f) => { const t = 1 / Math.tan(fovy / 2), k = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * k, -1, 0, 0, 2 * f * n * k, 0]; };
  const ortho = (r, n, f) => [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
  const lookAt = (e, c, u) => { const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };
  const mul4 = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map((c) => (c / 255) ** 2.2); };
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  /* the tone curve of the last pass and its inverse, so a background can be set to an exact screen colour */
  const aces = (x) => (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), A1 = aces(1);
  const toLinear = (d) => { const y = (d ** 2.2) * A1; let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (aces(m) < y) a = m; else b = m; } return (a + b) / 2; };

  /* ---------- Colours (linear) ---------- */
  const ORANGE = hex('#FE682A'), INK = hex('#161617'), WHITE = [1, 1, 1], PCB = hex('#101113'), CHIP = hex('#1d1f23'), LID = hex('#3a3d43'),
    STEEL = hex('#2b2e33'), ASH = hex('#6b625c'), LED = hex('#2a2a2a'), CAP = hex('#26282c'), COIL = hex('#3c4046'), RAIL = hex('#0b0b0c'), GOLD = hex('#d9a441'), TAN = hex('#b89c6c'), COPPER = hex('#4a2a17'), TIN = hex('#9a9da3'), SILK = hex('#c9ccd1');
  const HOT = [1, 0.36, 0.1];                // the orange, lifted, for light that is added on top

  /* ---------- GL plumbing ---------- */
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = (vs, fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const loc = {};
    return { p, u: (k) => (k in loc ? loc[k] : (loc[k] = gl.getUniformLocation(p, k))) };
  };
  const mesh = (verts, idx) => {
    const vbo = gl.createBuffer(), ibo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { vbo, ibo, count: idx.length };
  };
  /* instanced batch: a mesh (position + normal) drawn n times; six vec4 per instance */
  const FL = 24;
  const batch = (m, cap) => {
    const vao = gl.createVertexArray(), buf = gl.createBuffer(), data = new Float32Array(cap * FL);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (let k = 0; k < 6; k++) { gl.enableVertexAttribArray(2 + k); gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, FL * 4, k * 16); gl.vertexAttribDivisor(2 + k, 1); }
    gl.bindVertexArray(null);
    const b = {
      n: 0,
      /* p position, q rotation, s size, c colour; o: a alpha, e emissive, ed edge strength, eh edge hue (0 white, 1 orange), r roughness, m metal, k kind, x/y extra */
      put(p, q, s, c, o = {}) {
        if (b.n >= cap) return;
        const e = o.e || [0, 0, 0], i = b.n++ * FL;
        data[i] = p[0]; data[i + 1] = p[1]; data[i + 2] = p[2]; data[i + 3] = o.a == null ? 1 : o.a;
        data[i + 4] = q[0]; data[i + 5] = q[1]; data[i + 6] = q[2]; data[i + 7] = q[3];
        data[i + 8] = s[0]; data[i + 9] = s[1]; data[i + 10] = s[2]; data[i + 11] = o.ed || 0;
        data[i + 12] = c[0]; data[i + 13] = c[1]; data[i + 14] = c[2]; data[i + 15] = o.r == null ? 0.5 : o.r;
        data[i + 16] = e[0]; data[i + 17] = e[1]; data[i + 18] = e[2]; data[i + 19] = o.m || 0;
        data[i + 20] = o.k || 0; data[i + 21] = o.eh || 0; data[i + 22] = o.x || 0; data[i + 23] = o.y || 0;
      },
      flush() { if (b.n) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, b.n * FL); } },
      draw() { if (b.n) { gl.bindVertexArray(vao); gl.drawElementsInstanced(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0, b.n); } },
    };
    return b;
  };

  /* ---------- Meshes ---------- */
  const cube = (() => {
    const v = [], ix = [];
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach((n, f) => {
      const u = [n[1], n[2], n[0]], w = cross(n, u);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => v.push((n[0] + u[0] * a + w[0] * b) / 2, (n[1] + u[1] * a + w[1] * b) / 2, (n[2] + u[2] * a + w[2] * b) / 2, n[0], n[1], n[2]));
      ix.push(f * 4, f * 4 + 1, f * 4 + 2, f * 4, f * 4 + 2, f * 4 + 3);
    });
    return mesh(v, ix);
  })();
  /* the two letters of the mark: outline loops (1/2000 of the mark's height) and cap triangles, traced from /assets/brand/pj-logo.svg */
  const MARK = [{loops:[[-943,-980,-897,-980,-832,-981,-757,-981,-683,-981,-618,-980,-571,-980,-554,-979,-553,-972,-553,-954,-553,-926,-553,-888,-553,-843,-553,-791,-553,-734,-553,-673,-553,-611,-552,-554,-552,-502,-552,-457,-552,-420,-552,-392,-552,-374,-552,-368,-548,-368,-540,-367,-527,-367,-509,-367,-488,-367,-463,-367,-437,-367,-408,-367,-357,-367,-315,-367,-281,-366,-254,-366,-232,-365,-214,-364,-200,-362,-186,-360,-127,-349,-71,-332,-17,-310,34,-283,81,-252,126,-215,167,-173,205,-127,216,-112,227,-95,238,-78,249,-60,259,-41,269,-22,277,-4,285,14,286,17,288,20,289,22,290,25,291,27,292,29,292,31,294,34,295,38,297,43,299,49,302,55,304,62,306,68,308,75,310,83,313,92,315,100,318,109,320,118,322,128,325,139,327,150,332,176,336,204,338,233,340,264,340,295,340,325,338,354,335,381,324,440,307,497,287,553,261,606,231,657,197,705,159,751,117,792,91,815,64,835,35,855,5,872,-26,888,-57,902,-89,915,-122,925,-136,929,-149,932,-161,935,-174,937,-187,940,-201,942,-217,944,-235,946,-242,947,-252,948,-269,948,-297,948,-341,949,-404,949,-491,949,-607,949,-698,949,-773,949,-834,949,-882,949,-917,949,-942,949,-956,948,-960,948,-961,865,-961,647,-962,339,-962,-15,-962,-368,-962,-677,-961,-895,-961,-979],[-303,22,-335,21,-378,21,-426,21,-473,21,-513,21,-542,22,-553,22,-553,102,-553,191,-553,282,-553,370,-552,449,-552,513,-552,555,-551,571,-539,572,-510,572,-470,572,-423,572,-376,572,-334,571,-304,571,-290,570,-279,568,-268,565,-259,563,-251,560,-243,558,-235,555,-227,551,-218,547,-208,542,-196,535,-184,527,-173,518,-161,508,-150,498,-140,488,-131,478,-125,470,-118,460,-111,450,-104,439,-98,428,-93,419,-89,410,-85,400,-85,399,-84,398,-84,396,-83,395,-83,393,-76,374,-71,353,-67,331,-66,310,-65,288,-66,267,-69,246,-74,226,-75,220,-77,215,-79,209,-81,202,-83,196,-85,191,-87,186,-88,183,-105,151,-124,122,-146,97,-170,75,-197,56,-225,41,-255,30,-287,23]],tris:[130,144,145,182,183,184,184,185,186,143,144,130,130,131,132,132,133,134,134,0,1,1,2,3,3,4,5,5,6,7,7,8,9,9,10,11,11,12,13,13,14,15,30,31,32,32,33,34,34,35,36,36,37,38,38,39,40,40,41,42,42,43,44,44,45,46,46,47,48,48,49,50,50,51,52,52,53,54,54,55,56,61,62,63,63,64,65,65,66,67,67,68,69,69,70,71,71,72,73,73,74,75,75,76,77,77,78,79,79,80,81,81,82,83,83,84,85,85,86,87,87,88,89,89,90,91,91,92,93,93,94,95,95,96,97,97,98,99,99,100,101,101,102,103,103,104,105,105,106,107,107,108,109,109,110,111,111,112,113,113,114,115,115,116,117,117,118,119,119,120,121,121,122,123,123,124,125,125,126,127,127,128,129,129,130,145,182,184,186,142,143,130,130,132,134,134,1,3,3,5,7,7,9,11,11,13,15,30,32,34,34,36,38,38,40,42,42,44,46,46,48,50,50,52,54,54,56,57,61,63,65,65,67,69,69,71,73,73,75,77,77,79,81,81,83,85,85,87,89,89,91,93,93,95,97,97,99,101,101,103,105,105,107,109,109,111,113,113,115,117,117,119,121,121,123,125,125,127,129,129,145,146,182,186,187,141,142,130,130,134,3,3,7,11,11,15,16,29,30,34,34,38,42,42,46,50,50,54,57,60,61,65,65,69,73,73,77,81,81,85,89,89,93,97,97,101,105,105,109,113,113,117,121,121,125,129,129,146,147,140,141,130,130,3,11,11,16,17,28,29,34,34,42,50,50,57,58,59,60,65,65,73,81,81,89,97,97,105,113,113,121,129,129,147,148,139,140,130,130,11,17,28,34,50,50,58,59,59,65,81,81,97,113,129,148,149,138,139,130,130,17,18,27,28,50,50,59,81,129,149,150,137,138,130,130,18,19,26,27,50,50,81,113,113,129,150,136,137,130,130,19,20,25,26,50,113,150,151,135,136,130,130,20,21,24,25,50,113,151,152,211,135,130,130,21,22,23,24,50,113,152,153,130,22,23,113,153,154,211,130,23,113,154,155,210,211,23,113,155,156,209,210,23,113,156,157,208,209,23,113,157,158,207,208,23,113,158,159,206,207,23,113,159,160,206,23,50,113,160,161,205,206,50,113,161,162,204,205,50,113,162,163,203,204,50,113,163,164,202,203,50,113,164,165,201,202,50,113,165,166,200,201,50,113,166,167,199,200,50,113,167,168,198,199,50,113,168,169,197,198,50,113,169,170,196,197,50,113,170,171,195,196,50,113,171,172,194,195,50,113,172,173,193,194,50,113,173,174,192,193,50,113,174,175,191,192,50,113,175,176,190,191,50,113,176,177,189,190,50,50,113,177,188,189,50,50,177,178,187,188,50,50,178,179,182,187,50,50,179,180,181,182,50,50,180,181]},{loops:[[-372,-981,-284,-981,-159,-982,-16,-981,128,-981,256,-981,350,-980,392,-979,417,-976,441,-972,465,-967,489,-962,512,-956,534,-949,554,-941,573,-933,575,-933,577,-932,579,-931,581,-930,583,-929,586,-928,588,-927,591,-926,602,-921,613,-916,624,-910,635,-904,647,-897,660,-889,674,-880,689,-870,708,-857,727,-842,746,-826,764,-809,783,-791,800,-773,816,-754,830,-736,836,-728,842,-720,848,-711,854,-703,859,-695,864,-687,868,-680,879,-663,879,-662,880,-660,881,-659,886,-650,892,-638,898,-625,905,-611,911,-596,917,-582,922,-568,927,-556,931,-541,936,-527,940,-513,943,-500,946,-488,949,-477,951,-466,952,-456,953,-455,953,-453,953,-451,953,-449,954,-447,954,-446,955,-443,955,-439,956,-434,957,-427,958,-419,959,-411,960,-402,961,-392,961,-383,962,-317,962,-160,962,59,962,307,962,554,962,769,961,921,961,979,956,980,943,980,922,980,895,980,862,980,824,980,782,980,737,980,514,980,514,587,515,326,515,116,515,-48,515,-172,515,-260,514,-318,514,-352,513,-365,509,-381,505,-396,500,-411,494,-425,487,-438,479,-451,470,-463,460,-476,449,-487,438,-497,426,-507,413,-515,399,-523,386,-530,372,-535,359,-539,357,-539,355,-540,353,-540,351,-541,349,-541,347,-542,345,-543,338,-544,328,-545,311,-546,282,-547,236,-547,169,-547,76,-547,-47,-547,-146,-547,-226,-547,-288,-547,-335,-548,-369,-548,-390,-548,-402,-548,-406,-549,-406,-568,-407,-617,-407,-686,-407,-764,-407,-843,-407,-912,-406,-961,-406,-980]],tris:[153,154,0,0,1,2,2,3,4,4,5,6,6,7,8,8,9,10,10,11,12,12,13,14,14,15,16,22,23,24,24,25,26,26,27,28,28,29,30,30,31,32,32,33,34,34,35,36,36,37,38,38,39,40,40,41,42,42,43,44,44,45,46,46,47,48,49,50,51,51,52,53,53,54,55,55,56,57,57,58,59,59,60,61,61,62,63,63,64,65,65,66,67,72,73,74,74,75,76,76,77,78,78,79,80,80,81,82,82,83,84,84,85,86,86,87,88,88,89,90,90,91,92,92,93,94,94,95,96,96,97,98,123,124,125,125,126,127,127,128,129,137,138,139,139,140,141,141,142,143,143,144,145,145,146,147,147,148,149,149,150,151,151,152,153,153,0,2,2,4,6,6,8,10,10,12,14,14,16,17,21,22,24,24,26,28,28,30,32,32,34,36,36,38,40,40,42,44,44,46,48,48,49,51,51,53,55,55,57,59,59,61,63,63,65,67,72,74,76,76,78,80,80,82,84,84,86,88,88,90,92,92,94,96,96,98,99,123,125,127,127,129,130,137,139,141,141,143,145,145,147,149,149,151,153,153,2,6,6,10,14,14,17,18,20,21,24,24,28,32,32,36,40,40,44,48,48,51,55,55,59,63,63,67,68,71,72,76,76,80,84,84,88,92,92,96,99,123,127,130,137,141,145,145,149,153,153,6,14,14,18,19,19,20,24,24,32,40,40,48,55,55,63,68,70,71,76,76,84,92,92,99,100,136,137,145,145,153,14,14,19,24,24,40,55,55,68,69,69,70,76,76,92,100,136,145,14,14,24,55,55,69,76,76,100,101,135,136,14,14,55,76,76,101,102,134,135,14,14,76,102,133,134,14,14,102,103,132,133,14,14,103,104,131,132,14,14,104,105,130,131,14,14,105,106,123,130,14,14,106,107,122,123,14,14,107,108,121,122,14,14,108,109,120,121,14,14,109,110,119,120,14,14,110,111,118,119,14,14,111,112,117,118,14,14,112,113,116,117,14,14,113,114,115,116,14,14,114,115]}];
  const outlines = MARK.map((L) => L.loops.map((l) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push([l[i] / 2000, l[i + 1] / 2000]); return p; }));
  const letter = (L, loops, depth, bev) => {
    const pts = loops.flat(), N = pts.length, v = [], ix = [];
    const n2 = (x, y) => { const k = 1 / (sqrt(x * x + y * y) || 1); return [x * k, y * k]; };
    const nor = loops.flatMap((p) => p.map((b, i) => {
      const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], e1 = n2(b[1] - a[1], a[0] - b[0]), e2 = n2(c[1] - b[1], b[0] - c[0]);
      return n2(e1[0] + e2[0], e1[1] + e2[1]);
    }));
    const zf = depth / 2, zb = -depth / 2;
    /* eight rings of N vertices: cap, bevel, wall, wall, bevel, cap */
    const ring = (inset, z, nxy, nz) => pts.forEach((p, i) => { const n = nor[i], k = 1 / sqrt(nxy * nxy + nz * nz); v.push(p[0] - n[0] * inset, p[1] - n[1] * inset, z, n[0] * nxy * k, n[1] * nxy * k, nz * k); });
    ring(bev, zf, 0, 1); ring(bev, zf, 0.4, 0.92); ring(0, zf - bev, 0.92, 0.4); ring(0, zf - bev, 1, 0);
    ring(0, zb + bev, 1, 0); ring(0, zb + bev, 0.92, -0.4); ring(bev, zb, 0.4, -0.92); ring(bev, zb, 0, -1);
    for (let i = 0; i < L.tris.length; i += 3) {
      let [a, b, c] = [L.tris[i], L.tris[i + 1], L.tris[i + 2]];
      if ((pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[c][0] - pts[a][0]) * (pts[b][1] - pts[a][1]) < 0) [b, c] = [c, b];
      ix.push(a, b, c, 7 * N + a, 7 * N + c, 7 * N + b);
    }
    let o = 0;
    loops.forEach((p) => {
      for (let i = 0; i < p.length; i++) {
        const a = o + i, b = o + (i + 1) % p.length;
        [[1, 2], [3, 4], [5, 6]].forEach(([X, Y]) => ix.push(X * N + a, Y * N + b, X * N + b, X * N + a, Y * N + a, Y * N + b));
      }
      o += p.length;
    });
    return mesh(v, ix);
  };
  /* the same letters as a grid of bits, for the moment the mark comes apart */
  const GRID = 30, BITS = [];
  outlines.forEach((loops, li) => {
    for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
      const x = (gx + 0.5) / GRID - 0.5, y = (gy + 0.5) / GRID - 0.5;
      let inside = false;
      loops.forEach((p) => { for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside; });
      if (inside) BITS.push({ x, y, li, a: rnd(), b: rnd(), c: rnd() });
    }
  });

  /* ---------- Shaders ---------- */
  const HEAD = '#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n';
  const INST = `layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;
layout(location=2) in vec4 i0;layout(location=3) in vec4 i1;layout(location=4) in vec4 i2;layout(location=5) in vec4 i3;layout(location=6) in vec4 i4;layout(location=7) in vec4 i5;
vec3 rot(vec4 q,vec3 v){return v+2.0*cross(q.xyz,cross(q.xyz,v)+q.w*v);}`;
  /* uMir: x is 1 while the mirror image is drawn, y is the height of the mirror, z how much of it the floor gives back */
  const COMMON = `uniform vec3 uBg,uEye,uMir;uniform float uFog;uniform sampler2DShadow uSh;uniform float uShOn;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float shade(vec4 ls,float r){vec3 p=ls.xyz*0.5+0.5;if(uShOn<0.5||p.z>1.0||p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0)return 1.0;float s=0.0,t=r/2048.0;
for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(uSh,vec3(p.xy+vec2(x,y)*t,p.z-0.0016));return s/9.0;}
vec3 finish(vec3 c,vec3 w){c=mix(uBg,c,exp(-uFog*distance(uEye,w)));return uMir.x>0.5?mix(uBg,c,uMir.z*exp(-(w.y-uMir.y)*0.55)):c;}`;
  const main = program(`${HEAD}${INST}
uniform mat4 uVP,uLVP;uniform vec3 uMir;out vec3 vW,vN,vLoc,vScl;out vec4 vCol,vEmi,vMat,vX,vLS;
void main(){vec3 w=rot(i1,aPos*i2.xyz)+i0.xyz;vW=w;vN=rot(i1,aNor);vLoc=aPos;vScl=i2.xyz;vCol=vec4(i3.rgb,i0.w);vEmi=vec4(i4.rgb,i2.w);vMat=vec4(i3.w,i4.w,i5.x,i5.y);vX=i5;
vLS=uLVP*vec4(w+vN*0.03,1.0);if(uMir.x>0.5)w.y=2.0*uMir.y-w.y;gl_Position=uVP*vec4(w,1.0);}`,
  `${HEAD}${COMMON}
in vec3 vW,vN,vLoc,vScl;in vec4 vCol,vEmi,vMat,vX,vLS;out vec4 o;
uniform vec3 uL,uSky,uGnd,uRim,uEnvHi,uEnvLo,uBoxA,uBoxB;uniform float uKey,uTime,uScanY,uScanOn,uTrace;uniform vec2 uSw;
const vec3 OR=vec3(0.991,0.139,0.023);
vec3 env(vec3 r,float ro){r.xz=mat2(uSw.x,-uSw.y,uSw.y,uSw.x)*r.xz;float up=r.y*0.5+0.5;vec3 c=mix(uEnvLo,uEnvHi,up*up);float w=mix(0.07,0.5,ro);
c+=uBoxA*smoothstep(1.0-w-0.02,1.0-w*0.25,dot(r,normalize(vec3(-0.45,0.72,0.52))));
c+=uBoxB*smoothstep(1.0-w*1.3-0.04,1.0-w*0.3,dot(r,normalize(vec3(0.86,0.18,0.48))));
c+=uBoxA*0.45*smoothstep(0.93-w,0.995,dot(r,normalize(vec3(0.1,0.35,-0.93))));return c;}
void main(){float ro=vMat.x,me=vMat.y,kind=vMat.z;bool mark=kind>0.5&&kind<1.5;
if(uMir.x>0.5&&vW.y<uMir.y)discard;
if(mark&&vLoc.y+0.22*vLoc.x>vX.z)discard;
vec3 N=normalize(vN),V=normalize(uEye-vW),base=vCol.rgb;float a=vCol.a;
float sh=shade(vLS,2.0),ndl=max(dot(N,uL),0.0),fr=pow(1.0-max(dot(N,V),0.0),5.0);
vec3 F0=mix(vec3(0.04),base,me),F=F0+(1.0-F0)*fr;
vec3 c=base*(uKey*ndl*sh+mix(uGnd,uSky,N.y*0.5+0.5))*(1.0-me);
c+=env(reflect(-V,N),ro)*F*mix(1.0,0.3,ro)*(mark?1.6:1.0);
c+=uKey*sh*pow(max(dot(N,normalize(uL+V)),0.0),mix(220.0,14.0,ro))*(0.05+me*0.6)*(1.0-ro)*5.0;
c+=uRim*fr*0.7+vEmi.rgb;
if(mark){float d=vX.z-vLoc.y-0.22*vLoc.x;c+=OR*3.0*smoothstep(0.035,0.0,d);}
if(kind>1.5&&kind<2.5){float u=mix(vX.z,vX.w,vLoc.x+0.5),ph=fract(u*0.22-uTime*0.42);c+=OR*uTrace*(smoothstep(0.0,0.035,ph)*smoothstep(0.14,0.035,ph)*4.0+0.04);}
if(kind>2.5){vec3 ec=mix(vec3(0.5),OR*2.6,vX.y);
 if(abs(N.y)>0.5){vec2 q=vLoc.xz+0.5;float row=floor(q.y*26.0),h=hash(vec2(row,vX.w)),len=0.18+h*0.66+0.035*sin(uTime*1.7+row*1.9+vX.w),ind=0.08+floor(hash(vec2(vX.w,row))*3.0)*0.06;
  float on=step(ind,q.x)*step(q.x,len)*step(abs(fract(q.y*26.0)-0.5),0.2)*step(0.14,h);c+=ec*on*0.22*vX.z;a=max(a,on*0.42*vX.z);}
 float sc=uScanOn*exp(-pow((vW.y-uScanY)*7.0,2.0));c+=OR*sc*4.0;a=max(a,sc*0.6);}
if(vEmi.a>0.0){vec3 d=(0.5-abs(vLoc))*vScl;float e=d.x+d.y+d.z-min(d.x,min(d.y,d.z))-max(d.x,max(d.y,d.z));float k=(1.0-smoothstep(0.011,0.011+fwidth(e)*1.5,e))*vEmi.a;
 c+=mix(vec3(0.5),OR*2.6,vX.y)*k;a=max(a,k*0.9);}
o=vec4(finish(c,vW),a);}`);
  const depth = program(`${HEAD}${INST}
uniform mat4 uLVP;out vec3 vLoc;out vec4 vX;void main(){vLoc=aPos;vX=i5;gl_Position=uLVP*vec4(rot(i1,aPos*i2.xyz)+i0.xyz,1.0);}`,
  `${HEAD}in vec3 vLoc;in vec4 vX;out vec4 o;void main(){if(vX.x>0.5&&vX.x<1.5&&vLoc.y+0.22*vLoc.x>vX.z)discard;o=vec4(1.0);}`);
  const floor = program(`${HEAD}layout(location=0) in vec2 aQ;uniform mat4 uVP,uLVP;uniform vec3 uC;out vec3 vW;out vec4 vLS;
void main(){vW=vec3(uC.x+aQ.x*70.0,uC.y,uC.z+aQ.y*70.0);vLS=uLVP*vec4(vW,1.0);gl_Position=uVP*vec4(vW,1.0);}`,
  `${HEAD}${COMMON}
in vec3 vW;in vec4 vLS;out vec4 o;uniform vec3 uC,uPool;uniform float uGrid,uShK,uSoft,uRing,uRingA,uBlob,uRefl;
float soft(vec4 ls){vec3 p=ls.xyz*0.5+0.5;if(uShOn<0.5||p.z>1.0||p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0)return 1.0;float s=0.0,t=uSoft/2048.0;
for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++)s+=texture(uSh,vec3(p.xy+vec2(x,y)*t,p.z-0.0016));return s/25.0;}
void main(){float r=length(vW.xz-uC.xz),sh=1.0-soft(vLS);vec3 c=uBg;
vec2 g=vW.xz,fw=fwidth(g),l=abs(fract(g-0.5)-0.5)/fw;float line=1.0-min(min(l.x,l.y),1.0);
c+=vec3(line*0.012*uGrid*exp(-r*r/150.0));c+=uPool*exp(-r*r/20.0);
c+=vec3(0.991,0.139,0.023)*uRingA*(smoothstep(0.25,0.0,abs(r-uRing))*2.2+smoothstep(0.12,0.0,abs(r-uRing*0.62))*0.8);
c*=1.0-sh*uShK*exp(-r*r/90.0);vec2 e=(vW.xz-uC.xz)/vec2(2.0,0.62);c*=1.0-uBlob*exp(-dot(e,e));
float gr=1.0-max(normalize(uEye-vW).y,0.0);
o=vec4(mix(uBg,c,exp(-uFog*distance(uEye,vW))),1.0-uRefl*exp(-r*r/70.0)*(0.05+0.95*gr*gr*gr*gr));}`);
  const glow = program(`${HEAD}layout(location=0) in vec2 aQ;layout(location=1) in vec4 s0;layout(location=2) in vec4 s1;layout(location=3) in vec4 s2;
uniform mat4 uVP;uniform vec3 uR,uU,uMir;out vec2 vUV;out vec4 vC;out float vT;
void main(){vec2 z=vec2(s0.w,s0.w*s2.y);vec3 c=s0.xyz;if(uMir.x>0.5)c.y=2.0*uMir.y-c.y;
vec3 w=s2.w<0.5?c+uR*aQ.x*z.x+uU*aQ.y*z.y:s2.w<1.5?c+vec3(aQ.x*z.x,0.0,aQ.y*z.y):c+uR*aQ.x*z.x+vec3(0.0,aQ.y*z.y,0.0);
vUV=aQ;vC=s1;vT=s2.x;gl_Position=uVP*vec4(w,1.0);}`,
  `${HEAD}in vec2 vUV;in vec4 vC;in float vT;out vec4 o;uniform vec3 uMir;
void main(){float d=length(vUV),a;
if(vT<0.5)a=pow(max(1.0-d,0.0),2.4);
else if(vT<1.5)a=smoothstep(0.07,0.0,abs(d-0.9));
else a=pow(max(1.0-abs(vUV.x),0.0),1.6)*smoothstep(1.0,0.0,abs(vUV.y));
o=vec4(vC.rgb*vC.a*a*(uMir.x>0.5?uMir.z*0.6:1.0),1.0);}`);
  /* the way to the screen: shrink (keeping only what is brighter than uTh on the first step), grow back, then combine */
  const POST = `${HEAD}layout(location=0) in vec2 aQ;out vec2 vUV;void main(){vUV=aQ*0.5+0.5;gl_Position=vec4(aQ,0.0,1.0);}`;
  const down = program(POST, `${HEAD}in vec2 vUV;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uTh;
void main(){vec3 c=texture(uT,vUV).rgb*4.0+texture(uT,vUV+uPx).rgb+texture(uT,vUV-uPx).rgb+texture(uT,vUV+vec2(uPx.x,-uPx.y)).rgb+texture(uT,vUV-vec2(uPx.x,-uPx.y)).rgb;c/=8.0;
if(uTh>0.0){float b=max(c.r,max(c.g,c.b));c=min(c*max(b-uTh,0.0)/max(b,0.0001),vec3(6.0));}o=vec4(c,1.0);}`);
  const up = program(POST, `${HEAD}in vec2 vUV;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;
void main(){vec3 c=texture(uT,vUV+vec2(-2.0*uPx.x,0.0)).rgb+texture(uT,vUV+vec2(2.0*uPx.x,0.0)).rgb+texture(uT,vUV+vec2(0.0,2.0*uPx.y)).rgb+texture(uT,vUV+vec2(0.0,-2.0*uPx.y)).rgb;
c+=(texture(uT,vUV+vec2(-uPx.x,uPx.y)).rgb+texture(uT,vUV+uPx).rgb+texture(uT,vUV+vec2(uPx.x,-uPx.y)).rgb+texture(uT,vUV-uPx).rgb)*2.0;o=vec4(c/12.0,1.0);}`);
  const comp = program(POST, `${HEAD}in vec2 vUV;out vec4 o;uniform sampler2D uT,uB;uniform float uBloom,uVig,uGrain,uTime;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 aces(vec3 x){return (x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14);}
void main(){vec3 c=texture(uT,vUV).rgb+texture(uB,vUV).rgb*uBloom;float m=max(c.r,max(c.g,c.b));
c=mix(aces(c),c*(aces(vec3(m)).r/max(m,0.0001)),0.72)/${A1.toFixed(6)};c=pow(clamp(c,0.0,1.0),vec3(0.4545));
vec2 q=vUV-0.5;c*=1.0-uVig*smoothstep(0.18,0.95,dot(q,q)*2.0);
o=vec4(c+(hash(gl_FragCoord.xy+fract(uTime)*71.0)-0.5)*uGrain,1.0);}`);

  /* ---------- Buffers ---------- */
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
  const quadVao = gl.createVertexArray();
  gl.bindVertexArray(quadVao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const SMAX = 900, sprData = new Float32Array(SMAX * 12), sprBuf = gl.createBuffer(), sprVao = gl.createVertexArray();
  gl.bindVertexArray(sprVao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, sprBuf); gl.bufferData(gl.ARRAY_BUFFER, sprData.byteLength, gl.DYNAMIC_DRAW);
  for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 48, k * 16); gl.vertexAttribDivisor(1 + k, 1); }
  gl.bindVertexArray(null);
  let sprN = 0;
  /* type 0 soft dot, 1 ring, 2 beam; mode 0 faces the camera, 1 lies flat, 2 stands upright */
  const spr = (p, size, c, a, type = 0, mode = 0, tall = 1) => {
    if (sprN >= SMAX || a <= 0.002) return;
    const i = sprN++ * 12;
    sprData[i] = p[0]; sprData[i + 1] = p[1]; sprData[i + 2] = p[2]; sprData[i + 3] = size;
    sprData[i + 4] = c[0]; sprData[i + 5] = c[1]; sprData[i + 6] = c[2]; sprData[i + 7] = a;
    sprData[i + 8] = type; sprData[i + 9] = tall; sprData[i + 10] = 0; sprData[i + 11] = mode;
  };
  const solid = batch(cube, 1700), glass = batch(cube, 48);
  const DEPTH = 0.2, letP = batch(letter(MARK[0], outlines[0], DEPTH, 0.012), 2), letJ = batch(letter(MARK[1], outlines[1], DEPTH, 0.012), 2);
  const SH = 2048, shTex = gl.createTexture(), shFbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, shTex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /* ---------- Off-screen targets: the scene (multisampled, in a float format when the device has one) and five bloom steps ---------- */
  const FLOAT = !!gl.getExtension('EXT_color_buffer_float');
  const rt = { w: 0, h: 0, fmt: 0, samples: 0, ms: null, scene: null, mips: [], trash: [] };
  const target = (w, h, fmt) => {
    const t = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    rt.trash.push(() => { gl.deleteTexture(t); gl.deleteFramebuffer(f); });
    return { t, f, w, h };
  };
  const targets = (w, h, fmt, samples) => {
    rt.trash.forEach((fn) => fn()); rt.trash = [];
    const rb = (store) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); store(); rt.trash.push(() => gl.deleteRenderbuffer(r)); return r; };
    rt.scene = target(w, h, fmt);
    let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (samples > 1) {
      const f = gl.createFramebuffer(); rt.trash.push(() => gl.deleteFramebuffer(f));
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb(() => gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h)));
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb(() => gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h)));
      rt.ms = f;
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt.scene.f);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb(() => gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h)));
      rt.ms = rt.scene.f;
    }
    ok = ok && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    rt.mips = [];
    for (let i = 1; i <= 5; i++) rt.mips.push(target(max(2, w >> i), max(2, h >> i), fmt));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    rt.w = w; rt.h = h; rt.fmt = fmt; rt.samples = samples;
    return ok;
  };
  /* best first: float + multisample, then 8-bit + multisample, then 8-bit */
  const MODES = [[gl.R11F_G11F_B10F, 4], [gl.RGBA8, 4], [gl.RGBA8, 0]].filter((m) => FLOAT || m[0] === gl.RGBA8);
  let mode = 0;
  while (mode < MODES.length && !targets(8, 8, MODES[mode][0], MODES[mode][1])) mode++;
  if (mode >= MODES.length) throw new Error('no usable render target');

  /* ---------- The set: a board, two stacks of kernel layers, one fix ---------- */
  const TOP = 0.16, LOGO = [0, 12, 0], LOGO_FLOOR = 10.36, MARK_H = 3.0;
  /* [x, y, z, sx, sy, sz, colour, roughness, metal, order] — order staggers the drop onto the board */
  const PARTS = [
    [0, TOP + 0.09, 0, 1.5, 0.18, 1.5, CHIP, 0.5, 0.2, 0], [0, TOP + 0.2, 0, 1.22, 0.05, 1.22, LID, 0.3, 0.9, 1],
    [1.78, TOP + 0.06, -0.52, 0.95, 0.12, 0.56, CHIP, 0.5, 0.1, 2], [1.78, TOP + 0.06, 0.28, 0.95, 0.12, 0.56, CHIP, 0.5, 0.1, 3],
    [-1.72, TOP + 0.05, -0.95, 0.72, 0.1, 0.5, CHIP, 0.5, 0.1, 4], [-1.55, TOP + 0.05, 0.92, 0.52, 0.1, 0.52, CHIP, 0.5, 0.1, 5],
    [-3.08, TOP + 0.26, -1.5, 0.96, 0.52, 0.86, STEEL, 0.38, 0.5, 6], [-3.14, TOP + 0.17, -0.42, 0.78, 0.34, 0.62, STEEL, 0.38, 0.5, 7], [-3.14, TOP + 0.17, 0.4, 0.78, 0.34, 0.62, STEEL, 0.38, 0.5, 8],
    [1.3, TOP + 0.06, 2.02, 2.7, 0.12, 0.28, RAIL, 0.6, 0, 9], [3.0, TOP + 0.035, -1.55, 0.74, 0.07, 0.95, STEEL, 0.35, 1, 10],
    [0.92, TOP + 0.06, 1.28, 0.42, 0.12, 0.17, TIN, 0.3, 1, 11], [-0.4, TOP + 0.05, -1.75, 0.6, 0.1, 0.36, CHIP, 0.5, 0.1, 12],
  ];
  /* legs along the long sides of the packaged chips, and a printed outline around each */
  [2, 3, 4, 5, 12].forEach((n) => {
    const c = PARTS[n], count = round(c[3] / 0.085);
    for (let i = 0; i < count; i++) for (const side of [-1, 1]) PARTS.push([c[0] - c[3] / 2 + (i + 0.5) * (c[3] / count), TOP + 0.02, c[2] + side * (c[5] / 2 + 0.035), 0.036, 0.03, 0.1, TIN, 0.35, 1, c[9]]);
  });
  [0, 2, 3, 4, 5, 12].forEach((n) => {
    const c = PARTS[n], w = c[3] / 2 + (n ? 0.14 : 0.1), d = c[5] / 2 + (n ? 0.16 : 0.1);
    [[0, -d, w * 2, 0.014], [0, d, w * 2, 0.014], [-w, 0, 0.014, d * 2], [w, 0, 0.014, d * 2]].forEach(([x, z, sx, sz]) => PARTS.push([c[0] + x, TOP + 0.003, c[2] + z, sx, 0.004, sz, SILK, 0.7, 0, c[9] + 1]));
  });
  for (let i = 0; i < 3; i++) PARTS.push([-2.3 + i * 0.44, TOP + 0.1, 1.72, 0.32, 0.2, 0.32, COIL, 0.6, 0.2, 13 + i]);
  for (let i = 0; i < 26; i++) PARTS.push([0.02 + i * 0.1, TOP + 0.2, 1.96 + (i % 2) * 0.12, 0.034, 0.3, 0.034, GOLD, 0.3, 1, 16]);
  for (let i = 0; i < 4; i++) PARTS.push([(i % 2 ? 1 : -1) * 3.3, TOP + 0.007, (i < 2 ? 1 : -1) * 2.0, 0.34, 0.014, 0.34, GOLD, 0.35, 1, 17]);
  for (let i = 0; i < 34; i++) {            // passives in loose rows
    const x = -2.6 + rnd() * 5.6, z = -1.9 + rnd() * 3.6, tall = rnd() < 0.5;
    if (abs(x) < 1.05 && abs(z) < 1.05) continue;
    if (x > 1.1 && x < 2.45 && z > -1.0 && z < 0.75) continue;
    if (x < -1.1 && x > -2.25 && abs(abs(z) - 0.94) < 0.5) continue;
    PARTS.push([x, TOP + 0.035, z, tall ? 0.07 : 0.13, 0.07, tall ? 0.13 : 0.07, rnd() < 0.6 ? TAN : CAP, 0.6, 0, 18 + (i % 6)]);
  }
  /* copper: right-angle runs leaving the SoC, each ending in a via */
  const TRACES = [], VIAS = [];
  for (let i = 0; i < 46; i++) {
    const side = i % 4, k = ((i >> 2) - 5.5) * 0.115;
    let x = side === 0 ? 0.75 : side === 1 ? -0.75 : k, z = side === 2 ? 0.75 : side === 3 ? -0.75 : k, dx = side === 0 ? 1 : side === 1 ? -1 : 0, dz = side === 2 ? 1 : side === 3 ? -1 : 0, u = i * 7.3;
    for (let j = 0; j < 3; j++) {
      const len = (j === 0 ? 0.25 + abs(k) * 1.6 : 0.3 + rnd() * 1.1), nx = max(-3.4, min(3.4, x + dx * len)), nz = max(-2.1, min(2.1, z + dz * len)), l = abs(nx - x) + abs(nz - z);
      if (l > 0.05) TRACES.push({ p: [(x + nx) / 2, TOP + 0.004, (z + nz) / 2], q: dx ? Q0 : QY90, l, u0: dx + dz > 0 ? u : u + l, u1: dx + dz > 0 ? u + l : u });
      u += l; x = nx; z = nz;
      const turn = (rnd() < 0.5 ? 1 : -1) * ((i + j) % 2 ? 1 : -1);
      [dx, dz] = dx ? [0, k >= 0 ? 1 : -1] : [side < 2 ? (side === 0 ? 1 : -1) : turn, 0];
    }
    VIAS.push([x, TOP + 0.006, z]);
  }
  const VEND = [0, 0, 0], UPST = [-4.6, 0, -0.6], GATE = [-2.3, 2.32, 0.38];
  const vy = (k) => 1.18 + k * 0.36, uy = (k) => 0.92 + k * 0.36;
  const VT = 2, UT = 7, CELL = 0.24;                       // the layer the fix lands on, the layer it comes from
  /* six cells per shape: what the upstream layer expects, and what the vendor layer can take */
  const SHAPE_U = [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 2]], SHAPE_V = [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [1, 2]];
  const cell = (c) => [(c[0] - 1) * CELL, 0, (c[1] - 1) * CELL];
  const outline = (shape) => {                             // the footprint drawn on a layer: one thin bar per open side
    const has = (x, z) => shape.some((c) => c[0] === x && c[1] === z), bars = [];
    shape.forEach(([x, z]) => {
      const p = cell([x, z]);
      if (!has(x + 1, z)) bars.push([p[0] + CELL / 2, p[2], 0]); if (!has(x - 1, z)) bars.push([p[0] - CELL / 2, p[2], 0]);
      if (!has(x, z + 1)) bars.push([p[0], p[2] + CELL / 2, 1]); if (!has(x, z - 1)) bars.push([p[0], p[2] - CELL / 2, 1]);
    });
    return bars;
  };
  const OUT_U = outline(SHAPE_U), OUT_V = outline(SHAPE_V);
  const DUST = Array.from({ length: 150 }, () => [-13 + rnd() * 26, -1 + rnd() * 30, -12 + rnd() * 17, 0.02 + rnd() * 0.05, rnd()]);
  const RV = Array.from({ length: 128 }, () => { const d = norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]); return [d[0], d[1], d[2], rnd()]; });   // directions for sparks
  /* where the fix is at any point of the scroll: lifted off upstream, dropped on the vendor layer, thrown back, through the gate, seated */
  const uTop = add(UPST, [0, uy(UT) + 0.035 + CELL / 2 - 0.02, 0]), vTop = add(VEND, [0, vy(VT) + 0.035 + CELL / 2 - 0.02, 0]);
  const hover = add(vTop, [0, 0.5, 0]), touch = add(vTop, [0, 0.13, 0]), wait = add(vTop, [-1.0, 0.95, 0.5]);
  const fixAt = (S) => {
    const fly1 = ss(seg(S, 3.34, 3.74)), drop1 = seg(S, 3.74, 3.86), kick = seg(S, 3.86, 4.12), toGate = ss(seg(S, 4.16, 4.42)), fly2 = ss(seg(S, 4.82, 5.0)), seat = seg(S, 5.0, 5.12);
    let p = uTop;
    if (fly1 > 0) p = add(mix3(uTop, hover, fly1), [0, sin(fly1 * PI) * 1.5, sin(fly1 * PI) * 0.6]);
    if (drop1 > 0) p = mix3(hover, touch, ss(drop1));
    if (kick > 0) { p = mix3(touch, wait, out3(seg(kick, 0.12, 1))); p[0] += sin(kick * 60) * 0.07 * (1 - kick) * (kick < 0.5 ? 1 : 0.4); }
    if (toGate > 0) p = mix3(wait, GATE, toGate);
    if (fly2 > 0) p = add(mix3(GATE, hover, fly2), [0, sin(fly2 * PI) * 0.5, 0]);
    if (seat > 0) p = mix3(hover, vTop, out3(seat));
    return p;
  };

  /* ---------- Camera: keys on the scroll axis (target, distance, yaw, pitch, where the target sits on screen) ---------- */
  const KEYS = [
    [0.00, 0, 12.0, 0, 10.4, 0.16, 0.03, 0.56, -0.06], [0.85, 0, 11.6, 0, 9.6, -0.22, 0.1, 0.42, -0.04],
    [1.70, 0, 0.9, 0, 12.6, 0.62, 0.44, 0.16, 0.34], [2.45, -0.3, 1.0, 0, 13.0, 0.36, 0.38, 0.16, 0.34],
    [3.05, -2.3, 2.0, -0.2, 13.6, 0.14, 0.25, 0.44, 0.0], [3.85, -0.1, 1.95, 0, 8.2, 0.52, 0.25, 0.4, 0.0],
    [4.50, -2.25, 2.3, 0.35, 7.0, 0.12, 0.15, 0.38, 0.0], [5.08, -0.2, 1.95, 0, 7.6, 0.42, 0.22, 0.38, 0.0],
    [5.70, 0, 1.75, 0, 9.2, 0.72, 0.09, 0.36, 0.0], [6.45, -0.6, 1.3, 0, 16.5, 0.24, 0.52, 0.34, 0.0],
  ];
  const rig = (s) => {
    let i = 0;
    while (i < KEYS.length - 2 && s > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = ss(seg(s, a[0], b[0]));
    return a.map((v, k) => mix(v, b[k], t));
  };

  /* ---------- Labels pinned to things in the scene, captions, chapter rail ---------- */
  const tagBox = $('.hm-film__tags'), caps = $$('.hm-cap').map((el) => ({ el, a: +el.dataset.a, b: +el.dataset.b }));
  const fix = { p: [0, 0, 0] };
  const TAGS = [
    ['upstream Linux', () => add(UPST, [0, uy(7) + 0.75, 0]), 2.75, 3.8], ['upstream Linux', () => add(UPST, [0, uy(7) + 0.75, 0]), 5.45, 6.3], [['vendor kernel · NXP lf-5.15.y', '벤더 커널 · NXP lf-5.15.y'], () => add(VEND, [0, vy(4) + 0.6, 0]), 2.6, 6.3],
    ['CVE-2026-68467', () => add(fix.p, [0, 0.12, 0]), 3.15, 5.05, 1], ['Portwright', () => add(GATE, [0, 1.15, 0]), 4.2, 5.05], ['QEMU', () => add(VEND, [1.5, vy(0) - 0.2, 1.0]), 5.72, 6.3],
  ].map(([text, at, a, b, side]) => { const el = document.createElement('span'); el.className = `hm-film__tag${side ? ' hm-film__tag--side' : ''}`; if (Array.isArray(text)) el.innerHTML = `<span class="en">${text[0]}</span><span class="ko">${text[1]}</span>`; else el.textContent = text; tagBox.append(el); return { el, at, a, b, side }; });
  const rail = $$('.hm-film__rail i'), hint = $('.hm-film__hint'), stamp = $('.hm-cap__stamp'), skip = $('.hm-film__skip');

  /* ---------- State ---------- */
  let W = 1, H = 1, dpr = 1, top0 = 0, tier = 0, s = 0, sd = -1, t0 = 0, running = false, frozen = false, raf = 0, last = 0, frames = 0, probe = 0, slow = 0;
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  /* a slow device steps down: 1 lower resolution, 2 no mirror image and no shadows, 3 no bloom */
  const fit = () => {
    W = view.clientWidth; H = view.clientHeight;
    dpr = min(window.devicePixelRatio || 1, 1.5) * (tier ? 0.7 : 1);
    canvas.width = max(2, round(W * dpr)); canvas.height = max(2, round(H * dpr));
    targets(canvas.width, canvas.height, MODES[mode][0], MODES[mode][1]);
    top0 = root.getBoundingClientRect().top + window.scrollY;
  };
  /* Past the hero the story plays back over less scrolling than its own timeline: RATE screens of scroll for one unit of story.
     The track heights in style.css (.hm-film__track) are sized for these two rates; change them together. */
  const HOLD = 1.3, narrow = window.matchMedia('(max-width: 820px)'), rate = () => (narrow.matches ? 0.72 : 0.8);   /* the same breakpoint as the track heights */
  const warp = (x) => (x <= HOLD ? x : HOLD + (x - HOLD) / rate()), unwarp = (at) => (at <= HOLD ? at : HOLD + (at - HOLD) * rate());
  const goTo = (at, smooth) => window.scrollTo({ top: top0 + unwarp(at) * H, behavior: smooth ? 'smooth' : 'instant' });

  /* ---------- One frame ---------- */
  const frame = (now) => {
    raf = 0;
    if (dead || !running || frozen) return;
    if (!frames) t0 = now;                    // the mark assembles when the page is first actually shown
    try { draw(now); } catch (e) { console.warn('[film]', e); stop(); return; }
    raf = requestAnimationFrame(frame);
  };
  const draw = (now) => {
    const dt = min(0.05, (now - last) / 1000 || 0.016), t = (now - t0) / 1000;
    last = now;
    s = warp((window.scrollY - top0) / H);
    sd = sd < 0 ? s : sd + (s - sd) * (1 - exp(-dt * 9));
    ptr.sx += (ptr.x - ptr.sx) * (1 - exp(-dt * 5)); ptr.sy += (ptr.y - ptr.sy) * (1 - exp(-dt * 5));
    const S = sd, asp = W / H, tall = W < 821, dk = ss(seg(S, 0.82, 1.14));
    const shown = mix(1, 10 / 255, dk), bgv = toLinear(shown), bg = [bgv, bgv, bgv];
    view.style.setProperty('--film-bg', `rgb(${round(shown * 255)},${round(shown * 255)},${round(shown * 255)})`);
    view.classList.toggle('is-dark', dk > 0.5);
    const shadows = tier < 2, mirror = tier < 2, bloom = tier < 3 && dk > 0.01;

    /* camera */
    const k = rig(S), story = seg(S, 0.9, 1.7);
    const far = tall ? mix(1, min(2.0, 1.02 / asp), 0.82) : mix(max(1, 1.6 / asp), max(1, min(2.2, 1.4 / asp)), story);
    const tg = [k[1], k[2], k[3]], d = k[4] * far, yaw = k[5] + (ptr.sx * 0.05 + sin(t * 0.23) * 0.022) * dk, pit = k[6] - (ptr.sy * 0.03 - sin(t * 0.31 + 1) * 0.01) * dk;
    const eye = add(tg, [d * sin(yaw) * cos(pit), d * sin(pit), d * cos(yaw) * cos(pit)]);
    const P = perspective((tall ? 40 : 32) * PI / 180, asp, 0.5, 120);
    P[8] = -(tall ? 0 : k[7]); P[9] = -(tall ? mix(-0.42, 0.34, story) : k[8]);
    const Vw = lookAt(eye, tg, [0, 1, 0]), VP = mul4(P, Vw);
    const camR = [Vw[0], Vw[4], Vw[8]], camU = [Vw[1], Vw[5], Vw[9]];
    const Ld = norm([-0.5, 0.78, 0.42]), LVP = mul4(ortho(11.5, 1, 90), lookAt(add(tg, mulS(Ld, 42)), tg, [0, 1, 0]));

    solid.n = glass.n = letP.n = letJ.n = sprN = 0;

    /* ----- the mark: assembles on load, leans toward the pointer, then comes apart from the top as the page is scrolled ----- */
    if (S < 1.75) {
      const inP = out3(seg(t, 0.15, 1.35)), inJ = back(seg(t, 0.4, 1.5));
      const gq = qMul(qAxis(0, 1, 0, sin(t * 0.5) * 0.16 + ptr.sx * 0.42 + S * 0.5), qAxis(1, 0, 0, -ptr.sy * 0.22 + sin(t * 0.37) * 0.04));
      const front = S < 0.12 ? 9 : mix(0.68, -0.72, seg(S, 0.12, 0.66)), bob = sin(t * 0.9) * 0.05;
      const pose = [
        { p: add(LOGO, qRot(gq, [mix(-2.4, 0, inP), bob, -0.12])), q: qMul(gq, qAxis(0, 1, 0, mix(-1.5, 0, inP))), z: MARK_H * inP },
        { p: add(LOGO, qRot(gq, [0, mix(3.4, 0, inJ) + sin(t * 0.9 + 1) * 0.07, 0.12])), q: qMul(gq, qAxis(0, 0, 1, mix(0.7, 0, inJ))), z: MARK_H * min(1, inJ * 1.2) },
      ];
      if (front > -0.7) {
        letP.put(pose[0].p, pose[0].q, [pose[0].z, pose[0].z, pose[0].z], INK, { r: 0.24, k: 1, x: front });
        letJ.put(pose[1].p, pose[1].q, [pose[1].z, pose[1].z, pose[1].z], ORANGE, { r: 0.32, k: 1, e: mulS(ORANGE, 0.06), x: front });
      }
      /* bits above the cut: they drift off the letter, then fall with the camera toward the board */
      if (front < 1) {
        const g = MARK_H / GRID;
        for (let i = 0; i < BITS.length; i++) {
          const b = BITS[i], key = b.y + 0.22 * b.x;
          if (key <= front) continue;
          const rel = S - (0.12 + (0.68 - key) / 1.4 * 0.54), ps = pose[b.li];
          const drift = out3(sat(rel / 0.5)), fall = ss(seg(S, 0.74 + b.a * 0.3, 1.5 + b.a * 0.26)), gone = seg(S, 1.42 + b.c * 0.26, 1.6 + b.c * 0.26);
          const home = add(ps.p, qRot(ps.q, [b.x * MARK_H, b.y * MARK_H, 0]));
          const p = [home[0] + (b.x * 1.6 + (b.a - 0.5) * 2.2) * drift + sin(t * 0.7 + b.b * 9) * 0.06 * drift + (b.b - 0.5) * 2.6 * fall,
            home[1] + (0.25 + b.b * 0.9) * drift - rel * 0.5 - fall * (11.4 + b.c * 1.2), home[2] + (b.c - 0.5) * 2.4 * drift + (b.a - 0.5) * 2.2 * fall];
          const size = g * (1 - gone) * mix(1, 0.72, drift), deep = mix(DEPTH * MARK_H, g, sat(rel / 0.3)) * (1 - gone);
          const q = qMul(ps.q, qAxis(b.a - 0.5, b.b - 0.5, b.c - 0.5, (drift * 2.2 + fall * 7) * (b.a > 0.5 ? 1 : -1)));
          solid.put(p, q, [size, size, deep], b.li ? ORANGE : INK, { r: 0.3, e: b.li ? mulS(ORANGE, 0.1 + dk * 1.9) : [0, 0, 0], ed: b.li ? 0 : 0.25 * dk });
        }
      }
    }

    /* ----- the board: parts drop into place as it comes into view ----- */
    const done = ss(seg(S, 5.76, 5.98));
    if (S > 0.9) {
      const rise = out3(seg(S, 1.0, 1.5));
      solid.put([0, 0.08 - (1 - rise) * 1.4, 0], Q0, [7.2, 0.16, 4.6], PCB, { r: 0.5, m: 0.1, ed: 0.1 * dk });
      PARTS.forEach((p) => {
        const on = back(seg(S, 1.3 + p[9] * 0.02, 1.64 + p[9] * 0.02));
        if (on <= 0) return;
        solid.put([p[0], p[1] + (1 - on) * 1.1 - (1 - rise) * 1.4, p[2]], Q0, [p[3] * min(1, on), p[4] * min(1, on), p[5] * min(1, on)], p[6], { r: p[7], m: p[8] });
      });
      const cu = seg(S, 1.55, 1.95), brand = back(seg(S, 1.66, 1.96));
      if (cu > 0) {
        TRACES.forEach((tr) => solid.put(tr.p, tr.q, [tr.l, 0.008, 0.026], COPPER, { r: 0.4, m: 0.8, k: 2, x: tr.u0, y: tr.u1 }));
        VIAS.forEach((v) => solid.put(v, Q0, [0.07, 0.012, 0.07], GOLD, { r: 0.3, m: 1 }));
      }
      if (brand > 0) {                        // the mark again, small, engraved on the SoC
        const z = 0.66 * min(1, brand), at = [0, TOP + 0.232 + (1 - min(1, brand)) * 0.5, 0];
        letP.put(at, QFLAT, [z, z, z * 0.12], TIN, { r: 0.35, m: 0.9, k: 1, x: 9 });
        letJ.put(at, QFLAT, [z, z, z * 0.12], ORANGE, { r: 0.35, k: 1, x: 9, e: mulS(ORANGE, 0.5 + done * 2 + 0.25 * sin(t * 1.6)) });
      }
      for (let i = 0; i < 3; i++) { const on = (sin(t * 2.2 + i * 2.1) > 0.2 ? 1 : 0.1) * cu; solid.put([2.95, TOP + 0.03, 0.9 + i * 0.24], Q0, [0.09, 0.05, 0.13], LED, { e: mulS(ORANGE, on * 3) }); }
    }

    /* ----- kernel layers: the vendor stack over the SoC, upstream beside it and still growing ----- */
    const build = seg(S, 5.22, 5.52), same = seg(S, 5.5, 5.78);
    const vIn = seg(S, 2.42, 2.9), uIn = seg(S, 2.55, 3.0), seat = seg(S, 5.0, 5.12);
    const scanY = mix(vy(0) - 0.4, vy(4) + 0.4, build);
    if (vIn > 0) for (let i = 0; i < 5; i++) {
      const on = out3(seg(vIn, i * 0.13, i * 0.13 + 0.45)), lit = seg(build, i / 5, i / 5 + 0.25) * 0.9 + (i === VT ? out3(seat) * 0.5 : 0);
      glass.put(add(VEND, [0, vy(i) - (1 - on) * 0.5 - done * (i - 2) * 0.1 + sin(t * 0.8 + i) * 0.012, 0]), Q0, [2.1, 0.07, 2.1], WHITE,
        { a: 0.028 * on, ed: on * (0.55 + lit * 0.6), eh: sat(lit + done), r: 0.2, k: 3, x: on * (0.7 + lit), y: i + 3 });
    }
    const uVis = 1 - 0.85 * seg(S, 3.76, 3.96) * (1 - seg(S, 5.34, 5.5));
    if (uIn > 0) for (let i = 0; i < 8; i++) {
      const fresh = i > 4, on = fresh ? back(seg(S, 2.88 + (i - 5) * 0.1, 3.08 + (i - 5) * 0.1)) : out3(seg(uIn, i * 0.1, i * 0.1 + 0.45));
      if (on <= 0) continue;
      glass.put(add(UPST, [0, uy(i) + (fresh ? (1 - on) * 1.5 : -(1 - on) * 0.5) + sin(t * 0.7 + i * 1.7) * 0.012, 0]), Q0, [2.1, 0.07, 2.1], WHITE,
        { a: 0.028 * min(1, on) * uVis, ed: min(1, on) * (fresh ? 0.95 : 0.5) * uVis, eh: i === UT ? 0.25 + same * 0.75 : 0, r: 0.2, k: 3, x: min(1, on) * (fresh ? 1.1 : 0.6) * uVis, y: i + 11 });
    }
    if (vIn > 0.2) {                          // the stack is thrown up from the SoC: a beam and two rings on the lid
      spr([0, 0.78, 0], 0.62, HOT, 0.1 * vIn * dk, 2, 2, 1.1);
      spr([0, TOP + 0.26, 0], 0.95, HOT, 0.5 * vIn, 1, 1);
      const ph = (t * 0.45) % 1;
      spr([0, TOP + 0.26, 0], 0.3 + ph * 1.3, HOT, 0.45 * vIn * (1 - ph), 1, 1);
    }

    /* ----- the fix: six cells that fit upstream, bounce off the vendor layer, are re-cut, then seat ----- */
    const born = back(seg(S, 3.06, 3.24)), fly1 = seg(S, 3.34, 3.74), drop1 = seg(S, 3.74, 3.86), kick = seg(S, 3.86, 4.12), toGate = seg(S, 4.16, 4.42),
      morph = seg(S, 4.42, 4.82), fly2 = seg(S, 4.82, 5.0), gateOn = out3(seg(S, 4.06, 4.3)) * (1 - seg(S, 4.98, 5.16)), hot = sin(morph * PI);
    const fp = fixAt(S), cold = (kick > 0 ? 1 : 0) * (1 - seg(S, 4.3, 4.5));
    fix.p = fp;
    if (born > 0 && uIn > 0) {
      const tumble = kick > 0 && toGate < 1 ? (1 - ss(toGate)) * out3(kick) : 0;
      const cq = qMul(qAxis(0, 1, 0, tumble * 0.7), qAxis(1, 0, 0.3, tumble * 0.5));
      const col = mix3(ORANGE, ASH, cold * 0.85), em = mix3(mulS(ORANGE, 2.0 + done * 1.5), [0.02, 0.02, 0.02], cold);
      for (let i = 0; i < 6; i++) {
        const a = cell(SHAPE_U[i]), b = cell(SHAPE_V[i]), m = ss(seg(morph, 0.25 + i * 0.03, 0.8 + i * 0.03));
        let lp = mix3(a, b, m);
        const dir = norm([lp[0] + 0.01 * (i - 2.5), 0.4 * ((i % 3) - 1), lp[2] + 0.02]);
        lp = add(lp, mulS(dir, hot * 0.52));
        const q = qMul(cq, qMul(qAxis(0.3, 1, 0.2, m * PI * 2 * (i % 2 ? 1 : -1)), qAxis(1, 0, 0, hot * (i - 2.5) * 0.5)));
        solid.put(add(fp, qRot(cq, lp)), q, mulS([1, 1, 1], (CELL - 0.035) * min(1, born)), mix3(col, WHITE, hot * 0.4), { r: 0.3, e: add(em, mulS([1, 0.6, 0.32], hot * 3)), ed: 0.35 });
      }
      /* a tail of light while it flies */
      const moving = max(sin(fly1 * PI), sin(toGate * PI), sin(fly2 * PI));
      if (moving > 0.02) for (let j = 1; j <= 16; j++) spr(fixAt(S - j * 0.007), 0.3 * (1 - j / 20), HOT, moving * (1 - j / 17) * 0.55);
      spr(fp, 0.9, HOT, 0.16 * (1 - cold) * min(1, born));
      /* sparks: where it is thrown back, where it is re-cut, where it seats */
      const sparks = (o, n, u, speed, grav, flat, c, a) => { if (u > 0 && u < 1) for (let j = 0; j < n; j++) { const v = RV[(j * 7 + n) % 128], e = u ** 0.6 * speed * (0.4 + v[3]); spr([o[0] + v[0] * e, o[1] + v[1] * e * flat + abs(v[1]) * e * (1 - flat) * 0.4 - grav * u * u, o[2] + v[2] * e], 0.09 * (1 - u * 0.6), c, a * (1 - u) ** 1.5); } };
      sparks(touch, 30, seg(S, 3.855, 4.08), 1.5, 0.9, 1, [1, 0.8, 0.6], 1.6);
      sparks(GATE, 34, seg(S, 4.74, 4.98), 1.9, 0.3, 1, HOT, 1.8);
      sparks(vTop, 34, seg(S, 5.09, 5.32), 1.7, 0.2, 0.15, HOT, 1.8);
    }
    /* footprints on the two layers */
    const foot = (base, bars, glowing, hue) => bars.forEach((b) => solid.put(add(base, [b[0], 0.04, b[1]]), Q0, b[2] ? [CELL + 0.02, 0.012, 0.02] : [0.02, 0.012, CELL + 0.02], WHITE,
      { e: mix3(mulS(WHITE, 0.3 + glowing), mulS(ORANGE, 2.4 + glowing), hue), r: 0.4 }));
    if (S > 3.0 && uIn > 0 && uVis > 0.5) foot(add(UPST, [0, uy(UT), 0]), OUT_U, fly1 > 0 ? 0 : 0.2, same);
    if (vIn > 0.6) foot(add(VEND, [0, vy(VT), 0]), OUT_V, kick > 0 && kick < 0.4 ? 3 * (1 - kick / 0.4) : 0, out3(seat));

    /* ----- Portwright: three frames turning inside each other, spinning up while the fix is re-cut ----- */
    if (gateOn > 0.01) {
      const spin = t * 0.5 + ss(seg(S, 4.38, 4.86)) * 9;
      [[1.75, [0, 1, 0], 1], [1.4, [1, 0, 0], -1.3], [1.05, [0, 0, 1], 1.7]].forEach(([size, ax, sp], n) => {
        const q = qMul(qAxis(ax[0], ax[1], ax[2], spin * sp), qAxis(0.2, 0.1, 1, n * 0.5)), z = size * gateOn, th = 0.04;
        [[0, z / 2, z, th], [0, -z / 2, z, th], [z / 2, 0, th, z], [-z / 2, 0, th, z]].forEach(([x, y, w, h]) =>
          solid.put(add(GATE, qRot(q, [x, y, 0])), q, [w + th, h + (h === th ? 0 : th), th], ORANGE, { e: mulS(ORANGE, 1.0 + hot * 1.6), r: 0.3 }));
      });
      /* motes drawn in to the centre while it works */
      if (hot > 0.01) for (let j = 0; j < 30; j++) { const v = RV[j + 40], a = j * 2.4 + t * 2.5 + morph * 9, r = (1.5 - morph * 1.15) * (0.5 + v[3]); spr(add(GATE, [cos(a) * r, v[1] * 0.9 * (1 - morph * 0.6), sin(a) * r * 0.7]), 0.07, HOT, hot * 1.3); }
      spr(GATE, 1.9, HOT, 0.05 * gateOn + hot * 0.12);
    }

    /* ----- checks: the build sweeps up the stack, the two fixes are compared, the kernel boots ----- */
    if (same > 0 && S < 5.98) {
      const A = add(UPST, [0, uy(UT) + 0.2, 0]), B = add(VEND, [0, vy(VT) + 0.2, 0]), vis = sin(seg(S, 5.5, 5.86) * PI);
      for (let i = 0; i <= 26; i++) { const u = i / 26, p = add(mix3(A, B, u), [0, sin(u * PI) * 1.5, 0]), near = exp(-((u - same) ** 2) * 60); spr(p, 0.07 + 0.14 * near, HOT, vis * (0.5 + near * 1.6)); }
    }
    if (done > 0) for (let j = 0; j < 36; j++) { const v = RV[j + 80], h = ((t * 0.35 + v[3] * 3) % 1); spr(add(VEND, [v[0] * 1.3, vy(0) - 0.2 + h * 2.6, v[2] * 1.3]), 0.06, HOT, done * (1 - h) * 0.9); }
    if (uIn > 0) spr(add(UPST, [0, 0.03, 0]), 2.3, WHITE, 0.03 * uIn * uVis, 0, 1);

    /* ----- dust, and streaks while the camera falls ----- */
    const fall = sin(seg(S, 0.86, 1.6) * PI) * 0.5 + min(0.5, abs(s - sd)) * (S > 0.7 && S < 2 ? 1 : 0);
    if (dk > 0.02) DUST.forEach((p) => {
      const y = ((p[1] + t * 0.12 * (0.4 + p[4])) % 30) - 1;
      spr([p[0] + sin(t * 0.3 + p[4] * 9) * 0.3, y, p[2]], p[3] * (1 + fall * 2), WHITE, (0.1 + p[4] * 0.22) * dk, fall > 0.02 ? 2 : 0, fall > 0.02 ? 2 : 0, 1 + fall * 60);
    });

    /* ----- draw: shadow map; then, off screen, the mirror image, the floor over it, and the scene itself ----- */
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND); gl.depthMask(true);
    solid.flush(); glass.flush(); letP.flush(); letJ.flush();
    gl.bindBuffer(gl.ARRAY_BUFFER, sprBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sprData, 0, sprN * 12);
    if (shadows) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u('uLVP'), false, LVP);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
      solid.draw(); letP.draw(); letJ.draw();
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.ms); gl.viewport(0, 0, rt.w, rt.h);
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex);
    const hero = S < 0.98, mirY = hero ? LOGO_FLOOR : 0, mirK = hero ? 0.6 * (1 - seg(S, 0.5, 0.95)) : (tall ? 0.4 : 0.75) * dk * (1 - 0.45 * seg(S, 5.9, 6.4));
    const shared = (pr, mir) => {
      gl.useProgram(pr.p); gl.uniformMatrix4fv(pr.u('uVP'), false, VP); gl.uniformMatrix4fv(pr.u('uLVP'), false, LVP);
      gl.uniform3fv(pr.u('uBg'), bg); gl.uniform3fv(pr.u('uEye'), mir ? [eye[0], 2 * mirY - eye[1], eye[2]] : eye); gl.uniform3f(pr.u('uMir'), mir ? 1 : 0, mirY, mirK);
      gl.uniform1f(pr.u('uFog'), mix(0, 0.021, dk)); gl.uniform1i(pr.u('uSh'), 0); gl.uniform1f(pr.u('uShOn'), shadows ? 1 : 0);
    };
    shared(main, false);
    gl.uniform3fv(main.u('uL'), Ld); gl.uniform1f(main.u('uKey'), mix(1.3, 2.0, dk)); gl.uniform1f(main.u('uTime'), t);
    gl.uniform3fv(main.u('uSky'), mix3([0.26, 0.26, 0.27], [0.026, 0.03, 0.038], dk)); gl.uniform3fv(main.u('uGnd'), mix3([0.17, 0.17, 0.17], [0.008, 0.008, 0.01], dk));
    gl.uniform3fv(main.u('uEnvHi'), mix3([0.6, 0.6, 0.6], [0.09, 0.1, 0.12], dk)); gl.uniform3fv(main.u('uEnvLo'), mix3([0.13, 0.13, 0.13], [0, 0, 0], dk));
    gl.uniform3fv(main.u('uBoxA'), mix3([2.4, 2.4, 2.4], [1.5, 1.5, 1.6], dk)); gl.uniform3fv(main.u('uBoxB'), mix3([1.1, 1.1, 1.1], [1.5, 0.5, 0.16], dk));
    gl.uniform3fv(main.u('uRim'), mix3([0, 0, 0], [0.38, 0.13, 0.045], dk)); gl.uniform2f(main.u('uSw'), cos(sin(t * 0.55) * 0.6), sin(sin(t * 0.55) * 0.6));
    gl.uniform1f(main.u('uScanY'), scanY); gl.uniform1f(main.u('uScanOn'), build > 0 && build < 1 ? 1 : 0); gl.uniform1f(main.u('uTrace'), seg(S, 1.6, 2.05) * (0.55 + done * 1.4));
    gl.useProgram(glow.p); gl.uniformMatrix4fv(glow.u('uVP'), false, VP); gl.uniform3fv(glow.u('uR'), camR); gl.uniform3fv(glow.u('uU'), camU);
    const scene = (mir) => {
      shared(main, mir);
      gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(mir ? gl.FRONT : gl.BACK);
      solid.draw(); letP.draw(); letJ.draw();
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      glass.draw();
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(glow.p); gl.uniform3f(glow.u('uMir'), mir ? 1 : 0, mirY, mirK);
      gl.bindVertexArray(sprVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, sprN);
      gl.disable(gl.BLEND); gl.depthMask(true);
    };
    if (mirror && mirK > 0.01) scene(true);
    shared(floor, false); gl.bindVertexArray(quadVao);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    const ring = seg(S, 5.84, 6.3);
    {
      const f = hero ? [LOGO[0], LOGO_FLOOR, LOGO[2], 0, 0.22 * (1 - dk), 6, [0, 0, 0], 0, 0.22 * (1 - seg(S, 0.1, 0.6))]
        : [0, 0, 0, dk, 0.8, 2.5, mulS(ORANGE, 0.0035 * dk * (1 + done * 3)), (1 - ring) * (ring > 0 ? 1 : 0), 0];
      gl.uniform3f(floor.u('uC'), f[0], f[1], f[2]); gl.uniform1f(floor.u('uGrid'), f[3]); gl.uniform1f(floor.u('uShK'), f[4]); gl.uniform1f(floor.u('uSoft'), f[5]);
      gl.uniform3fv(floor.u('uPool'), f[6]); gl.uniform1f(floor.u('uRing'), ring * 9); gl.uniform1f(floor.u('uRingA'), f[7]); gl.uniform1f(floor.u('uBlob'), f[8]);
      gl.uniform1f(floor.u('uRefl'), mirror && mirK > 0.01 ? (hero ? 0.5 : 0.85) : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    scene(false);

    /* ----- to the screen: resolve, bloom, tone curve, vignette, grain ----- */
    if (rt.samples > 1) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rt.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.scene.f);
      gl.blitFramebuffer(0, 0, rt.w, rt.h, 0, 0, rt.w, rt.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(quadVao);
    if (bloom) {
      gl.useProgram(down.p); gl.uniform1i(down.u('uT'), 0);
      let src = rt.scene;
      rt.mips.forEach((m, i) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, m.w, m.h); gl.bindTexture(gl.TEXTURE_2D, src.t);
        gl.uniform2f(down.u('uPx'), 1 / src.w, 1 / src.h); gl.uniform1f(down.u('uTh'), i ? 0 : (FLOAT ? 1.0 : 0.82));
        gl.drawArrays(gl.TRIANGLES, 0, 6); src = m;
      });
      gl.useProgram(up.p); gl.uniform1i(up.u('uT'), 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = rt.mips.length - 1; i > 0; i--) {
        const from = rt.mips[i], to = rt.mips[i - 1];
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.bindTexture(gl.TEXTURE_2D, from.t);
        gl.uniform2f(up.u('uPx'), 0.5 / from.w, 0.5 / from.h); gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(comp.p); gl.uniform1i(comp.u('uT'), 0); gl.uniform1i(comp.u('uB'), 1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rt.mips[0].t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rt.scene.t);
    gl.uniform1f(comp.u('uBloom'), bloom ? 0.17 * dk : 0); gl.uniform1f(comp.u('uVig'), 0.55 * dk * (1 - seg(S, 6.0, 6.42))); gl.uniform1f(comp.u('uGrain'), mix(0.004, 0.022, dk) * (1 - seg(S, 6.1, 6.42) * 0.8)); gl.uniform1f(comp.u('uTime'), t);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);

    /* ----- HTML on top: pinned labels, captions, rail ----- */
    TAGS.forEach((g) => {
      const o = sat((S - g.a) / 0.1) * sat((g.b - S) / 0.1);
      if (o <= 0) { if (g.on) { g.el.style.opacity = 0; g.on = false; } return; }
      const p = g.at(), cw = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
      const x = (VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / cw, y = (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / cw;
      const px = (x * 0.5 + 0.5) * W, py = (0.5 - y * 0.5) * H;
      g.on = true; g.el.style.opacity = cw > 0 ? (o * sat((W - px - 70) / 50) * sat((px - 50) / 50) * sat((py - 96) / 30)).toFixed(3) : 0;
      g.el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(${g.side ? '26px,-50%' : '-50%,-100%'})`;
    });
    let chapter = -1;
    caps.forEach((c, i) => {
      const o = sat((S - c.a) / 0.14) * sat((c.b - S) / 0.14), on = o > 0.5;
      c.el.style.opacity = o.toFixed(3); c.el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      c.el.style.setProperty('--y', `${((S < (c.a + c.b) / 2 ? 1 - o : o - 1) * 28).toFixed(1)}px`);
      if (on !== c.on) { c.on = on; c.el.classList.toggle('is-on', on); }
      if (S >= c.a - 0.1) chapter = i;
    });
    rail.forEach((el, i) => el.classList.toggle('is-on', i === chapter - 1));
    view.classList.toggle('is-story', S > 2.5);
    if (hint) hint.style.opacity = sat(1 - S * 6).toFixed(2);
    if (stamp) stamp.classList.toggle('is-on', S > 5.9);
    if (skip) skip.classList.toggle('is-on', S > 2.56 && S < 5.9);

    frames++;
    if (++probe > 20 && probe < 200) { if (dt > 0.03) slow++; if (probe === 199 && slow > 80 && tier < 3) { tier++; probe = 20; slow = 0; if (tier === 1) fit(); } }
  };

  /* ---------- Wiring ---------- */
  const wake = () => { if (!raf && running && !document.hidden && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  if (titleCap) moved.forEach((el) => { el.classList.remove('reveal'); titleCap.append(el); });
  fit();
  t0 = performance.now();
  new IntersectionObserver((es) => { running = es[es.length - 1].isIntersecting; wake(); }).observe(root);
  document.addEventListener('visibilitychange', wake);
  let rz = 0, lastW = W;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (view.clientWidth !== lastW || !('ontouchstart' in window)) { lastW = view.clientWidth; fit(); } }, 120); });
  addEventListener('pointermove', (e) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); });
  /* #products means the title shot; the skip link and focus inside a caption move the scroll with them */
  const toTitle = (smooth) => goTo(2.08, smooth);
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href$="#products"]');
    if (a && !dead && (a.pathname === location.pathname)) { e.preventDefault(); history.replaceState(null, '', '#products'); toTitle(true); }
  });
  if (location.hash === '#products') {
    /* The browser's own smooth scroll to #products can start late and win; hold the title shot until the visitor acts (8 s at most). */
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    let lastY = -1;
    const settle = () => { if (!dead && scrollY === lastY) toTitle(false); lastY = scrollY; };
    const timer = setInterval(settle, 200);
    const release = () => { clearInterval(timer); inputs.forEach((n) => removeEventListener(n, release)); };
    inputs.forEach((n) => addEventListener(n, release, { passive: true }));
    setTimeout(release, 8000);
    requestAnimationFrame(() => toTitle(false));
  }
  caps.forEach((c) => c.el.addEventListener('focusin', () => { if (!c.on) goTo((c.a + c.b) / 2, false); }));
  if (skip) skip.addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: root.getBoundingClientRect().bottom + window.scrollY - (parseFloat(getComputedStyle(html).getPropertyValue('--nav-h')) || 68), behavior: 'smooth' }); });
  /* the page checks this object to know the film started; the rest is for measuring it */
  window.__pjFilm = {
    goTo, jump: (at) => { goTo(at); sd = -1; }, hold: () => { probe = 1e9; }, state: () => ({ s, sd, frames, tier, dpr, float: FLOAT && MODES[mode][0] !== gl.RGBA8, samples: rt.samples }),
    still: (at, ms) => { frozen = true; goTo(at); sd = -1; draw(t0 + ms); },
    bench: (n = 30) => { const a = performance.now(); for (let i = 0; i < n; i++) { draw(performance.now()); gl.finish(); } return (performance.now() - a) / n; },
  };
})();
