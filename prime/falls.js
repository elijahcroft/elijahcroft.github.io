// The number as a ribbon that never stops falling: every digit in order, at one steady pace.
// It knows nothing about the rest of the page.
//
//   const falls = await digitFalls(canvas, digits, { ends, place });
//   ends: where the padding starts
//   grab: whether a finger or the mouse can pull it along; leave it off where the page itself scrolls
//   place(W, H)       says where the ribbon hangs: { left, width, cell, crest, mist }, all in pixels;
//                     crest is where it comes over the edge (none: it hangs from above), mist where it has faded into the page,
//                     melt how much of the height the fading takes
//   falls.hold(on)    stops it, or lets it fall again
//   falls.seconds()   how long the whole number takes to fall past
//   falls.stop()      ends it for good
//
// Nothing here blinks: the digits only ever slide, and small ones melt into the cloth instead of shimmering.

const FALL_SPEED = 62;   // pixels a second
const FALL_SHADER = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D; precision mediump sampler2DArray;
uniform vec2 size; uniform float dpr, left, cell, tall, cols, crest, mist, melt, part; uniform vec4 phase;
uniform int base, rows, count, ends; uniform usampler2D digits; uniform sampler2DArray glyphs;
out vec4 color;
vec3 hex(int c) { return vec3(c >> 16 & 255, c >> 8 & 255, c & 255) / 255.; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr;
  // The edge it comes over is a quarter of a circle, seen from the front.
  float round = tall * 6., foot = crest + round, h = clamp((foot - p.y) / round, 0., 1.);
  float down = p.y > foot ? p.y - foot : -round * asin(h);
  float x = (p.x - left) / cell - cols * .5, y = down / tall;
  // Three slow waves make the folds. The first two hang nearly still, the third rides down with the digits.
  float a = x * (11. / cols) + .8 * sin(y * .11 - phase.x) + phase.y, b = x * (25. / cols) + 2.1 + .9 * sin(y * .17 - phase.z), c = y * .42 - phase.w + .9 * sin(x * .21);
  float slope = cos(a) * .6 + cos(b) * .36 + cos(c) * cos(x * .21) * .12, lean = cos(c) * .34;
  float swing = smoothstep(-6., 14., y);
  float u = x + (cos(a) * .036 + cos(b) * .011) * cols * mix(.35, 1., swing) + sin(y * (3.4 / 24.) - phase.x) * .022 * cols * swing + cols * .5;
  float v = part - y - cos(c) * .10;
  vec2 dx = dFdx(vec2(u, v)), dy = dFdy(vec2(u, v));
  float edge = length(vec2(dFdx(u), dFdy(u))), inside = smoothstep(-edge, edge, u) * smoothstep(-edge, edge, cols - u);
  float top = smoothstep(crest - .7, crest + .7, p.y);
  // Which digit is under this pixel.
  float row = floor(v), col = clamp(floor(u), 0., cols - 1.);
  int r = (base + int(row)) % rows; if (r < 0) r += rows;
  int i = r * int(cols) + int(col);
  float ink = 0., own = .5; bool kept = i < ends;
  if (i < count) {
    float d = float(texelFetch(digits, ivec2(i & 1023, i >> 10), 0).r); own = d / 9.;
    vec2 at = vec2(fract(u), 1. - fract(v));
    vec2 gx = vec2(dx.x, -dx.y) * .72, gy = vec2(dy.x, -dy.y) * .72;
    ink = textureGrad(glyphs, vec3(at, d), gx, gy).r;
  }
  // Silk: dark in the folds, bright where it faces the sun.
  float light = .5 + slope * .42 + lean * .16 + h * h * .22;
  vec3 deep = kept ? hex(0x7d1206) : hex(0x4d0b08), mid = kept ? hex(0xc9290f) : hex(0x8c1a0c), high = kept ? hex(0xf4694a) : hex(0xb93a24);
  vec3 cloth = light < .5 ? mix(deep, mid, smoothstep(0., .5, light)) : mix(mid, high, smoothstep(.5, 1.15, light));
  cloth += hex(0xffc9b8) * .16 * smoothstep(.86, 1.2, light);
  vec3 words = mix(hex(0xffb39f), hex(0xfff6f1), .25 + .75 * smoothstep(.12, .8, light)) ;
  vec3 silk = mix(cloth, words, ink * mix(.8, 1., own));
  silk = mix(silk, hex(0xffc3b1), smoothstep(.55, 1., h) * .55);
  if (crest < 0.) silk *= mix(vec3(.5, .34, .32), vec3(1.), smoothstep(0., 30., p.y));   // the shadow of what it hangs from
  // It melts into the mist, a little unevenly, and never touches the words below.
  float drift = sin(x * (9. / cols) + phase.y * 2.) * .5 + sin(x * (21. / cols) - phase.y * 3.) * .25;
  float fade = 1. - smoothstep(mist - size.y * melt, mist, p.y + drift * size.y * .02);
  float alpha = inside * top * fade;
  color = vec4(silk * alpha, alpha);
}`;

async function digitFalls(canvas, digits, { ends = digits.length, place, grab = true }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const compile = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  // Every digit is one byte of a picture 1024 wide.
  const bytes = new Uint8Array(1024 * Math.ceil(digits.length / 1024));
  for (let i = 0; i < digits.length; i++) bytes[i] = digits.charCodeAt(i) - 48;
  // The ten shapes, each on its own sheet, so that small ones never bleed into each other.
  await document.fonts.load('700 100px "Old Standard TT"', '0123456789').catch(() => {});
  const G = 128, pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); pen.canvas.width = pen.canvas.height = G;
  const shapes = [...'0123456789'].map(d => {
    pen.clearRect(0, 0, G, G); pen.fillStyle = '#fff'; pen.textAlign = 'center'; pen.textBaseline = 'alphabetic'; pen.font = '700 134px "Old Standard TT","Times New Roman",serif';
    pen.setTransform(1.06, 0, 0, .86, G / 2, G * .86); pen.fillText(d, 0, 0); pen.setTransform(1, 0, 0, 1, 0, 0);
    return pen.getImageData(0, 0, G, G).data.filter((_, i) => i % 4 === 3);
  });
  let at = {}, program = null;
  const u = name => at[name] ??= gl.getUniformLocation(program, name);
  // Everything that lives on the graphics card. A phone may throw it away while the page is in the background, so it can be made again.
  function build() {
    at = {}; program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }'));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FALL_SHADER)); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const sheet = (unit, kind, small, large) => { gl.activeTexture(unit); gl.bindTexture(kind, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, small], [gl.TEXTURE_MAG_FILTER, large], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(kind, k, v); };
    sheet(gl.TEXTURE0, gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, 1024, bytes.length / 1024, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, bytes);
    sheet(gl.TEXTURE1, gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 8, gl.R8, G, G, 10);
    shapes.forEach((one, d) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, d, G, G, 1, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(one)));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.uniform1i(u('digits'), 0); gl.uniform1i(u('glyphs'), 1); gl.uniform1i(u('count'), digits.length); gl.uniform1i(u('ends'), ends);
  }
  build();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(frame); });
  canvas.addEventListener('webglcontextrestored', () => { build(); fit(); wake(); });

  let H = 0, cols = 0, rows = 0, tall = 0, flow = 0, clock = 0, extra = 0, held = false, frame = 0, last = 0, grip = null;
  function fit() {
    const W = canvas.clientWidth, r = Math.min(2, devicePixelRatio || 1); H = canvas.clientHeight;
    if (!W || !H) return;
    const w = Math.round(W * r), h = Math.round(H * r);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const spot = { melt: .2, ...place(W, H) }, before = cols, was = flow;
    cols = Math.round(spot.width / spot.cell); const cell = spot.width / cols; tall = cell * 1.2;
    rows = Math.ceil(digits.length / cols) + 8;   // a breath of plain silk before it begins again
    if (spot.crest === undefined) spot.crest = -tall * 6;
    // Turning the phone keeps the place in the number.
    flow = before ? was * before / cols : (spot.mist - spot.crest) / tall + 2;
    gl.viewport(0, 0, w, h);
    for (const [k, v] of Object.entries({ dpr: r, left: spot.left, cell, tall, cols, crest: spot.crest, mist: spot.mist, melt: spot.melt })) gl.uniform1f(u(k), v);
    gl.uniform2f(u('size'), W, H); gl.uniform1i(u('rows'), rows);
    draw();
  }
  function draw() {
    const whole = Math.floor(flow), turn = 2 * Math.PI;
    gl.uniform1i(u('base'), whole % rows); gl.uniform1f(u('part'), flow - whole);
    gl.uniform4f(u('phase'), clock * .23 % turn, Math.sin(clock * .11) * .5, clock * .31 % turn, flow * .42 % turn);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function step(now) {
    frame = requestAnimationFrame(step);
    const t = Math.min(.05, Math.max(0, now - last) / 1000); last = now;
    if (!tall) return;
    clock += t;
    if (!grip) { flow = Math.max(0, flow + (FALL_SPEED + extra) * t / tall); extra *= Math.exp(-t * 1.5); }
    draw();
  }
  // A finger or the mouse can pull it along; let go, and it settles back to its own pace.
  if (grab) canvas.addEventListener('pointerdown', e => { if (e.button) return; grip = { y: e.clientY, t: e.timeStamp, speed: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!grip) return;
    const moved = e.clientY - grip.y, t = Math.max(1, e.timeStamp - grip.t) / 1000;
    flow = Math.max(0, flow + moved / tall); grip = { y: e.clientY, t: e.timeStamp, speed: grip.speed * .6 + moved / t * .4 };
    if (held) draw();
  });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, e => { if (!grip) return; extra = e.timeStamp - grip.t > 90 ? -FALL_SPEED : Math.max(-900, Math.min(3200, grip.speed)) - FALL_SPEED; grip = null; });
  const sized = new ResizeObserver(fit); sized.observe(canvas); fit();
  function wake() { cancelAnimationFrame(frame); if (!document.hidden && !held) { last = performance.now(); frame = requestAnimationFrame(step); } }
  document.addEventListener('visibilitychange', wake); wake();
  return {
    hold(on) { if (held !== on) { held = on; wake(); } },
    seconds: () => rows * tall / FALL_SPEED,
    pose(f, c = clock) { flow = f; clock = c; draw(); },
    stop() { cancelAnimationFrame(frame); sized.disconnect(); document.removeEventListener('visibilitychange', wake); },
  };
}
