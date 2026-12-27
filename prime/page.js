{
const $ = id => document.getElementById(id);
const prime = PRIMES[ACTIVE], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = n => n.toLocaleString('en-US');
const RED = '#d92a14';
let digits = '', opened = null, text = '', timer = 0, asked = 0;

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
  const says = $('says'), level = small.matches ? Math.min(.89, (says.offsetTop + says.offsetHeight + 26) / $('stage').offsetHeight) : .72;
  $('stage').style.setProperty('--level', level * 100 + '%');
  if (field) field.rise(level);
  return level;
}
// The longest sentence is the one that gets its own prime.
const best = () => text.split('\n').reduce((a, b) => b.length > a.length ? b : a);
function put(verse, aloud, note = ROUGH) {
  clearInterval(timer); text = verse;
  while (!show(text) && text.includes('\n')) text = text.slice(0, text.lastIndexOf('\n'));
  $('make').disabled = false;
  document.body.className = ''; $('by').textContent = ''; $('sent').textContent = note; $('mine').hidden = true; $('make').hidden = false;
  $('line').replaceChildren(row(best()));
  if (aloud) $('heard').textContent = text.split('\n').map(english).join(' ');
  if (calm) return;
  // The words come up one after another, as if she were writing them.
  const words = [...$('verse').querySelectorAll('.w')]; let n = 0;
  for (const w of words) w.classList.add('unsaid');
  timer = setInterval(() => { if (n < words.length) words[n++].classList.remove('unsaid'); else clearInterval(timer); }, 190);
}
let early = null;   // a word pressed before she was awake
const ROUGH = 'Rough translation.';
const chips = [...$('ask').querySelectorAll('button')];
async function write(word, note = '') {
  for (const b of chips) if (b.dataset.word) b.setAttribute('aria-pressed', b.dataset.word === word);
  if (!opened || !opened.model) { early = [word, note]; $('sent').textContent = 'She’s waking up.'; return; }
  const mine = ++asked;
  if (small.matches && $('verse').getBoundingClientRect().top < 0) $('says').scrollIntoView({ behavior: calm ? 'instant' : 'smooth' });   // the poem is above the words, and may have scrolled away
  clearInterval(timer); document.body.className = ''; $('by').textContent = ''; $('sent').textContent = note; show(word); $('make').disabled = true;
  const verse = await poem(opened.model, word, prime.heat, small.matches || innerHeight > 700 ? 4 : 3);
  if (mine === asked) put(verse, true, note);
}
$('ask').addEventListener('click', e => { if (e.target.dataset.word) write(e.target.dataset.word, ROUGH); });
// The last button turns into a box for any word. English is looked up in the same small dictionary, backwards.
const typing = on => { $('ask').classList.toggle('typing', on); $('typed').hidden = !on; };
$('other').addEventListener('click', () => { typing(true); $('word').focus(); });
$('word').addEventListener('blur', () => { if (!$('word').value) typing(false); });
// Once a word has been answered, a tap selects it, so the next word replaces it.
let answered = false;
for (const on of ['focus', 'click']) $('word').addEventListener(on, () => { if (answered) setTimeout(() => $('word').select()); });
$('word').addEventListener('input', () => { answered = false; $('word').placeholder = 'Any word'; });
$('typed').addEventListener('submit', e => {
  e.preventDefault();
  const said = $('word').value.trim(), word = said && herWord(said);
  if (!said) return;
  answered = true;
  if (matchMedia('(pointer: coarse)').matches) $('word').blur();
  if (word) { write(word, ROUGH); return; }
  // She knows 383 characters. For anything else she writes from the nearest word she has, and says so.
  const [hers, means, guess] = nearWord(said);
  write(hers, `She never learned “${said}”${guess ? ', so here is' : '. Her nearest word is'} “${means}”.`);
});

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
  $('minenote').textContent = 'Looking…';
  const got = await primeOf(best());
  if (text !== verseNow) return;   // a new verse was asked for meanwhile
  mine = got.digits; $('mine').className = '';
  $('minenote').textContent = `The line is inside this ${fmt(mine.length)}-digit prime. Your browser found it in ${fmt(got.tried)} ${got.tried === 1 ? 'try' : 'tries'} and proved it. Is this number yours now?`;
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
  asked++; put(prime.first); clearInterval(timer); scrollTo(0, 0); document.body.className = 'gift';
  $('by').textContent = 'Someone sent you a prime. Inside it:'; show(got ? got.line : '');
  $('sent').textContent = got ? got.note : NOTHING;
  if (!got) $('by').textContent = 'Someone sent you a number.';
  return true;
}
addEventListener('hashchange', arrive);
// "Is it real?" answers in two sentences on the spot. From there the proof is one press away, with the two answers that show it open.
const prove = () => { $('real').close(); $('proof').open = $('fits').open = true; };
$('isit').addEventListener('click', e => { e.preventDefault(); $('real').showModal(); });
$('shut').addEventListener('click', () => $('real').close());
$('real').addEventListener('click', e => { if (e.target === $('real')) $('real').close(); });   // a press beside it
$('real').querySelector('[href="#proof"]').addEventListener('click', prove);   // the link itself does the jump, so the browser's back button undoes it
// An answer that would open below the screen comes into view.
for (const d of document.querySelectorAll('#notes details')) d.querySelector('summary').addEventListener('click', () => setTimeout(() => {
  const r = d.getBoundingClientRect(), by = Math.min(r.bottom - innerHeight + 24, r.top - 24);
  if (d.open && by > 0) scrollBy({ top: by, behavior: calm ? 'instant' : 'smooth' });
}, 30));
if (location.hash === '#proof') prove();
// A link in the text to one of the answers opens it on the way there.
for (const a of document.querySelectorAll('.found a[href^="#"]')) a.addEventListener('click', () => { document.querySelector(a.hash).open = true; });

