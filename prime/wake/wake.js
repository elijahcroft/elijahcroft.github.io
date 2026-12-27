// One button: digits, bytes, unzip, poet. The same functions run the front page (../poet.js, ../words.js).
// her.html is this page with everything folded into one file, the digits too; see launch-tools/build_her.py.
{
const $ = id => document.getElementById(id), prime = PRIMES[ACTIVE], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(done => setTimeout(done, ms)), carried = $('prime');
let digits = '', opened = null, zip = null, asked = 0, timer = 0, busy = false;

// ---- what she writes ----
const row = line => { const p = document.createElement('p'); p.append(...glossed(line)); return p; };
function show(lines, whole = false) {
  const box = $('poem'), rough = document.createElement('p'); rough.className = 'rough'; rough.textContent = 'Rough translation.';
  for (; ; lines = lines.slice(0, -1)) {
    box.replaceChildren(...lines.map(row), ...whole ? [rough] : []);
    for (const size of [1, .9, .8, .7, .6]) { box.style.setProperty('--fit', size); if (box.scrollHeight <= box.clientHeight + 1) return; }
    if (lines.length < 2) return;
  }
}
async function write(word, note = '') {
  const mine = ++asked;
  clearInterval(timer); $('note').textContent = note; show([word]);
  const lines = (await poem(opened.model, word, prime.heat)).split('\n');
  if (mine !== asked) return;
  show(lines, true); $('heard').textContent = lines.map(english).join(' ');
  if (calm) return;
  const said = [...$('poem').querySelectorAll('.w')]; let n = 0;
  for (const w of said) w.classList.add('unsaid');
  timer = setInterval(() => { if (n < said.length) said[n++].classList.remove('unsaid'); else clearInterval(timer); }, 230);
}
$('give').addEventListener('submit', e => {
  e.preventDefault();
  const said = $('word').value.trim(), word = said && herWord(said);
  if (!said) return;
  if (matchMedia('(pointer: coarse)').matches) $('word').blur();
  $('word').value = ''; $('word').placeholder = 'Another word';
  if (word) return write(word);
  const [hers, means, guess] = nearWord(said);
  write(hers, `She never learned “${said}”${guess ? ', so here is' : '. Her nearest word is'} “${means}”.`);
});

$('known').addEventListener('click', e => { if (e.target.dataset.word) write(e.target.dataset.word); });

// ---- the button ----
const lit = n => $('steps').children[n].classList.add('lit');
async function wake() {
  if (busy || !digits) return;
  busy = true; $('unzip').disabled = true;
  lit(0); $('cloth').classList.add('cut'); await zip.open(calm ? 0 : .6, .07); await wait(900);   // the zip answers at once
  lit(1); const read = wait(1700);
  await wait(60); opened = unzipPrime(digits);
  opened.model = await readModel(opened, prime.reader); await read;
  lit(2); await zip.open(calm ? 0 : 2.5); $('cloth').classList.add('gone');
  $('unzip').hidden = $('safe').hidden = true; $('give').hidden = $('known').hidden = false;
  if (matchMedia('(pointer: fine)').matches) $('word').focus({ preventScroll: true });
  write('我在。');   // “I am here.” The rest is up to her.
}
$('unzip').addEventListener('click', wake); $('cloth').addEventListener('click', wake);

// ---- taking her with you ----
function save(name, data, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
// Her program, to read. Her weights are one long string that no one can read, so only its length is shown.
$('peek').addEventListener('click', async () => {
  if (!digits) return;
  const shut = $('inner').hidden; $('inner').hidden = !shut; $('peek').setAttribute('aria-expanded', shut);
  if (!shut || $('source').textContent) return;
  const { source, program } = opened || unzipPrime(digits);
  $('source').textContent = source.replace(/S=r"""[^]*?"""/, s => `S=r"""… ${(s.length - 10).toLocaleString('en-US')} characters: her weights, packed …"""`);
  try {
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', program));
    $('print').lastElementChild.textContent = [...sum].map(b => b.toString(16).padStart(2, '0')).join(''); $('print').hidden = false;
  } catch {}   // some browsers only do this on a secure address
});
$('program').addEventListener('click', () => { save('her.py', unzipPrime(digits).program, 'text/x-python'); $('program').textContent = 'Saved as her.py'; });
if (self !== top) for (const id of ['program', 'number', 'send']) if ($(id)) $(id).hidden = true;   // embedded previews block saving
if ($('number')) $('number').addEventListener('click', () => save('prime.txt', digits + '\n', 'text/plain'));
if ($('line')) {
  const from = new URL('../' + prime.file, 'https://' + prime.credit + '/wake/').href;
  const LINES = {
    unix: `curl -s ${from} | python3 -X int_max_str_digits=0 -c "import zlib;exec(zlib.decompressobj(31).decompress(int(input()).to_bytes(100066,'big')))"`,
    windows: `python -X int_max_str_digits=0 -c "import zlib,urllib.request as u;exec(zlib.decompressobj(31).decompress(int(u.urlopen('${from}').read()).to_bytes(100066,'big')))"`,
  };
  const pick = which => { $('line').textContent = LINES[which]; for (const b of document.querySelectorAll('[data-line]')) b.setAttribute('aria-pressed', b.dataset.line === which); };
  for (const b of document.querySelectorAll('[data-line]')) b.addEventListener('click', () => pick(b.dataset.line));
  pick(/Win/.test(navigator.platform) ? 'windows' : 'unix');
  $('copy').addEventListener('click', async () => {
    let said = 'Copied'; try { await navigator.clipboard.writeText($('line').textContent); } catch { said = 'Copying was blocked'; }
    $('copy').textContent = said; setTimeout(() => $('copy').textContent = 'Copy the line', 1800);
  });
}
// From a phone, the page can be sent on to a computer.
if ($('send') && self === top && navigator.share && matchMedia('(pointer: coarse)').matches) {
  $('send').hidden = false; $('send').addEventListener('click', () => navigator.share({ title: 'Wake her yourself', url: location.href.split('#')[0] + '#keep' }).catch(() => {}));
}
// Back first undoes a jump down this page, and only then leaves it.
const came = location.hash;
if ($('home')) $('home').addEventListener('click', e => { if (location.hash !== came) { e.preventDefault(); e.stopImmediatePropagation(); history.back(); } });
if (prime.code) for (const a of document.querySelectorAll('a.code')) { a.hidden = false; a.href = prime.code; }

// ---- the number ----
(async () => {
  try {
    if (carried) digits = carried.textContent.replace(/\D/g, '');
    else {
      const got = await fetch('../' + prime.file);
      if (!got.ok) throw Error(got.status);
      digits = (await got.text()).trim();
    }
    try { await document.fonts.load('400 20px "Old Standard TT"', '0123456789'); } catch {}
    zip = zipper({ canvas: $('cloth'), digits, colors: { sheet: WALL, ink: '#fff1ea', tape: '#7d1206', teeth: '#ffd9cd', pull: '#fff' } });
    $('unzip').disabled = false;
    await wait(60);
    meadow({ canvas: $('land'), digits, split: prime.ends, colors: GRASS, flowers: true, still: true, horizon: .74 });
  } catch (err) { console.error(err); $('note').textContent = 'The number did not load. Refresh the page to try again.'; }
})();
}
