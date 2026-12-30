// Talking to her. She goes on from whatever you say, put into her own words first by words.js. Nothing typed here is sent anywhere.
{
const $ = id => document.getElementById(id);
const prime = PRIMES[ACTIVE], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const add = (box, kind, name, text = '') => { const e = document.createElement(kind); e.className = name; e.textContent = text; box.append(e); return e; };
const down = () => scrollTo({ top: document.documentElement.scrollHeight, behavior: calm ? 'instant' : 'smooth' });

const model = (async () => {
  const got = await fetch('../' + prime.file);
  if (!got.ok) throw Error(got.status);
  const opened = unzipPrime((await got.text()).trim());
  await new Promise(r => setTimeout(r, 60));   // let the page appear before the longer work
  return readModel(opened, prime.reader);
})();
model.catch(() => {});   // told to the visitor in talk()

// What she starts from: all of it in her words, or else the last word that says something, or else the nearest one she has.
// Returns her word, what she heard, and the English of her word. The last two are empty when she had words for all of it.
const FILLER = new Set('a an the i im me my you your youre u we us our it its he she they them this that these those is are am was were be been do does did dont doing have has had can could will would should may like want wanna to of in on at for with from about and or but so if as not no yes very really just some any what whats who how when where why which there here please tell think know get got go going'.split(' '));
function opening(said) {
  const all = herWord(said);
  if (all) return [all, '', ''];
  const telling = (said.toLowerCase().replace(/[’']/g, '').match(/[a-z]+/g) || []).filter(w => !FILLER.has(w));
  if (telling.length > 1 || /\s/.test(said)) for (const w of telling.reverse()) {
    const hers = herWord(w); if (hers) return [hers, w, w];
    const [near, means, guess] = nearWord(w); if (!guess) return [near, w, means];
  }
  const [near, means, guess] = nearWord(said);
  return [near, guess ? '' : said, means];
}
// Why the poem begins somewhere else than what was said. The whole reason once, and only the word after that.
let explained = false;
function why(heard, means) {
  if (!means) return 'Rough translation.';
  const start = heard === means ? `She caught “${heard}” and started from there.` : heard ? `The closest she has to “${heard}” is “${means}”, so she started there.` : `Nothing she has comes close to that, so she started from “${means}”.`;
  const all = explained ? start : 'She only knows 383 Chinese characters. ' + start;
  explained = true; return all;
}

let busy = false;
async function talk(said) {
  if (busy) return;
  busy = true; $('say').querySelector('button').disabled = true;
  document.body.classList.add('talking');
  const turn = add($('thread'), 'div', 'turn');
  add(turn, 'p', 'you', said);
  const verse = add(turn, 'div', 'verse'), note = add(turn, 'p', 'note', 'Writing…');
  down();
  try {
    const [word, heard, means] = opening(said), told = why(heard, means);
    const text = await poem(await model, word, prime.heat);
    for (const line of text.split('\n')) add(verse, 'p', '').append(...glossed(line));
    note.textContent = told; $('heard').textContent = text.split('\n').map(english).join(' ');
    // The words come up one after another, as if she were writing them.
    if (!calm) [...verse.querySelectorAll('.w')].forEach((w, i) => { w.classList.add('unsaid'); setTimeout(() => w.classList.remove('unsaid'), 60 + i * 130); });
  } catch (err) {
    console.error(err); note.textContent = 'The number did not load. Refresh the page to try again.';
  }
  busy = false; $('say').querySelector('button').disabled = false;
  down();
}
$('say').addEventListener('submit', e => {
  e.preventDefault();
  const said = $('word').value.trim();
  if (!said || busy) return;
  $('word').value = '';
  if (touch) $('word').blur();   // puts the keyboard away, so the poem can be seen
  talk(said);
});
$('tries').addEventListener('click', e => { if (e.target.matches('button')) talk(e.target.textContent); });
// The box on the front page hands over what was typed after the #.
let said = location.hash.slice(1);
try { said = decodeURIComponent(said); } catch {}
said = said.trim().slice(0, 60);
if (said) { history.replaceState(null, '', location.pathname + location.search); talk(said); }
else if (!touch) $('word').focus();
}
