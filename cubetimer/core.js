// The cube, scrambles, averages and OLL schedule. No drawing here.
// A port of the terminal version: https://github.com/elijahcroft/cubetimer
import { OLL_TABLE, OLL_GROUPS } from './oll-algs.js';

// --- cube ------------------------------------------------------------------

// Face indices. They double as sticker colours.
export const U = 0, R = 1, F = 2, D = 3, L = 4, B = 5;
const AXIS = [1, 0, 2, 1, 0, 2]; // 0 = x right, 1 = y up, 2 = z front
const SIGN = [1, 1, 1, -1, -1, -1];

// A move is { face, depth, turns }. turns: 1 clockwise, 2 half, 3 back.
// depth 0 is the middle slice (M E S), below 0 the whole cube (x y z).
export const move = (face, depth, turns) => ({ face, depth, turns });

export function moveText(m) {
  const name = m.depth < 0 ? 'xyz'[AXIS[m.face]]
    : m.depth === 0 ? 'MES'[AXIS[m.face]]
      : 'URFDLB'[m.face] + (m.depth === 2 ? 'w' : '');
  return name + ['', '', '2', "'"][m.turns];
}
export const algText = (moves) => moves.map(moveText).join(' ');

// Cubies sit at -(n-1)..n-1 in steps of 2 and stickers at ±n along their face.
function facePos(n, f, r, c) {
  const lo = -(n - 1) + 2 * c, hi = n - 1 - 2 * r;
  switch (f) {
    case U: return [lo, n, -(n - 1) + 2 * r];
    case D: return [lo, -n, hi];
    case F: return [lo, hi, n];
    case B: return [n - 1 - 2 * c, hi, -n];
    case R: return [n, hi, n - 1 - 2 * c];
    default: return [-n, hi, lo];
  }
}

const rot90 = ([x, y, z], axis) =>
  axis === 0 ? [x, -z, y] : axis === 1 ? [z, y, -x] : [-y, x, z];

export class Cube {
  constructor(n) {
    this.n = n;
    this.stickers = [];
    for (let f = 0; f < 6; f++)
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++) this.stickers.push({ p: facePos(n, f, r, c), color: f });
  }

  apply(...moves) {
    for (const m of moves) {
      const axis = AXIS[m.face], sign = SIGN[m.face];
      // Clockwise seen from outside is -90° about the outward normal.
      const q = ((sign > 0 ? 3 : 1) * m.turns) % 4;
      for (const s of this.stickers) {
        const on = m.depth < 0 || (m.depth === 0
          ? s.p[axis] === 0
          : sign * s.p[axis] > this.n - 1 - 2 * m.depth);
        if (on) for (let i = 0; i < q; i++) s.p = rot90(s.p, axis);
      }
    }
    return this;
  }

  // Colours as [face][row][col].
  faces() {
    const at = new Map(this.stickers.map((s) => [s.p.join(), s.color]));
    return [0, 1, 2, 3, 4, 5].map((f) =>
      Array.from({ length: this.n }, (_, r) =>
        Array.from({ length: this.n }, (_, c) => at.get(facePos(this.n, f, r, c).join()))));
  }

  solved() {
    return this.faces().every((face, f) => face.flat().every((v) => v === f));
  }
}

// --- notation ----------------------------------------------------------------

export function parseAlg(text) {
  const out = [];
  for (const tok of text.replace(/[(),]/g, '').replace(/’/g, "'").split(/\s+/).filter(Boolean)) {
    const c = tok[0];
    let rest = tok.slice(1), face, depth;
    if ('URFDLB'.includes(c)) {
      face = 'URFDLB'.indexOf(c);
      depth = rest.startsWith('w') ? 2 : 1;
    } else if ('MES'.includes(c)) {
      face = [L, D, F]['MES'.indexOf(c)];
      depth = 0;
    } else if ('xyz'.includes(c)) {
      face = [R, U, F]['xyz'.indexOf(c)];
      depth = -1;
    } else if ('urfdlb'.includes(c)) {
      face = 'urfdlb'.indexOf(c);
      depth = 2;
    } else continue;
    out.push(move(face, depth, rest.includes('2') ? 2 : rest.includes("'") ? 3 : 1));
  }
  return out;
}

