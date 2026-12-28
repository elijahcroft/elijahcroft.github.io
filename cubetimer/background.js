// Slow ASCII art behind the timer, in the cells that text leaves empty.
// The scenes are the terminal version's, cell for cell.

const FPS = 12, FADE = 1200, STAY = 150, JOURNEY_FADE = 12;
const RAMP = '.:-=+*'; // faint to bright
const BG = 0x0f0e15;
const CW = 9, CH = 18; // a cell is twice as tall as it is wide

const { sin, exp, floor, min, max, hypot, abs, PI } = Math;

export const SCENES = [
  ['lava lamp', [0xa06ae0, 0xd065c0, 0xe8607c, 0xe88a5c, 0xc860a0], lava],
  ['aurora', [0x4fd69c, 0x3cc4c0, 0x5a94ec, 0xa070e8, 0x58b8d8], aurora],
  ['tide', [0x3f78d8, 0x38a8d0, 0x4cc8b4, 0x5f8ae8, 0x7a6ee0], tide],
  ['nebula', [0x7a62e0, 0xc45cc8, 0xea6a94, 0xe09a68, 0x5a80e4], nebula],
  ['silk', [0xd888b0, 0xb07ce0, 0x7088e8, 0x68b8c8, 0xdca880], silk],
  ['ripples', [0x58b4d8, 0x6a88e8, 0xa07ae4, 0xd078b8, 0x58c4a8], ripples],
  ['stars', [0xb4c0f0, 0xd8c8f4, 0xf0d0b0, 0xa8d8e8], stars],
  ['journey'], // drifts through all of the above
  ['off'],
];
const JOURNEY = 7;

// A scene returns a function giving a cell's brightness, where 0 and below is
// empty, and its place in the palette. px and py measure in screen heights.
const wave = (t, period, phase) => sin((2 * PI * t) / period + phase);
let v = 0, hue = 0; // a cell's result, kept here to spare the garbage collector

const BLOBS = [
  [0.10, 0.17, 47, 61, 0.0], [0.27, 0.12, 31, 43, 2.1], [0.43, 0.15, 59, 53, 4.0],
  [0.60, 0.11, 37, 47, 1.2], [0.76, 0.17, 53, 67, 5.1], [0.91, 0.13, 41, 39, 3.0],
];
function lava(wide, t) {
  const fit = min(1, Math.sqrt(wide / 1.5)); // smaller blobs on a narrow screen
  const balls = BLOBS.map(([x, size, rise, drift, phase]) => {
    const r = fit * size * (1 + 0.12 * wave(t, drift * 0.7, phase));
    return [wide * (x + 0.05 * wave(t, drift, phase)), 0.5 + 0.55 * wave(t, rise, phase), r * r];
  });
  return (px, py) => {
    let f = 0;
    for (const [x, y, r2] of balls) f += r2 / ((px - x) ** 2 + (py - y) ** 2 + 1e-4);
    v = (f - 1) * 0.45;
    hue = 0.3 * py + 0.12 * px;
  };
}

function aurora(wide, t) {
  return (px, py) => {
    let best = 0;
    hue = 0;
    for (let k = 0; k < 3; k++) {
      const edge = 0.36 + 0.26 * k + 0.09 * sin(px * 2.3 + t * 0.10 + k * 2) + 0.05 * sin(px * 5.1 - t * 0.16 + k);
      const up = edge - py;
      const light = up < 0 ? exp(up * 28) : exp(-up * 5.5);
      const rays = 0.6 + 0.4 * sin(px * 15 + 3 * sin(px * 2.7 + t * 0.13 + k) + t * 0.25);
      const l = light * rays * (0.62 + 0.38 * sin(px * 1.9 - t * 0.07 + k * 2.4));
      if (l > best) [best, hue] = [l, 0.9 * max(0, up) + 0.12 * k];
    }
    v = (best - 0.14) * 1.25;
  };
}

