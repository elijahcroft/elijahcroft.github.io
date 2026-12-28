// The timer's screens and controls. Hold anywhere (or space), let go to start,
// touch anywhere (or any key) to stop.
import * as C from './core.js';
import { Background, SCENES } from './background.js';

const $ = (id) => document.getElementById(id);
const KEY = 'cubetimer.data';
const HOLD = 300; // ms before a hold is ready
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();

// --- state -------------------------------------------------------------------

const IDLE = 0, ARMED = 1, INSPECTING = 2, HOLDING = 3, READY = 4, RUNNING = 5;
let st = IDLE, inspecting = false, inspStart = 0, holdStart = 0, start = 0, penalty = 0;

let data = load();
let scr, stats;
let review = null;    // { num, ms }: an OLL drill waiting for "got it" or "again"
let pllRound = false; // the next attempt is a PLL drill after a 3x3 solve
let pllLast = null;   // the PLL drill just finished
let undo = null;      // the last deleted solve
let confirming = -1;  // index of a fastest solve waiting for a second tap
let reveal = false;   // the hidden algorithm was asked for
let flash = '', flashTimer = 0;
let view = 'timer', arg = 0; // the open page, and the OLL case or solve on it
let shownSolves = 100;

function load() {
  const text = localStorage.getItem(KEY);
  try {
    return C.cleanData(JSON.parse(text));
  } catch {
    localStorage.setItem(KEY + '.unreadable', text); // never overwrite what we can't read
    return C.cleanData({});
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    say('could not save on this phone');
  }
}

const solves = () => data.sessions[data.event];
const nameOf = (id) => C.EVENTS.find((e) => e.id === id).name;

function say(text, brief = view !== 'timer') {
  flash = text;
  clearTimeout(flashTimer);
  if (text && brief) flashTimer = setTimeout(() => { flash = ''; draw(); }, 4000);
}

function newScramble() {
  reveal = false;
  scr = C.scrambleFor(data.event, data, scr?.oll);
}

function openEvent(id) {
  data.event = id;
  stats = C.computeStats(solves());
  review = pllLast = null;
  pllRound = false;
  confirming = -1;
  say('');
  newScramble();
}

// --- timing --------------------------------------------------------------------

function press(t) {
  stayAwake();
  if (st === INSPECTING) {
    st = HOLDING;
    holdStart = t;
  } else if (st === IDLE && !review) {
    say('');
    confirming = -1;
    // OLL and PLL drills time the algorithm alone, so they skip inspection.
    if (data.inspection && !pllRound && !scr.oll) st = ARMED;
    else [st, holdStart] = [HOLDING, t];
  }
  if (st !== IDLE) loop();
}

function release(t) {
  if (st === ARMED) {
    [st, inspecting, inspStart] = [INSPECTING, true, t];
  } else if (st === READY || (st === HOLDING && t - holdStart >= HOLD)) {
    const waited = inspecting ? t - inspStart : 0;
    penalty = waited >= 17000 ? C.DNF : waited >= 15000 ? C.PLUS2 : 0;
    [st, inspecting, start] = [RUNNING, false, t];
  } else if (st === HOLDING) {
    st = inspecting ? INSPECTING : IDLE;
  }
}

// A hold the phone took away, such as a swipe to another app.
function letGo() {
  if (st === HOLDING || st === READY || st === ARMED) st = inspecting ? INSPECTING : IDLE;
}

function cancel() {
  [st, inspecting] = [IDLE, false];
}

function finish(t) {
  const solve = { ms: Math.max(0, Math.floor(t - start)), scramble: scr.text, date: C.now() };
  if (penalty) solve.penalty = penalty;
  if (scr.pll) solve.scramble = `${scr.pll}: ${scr.text}`;
  st = IDLE;
  pllLast = null;

  if (scr.oll) {
    // Graded before the next case is drawn, so the schedule stays honest.
    solve.oll = scr.oll;
    solve.scramble = `OLL ${scr.oll}: ${scr.text}`;
    review = { num: scr.oll, ms: C.value(solve) };
    data.sessions.oll.push(solve);
    stats = C.computeStats(solves());
  } else if (pllRound) {
    // A PLL drill goes to the PLL session so 3x3 averages stay clean.
    data.sessions.pll.push(solve);
    pllRound = false;
    pllLast = solve;
    say(`${scr.pll} perm done · back to ${nameOf(data.event)}`);
    newScramble();
  } else {
    solves().push(solve);
    const old = stats;
    stats = C.computeStats(solves());
    say(C.newBests(old, stats));
    if (data.pll_practice && data.event === '333') {
      pllRound = true;
      scr = C.pllScramble();
    } else newScramble();
  }
  save();
  stayAwake();
  navigator.storage?.persist?.(); // ask the browser never to clear the solves
}

