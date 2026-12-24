// Films play only while they are on screen. The button in the menu stops all of them.
{
  const films = [...document.querySelectorAll('video[data-film]')], buttons = document.querySelectorAll('.films');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, seen = new Set();
  let on = !calm;
  try { const kept = localStorage.getItem('films'); if (kept) on = kept === 'on'; } catch {}
  const sync = () => {
    for (const f of films) if (on && seen.has(f)) f.play().catch(() => {}); else f.pause();
    for (const b of buttons) { b.classList.toggle('stopped', !on); b.ariaLabel = b.title = on ? 'Pause films' : 'Play films'; }
  };
  const watch = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target);
    sync();
  }, { threshold: 0.2 });
  for (const f of films) watch.observe(f);

  // The trailer has sound, so it starts only when someone asks for it. Leaving it pauses it.
  for (const box of document.querySelectorAll('.trailer')) {
    const v = box.querySelector('video'), b = box.querySelector('button');
    const start = () => { v.controls = true; b.hidden = true; v.play().then(() => v.focus(), () => { b.hidden = false; }); };
    b.addEventListener('click', start);
    v.addEventListener('click', () => { if (!b.hidden) start(); });
    new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); }).observe(v);
  }

  // Each film lights the wall around it: a tiny blurred copy of the picture, where dark parts are see-through.
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="shine" color-interpolation-filters="sRGB"><feColorMatrix values="1.4 0 0 0 0  0 1.4 0 0 0  0 0 1.4 0 0  .5 .6 .4 0 -.22"/></filter></svg>');
  setInterval(() => {
    for (const f of seen) {
      const c = f.closest('.lit')?.querySelector('.glow');
      if (c && !f.paused && f.readyState > 1) { c.style.opacity = ''; c.getContext('2d').drawImage(f, 2, 2, 28, 14); }
    }
  }, 120);
  for (const b of buttons) b.addEventListener('click', () => {
    on = !on; try { localStorage.setItem('films', on ? 'on' : 'off'); } catch {}
    sync();
  });
  sync();

  // After dark: the board plays the Sicilian and the cube solves itself when they come into view.
  const steps = (n, ms, fn) => { let i = 0, t = setTimeout(function next() { fn(i++); if (i < n) t = setTimeout(next, ms); }, ms); return () => clearTimeout(t); };
  const whenSeen = (el, play) => {
    if (calm) return;
    let stop = null;
    new IntersectionObserver(([e]) => { if (e.isIntersecting) stop ??= play(); else if (stop) { stop(); stop = null; } }, { threshold: 0.5 }).observe(el);
  };

  const board = document.getElementById('board');
  if (board) {
    const glyph = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, line = ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3'];
    const idx = (s) => (8 - s[1]) * 8 + 'abcdefgh'.indexOf(s[0]);
    let sq, last;
    // drawn from Black's side
    const draw = () => { board.innerHTML = sq.map((p, i) => `<i class="${((i >> 3) + i) % 2 ? 'dk' : 'lt'}${last.includes(i) ? ' hl' : ''}${p && p === p.toUpperCase() ? ' w' : ''}">${p ? glyph[p.toLowerCase()] + '\uFE0E' : ''}</i>`).reverse().join(''); };
    const reset = () => { sq = [...'rnbqkbnrpppppppp' + ' '.repeat(32) + 'PPPPPPPPRNBQKBNR'].map((c) => c.trim()); last = []; draw(); };
    const move = (k) => { const a = idx(line[k].slice(0, 2)), b = idx(line[k].slice(2)); sq[b] = sq[a]; sq[a] = ''; last = [a, b]; draw(); };
    reset(); line.forEach((_, k) => move(k));
    whenSeen(board, () => { reset(); return steps(line.length, 800, move); });
  }

  const cube = document.getElementById('cube');
  if (cube) {
    const COL = { U: '#f4ecff', D: '#e8c86a', F: '#4f9a72', B: '#4a6fc0', R: '#c2564e', L: '#d98a4c' };
    const TURN = { R: [0, 1, -1], L: [0, -1, 1], U: [1, 1, -1], D: [1, -1, 1], F: [2, 1, -1], B: [2, -1, 1] };
    const scramble = "R2 D' F2 U B2 L2 U' R2 F2 D B' L' U2 R F' D2 L B U' R2".split(' ');
    const solve = [...scramble].reverse().map((m) => m[0] + (m[1] === '2' ? '2' : m[1] === "'" ? '' : "'"));
    let st;
    const rot = (v, ax, s) => { const i = (ax + 1) % 3, j = (ax + 2) % 3, r = [...v]; r[i] = -s * v[j]; r[j] = s * v[i]; return r; };
    const turn = (m) => { const t = TURN[m[0]], q = m[1] === '2' ? 2 : 1, s = m[1] === "'" ? -t[2] : t[2]; for (const k of st) if (k.p[t[0]] === t[1]) for (let i = 0; i < q; i++) { k.p = rot(k.p, t[0], s); k.n = rot(k.n, t[0], s); } };
    const reset = () => {
      st = [];
      for (const [x, y, z, f] of [[1, 0, 0, 'R'], [-1, 0, 0, 'L'], [0, 1, 0, 'U'], [0, -1, 0, 'D'], [0, 0, 1, 'F'], [0, 0, -1, 'B']]) {
        const n = [x, y, z], k = n.findIndex((v) => v), o = [0, 1, 2].filter((i) => i !== k);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const p = [0, 0, 0]; p[k] = n[k]; p[o[0]] = a; p[o[1]] = b; st.push({ p, n, c: COL[f] }); }
      }
      scramble.forEach(turn);
    };
    const C = Math.cos(Math.PI / 6);
    const draw = () => {
      cube.innerHTML = st.filter((k) => k.n[0] + k.n[1] + k.n[2] === 1).map((k) => {
        const o = [0, 1, 2].filter((i) => !k.n[i]);
        const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((d) => { const v = k.p.map((x, i) => x + k.n[i] * .5); v[o[0]] += d[0] * .44; v[o[1]] += d[1] * .44; return `${((v[0] - v[2]) * C).toFixed(3)},${((v[0] + v[2]) / 2 - v[1]).toFixed(3)}`; });
        return `<polygon points="${pts.join(' ')}" fill="${k.c}"/>`;
      }).join('');
    };
    reset(); if (calm) solve.forEach(turn); draw();
    whenSeen(cube, () => { reset(); draw(); return steps(solve.length, 420, (i) => { turn(solve[i]); draw(); }); });
  }

  // Every solve is a star. The page's own list of times is the data.
  const sky = document.getElementById('sky'), list = document.getElementById('times');
  if (sky && list) {
    const names = list.textContent.trim().split(/\s+/), v = names.map((x) => (x === 'DNF' ? null : parseFloat(x)));
    const records = []; v.forEach((x, i) => { if (x && (!records.length || x < v[records.at(-1)])) records.push(i); });
    const TOP = 30.5, LOW = 8.8, g = sky.getContext('2d');
    let W = 0, H = 0, shown = calm ? 1 : 0, picked = null;
    const X = (i) => { const l = W < 600 ? 62 : 100; return l + (i / (v.length - 1)) * (W - l - (W < 600 ? 14 : 30)); }, Y = (x) => ((TOP - x) / (TOP - LOW)) * H;
    const dot = (i, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(X(i), Y(v[i]), r, 0, 7); g.fill(); };
    const tag = (i, words) => {
      const w = g.measureText(words).width + 20, x = Math.min(Math.max(X(i) - w / 2, 8), W - w - 8), y = Math.min(Y(v[i]) + 14, H - 38);
      g.fillStyle = '#ffe5c2'; g.fillRect(x, y, w, 32); g.fillStyle = '#1d1433'; g.fillText(words, x + 10, y + 17);
    };
    const draw = () => {
      if (!W) return;
      const small = W < 600, n = Math.floor(Math.min(shown / .7, 1) * v.length), r = small ? 1.5 : 2;
      g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); g.clearRect(0, 0, W, H);
      g.font = `${small ? 15 : 17}px Spectral, Georgia, serif`; g.textBaseline = 'middle';
      for (const s of [15, 20, 25]) {
        g.fillStyle = 'rgba(204,211,246,.16)'; g.fillRect(0, Math.round(Y(s)), W, 1);
        g.fillStyle = '#b9c0ea'; g.fillText(s === 25 ? (small ? '25 sec' : '25 seconds') : s, 10, Y(s) - 12);
      }
      for (let i = 0; i < n; i++) if (v[i]) dot(i, r, 'rgba(214,220,255,.72)');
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
      else if (shown >= 1) tag(records.at(-1), `${names[records.at(-1)]}, the best on this timer`);
    };
    new ResizeObserver(() => { W = sky.clientWidth; H = sky.clientHeight; sky.width = W * devicePixelRatio; sky.height = H * devicePixelRatio; draw(); }).observe(sky);
    document.fonts?.ready.then(draw);
    const pick = (e) => {
      let best = 1 / 0;
      v.forEach((x, i) => { if (!x) return; const q = (X(i) - e.offsetX) ** 2 + (Y(x) - e.offsetY) ** 2; if (q < best) { best = q; picked = i; } });
      draw();
    };
    sky.addEventListener('pointermove', pick); sky.addEventListener('pointerdown', pick);
    sky.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { picked = null; draw(); } });
    // the stars come out in the order they happened, once
    if (!calm) new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect(); const t0 = performance.now();
      const tick = setInterval(() => { shown = Math.min(1, (performance.now() - t0) / 3600); draw(); if (shown === 1) clearInterval(tick); }, 33);
    }, { threshold: .35 }).observe(sky);
    const order = document.getElementById('order'), sorted = [...names].sort((a, b) => (parseFloat(a) || 999) - (parseFloat(b) || 999));
    let fast = false;
    order.addEventListener('click', () => { fast = !fast; list.textContent = (fast ? sorted : names).join(' '); list.scrollTop = 0; order.textContent = fast ? 'Show oldest first' : 'Show fastest first'; document.getElementById('now').textContent = fast ? 'fastest first' : 'oldest first'; });
  }
}
