// The number as a meadow: one blade of grass for every digit, taller for a bigger digit, in the order they are written,
// from the horizon to your feet. It can fold itself flat into the wall of digits, blade by blade. Needs WebGL 2.
//
// Nothing in it moves by itself: thousands of thin blades that move are a flicker. It is drawn once, and again only when
// its size, its horizon or its fold changes.
//
//   const field = meadow({ canvas, digits, split, colors, horizon, flowers, still })   null when the browser cannot draw it
//   flowers: true opens a blossom wherever two nines meet
//   still: true makes the canvas a plain picture, finely drawn, with no live 3D surface on the page; for a meadow that never folds
//   field.fold(m, view)   0 is the meadow, 1 is the flat wall, exactly as wall.js draws it through that view
//   field.rise(h)      move the horizon to h, part of the way down
//   field.picture(W, H, horizon)   a picture of the meadow, as a canvas
function meadow({ canvas, digits, split, colors, horizon = .63, flowers = false, still = false }) {
  const sheet = still ? document.createElement('canvas') : canvas;
  const gl = sheet.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const VERTEX = `#version 300 es
  precision highp float;
  in vec2 a; in float coded, flower;
  uniform vec2 size; uniform vec3 view; uniform float cols, rows, split, fold, horizon, px, first; uniform bool bloom;
  uniform vec3 near0, near1, far0, far1, mist, root, wall0, wall1, rest0, rest1, petal;
  out vec3 tint; out float turn, wide_;
  float rand(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    float digit = mod(coded, 16.);   // 16 more marks the second of two nines
    float i = bloom ? flower : float(gl_InstanceID) + first, row = floor(i / cols), col = i - row * cols, side = bloom ? 0. : a.x, t = bloom ? 1. : a.y;
    float r1 = rand(vec2(col, row)), r2 = rand(vec2(row + 71., col + 13.));
    float v = (row + r1) / rows, close = pow(v, 1.7), unit = size.y * .3 * min(1., (1.16 - horizon) / .48);   // a low strip of land has shorter grass
    float ground = mix(size.y * horizon, size.y * 1.16, v * v);
    // The land rolls a little, so the horizon is not a ruled line.
    float x = (.5 + ((col + r2) / cols - .5) * (1.06 + .5 * close)) * size.x;
    ground += (sin(x / size.x * 5. + 1.) + .5 * sin(x / size.x * 11. + v * 4.)) * size.y * .016 * (1. - close);
    float tall = unit * (.05 + .95 * close) * (.3 + .7 * (bloom ? 1. : digit / 9.)) * (.75 + .5 * r2);
    // A breath of wind, held: it leans the blades near you, and lies as light and shade on the grass farther off.
    float wind = smoothstep(.4, 1., close), gust = (sin(x / unit * 1.5 + v * 5.) * .65 + sin(x / unit * 3.1 + v * 9. + r1 * 2.) * .2) * wind;
    float light = sin(x / size.x * 7. + v * 4.) * sin(x / size.x * 3. - v * 9.);
    float lean = (r1 - .5) * .8 + gust * .34;
    float wide = unit * mix(.0035, .02, close) * (1. - pow(t, 1.7));
    vec2 grass = vec2(x + lean * tall * t * t + side * max(wide, .55 * px), ground - tall * t * (1. - .14 * lean * lean));
    vec2 cell = (vec2((col + .5 + side * .5) * size.x / cols, (row + 1. - t) * size.y / rows) - view.xy) * view.z;
    float m = smoothstep(0., 1., clamp(fold * 1.7 - .7 * r1, 0., 1.));
    vec2 p = mix(grass, cell, m) / size * 2. - 1.;
    gl_Position = vec4(p.x, -p.y, 0., 1.);
    vec3 grown = i < split ? mix(near0, near1, digit / 9.) : mix(far0, far1, digit / 9.);
    vec3 flat_ = coded > 15. ? petal : i < split ? mix(wall0, wall1, digit / 9.) : mix(rest0, rest1, digit / 9.);
    vec3 lit = mix(root, grown, .2 + .8 * t);
    lit = mix(lit, near1, t * t * t * r2 * r2 * mix(.25, .7, wind));   // tips that catch the light
    lit = mix(lit, mix(root, mix(near0, near1, .5), .2 + .8 * t), .6 * (1. - smoothstep(.4, 1.6, wide / px)));   // thin blades share one colour
    lit = mix(lit, mist, (1. - smoothstep(0., .5, close)) * .62 + .07 * light * (1. - wind));
    tint = mix(lit, flat_, m);
    if (bloom) {
      turn = r2 * 6.28;
      // Smaller on narrow screens, and only buds at your feet, where the words stand.
      gl_PointSize = min(unit, size.x * .34) * (.014 + .15 * close * (.6 + .6 * r1)) * mix(1., .16 * pow(min(1., (1.16 - horizon) / .48), 1.5), smoothstep(.6, .78, v + clamp((horizon - .68) * .7, 0., .09))) * (1. - m) / px;
      wide_ = gl_PointSize;
      tint = mix(mix(vec3(1.), near1, r1 * .45), mist, (1. - smoothstep(0., .4, close)) * .4);
      if (m > .98) gl_Position = vec4(2., 2., 2., 1.);
    }
  }`;
  // A blossom: five petals around a dark eye.
  const FRAGMENT = `#version 300 es
  precision highp float; in vec3 tint; in float turn, wide_; out vec4 color; uniform bool bloom;
  void main() {
    color = vec4(tint, 1.);
    if (!bloom) return;
    vec2 q = gl_PointCoord * 2. - 1.; float d = length(q), a = atan(q.y, q.x) + turn;
    // A small one is a soft dot; the petals and the eye open as it grows.
    float near = smoothstep(4., 11., wide_), edge = mix(.74, .5 + .5 * abs(cos(a * 2.5)), near);
    float cover = clamp((edge - d) * wide_ * .5 + .5, 0., 1.);
    color.rgb = mix(tint, mix(vec3(.72, .1, .08), tint, smoothstep(.1, .34, d)), near);
    color *= cover;
  }`;
  // From the horizon forward, so near grass covers far grass and far blossoms.
  const BANDS = flowers ? 8 : 2, edge = b => Math.floor(digits.length * b / BANDS);
  const blossoms = []; if (flowers) for (let i = digits.indexOf('99'); i >= 0; i = digits.indexOf('99', i + 1)) blossoms.push(i + 1);
  const before = Array.from({ length: BANDS + 1 }, (_, b) => blossoms.filter(i => i < edge(b)).length);
  const numbers = Uint8Array.from(digits, (d, i) => +d + (flowers && d === '9' && digits[i - 1] === '9' ? 16 : 0));
  // One blade: a strip that narrows to a point. A smooth one, a rough one, and one with straight sides.
  const strip = [], SMOOTH = [0, 10], ROUGH = [10, 6], PLAIN = [16, 4]; for (const n of [4, 2, 1]) for (let s = 0; s <= n; s++) strip.push(-1, s / n, 1, s / n);
  let U, DIGIT, FLOWER, grassBuffer, flowerBuffer;
  // Everything the graphics chip holds. Phones can take it away while the page is out of sight, so this may run again.
  function build() {
    const program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { console.error(gl.getShaderInfoLog(s)); return false; }
    }
    gl.linkProgram(program); gl.useProgram(program);
    const at = n => gl.getUniformLocation(program, n), rgb = c => [16, 8, 0].map(s => (parseInt(c.slice(1), 16) >> s & 255) / 255);
    const buffer = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
    const place = gl.getAttribLocation(program, 'a'); DIGIT = gl.getAttribLocation(program, 'coded'); FLOWER = gl.getAttribLocation(program, 'flower');
    buffer(new Float32Array(strip)); gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
    flowerBuffer = buffer(new Float32Array(blossoms)); grassBuffer = buffer(numbers);
    gl.enableVertexAttribArray(DIGIT); gl.vertexAttribDivisor(DIGIT, 1); gl.vertexAttribDivisor(FLOWER, 1);
    for (const [n, c] of [['near0', colors.live[0]], ['near1', colors.live[1]], ['far0', colors.rest[0]], ['far1', colors.rest[1]], ['mist', colors.mist], ['root', colors.root], ['wall0', colors.wall[0]], ['wall1', colors.wall[1]], ['rest0', colors.wallRest[0]], ['rest1', colors.wallRest[1]], ['petal', colors.petal]]) gl.uniform3fv(at(n), rgb(c));
    gl.uniform1f(at('split'), split); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    U = Object.fromEntries(['size', 'view', 'cols', 'rows', 'fold', 'horizon', 'px', 'first', 'bloom'].map(n => [n, at(n)]));
    return true;
  }
  if (!build()) return null;

  const rough = !still && innerWidth < 700;
  let fold = 0, view = { x: 0, y: 0, k: 1 }, waiting = 0;
  function paint(W, H, r, level, folded) {
    const w = Math.round(W * r), h = Math.round(H * r), cols = Math.ceil(Math.sqrt(digits.length * W / H));
    if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.size, W, H); gl.uniform1f(U.cols, cols); gl.uniform1f(U.rows, Math.ceil(digits.length / cols));
    gl.uniform3f(U.view, view.x, view.y, view.k); gl.uniform1f(U.fold, folded); gl.uniform1f(U.horizon, level); gl.uniform1f(U.px, 1 / r);
    for (let b = 0; b < BANDS; b++) {
      const far = b < BANDS / 2, [corner, corners] = rough ? far ? PLAIN : ROUGH : far ? ROUGH : SMOOTH;   // far blades are too small to need a curve
      gl.bindBuffer(gl.ARRAY_BUFFER, grassBuffer); gl.vertexAttribPointer(DIGIT, 1, gl.UNSIGNED_BYTE, false, 0, edge(b));
      gl.uniform1f(U.first, edge(b)); gl.uniform1i(U.bloom, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, corner, corners, edge(b + 1) - edge(b));
      const n = before[b + 1] - before[b];
      if (!n || folded >= 1) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, flowerBuffer); gl.enableVertexAttribArray(FLOWER); gl.vertexAttribPointer(FLOWER, 1, gl.FLOAT, false, 0, before[b] * 4);
      gl.uniform1i(U.bloom, 1); gl.enable(gl.BLEND); gl.drawArraysInstanced(gl.POINTS, 0, 1, n); gl.disable(gl.BLEND); gl.disableVertexAttribArray(FLOWER);
    }
  }
  function draw() {
    const W = canvas.clientWidth, H = canvas.clientHeight, screen = devicePixelRatio || 1;
    if (!W || !H) return;
    if (!still) return paint(W, H, Math.min(2, screen), horizon, fold);
    // Drawn larger than it is shown, then made smaller, so that fine grass is smooth on any screen.
    paint(W, H, Math.min(Math.max(2, screen), Math.sqrt(9e6 / (W * H))), horizon, 0);
    const r = Math.min(3, screen); canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
    const g = canvas.getContext('2d', { willReadFrequently: true });   // kept in ordinary memory, like any picture
    g.imageSmoothingQuality = 'high'; g.drawImage(sheet, 0, 0, canvas.width, canvas.height); sheet.width = sheet.height = 1;
  }
  // While a window is being resized, a still meadow stretches, and is drawn again when the window comes to rest.
  let drawn = '';
  new ResizeObserver(() => {
    const size = canvas.clientWidth + ' ' + canvas.clientHeight; clearTimeout(waiting);
    if (size === drawn) return;
    if (still && drawn) waiting = setTimeout(() => { drawn = size; draw(); }, 150); else { drawn = size; draw(); }
  }).observe(canvas);
  sheet.addEventListener('webglcontextlost', e => e.preventDefault());
  sheet.addEventListener('webglcontextrestored', () => { if (build()) draw(); });
  return {
    fold(m, at = view) { if (m === fold && (!m || at.k === view.k)) return; fold = m; view = at; draw(); },
    run() {}, push() {},   // the grass no longer moves; kept so that a page may still ask
    rise(h) { if (Math.abs(h - horizon) < .002) return; horizon = h; draw(); },
    picture(W, H, level) {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      paint(W, H, 1, level, 0); c.getContext('2d').drawImage(sheet, 0, 0); if (!still) draw();
      return c;
    },
  };
}