let frame = 0;
function loop() {
  cancelAnimationFrame(frame);
  if (st === HOLDING && performance.now() - holdStart >= HOLD) st = READY;
  draw();
  if (st !== IDLE) frame = requestAnimationFrame(loop);
}

// Keeps the screen on while solving and for three minutes after the last touch.
let lock = null, asking = false, sleepTimer = 0;
async function stayAwake() {
  clearTimeout(sleepTimer);
  sleepTimer = setTimeout(() => {
    if (st !== IDLE) return stayAwake();
    lock?.release();
  }, 180000);
  if (lock || asking || !navigator.wakeLock) return;
  asking = true;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
  } catch { /* low battery, or not allowed: the phone decides */ }
  asking = false;
}

// --- touch, mouse and keys -------------------------------------------------------

const down = new Set(); // fingers on the screen
let guard = 0;          // taps before this moment belong to stopping the clock

const stamp = (e) => {
  const t = performance.now();
  return Math.abs(t - e.timeStamp) < 1000 ? e.timeStamp : t;
};

function stop(t) {
  finish(t);
  guard = down.size ? Infinity : t + 350;
  loop();
}

addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  const t = stamp(e);
  if (e.isPrimary) {
    down.clear();
    if (guard === Infinity) guard = 0;
  }
  if (st === RUNNING) {
    down.add(e.pointerId);
    stop(t);
  } else if (view === 'timer' && t >= guard && !e.target.closest('button')) {
    down.add(e.pointerId);
    if (down.size === 1) press(t);
  }
}, true);

function lift(e) {
  if (!down.delete(e.pointerId) || down.size) return;
  const t = stamp(e);
  if (guard === Infinity) guard = t + 350;
  else if (e.type === 'pointerup') release(t);
  else letGo();
}
addEventListener('pointerup', lift, true);
addEventListener('pointercancel', lift, true);

// Stopping the clock must not also press whatever button appears under the finger.
addEventListener('click', (e) => {
  if (performance.now() < guard || (st !== IDLE && !e.target.closest('[data-do=cancel]'))) {
    e.stopPropagation();
    e.preventDefault();
  }
}, true);

$('timer').addEventListener('touchstart', (e) => {
  if (!e.target.closest('button')) e.preventDefault(); // no zoom, no text menu
}, { passive: false });
$('timer').addEventListener('contextmenu', (e) => e.preventDefault());

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  down.clear();
  letGo();
});

const KEYS = {
  n: 'skip', v: 'solves', o: 'cases', c: 'scene', 2: 'plus2', d: 'dnf', x: 'remove', Backspace: 'remove',
  u: 'undo', m: 'known', a: 'reveal', s: 'hand', i: 'inspection', p: 'pll', '?': 'more',
};
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = stamp(e), space = e.key === ' ';
  if (st === RUNNING) {
    e.preventDefault();
    if (e.repeat) return;
    if (e.key !== 'Escape') return stop(t);
    cancel();
    say('solve cancelled');
    return loop();
  }
  if (view !== 'timer') {
    if (e.key === 'Escape') history.back();
    return;
  }
  if (space) {
    e.preventDefault();
    if (!e.repeat && t >= guard) press(t);
  } else if (e.key === 'Escape' && st === INSPECTING) {
    cancel();
    loop();
  } else if (st === IDLE && review) {
    const answer = { y: 'good', Enter: 'good', n: 'again', Escape: 'pass' }[e.key];
    if (answer) act(answer);
  } else if (st === IDLE && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    const i = C.EVENTS.findIndex((x) => x.id === data.event), n = C.EVENTS.length;
    act('event', C.EVENTS[(i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n].id);
  } else if (st === IDLE && KEYS[e.key]) act(KEYS[e.key]);
});
addEventListener('keyup', (e) => {
  if (e.key !== ' ' || view !== 'timer') return;
  e.preventDefault();
  release(stamp(e));
});

// --- actions -----------------------------------------------------------------------

function go(to, value = 0) {
  history.pushState({ view: to, arg: value, depth: (history.state?.depth ?? 0) + 1 }, '');
  show(to, value);
}
// The phone's back button closes a page instead of leaving the app.
addEventListener('popstate', (e) => show(e.state?.view ?? 'timer', e.state?.arg ?? 0));

function show(to, value) {
  const keep = to === 'cases' && view === 'case';
  if (view === 'cases') casesScroll = $('page').scrollTop;
  [view, arg] = [to, value];
  confirming = -1;
  shownSolves = 100;
  say('');
  draw();
  $('page').scrollTop = keep ? casesScroll : 0;
}
let casesScroll = 0;

