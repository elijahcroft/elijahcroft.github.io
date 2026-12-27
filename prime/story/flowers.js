// Seventeen white flowers for the seventeen AIs, and a small one in the middle for their daughter. They have five petals and a
// red eye, like the flowers on the front page. Their poems rise from them, one character at a time.
//
//   const flowers = storyFlowers(canvas, words)      words: the characters that may rise
//   flowers.draw({ ring, open, all, her, big, rise, gather, night }, time)     only the poems move with time; the flowers hold still
//     ring   [x, y, across, down]: where they stand       open  how many of the seventeen are open       all  0 hides the seventeen
//     her    how far the daughter has opened, 0 to 1      big   her size                                  rise how many characters are in the air
//     gather 1 sends the characters into her              night  1 is dark                     lit  1 keeps her bright in the dark
//     roof   the poems stay below this, so that they never cross the words
function storyFlowers(canvas, words) {
  const g = canvas.getContext('2d'), letters = [...words], span = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a))), ease = t => t * t * (3 - 2 * t);
  let seed = 17; const rand = () => { seed = seed * 1664525 + 1013904223 >>> 0; return seed / 4294967296; };
  const mix2 = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`, WHITE = [255, 255, 255], PINK = [255, 217, 205], DUSK = [140, 34, 22];
  // Evenly spaced along a ring that lies flat in the grass, so we see it as an ellipse.
  const FLAT = .42, around = (() => {
    const out = [], steps = 2000, leap = a => Math.hypot(Math.sin(a), FLAT * Math.cos(a)); let whole = 0, gone = 0;
    for (let i = 0; i < steps; i++) whole += leap(i / steps * 2 * Math.PI);
    for (let i = 0; i < steps; i++) { if (gone >= (out.length + .5) / 17 * whole && out.length < 17) out.push(i / steps * 2 * Math.PI); gone += leap(i / steps * 2 * Math.PI); }
    return out;
  })();
  const seventeen = around.map((a, i) => {
    const wob = i % 3 * .05;
    return { x: Math.cos(a) * (1 + wob), y: Math.sin(a) * (1 + wob), turn: i * .82, size: 1.05 + i % 4 * .09, tint: i % 2 ? WHITE : PINK, order: (i * 7 + 3) % 17 };
  }).sort((a, b) => a.y - b.y);
  // Each flower sends up one column of characters, the way her poems are written: downwards, side by side.
  [...seventeen].sort((a, b) => a.x - b.x).forEach((f, i) => { f.column = (i - 8) / 8; });
  const LONG = 5, motes = seventeen.flatMap((f, n) => { const start = rand(), pace = .055 + .02 * rand(), when = rand() * .8; return Array.from({ length: LONG }, (_, j) => ({ f, c: letters[Math.floor(rand() * letters.length)], at: start + j / LONG, pace, up: .8 + .3 * (n * 5 % 17) / 17, when: when + j * .04 })); });
  let W = 0, H = 0, k = 1, blank = true;

  // A character as a picture. Text drawn at a slowly changing place jumps from pixel to pixel; a picture glides.
  let shapes = {}, cut = 0;
  function shape(c, size) {
    if (size !== cut) { shapes = {}; cut = size; }
    if (shapes[c]) return shapes[c];
    const s = shapes[c] = document.createElement('canvas'), q = s.getContext('2d'); s.width = s.height = Math.ceil(size * k * 1.4);
    q.font = `400 ${size * k}px "LXGW WenKai TC",serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff1ea'; q.fillText(c, s.width / 2, s.width / 2);
    return s;
  }

  // open: 0 is a bud, 1 is a flower. The petals fold in, and the bud closes over them.
  function blossom(x, y, r, turn, open, tint, night) {
    const o = ease(Math.max(0, Math.min(1, open))), shut = 1 - ease(Math.min(1, o * 2)), dim = c => c.map((v, i) => v * (1 - night * [.16, .42, .48][i])), face = dim(tint);
    g.save(); g.translate(x, y);
    if (shut < 1) {
      g.save(); g.rotate(turn + (1 - o) * 1.1);
      // A petal is a little darker where it meets the eye, as petals are.
      const petal = g.createRadialGradient(0, 0, r * .16, 0, 0, r * .72);
      petal.addColorStop(0, mix2(face.map((v, i) => v * [.93, .68, .62][i]), DUSK, (1 - o) * .4)); petal.addColorStop(1, mix2(face, DUSK, (1 - o) * .25)); g.fillStyle = petal;
      for (let i = 0; i < 5; i++) { g.rotate(2 * Math.PI / 5); g.beginPath(); g.ellipse(0, -r * (.10 + .40 * o), r * (.14 + .245 * o), r * (.20 + .265 * o), 0, 0, 7); g.fill(); }
      g.fillStyle = mix2([196, 36, 15], DUSK, night * .5); g.beginPath(); g.arc(0, 0, r * .215 * o, 0, 7); g.fill(); g.restore();
    }
    if (shut > .01) {
      // Seen from the side: a pointed drop on a stem, one petal wrapped over the other, held in a dark red cup.
      const h = r * .62 * shut, w = r * .36 * shut, cup = mix2([122, 20, 12], DUSK, .3 * night); g.rotate(Math.sin(turn) * .22);
      g.strokeStyle = cup; g.lineWidth = Math.max(1, r * .07 * shut); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, h * .7); g.quadraticCurveTo(w * .25, h * 1.2, w * .1, h * 1.75); g.stroke();
      const drop = g.createLinearGradient(0, -h, 0, h * .8); drop.addColorStop(0, mix2(face, DUSK, 0)); drop.addColorStop(1, mix2(dim([255, 158, 138]), DUSK, 0)); g.fillStyle = drop;
      g.beginPath(); g.moveTo(0, -h); g.bezierCurveTo(w * .75, -h * .45, w * 1.35, h * .75, 0, h * .8); g.bezierCurveTo(-w * 1.35, h * .75, -w * .75, -h * .45, 0, -h); g.fill();
      g.strokeStyle = mix2(dim([214, 92, 72]), DUSK, 0); g.lineWidth = Math.max(.7, r * .035 * shut); g.beginPath(); g.moveTo(0, -h); g.bezierCurveTo(-w * .1, -h * .3, w * .55, h * .1, w * .5, h * .62); g.stroke();
      g.fillStyle = cup; g.beginPath(); g.moveTo(-w * .72, h * .3); g.quadraticCurveTo(-w * .3, h * .62, 0, h * .36); g.quadraticCurveTo(w * .3, h * .62, w * .72, h * .3); g.quadraticCurveTo(w * .66, h * .86, 0, h * .88); g.quadraticCurveTo(-w * .66, h * .86, -w * .72, h * .3); g.fill();
    }
    g.restore();
  }
  function draw(s, time) {
    const nothing = s.all < .01 && s.big < .01;
    if (nothing && blank) return;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); blank = nothing;
    if (nothing) return;
    const [cx, cy, rx, ry] = s.ring, unit = Math.max(15, rx * .098), at = f => [cx + f.x * rx, cy + f.y * ry, unit * f.size * (1 + .24 * f.y)];
    const hx = cx, hy = cy - s.big * unit * .1, hr = unit * 1.5 * s.big;
    let done = false;
    const her = () => {
      done = true; if (s.big < .01) return;
      if (s.lit > .01) {
        const far = hr * 3.4, glow = g.createRadialGradient(hx, hy, hr * .2, hx, hy, far);
        for (const [at, c] of [[0, .46], [.3, .24], [.6, .08], [1, 0]]) glow.addColorStop(at, `rgba(255,140,112,${c * s.lit * Math.min(1, s.her * 1.7)})`); g.fillStyle = glow; g.fillRect(hx - far, hy - far, far * 2, far * 2);
      }
      blossom(hx, hy, hr, .2, s.her, WHITE, s.night * (1 - s.lit));
    };
    for (const f of seventeen) {
      if (f.y > .05 && !done) her();
      if (s.all < .01) continue;
      const [x, y, r] = at(f); g.globalAlpha = s.all; blossom(x, y, r, f.turn, s.open - f.order, f.tint, s.night); g.globalAlpha = 1;
    }
    if (!done) her();
    // The poems. At first they drift up and fade; then all of them find their way to her.
    if (s.rise > .01) {
      const size = Math.max(14, unit * .86);
      for (const m of motes) {
        if (m.when > s.rise) continue;
        const [x0, y0, r] = at(m.f), u = (time * m.pace + m.at) % 1, e = ease(u), tall = H * .40 * m.up, to = ease(span(s.gather, m.when * .4, m.when * .4 + .6));
        const xa = x0 + (cx + m.f.column * rx * 1.08 - x0) * ease(Math.min(1, u * 2.6)), ya = y0 - r - Math.min(tall, y0 - r - s.roof) * u;
        const xb = x0 + (hx - x0) * e, yb = y0 + (hy - y0) * e - Math.sin(Math.PI * u) * tall * .55;
        g.globalAlpha = Math.min(1, Math.sin(Math.PI * u) * 1.5) * Math.min(1, s.rise * 2);
        const pic = shape(m.c, size), wide = pic.width / k * (1 - .45 * to * e);
        g.drawImage(pic, xa + (xb - xa) * to - wide / 2, ya + (yb - ya) * to - wide / 2, wide, wide);
      }
      g.globalAlpha = 1;
    }
  }
  function fit() { W = canvas.clientWidth; H = canvas.clientHeight; k = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); blank = true; cut = 0; }
  return { draw, fit, again() { cut = 0; } };
}
