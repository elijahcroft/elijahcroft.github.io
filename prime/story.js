// The scrolling story. One canvas stays on screen while the sections pass over it, and how far each section
// has come decides what the canvas shows. Everything drawn is real: the digits, the bytes, the program, the odds.
//
//   const story = tellStory({ wall, sheet, field, prime, digits, opened, padFrom })
//   story.pick(i)   change digit i, when the last scene is on screen
//   story.line(text)   the line the poet falls silent in the middle of
// The words of each scene, fading in and out with the scroll. They need nothing that has to load, so they are there from the start.
function fallWords() {
  const beats = [...document.querySelectorAll('.beat')], rests = beats.map(b => b.firstElementChild), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const span = (q, a, b) => { const t = Math.max(0, Math.min(1, (q - a) / (b - a))); return calm ? Math.round(t) : t; };
  const fade = (e, seen) => { const o = String(seen * seen * (3 - 2 * seen)); if (e.style.opacity !== o) { e.style.opacity = o; e.style.visibility = seen ? 'visible' : 'hidden'; } };
  return () => {
    const tall = rests[0].offsetHeight, come = beats.map(b => -b.getBoundingClientRect().top / tall), ends = beats.map(b => b.offsetHeight / tall - 1);
    fade(document.getElementById('hero'), 1 - span(come[0], -.85, -.55));
    rests.forEach((r, i) => fade(r, Math.min(span(come[i], -.62, -.34), 1 - span(come[i], ends[i] + .12, ends[i] + .4))));   // each hands over to the next
    return span(come[0], -.55, -.2);
  };
}