// The solve that +2, DNF and delete apply to: the open one, or else the latest.
const target = () => view === 'solves' ? arg - 1 : solves().length - 1;

function toggle(kind) {
  const s = solves()[target()];
  if (!s || pllLast) return;
  if (s.penalty === kind) delete s.penalty;
  else s.penalty = kind;
  stats = C.computeStats(solves());
  say('');
}

function remove(sure) {
  const i = target(), s = solves()[i];
  if (!s || (pllLast && view === 'timer')) return;
  if (!sure && i === stats.rows[0].bestAt && stats.rows[0].best !== Infinity) {
    confirming = i; // the fastest solve takes a second tap
    return;
  }
  confirming = -1;
  undo = { event: data.event, i, s, text: `deleted #${i + 1} (${C.fmtSolve(s)})` };
  solves().splice(i, 1);
  stats = C.computeStats(solves());
  if (view === 'solves') arg = 0;
  say(undo.text);
}

function answer(ok) {
  const { num, ms } = review, wait = C.shortTime(C.grade(data, num, ok, ms, C.now()));
  review = null;
  say(ok ? `OLL ${num} · box ${C.card(data, num).box} · next in ${wait}` : `OLL ${num} · review again in ${wait}`);
  newScramble();
}

function known(num) {
  const to = !data.oll_cards[num]?.known;
  C.setKnown(data, num, to, C.now());
  say(to ? `OLL ${num} known · out for 2 weeks` : `OLL ${num} back in the queue`);
}

const acts = {
  event: openEvent,
  skip() {
    pllRound = false;
    say('');
    newScramble();
  },
  scene() {
    pickScene(sky.cur + 1);
  },
  pickScene: (i) => pickScene(+i),
  solves: () => go('solves'),
  cases: () => go('cases'),
  more: () => go('more'),
  case: (num) => go('case', +num),
  close: () => history.back(),
  cancel,
  plus2: () => toggle(C.PLUS2),
  dnf: () => toggle(C.DNF),
  remove: () => remove(false),
  sure: () => remove(true),
  keep() {
    confirming = -1;
    say('kept it');
  },
  undo() {
    if (!undo) return;
    data.sessions[undo.event].splice(undo.i, 0, undo.s);
    stats = C.computeStats(solves());
    say('restored ' + C.fmtSolve(undo.s));
    undo = null;
  },
  good: () => answer(true),
  again: () => answer(false),
  pass() {
    say(`skipped OLL ${review.num} · it stays in the queue`);
    review = null;
    newScramble();
  },
  reveal() {
    reveal = !reveal;
  },
  known() {
    if (!scr.oll) return;
    known(scr.oll);
    newScramble();
  },
  knownCase: (num) => known(+num),
  knownGroup(group) {
    const cases = C.OLL.filter((c) => c.group === group), all = cases.every((c) => data.oll_cards[c.num]?.known);
    for (const c of cases) C.setKnown(data, c.num, !all, C.now());
    say(all ? `${group} back in the queue` : `${group} marked known`);
  },
  focus(group) {
    data.oll_focus = data.oll_focus === group ? '' : group;
    say(data.oll_focus ? `only drilling ${group}` : 'drilling all 57 cases');
    if (scr.oll && data.oll_focus && C.ollCase(scr.oll).group !== group) newScramble();
  },
  resetCase(num) {
    if (confirming !== +num) {
      confirming = +num;
      return;
    }
    confirming = -1;
    delete data.oll_cards[num];
    say(`OLL ${num} starts over`);
  },
  step(by) {
    const i = C.OLL_ORDER.findIndex((c) => c.num === arg);
    arg = C.OLL_ORDER[(i + +by + 57) % 57].num;
    confirming = -1;
    history.replaceState({ ...history.state, arg }, '');
  },
  drill(num) {
    openEvent('oll');
    scr = C.ollScramble(+num);
    history.go(-history.state.depth); // all the way back to the timer
  },
  solve(n) {
    arg = arg === +n ? 0 : +n;
    confirming = -1;
  },
  older() {
    shownSolves += 300;
  },
  inspection() {
    data.inspection = !data.inspection;
    if (view === 'timer') say(data.inspection ? 'inspection on' : 'inspection off');
  },
  pll() {
    data.pll_practice = !data.pll_practice;
    if (!data.pll_practice && pllRound) acts.skip();
    if (view === 'timer') say(data.pll_practice ? 'PLL practice on' : 'PLL practice off');
  },
  hand(to) {
    data.oll_hand = to ?? (data.oll_hand === 'oh' ? '2h' : 'oh');
  },
  alg(mode) {
    data.oll_alg = mode;
  },
  perDay(by) {
    data.oll_new = Math.max(1, Math.min(57, C.newLimit(data) + +by));
  },
  async install() {
    await install.prompt();
    install = null;
    draw();
  },
};