const invert = (moves) => moves.map((m) => move(m.face, m.depth, (4 - m.turns) % 4)).reverse();

// Adds m to moves, merging it into a previous turn of the same layer.
function push(moves, m) {
  const last = moves.at(-1);
  if (!last || last.face !== m.face || last.depth !== m.depth) {
    moves.push(m);
    return;
  }
  const turns = (last.turns + m.turns) % 4;
  moves.pop();
  if (turns) moves.push(move(m.face, m.depth, turns));
}

const rand = (n) => Math.floor(Math.random() * n);

// --- scrambles -----------------------------------------------------------------

export const EVENTS = [
  { id: '222', name: '2x2', size: 2 },
  { id: '333', name: '3x3', size: 3 },
  { id: 'pll', name: 'PLL', size: 3 },
  { id: 'oll', name: 'OLL', size: 3 },
];

// Random moves, never turning a layer twice within a run on one axis.
function randomScramble(n, length, faces) {
  const moves = [];
  let axis = -1, used = new Set();
  while (moves.length < length) {
    const m = move(faces[rand(faces.length)], 1, 1 + rand(3));
    if (AXIS[m.face] !== axis) {
      axis = AXIS[m.face];
      used = new Set();
    }
    if (used.has(m.face)) continue;
    used.add(m.face);
    moves.push(m);
  }
  return { text: algText(moves), faces: new Cube(n).apply(...moves).faces() };
}

export const PLL_CASES = [
  ['Aa', "R' F R' B2 R F' R' B2 R2"],
  ['Ab', "R2 B2 R F R' B2 R F' R"],
  ['Ga', "R2 U R' U R' U' R U' R2 U' D R' U R D'"],
  ['Gb', "R' U' R U D' R2 U R' U R U' R U' R2 D"],
  ['Gc', "R2 U' R U' R U R' U R2 U D' R U' R' D"],
  ['Gd', "R U R' U' D R2 U' R U' R' U R' U R2 D'"],
  ['E', "R B' R' F R B R' F' R B R' F R B' R' F'"],
];

// A random case set up as: a U turn, the algorithm backwards, a U turn.
export function pllScramble() {
  const [name, alg] = PLL_CASES[rand(PLL_CASES.length)];
  const moves = [];
  const first = rand(4), last = rand(4);
  if (first) push(moves, move(U, 1, first));
  for (const m of invert(parseAlg(alg))) push(moves, m);
  if (last) push(moves, move(U, 1, last));
  // Shown yellow on top, the way the cube sits after a white cross.
  const z2 = [D, L, F, U, R, B];
  const faces = new Cube(3).apply(...moves).faces().map((f) => f.map((r) => r.map((v) => z2[v])));
  return { text: algText(moves), faces, pll: name };
}

export function scrambleFor(event, data, avoid = 0) {
  switch (event) {
    case '222': return randomScramble(2, 11, [U, R, F]);
    case 'pll': return pllScramble();
    case 'oll': return ollScramble(nextOLL(data, now(), avoid));
    default: return randomScramble(3, 25, [U, R, F, D, L, B]);
  }
}

// --- times -----------------------------------------------------------------------

export const PLUS2 = 1, DNF = 2;
export const now = () => Math.floor(Date.now() / 1000);

// A solve's result in ms. A DNF is Infinity, and a missing average is null.
export const value = (s) => s.penalty === DNF ? Infinity : s.ms + (s.penalty === PLUS2 ? 2000 : 0);

// Drops the best and worst 5% (at least one of each) from five solves up.
export function average(window) {
  const n = window.length, trim = n >= 5 ? Math.ceil(n / 20) : 0;
  const kept = Float64Array.from(window).sort().subarray(trim, n - trim);
  if (kept.at(-1) === Infinity) return Infinity;
  return Math.floor(kept.reduce((a, b) => a + b, 0) / kept.length);
}

