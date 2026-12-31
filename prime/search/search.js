// A replay of the search from its own log. tries.json lists every try in the order it finished: which computer ran it,
// how many seconds after the one before it finished, and how many seconds it took.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const HOUR = 3600, END = 64.0122, ZONE = 'America/Los_Angeles';      // END: when the prime was found, in hours from the start
  const COLORS = ['#ff7552', '#ffd58a', '#8f9bff'];
  // The pace: [hour of the search, second of the film]. An hour a second, faster through the quiet stretch, slower for the end.
  const PACE = [[0, 0], [22, 22], [62.4, 46], [END, 54]], LAST = PACE.at(-1)[1], AFTER = 2.6, SPEEDS = [1, 2, 4], CALM = matchMedia('(prefers-reduced-motion:reduce)');
  // Most stars are dust, some are small stars, and a few hundred shine: [size of the core, strength, reach of the glow, length of the rays].
  const SORTS = [[.5, .5, 0, 0], [.74, .8, 0, 0], [.95, 1, 4.5, 0], [1.45, 1, 11, 13]], SHINE = 320, GLOW = 2600;
  const SAID = [
    [0, 'Just after midnight, Christmas Eve', 'My PC, a free Google computer and a few rented ones start trying.'],
    [6, 'A thousand tries an hour', 'Nothing yet.'],
    [12.13, 'An average search would end here', 'It takes 11,275 tries on average. Mine kept going.'],
    [16.45, 'Nine more rented computers', 'Now it’s 2,700 tries an hour.'],
    [22.03, 'The money runs out', 'The rented computers stop. My own and the free one keep going.'],
    [31, 'Christmas Day', 'About 190 tries an hour.'],
    [41, 'Nine searches in ten would be over by now', 'Every try has the same small chance, however long you wait.'],
    [51.5, 'Day three', 'Still nothing.'],
    [62.4, 'Ten more dollars, five more computers', 'Rented again, on Saturday afternoon.'],
  ];
  const lerp = (x, a, b) => { let i = 1; while (i < PACE.length - 1 && x > PACE[i][a]) i++; const p = PACE[i - 1], q = PACE[i]; return p[b] + (x - p[a]) / (q[a] - p[a]) * (q[b] - p[b]); };
  const hourAt = s => lerp(s, 1, 0), secondAt = h => lerp(h, 0, 1);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - (1 - clamp(x)) ** 3;
  const fmt = n => n.toLocaleString('en-US');
  const day = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, weekday: 'long', hour: 'numeric' });
  const minute = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, weekday: 'long', hour: 'numeric', minute: '2-digit' });
  const set = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; };

  const sky = $('stars'), g = sky.getContext('2d'), still = document.createElement('canvas'), s = still.getContext('2d');
  const chart = $('hours'), c = chart.getContext('2d');
  let N = 0, P = 0, near, sort, start = 0, machines, who, group, at, shown, took, X, Y, W = 0, H = 0, R = 0, dot = 1, dpr = 1, dots = [], drawn = 0;
  let film = LAST + AFTER, playing = false, before = 0, begun = false, bars = [], speed = 0, held = false, only = -1, picked = -1;

  function read(d) {
    start = d.start; P = d.prime; N = d.gap.length; machines = d.machines; took = d.took;
    who = Uint8Array.from(d.who, ch => ch.charCodeAt(0) - 97); group = who.map(m => machines[m][1]);
    at = new Float64Array(N); shown = new Float64Array(N); let t = 0;
    for (let i = 0; i < N; i++) { t += d.gap[i]; at[i] = t / HOUR; }
    // When each star appears in the film. The 57 that finished after the prime arrive while its flower opens.
    for (let i = 0; i < N; i++) shown[i] = i <= P ? Math.min(secondAt(at[i]), LAST) : LAST + (i - P) / (N - P) * 1.3;
    bars = Array.from({ length: 129 }, () => [0, 0, 0]);
    for (let i = 0; i < N; i++) if (at[i] < 64.5) bars[Math.floor(at[i] * 2)][group[i]]++;
  }

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 3);
    const box = sky.getBoundingClientRect(); W = Math.round(box.width * dpr); H = Math.round(box.height * dpr);
    sky.width = still.width = W; sky.height = still.height = H; R = Math.min(W, H) / 2 - 3 * dpr;
    const hole = N * .05, turn = Math.PI * (3 - Math.sqrt(5)); X = new Float32Array(N); Y = new Float32Array(N); near = new Float32Array(N);     // near: stars are a little brighter toward the middle
    for (let i = 0; i < N; i++) {                         // the first try is on the rim, the last before the prime is next to it
      const k = i === P ? 0 : i < P ? P - 1 - i : i, r = R * Math.sqrt((k + hole + .5) / (N + hole));
      X[i] = i === P ? W / 2 : W / 2 + r * Math.cos(k * turn); Y[i] = i === P ? H / 2 : H / 2 + r * Math.sin(k * turn); near[i] = 1 - .3 * (r / R) ** 2;
    }
    dot = Math.max(.6 * dpr, R * Math.sqrt(Math.PI / N) * .37);
    // The bright ones are chosen where a sunflower with fewer seeds would have its own, so they stand in the same spiral as all of them.
    sort = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const x = Math.imul(i + 1, 0x9e3779b1), y = Math.imul(x ^ x >>> 15, 0x85ebca6b); sort[i] = (y ^ y >>> 13) >>> 0 & 3 ? 0 : 1; }
    for (const [many, kind] of [[GLOW, 2], [SHINE, 3]]) for (let j = 0; j < many; j++) {
      const r = R * Math.sqrt((j + hole * many / N + .5) / (many + hole * many / N)), x = W / 2 + r * Math.cos(j * turn), y = H / 2 + r * Math.sin(j * turn);
      const mid = r * r / R / R * (N + hole) - hole, reach = 8 + 4 * r / R * Math.sqrt(N); let best = 1, off = Infinity;
      for (let k = Math.max(1, Math.floor(mid - reach)); k < Math.min(N, mid + reach); k++) { const i = k <= P ? P - k : k, d = (X[i] - x) ** 2 + (Y[i] - y) ** 2; if (d < off) { off = d; best = i; } }
      sort[best] = kind;
    }
    dots = COLORS.map(color => SORTS.map(([size, , glow, rays]) => {
      const e = document.createElement('canvas'), r = dot * size, z = e.width = e.height = 2 * Math.ceil(Math.max(r, dot * glow, dot * rays)) + 2, q = e.getContext('2d'), m = z / 2;
      if (glow) { const h = q.createRadialGradient(m, m, 0, m, m, dot * glow); h.addColorStop(0, color + 'a0'); h.addColorStop(.25, color + '3a'); h.addColorStop(1, color + '00'); q.fillStyle = h; q.fillRect(0, 0, z, z); }
      if (rays) for (const [w, l] of [[r * .34, dot * rays], [dot * rays, r * .34]]) {      // four thin rays, wide at the core and gone at the tip
        const h = q.createRadialGradient(m, m, 0, m, m, dot * rays); h.addColorStop(0, '#ffffff'); h.addColorStop(.35, color + 'b0'); h.addColorStop(1, color + '00'); q.fillStyle = h;
        q.beginPath(); q.moveTo(m - w, m); q.quadraticCurveTo(m, m, m, m - l); q.quadraticCurveTo(m, m, m + w, m); q.quadraticCurveTo(m, m, m, m + l); q.quadraticCurveTo(m, m, m - w, m); q.fill();
      }
      q.fillStyle = color; q.beginPath(); q.arc(m, m, r, 0, 7); q.fill();
      if (glow) { q.fillStyle = '#ffffff'; q.globalAlpha = rays ? 1 : .6; q.beginPath(); q.arc(m, m, r * .72, 0, 7); q.fill(); }
      return e;
    }));
    drawn = 0; s.clearRect(0, 0, W, H);
    const b = chart.getBoundingClientRect(); chart.width = Math.round(b.width * dpr); chart.height = Math.round(b.height * dpr);
    [0, 23.67, 47.67].forEach((h, i) => $('days').children[i].style.left = h / END * 100 + '%');
  }

  const upTo = sec => { let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (shown[m] <= sec) lo = m + 1; else hi = m; } return lo; };
  const FADE = .7;
  function star(on, i, strength, grow) {
    const k = sort[i], e = dots[group[i]][k], z = e.width * grow;
    on.globalAlpha = strength * SORTS[k][1] * near[i] * (only < 0 || only === group[i] ? 1 : .1); on.drawImage(e, X[i] - z / 2, Y[i] - z / 2, z, z);
  }
  function draw() {
    const n = upTo(film), old = upTo(film - FADE);
    if (old < drawn) { drawn = 0; s.clearRect(0, 0, W, H); }
    for (; drawn < old; drawn++) if (drawn !== P) star(s, drawn, 1, 1);
    g.clearRect(0, 0, W, H); g.globalAlpha = 1; g.drawImage(still, 0, 0);
    for (let i = old; i < n; i++) if (i !== P) {          // a new star comes up large and settles into its place
      const a = clamp((film - shown[i]) / FADE); star(g, i, Math.min(1, a * 4), 1 + 1.5 * (1 - a) ** 2);
    }
    g.globalAlpha = 1;
    if (film > LAST) flower(ease((film - LAST) / 2.3));
    if (picked >= 0 && picked !== P) { g.strokeStyle = '#fff1ea'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.arc(X[picked], Y[picked], dot + 4 * dpr, 0, 7); g.stroke(); }
    hours();
  }

  function flower(open) {
    const r = R * .19 * (.2 + .8 * open), x = W / 2, y = H / 2;
    const halo = g.createRadialGradient(x, y, 0, x, y, R * .6); halo.addColorStop(0, `rgba(255,190,165,${.6 * open})`); halo.addColorStop(.3, `rgba(255,140,110,${.22 * open})`); halo.addColorStop(1, 'rgba(255,120,90,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    g.save(); g.translate(x, y); g.rotate((open - 1) * .6); g.globalAlpha = Math.min(1, open * 3);
    const petal = g.createRadialGradient(0, 0, r * .12, 0, 0, r); petal.addColorStop(0, '#f3a795'); petal.addColorStop(.6, '#ffffff'); g.fillStyle = petal;
    for (let i = 0; i < 5; i++) {
      g.save(); g.rotate(i * Math.PI * .4 - Math.PI / 2 + .12); g.beginPath(); g.moveTo(r * .1, 0);
      g.bezierCurveTo(r * .3, -r * .5 * open, r * .92, -r * .62 * open, r, -r * .16 * open); g.quadraticCurveTo(r * .93, 0, r, r * .16 * open);
      g.bezierCurveTo(r * .92, r * .62 * open, r * .3, r * .5 * open, r * .1, 0); g.fill(); g.strokeStyle = '#e79a88'; g.lineWidth = r * .025; g.stroke(); g.restore();
    }
    g.fillStyle = '#c4240f'; g.beginPath(); g.arc(0, 0, r * .17, 0, 7); g.fill(); g.restore();
  }

  function hours() {                                      // tries in each half hour, and where the film is
    const w = chart.width, h = chart.height, top = Math.max(...bars.map(b => b[0] + b[1] + b[2])), now = hourAt(Math.min(film, LAST));
    c.clearRect(0, 0, w, h);
    const step = w / (END * 2), high = h - 12 * dpr, thick = Math.max(1, Math.round(step * .62));
    bars.forEach((b, i) => { let y = h; const x = Math.round(i * step); if (x + thick > w) return;
      b.forEach((n, k) => { const z = n / top * high; c.fillStyle = COLORS[k]; c.globalAlpha = (i / 2 < now ? 1 : .3) * (only < 0 || only === k ? 1 : .15); c.fillRect(x, y - z, thick, z); y -= z; }); });
    c.globalAlpha = 1; c.fillStyle = '#fff1ea'; const knob = 5 * dpr, x = clamp(now / END * w, knob, w - knob); c.fillRect(x - .75 * dpr, knob, 1.5 * dpr, h); c.beginPath(); c.arc(x, knob, knob, 0, 7); c.fill();
  }

  function words() {
    const done = film >= LAST + AFTER;
    document.body.classList.toggle('playing', playing); $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    if (!begun) return;
    const h = hourAt(Math.min(film, LAST)), over = film >= LAST, n = over ? P + 1 : upTo(film);
    const now = over ? ['', 'Prime.', 'One of those five found it, 90 minutes after I rented it. In all: 26 computers, about $60.'] : SAID.findLast(x => x[0] <= h);
    set('when', over ? 'Saturday at 4:20 PM' : day.format((start + h * HOUR) * 1000)); 
    if ($('line').textContent !== now[1]) {
      set('line', now[1]); set('more', now[2]);
      if (playing && !CALM.matches) $('told').animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 450, easing: 'ease-out' });
    }
    set('count', over ? 'Try ' + fmt(P + 1) : fmt(n) + (n === 1 ? ' try' : ' tries'));
    $('meet').hidden = $('go').hidden = !done; $('skip').hidden = over; set('go', 'Play it again');
    const v = Math.round(h / END * 1000); if (+$('at').value !== v) $('at').value = v;
    $('at').setAttribute('aria-valuetext', minute.format((start + h * HOUR) * 1000) + ', ' + fmt(n) + ' tries');
  }
  const show = () => { draw(); words(); };
  function tick(t) {
    if (!playing) return;
    film = Math.min(LAST + AFTER, film + clamp((t - before) / 1000, 0, .1) * (film < LAST ? SPEEDS[speed] : 1)); before = t;       // Firefox can start the first frame a moment before the click
    if (film >= LAST + AFTER) playing = false;
    show(); if (playing) requestAnimationFrame(tick);
  }
  function begin() { begun = true; picked = -1; $('tip').hidden = true; document.body.classList.add('on'); }
  function play() { begin(); if (playing) return; if (film >= LAST + AFTER) film = 0; playing = true; before = performance.now(); requestAnimationFrame(tick); show(); }
  const pause = () => { playing = false; show(); }, toggle = () => playing ? pause() : play();
  const go = sec => { begin(); film = clamp(sec, 0, LAST + AFTER); if (film >= LAST + AFTER) playing = false; show(); };

  // Point at a star, or tap it, to see which try it was.
  function point(e) {
    if (playing || !N) return;
    const b = sky.getBoundingClientRect(), x = (e.clientX - b.left) * dpr, y = (e.clientY - b.top) * dpr, n = upTo(film), tip = $('tip'), was = picked;
    let best = -1, d = (e.pointerType === 'mouse' ? 7 : 16) * dpr; d *= d;
    for (let i = 0; i < n; i++) { const q = (X[i] - x) ** 2 + (Y[i] - y) ** 2; if (q < d || (i === P && q < (R * .17) ** 2)) { best = i; d = q; if (i === P) break; } }
    picked = best; if (picked !== was) draw();
    if (best < 0) { tip.hidden = true; return; }
    const m = took[best] / 60, head = document.createElement('b'); head.textContent = (best === P ? 'The prime, try ' : 'Try ') + fmt(best + 1);
    tip.replaceChildren(head, `${minute.format((start + at[best] * HOUR) * 1000)}. ${machines[who[best]][0]}, ${m < 1.5 ? 'about a minute' : Math.round(m) + ' minutes'}. ${best === P ? 'Prime.' : 'Not prime.'}`);
    // The words stand over the star, or under it at the top of the window.
    tip.hidden = false; const z = tip.getBoundingClientRect(), sx = b.left + X[best] / dpr, sy = b.top + Y[best] / dpr, off = best === P ? R * .2 / dpr + 8 : 14;
    tip.style.left = clamp(sx - z.width / 2, 8, innerWidth - z.width - 8) + 'px'; tip.style.top = (sy - z.height - off < 8 ? sy + off : sy - z.height - off) + 'px';
  }
  const unpick = () => { $('tip').hidden = true; if (picked >= 0) { picked = -1; draw(); } };
  sky.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') point(e); });
  sky.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') unpick(); });
  // A click on the sky stops the film, so there is time to look at that star.
  sky.addEventListener('click', e => { if (playing) pause(); point(e); });
  addEventListener('scroll', unpick, { passive: true });

  $('play').addEventListener('click', toggle); $('go').addEventListener('click', play);
  $('skip').addEventListener('click', () => { go(LAST); play(); $('play').focus({ preventScroll: true }); });
  $('speed').addEventListener('click', () => { speed = (speed + 1) % SPEEDS.length; set('speed', 'Speed ' + SPEEDS[speed] + '×'); $('speed').setAttribute('aria-label', 'Speed, ' + SPEEDS[speed] + ' times'); });
  // Press a kind of computer to see only its tries; press it again for all of them.
  const kinds = [...document.querySelectorAll('#key button')];
  kinds.forEach((b, k) => b.addEventListener('click', () => { only = only === k ? -1 : k; kinds.forEach((o, i) => o.setAttribute('aria-pressed', i === only)); $('key').classList.toggle('some', only >= 0); drawn = 0; s.clearRect(0, 0, W, H); draw(); }));

  // Dragging the time holds the film; it goes on from there when let go.
  const drop = () => { if (held) { held = false; if (film < LAST + AFTER) play(); } };
  $('at').addEventListener('input', () => { if (playing) held = true; playing = false; const v = +$('at').value; go(v >= 1000 ? LAST + AFTER : secondAt(v / 1000 * END)); });
  for (const e of ['change', 'pointerup', 'pointercancel', 'blur']) $('at').addEventListener(e, drop);
  $('at').addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !N) return;
    const b = $('track').getBoundingClientRect(), h = clamp((e.clientX - b.left) / b.width) * END, n = bars[Math.floor(h * 2)].reduce((a, x) => a + x), peek = $('peek');
    peek.textContent = `${minute.format((start + Math.floor(h * 2) / 2 * HOUR) * 1000)}, ${fmt(n)} tries in half an hour`; peek.hidden = false;
    peek.style.left = clamp(h / END * b.width - peek.offsetWidth / 2, 0, b.width - peek.offsetWidth) + 'px';
  });
  $('at').addEventListener('pointerleave', () => $('peek').hidden = true);

  // After a click on the player's buttons, Space still plays and pauses.
  $('player').addEventListener('click', e => { if (e.detail) document.activeElement.blur(); });
  // Space plays and pauses; the arrows go five seconds back or on.
  addEventListener('keydown', e => {
    if (!N || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (e.key === ' ' && !e.target.closest('button,a,summary')) { e.preventDefault(); if (!e.repeat) toggle(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go((begun ? film : 0) + (e.key === 'ArrowLeft' ? -5 : 5)); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
  let wide = 0; const fit = () => { if (N) { layout(); show(); } };
  new ResizeObserver(() => { const b = sky.getBoundingClientRect(), k = b.width * 1e4 + b.height; if (k !== wide) { wide = k; fit(); } }).observe(sky);

  fetch('tries.json').then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => {
    read(d); fit(); for (const id of ['go', 'play', 'at', 'speed']) $(id).disabled = false;
    if (location.hash === '#play') play();
    window.replay = { to: sec => { begin(); playing = false; film = sec; show(); }, seconds: LAST + AFTER };      // for making pictures of it
  }).catch(() => { set('more', 'The log of the search didn’t load. Please reload the page.'); });
})();