function act(name, value) {
  acts[name](value);
  save();
  draw();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]');
  if (b) act(b.dataset.do, b.dataset.arg);
});

function pickScene(i) {
  sky.pick(i);
  data.background = sky.name;
  if (view === 'timer') say('background · ' + sky.name, true);
}

// --- drawing helpers -------------------------------------------------------------------

function el(tag, props, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === false) continue;
    if (k === 'html') node.innerHTML = v;
    else node.setAttribute(k, v);
  }
  node.append(...kids.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
  return node;
}
const btn = (label, action, value, props) => el('button', { type: 'button', 'data-do': action, 'data-arg': value, ...props }, label);
const pressed = (on) => ({ 'aria-pressed': String(!!on) });

// Replaces a node's contents, keeping the keyboard focus where it was.
function fill(node, ...kids) {
  const old = node.contains(document.activeElement) && document.activeElement.dataset;
  node.replaceChildren(...kids.flat(Infinity).filter(Boolean));
  if (old?.do) [...node.querySelectorAll('[data-do]')].find((b) => b.dataset.do === old.do && b.dataset.arg === old.arg)?.focus({ preventScroll: true });
}

function svg(w, h, rects, label, cls = '') {
  return el('span', { html: `<svg class="${cls}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" role="img" aria-label="${label}">${
    rects.map(([x, y, rw, rh, c]) => `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="${c}"/>`).join('')}</svg>` }).firstChild;
}

// The top face with thin side bands. Only the top colour matters, so it glows.
function diagram(c) {
  const cell = 8, side = 2, gap = 1, off = side + gap, face = 3 * cell + 2 * gap, rects = [];
  const put = (v, x, y, w, h, band) => rects.push([x, y, w, h, v === C.U ? '#ffd54a' : band ? '#252331' : '#3a374b']);
  for (let i = 0; i < 3; i++) {
    const at = off + i * (cell + gap);
    for (let j = 0; j < 3; j++) put(c.pat[1 + i][1 + j], off + j * (cell + gap), at, cell, cell);
    put(c.pat[0][1 + i], at, 0, cell, side, true);
    put(c.pat[4][1 + i], at, off + face + gap, cell, side, true);
    put(c.pat[1 + i][0], 0, at, side, cell, true);
    put(c.pat[1 + i][4], off + face + gap, at, side, cell, true);
  }
  return svg(face + 2 * off, face + 2 * off, rects, `OLL ${c.num} pattern`);
}

// The scrambled cube, unfolded.
function net(faces) {
  const colors = ['#f2f2f2', '#e5484d', '#30a46c', '#ffd60a', '#f76b15', '#3e63dd'];
  const at = [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1], [3, 1]], n = faces[0].length, step = n * 10 + 4, rects = [];
  faces.forEach((face, f) => face.forEach((row, r) => row.forEach((v, c) =>
    rects.push([at[f][0] * step + c * 10, at[f][1] * step + r * 10, 9, 9, colors[v]]))));
  return svg(4 * step - 4, 3 * step - 4, rects, 'The scrambled cube, unfolded', 'net');
}

const GLYPHS = {
  0: '.###.#...##...##...##...##...#.###.', 1: '..#...##....#....#....#....#...###.', 2: '.###.#...#....#...#...#...#...#####',
  3: '.###.#...#....#..##.....##...#.###.', 4: '...#...##..#.#.#..#.#####...#....#.', 5: '######....####.....#....##...#.###.',
  6: '.###.#....#....####.#...##...#.###.', 7: '#####....#...#...#...#....#....#...', 8: '.###.#...##...#.###.#...##...#.###.',
  9: '.###.#...##...#.####....#....#.###.', '.': '......#', ':': '..#..#.', '+': '............#...###...#............',
  D: '####.#...##...##...##...##...#####.', N: '#...###..##.#.##..###...##...##...#', F: '######....#....####.#....#....#....',
};
const glyphW = (ch) => GLYPHS[ch].length / 7;

