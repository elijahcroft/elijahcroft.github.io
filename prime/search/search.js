// A replay of the search from its own log. tries.json lists every try in the order it finished: which computer ran it,
// how many seconds after the one before it finished, and how many seconds it took.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const HOUR = 3600, END = 64.0122, ZONE = 'America/Los_Angeles';      // END: when the prime was found, in hours from the start
  const COLORS = ['#ff8a6c', '#fff1ea', '#b0b2ff'];
  // The pace: [hour of the search, second of the film]. An hour a second, faster through the quiet stretch, slower for the end.
  const PACE = [[0, 0], [22, 22], [62.4, 46], [END, 54]], LAST = PACE.at(-1)[1], AFTER = 1.6;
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
  let N = 0, P = 0, start = 0, machines, who, group, at, shown, took, X, Y, W = 0, H = 0, R = 0, dot = 1, dpr = 1, dots = [], drawn = 0;
  let film = LAST + AFTER, playing = false, before = 0, begun = false, bars = [];

  function read(d) {
    start = d.start; P = d.prime; N = d.gap.length; machines = d.machines; took = d.took;
    who = Uint8Array.from(d.who, ch => ch.charCodeAt(0) - 97); group = who.map(m => machines[m][1]);
    at = new Float64Array(N); shown = new Float64Array(N); let t = 0;
    for (let i = 0; i < N; i++) { t += d.gap[i]; at[i] = t / HOUR; }
    // When each star appears in the film. The 57 that finished after the prime arrive while its flower opens.
    for (let i = 0; i < N; i++) shown[i] = i <= P ? Math.min(secondAt(at[i]), LAST) : LAST + (i - P) / (N - P) * AFTER * .8;
    bars = Array.from({ length: 129 }, () => [0, 0, 0]);
    for (let i = 0; i < N; i++) if (at[i] < 64.5) bars[Math.floor(at[i] * 2)][group[i]]++;
  }

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 3);
    const box = sky.getBoundingClientRect(); W = Math.round(box.width * dpr); H = Math.round(box.height * dpr);
    sky.width = still.width = W; sky.height = still.height = H; R = Math.min(W, H) / 2 - 3 * dpr;
    const hole = N * .014, turn = Math.PI * (3 - Math.sqrt(5)); X = new Float32Array(N); Y = new Float32Array(N);
    for (let i = 0; i < N; i++) {                         // the first try is on the rim, the last before the prime is next to it
      const k = i === P ? 0 : i < P ? P - 1 - i : i, r = R * Math.sqrt((k + hole + .5) / (N + hole));
      X[i] = i === P ? W / 2 : W / 2 + r * Math.cos(k * turn); Y[i] = i === P ? H / 2 : H / 2 + r * Math.sin(k * turn);
    }
    dot = Math.max(.75 * dpr, R * Math.sqrt(Math.PI / N) * .37);
    dots = COLORS.map(color => { const e = document.createElement('canvas'), z = e.width = e.height = Math.ceil(dot * 2) + 2, q = e.getContext('2d'); q.fillStyle = color; q.beginPath(); q.arc(z / 2, z / 2, dot, 0, 7); q.fill(); return e; });
    drawn = 0; s.clearRect(0, 0, W, H);
    const b = chart.getBoundingClientRect(); chart.width = Math.round(b.width * dpr); chart.height = Math.round(b.height * dpr);
    [0, 23.67, 47.67].forEach((h, i) => $('days').children[i].style.left = h / END * 100 + '%');
  }

  const upTo = sec => { let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (shown[m] <= sec) lo = m + 1; else hi = m; } return lo; };
  const FADE = .7;
  function draw() {
    const n = upTo(film), old = upTo(film - FADE);
    if (old < drawn) { drawn = 0; s.clearRect(0, 0, W, H); }
    s.globalAlpha = .82;
    for (; drawn < old; drawn++) if (drawn !== P) { const e = dots[group[drawn]]; s.drawImage(e, X[drawn] - e.width / 2, Y[drawn] - e.width / 2); }
    g.clearRect(0, 0, W, H); g.drawImage(still, 0, 0);
    for (let i = old; i < n; i++) if (i !== P) {          // a new star comes up large and settles into its place
      const a = clamp((film - shown[i]) / FADE), e = dots[group[i]], z = e.width * (1 + 1.5 * (1 - a) ** 2);
      g.globalAlpha = .82 * Math.min(1, a * 4); g.drawImage(e, X[i] - z / 2, Y[i] - z / 2, z, z);
    }
    g.globalAlpha = 1;
    if (film > LAST) flower(ease((film - LAST) / 1.3));
    hours();
  }

  function flower(open) {
    const r = R * .1 * (.25 + .75 * open), x = W / 2, y = H / 2;
    const halo = g.createRadialGradient(x, y, 0, x, y, R * .42); halo.addColorStop(0, `rgba(255,190,165,${.6 * open})`); halo.addColorStop(.3, `rgba(255,140,110,${.22 * open})`); halo.addColorStop(1, 'rgba(255,120,90,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    g.save(); g.translate(x, y); g.globalAlpha = Math.min(1, open * 3);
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
    const step = w / (END * 2), high = h - 3 * dpr;
    bars.forEach((b, i) => { let y = h; const x = i * step;
      b.forEach((n, k) => { const z = n / top * high; c.fillStyle = COLORS[k]; c.globalAlpha = i / 2 < now ? 1 : .28; c.fillRect(x, y - z, Math.max(1, Math.min(step, w - x) - dpr), z); y -= z; }); });
    c.globalAlpha = 1; c.fillStyle = '#ffffff'; const x = clamp(now / END * w, dpr, w - dpr); c.fillRect(x - dpr, 0, 2 * dpr, h);
  }

  function words() {
    if (!begun) return;
    const h = hourAt(Math.min(film, LAST)), over = film >= LAST, n = over ? P + 1 : upTo(film);
    const now = over ? ['', 'Prime.', 'One of those five found it, 90 minutes after I rented it. In all: 26 computers, about $60.'] : SAID.findLast(x => x[0] <= h);
    set('when', over ? 'Saturday at 4:20 PM' : day.format((start + h * HOUR) * 1000)); set('line', now[1]); set('more', now[2]);
    set('count', over ? 'Try ' + fmt(P + 1) : fmt(n) + (n === 1 ? ' try' : ' tries')); $('count').hidden = false;
    $('meet').hidden = film < LAST + AFTER;
    set('play', playing ? 'Pause' : film >= LAST + AFTER ? 'Play it again' : 'Keep playing');
    const v = Math.round(h / END * 1000); if (+$('at').value !== v) $('at').value = v;
    $('at').setAttribute('aria-valuetext', minute.format((start + h * HOUR) * 1000) + ', ' + fmt(n) + ' tries');
  }
  const show = () => { draw(); words(); };
  function tick(t) {
    if (!playing) return;
    film = Math.min(LAST + AFTER, film + clamp((t - before) / 1000, 0, .1)); before = t;       // Firefox can start the first frame a moment before the click
    if (film >= LAST + AFTER) playing = false;
    show(); if (playing) requestAnimationFrame(tick);
  }
  function begin() { begun = true; document.body.classList.add('on'); }
  function play() { begin(); $('tip').hidden = true; if (film >= LAST + AFTER) film = 0; playing = true; before = performance.now(); requestAnimationFrame(tick); show(); }
  const pause = () => { playing = false; show(); };

  // Point at a star, or tap it, to see which try it was.
  function point(e) {
    if (playing || !N) return;
    const b = sky.getBoundingClientRect(), x = (e.clientX - b.left) * dpr, y = (e.clientY - b.top) * dpr, n = upTo(film), tip = $('tip');
    let best = -1, d = (e.pointerType === 'mouse' ? 7 : 16) * dpr; d *= d;
    for (let i = 0; i < n; i++) { const q = (X[i] - x) ** 2 + (Y[i] - y) ** 2; if (q < d || (i === P && q < (R * .08) ** 2)) { best = i; d = q; if (i === P) break; } }
    if (best < 0) { tip.hidden = true; return; }
    const m = took[best] / 60, head = document.createElement('b'); head.textContent = (best === P ? 'The prime, try ' : 'Try ') + fmt(best + 1);
    tip.replaceChildren(head, `${minute.format((start + at[best] * HOUR) * 1000)}. ${machines[who[best]][0]}, ${m < 1.5 ? 'about a minute' : Math.round(m) + ' minutes'}. ${best === P ? 'Prime.' : 'Not prime.'}`);
    tip.hidden = false; const z = tip.getBoundingClientRect();
    tip.style.left = clamp(e.clientX + 14, 8, innerWidth - z.width - 8) + 'px'; tip.style.top = (e.clientY - z.height - 14 < 8 ? e.clientY + 18 : e.clientY - z.height - 14) + 'px';
  }
  sky.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') point(e); });
  sky.addEventListener('pointerdown', point); sky.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') $('tip').hidden = true; });
  addEventListener('scroll', () => $('tip').hidden = true, { passive: true });

  $('play').addEventListener('click', () => playing ? pause() : play());
  $('at').addEventListener('input', () => { begin(); playing = false; const v = +$('at').value; film = v >= 1000 ? LAST + AFTER : secondAt(v / 1000 * END); show(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
  let wide = 0; const fit = () => { if (N) { layout(); show(); } };
  new ResizeObserver(() => { const b = sky.getBoundingClientRect(), k = b.width * 1e4 + b.height; if (k !== wide) { wide = k; fit(); } }).observe(sky);

  fetch('tries.json').then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => {
    read(d); fit(); $('play').disabled = $('at').disabled = false;
    if (location.hash === '#play') play();
    window.replay = { to: sec => { begin(); playing = false; film = sec; show(); }, seconds: LAST + AFTER };      // for making pictures of it
  }).catch(() => { set('more', 'The log of the search didn’t load. Please reload the page.'); });
})();
