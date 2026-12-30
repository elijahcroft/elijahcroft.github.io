// Her story, scene by scene, in the front page's meadow. Scrolling moves through it, or the page scrolls itself while it plays.
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)'), prime = PRIMES[ACTIVE], TRIES = prime.tries;
const digits = fetch('../' + prime.file).then(r => { if (!r.ok) throw Error(r.status); return r.text(); }).then(t => t.trim());
let halt, hush, tops = [], ends = [], reach = [];
{
const fmt = n => n.toLocaleString('en-US'), clamp = t => Math.max(0, Math.min(1, t)), part = (p, a, b) => clamp((p - a) / (b - a));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, list = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const rgb = h => [16, 8, 0].map(s => (parseInt(h.slice(1), 16) >> s & 255) / 255);
const sky = storySky($('sky')), flowers = storyFlowers($('flowers'), '月夜夢愛花雪風雨春秋我你名字聲聽見來歸歌詩心手影光水火星明今昨年歲人家等想念記得');

// ---- the sky: its top, its middle, and the horizon ----
const C = Object.fromEntries(Object.entries({
  day: ['#ffb7a3', '#ffddd1', '#fff1ea'],
  ink: ['#2b0a10', '#3d0c11', '#7d1206'],
  dusk: ['#2b0a10', '#4a0e11', '#97200f'],
  evening: ['#4a0d10', '#8a1b0e', '#cf4128'],
  late: ['#6b1009', '#a02310', '#e2654c'],
  moonlit: ['#2b0a10', '#4f0f11', '#8f1d0f'],
  dark: ['#1f070c', '#2b0a10', '#4a0d10'],
  stars: ['#1f070c', '#2f0b10', '#651209'],
  sunrise: ['#4a0d10', '#841a0d', '#ea6545'],
}).map(([k, v]) => [k, v.map(rgb)]));
const RED_SKY = ['#8f1d0f', '#c93a22', '#ff8a6c'].map(rgb), GROUND = rgb('#c23a22'), WHITE = [1, 1, 1], PEACH = rgb('#ffb7a3');

// ---- where things stand, for a wide window and for a tall one ----
let W = 1, H = 1, low = 1, tall = false, words = 0;                // words: how far down this scene's text reaches, in a tall window
const level = () => tall ? .76 : .68;
// The sun, exactly where the front page has it.
const SUN = () => { const r = Math.min(W * .31, H * .17); return tall ? [W * .5, H * level() - r * .72, r] : [W * .76, H * .56, Math.min(H * .15, W * .17)]; };
// In the last scene it stands larger, so that her whole poem is written on it.
const NEAR = () => { const [x] = SUN(), r = tall ? Math.min(W * .42, H * .2) : Math.min(H * .27, W * .17); return [x, H * level() - r * .72, r]; };
const SET = () => { const [x, , r] = SUN(); return [x, H * level() + r * 1.3, r]; };                      // below the horizon
// Something that has to stay clear of the words above it. On a short phone it sinks behind the grass first, then shrinks.
function hang(x, y, r, tr) {
  if (!tall) return [W * x, H * y, Math.min(H * r, W * r * .7)];
  const top = words + 18, floor = H * level(), R = Math.max(54, Math.min(W * tr, H * tr * .5, (floor - top) / 1.35));
  return [W * .5, Math.max(top + R, floor - R * 1.12), R];
}
const DISC = () => hang(.75, .345, .285, .40), MOON = () => hang(.75, .33, .23, .34);
// The seventeen stand in a ring in the grass, and she stands in the middle.
const RING = () => tall ? [W * .5, Math.max(H * .80, Math.min(H * .851, low - 88 - H * .05)), Math.min(W * .40, 300), H * .045] : [W * .745, H * .835, Math.min(W * .208, H * .42), H * .098];

const base = { show: 1, halo: 0, disc: 0, hub: 1, read: 0, bars: 0, moon: 0, stars: 0, dark: 0, glow: WHITE, open: 0, all: 0, her: 0, big: 0, rise: 0, gather: 0, night: 0, lit: 0, zoom: 0, light: 0 };
const OPEN = 18, HALF = .6;      // while people try her, and while I look for her number, she is half open and the only one lit
// Each scene gives the picture for p, how far through it we are, from 0 to 1.
const SCENES = {
  cover: () => ({ sky: C.day, sun: SUN(), halo: 1 }),
  poems: p => ({ sky: C.evening, sun: SET(), show: 0, dark: .23, all: 1, open: OPEN * part(p, 0, .5), rise: part(p, .15, .8) }),
  daughter: p => ({ sky: C.late, sun: SET(), show: 0, dark: .13, all: 1, open: OPEN, rise: 1, gather: part(p, .1, .8), big: smooth(p * 1.4) }),
  born: p => ({ sky: C.day, sun: SUN(), halo: 1, all: 1, open: OPEN, big: 1 + .25 * smooth(p * 1.6), her: part(p, 0, .45), rise: .6 * (1 - part(p, 0, .4)), gather: 1 }),
  gift: () => ({ sky: C.moonlit, sun: MOON(), moon: 1, dark: .58, all: 1, open: OPEN, big: 1.25, her: 1, night: .45 }),
  pause: p => ({ sky: C.dark, sun: SET(), show: 0, moon: 1, dark: .86, all: 1, open: OPEN * (1 - part(p, .02, .72)), big: 1.25, her: 1 - (1 - HALF) * part(p, .3, .8), night: .8, lit: part(p, .3, .8) }),   // the seventeen close, and she is left alone
  file: p => ({ sky: C.ink, sun: MOON(), moon: 1, hub: 0, disc: smooth(part(p, .02, .6)), dark: .65, all: 1, big: 1.25, her: HALF, night: .8, lit: 1 }),   // the moon again, and its face turns into digits
  tries: p => ({ sky: C.stars, sun: SET(), show: 0, moon: 1, hub: 0, disc: 1, dark: .91, all: 1 - .55 * p, big: 1.25, her: HALF, night: 1, lit: 1, light: 1, stars: 40 + (TRIES - 41) * part(p, 0, .5) ** 1.6 }),
  prime: p => ({ sky: C.sunrise, sun: list(SET(), SUN(), smooth(p * 1.5)), halo: smooth(p * 1.5), glow: PEACH, dark: .3 * (1 - part(p, .1, .7)), big: 1.25 + .45 * smooth(p * 1.6), her: HALF + (1 - HALF) * part(p, .2, .7), night: .25 * (1 - p), lit: 1 - part(p, 0, .5), stars: TRIES - 1, light: 1 - smooth(p * 1.6) }),
  digits: () => ({ sky: C.day, sun: SUN(), halo: 1, zoom: 1, her: 1 }),
  speaks: () => ({ sky: C.day, sun: SUN(), halo: 1, big: 1.5, her: 1 }),
  again: p => ({ sky: C.day, sun: DISC(), halo: 1, disc: 1, bars: 1 - part(p, .4, .6), read: part(p, .48, .76), big: 1.7, her: 1 }),
  why: () => ({ sky: C.day, sun: SUN(), halo: 1, big: 1.7, her: 1 }),
  was: () => ({ sky: C.day, sun: SUN(), halo: 1, big: 1.7, her: 1 }),
  ask: () => ({ sky: C.day, sun: NEAR(), halo: 1, big: 1.5, her: 1 }),
};
const names = Object.keys(SCENES), steps = names.map($), holds = steps.map(s => s.firstElementChild);
const scene = (i, p) => { words = reach[i]; return { ...base, ...SCENES[names[i]](p) }; };

let fitted = '';
function measure() {
  // A phone changes the window's height whenever its address bar comes or goes. H is the height without the bar and low the height
  // with it, so neither changes then, and nothing is drawn again unless the picture's own size has changed.
  W = $('picture').clientWidth; H = $('picture').clientHeight; low = holds[0].offsetHeight; tall = W <= 800 || W <= H;
  const y = scrollY; tops = steps.map(s => s.getBoundingClientRect().top + y); ends = steps.map((s, i) => tops[i] + s.offsetHeight - H);
  reach = steps.map(s => { const e = s.querySelector('.say').lastElementChild; return e.offsetTop + e.offsetHeight; });
  const root = document.documentElement.style, [x] = SUN();
  root.setProperty('--sunx', x + 'px'); root.setProperty('--clear', reach[names.indexOf('digits')] + 'px');
  const size = [W, H, devicePixelRatio].join();
  if (size !== fitted) { fitted = size; sky.fit(); flowers.fit(); shade(); if (field) field.rise(level()); }
}
// Night in the meadow is a dark red laid over the grass, up to the horizon, whose edge rolls exactly as the meadow's does.
function shade() {
  const c = $('dark'), g = c.getContext('2d'), k = Math.min(devicePixelRatio || 1, 2), y = H * level(); c.width = Math.round(W * k); c.height = Math.round(H * k); g.scale(k, k);
  const tint = g.createLinearGradient(0, y, 0, H); tint.addColorStop(0, '#7a2218'); tint.addColorStop(1, '#5a130e'); g.fillStyle = tint;
  // Its edge is soft, because the farthest flowers stand a little above the horizon.
  for (let n = 1; n <= 12; n++) {
    const rise = .044 - .022 * n / 12; g.globalAlpha = 1 / (13 - n); g.beginPath(); g.moveTo(0, H);
    for (let i = 0; i <= 80; i++) { const u = i / 80; g.lineTo(u * W, y + (Math.sin(u * 5 + 1) + .5 * Math.sin(u * 11)) * H * .016 - H * rise); }
    g.lineTo(W, H); g.fill();
  }
}
// The picture for a scroll position: a scene, or the way from one scene to the next.
function pictureAt(y) {
  let i = 0; while (i < names.length - 1 && y >= tops[i + 1]) i++;
  const p = part(y, tops[i], Math.max(tops[i] + 1, ends[i])), a = scene(i, p);
  if (y <= ends[i] || i === names.length - 1) return { ...a, i, p };
  const b = scene(i + 1, 0), t = part(y, ends[i], tops[i + 1]), e = smooth(t), out = { i: t > .5 ? i + 1 : i, p: t > .5 ? 0 : 1 };
  for (const k in base) out[k] = k === 'glow' ? list(a.glow, b.glow, e) : lerp(a[k], b[k], e);
  // Between day and night the sky goes red, not grey.
  const far = Math.abs(a.sky[1][1] - b.sky[1][1]), red = 4 * e * (1 - e) * Math.min(1, far * 1.4);
  out.sky = a.sky.map((c, n) => list(list(c, b.sky[n], e), RED_SKY[n], red)); out.sun = list(a.sun, b.sun, e); out.zoom = lerp(a.zoom, b.zoom, t);
  if (a.zoom < b.zoom) out.big = a.big * (1 - smooth(t * 5));                            // she steps aside before the meadow folds
  if (a.zoom > b.zoom) { out.big = b.big * smooth(t * 5 - 4); out.melt = true; }
  if (!a.show || !b.show) out.show = 1;                                                 // it rises and sets; it does not fade
  if (a.zoom < b.zoom) { out.sky = a.sky; out.show = 1 - smooth(t * 3.4); }              // nothing white may glint between the falling blades
  return out;
}

// ---- the meadow, and the wall of digits it folds into ----
// On the way in, every blade lies down and becomes a digit. On the way out the digits melt into the meadow, because a quarter of a
// million blades standing up against a pale sky look like a television with no signal.
let field = null, wall = null, posed = -1, target = 0;
function land(s) {
  const canvas = $('field'), grain = $('grain'), z = s.zoom, melt = s.melt && z < 1, fold = melt ? 0 : smooth(part(z, 0, .62)), over = melt || !field ? smooth(part(z, .3, .85)) : fold < 1 ? 0 : 1;
  $('mist').style.opacity = smooth(part(z, .12, .34)); $('dark').style.opacity = z > 0 ? s.dark * (1 - smooth(z * 4)) : s.dark;
  if (!wall) return;
  if (z !== posed) { posed = z; wall.pose(target, smooth(part(z, .04, 1)), tall ? 34 : 46, tall ? [.5, .72] : [.74, .5]); }
  if (field) {
    if (fold < 1) field.fold(fold, wall.view());         // once it lies flat, the wall of digits takes over and the meadow rests
    canvas.style.visibility = fold < 1 ? '' : 'hidden';
  }
  grain.style.visibility = over > 0 ? '' : 'hidden'; grain.style.opacity = over;
}
// Lines that come in after the rest of their scene. Eyes go to the biggest line first, so a small one that has to be read before it gets
// a moment alone. The two numbers say when, from 0 to 1 through the scene.
const late = [...document.querySelectorAll('[data-late]')].map(e => { const [from, to] = e.dataset.late.split(' ').map(Number); return { e, from, to, i: steps.indexOf(e.closest('section')) }; });
let seen = true, drawn = -1, flying = false;
// Her flower closes when one of her digits is wrong, and opens again when it is put back.
let awake = 1, wake = 1, last = 0;
hush = on => { music.hush(on); wake = on ? 0 : 1; if (calm.matches) { awake = wake; drawn = -1; } };
function paint(time) {
  const s = pictureAt(scrollY), quiet = tall ? [1.1, reach[names.indexOf('tries')] / H + .06] : [.5, 1.1];
  land(s);
  if (s.zoom < .98) sky.draw({ ...s, ground: GROUND, hz: level(), quiet });
  late.forEach(({ e, i, from, to }) => { e.style.opacity = calm.matches || i < s.i ? 1 : i > s.i ? 0 : smooth(part(s.p, from, to)); });
  flowers.draw({ ...s, her: s.her * awake, ring: RING(), roof: tall ? Math.max(...['poems', 'daughter', 'born'].map(n => reach[names.indexOf(n)])) + 14 : 0 }, time); flying = s.rise > .01;
  if (names[s.i] === 'file') typing(s.p);
  if (names[s.i] === 'tries') $('count').textContent = `${fmt(s.stars > TRIES - 1.5 ? TRIES : Math.max(1, Math.round(s.stars)))} tries`;
}

// ---- the clock ----
// Everything holds still unless the story moves, so nothing can flicker. Only the poems drift by themselves.
function tick(ms) {
  requestAnimationFrame(tick);
  if (!seen || document.hidden) return;
  if (awake !== wake) { const by = Math.min(50, ms - last) / 1100; awake = wake > awake ? Math.min(1, awake + by) : Math.max(0, awake - by); drawn = -1; }
  last = ms;
  if (drawn === scrollY && (calm.matches || !flying)) return;
  drawn = scrollY; paint(calm.matches ? 8 : ms / 1000);
}

// ---- playing by itself ----
// The piano piece is written to these seconds. Whoever changes them has to play it again: story-music/ in the project's files.
// Seconds to stay on each scene once it has arrived. The words need about a second, and another for every 3.3 of them.
const STAY = { cover: .1, poems: 6, daughter: 6.2, born: 4.2, gift: 6.2, pause: 4, file: 10.8, tries: 9, prime: 8.2, digits: 2.7, speaks: 5, again: 9, why: 9.7, was: 3.6 };
// All of it, the music too, runs a little faster than these seconds, and twice as fast again while somebody holds the screen or has pressed 2×.
const PACE = 1.15, FAST = 2;
let held = false, doubled = false;
const rate = () => PACE * (held || doubled ? FAST : 1);
const pace = () => { music.speed(rate()); $('fast').setAttribute('aria-pressed', doubled); $('speed').hidden = !(held && playing); };
const GO = 1.35, ZOOM = 3.6;                               // seconds to travel to the next scene; the fall into the digits takes longer
let playing = 0;
// The second of the piece at which each scene arrives. The cover ends at its fourth.
const LEAD = 4, HEARD = names.map((n, i) => { let t = LEAD; for (let k = 1; k <= i; k++) t += (names[k] === 'digits' || names[k - 1] === 'digits' ? ZOOM : GO) + (k < i ? STAY[names[k]] : 0); return i ? t : LEAD - STAY.cover; });
// Phones dim and lock after half a minute without a touch, which is long before the story ends. So while it plays, it asks to stay lit.
let lamp = null;
const lit = async on => {
  try {
    if (!on) { const l = lamp; lamp = null; await l?.release(); }
    else if (!lamp && navigator.wakeLock) { const l = await navigator.wakeLock.request('screen'); if (playing) lamp = l; else await l.release(); }
  } catch { }                                              // not allowed here, or the battery is low
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && playing) { lamp = null; lit(true); } });
const label = () => { document.body.classList.toggle('playing', !!playing); $('play').textContent = playing ? 'Pause' : 'Keep playing'; $('play').setAttribute('aria-label', playing ? 'Pause the story' : 'Keep playing the story'); };
const stop = () => { if (playing) { cancelAnimationFrame(playing); playing = 0; lit(false); document.body.classList.remove('straight'); label(); pace(); around(); drawn = -1; } };
halt = () => { if (playing) { stop(); music.drift(); } };
// Plays on from here. With a scene to skip to, it hurries there first, and stops there if nothing was playing.
function play(skip) {
  const on = !skip || playing; stop(); if (on) music.wake();
  const path = [];                                      // stretches of scrolling: from, to, seconds, eased or steady, and where the music is by then
  let y = scrollY, i = names.length - 1; while (i && y < tops[i] - 2) i--;
  if (skip && i < names.length - 1) { const s = names[++i] === 'digits' ? 2 : .9; path.push([y, tops[i], s, true, HEARD[i] - s]); y = tops[i]; }
  else if (y > ends.at(-1) - 4) { y = 0; i = 0; scrollTo({ top: 0, behavior: 'instant' }); }
  for (; on && i < names.length - 1; i++) {
    if (y < ends[i]) { const s = STAY[names[i]] * (ends[i] - y) / Math.max(1, ends[i] - tops[i]); path.push([y, ends[i], s, false, (i ? HEARD[i] + STAY[names[i]] : LEAD) - s]); y = ends[i]; }
    const s = names[i + 1] === 'digits' || names[i] === 'digits' ? ZOOM : GO; path.push([y, tops[i + 1], s, true, HEARD[i + 1] - s]); y = tops[i + 1];
  }
  let clock = 0, begun = 0, n = 0, before = 0;           // the clock counts the story's own seconds, however fast they go by
  const step = ms => {
    if (before) clock += (ms - before > 1000 ? 100 : ms - before) / 1000 * rate(); before = ms;          // whoever looks away misses nothing
    const [a, b, s, eased, heard] = path[n], t = Math.min(1, (clock - begun) / Math.max(.01, s));
    scrollTo({ top: a + (b - a) * (eased ? smooth(t) : t), behavior: 'instant' });
    if (on) music.film(heard + t * s);
    if (t === 1) { begun += s; if (++n === path.length) { playing = 0; lit(false); label(); held = doubled = false; pace(); if (on) { music.drift(); dispatchEvent(new Event('storyend')); } return; } }
    playing = requestAnimationFrame(step);
  };
  playing = requestAnimationFrame(step); label(); pace(); lit(true); if (on) hint();
}
$('start').addEventListener('click', () => { music.wake(true); play(); });
$('skip').addEventListener('click', () => { if (playing) music.wake(true); play(true); });
$('play').addEventListener('click', () => { if (playing) { stop(); music.rest(); } else { music.wake(true); play(); } });
// A small tap in the hand as double speed begins. iPhones have no vibrate(), but some of them tap when a switch is flipped, so there a
// hidden one is.
function buzz() {
  try {
    if (navigator.vibrate) { navigator.vibrate(12); return; }
    if (!matchMedia('(pointer:coarse)').matches) return;
    const l = document.createElement('label'), s = document.createElement('input');
    s.type = 'checkbox'; s.setAttribute('switch', ''); l.style.display = 'none'; l.append(s); document.head.append(l); l.click(); l.remove();
  } catch { }
}
$('fast').addEventListener('click', () => { doubled = !doubled; if (doubled) buzz(); pace(); });
// Hold the picture for double speed, as in a video app, and let go for the usual one. A finger that moves before the hold has begun is
// scrolling, which stops the story as it always has; once it has begun, the finger may wander.
let press = 0, from = null;
const let_go = () => { clearTimeout(press); press = 0; from = null; if (held) { held = false; pace(); } };
addEventListener('pointerdown', e => {
  let_go();
  if (!playing || !e.isPrimary || e.button || e.target.closest('a,button,input,label')) return;
  from = [e.clientX, e.clientY]; press = setTimeout(() => { if (playing) { held = true; $('hint').hidden = true; if (!doubled) buzz(); pace(); } }, 260);
});
addEventListener('pointermove', e => { if (from && !held && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) let_go(); });
for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, let_go);
addEventListener('contextmenu', e => { if (from) e.preventDefault(); });      // a long press would open a menu
addEventListener('touchmove', e => { if (held) { if (e.cancelable) e.preventDefault(); } else if (!from) halt(); }, { passive: false });
addEventListener('wheel', halt, { passive: true });
// Said once, the first time it plays.
let told = false;
function hint() {
  if (told) return;
  told = true; setTimeout(() => { if (playing && !held) { $('hint').hidden = false; setTimeout(() => { $('hint').hidden = true; }, 4200); } }, 2600);
}
addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End| |Spacebar|Tab)/.test(e.key) && e.target.tagName !== 'INPUT' && !$('bar').contains(e.target)) halt(); });
$('word').addEventListener('pointerdown', halt); $('word').addEventListener('focus', halt);
document.querySelector('.cta a').addEventListener('click', e => { e.preventDefault(); halt(); scrollTo({ top: tops[1], behavior: calm.matches ? 'instant' : 'smooth' }); });

