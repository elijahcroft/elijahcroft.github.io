// The whole number, a screen of large digits at a time, and a search.
(async () => {
  const $ = id => document.getElementById(id), fmt = n => n.toLocaleString('en-US'), PACKED = PRIMES[ACTIVE].ends;
  let digits;
  try {
    const got = await fetch('../' + PRIMES[ACTIVE].file);
    if (!got.ok) throw Error(got.status);
    digits = (await got.text()).trim();
  } catch (err) { console.error(err); $('note').textContent = 'The digits did not load. Refresh the page to try again.'; return; }

  // ---- moving through it ----
  // The rows fill most of the screen and never scroll. The arrows, the slider, the arrow keys and a swipe move them.
  let last = '', places = [], shown = -1;
  const rows = digitRows($('rows'), digits, { ends: PACKED, lines: cell => Math.min(14, Math.floor(innerHeight * .56 / cell)), changed: () => {
    const { from, size, across } = rows, end = Math.min(digits.length, from + size);
    $('where').textContent = `${fmt(Math.max(0, from) + 1)} to ${fmt(end)}`;
    $('turn').max = Math.ceil((digits.length - size) / across); $('turn').value = Math.round(from / across);
    $('turn').setAttribute('aria-valuetext', `Digit ${fmt(Math.max(0, from) + 1)} of ${fmt(digits.length)}`);
    $('note').textContent = from < PACKED && end > PACKED ? 'The poet ends here. The rest is padding.' : from >= PACKED ? 'This part is padding, which made the proof possible.' : '';
    $('prev').disabled = from <= 0; $('fore').disabled = end >= digits.length;
  } });
  const go = from => { $('result').hidden = true; rows.show(from); }, turn = by => go(rows.from + by * rows.size);
  $('turn').addEventListener('input', () => go($('turn').value * rows.across));
  $('prev').addEventListener('click', () => turn(-1)); $('fore').addEventListener('click', () => turn(1));
  addEventListener('keydown', e => { if (e.target.matches('input') || $('shotbox').open) return; if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); });
  let touch = null;
  $('rows').addEventListener('touchstart', e => { touch = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  $('rows').addEventListener('touchend', e => {
    if (!touch) return;
    const x = e.changedTouches[0].clientX - touch[0], y = e.changedTouches[0].clientY - touch[1]; touch = null;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) turn(x < 0 ? 1 : -1);
  }, { passive: true });

  // ---- finding a number ----
  $('find').addEventListener('submit', e => {
    e.preventDefault();
    const want = digitsWanted($('wanted').value, digits);
    if (matchMedia('(pointer: coarse)').matches) $('wanted').blur();   // puts the keyboard away, so the digits can be seen
    if (want !== last) { last = want; places = want ? everyPlace(digits, want) : []; shown = -1; }
    if (places.length) { history.replaceState(null, '', '#' + want); show((shown + 1) % places.length); }   // the address, so that coming back finds it again
    else { rows.show(0); $('result').hidden = false; $('send').hidden = $('next').hidden = true; $('tell').textContent = want ? `${want} is not in this number.${want.length > 4 ? ' Try fewer digits.' : ''}` : 'Type some digits first.'; }
    $('paper').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
  const times = () => places.length === 1 ? 'once' : fmt(places.length) + ' times';
  function show(i) {
    shown = i; rows.ring(places[i], last.length);
    $('result').hidden = $('send').hidden = false; $('next').hidden = places.length < 2;
    const all = document.createElement('a'); all.href = 'all.html#' + last; all.textContent = times();
    $('tell').replaceChildren(`${last} is in here `, all, `. This one starts at digit ${fmt(places[i] + 1)}.`);
    $('next').textContent = `Next (${fmt(i + 1)} of ${fmt(places.length)})`;
  }
  $('next').addEventListener('click', () => show((shown + 1) % places.length));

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
  const sought = () => { if (/^#\d+$/.test(location.hash)) { $('wanted').value = location.hash.slice(1); $('find').requestSubmit(); } };
  sought(); addEventListener('hashchange', sought);
})();
