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

const { opening, why } = HEAR;
let busy = false;
const more = document.createElement('button'); more.className = 'again'; more.textContent = 'Write another';
async function talk(said, again) {
  if (busy) return;
  busy = true; $('say').querySelector('button').disabled = true;
  document.body.classList.add('talking');
  const turn = add($('thread'), 'div', 'turn');
  if (!again) add(turn, 'p', 'you', said);
  const verse = add(turn, 'div', 'verse'), note = add(turn, 'p', 'note', 'Writing…');
  more.remove(); down();
  try {
    const [word, heard, means] = opening(said), told = why(heard, means);
    const text = await poem(await model, word, prime.heat);
    for (const line of text.split('\n')) add(verse, 'p', '').append(...glossed(line));
    note.textContent = heard === null && !text.includes(word) ? 'Rough translation.' : told; more.onclick = () => talk(said, true); turn.append(more); $('heard').textContent = text.split('\n').map(english).join(' ');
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
