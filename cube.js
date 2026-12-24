// A CFOP solver: cross, first two layers, OLL, PLL. It works out every solution here in the page.
// The OLL algorithms and seven of the PLLs are the ones in my timer.
const CFOP = (() => {
  // The 54 stickers. p is the small cube a sticker is on, n is the way it faces.
  const at = [], key = (p, n) => (p[0] + 1) * 9 + (p[1] + 1) * 3 + p[2] + 1 + 27 * (n[0] ? (n[0] > 0 ? 0 : 1) : n[1] ? (n[1] > 0 ? 2 : 3) : n[2] > 0 ? 4 : 5), where = {};
  for (const k of [0, 1, 2]) for (const s of [1, -1]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const n = [0, 0, 0], p = [0, 0, 0]; n[k] = s; p[k] = s; p[(k + 1) % 3] = a; p[(k + 2) % 3] = b;
    where[key(p, n)] = at.length; at.push({ p, n });
  }
  const id = (p, n) => where[key(p, n)];
  const spin = (v, k, s) => { const i = (k + 1) % 3, j = (k + 2) % 3, r = [...v]; r[i] = -s * v[j]; r[j] = s * v[i]; return r; };

  // Each letter: the line it turns around, which way, and which layers move.
  const TURN = { R: [0, -1, [1]], L: [0, 1, [-1]], U: [1, -1, [1]], D: [1, 1, [-1]], F: [2, -1, [1]], B: [2, 1, [-1]], M: [0, 1, [0]], E: [1, 1, [0]], S: [2, -1, [0]],
    r: [0, -1, [1, 0]], l: [0, 1, [-1, 0]], u: [1, -1, [1, 0]], d: [1, 1, [-1, 0]], f: [2, -1, [1, 0]], b: [2, 1, [-1, 0]], x: [0, -1, [-1, 0, 1]], y: [1, -1, [-1, 0, 1]], z: [2, -1, [-1, 0, 1]] };
  const count = (m) => (m[1] === '2' ? 2 : m[1] === "'" ? 3 : 1), name = (c, q) => c + ['', '', '2', "'"][q];
  const words = (s) => s.replace(/[()]/g, '').replace(/2'/g, '2').split(/\s+/).filter(Boolean);
  // Turns of the same layer in a row become one turn.
  const tidy = (ms) => { const o = []; for (const m of ms) { const l = o.at(-1); if (l && l[0] === m[0]) { o.pop(); const q = (count(l) + count(m)) % 4; if (q) o.push(name(m[0], q)); } else o.push(m); } return o; };
  const undo = (ms) => [...ms].reverse().map((m) => name(m[0], 4 - count(m)));
  const memo = {};
  const goes = (m) => memo[m] ??= (() => { // where each sticker goes
    const [k, s, layers] = TURN[m[0]], q = count(m);
    return Uint8Array.from(at, ({ p, n }) => { if (layers.includes(p[k])) for (let i = 0; i < q; i++) { p = spin(p, k, s); n = spin(n, k, s); } return id(p, n); });
  })();
  const run = (loc, ms) => { for (const m of ms) { const g = goes(m); loc = loc.map((x) => g[x]); } return loc; };
  const START = Uint8Array.from(at, (_, i) => i), U = [[], ['U'], ['U2'], ["U'"]];

  // Cross: how far every arrangement of the four edges is from done
  const edges = at.map((_, i) => i).filter((i) => at[i].p.filter(Boolean).length === 2), E = []; edges.forEach((x, i) => { E[x] = i; });
  const FACE = [...'URFDLB'].flatMap((c) => [1, 2, 3].map((q) => name(c, q)));
  const DOWN = [0, -1, 0], CROSS = [[0, -1, 1], [1, -1, 0], [0, -1, -1], [-1, -1, 0]].map((p) => id(p, DOWN));
  let far, hop;
  const measure = () => {
    hop = FACE.map((m) => Uint8Array.from(edges, (x) => E[goes(m)[x]])); far = new Uint8Array(24 ** 4).fill(99);
    let now = [CROSS.reduce((c, x) => c * 24 + E[x], 0)], d = 0; far[now[0]] = 0;
    while (now.length) {
      const next = []; d++;
      for (const c of now) { const a = (c / 13824) | 0, b = ((c / 576) | 0) % 24, e = ((c / 24) | 0) % 24, f = c % 24; for (const h of hop) { const t = ((h[a] * 24 + h[b]) * 24 + h[e]) * 24 + h[f]; if (far[t] === 99) { far[t] = d; next.push(t); } } }
      now = next;
    }
  };
  const crosses = (loc, most) => {
    if (!far) measure();
    const out = [], dive = (q, path) => {
      const d = far[((q[0] * 24 + q[1]) * 24 + q[2]) * 24 + q[3]];
      if (!d) { out.push(path); return; }
      for (let i = 0; i < 18 && out.length < most; i++) { const h = hop[i], t = [h[q[0]], h[q[1]], h[q[2]], h[q[3]]]; if (far[((t[0] * 24 + t[1]) * 24 + t[2]) * 24 + t[3]] < d) dive(t, [...path, FACE[i]]); }
    };
    dive(CROSS.map((x) => E[loc[x]]), []); return out;
  };

  // First two layers: a corner and its edge go into a slot together. Each way in only disturbs that slot and the top.
  const RING = 'FRBL', COST = { U: 10, R: 10, L: 11, F: 13, B: 18 }, price = (ms) => ms.reduce((s, m) => s + (COST[m[0]] ?? 12), 0);
  const step = (ms, slot) => ({ ms, slot, cost: price(ms), g: run(START, ms) });
  const WAYS = [1, 2, 3].map((q) => step(U[q], -1));
  for (let s = 0; s < 4; s++) for (const w of ["R U R'", "R U2 R'", "R U' R'", "F' U F", "F' U2 F", "F' U' F", "R' F R F'", "F R' F' R"]) WAYS.push(step(words(w).map((m) => (m[0] === 'U' ? m : RING[(RING.indexOf(m[0]) + s) % 4] + m.slice(1))), s));
  const SLOT = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, z]) => [id([x, -1, z], DOWN), id([x, 0, z], [0, 0, z])]);
  const insert = (loc, slot, open, limit) => {
    const [c, e] = SLOT[slot], from = loc[c] * 54 + loc[e], goal = c * 54 + e, best = { [from]: 0 }, came = {}, line = [[from]], ways = WAYS.filter((w) => w.slot < 0 || open.includes(w.slot));
    for (let d = 0; d < line.length && d < limit; d++) for (const t of line[d] ?? []) {
      if (best[t] !== d) continue;
      if (t === goal) { const path = []; for (let q = t; q !== from; q = came[q][0]) path.unshift(came[q][1]); return { cost: d, ms: path.flatMap((w) => w.ms) }; }
      const a = (t / 54) | 0, b = t % 54;
      for (const w of ways) { const n = w.g[a] * 54 + w.g[b], k = d + w.cost; if (!(best[n] <= k)) { best[n] = k; came[n] = [t, w]; (line[k] ??= []).push(n); } }
    }
    return null;
  };
  const pairs = (loc, limit) => { // tries the four pairs in every order
    let best = null, top = limit;
    const go = (at, open, cost, done) => {
      if (!open.length) { if (cost < top) { top = cost; best = { cost, done, loc: at }; } return; }
      for (const s of open) { const r = insert(at, s, open, top - cost); if (r) go(run(at, r.ms), open.filter((x) => x !== s), cost + r.cost, [...done, { slot: s, ms: tidy(r.ms) }]); }
    };
    go(loc, [0, 1, 2, 3], 0, []); return best;
  };

  // Last layer: the same table a person learns, one row per case.
  const OLL = "R U2 R' R' F R F' U2 R' F R F'|F R U R' U' F' f R U R' U' f'|y' f R U R' U' f' U' F R U R' U' F'|y' f R U R' U' f' U F R U R' U' F'|r' U2 R U R' U r|r U2 R' U' R U' r'|r U R' U R U2 r'|y2 r' U' R U' R' U2 r|y R U R' U' R' F R R U R' U' F'|R U R' U R' F R F' R U2 R'|M R U R' U R U2 R' U M'|y' M' R' U' R U' R' U2 R U' M|r U' r' U' r U r' F' U F|R' F R U R' F' R F U' F'|r' U' r R' U' R U r' U r|r U r' R U R' U' r U' r'|R U R' U R' F R F' U2 R' F R F'|y R U2 R' R' F R F' U2 M' U R U' r'|M U R U R' U' M' R' F R F'|r U R' U' M2 U R U' R' U' M'|R U R' U R U' R' U R U2 R'|R U2 R2' U' R2 U' R2' U' U' R|R2 D R' U2 R D' R' U2 R'|r U R' U' r' F R F'|y F' r U R' U' r' F R|y R U2 R' U' R U' R'|R U R' U R U2 R'|r U R' U' M U R U' R'|y R U R' U' R U' R' F' U' F R U R'|y2 F U R U2 R' U' R U2 R' U' F'|R' U' F U R U' R' F' R|S R U R' U' R' F R f'|R U R' U' R' F R F'|y2 R U R2 U' R' F R U R U' F'|R U2 R' R' F R F' R U2 R'|y2 L' U' L U' L' U L U L F' L' F|F R U' R' U' R U R' F'|R U R' U R U' R' U' R' F R F'|y L F' L' U' L U F U' L'|y R' F R U R' U' F' U R|y2 R U R' U R U2 R' F R U R' U' F'|R' U' R U' R' U2 R F R U R' U' F'|y R' U' F' U F R|f R U R' U' f'|F R U R' U' F'|R' U' R' F R F' U R|F' L' U' L U L' U' L U F|F R U R' U' R U R' U' F'|y2 r U' r2 U r2 U r2 U' r|r' U r2 U' r2 U' r2 U r'|f R U R' U' R U R' U' f'|y2 R' F' U' F U' R U R' U R|r' U' R U' R' U R U' R' U2 r|r U R' U R U' R' U R U2 r'|R U2 R2 U' R U' R' U2 F R F'|r U r' U R U' R' U R U' R' r U' r'|R U R' U' M' U R U' r'".split('|').map((a, i) => ({ name: `OLL ${i + 1}`, ms: tidy(words(a.replace(/^y['2]? /, ''))) }));
  const PLL = Object.entries({ 
    // these seven are from my timer
    Aa: "R' F R' B2 R F' R' B2 R2", Ab: "R2 B2 R F R' B2 R F' R", Ga: "R2 U R' U R' U' R U' R2 U' D R' U R D'", Gb: "R' U' R U D' R2 U R' U R U' R U' R2 D", Gc: "R2 U' R U' R U R' U R2 U D' R U' R' D", Gd: "R U R' U' D R2 U' R U' R' U R' U R2 D'", E: "R B' R' F R B R' F' R B R' F R B' R' F'",
    Ua: "M2 U M U2 M' U M2", Ub: "M2 U' M U2 M' U' M2", H: 'M2 U M2 U2 M2 U M2', Z: "M' U M2 U M2 U M' U2 M2", T: "R U R' U' R' F R2 U' R' U' R U R' F'", Y: "F R U' R' U' R U R' F' R U R' U' R' F R F'",
    F: "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R", Ja: "R' U L' U2 R U' R' U2 R L", Jb: "R U R' F' R U R' U' R' F R2 U' R'", Ra: "R U' R' U' R U R D R' U' R D' R' U2 R'", Rb: "R2 F R U R U' R' F' R U2 R' U2 R",
    V: "R' U R' U' R D' R' D R' U D' R2 U' R2 D R2", Na: "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'", Nb: "R' U R U' R' F' U' F R U R' F R' F' R U' R" }).map(([n, a]) => ({ name: `${n} perm`, ms: words(a) }));
  const LAST = at.map((_, i) => i).filter((i) => at[i].p[1] === 1 && at[i].p.filter(Boolean).length > 1), TOPS = LAST.filter((i) => at[i].n[1] === 1);
  const look = (loc) => TOPS.map((i) => loc[i]).sort((a, b) => a - b).join(), full = (loc) => LAST.map((i) => loc[i]).join();
  let oll, pll;
  const learn = () => {
    oll = { [look(START)]: { name: 'OLL skip', ms: [] } }; pll = {};
    for (const c of OLL) for (const a of U) { const k = look(run(START, undo([...a, ...c.ms]))), ms = tidy([...a, ...c.ms]); if (!oll[k] || (oll[k].ms.length > ms.length && oll[k].ms.length)) oll[k] = { name: c.name, ms }; }
    for (const b of U) pll[full(run(START, undo(b)))] = { name: 'PLL skip', ms: b };
    for (const c of PLL) for (const a of U) for (const b of U) { const ms = tidy([...a, ...c.ms, ...b]), k = full(run(START, undo([...a, ...c.ms, ...b]))); if (!pll[k] || (pll[k].name !== 'PLL skip' && pll[k].ms.length > ms.length)) pll[k] = { name: c.name, ms }; }
  };

  // White on top to scramble, then turned over, so the white cross is on the bottom.
  const over = goes('z2');
  const solve = (scramble) => {
    if (!oll) learn();
    const s = run(START, words(scramble)), loc = new Uint8Array(54);
    for (let i = 0; i < 54; i++) loc[over[i]] = over[s[i]];
    let best = null;
    for (const c of crosses(loc, 6)) { const cost = price(c), r = pairs(run(loc, c), best ? best.cost - cost : 9999); if (r) best = { cost: cost + r.cost, c, ...r }; }
    const steps = [{ name: 'Cross', ms: best.c }, ...best.done.map((d, i) => ({ name: `Pair ${i + 1}`, ms: d.ms }))];
    const o = oll[look(best.loc)], after = run(best.loc, o.ms), p = pll[full(after)];
    steps.push(o, p);
    if (run(after, p.ms).some((x, i) => x !== i)) throw new Error('not solved');
    return steps;
  };
  return { at, TURN, count, goes, run, words, solve, START, tables: () => { learn(); return { oll, pll, OLL, PLL, WAYS, SLOT, CROSS }; } };
})();

{
  // Draws the cube. Between turns it is one block; during a turn it is three slices, drawn back to front.
  const { at, TURN, count, goes, words, solve } = CFOP, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = { W: [246, 240, 255], Y: [240, 205, 92], G: [84, 172, 122], B: [82, 124, 214], R: [205, 84, 78], O: [230, 146, 74] };
  const SOLVED = at.map(({ n }) => (n[0] ? (n[0] > 0 ? 'R' : 'O') : n[1] ? (n[1] > 0 ? 'W' : 'Y') : n[2] > 0 ? 'G' : 'B'));
  const after = (c, m) => { const g = goes(m), r = [...c]; g.forEach((to, i) => { r[to] = c[i]; }); return r; };
  const yaw = .62, tilt = .5, far = 10;
  const eye = [Math.sin(yaw) * Math.cos(tilt) * far, Math.sin(tilt) * far, Math.cos(yaw) * Math.cos(tilt) * far];
  const picture = (canvas, scale, mid = .5) => {
    const g = canvas.getContext('2d'); let W = 0, H = 0, redo = () => {};
    const put = ([x, y, z]) => { // where a point in the room lands on the canvas
      const a = x * Math.cos(yaw) - z * Math.sin(yaw), b = x * Math.sin(yaw) + z * Math.cos(yaw), up = y * Math.cos(tilt) - b * Math.sin(tilt), near = y * Math.sin(tilt) + b * Math.cos(tilt), k = Math.min(W, H) * scale * far / (far - near);
      return [W * mid + a * k, H / 2 - up * k];
    };
    const shape = (pts, fill, round) => { g.beginPath(); for (const p of pts) g.lineTo(...put(p)); g.closePath(); g.fillStyle = g.strokeStyle = fill; g.lineWidth = round * Math.min(W, H) * scale; g.fill(); g.stroke(); };
    const draw = (colors, m, part) => {
      redo = () => draw(colors, m, part);
      if (!W) return;
      g.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round';
      const [k, s, moving] = m ? TURN[m[0]] : [1, 1, []], q = m ? [0, 1, 2, -1][count(m)] : 0, turn = s * q * part * Math.PI / 2, i = (k + 1) % 3, j = (k + 2) % 3;
      for (const [lo, hi] of m && moving.length < 3 ? [[-1, -1], [0, 0], [1, 1]] : [[-1, 1]]) {
        const goesNow = m && moving.includes(lo), c = goesNow ? Math.cos(turn) : 1, e = goesNow ? Math.sin(turn) : 0;
        const move = (v) => { const r = [...v]; r[i] = c * v[i] - e * v[j]; r[j] = e * v[i] + c * v[j]; return r; };
        const box = [[-1.5, 1.5], [-1.5, 1.5], [-1.5, 1.5]]; box[k] = [lo - .5, hi + .5];
        for (let a = 0; a < 3; a++) for (const side of [0, 1]) {
          const n = [0, 0, 0], o = (a + 1) % 3, u = (a + 2) % 3; n[a] = side ? 1 : -1;
          const corner = (x, y) => { const v = [0, 0, 0]; v[a] = box[a][side]; v[o] = box[o][x]; v[u] = box[u][y]; return move(v); }, face = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)], nn = move(n);
          if (nn.reduce((t, x, d) => t + x * (eye[d] - face[0][d]), 0) <= 0) continue; // facing away
          shape(face, '#0c0819', .06);
          if (Math.abs(box[a][side]) < 1.5) continue;
          const light = .66 + .34 * Math.max(0, nn[0] * .1 + nn[1] * .85 + nn[2] * .5);
          at.forEach((t, x) => {
            if (t.n[a] !== n[a] || t.p[k] < lo || t.p[k] > hi) return;
            const spot = (d, f) => { const v = [...t.p]; v[a] += n[a] * .505; v[o] += d * .345; v[u] += f * .345; return move(v); };
            shape([spot(-1, -1), spot(1, -1), spot(1, 1), spot(-1, 1)], `rgb(${INK[colors[x]].map((h) => Math.round(h * Math.min(1, light)))})`, .17);
          });
        }
      }
    };
    new ResizeObserver(() => { const d = Math.min(devicePixelRatio, 2.5); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * d; canvas.height = H * d; redo(); }).observe(canvas);
    return draw;
  };
  const ease = (x) => { x = Math.min(1, x / .92); return x * x * (3 - 2 * x); };

  // A list of turns with the time each one takes. at(ms) says which turn is happening and how far along it is.
  const reel = (turns, start) => {
    const looks = [start]; let t = 0;
    for (const x of turns) { x.from = t; t += x.ms; looks.push(x.m ? after(looks.at(-1), x.m) : looks.at(-1)); }
    return { turns, looks, long: t, at: (ms) => { let k = turns.findIndex((x) => ms < x.from + x.ms); if (k < 0) k = turns.length; return [k, k < turns.length ? (ms - turns[k].from) / turns[k].ms : 0]; } };
  };
  const show = (draw, r, ms) => { const [k, part] = r.at(ms), x = r.turns[k]; draw(r.looks[k], x?.m, ease(part)); return k; };

  // Each turn is one letter, with a space between scrambles.
  const packed = SCRAMBLES.split(' '), scrambleOf = (n) => [...packed[n]].map((c) => { const v = c.charCodeAt(0) - 65; return 'URFDLB'[(v / 3) | 0] + ['', '2', "'"][v % 3]; });
  const total = packed.length, solution = (i) => READY[i]?.map(([name, ms]) => ({ name, ms: ms ? ms.split(' ') : [] })) ?? solve(scrambleOf(i).join(' '));

  // The small cube on the Rubik’s card
  const small = document.getElementById('cube');
  if (small) {
    const draw = picture(small, .195); let r = null, ms = 0, last = 0, seen = false;
    const setup = () => {
      const scr = scrambleOf(total - 1), mixed = [...scr, 'z2'].reduce(after, SOLVED);
      r = reel([{ ms: 900 }, ...solution(total - 1).flatMap((s) => s.ms).map((m) => ({ m, ms: 260 })), { ms: 2600 }], mixed);
    };
    const tick = (now) => { if (!seen) return; ms = (ms + Math.min(now - last, 100)) % r.long; last = now; show(draw, r, ms); requestAnimationFrame(tick); };
    draw(after(SOLVED, 'z2'));
    if (!calm) new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) { if (!r) setup(); last = performance.now(); requestAnimationFrame(tick); } }, { threshold: .4 }).observe(small);
  }

  // The big cube: does the scramble, then solves it in the time I took
  const root = document.getElementById('solver'), list = document.getElementById('times');
  if (root && list) {
    const times = list.textContent.trim().split(/\s+/), secs = times.map((x) => (x === 'DNF' ? 20 : parseFloat(x) - (x.endsWith('+') ? 2 : 0)));
    const best = times.reduce((b, x, i) => (parseFloat(x) < parseFloat(times[b]) ? i : b), 0);
    const el = (id) => document.getElementById(id), big = el('cfop'), clock = el('clock'), go = el('go'), spot = el('spot'), num = el('num'), note = el('note'), script = el('script');
    root.hidden = false;
    const draw = picture(big, .2, .57);
    let r = null, begin = 0, now = 0, on = false, seen = false, last = 0, n = -1, marks = [], done = -1;
    const paint = () => {
      const k = show(draw, r, now), t = Math.min(Math.max(now - begin, 0), secs[n] * 1000), end = now >= r.long - 1 || times[n] === 'DNF';
      clock.textContent = end ? times[n] : (Math.floor(t / 10) / 100).toFixed(2);
      spot.value = now / r.long * 1000;
      if (k !== done) { done = k; for (const m of marks) { m.b.className = k > m.k ? 'did' : k === m.k ? 'on' : ''; } script.querySelectorAll('li').forEach((li) => li.classList.toggle('now', !!li.querySelector('.on'))); }
    };
    const button = () => { go.classList.toggle('stopped', !on); go.ariaLabel = go.title = on ? 'Pause' : 'Play'; };
    const tick = (t) => {
      if (!on || !seen) return;
      now = Math.min(r.long, now + Math.min(t - last, 100)); last = t;
      if (now >= r.long) { on = false; button(); }
      paint(); if (on) requestAnimationFrame(tick);
    };
    const play = (yes) => { on = yes; if (on && now >= r.long) now = 0; button(); if (on) { last = performance.now(); requestAnimationFrame(tick); } };
    const load = (i) => {
      n = i; now = 0; done = -1;
      const scr = scrambleOf(i), steps = solution(i), half = (m) => (m[1] === '2' ? 1.35 : 1), all = steps.flatMap((s) => s.ms).reduce((s, m) => s + half(m), 0);
      const turns = [{ ms: 500 }, ...scr.map((m) => ({ m, ms: 105 })), { ms: 350 }, { m: 'z2', ms: 600 }, { ms: 500 }];
      const rows = [{ name: 'Scramble', ms: scr, k: 1 }];
      for (const s of steps) { rows.push({ ...s, k: turns.length }); for (const m of s.ms) turns.push({ m, ms: secs[i] * 1000 * half(m) / all }); }
      r = reel(turns, SOLVED); begin = r.turns[scr.length + 3].from + 500;
      marks = [];
      script.replaceChildren(...rows.map((s) => {
        const li = document.createElement('li'), b = document.createElement('button'), p = document.createElement('span');
        b.type = 'button'; b.textContent = s.name; b.title = 'Start from here';
        b.addEventListener('click', () => { now = r.turns[s.k]?.from ?? r.long; done = -1; paint(); play(true); });
        s.ms.forEach((m, j) => { const e = document.createElement('i'); e.textContent = m; p.append(e, ' '); marks.push({ b: e, k: s.k + j }); });
        if (!s.ms.length) p.textContent = 'nothing to do';
        li.append(b, p); return li;
      }));
      num.value = i + 1; const mine = parseFloat(times[i]).toFixed(2);
      note.textContent = times[i] === 'DNF' ? 'I didn’t finish this one' : i === best ? `${mine} seconds, my fastest` : times[i].endsWith('+') ? `${mine} seconds, with two added as a penalty` : `I took ${mine} seconds`;
      big.ariaLabel = `A Rubik’s cube being scrambled and then solved. Solve ${i + 1}, ${times[i]}${times[i] === 'DNF' ? '' : ' seconds'}.`;
      paint();
    };
    // Picking a solve anywhere on the page plays it here.
    window.watchSolve = (i) => {
      load(i); play(true); document.dispatchEvent(new CustomEvent('solve', { detail: i }));
      const b = big.getBoundingClientRect();
      if (b.top < 0 || b.bottom > innerHeight) root.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    };
    go.addEventListener('click', () => play(!on));
    spot.addEventListener('input', () => { on = false; button(); now = spot.value / 1000 * r.long; paint(); });
    num.addEventListener('change', () => { const i = Math.round(num.value) - 1; if (i >= 0 && i < total) watchSolve(i); else num.value = n + 1; });
    root.querySelector('.picks').addEventListener('click', (e) => { const p = e.target.dataset.pick; if (p) watchSolve(p === 'best' ? best : p === 'last' ? total - 1 : Math.floor(Math.random() * total)); });
    // It gets ready a little before it is on screen, and starts by itself the first time.
    let first = true;
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); whenStill(() => { if (n < 0) load(best); }); } }, { rootMargin: '900px' }).observe(big);
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting; if (!seen) return;
      if (n < 0) load(best);
      if (first) { first = false; if (!calm) on = true; }
      play(on);
    }, { threshold: .5 }).observe(big);
  }
}