// The clock: hard-edged pixels in one flat colour.
let clockRect = null, clockShown = '';
function drawClock(text, color) {
  const canvas = $('clock'), box = $('clockbox').getBoundingClientRect(), dpr = devicePixelRatio || 1;
  const key = [text, color, box.x, box.y, box.width, box.height, dpr].join();
  if (key === clockShown) return;
  clockShown = key;
  const w = canvas.width = Math.round(box.width * dpr), h = canvas.height = Math.round(box.height * dpr);
  const units = [...text].reduce((n, ch) => n + glyphW(ch) + 1, -1);
  // Sized for "00.00", so that the clock doesn't shrink on reaching ten seconds.
  const px = Math.max(1, Math.floor(Math.min(w / Math.max(units, 25), (h * 0.86) / 7, 20 * dpr)));
  const ctx = canvas.getContext('2d'), top = Math.round((h - 7 * px) / 2), left0 = Math.round((w - units * px) / 2);
  ctx.fillStyle = color;
  let left = left0;
  for (const ch of text) {
    const gw = glyphW(ch);
    [...GLYPHS[ch]].forEach((c, i) => {
      if (c === '#') ctx.fillRect(left + (i % gw) * px, top + Math.floor(i / gw) * px, px, px);
    });
    left += (gw + 1) * px;
  }
  canvas.setAttribute('aria-label', text);
  clockRect = new DOMRect(box.x + left0 / dpr, box.y + top / dpr, (units * px) / dpr, (7 * px) / dpr);
}

// Solves as faint dots, ao12 as a thin line and ao5 as the main one.
function drawTrend(canvas) {
  const dpr = devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.font = '13px ui-monospace, Menlo, monospace';
  ctx.fillStyle = css('dim');
  const first = Math.max(0, solves().length - Math.floor(w / 4));
  const [single, , ao5, ao12] = stats.rows.map((r) => r.roll.slice(first));
  const done = single.filter((v) => v !== Infinity);
  if (single.length < 2 || !done.length) {
    ctx.textAlign = 'center';
    ctx.fillText('solve a few to see a trend', w / 2, h / 2);
    return;
  }
  let lo = Math.min(...done), hi = Math.max(...done);
  if (hi - lo < 1000) [lo, hi] = [Math.max(0, lo - 500), hi + 500];
  ctx.fillText(C.fmt(hi), 0, 12);
  ctx.fillText(C.fmt(lo), 0, h - 4);
  const left = 58, x = (i) => left + (i * (w - left - 6)) / (single.length - 1), y = (v) => 6 + ((hi - v) * (h - 12)) / (hi - lo);
  const runs = (vals) => { // unbroken stretches of the line
    const out = [[]];
    vals.forEach((v, i) => { if (v === null || v === Infinity) out.push([]); else out.at(-1).push([x(i), y(v)]); });
    return out.filter((r) => r.length);
  };
  const line = (vals, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const run of runs(vals)) {
      ctx.beginPath();
      run.forEach((p) => ctx.lineTo(...p));
      ctx.stroke();
    }
  };
  const soft = ctx.createLinearGradient(0, 0, 0, h);
  soft.addColorStop(0, '#c4b5fd66');
  soft.addColorStop(1, '#c4b5fd08');
  ctx.fillStyle = soft;
  for (const run of runs(ao5)) {
    ctx.beginPath();
    ctx.moveTo(run[0][0], h);
    run.forEach((p) => ctx.lineTo(...p));
    ctx.lineTo(run.at(-1)[0], h);
    ctx.fill();
  }
  const dot = (i, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x(i), y(single[i]), r, 0, 7);
    ctx.fill();
  };
  single.forEach((v, i) => { if (v !== Infinity) dot(i, 1.6, '#8f88c4'); });
  line(ao12, css('pink'), 1.3);
  line(ao5, css('accent'), 2.4);
  if (single.at(-1) !== Infinity) {
    dot(single.length - 1, 6, '#ffffff55');
    dot(single.length - 1, 3, '#fff');
  }
}

// --- the timer screen --------------------------------------------------------------------

const ollAlg = (c) => data.oll_hand === 'oh' ? c.algOH : c.alg;
const handName = () => data.oll_hand === 'oh' ? 'OH' : '2H';

// Shown until a case has two good reps, so you read it first and then recall it.
function algShown(c) {
  if (review || reveal || data.oll_alg === 'always') return true;
  if (data.oll_alg === 'hidden') return false;
  const k = data.oll_cards[c.num];
  return !k?.seen || k.box < 2;
}

function caseHistory(c) {
  const k = data.oll_cards[c.num], t = C.now();
  if (!k?.seen) return [el('div', { class: 'y' }, 'new case')];
  return [
    el('div', { class: 'dots', role: 'img', 'aria-label': `box ${k.box} of 5` }, '●'.repeat(k.box), el('i', null, '●'.repeat(5 - k.box))),
    k.best ? el('div', null, 'best ' + C.fmt(k.best)) : null,
    el('div', null, k.known ? 'known' : k.due <= t ? 'due now' : 'due in ' + C.shortTime(k.due - t)),
  ];
}