const SIZES = [['single', 1], ['mo3', 3], ['ao5', 5], ['ao12', 12], ['ao50', 50], ['ao100', 100]];

export function computeStats(solves) {
  const vals = solves.map(value);
  const done = vals.filter((v) => v !== Infinity);
  const rows = SIZES.map(([name, n]) => {
    const roll = vals.map((v, i) => i + 1 < n ? null : n === 1 ? v : average(vals.slice(i + 1 - n, i + 1)));
    let best = null, bestAt = -1;
    roll.forEach((v, i) => {
      if (v !== null && (best === null || v < best)) [best, bestAt] = [v, i];
    });
    return { name, cur: roll.at(-1) ?? null, best, bestAt, roll };
  });
  return {
    rows,
    count: vals.length,
    mean: done.length ? Math.floor(done.reduce((a, b) => a + b, 0) / done.length) : null,
  };
}

// Every average whose best just improved.
export function newBests(old, cur) {
  const names = cur.rows.filter((r, i) => old.rows[i].best !== null && r.best < old.rows[i].best).map((r) => r.name);
  return names.length ? '★ new best ' + names.join(' · ') : '';
}

export function fmt(ms) {
  if (ms === null) return '–';
  if (ms === Infinity) return 'DNF';
  const cs = Math.floor(ms / 10), m = Math.floor(cs / 6000), two = (n) => String(n).padStart(2, '0');
  const s = Math.floor(cs / 100) % 60;
  return (m ? `${m}:${two(s)}` : s) + '.' + two(cs % 100);
}
export const fmtSolve = (s) => fmt(value(s)) + (s.penalty === PLUS2 ? '+' : '');

// --- OLL cases ---------------------------------------------------------------------

// The top face ringed by the top row of each side, seen from above.
function pattern(cube) {
  const f = cube.faces(), p = Array.from({ length: 5 }, () => Array(5).fill(-1));
  for (let i = 0; i < 3; i++) {
    for (let c = 0; c < 3; c++) p[1 + i][1 + c] = f[U][i][c];
    p[4][1 + i] = f[F][0][i];
    p[0][1 + i] = f[B][0][2 - i];
    p[1 + i][0] = f[L][0][i];
    p[1 + i][4] = f[R][0][2 - i];
  }
  return p;
}

// Whether the top is all one colour and the first two layers are intact.
export function oriented(cube) {
  const f = cube.faces();
  return f[U].flat().every((v) => v === U)
    && f[D].flat().every((v) => v === f[D][1][1])
    && [F, R, B, L].every((s) => [...f[s][1], ...f[s][2]].every((v) => v === f[s][1][1]));
}

export const OLL = OLL_TABLE.map(([num, group, alg, algOH]) => {
  const setup = [];
  for (const m of invert(parseAlg(alg))) push(setup, m);
  // Some one-handed algorithms start from another angle; find the U turn first.
  const oh = parseAlg(algOH);
  const turn = [0, 1, 2, 3].find((k) =>
    oriented(new Cube(3).apply(...setup, ...(k ? [move(U, 1, k)] : []), ...oh)));
  return {
    num, group, alg, setup,
    algOH: turn ? moveText(move(U, 1, turn)) + ' ' + algOH : algOH,
    fitsOH: turn !== undefined,
    setupText: algText(setup),
    pat: pattern(new Cube(3).apply(...setup)),
  };
});

// In learning order.
export const OLL_ORDER = [...OLL].sort((a, b) =>
  OLL_GROUPS.indexOf(a.group) - OLL_GROUPS.indexOf(b.group) || a.num - b.num);
export { OLL_GROUPS };

export const ollCase = (num) => OLL.find((c) => c.num === num) ?? OLL[0];
export const ollScramble = (num) => ({ text: ollCase(num).setupText, oll: num });

// --- OLL schedule ------------------------------------------------------------------

const MIN = 60, HOUR = 60 * MIN, DAY = 24 * HOUR;
const WAITS = [0, 2 * MIN, 10 * MIN, HOUR, 6 * HOUR, DAY]; // by box
const KNOWN_WAIT = 14 * DAY;

