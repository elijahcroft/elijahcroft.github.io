{
const $ = id => document.getElementById(id);
const prime = PRIMES[ACTIVE], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = n => n.toLocaleString('en-US');
const RED = '#d92a14', INK = '#2b0a10', SKY = ['#ffb7a3', '#fff1ea'];
let digits = '', opened = null, text = '', timer = 0, asked = 0;

// ---- the poem ----
const row = line => { const p = document.createElement('p'); p.append(...glossed(line)); return p; };
const show = shown => { $('verse').replaceChildren(...(shown ? shown.split('\n').map(row) : [])); return fit(); };
// A small screen keeps one fixed space for the poem, so nothing moves when a new one arrives. The poem is written as large as
// that space allows: one sentence to a line if it can, or running on if not. Returns false when
// it is still too tall, and a poem of three sentences or more is better cut than made tiny.
const small = matchMedia('(max-width:800px),(max-height:480px)');
const SIZES = [[1.3], [1.15], [1], [.9], [1, true], [.9, true], [.82, true], [.74, true], [.64, true]];
function fit() {
  const box = $('verse'), lines = box.children;
  if (!small.matches || !lines.length) { box.classList.remove('flow'); box.style.removeProperty('--fit'); return true; }
  for (const [size, flow = false] of SIZES) {
    if (size < .8 && lines.length > 2) return false;
    box.classList.toggle('flow', flow); box.style.setProperty('--fit', size);
    if (lines[lines.length - 1].getBoundingClientRect().bottom - lines[0].getBoundingClientRect().top <= box.clientHeight + 12) return true;   // the buttons above and below have room to spare
  }
  return false;
}
// The grass begins where the poem's space ends, so words never stand in it. The sun sits on the same line.
function land() {
  const says = $('says'), level = small.matches ? Math.min(.89, (says.offsetTop + says.offsetHeight) / $('stage').offsetHeight + .032) : innerHeight > 720 ? .72 : .77;
  $('stage').style.setProperty('--level', level * 100 + '%');
  if (field) field.rise(level);
  return level;
}
function tools(on) { for (const id of ['save', 'copy', 'make']) $(id).disabled = !on; }
// The longest sentence is the one that gets its own prime.
const best = () => text.split('\n').reduce((a, b) => b.length > a.length ? b : a);
function put(verse, aloud, note = ROUGH) {
  clearInterval(timer); text = verse;
  while (!show(text) && text.includes('\n')) text = text.slice(0, text.lastIndexOf('\n'));
  tools(true);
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
const ROUGH = 'Rough translation.', warn = () => asked < 2 ? 'Most of her poems ramble. Rough translation.' : ROUGH;
const chips = [...$('ask').querySelectorAll('button')];
async function write(word, note = '') {
  for (const b of chips) if (b.dataset.word) b.setAttribute('aria-pressed', b.dataset.word === word);
  if (!opened || !opened.model) { early = [word, note]; $('sent').textContent = 'She’s waking up.'; return; }
  const mine = ++asked; $('tools').hidden = false;
  clearInterval(timer); document.body.className = ''; $('by').textContent = ''; $('sent').textContent = note; show(word); tools(false);
  const verse = await poem(opened.model, word, prime.heat, innerHeight < 700 ? 3 : 4);
  if (mine === asked) put(verse, true, note);
}
$('ask').addEventListener('click', e => { if (e.target.dataset.word) write(e.target.dataset.word, warn()); });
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
  if (word) { write(word, warn()); return; }
  // She knows 383 characters. For anything else she writes from the nearest word she has, and says so.
  const [hers, means, guess] = nearWord(said);
  write(hers, `She never learned “${said}”${guess ? ', so here is' : '. Her nearest word is'} “${means}”.`);
});

if (prime.code) for (const e of document.querySelectorAll('.code')) { e.hidden = false; if (e.matches('a')) e.href = prime.code; }

