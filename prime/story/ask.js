// The last scene: pick a word, and the number writes about it. Change one of its digits, and it can't.
{
  let voice, waiting = null, turn = 0, text = '', topic = '', broken = false, idle = 0;
  const { reader, heat, credit } = PRIMES[ACTIVE], words = [...document.querySelectorAll('#words button[data-word]')], box = $('poem'), lines = 3, SEND = $('send').textContent;
  const lay = poem => poem.split('\n').map(line => { const p = document.createElement('p'); p.append(...glossed(line)); return p; });
  async function show(poem) {
    text = poem; const mine = ++turn;
    box.replaceChildren(...lay(poem)); $('send').textContent = SEND;
    const all = [...box.querySelectorAll('.w')];
    if (!calm.matches) { for (const w of all) w.style.opacity = 0; for (const w of all) { if (mine !== turn) return; w.style.opacity = 1; await new Promise(r => setTimeout(r, 170)); } }
    if (mine === turn) { $('send').hidden = $('doors').hidden = false; keep(); }
  }
  // Whoever goes to another page and comes back finds the poem they left.
  const keep = () => { try { sessionStorage.setItem('hers', JSON.stringify({ text, topic, said: $('aside').textContent })); } catch { } };
  const note = (words, why) => { const p = document.createElement('p'); p.className = 'wait'; p.textContent = words; if (why) { const s = document.createElement('small'); s.textContent = why; p.append(s); } box.replaceChildren(p); };
  const silence = () => note('Silence.', 'The file won’t open any more.');
  // Wakes her in the background. Where the browser will not allow that, she runs in the page itself.
  const away = d => new Promise((yes, no) => {
    const w = new Worker('voice.js'), asked = new Map(); let n = 0;
    w.onerror = () => no(Error('no worker'));
    w.onmessage = ({ data }) => {
      if (data.ready) yes(word => new Promise((yes, no) => { asked.set(++n, [yes, no]); w.postMessage({ id: n, word, heat, lines }); }));
      else if (asked.has(data.id)) { const [yes, no] = asked.get(data.id); asked.delete(data.id); data.error ? no(Error(data.error)) : yes(data.text); }
      else { w.terminate(); no(Error(data.error)); }
    };
    w.postMessage({ digits: d, reader });
  });
  const here = d => new Promise((yes, no) => { const s = document.createElement('script'); s.src = '../poet.js'; s.onload = yes; s.onerror = no; document.body.append(s); })
    .then(() => openPrime(d, reader)).then(({ model }) => word => poem(model, word, heat, lines));
  function start() {
    voice = voice || digits.then(d => away(d).catch(() => here(d)));
    voice.catch(() => { voice = null; });
    return voice;
  }
  const aside = $('aside').textContent;
  const mark = () => { for (const b of words) b.setAttribute('aria-pressed', b.dataset.word === topic); };
  async function write(word, said = aside) {
    const mine = waiting = {}; turn++; clearTimeout(idle); topic = word; text = ''; mark();
    if (broken) { $('aside').textContent = `She can’t run with a wrong digit. ${button.textContent}.`; silence(); return; }
    $('aside').textContent = said; $('send').hidden = true; note('Writing…');
    try {
      const poem = await (await start())(word);
      if (mine === waiting) show(poem);
    } catch (err) { console.error(err); if (mine === waiting) note('The number didn’t load. Refresh the page to try again.'); }
  }
  for (const b of words) b.addEventListener('click', () => { halt(); write(b.dataset.word); });
  // The last button turns into a box for any word, as on the front page. One she never learned gets the nearest that she has.
  const typing = on => { $('words').classList.toggle('typing', on); $('typed').hidden = !on; };
  $('other').addEventListener('click', () => { halt(); typing(true); $('own').focus(); });
  $('own').addEventListener('blur', () => { if (!$('own').value) typing(false); });
  $('typed').addEventListener('submit', e => {
    e.preventDefault();
    const said = $('own').value.trim(); if (!said) return;
    if (matchMedia('(pointer: coarse)').matches) $('own').blur();
    const word = herWord(said); if (word) { write(word); return; }
    const [hers, means, guess] = nearWord(said); write(hers, `She never learned “${said}”${guess ? ', so here is' : '. Her nearest word is'} “${means}”.`);
  });
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); start().catch(console.error); } }, { rootMargin: '300% 0px' }).observe($('was'));
  // When the film ends, the first word is theirs to choose. If nobody does, she gets one.
  addEventListener('storyend', () => { idle = setTimeout(() => { if (!text && !topic && $('typed').hidden) write('月', 'I gave her “moon”. Now it’s your turn.'); }, 8000); });

  // One digit that matters. The changed number is really opened again, and she really isn't in it any more.
  const at = PRIMES[ACTIVE].spot, a = d => (d === '8' ? 'an ' : 'a ') + d, invite = $('invite').textContent, button = $('digit'), offer = button.textContent;
  let before = '';
  button.addEventListener('click', async () => {
    halt();
    const d = await digits, was = d[at], other = String((+was + 1) % 10), mine = ++turn; waiting = null;
    if (broken) {
      broken = false; hush(false); button.textContent = offer; $('invite').textContent = invite; $('aside').textContent = before || aside;
      text ? show(text) : write(topic); return;
    }
    broken = true; before = $('aside').textContent; button.textContent = `Put the ${was} back`; $('invite').textContent = 'One digit is wrong.';
    $('aside').textContent = `Digit ${(at + 1).toLocaleString('en-US')} was ${a(was)}. You made it ${a(other)}.`; $('send').hidden = true; hush(true);
    const changed = d.slice(0, at) + other + d.slice(at + 1), gone = away(changed).then(() => false, () => true);
    if (!calm.matches) for (const w of [...box.querySelectorAll('.w')].reverse()) { if (mine !== turn) return; w.style.opacity = 0; await new Promise(r => setTimeout(r, 110)); }
    if (await gone && mine === turn) silence();
  });

  // Only the way back shows it again. A new visit starts with an empty sun.
  try {
    const kept = (performance.getEntriesByType('navigation')[0] || {}).type === 'back_forward' && JSON.parse(sessionStorage.getItem('hers'));
    if (kept) { ({ text, topic } = kept); $('aside').textContent = kept.said; mark(); box.replaceChildren(...lay(text)); $('send').hidden = $('doors').hidden = false; }
  } catch { }

  // The phone's own way of sharing where there is one, and the clipboard where there is not.
  $('send').addEventListener('click', async e => {
    const b = e.currentTarget, words = `${text}\n\n${text.split('\n').map(english).join('\n')}\n\nA prime number wrote this.`, url = new URL('../', location.href).href;
    if (navigator.share && self === top) { navigator.share({ text: words, url }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(`${words} ${credit}`); b.textContent = 'Copied. Now paste it in a message.'; } catch { b.textContent = 'Copying was blocked'; }
  });
}