// ---- open the prime ----
let field = null;
const settle = () => { fit(); land(); };
document.fonts.ready.then(settle); new ResizeObserver(settle).observe($('hero'));
put(prime.first); $('make').disabled = true;
// Below the meadow, the first digits, in rows that hold still. A birthday brings up its own place in the number instead.
let last = '', places = [], at = 0;
function peek() {
  const rows = digitRows($('peek'), digits, { ends: prime.ends, lines: () => small.matches ? 6 : 5 });
  $('find').addEventListener('submit', e => {
    e.preventDefault();
    const want = digitsWanted($('wanted').value, digits);
    if (matchMedia('(pointer: coarse)').matches) $('wanted').blur();   // puts the keyboard away, so the digits can be seen
    if (!want) { $('answer').textContent = 'Type some digits first.'; return; }
    if (want !== last) { last = want; places = everyPlace(digits, want); at = 0; } else if (places.length) at = (at + 1) % places.length;
    if (!places.length) { rows.show(0); $('answer').textContent = `${want} is not in this number.${want.length > 4 ? ' Try fewer digits.' : ''}`; }
    else {
      rows.ring(places[at], want.length);
      $('answer').textContent = `${want} is in here ${places.length === 1 ? 'once' : fmt(places.length) + ' times'}. This one starts at digit ${fmt(places[at] + 1)}.`;
    }
    $('begins').textContent = places.length ? 'There it is.' : 'This is how hers begins.';
    $('more').textContent = places.length ? 'Send it to someone' : 'See all 240,983 digits'; $('more').href = 'number/index.html' + (places.length ? '#' + want : '');
    $('peek').scrollIntoView({ block: 'center', behavior: calm ? 'instant' : 'smooth' });
  });
}
// The book of the full-size her: one square for each page, red once somebody has found its prime. The join page reads the same list.
new IntersectionObserver(async ([e], watch) => {
  if (!e.isIntersecting) return;
  watch.disconnect();
  let taken = null; const PAGES = 2499;
  for (const at of [JOIN.results, 'join/found.json']) try { const got = await fetch(at); if (got.ok) { const list = await got.json(); taken = new Set((Array.isArray(list) ? list : list.pages || []).map(f => f.page)); break; } } catch {}
  if (taken) $('free').textContent = (PAGES - taken.size).toLocaleString('en-US');
  const canvas = $('pages');
  new ResizeObserver(() => {
    // 119 by 21 on a wide screen, which is 2,499. A phone gets rows of 63, like the join page.
    const W = canvas.clientWidth, across = W < 700 ? 63 : 119, r = Math.min(3, devicePixelRatio || 1), step = Math.floor(W * r / across), gap = Math.max(1, Math.round(step * .14)), g = canvas.getContext('2d');
    canvas.width = Math.round(W * r); canvas.height = step * Math.ceil(PAGES / across); const left = Math.round((canvas.width - step * across + gap) / 2);
    for (let k = 0; k < PAGES; k++) { g.fillStyle = taken && taken.has(k) ? RED : '#f6cfc2'; g.fillRect(left + k % across * step, Math.floor(k / across) * step, step - gap, step - gap); }
  }).observe(canvas);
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
    opened.model = await readModel(opened, prime.reader); letters = opened.model.alphabet;
    // The page ends where it began.
    new IntersectionObserver(([e], watch) => { if (e.isIntersecting) { watch.disconnect(); meadow({ canvas: $('field2'), ...grass, horizon: .2 }); } }, { rootMargin: '50%' }).observe($('field2'));
    $('make').disabled = false; if (!arrive() && early) write(...early);
  } catch (err) {
    console.error(err);
    $('sent').textContent = ''; $('hint').textContent = 'The number did not load. Refresh the page to try again.';
  }
})();
}