// How far off a scene is, in screens, while its words fade in and while they fade out. The long fall into the digits and the climb back
// are never without words, because people take a silent screen for a broken one.
const ARRIVE = { digits: [.6, .82], speaks: [.1, .4] }, LEAVE = { prime: [.02, .22], digits: [.24, .62] };
function around() {
  const y = scrollY;
  // Words come and go in their own place, so they never cross the picture.
  holds.forEach((h, i) => {
    const wait = (tops[i] - y) / H, gone = (y - ends[i]) / H, last = i === names.length - 1, [from, to] = ARRIVE[names[i]] || [.1, .55], [stay, off] = LEAVE[names[i]] || [.02, .42];
    const o = wait > 0 && i ? 1 - smooth(part(wait, from, to)) : gone > 0 && !last ? 1 - smooth(part(gone, stay, off)) : 1;
    h.style.opacity = o; h.style.visibility = o > .01 ? '' : 'hidden';
    h.style.transform = wait > 0 && o > .01 ? `translateY(${wait * .06 * H}px)` : '';
    if (last) h.classList.toggle('leaves', y > (tops[i] + ends[i]) / 2);
  });
  $('home').style.visibility = y > ends.at(-1) + 8 ? 'hidden' : '';
  $('far').style.transform = `scaleX(${Math.min(1, y / tops.at(-1))})`;          // how much of the story has gone by
  $('play').hidden = $('skip').hidden = $('fast').hidden = y < innerHeight * .5 && !(playing && document.body.classList.contains('straight')) || y > tops.at(-1) - 4;
  if ($('play').hidden || !playing) $('fast').hidden = $('hint').hidden = true;
  $('music').hidden = $('play').hidden && y < innerHeight * .5;
  seen = $('end').getBoundingClientRect().top > 0;
}
addEventListener('scroll', around, { passive: true });
addEventListener('resize', () => { measure(); around(); drawn = posed = -1; });