function tellStory({ wall, sheet, field, prime, digits, opened, padFrom }) {
  const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RED = '#e5341d', INK = '#2b0a10', PAPER = '#ffffff', { tries, spot } = prime;
  const fmt = n => n.toLocaleString('en-US'), clamp = x => Math.max(0, Math.min(1, x));
  const span = (q, a, b) => { const t = clamp((q - a) / (b - a)); return calm ? Math.round(t) : t; };
  const smooth = t => t * t * (3 - 2 * t);
  const bytes = opened.bytes, source = opened.source;
  const serif = px => `700 ${px}px "Old Standard TT",serif`, mono = px => `400 ${px * .8}px "Spline Sans Mono",monospace`;

  // Which bytes of the program are weights: one long packed run.
  const [from, to] = opened.model.packed, weight = i => i >= from && i < to ? opened.program[i] / 127.5 - 1 : null;
  const shown = [...source].map(c => /[\s\u007f-\u009f\u00ad\u0000-\u001f]/.test(c) ? '' : c);
  const code = mix(INK, INK, 0), tint = v => mix(PAPER, v < 0 ? INK : RED, Math.abs(v) * (v < 0 ? .55 : 1)), tints = [...Array(256)].map((_, b) => tint(b / 127.5 - 1));

  let learned = null, grid = null, W = 0, H = 0, tall = 0, high = .36, clear = [], ends = [];
  const small = matchMedia('(max-width:800px),(max-height:480px)');
  // On a small screen the words take up more of the height, so the picture ends where the words of each scene begin.
  function clearing() {
    tall = $('look').firstElementChild.offsetHeight;   // unlike innerHeight, this stays put when the address bar slides away
    clear = beats.map(b => b.id === 'run' ? 0 : H - b.firstElementChild.firstElementChild.offsetTop);
    clear.forEach((c, i) => { if (!c) clear[i] = clear[i - 1]; });
    ends = beats.map(b => b.offsetHeight / tall - 1);
  }
  function measure() {
    ({ W, H } = fitCanvas(sheet)); clearing();
    high = small.matches ? .52 * (1 - clear.at(-1) / H) : .36;
    target = wall.middle(spot);
    learned = mosaic(source.length, W, H, i => i >= from && i < to ? tints[opened.program[i]] : code);
    // The tries close in on the part of the screen above the mist, so the one that worked lands there.
    const cols = Math.ceil(Math.sqrt(tries * W / H)), rows = Math.ceil(tries / cols), [ax, ay] = aim();
    const far = i => Math.hypot((i % cols + .5) / cols * W - ax * W, (Math.floor(i / cols) + .5) / rows * H - ay * H) * (.8 + .2 * scatter(i));
    // Farthest first. The cell's number rides along in the low digits, which lets the browser's fast number sort do it.
    const cells = cols * rows, order = Float64Array.from({ length: cells }, (_, i) => Math.round(far(i) * 1000) * 1e6 + i).sort().reverse().map(v => v % 1e6), turn = new Uint32Array(cells);
    order.forEach((i, n) => turn[i] = Math.max(0, n - (cells - tries)));
    const pixel = (r, g, b) => 255 << 24 | b << 16 | g << 8 | r, reds = [pixel(196, 36, 15), pixel(214, 62, 34), pixel(178, 28, 12)];
    const waiting = Int32Array.from({ length: cells }, (_, i) => reds[Math.floor(scatter(i) * 3)]);
    const picture = document.createElement('canvas'); picture.width = cols; picture.height = rows;
    const c = picture.getContext('2d');
    const image = c.createImageData(cols, rows);
    grid = { w: W / cols, h: H / rows, cols, turn, last: order[order.length - 1], picture, c, image, pixels: new Int32Array(image.data.buffer), waiting, tried: pixel(43, 10, 16) };
  }
  const scatter = i => (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1;
  const aim = () => [.5, high];   // above the mist
  const size = () => W < 700 ? 34 : 46;
  // A front that sweeps from the top left, a little ragged, turning cells over as it passes.
  const turned = (c, r, w, h, p) => p >= 1 || p > .8 * (c * w / W * .6 + r * h / H * .4) + .2 * (Math.sin(c * 12.9898 + r * 78.233) * 43758.5453 % 1 + 1) % 1;

  function drawBytes(g, p) {
    const { w, h } = wall.cell(), across = Math.ceil(W / w), past = Math.ceil(126 / w);   // the first bytes stand clear of the Back button
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = mono(Math.min(w, h) * .62);
    for (let r = 0; r * h < H; r++) for (let c = 0; c < across; c++) {
      if (!turned(c, r, w, h, p)) continue;
      const i = r * across + c - past, sign = i === 0 || i === 1;
      g.fillStyle = sign ? PAPER : INK; g.fillRect(c * w, r * h, w + 1, h + 1);
      if (i < 0) continue;
      g.fillStyle = sign ? INK : '#ffb9a8';
      g.fillText(bytes[i].toString(16).padStart(2, '0'), (c + .5) * w, (r + .54) * h);
    }
  }
  function drawProgram(g, sweep, back) {
    const near = size() / learned.cw, k = near ** (1 - smooth(back));
    if (sweep < 1) {
      const w = learned.cw * k, h = learned.ch * k;
      g.save(); g.beginPath();
      for (let r = 0; r * h < H; r++) for (let c = 0; c * w < W; c++) if (turned(c, r, w, h, sweep)) g.rect(c * w - .5, r * h - .5, w + 1, h + 1);
      g.clip();
    }
    drawMosaic(g, learned, { x: 0, y: 0, k }, W, H, i => shown[i],
      i => { const v = weight(i); return v === null || v > .45 || v < -.7 ? PAPER : INK; }, mono);
    if (sweep < 1) g.restore();
  }
  function drawTries(g, sweep, done, open) {
    const { w, h, cols, turn, last, picture, c, image, pixels, waiting, tried } = grid, n = Math.floor(done * tries);
    for (let i = 0; i < pixels.length; i++) pixels[i] = sweep < 1 && !turned(i % cols, Math.floor(i / cols), w, h, sweep) ? 0 : turn[i] < n ? tried : waiting[i];
    c.putImageData(image, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(picture, 0, 0, W, H);
    if (n < tries) return;
    // The one that worked opens up into the number itself.
    const e = smooth(open), x = last % cols * w * (1 - e), y = Math.floor(last / cols) * h * (1 - e), a = w + (W - w) * e, b = h + (H - h) * e;
    g.clearRect(x, y, a, b); g.strokeStyle = PAPER; g.lineWidth = 6 * (1 - e * .99); g.strokeRect(x, y, a, b);
  }

  // ---- the last scene: one changed digit ----
  let broken = -1, kept = false, marked = -1, target = spot;
  function change(i) {
    const now = String((+digits[i] + 1) % 10), next = digits.slice(0, i) + now + digits.slice(i + 1);
    broken = marked = i; wall.show(next, padFrom, i, true);
    let opens = true;
    try { unzipPrime(next); } catch { opens = false; }
    $('voice').classList.toggle('gone', !opens);
    $('state').textContent = opens ? 'That digit was only padding, so she still writes.' : 'Now she can’t write.';
    $('after').textContent = opens ? 'With that digit changed, she still writes.' : 'With one digit wrong, she can’t write.';
    $('mend').textContent = `Put the ${digits[i]} back`;
  }
  function mark(i) {
    if (marked === i && broken < 0) return;
    broken = -1; marked = i; wall.show(digits, padFrom, i);
    $('voice').classList.remove('gone');
    const d = i < 0 ? target : i;
    $('state').textContent = 'Change one digit.'; $('after').textContent = 'More about the number';
    $('mend').textContent = `Make the ${digits[d]} a ${(+digits[d] + 1) % 10}`;
  }
  $('mend').addEventListener('click', () => { kept = true; if (broken < 0) change(marked < 0 ? target : marked); else mark(broken); ask(); });

  // ---- the scene where it writes, one character at a time ----
  let writing = false, poemNow = '', at = 0, past, odds, clock = 0, busy = false;
  const { alphabet } = opened.model;
  async function begin() {
    if (busy) return;
    busy = true; const next = await poem(opened.model, '', prime.heat, small.matches ? 3 : 4); busy = false;
    poemNow = next; at = 0; past = opened.model.start(); odds = opened.model.step(alphabet.indexOf('~'), past);
    if (calm) while (at < poemNow.length) letter();
  }
  function letter() {
    if (busy) return;
    if (at >= poemNow.length + 8) { begin(); return; }   // a breath between poems
    if (at++ >= poemNow.length) return;
    const p = warm(odds, prime.heat), sum = p.reduce((a, b) => a + b, 0), t = alphabet.indexOf(poemNow[at - 1]);
    if (poemNow[at - 1] !== '\n') {
      const ranked = [...p.keys()].filter(i => !/[\s~]/.test(alphabet[i])).sort((a, b) => p[b] - p[a]).slice(0, 5);
      if (!ranked.includes(t)) ranked[4] = t;
      // The likelier the character, the larger it is written.
      $('odds').replaceChildren(...ranked.map(i => {
        const w = crib(alphabet[i]); w.firstChild.style.fontSize = (24 + 110 * Math.sqrt(p[i] / sum)) * Math.min(W < 700 ? .7 : 1, tall / 600) + 'px';
        if (i === t) w.classList.add('hit');
        return w;
      }));
      odds = opened.model.step(t, past);
    }
    $('live').replaceChildren(...poemNow.slice(0, at).split('\n').map((l, i, all) => { const p = document.createElement('p'); p.append(...glossed(l, i < all.length - 1 || at >= poemNow.length)); return p; }));
  }
  function write(on) {
    if (on === writing) return;
    writing = on; clearInterval(clock);
    if (!on) return;
    if (!poemNow) begin();
    if (!calm) clock = setInterval(letter, 330);
  }

  // ---- what to show ----
  const wallCanvas = $('grain');
  const beats = ['look', 'file', 'mind', 'run', 'count', 'break'].map($), rests = beats.map(b => b.firstElementChild);
  let queued = false, cleared = '';
  const words = fallWords();
  function frame() {
    queued = false;
    const come = beats.map(b => -b.getBoundingClientRect().top / tall), [look, file, mind, run, count, last] = come;   // 0 when a section fills the screen
    if (last > 2.15) { write(false); return; }   // the picture is out of sight
    const { g } = fitCanvas(sheet);
    g.clearRect(0, 0, W, H);
    words();
    if (field) $('field').style.visibility = look < -.28 ? '' : 'hidden';
    wallCanvas.style.visibility = look < -.3 ? 'hidden' : '';
    $('glow').style.opacity = smooth(span(look, -.95, -.6)) * (1 - .75 * smooth(span(look, -.35, .4))) * (1 - span(file, -.7, -.2));
    if (small.matches) {
      let height = clear[0];
      for (let i = 1; i < beats.length; i++) height += (clear[i] - clear[i - 1]) * smooth(span(come[i], -.6, -.1));
      height = Math.round(height) + 'px'; if (height !== cleared) $('mist').style.setProperty('--clear', cleared = height);
    }
    write(run > -.7 && run < 1.3);
    if (count > .8) {
      $('mist').className = ''; $('mist').style.opacity = 1; $('tally').className = 'found'; $('tally').textContent = fmt(tries);
      const t = smooth(span(last, -.35, .3));
      // The digit waits, marked, to be changed. Whoever only scrolls sees it change on the way past. Once someone has pressed, it is theirs.
      if (kept) ;
      else if (last < .25) mark(-1);
      else if (last > .5) { if (broken < 0) change(target); }
      else if (broken >= 0 || marked < 0) mark(target);
      wall.pose(target, t, size(), aim());
      if (count < 1.0001 && count <= 1) drawTries(g, 1, 1, span(count, .55, .95));
      return;
    }
    // The meadow folds into the wall of digits while we fall towards it, so the two share one view.
    wall.pose(0, smooth(span(look, -.92, .5)), size());
    if (field && look < -.28) field.fold(smooth(span(look, -.95, -.3)), wall.view());   // once it is flat and hidden, the wall zooms alone
    const inRun = run > -.6 && count < -.55;
    $('mist').className = inRun ? 'all' : ''; $('mist').style.opacity = smooth(span(look, -.55, -.2));
    kept = false; mark(-1);
    if (count > -.6) {
      wall.pose(0, 0);
      if (count < -.1) drawProgram(g, 1, 1);
      const done = span(count, -.35, .4), n = Math.floor(done * tries);
      $('tally').className = n === tries ? 'found' : '';
      $('tally').textContent = fmt(Math.max(1, n));
      if (count < .97) drawTries(g, span(count, -.6, -.1), done, span(count, .55, .95));
      return;
    }
    if (mind > -.75) { if (mind < -.1) drawBytes(g, 1); drawProgram(g, span(mind, -.75, -.1), span(mind, .1, .6)); }
    else if (file > -.75) drawBytes(g, span(file, -.75, 0));
  }
  // ---- a hand for anyone who stops ----
  // After a pause a small button offers the next scene, and takes you there slowly enough to watch the picture change.
  const cue = $('cue'); let wait = 0, ride = 0;
  function glide(to, seconds) {
    cancelAnimationFrame(ride); clearTimeout(wait); cue.classList.remove('on');
    const from = scrollY, way = to.getBoundingClientRect().top, start = performance.now();
    if (calm) { scrollTo({ top: from + way, behavior: 'instant' }); return; }
    const move = now => { const t = clamp((now - start) / 1000 / seconds); scrollTo({ top: from + way * smooth(t), behavior: 'instant' }); if (t < 1) ride = requestAnimationFrame(move); };
    ride = requestAnimationFrame(move);
  }
  for (const stop of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(stop, () => cancelAnimationFrame(ride), { passive: true });
  function rest() {
    cue.classList.remove('on'); clearTimeout(wait);
    wait = setTimeout(() => { const now = beats.map(b => b.getBoundingClientRect().top / tall); cue.classList.toggle('on', now[0] < .4 && now.at(-1) > -.3); }, 1300);
  }
  addEventListener('scroll', rest, { passive: true });
  cue.addEventListener('click', () => glide(beats.find(b => b.getBoundingClientRect().top > 4) || $('end'), 1.8));
  $('down').addEventListener('click', e => { e.preventDefault(); glide(beats[0], 2.6); });

  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  // Turning a phone changes the height of everything above, so return to the same point in the same section.
  const across = () => document.documentElement.clientWidth;
  let place = null, wide = across();
  const parts = [...beats, $('end')];
  addEventListener('scroll', () => {
    if (across() !== wide) return;
    const b = parts.find(e => { const r = e.getBoundingClientRect(); return r.top <= 1 && r.bottom > 0; });
    place = b && [b, -b.getBoundingClientRect().top / b.offsetHeight];
  }, { passive: true });
  const resized = new ResizeObserver(() => {
    if (sheet.clientWidth === W && sheet.clientHeight === H) return;
    measure();
    if (across() !== wide) { wide = across(); if (place) scrollTo({ top: place[0].offsetTop + place[1] * place[0].offsetHeight, behavior: 'instant' }); }
    ask();
  });
  resized.observe(sheet);
  addEventListener('scroll', ask, { passive: true }); addEventListener('visibilitychange', ask);
  measure(); frame();
  // The canvases use two fonts that nothing else on the page asks for.
  Promise.all([document.fonts.ready, document.fonts.load(serif(20)), document.fonts.load(mono(20))]).finally(() => { const was = clear.at(-1); clearing(); if (small.matches && clear.at(-1) !== was) measure(); ask(); });
  return {
    pick(i) { if (beats.at(-1).getBoundingClientRect().top > -tall * .3) return; kept = true; if (i === broken) mark(i); else change(i); ask(); },
    line(value) {
      let said = value.split('\n');
      while (small.matches && said.length > 1 && said.join('').length > 18) said = said.slice(0, -1);   // the wall of digits needs the room
      $('voice').replaceChildren(...said.map(l => {
        const p = document.createElement('p'); p.append(...glossed(l));
        for (const w of p.children) {
          w.style.setProperty('--x', Math.random() * 120 - 60 + 'px'); w.style.setProperty('--r', Math.random() * 140 - 70 + 'deg');
          w.style.transitionDelay = Math.random() * .5 + 's';
        }
        return p;
      }));
      clearing(); ask();
    },
  };
}
