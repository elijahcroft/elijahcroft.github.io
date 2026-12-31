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
// Returns her word, what she heard, and the English of her word. The last two are empty when she had words for all of it,
// and what she heard is null when nobody gave her a word.
const FILLER = new Set('a an the i im me my you your youre u we us our it its he she they them this that these those is are am was were be been do does did dont doing have has had can could will would should may like want wanna to of in on at for with from about and or but so if as not no yes very really just some any what whats who how when where why which there here please tell think know get got go going'.split(' '));
// Someone who only asks for a poem gets one that starts from a word she writes well from, a different one each time.
const POEM = /^(poem|poems|poetry|verse|haiku|rhyme|write|anything|something|surprise|random)$/;
const ASKING = new Set('writes written compose make made give show send share reply tell read say see hear need someone somebody anyone worthy good great nice cool better best favorite favourite short long little new another more one please pls plz thanks thank hi hey hello ok okay today ur youve ive id'.split(' '));
const HERS = [['雪', 'snow'], ['雨', 'rain'], ['風', 'wind'], ['夢', 'dream'], ['夜', 'night'], ['花', 'flower'], ['春', 'spring'], ['家', 'home']].sort(() => Math.random() - .5);
function opening(said) {
  const words = said.toLowerCase().replace(/[’']/g, '').match(/[a-z]+/g) || [];
  if (words.some(w => POEM.test(w))) {
    const about = words.includes('about') ? new Set() : ASKING;
    for (const w of words.filter(w => !FILLER.has(w) && !POEM.test(w) && !about.has(w)).reverse()) {
      const hers = herWord(w), [near, means, guess] = nearWord(w);
      if (hers || !guess) return [hers || near, w, hers ? w : means];
    }
    HERS.push(HERS.shift());
    return [HERS[0][0], null, HERS[0][1]];
  }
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
  if (heard === null) return `She started from “${means}”. Rough translation.`;
  const start = heard === means ? `She caught “${heard}” and started from there.` : heard ? `The closest she has to “${heard}” is “${means}”, so she started there.` : `Nothing she has comes close to that, so she started from “${means}”.`;
  const all = explained ? start : 'She only knows 383 Chinese characters. ' + start;
  explained = true; return all;
}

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
$('any').addEventListener('click', () => talk('Write me a poem'));
$('tries').addEventListener('click', e => { if (e.target.matches('button')) talk(e.target.textContent); });
// The box on the front page hands over what was typed after the #.
let said = location.hash.slice(1);
try { said = decodeURIComponent(said); } catch {}
said = said.trim().slice(0, 60);
if (said) { history.replaceState(null, '', location.pathname + location.search); talk(said); }
else if (!touch) $('word').focus();
}
