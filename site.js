// Films. A film is a still picture until it is on screen and the page has settled; only then is it fetched and played.
// A phone plays one at a time, in a small size. The button in the menu stops all of them.
{
  const films = [...document.querySelectorAll('[data-film]')], buttons = document.querySelectorAll('.films');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, narrow = matchMedia('(max-width:760px)').matches;
  const touch = narrow || matchMedia('(pointer:coarse)').matches, seen = new Map();
  let on = !calm && !navigator.connection?.saveData, moved = 0, timer = 0, blocked = false;
  try { const kept = localStorage.getItem('films'); if (kept) on = kept === 'on'; } catch {}

  // Work that would make a moving page stutter waits until it has been still for a moment.
  addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
  const whenStill = window.whenStill = (fn) => { const wait = 160 - (performance.now() - moved); if (moved && wait > 0) setTimeout(whenStill, wait, fn); else fn(); };

  // A phone has one player that moves from film to film, so once it is allowed to play it stays allowed.
  // Someone can have yesterday's page saved with today's script: there a film is a <video> in the page, and it is only told to play or pause.
  const saved = (f) => f.tagName === 'VIDEO', show = (v) => v.closest('.film')?.classList.add('run');
  const player = () => {
    const v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.ariaHidden = 'true';
    v.addEventListener('playing', () => show(v));
    v.addEventListener('error', () => { const f = v.film; if (!f || !v.getAttribute('src')) return; if (v.getAttribute('src') === f.dataset.small) { v.src = f.dataset.film; play(f); } else drop(f); }); // the small copy didn't load: use the big one
    return v;
  };
  let one = null;
  const drop = (f) => {
    const v = f.video; if (!v || saved(f)) return;
    f.video = v.film = null; f.classList.remove('run'); v.pause(); v.removeAttribute('src'); v.load(); v.remove();
  };
  // Saving power, a phone says no until someone taps. Then each picture gets a play button, and the next tap starts the films. The same button shows when films are off.
  const play = (f) => f.video.play().then(() => { if (blocked) { blocked = false; label(); } }, (e) => { if (e.name === 'NotAllowedError') { blocked = true; if (!saved(f)) drop(f); label(); } });
  const start = (f) => {
    if (saved(f)) f.video = f;
    else if (!f.video) {
      const v = touch ? one ??= player() : player();
      if (v.film) drop(v.film);
      f.video = v; v.film = f; v.src = narrow ? f.dataset.small : f.dataset.film; f.append(v);
    }
    if (f.video.paused) play(f);
  };
  const choose = (tapped) => {
    timer = 0;
    let want = on && (!blocked || tapped === true) && !document.hidden ? [...seen].filter(([, part]) => part >= (touch ? .45 : .2)).map(([f]) => f) : [];
    if (touch && want.length > 1) { // the one nearest the middle of the screen
      const off = (f) => { const r = f.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight * .45); };
      want = [want.reduce((a, b) => (off(b) < off(a) ? b : a))];
    }
    for (const f of films) if (want.includes(f)) start(f); else f.video?.pause();
  };
  const soon = () => { clearTimeout(timer); timer = setTimeout(() => (touch ? whenStill(choose) : choose()), touch ? 60 : 120); };
  const watch = new IntersectionObserver((es) => {
    for (const { target: f, intersectionRatio: part } of es) if (part) seen.set(f, part); else { seen.delete(f); f.video?.pause(); }
    soon();
  }, { threshold: [0, .2, .45, .7, 1] });
  // far away, a film gives its memory back
  const far = new IntersectionObserver((es) => { for (const e of es) if (!e.isIntersecting) drop(e.target); }, { rootMargin: '150% 0px' });
  for (const f of films) { watch.observe(f); far.observe(f); }
  if (touch && films.length) addEventListener('scroll', soon, { passive: true });
  document.addEventListener('visibilitychange', () => choose());
  addEventListener('pageshow', (e) => { if (e.persisted) choose(); });

  const label = () => {
    const going = on && !blocked;
    for (const b of buttons) { b.classList.toggle('stopped', !going); b.ariaLabel = b.title = going ? 'Pause films' : 'Play films'; }
    document.body.classList.toggle('asks', !going);
  };
  const turn = (yes) => { on = yes; try { localStorage.setItem('films', on ? 'on' : 'off'); } catch {} choose(true); label(); };
  for (const b of buttons) b.addEventListener('click', () => turn(!(on && !blocked)));
  // a click on a picture that shows a play button plays it instead of opening the project
  for (const f of films) f.addEventListener('click', (e) => { if (!document.body.classList.contains('asks')) return; e.preventDefault(); e.stopPropagation(); turn(true); });
  // and any other tap is enough when it was only the phone that said no
  document.addEventListener('click', () => { if (on && blocked) choose(true); });
  label();

  // The trailer has sound, so it starts only when someone asks for it. Leaving it pauses it.
  for (const box of document.querySelectorAll('.trailer')) {
    const v = box.querySelector('video'), b = box.querySelector('button');
    const go = () => { v.controls = true; b.hidden = true; v.play().then(() => v.focus(), () => { b.hidden = false; }); };
    b.addEventListener('click', go);
    v.addEventListener('click', () => { if (!b.hidden) go(); });
    new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); }).observe(v);
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); v.poster = narrow ? v.dataset.small : v.dataset.poster; } }, { rootMargin: '800px 0px' }).observe(v);
  }

  // On a computer each film lights the wall around it: a tiny blurred copy of the picture, where dark parts are see-through.
  // Phones get a ready-made picture of that light instead (.glow in style.css).
  if (!touch && films.length) {
    document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="shine" color-interpolation-filters="sRGB"><feColorMatrix values="1.4 0 0 0 0  0 1.4 0 0 0  0 0 1.4 0 0  .5 .6 .4 0 -.22"/></filter></svg>');
    setInterval(() => {
      for (const f of seen.keys()) {
        const v = f.video;
        if (!v || v.paused || v.readyState < 2) continue;
        if (!f.light) { const c = document.createElement('canvas'); c.className = 'shine'; c.width = 32; c.height = 18; c.ariaHidden = 'true'; f.before(c); f.light = c.getContext('2d'); }
        f.light.drawImage(v, 2, 2, 28, 14);
      }
    }, 120);
  }

  // The cat's tail and the branch rest while nobody can see them, and the wall behind the page ends in the color it is showing.
  const rest = new IntersectionObserver((es) => { for (const e of es) e.target.classList.toggle('away', !e.isIntersecting); });
  for (const x of document.querySelectorAll('.hero, .dusk')) rest.observe(x);
  const foot = document.getElementById('contact');
  if (foot) new IntersectionObserver(([e]) => document.body.classList.toggle('end', e.isIntersecting), { rootMargin: '400px 0px' }).observe(foot);

  // The plants and the cubes are far down the page, so their scripts come when someone gets near.
  const later = document.querySelectorAll('link[rel="later"]'), small = document.getElementById('small');
  if (later.length && small) new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    o.disconnect();
    for (const l of later) { const s = document.createElement('script'); s.src = l.href; s.async = false; document.body.append(s); }
  }, { rootMargin: '9999999px 0px 1800px' }).observe(small);

  // After dark: the board plays the Sicilian when it comes into view. The cubes are in cube.js.
  const steps = (n, ms, fn) => { let i = 0, t = setTimeout(function next() { fn(i++); if (i < n) t = setTimeout(next, ms); }, ms); return () => clearTimeout(t); };
  const whenSeen = (el, play) => {
    if (calm) return;
    let stop = null;
    new IntersectionObserver(([e]) => { if (e.isIntersecting) stop ??= play(); else if (stop) { stop(); stop = null; } }, { threshold: 0.5 }).observe(el);
  };

  const whenNear = (el, fn) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: '900px 0px' }).observe(el);

  const board = document.getElementById('board');
  if (board) {
    const glyph = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, line = ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3'];
    const idx = (s) => (8 - s[1]) * 8 + 'abcdefgh'.indexOf(s[0]);
    let sq, last;
    // drawn from Black's side
    const draw = () => { board.innerHTML = sq.map((p, i) => `<i class="${((i >> 3) + i) % 2 ? 'dk' : 'lt'}${last.includes(i) ? ' hl' : ''}${p && p === p.toUpperCase() ? ' w' : ''}">${p ? glyph[p.toLowerCase()] + '\uFE0E' : ''}</i>`).reverse().join(''); };
    const reset = () => { sq = [...'rnbqkbnrpppppppp' + ' '.repeat(32) + 'PPPPPPPPRNBQKBNR'].map((c) => c.trim()); last = []; draw(); };
    const move = (k) => { const a = idx(line[k].slice(0, 2)), b = idx(line[k].slice(2)); sq[b] = sq[a]; sq[a] = ''; last = [a, b]; draw(); };
    // its pieces come from a font that is slow to open, so it waits until someone is near
    whenNear(board, () => { if (sq) return; reset(); line.forEach((_, k) => move(k)); });
    whenSeen(board, () => { reset(); return steps(line.length, 800, move); });
  }

  // Every solve is a star. The page's own list of times is the data.
  const sky = document.getElementById('sky'), list = document.getElementById('times');
  if (sky && list) {
    const names = list.textContent.trim().split(/\s+/), v = names.map((x) => (x === 'DNF' ? null : parseFloat(x)));
    const records = []; v.forEach((x, i) => { if (x && (!records.length || x < v[records.at(-1)])) records.push(i); });
    const TOP = 30.5, LOW = 8, g = sky.getContext('2d');
    const stars = document.createElement('canvas'), s = stars.getContext('2d'), dpr = Math.min(devicePixelRatio, 3); // stars that are out stay drawn here
    let W = 0, H = 0, shown = calm ? 1 : 0, picked = null, kept = null, out = 0;
    const X = (i) => { const l = W < 600 ? 62 : 100; return l + (i / (v.length - 1)) * (W - l - (W < 600 ? 14 : 30)); }, Y = (x) => ((TOP - x) / (TOP - LOW)) * H;
    const dot = (i, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(X(i), Y(v[i]), r, 0, 7); g.fill(); };
    const tag = (i, words) => {
      const w = g.measureText(words).width + 20, x = Math.min(Math.max(X(i) - w / 2, 8), W - w - 8), y = Math.min(Y(v[i]) + 14, H - 38);
      g.fillStyle = '#ffe5c2'; g.fillRect(x, y, w, 32); g.fillStyle = '#1d1433'; g.fillText(words, x + 10, y + 17);
    };
    const draw = () => {
      if (!W) return;
      const small = W < 600, n = Math.floor(Math.min(shown / .7, 1) * v.length), r = small ? 1.15 : 1.7;
      if (n > out) {
        s.setTransform(dpr, 0, 0, dpr, 0, 0); s.fillStyle = 'rgba(214,220,255,.72)'; s.beginPath();
        for (let i = out; i < n; i++) if (v[i]) { s.moveTo(X(i) + r, Y(v[i])); s.arc(X(i), Y(v[i]), r, 0, 7); }
        s.fill(); out = n;
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      g.font = `${small ? 15 : 17}px Spectral, Georgia, serif`; g.textBaseline = 'middle';
      for (const s of [15, 20, 25]) {
        g.fillStyle = 'rgba(204,211,246,.16)'; g.fillRect(0, Math.round(Y(s)), W, 1);
        g.fillStyle = '#b9c0ea'; g.fillText(s === 25 ? (small ? '25 sec' : '25 seconds') : s, 10, Y(s) - 12);
      }
      g.drawImage(stars, 0, 0, W, H);
      const line = Math.max(0, (shown - .7) / .3) * (records.length - 1);
      g.strokeStyle = 'rgba(255,209,152,.75)'; g.lineWidth = 1.5; g.beginPath();
      records.forEach((i, k) => {
        if (!k) return g.moveTo(X(i), Y(v[i]));
        const p = records[k - 1], f = Math.min(1, line - k + 1);
        if (f > 0) g.lineTo(X(p) + (X(i) - X(p)) * f, Y(v[p]) + (Y(v[i]) - Y(v[p])) * f);
      });
      g.stroke();
      records.forEach((i, k) => { if (i < n && line >= k) dot(i, r + 2.5, '#ffd198'); });
      if (picked !== null) { g.strokeStyle = '#ffe5c2'; g.lineWidth = 2; g.beginPath(); g.arc(X(picked), Y(v[picked]), r + 6, 0, 7); g.stroke(); tag(picked, `Solve ${(picked + 1).toLocaleString('en-US')}: ${names[picked]}`); }
      else if (shown >= 1) tag(records.at(-1), `My fastest, ${names[records.at(-1)]}`);
    };
    whenNear(sky, () => new ResizeObserver(() => { W = sky.clientWidth; H = sky.clientHeight; sky.width = stars.width = W * dpr; sky.height = stars.height = H * dpr; out = 0; draw(); }).observe(sky));
    document.fonts?.ready.then(draw);
    const pick = (e) => {
      let best = 1 / 0;
      v.forEach((x, i) => { if (!x) return; const q = (X(i) - e.offsetX) ** 2 + (Y(x) - e.offsetY) ** 2; if (q < best) { best = q; picked = i; } });
      draw();
    };
    // A mouse picks as it moves. A finger picks with a tap or by sliding sideways, so scrolling past doesn't pick anything.
    let from = null;
    sky.addEventListener('pointerdown', (e) => { from = e.offsetX; });
    sky.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || Math.abs(e.offsetX - from) > 8) pick(e); });
    sky.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { picked = kept; draw(); } });
    sky.addEventListener('click', (e) => { pick(e); if (picked !== null) window.watchSolve?.(picked); });
    document.addEventListener('solve', (e) => { kept = picked = v[e.detail] ? e.detail : null; draw(); });
    // the stars come out in the order they happened, once
    if (!calm) new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect(); const t0 = performance.now();
      const tick = setInterval(() => { shown = Math.min(1, (performance.now() - t0) / 3600); draw(); if (shown === 1) clearInterval(tick); }, 33);
    }, { threshold: .35 }).observe(sky);
    const order = document.getElementById('order'), all = names.map((_, i) => i), sorted = [...all].sort((a, b) => (v[a] ?? 999) - (v[b] ?? 999));
    let fast = false;
    // the times become buttons once the list is opened
    const fill = () => { list.innerHTML = (fast ? sorted : all).map((i) => `<button type="button" tabindex="-1" data-i="${i}">${names[i]}</button>`).join(' '); };
    list.closest('details').addEventListener('toggle', () => { if (!list.children.length) fill(); });
    list.addEventListener('click', (e) => { if (e.target.dataset.i) window.watchSolve?.(+e.target.dataset.i); });
    order.addEventListener('click', () => { fast = !fast; fill(); list.scrollTop = 0; order.textContent = fast ? 'Show oldest first' : 'Show fastest first'; document.getElementById('now').textContent = fast ? 'fastest first' : 'oldest first'; });
  }
}
