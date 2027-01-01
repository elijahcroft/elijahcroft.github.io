{
const $ = id => document.getElementById(id);
const prime = PRIMES[ACTIVE], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = n => n.toLocaleString('en-US');
const RED = '#d92a14';
let digits = '', opened = null, text = '', timer = 0;

// ---- the poem ----
const row = line => { const p = document.createElement('p'); p.append(...glossed(line)); return p; };
const show = shown => { $('verse').replaceChildren(...(shown ? shown.split('\n').map(row) : [])); return fit(); };
// A small screen keeps one fixed space for the poem, so nothing moves when a new one arrives. The poem is written as large as
// that space allows: one sentence to a line if it can, or running on if not. Returns false when
// it is still too tall, and a poem of three sentences or more is better cut than made tiny.
const small = matchMedia('(max-width:800px),(max-height:480px)');
const SIZES = [[1.15], [1], [.9], [1, true], [.9, true], [.8, true]];
function fit() {
  const box = $('verse'), lines = box.children;
  if (!small.matches || !lines.length) { box.classList.remove('flow'); box.style.removeProperty('--fit'); return true; }
  for (const [size, flow = false] of SIZES) {
    box.classList.toggle('flow', flow); box.style.setProperty('--fit', size);
    if (lines[lines.length - 1].getBoundingClientRect().bottom - lines[0].getBoundingClientRect().top <= box.clientHeight + 12) return true;   // the buttons above and below have room to spare
  }
  return false;
}
// The grass begins where the poem's space ends, so words never stand in it. The sun sits on the same line.
function land() {
  const says = $('says'), level = Math.min(.95, (says.offsetTop + says.offsetHeight + 30) / $('stage').offsetHeight);
  $('stage').style.setProperty('--level', level * 100 + '%');
  if (field) field.rise(level);
  return level;
}
// The longest sentence is the one that gets its own prime.
const best = () => text.split('\n').reduce((a, b) => b.length > a.length ? b : a);
function put(verse, note) {
  clearInterval(timer); text = verse;
  if (note) $('sent').textContent = note;
  settle();
  while (!show(text) && text.includes('\n')) text = text.slice(0, text.lastIndexOf('\n'));
  $('make').disabled = false;
  $('mine').hidden = true; $('make').hidden = false;
  $('line').replaceChildren(row(best()));
  if (calm) return;
  // The words come up one after another, as if she were writing them.
  const words = [...$('verse').querySelectorAll('.w')]; let n = 0;
  for (const w of words) w.classList.add('unsaid');
  timer = setInterval(() => { if (n < words.length) words[n++].classList.remove('unsaid'); else clearInterval(timer); }, 190);
}
// ---- talking to her ----
// Her answer takes the place of the poem on the screen. Nothing typed here is sent anywhere.
let woke, slept, busy = false, asked = '';
const awake = new Promise((ok, no) => { woke = ok; slept = no; });
awake.catch(() => {});                                    // told to the visitor in talk()
async function talk(said) {
  if (busy) return;
  busy = true; asked = said; clearInterval(timer);
  document.body.className = 'talking'; $('asked').textContent = said; $('by').textContent = '';
  $('tries').hidden = true; $('again').hidden = false;
  for (const b of [$('again'), $('ask').querySelector('button')]) b.disabled = true;
  $('verse').replaceChildren(); $('sent').textContent = 'She’s writing…';
  settle(); scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' });
  try {
    const model = await awake, [word, heard, means] = HEAR.opening(said), told = HEAR.why(heard, means);
    const verse = await poem(model, word, prime.heat);
    put(verse, heard === null && !verse.includes(word) ? 'Rough translation.' : told);
    $('heard').textContent = text.split('\n').map(english).join(' ');
  } catch (err) {
    console.error(err); $('sent').textContent = 'The number did not load. Refresh the page to try again.';
  }
  busy = false; for (const b of [$('again'), $('ask').querySelector('button')]) b.disabled = false;
}
$('ask').addEventListener('submit', e => {
  e.preventDefault();
  if (busy) return;
  const said = $('word').value.trim() || 'write me a poem';   // an empty box still gets a poem
  $('word').value = '';
  if (matchMedia('(pointer: coarse)').matches) $('word').blur();   // puts the keyboard away, so the poem can be seen
  talk(said);
});
$('tries').addEventListener('click', e => { if (e.target.matches('button')) talk(e.target.textContent); });
$('again').addEventListener('click', () => talk(asked));

if (prime.code) for (const e of document.querySelectorAll('.code')) { e.hidden = false; if (e.matches('a')) e.href = prime.code; }

// ---- taking it with you ----
async function copy(button, value) {
  const label = button.textContent;
  try { await navigator.clipboard.writeText(value); button.textContent = 'Copied'; }
  catch { button.textContent = 'Copying was blocked'; }
  setTimeout(() => button.textContent = label, 1800);
}
$('digits').addEventListener('click', () => copy($('digits'), digits));

// ---- your verse as a prime ----
let mine = '', letters = '';
async function make() {
  const verseNow = text;
  $('make').hidden = true; $('mine').hidden = false; $('mine').className = 'busy'; $('minedigits').textContent = '';
  $('minenote').textContent = 'Searching…';
  const got = await primeOf(best());
  if (text !== verseNow) return;   // a new verse was asked for meanwhile
  mine = got.digits; $('mine').className = '';
  $('minenote').textContent = `The line is inside this ${fmt(mine.length)}-digit prime. Your browser found it in ${fmt(got.tried)} ${got.tried === 1 ? 'try' : 'tries'} and proved it.`;
  $('minedigits').textContent = mine;
  $('copylink').hidden = self !== top;
}
$('make').addEventListener('click', make);
$('copymine').addEventListener('click', () => copy($('copymine'), mine));
$('copylink').addEventListener('click', () => copy($('copylink'), location.href.split('#')[0] + '#' + mine));
// Only her own characters are ever shown, so a link cannot make this page say anything else.
function unseal(raw) {
  const d = raw.replace(/\D/g, ''), line = d.length < 700 ? textIn(d) : null;
  if (!line || line.length > 24 || [...line].some(c => c < ' ' || c === '~' || !letters.includes(c))) return null;
  return { line, note: proven(BigInt(d)) ? `${d.length} digits. Your browser just proved it prime.` : 'Your browser could not prove the number is prime, so a digit may have changed on the way.' };
}
const NOTHING = 'There is no poem in that number. Check that every digit came across.';
$('read').addEventListener('submit', e => {
  e.preventDefault();
  if (!letters) return;
  const got = unseal($('given').value);
  $('inside').textContent = !/\d/.test($('given').value) ? 'Paste the digits of the number first.' : got ? got.note : NOTHING;
  if (got) { const p = row(got.line); p.className = 'verse'; $('inside').prepend(p); }
});
// A link with a number in it opens on what the number holds.
function arrive() {
  let part = location.hash.slice(1);
  try { part = decodeURIComponent(part); } catch {}
  if (!/^\s*\d{8}/.test(part)) return false;
  $('read').hidden = false;
  const got = unseal(part);
  put(prime.first); clearInterval(timer); scrollTo(0, 0); $('tries').hidden = false; $('again').hidden = true; document.body.className = 'gift';
  $('by').textContent = 'Someone sent you a prime. Inside it:'; show(got ? got.line : '');
  $('sent').textContent = got ? got.note : NOTHING;
  if (!got) $('by').textContent = 'Someone sent you a number.';
  return true;
}
addEventListener('hashchange', arrive);
// "How it works" opens the two answers that explain it. The link itself does the jump, so the browser's back button undoes it.
const prove = () => { $('proof').open = $('fits').open = true; };
$('isit').addEventListener('click', prove);
// An answer that would open below the screen comes into view.
for (const d of document.querySelectorAll('#notes details')) d.querySelector('summary').addEventListener('click', () => setTimeout(() => {
  const r = d.getBoundingClientRect(), by = Math.min(r.bottom - innerHeight + 24, r.top - 24);
  if (d.open && by > 0) scrollBy({ top: by, behavior: calm ? 'instant' : 'smooth' });
}, 30));
if (location.hash === '#proof') prove();
// A link in the text to one of the answers opens it on the way there.
for (const a of document.querySelectorAll('#why a[href^="#"]')) a.addEventListener('click', () => { document.querySelector(a.hash).open = true; });

// ---- open the prime ----
let field = null;
const settle = () => { fit(); land(); };
document.fonts.ready.then(settle); new ResizeObserver(settle).observe($('hero'));
put(prime.first); $('make').disabled = true;
// A birthday brings up its own place in the number, in rows that hold still.
let last = '', places = [], at = 0;
function peek() {
  const rows = digitRows($('peek'), digits, { ends: prime.ends, lines: () => small.matches ? 4 : 5 });
  $('find').addEventListener('submit', async e => {
    e.preventDefault();
    const want = digitsWanted($('wanted').value, digits);
    if (matchMedia('(pointer: coarse)').matches) $('wanted').blur();   // puts the keyboard away, so the digits can be seen
    if (!want) { $('answer').textContent = 'Type some digits first.'; return; }
    if (want !== last) { last = want; places = everyPlace(digits, want); at = 0; } else if (places.length) at = (at + 1) % places.length;
    $('peek').hidden = !places.length;
    if (!places.length) { $('answer').textContent = `${want} is not in this number.${want.length > 4 ? ' Try fewer digits.' : ''}`; }
    else {
      while (!rows.size) await new Promise(requestAnimationFrame);   // the rows learn their size once they are on the page
      rows.ring(places[at], want.length);
      $('answer').textContent = `${want} is in here ${places.length === 1 ? 'once' : fmt(places.length) + ' times'}. This one starts at digit ${fmt(places[at] + 1)}.`;
    }
    $('more').textContent = places.length ? 'Open this place in the number' : 'See all 240,983 digits'; $('more').href = 'number/index.html' + (places.length ? '#' + want : '');
    $(places.length ? 'peek' : 'answer').scrollIntoView({ block: 'center', behavior: calm ? 'instant' : 'smooth' });
  });
}
// The poem of this minute, with the places of the year, the day and the time in the number. It keeps up with the clock while people can see it.
function minute() {
  const strips = [...$('spot').children].map(box => digitRows(box, digits, { ends: prime.ends, lines: () => 1, least: 1 })); let shown = '', near = false;
  async function turn() {
    const when = new Date(), clock = when.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s/, '\u00a0'), day = when.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }).replace(' ', '\u00a0');
    if (!near || document.hidden || day + clock === shown) return;
    shown = day + clock;
    const { places, text } = await poemAt(opened.model, digits, prime.heat, when);
    while (!strips.every(s => s.size)) await new Promise(requestAnimationFrame);
    if (shown !== day + clock) return;                          // the next minute has begun
    $('clock').textContent = `Her poem for ${day}, ${clock}`;
    places.forEach(([, at], i) => strips[i].ring(at, 4)); $('now').replaceChildren(...text.split('\n').map(row));
  }
  new IntersectionObserver(seen => { near = seen.at(-1).isIntersecting; turn(); }, { rootMargin: '40%' }).observe($('minute'));
  setInterval(turn, 1000); document.addEventListener('visibilitychange', turn);
}
// Poems she wrote earlier, one at a time.
$('next').addEventListener('click', () => { const all = [...$('wrote').children], k = all.findIndex(p => !p.className); all[k].className = 'off'; all[(k + 1) % all.length].className = ''; });
// The button opens the join page. A search started there goes on while people read this page. See seek.js.
let draw = () => {};                                    // the squares, once they are on the page
const COST = $('cost').innerHTML, yours = () => { try { return JSON.parse(localStorage.getItem('daughter-pages')) || []; } catch { return []; } };
const searching = () => { const on = window.seeking?.(); $('part').classList.toggle('busy', !!on); $('cost').innerHTML = on === 'yes' ? 'Searching. Meanwhile, <a href="story/index.html#play">watch her story</a> or <a href="#top">talk to her</a>.' : on ? 'You found one. <a href="join/index.html#new-prime">See it and sign it</a>' : yours().length ? `You found ${yours().length === 1 ? 'one' : yours().length}. <a href="join/index.html#new-prime">See your prime</a>` : COST; draw(); };
addEventListener('seeking', searching); searching();
// The book of the full-size her: one square for each page, red once somebody has found its prime. The join page reads the same list.
new IntersectionObserver(async (seen, watch) => {
  if (!seen.some(e => e.isIntersecting)) return;   // a jump down the page can bring two reports at once
  watch.disconnect();
  const PAGES = 2499, first = await FEED.read(); let list = first?.list || [], taken = first && new Set(list.map(f => f.page)), side = 0, across = 1, busy = 0;
  const canvas = $('pages');
  draw = () => {
    const own = new Set(yours().map(m => m.page));       // a find of their own counts here at once
    if (taken) {
      FEED.put($('got'), fmt(new Set([...taken, ...own]).size)); $('sofar').hidden = false;
      if (!busy) FEED.put($('latest'), FEED.latest([...list, ...yours().filter(m => m.name).map(m => ({ by: m.name, t: Date.parse(m.when) / 1000 }))]));
    }
    $('key').textContent = own.size ? 'Each square is a prime. Red ones are found. The dark one is yours.'.replace('one is', own.size > 1 ? 'ones are' : 'one is') : 'Each square is a prime. Red ones are found.';
    // 119 by 21 on a wide screen, which is 2,499. A phone gets rows of 63, like the join page.
    const W = canvas.clientWidth; across = W < 700 ? 63 : 119; const r = Math.min(3, devicePixelRatio || 1), step = Math.floor(W * r / across), gap = Math.max(1, Math.round(step * .14)), g = canvas.getContext('2d');
    canvas.width = Math.round(W * r); canvas.height = step * Math.ceil(PAGES / across); side = step / r;
    for (let k = 0; k < PAGES; k++) { g.fillStyle = own.has(k) ? '#2b0a10' : taken && taken.has(k) ? RED : '#f6cfc2'; g.fillRect(k % across * step, Math.floor(k / across) * step, step - gap, step - gap); }
  };
  new ResizeObserver(() => draw()).observe(canvas);
  // A ring opens around a square: once around the newest when the squares come into view, then around each find as it arrives.
  const ring = (k, n = 0) => FEED.ring($('book'), k % across * side, Math.floor(k / across) * side, side, n * 350);
  new IntersectionObserver((seen, w) => { if (!seen.some(e => e.isIntersecting)) return; w.disconnect(); const f = list.filter(f => f.t).sort((a, b) => b.t - a.t)[0]; if (f) ring(f.page); }, { threshold: .5 }).observe(canvas);
  FEED.watch((all, fresh) => {
    list = all; taken = new Set(all.map(f => f.page));
    const own = new Set(yours().map(m => m.page)), news = FEED.news(fresh, own);
    if (news) { clearTimeout(busy); FEED.put($('latest'), news); busy = setTimeout(() => { busy = 0; draw(); }, 9000); }
    draw(); fresh.filter(f => !own.has(f.page)).slice(0, 8).forEach((f, n) => ring(f.page, n));
  });
}, { rootMargin: '60%' }).observe($('carry'));
(async () => {
  try {
    const got = await fetch(prime.file);
    if (!got.ok) throw Error(got.status);
    digits = (await got.text()).trim();
    opened = unzipPrime(digits);
    const grass = { digits, split: prime.ends, colors: GRASS, flowers: true, still: true, horizon: land() };
    field = meadow({ canvas: $('field'), ...grass });
    if (!field) { $('field').remove(); document.documentElement.className = 'bare'; }
    peek();
    await new Promise(r => setTimeout(r, 60));   // let the meadow appear before the longer work
    opened.model = await readModel(opened, prime.reader); letters = opened.model.alphabet; woke(opened.model);
    // The page ends where it began.
    new IntersectionObserver((seen, watch) => { if (seen.some(e => e.isIntersecting)) { watch.disconnect(); meadow({ canvas: $('field2'), ...grass, horizon: .2 }); } }, { rootMargin: '50%' }).observe($('field2'));
    $('make').disabled = false; arrive(); minute();
  } catch (err) {
    console.error(err); slept(err);
    $('minute').hidden = true; $('sent').textContent = ''; $('hint').textContent = 'The number did not load. Refresh the page to try again.';
  }
})();
}