function drawHead() {
  if (!scr.oll) {
    fill($('head'),
      scr.pll && el('p', { class: 'case' }, el('span', { class: 'k' }, el('b', null, scr.pll + ' perm'), ' · yellow on top')),
      el('p', { class: 'scramble' }, el('span', { class: 'k' }, scr.text)));
    return;
  }
  const c = C.ollCase(scr.oll), pic = diagram(c);
  pic.classList.add('k');
  fill($('head'), el('div', { class: 'oll' }, pic,
    el('div', { class: 'name k' }, el('b', null, 'OLL ' + c.num), el('div', null, `${c.group} · ${handName()}`), caseHistory(c))),
  el('div', { class: 'moves' },
    algShown(c) ? el('p', { class: 'alg' }, el('span', { class: 'k' }, ollAlg(c))) : btn('show the algorithm', 'reveal', undefined, { class: 'show k' }),
    el('p', { class: 'setup' }, el('span', { class: 'k' }, 'setup ', el('i', null, c.setupText)))));
}

function message() {
  if (confirming >= 0) return [`delete your fastest solve, ${C.fmtSolve(solves()[confirming])}?`, 'r'];
  if (flash) return [flash, 'y'];
  if (pllRound) return ['PLL drill', ''];
  if (!solves().length) return ['hold anywhere, let go to start', ''];
  const on = [data.inspection && !scr.oll && 'inspection on', data.pll_practice && data.event === '333' && 'PLL practice on'];
  return [on.filter(Boolean).join(' · '), ''];
}

function actions() {
  if (review) return [btn('again', 'again', undefined, { class: 'big bad' }), btn('got it', 'good', undefined, { class: 'big good' }), btn('skip', 'pass')];
  if (confirming >= 0) return [btn('delete', 'sure', undefined, { class: 'bad' }), btn('keep it', 'keep')];
  if (undo && flash === undo.text) return [btn('undo', 'undo')];
  const s = solves().at(-1);
  if (!s || pllLast) return [];
  return [btn('+2', 'plus2', undefined, pressed(s.penalty === C.PLUS2)), btn('DNF', 'dnf', undefined, pressed(s.penalty === C.DNF)), btn('delete', 'remove')];
}

// From the first touch to the last, only the clock is on screen. The rest is
// hidden in place, so the clock doesn't move.
let wasActive = null, lastState = -1;
function drawActive() {
  let text = '0.00', color = '#fff', msg = '', tone = '';
  const t = performance.now(), waited = t - inspStart;
  if (inspecting) {
    text = waited >= 17000 ? 'DNF' : waited >= 15000 ? '+2' : String(15 - Math.floor(waited / 1000));
    if (waited >= 12000) [msg, tone] = ['12 seconds', 'r'];
    else if (waited >= 8000) [msg, tone] = ['8 seconds', 'y'];
  }
  if (st === RUNNING) text = C.fmt(Math.max(0, t - start));
  if (st === HOLDING) color = '#8b8b93';
  if (st === READY) [msg, tone] = ['release', 'g'];
  if (st === ARMED) [msg, tone] = ['release to inspect', 'y'];
  drawClock(text, color);
  if ($('msg').textContent !== msg) $('msg').textContent = msg;
  $('msg').className = tone;
  if (st !== lastState) {
    fill($('acts'), st === INSPECTING && btn('cancel', 'cancel'));
    $('acts').classList.toggle('live', st === INSPECTING);
  }
}

function drawTimer() {
  const s = pllLast ?? solves().at(-1);
  document.body.dataset.event = data.event;
  fill($('tabs'), C.EVENTS.map((e) => btn(el('span', { class: 'k' }, e.name), 'event', e.id, pressed(e.id === data.event))));
  drawHead();
  const [text, tone] = message();
  $('msg').className = tone;
  fill($('msg'), text && el('span', { class: 'k' }, text));
  $('acts').classList.remove('live');
  fill($('acts'), actions().map((b) => (b.classList.add('k'), b)));
  const cell = (name, ms) => el('span', null, name + ' ', el('i', null, C.fmt(ms)));
  fill($('stats'), stats.count > 0 && btn(el('span', { class: 'k' }, cell('ao5', stats.rows[2].cur), cell('ao12', stats.rows[3].cur), cell('best', stats.rows[0].best)), 'solves', undefined, { 'aria-label': 'All solves' }));
  const items = scr.oll ? [['known', 'known'], ['skip', 'skip'], ['cases', 'cases'], ['more', 'more']]
    : [[pllRound ? 'skip' : 'scramble', 'skip'], ['solves', 'solves'], ['background', 'scene'], ['more', 'more']];
  fill($('bar'), items.map(([label, action]) => btn(el('span', { class: 'k' }, label), action)));
  $('trend').style.visibility = stats.count > 1 ? '' : 'hidden';
  drawClock(s ? C.fmtSolve(s) : '0.00', '#fff');
  drawTrend($('trend'));
}