export const card = (d, num) => d.oll_cards[num] ??= { box: 0, due: 0, seen: 0 };
const seen = (d, num) => (d.oll_cards[num]?.seen ?? 0) > 0;
export const newLimit = (d) => d.oll_new > 0 ? Math.min(d.oll_new, OLL.length) : 5;

function day(t) {
  const d = new Date(t * 1000), two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
export const newToday = (d, t) => d.oll_day === day(t) ? d.oll_new_count ?? 0 : 0;

// Records an attempt and returns how long the case will be left alone, in seconds.
export function grade(d, num, ok, ms, t) {
  const c = card(d, num);
  if (!c.seen) {
    d.oll_new_count = newToday(d, t) + 1;
    d.oll_day = day(t);
  }
  c.seen++;
  c.last = ms;
  c.last_date = t;
  if (!c.best || ms < c.best) c.best = ms;
  let wait = 45;
  if (ok) {
    c.box = Math.min(c.box + 1, 5);
    wait = WAITS[c.box];
  } else {
    c.miss = (c.miss ?? 0) + 1;
    c.known = false;
    c.box = 1;
  }
  c.due = t + wait;
  return wait;
}

export function setKnown(d, num, known, t) {
  const c = card(d, num);
  c.known = known;
  c.seen = Math.max(c.seen, 1);
  c.box = known ? 5 : 0;
  c.due = known ? t + KNOWN_WAIT : 0;
}

// The weakest case, then the one due longest, skipping the one just answered.
function weakest(d, cases, avoid) {
  const pool = cases.length > 1 ? cases.filter((c) => c.num !== avoid) : cases;
  return pool.reduce((a, b) => {
    const x = d.oll_cards[a.num], y = d.oll_cards[b.num];
    return y.box < x.box || (y.box === x.box && y.due < x.due) ? b : a;
  }).num;
}

// Due reviews first, then a new case while today's quota lasts, then the weakest.
export function nextOLL(d, t, avoid = 0) {
  let cases = OLL_ORDER.filter((c) => !d.oll_focus || c.group === d.oll_focus);
  if (!cases.length) cases = OLL_ORDER;
  const old = cases.filter((c) => seen(d, c.num));

  const due = old.filter((c) => d.oll_cards[c.num].due <= t);
  if (due.length) return weakest(d, due, avoid);

  const fresh = cases.find((c) => !seen(d, c.num) && c.num !== avoid);
  if (fresh && newToday(d, t) < newLimit(d)) return fresh.num;

  const learning = old.filter((c) => !d.oll_cards[c.num].known);
  if (learning.length) return weakest(d, learning, avoid);
  if (old.length) return weakest(d, old, avoid);
  return (fresh ?? cases[0]).num;
}

export function ollProgress(d, t) {
  const cards = OLL.filter((c) => seen(d, c.num)).map((c) => d.oll_cards[c.num]);
  return {
    seen: cards.length,
    solid: cards.filter((c) => c.box >= 4).length,
    due: cards.filter((c) => c.due <= t).length,
  };
}

export function shortTime(s) {
  if (s < MIN) return Math.max(0, s) + 's';
  if (s < HOUR) return Math.floor(s / MIN) + 'm';
  if (s < DAY) return Math.floor(s / HOUR) + 'h';
  return Math.floor(s / DAY) + 'd';
}

// --- saved data ----------------------------------------------------------------------

// The same shape as the terminal version's data.json.
export function cleanData(d) {
  d = d && typeof d === 'object' ? d : {};
  d.event = EVENTS.some((e) => e.id === d.event) ? d.event : '333';
  d.sessions ??= {};
  for (const e of EVENTS) d.sessions[e.id] ??= [];
  d.oll_cards ??= {};
  // The terminal version leaves zeros out of a card.
  for (const c of Object.values(d.oll_cards)) for (const k of ['box', 'due', 'seen']) c[k] ??= 0;
  return d;
}