function tide(wide, t) {
  return (px, py) => {
    v = hue = 0;
    for (let k = 0; k < 5; k++) {
      const crest = 0.10 + 0.20 * k + 0.045 * sin(px * (3.4 - 0.3 * k) + t * (0.22 + 0.05 * k) + k * 1.9)
        + 0.022 * sin(px * 8.3 - t * 0.31 + k * 4);
      if (py < crest) continue;
      v = 0.72 + 0.28 * sin(px * 2.1 - t * 0.15 + k * 2.7) - (py - crest) * 7.5; // nearer swells hide the rest
      hue = 0.13 * k + 0.1 * px;
    }
  };
}

function nebula(wide, t) {
  return (px, py) => {
    const a = noise(px * 1.7 + t * 0.021, py * 1.7, t * 0.035);
    const b = noise(px * 1.7 + 9.2, py * 1.7 - t * 0.017, t * 0.030 + 5);
    const x = px * 2.3 + 2.2 * a, y = py * 2.3 + 2.2 * b;
    v = (0.68 * noise(x, y, t * 0.04) + 0.32 * noise(x * 2.3, y * 2.3, t * 0.06 + 7) - 0.47) * 3;
    hue = 0.9 * a + 0.3 * b;
  };
}

function silk(wide, t) {
  return (px, py) => {
    const p = px * 3.1 + py * 4.2 + 1.9 * sin(py * 2.6 + t * 0.11) + 1.5 * sin(px * 1.9 - py * 1.2 - t * 0.08) + t * 0.10;
    v = (0.5 + 0.5 * sin(p)) ** 3 * 1.15 - 0.18;
    hue = (0.16 * p) / PI + 0.15 * py;
  };
}

function ripples(wide, t) {
  const drops = Array.from({ length: 6 }, (_, i) => {
    const n = t / 17 + i / 6, c = floor(n);
    return [hash(i, c, 1) * wide, hash(i, c, 2), n - c, hash(i, c, 3) * 0.5];
  });
  return (px, py) => {
    let best = 0;
    hue = 0;
    for (const [x, y, age, h] of drops) {
      const dist = hypot(px - x, py - y), front = age * 0.95, fade = (1 - age) * min(1, age * 12);
      for (let ring = 0; ring < 3; ring++) {
        const off = (dist - front + 0.13 * ring) / 0.034;
        if (front < 0.13 * ring || off * off > 9) continue;
        const l = exp(-off * off) * fade * (1 - 0.25 * ring);
        if (l > best) [best, hue] = [l, h + 0.3 * dist];
      }
    }
    v = (best - 0.07) * 1.3;
  };
}

function stars(wide, t) {
  const n = floor(t / 23), age = (t - n * 23) / 1.6; // now and then one falls
  const hx = (0.25 + 0.7 * hash(n, 1, 8)) * wide - 0.75 * age, hy = 0.05 + 0.35 * hash(n, 2, 8) + 0.38 * age;
  return (px, py, x, y) => {
    if (age < 1.3) {
      const dx = px - hx, dy = py - hy, along = dx * 0.892 - dy * 0.452;
      if (along >= 0 && along < 0.4 && abs(dx * 0.452 + dy * 0.892) < 0.016) {
        v = (1 - along / 0.4) * min(1, (1.3 - age) * 3);
        hue = 0.2;
        return;
      }
    }
    const c = t / (7 + 11 * hash(x, y, 1)) + hash(x, y, 2), k = floor(c);
    v = hash(x, y, 10 + k) > 0.045 ? 0 : sin(PI * (c - k)) ** 2 * (0.25 + 0.8 * hash(x, y, 3));
    hue = v && hash(x, y, 4);
  };
}

// A fixed pseudo-random number in 0..1 for three integers.
function hash(x, y, z) {
  let n = Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841) ^ Math.imul(z, 0xcb1ab31f);
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}

// Smooth 3D value noise in 0..1.
function noise(x, y, z) {
  const ix = floor(x), iy = floor(y), iz = floor(z);
  const ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  x = ease(x - ix); y = ease(y - iy); z = ease(z - iz);
  const side = (k) => mix(
    mix(hash(ix, iy, k), hash(ix + 1, iy, k), x),
    mix(hash(ix, iy + 1, k), hash(ix + 1, iy + 1, k), x), y);
  return mix(side(iz), side(iz + 1), z);
}