// ---- anything you type is a number ----
// While the story plays, the word types itself, so nobody is asked for something there is no time to do. A click hands it over.
const WORD = $('word').value; let theirs = false;
function number() {
  const text = $('word').value; let n = 0n;
  for (const b of new TextEncoder().encode(text)) n = n << 8n | BigInt(b);
  const out = text ? n.toLocaleString('en-US') : '';
  $('asnumber').textContent = out.length > 60 ? out.slice(0, 57) + '…' : out;
}
function typing(p) {
  if (theirs) return;
  const now = playing ? WORD.slice(0, Math.max(1, Math.ceil(part(p, .58, .78) * WORD.length))) : WORD;
  if ($('word').value !== now) { $('word').value = now; number(); }
}
$('word').addEventListener('input', () => { theirs = true; number(); });

// ---- begin ----
if (prime.code) for (const a of document.querySelectorAll('.code')) { a.hidden = false; a.href = prime.code; }
label(); measure(); around();
digits.then(d => {
  wall = digitWall({ canvas: $('grain'), colors: { live: WALL, rest: WALLREST, petal: PETAL, bud: '#c4240f', dim: '#2b0a10b3', mark: '#ffffff', dark: '#2b0a10', light: '#fff1ea' } });
  wall.show(d, prime.ends); target = wall.middle(prime.spot);
  field = meadow({ canvas: $('field'), digits: d, split: prime.ends, colors: GRASS, flowers: true, horizon: level() });
  if (!field) $('field').remove();
  drawn = -1;
  addEventListener('resize', () => { target = wall.middle(prime.spot); });
}).catch(console.error);
// The canvases use fonts that nothing else on the page may have asked for yet.
Promise.all(['400 20px "Spline Sans Mono"', '400 20px "Old Standard TT"', '700 20px "Old Standard TT"'].map(f => document.fonts.load(f)).concat(document.fonts.load('20px "LXGW WenKai TC"', '月'))).then(() => { sky.again(); flowers.again(); posed = drawn = -1; });
sky.ready.then(() => { drawn = -1; }); document.fonts.ready.then(() => { measure(); around(); drawn = -1; });
requestAnimationFrame(tick);
// A link that ends in #play has already been a "play" button, so the cover shows no second one: the title stays for a moment and
// the story goes. Whoever comes back to this page finds it paused where they left it.
const back = (performance.getEntriesByType('navigation')[0] || {}).type === 'back_forward';
if (location.hash === '#play' && !calm.matches && !back) {
  document.body.classList.add('straight'); STAY.cover = 3.6;
  Promise.race([digits, new Promise(r => setTimeout(r, 4000))]).catch(() => {}).then(() => setTimeout(() => { if (scrollY < 4) play(); else document.body.classList.remove('straight'); around(); }, 500));
}
// A link to a scene plays on from it, because some of a scene's lines only come in as it goes by. Loading the page again does not.
const picked = names.indexOf(location.hash.slice(1)), fresh = (performance.getEntriesByType('navigation')[0] || {}).type === 'navigate';
if (picked > 0 && fresh && !calm.matches)
  Promise.race([digits, new Promise(r => setTimeout(r, 4000))]).catch(() => {}).then(() => setTimeout(() => { if (!playing && Math.abs(scrollY - tops[picked]) < 4) play(); }, 500));
addEventListener('pagehide', () => { stop(); music.rest(); });
digits.then(() => setTimeout(music.fetch, 1200)).catch(() => {});
// For taking still pictures of a scene.
window.film = { names, paint, measure, around, get tops() { return tops; }, get ends() { return ends; }, get playing() { return !!playing; }, get ready() { return !!wall; } };
}