function keepClear(active) {
  const rects = [clockRect];
  if (active) rects.push($('msg').getBoundingClientRect(), $('acts').getBoundingClientRect());
  else for (const k of document.querySelectorAll('#timer .k')) if (k.style.visibility !== 'hidden') rects.push(...k.getClientRects());
  sky.keepClear(rects.filter((r) => r?.width));
}

function draw() {
  const active = st !== IDLE;
  document.body.classList.toggle('active', active);
  const page = view !== 'timer' && !active;
  $('page').hidden = !page;
  $('timer').inert = page;
  sky.paused = page;
  if (page) drawPage();
  else {
    if (active) drawActive();
    else drawTimer();
    if (!active || active !== wasActive || st !== lastState) keepClear(active);
  }
  const toast = page && flash;
  $('toast').hidden = !toast;
  if (toast) fill($('toast'), el('span', null, flash), undo && flash === undo.text && btn('undo', 'undo'));
  [wasActive, lastState] = [active, st];
}

// --- pages ---------------------------------------------------------------------------------

const top = (title) => el('header', null, el('h1', null, title), btn('close', 'close'));

function drawPage() {
  const page = $('page');
  if (view === 'solves') {
    fill(page, solvesPage());
    drawTrend(page.querySelector('canvas'));
  } else fill(page, view === 'cases' ? casesPage() : view === 'case' ? casePage() : morePage());
}

function solvesPage() {
  const ss = solves(), [single, , ao5, ao12] = stats.rows, list = [];
  for (let i = ss.length - 1; i >= Math.max(0, ss.length - shownSolves); i--) {
    const s = ss[i], open = arg === i + 1;
    list.push(el('li', null,
      btn([el('span', null, i + 1), el('b', { class: s.penalty === C.DNF ? 'dnf' : i === single.bestAt ? 'best' : '' }, C.fmtSolve(s)),
        el('span', null, C.fmt(ao5.roll[i])), el('span', null, C.fmt(ao12.roll[i]))].flat(), 'solve', i + 1, { class: 'row', 'aria-expanded': String(open) }),
      open && el('div', { class: 'detail' },
        el('p', { class: 'moves' }, s.scramble),
        el('p', null, new Date(s.date * 1000).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })),
        confirming === i
          ? el('div', { class: 'btns' }, el('span', { class: 'r', style: 'width:100%' }, 'delete your fastest solve?'), btn('delete', 'sure', undefined, { class: 'bad' }), btn('keep it', 'keep'))
          : el('div', { class: 'btns' }, btn('+2', 'plus2', undefined, pressed(s.penalty === C.PLUS2)), btn('DNF', 'dnf', undefined, pressed(s.penalty === C.DNF)), btn('delete', 'remove')))));
  }
  const tr = (cls, ...cells) => el('tr', { class: cls }, el('th', { scope: 'row' }, cells[0]), el('td', null, cells[1]), el('td', null, cells[2]));
  return [
    top(nameOf(data.event) + ' solves'),
    el('table', null,
      el('thead', null, el('tr', null, el('th'), el('th', null, 'now'), el('th', null, 'best'))),
      el('tbody', null, stats.rows.map((r) => tr('', r.name, C.fmt(r.cur), C.fmt(r.best))), tr('of', 'mean', C.fmt(stats.mean), 'of ' + stats.count))),
    el('canvas', { role: 'img', 'aria-label': 'Trend of recent solves' }),
    el('p', { class: 'legend' }, el('b', null, '━'), ' ao5   ', el('b', null, '━'), ' ao12'),
    ss.length ? el('div', { class: 'row', 'aria-hidden': 'true', style: 'color:var(--dim);margin-top:26px' }, el('span', null, 'solve'), el('span', null, 'time'), el('span', null, 'ao5'), el('span', null, 'ao12')) : el('p', null, 'No solves yet.'),
    el('ol', { class: 'solves' }, list),
    ss.length > shownSolves && btn('show older', 'older', undefined, { class: 'wide' }),
    scr.faces && el('h2', null, 'the scramble on the timer now'),
    scr.faces && net(scr.faces),
  ];
}

const boxClass = (k) => !k?.seen ? '' : k.box >= 4 ? 'box4' : k.box >= 2 ? 'box2' : 'box1';