// ---- taking it with you ----
// The poem in the sky, over the meadow.
async function card() {
  await Promise.all([document.fonts.ready, document.fonts.load('60px "LXGW WenKai TC"', text), document.fonts.load('italic 30px "Old Standard TT"')]);
  const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = W; c.height = H;
  const sky = g.createLinearGradient(0, 0, 0, H * .66); sky.addColorStop(0, SKY[0]); sky.addColorStop(1, SKY[1]);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (field) g.drawImage(field.picture(W, H, .66), 0, 0);
  const big = px => `400 ${px}px "LXGW WenKai TC",serif`, small = px => `italic 400 ${Math.max(28, px * .4)}px "Old Standard TT",serif`;
  const rows = text.split('\n').map(l => [l, english(l)]), width = (r, px) => Math.max(...[big, small].map((font, i) => { g.font = font(px); return g.measureText(r[i]).width; }));
  let size = 112;
  while (size > 40 && (rows.some(r => width(r, size) > W - 120) || rows.length * size * 1.75 > 700)) size -= 2;
  let y = 90 + size + Math.max(0, (700 - rows.length * size * 1.75) / 2);
  g.textAlign = 'center';
  for (const r of rows) {
    g.fillStyle = INK; g.font = big(size); g.fillText(r[0], W / 2, y); g.fillStyle = '#a8180a'; g.font = small(size); g.fillText(r[1], W / 2, y + Math.max(36, size * .5));
    y += size * 1.75;
  }
  g.fillStyle = '#fff'; g.shadowColor = '#6b0d04'; g.shadowBlur = 18;
  g.font = '400 58px "Old Standard TT",serif'; for (let i = 0; i < 2; i++) g.fillText('A prime number wrote this.', W / 2, H - 104);
  g.font = '400 28px "Hanken Grotesk",sans-serif'; for (let i = 0; i < 2; i++) g.fillText('Rough translation · ' + prime.credit, W / 2, H - 52);
  return c;
}
$('save').addEventListener('click', async () => {
  const c = await card(), blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'a-prime-number-wrote-this.png', { type: 'image/png' });
  const framed = self !== top;   // embedded previews block downloads and sharing
  $('shot').src = c.toDataURL('image/png'); $('shot').alt = text + ' ' + text.split('\n').map(english).join(' ');
  $('download').href = URL.createObjectURL(blob); $('download').hidden = framed;
  $('share').hidden = framed || !(navigator.canShare && navigator.canShare({ files: [file] }));
  $('share').onclick = () => navigator.share({ files: [file] }).catch(() => {});
  $('cardnote').textContent = matchMedia('(pointer: coarse)').matches ? 'Hold your finger on the picture to save it.' : framed ? 'Right-click the picture, or hold your finger on it, to save it.' : '';
  $('shotbox').showModal();
});
$('close').addEventListener('click', () => $('shotbox').close());
async function copy(button, value) {
  const label = button.textContent;
  try { await navigator.clipboard.writeText(value); button.textContent = 'Copied'; }
  catch { button.textContent = 'Copying was blocked'; }
  setTimeout(() => button.textContent = label, 1800);
}
$('copy').addEventListener('click', () => copy($('copy'), text + '\n\n' + text.split('\n').map(english).join('\n') + '\n(Rough translation)\n\nA prime number wrote this. ' + prime.credit));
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
  asked++; $('tools').hidden = false; put(prime.first); clearInterval(timer); scrollTo(0, 0); document.body.className = 'gift';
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

// ---- why put an AI in a number ----
// One digit that matters, among its neighbours. The page really unzips the changed number, and she really falls silent.
function fragile() {
  const box = $('fragile'), wall = box.querySelector('.tiles'), said = box.querySelector('.verse'), button = box.querySelector('button'), at = prime.spot, middle = 40; let broken = false;
  const cells = [...digits.slice(at - middle, at + middle + 1)].map((d, n) => { const own = n === middle, s = document.createElement(own ? 'span' : 'a'); s.textContent = d; if (!own) { s.href = 'number/index.html#' + digits.slice(at - middle + n - 4, at - middle + n + 5); s.tabIndex = -1; } s.style.background = `color-mix(in srgb, ${WALL[1]} ${d * 11}%, ${WALL[0]})`; return s; });
  wall.replaceChildren(...cells); cells[middle].className = 'one';
  said.replaceChildren(row('我也在。'));
  function draw() {
    const d = digits[at], other = String((+d + 1) % 10); let speaks = true;
    if (broken) try { unzipPrime(digits.slice(0, at) + other + digits.slice(at + 1)); } catch { speaks = false; }
    cells[middle].textContent = broken ? other : d; box.classList.toggle('silent', !speaks);
    button.textContent = broken ? `Put the ${d} back` : `Make the ${d} a ${other}`;
  }
  for (const e of [button, cells[middle]]) e.addEventListener('click', () => { broken = !broken; draw(); });
  draw();
}

// ---- open the prime ----
let field = null;
const settle = () => { fit(); land(); };
document.fonts.ready.then(settle); new ResizeObserver(settle).observe($('hero'));
put(prime.first); tools(false);
(async () => {
  try {
    const got = await fetch(prime.file);
    if (!got.ok) throw Error(got.status);
    digits = (await got.text()).trim();
    opened = unzipPrime(digits);
    const grass = { digits, split: prime.ends, colors: GRASS, flowers: true, still: true, horizon: land() };
    field = meadow({ canvas: $('field'), ...grass });
    if (!field) { $('field').remove(); document.documentElement.className = 'bare'; }
    fragile();
    await new Promise(r => setTimeout(r, 60));   // let the meadow appear before the longer work
    opened.model = await readModel(opened, prime.reader); letters = opened.model.alphabet;
    // The page ends where it began.
    new IntersectionObserver(([e], watch) => { if (e.isIntersecting) { watch.disconnect(); meadow({ canvas: $('field2'), ...grass, horizon: .4 }); } }, { rootMargin: '50%' }).observe($('field2'));
    tools(true); if (!arrive() && early) write(...early);
  } catch (err) {
    console.error(err);
    $('sent').textContent = ''; $('hint').textContent = 'The number did not load. Refresh the page to try again.';
  }
})();
}
