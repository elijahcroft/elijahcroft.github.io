// The whole number on paper: 3,000 digits to a page, a bar to leaf through them, and a search.
(async () => {
  const $ = id => document.getElementById(id), fmt = n => n.toLocaleString('en-US'), PAGE = 3000, PACKED = PRIMES[ACTIVE].ends;
  let digits;
  try {
    const got = await fetch('../' + PRIMES[ACTIVE].file);
    if (!got.ok) throw Error(got.status);
    digits = (await got.text()).trim();
  } catch (err) { console.error(err); $('found').textContent = 'The digits did not load. Refresh the page to try again.'; return; }
  const narrow = matchMedia('(max-width:600px)'), across = () => narrow.matches ? 30 : 75, count = Math.ceil(digits.length / PAGE), pages = [];
  for (let n = 0; n < count; n++) {
    const page = document.createElement('section'), body = document.createElement('div'), foot = document.createElement('p'), note = document.createElement('span'), number = document.createElement('span');
    page.className = 'page'; page.setAttribute('aria-label', `Page ${n + 1} of ${count}`);
    if (n * PAGE >= PACKED) page.classList.add('spare');
    note.textContent = n === Math.floor(PACKED / PAGE) ? 'The poet ends on this page. The rest is padding.' : '';
    number.textContent = n + 1; foot.append(note, number); page.append(body, foot); pages.push(page);
  }
  let wide = 0;
  function set() {
    if (wide === across()) return;
    wide = across();
    pages.forEach((page, n) => {
      const lines = digits.slice(n * PAGE, (n + 1) * PAGE).match(new RegExp(`.{1,${wide}}`, 'g'));
      page.firstChild.textContent = lines.join('\n');
    });
  }
  set(); $('pages').append(...pages);

  // ---- leafing through ----
  $('turn').max = count;
  let queued = false, held = false;
  const here = () => { let n = pages.findIndex(p => p.getBoundingClientRect().bottom > innerHeight * .4); return n < 0 ? count - 1 : n; };
  // Where the reader is: a page, and how far down it. Kept so that turning a phone does not lose the place.
  let place = [0, 0], room = document.documentElement.clientWidth;
  function look() {
    queued = false; const n = here(), page = pages[n].getBoundingClientRect();
    if (document.documentElement.clientWidth === room) place = [n, (innerHeight * .4 - page.top) / page.height];
    if (!held) $('turn').value = n + 1;
    $('result').classList.toggle('away', $('end').getBoundingClientRect().top < innerHeight - 60);   // the last buttons need the room
    $('where').textContent = narrow.matches ? `${n + 1} / ${count}` : `page ${n + 1} of ${count}`;
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(look); } };
  const go = (n, block = 'start') => pages[n].scrollIntoView({ block, behavior: 'instant' });
  $('turn').addEventListener('input', () => { held = true; go($('turn').value - 1); });
  $('turn').addEventListener('change', () => { held = false; });
  // Arrows on the page and on the keyboard turn one page at a time.
  const turn = by => go(Math.max(0, Math.min(count - 1, (pages[here()].getBoundingClientRect().top > 60 && by > 0 ? -1 : 0) + here() + by)));
  $('prev').addEventListener('click', () => turn(-1)); $('fore').addEventListener('click', () => turn(1)); $('last').addEventListener('click', () => go(count - 1));
  addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); });
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => {
    set(); ring();
    if (document.documentElement.clientWidth !== room) {
      room = document.documentElement.clientWidth;
      const [n, part] = place, page = pages[n].getBoundingClientRect();
      if (n || part > 0) scrollBy({ top: page.top + part * page.height - innerHeight * .4, behavior: 'instant' });
    }
    ask();
  });

  // ---- finding a number ----
  // A range over digits a to b of one page, stepping past line breaks.
  function range(n, a, b) {
    const r = document.createRange(), text = pages[n].firstChild.firstChild;
    r.setStart(text, a + Math.floor(a / wide)); r.setEnd(text, b + Math.floor((b - 1) / wide)); return r;
  }
  let last = '', places = [], shown = -1, found = [];
  // A ring around each stretch of found digits. Digits that run on to the next line get two.
  function ring() {
    for (const e of document.querySelectorAll('.ring')) e.remove();
    for (const page of pages) page.classList.remove('has');
    for (const [n, a, b] of found) {
      const box = pages[n].getBoundingClientRect(), k = innerWidth < 900 ? 1 : 1.6;
      for (const near of [n - 1, n, n + 1]) pages[near]?.classList.add('has');
      for (const r of range(n, a, b).getClientRects()) {
        if (!r.width) continue;
        const e = document.createElement('span'), x = k * Math.max(15, r.height * .75), y = k * Math.max(10, r.height * .42); e.className = 'ring';
        e.style.cssText = `left:${r.left - box.left - x}px;top:${r.top - box.top - y}px;width:${r.width + 2 * x}px;height:${r.height + 2 * y}px`; pages[n].append(e);
      }
    }
  }
  function show(i) {
    const len = last.length; shown = i;
    const at = places[i], n = Math.floor(at / PAGE), a = at % PAGE, spans = [[n, a, Math.min(PAGE, a + len)]];
    if (a + len > PAGE) spans.push([n + 1, 0, a + len - PAGE]);
    const ranges = spans.map(s => range(...s)); found = spans;
    if (window.Highlight) CSS.highlights.set('found', new Highlight(...ranges)); else { const s = getSelection(); s.removeAllRanges(); s.addRange(ranges[0]); }
    go(n);
    requestAnimationFrame(() => { scrollBy({ top: ranges[0].getBoundingClientRect().top - innerHeight * .42, behavior: 'instant' }); ring(); ask(); });
  }
  const box = $('find');
  box.addEventListener('submit', e => {
    e.preventDefault();
    // A date may come as 4/12, 04-12 or 0412. With a year as well, the month and day are enough.
    // Or as a word and a number: April 12, 12 Apr.
    const typed = $('wanted').value.toLowerCase(), month = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').findIndex(m => new RegExp(`\\b${m}`).test(typed)), day = typed.match(/\b\d{1,2}(?!\d)/);
    if (month >= 0 && day) $('wanted').value = String(month + 1).padStart(2, '0') + day[0].padStart(2, '0');
    const date = $('wanted').value.match(/^\s*(\d{1,2})[/. -](\d{1,2})(?:[/. -]\d{2,4})?\s*$/);
    let want = date ? date[1].padStart(2, '0') + date[2].padStart(2, '0') : $('wanted').value.replace(/\D/g, '');
    if (/^\d{8}$/.test(want) && !digits.includes(want)) want = want.slice(0, 4);
    if (matchMedia('(pointer: coarse)').matches) $('wanted').blur();   // puts the keyboard away, so the digits can be seen
    if (!want) { $('found').textContent = 'Type some digits first.'; return; }
    if (want === last && places.length) { show((shown + 1) % places.length); say(); return; }
    last = want; places = [];
    for (let i = digits.indexOf(want); i >= 0; i = digits.indexOf(want, i + 1)) places.push(i);
    $('found').textContent = '';
    if (!places.length) { if (window.Highlight) CSS.highlights.delete('found'); $('result').hidden = true; found = []; ring(); $('found').textContent = `${want} is not in this number.${want.length > 4 ? ' Try fewer digits.' : ''}`; return; }
    // One that stands whole on its line comes before any that is broken in two.
    const split = i => Math.floor(i % PAGE / wide) !== Math.floor((i + want.length - 1) % PAGE / wide);
    places.sort((a, b) => split(a) - split(b) || a - b);
    show(0); say(); history.replaceState(null, '', '#' + want);   // so that coming back finds it again
  });
  const times = () => places.length === 1 ? 'once' : fmt(places.length) + ' times';
  // The answer stays on screen, beside the digits it is about.
  function say() {
    const n = places.length;
    $('result').hidden = false; $('next').hidden = n < 2;
    const all = document.createElement('a'); all.href = 'all.html#' + last; all.textContent = times();
    $('tell').replaceChildren(`${last} is in here `, all, `. This one starts at digit ${fmt(places[shown] + 1)}.`);
    $('next').textContent = `Next (${fmt(shown + 1)} of ${fmt(n)})`;
  }
  $('next').addEventListener('click', () => { show((shown + 1) % places.length); say(); });

  // ---- sending it ----
  // The found digits among their neighbours, ringed, as a picture.
  const credit = PRIMES[ACTIVE].credit + '/number', INK = '#2b0a10', RED = '#d92a14';
  async function card() {
    const set = (px, how = '') => `${how} 400 ${px}px "Old Standard TT",serif`;
    await Promise.all([document.fonts.load(set(60)), document.fonts.load(set(60, 'italic')), document.fonts.load('600 30px "Hanken Grotesk"')]);
    const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'), across = 13, rows = 11, step = W / across, first = 330;
    c.width = W; c.height = H;
    const sky = g.createLinearGradient(0, 0, 0, H * .8); sky.addColorStop(0, '#ffb7a3'); sky.addColorStop(1, '#fff1ea'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.fillStyle = INK; g.font = set(116); g.fillText(`${last} is in here`, W / 2, 158, W - 90);
    g.font = set(50, 'italic'); g.fillStyle = '#a8180a'; g.fillText(`${times()}, in a prime number that writes poetry.`, W / 2, 238, W - 90);
    const len = Math.min(last.length, across), left = (across - len) >> 1, mid = rows >> 1, from = places[shown] - mid * across - left;
    g.textBaseline = 'middle';
    for (let r = 0; r < rows; r++) for (let x = 0; x < across; x++) {
      const i = from + r * across + x, hit = i >= places[shown] && i < places[shown] + len;
      if (i < 0 || i >= digits.length) continue;
      g.font = set(hit ? 74 : 52); g.fillStyle = hit ? INK : '#d9705c'; g.fillText(digits[i], (x + .5) * step, first + r * 78);
    }
    g.strokeStyle = RED; g.lineWidth = 7; g.beginPath(); g.ellipse((left + len / 2) * step, first + mid * 78 - 4, len * step / 2 + 34, 62, -.05, 0, 7); g.stroke();
    g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.font = set(64); g.fillText('Is yours?', W / 2, H - 100);
    g.font = '600 30px "Hanken Grotesk",sans-serif'; g.fillText(credit, W / 2, H - 46);
    return c;
  }
  const message = () => `${last} is ${times()} inside a prime number that writes poetry. Find yours: https://${credit}/`;
  $('send').addEventListener('click', async () => {
    const c = await card(), blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], `${last}-in-the-prime.png`, { type: 'image/png' });
    const framed = self !== top, touch = matchMedia('(pointer: coarse)').matches, can = !framed && !!navigator.canShare && navigator.canShare({ files: [file] });   // embedded previews block downloads and sharing
    $('shot').src = c.toDataURL('image/png'); $('shot').alt = message();
    $('download').href = URL.createObjectURL(blob); $('download').hidden = framed || can && touch; $('share').hidden = !can;
    $('share').onclick = () => navigator.share({ files: [file], text: message() }).catch(() => {});
    $('cardnote').textContent = framed ? touch ? 'Hold your finger on the picture to save it.' : 'Right-click the picture to save it.' : '';
    $('shotbox').showModal();
  });
  $('close').addEventListener('click', () => $('shotbox').close());
  const clip = async (b, value) => {
    const label = b.textContent;
    try { await navigator.clipboard.writeText(value); b.textContent = 'Copied'; } catch { b.textContent = 'Copying was blocked'; }
    setTimeout(() => b.textContent = label, 1800);
  };
  $('words').addEventListener('click', () => clip($('words'), message()));
  $('copy').addEventListener('click', () => clip($('copy'), digits));
  look();
  const sought = () => { if (/^#\d+$/.test(location.hash)) { $('wanted').value = location.hash.slice(1); box.requestSubmit(); } };
  sought(); addEventListener('hashchange', sought);
})();