function casesPage() {
  const p = C.ollProgress(data, C.now());
  return [
    top('OLL cases'),
    el('p', null, `${p.seen} of 57 seen · ${p.solid} solid · ${p.due} due`),
    C.OLL_GROUPS.map((g) => {
      const cases = C.OLL_ORDER.filter((c) => c.group === g), all = cases.every((c) => data.oll_cards[c.num]?.known);
      return [
        el('div', { class: 'group' }, el('h2', null, g), el('div', null,
          btn('only these', 'focus', g, { ...pressed(data.oll_focus === g), 'aria-label': `only drill ${g}` }),
          btn(all ? 'all known' : 'mark known', 'knownGroup', g, { ...pressed(all), 'aria-label': `mark ${g} known` }))),
        el('div', { class: 'cases' }, cases.map((c) =>
          btn([diagram(c), el('span', { class: boxClass(data.oll_cards[c.num]) }, c.num)], 'case', c.num, { 'aria-label': 'OLL ' + c.num }))),
      ];
    }).flat(),
  ];
}

function casePage() {
  const c = C.ollCase(arg), k = data.oll_cards[c.num];
  return [
    top('OLL ' + c.num),
    el('div', { class: 'one' }, diagram(c),
      el('p', { class: 'alg' }, ollAlg(c)),
      el('p', null, `${c.group} · ${handName()}`), caseHistory(c),
      el('div', { class: 'btns' }, btn('previous', 'step', -1), btn('drill this', 'drill', c.num, { class: 'main' }), btn('next', 'step', 1)),
      el('div', { class: 'btns' },
        btn(k?.known ? 'put back in the queue' : 'I know this one', 'knownCase', c.num),
        btn(data.oll_hand === 'oh' ? 'two-handed' : 'one-handed', 'hand'),
        k?.seen > 0 && btn(confirming === c.num ? 'really start over?' : 'start over', 'resetCase', c.num, { class: confirming === c.num ? 'bad' : '' }))),
  ];
}

let install = null; // Chrome's offer to install, when there is one
addEventListener('beforeinstallprompt', (e) => {
  install = e;
  if (view === 'more') draw();
});

function morePage() {
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const check = (title, note, action, on) => el('button', { type: 'button', role: 'switch', class: 'set', 'data-do': action, 'aria-checked': String(!!on) },
    el('span', null, title, el('small', null, note)), el('i', null, on ? 'on' : 'off'));
  const choice = (title, now, action, options) => [el('h2', null, title), el('div', { class: 'btns' }, options.map(([value, label]) => btn(label, action, value, pressed(value === now))))];
  return [
    top('more'),
    btn(`all ${nameOf(data.event)} solves`, 'solves', undefined, { class: 'wide' }),
    btn('all 57 OLL cases', 'cases', undefined, { class: 'wide' }),
    el('h2', null, 'timing'),
    check('15 second inspection', 'tap once to look, then hold to start', 'inspection', data.inspection),
    check('PLL after each 3x3', 'a quick last-layer drill between solves', 'pll', data.pll_practice),
    choice('OLL algorithms', data.oll_hand === 'oh' ? 'oh' : '2h', 'hand', [['2h', 'two-handed'], ['oh', 'one-handed']]),
    choice('show the algorithm', data.oll_alg ?? 'learning', 'alg', [['learning', 'while learning'], ['always', 'always'], ['hidden', 'never']]),
    el('h2', null, 'new OLL cases a day'),
    el('div', { class: 'btns', style: 'align-items:center' }, btn('−', 'perDay', -1, { 'aria-label': 'fewer' }), el('b', null, C.newLimit(data)), btn('+', 'perDay', 1, { 'aria-label': 'more' })),
    choice('background', String(sky.cur), 'pickScene', SCENES.map(([name], i) => [String(i), name])),
    !installed && el('h2', null, 'keep it on your phone'),
    !installed && (install ? btn('add to home screen', 'install', undefined, { class: 'wide' })
      : el('p', null, 'iPhone: open this page in Safari, tap Share, then Add to Home Screen. Android: open the browser menu, then Add to Home screen.')),
    el('p', null, 'It works offline. Your solves are saved on this phone only.'),
  ];
}

// --- start --------------------------------------------------------------------------------------

const sky = new Background($('sky'), data.background);
openEvent(data.event);
[view, arg] = [history.state?.view ?? 'timer', history.state?.arg ?? 0];
draw();

new ResizeObserver(() => {
  sky.resize();
  draw();
}).observe(document.body);

// Another tab saved something.
addEventListener('storage', (e) => {
  if (e.key !== KEY || st !== IDLE) return;
  data = load();
  openEvent(data.event);
  draw();
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