const lerp = (a, b, t) => [16, 8, 0].reduce((out, s) =>
  out | (floor(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t + 0.5) << s), 0);

// The palette at hue, dimmed so that text always stands out.
const tints = new Map();
function tint(scene, level, h) {
  const step = floor((h - floor(h)) * 40), key = scene * 1000 + step * 10 + level;
  let c = tints.get(key);
  if (!c) {
    const palette = SCENES[scene][1], at = (step / 40) * palette.length, i = floor(at);
    c = lerp(palette[i], palette[(i + 1) % palette.length], at - i);
    c = '#' + lerp(BG, c, 0.30 + (0.45 * level) / 5).toString(16).padStart(6, '0');
    tints.set(key, c);
  }
  return c;
}

// The scenes "journey" is between right now.
function resolve(i, t) {
  if (i !== JOURNEY) return [i, i, 1];
  const pos = (t / STAY) % JOURNEY, to = floor(pos);
  return [(to + JOURNEY - 1) % JOURNEY, to, min(1, ((pos - to) * STAY) / JOURNEY_FADE)];
}

export class Background {
  constructor(canvas, name) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cur = this.prev = max(0, SCENES.findIndex((s) => s[0] === name));
    this.since = -Infinity;
    this.paused = false;
    this.rects = [];
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    this.resize();
    setInterval(() => {
      const fading = performance.now() - this.since < FADE + 200;
      if (!this.paused && !document.hidden && (!this.still.matches || fading)) this.draw();
    }, 1000 / FPS);
  }

  get name() { return SCENES[this.cur][0]; }

  pick(i) {
    this.prev = this.cur;
    this.cur = (i + SCENES.length) % SCENES.length;
    this.since = performance.now();
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas, dpr = min(devicePixelRatio || 1, 2);
    this.cols = Math.ceil(w / CW);
    this.rows = Math.ceil(h / CH);
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.scale(dpr, dpr);
    this.ctx.font = '15px ui-monospace, Menlo, "Cascadia Mono", "Roboto Mono", monospace';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.shown = Array(this.cols * this.rows).fill('');
    this.keepClear(this.rects);
  }

  // Leaves these rectangles, and a little around them, empty.
  keepClear(rects) {
    this.rects = rects;
    this.used = new Uint8Array(this.cols * this.rows);
    for (const r of rects) {
      const x1 = min(this.cols - 1, floor(r.right / CW) + 1), y1 = min(this.rows - 1, floor((r.bottom - 3) / CH));
      for (let y = max(0, floor((r.top + 3) / CH)); y <= y1; y++)
        for (let x = max(0, floor(r.left / CW) - 1); x <= x1; x++) this.used[y * this.cols + x] = 1;
    }
    this.draw();
  }

  draw() {
    const { cols, rows, ctx, shown, used } = this;
    if (!rows) return;
    const t = (floor((Date.now() / 1000) * FPS) / FPS) % 1e6;
    let [from, to, mix] = resolve(this.cur, t);
    const p = (performance.now() - this.since) / FADE;
    if (p < 1) [from, mix] = [resolve(this.prev, t)[1], p];
    const wide = cols / (2 * rows);
    const cur = SCENES[to][2]?.(wide, t), old = mix < 1 && SCENES[from][2]?.(wide, t);
    for (let y = 0, i = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++, i++) {
        let next = '';
        if (!used[i]) {
          const fading = mix < 1 && hash(x, y, 77) >= mix; // dissolve cell by cell
          const at = fading ? old : cur;
          if (at) {
            at((x + 0.5) / (2 * rows), (y + 0.5) / rows, x, y);
            if (v > 0) {
              const level = min(floor(v * 6), 5);
              next = RAMP[level] + tint(fading ? from : to, level, 1.5 * hue + t / 150);
            }
          }
        }
        if (next === shown[i]) continue; // only touch the cells that changed
        shown[i] = next;
        ctx.clearRect(x * CW, y * CH, CW, CH);
        if (next) {
          ctx.fillStyle = next.slice(1);
          ctx.fillText(next[0], (x + 0.5) * CW, (y + 0.5) * CH);
        }
      }
    }
  }
}
