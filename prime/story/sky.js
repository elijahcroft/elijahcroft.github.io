// What stands behind the meadow: the sky, the sun and what the sun turns into (the moon, a DVD, a number),
// and one star for every try that failed. A plain 2D canvas, repainted only when something in it changes.
//
//   const sky = storySky(canvas)
//   sky.draw({ sky, ground, hz, sun, show, halo, glow, disc, hub, read, bars, moon, stars, light, quiet })
//     sky     three colours, from the top to the horizon      ground  what shows between the blades at night
//     hz      how far down the horizon is, 0 to 1              sun     [x, y, r]
//     show    0 hides the sun; halo, glow: how strong the light around it is, and its colour
//     disc    0 is the sun or the moon as they are; 1 is covered in writing
//     hub     1: the writing is on a DVD, which opens from its middle; 0: on the moon itself
//     read    what is written on the DVD: 0 bytes, 1 digits      bars  how far the red bars have come
//     moon    0 is the sun, 1 is the moon
//     stars   how many stand in the sky, light: how bright they are       quiet   [x, y]: left of x and above y, words are standing, so stars are faint
function storySky(canvas) {
  const g = canvas.getContext('2d', { alpha: false }), css = (c, a = 1) => `rgba(${c.map(v => Math.round(v * 255))},${a})`;
  const span = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a))), RED = '#d92a14', INK = '#2b0a10', PAPER = '#fff1ea';
  let seed = 35443; const rand = () => { seed = seed * 1664525 + 1013904223 >>> 0; return seed / 4294967296; };
  let W = 0, H = 0, k = 1, drawn = '';

  // ---- what is written on the disc: rows of cells, each a byte or two digits ----
  const N = 15, cells = Array.from({ length: N * N }, (_, i) => ({ c: i % N, r: i / N | 0, byte: (rand() * 256 | 0).toString(16).padStart(2, '0'), pair: String(rand() * 100 | 0).padStart(2, '0'), turn: rand() }));
  // The bars a court might draw: [row, first cell, how many].
  const BARS = [[2, 4, 5], [3, 2, 9], [4, 9, 5], [5, 1, 4], [6, 0, 3], [7, 11, 4], [8, 0, 3], [8, 12, 2], [9, 1, 4], [10, 7, 6], [11, 3, 8], [12, 5, 4]];
  function disc(x, y, r, s) {
    const dvd = s.hub > .5, hub = dvd ? .36 : 0, w = 2 * r / N;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); if (dvd) { g.moveTo(x + r * .11, y); g.arc(x, y, r * .11, 0, 2 * Math.PI, true); } g.clip();
    // The moon keeps its face, only fainter, and the digits come out on it a few at a time.
    g.globalAlpha = dvd ? 1 : .62 * s.disc; g.fillStyle = PAPER; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1;
    // The two bright wedges every disc has.
    if (dvd) for (const [a, wide, tint] of [[-.95, .30, '#ffb7a3'], [-.62, .16, '#ffd3c4'], [2.19, .30, '#ffb7a3'], [2.52, .16, '#ffd3c4']]) { g.fillStyle = tint; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - wide / 2, a + wide / 2); g.fill(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const mono = `400 ${w * .62}px "Spline Sans Mono",monospace`, serif = `400 ${w * .86}px "Old Standard TT",serif`;
    for (const c of cells) {
      const u = (c.c + .5) / N * 2 - 1, v = (c.r + .5) / N * 2 - 1, d = Math.hypot(u, v);
      if (d > .93 || dvd && d < hub + .07) continue;
      const t = span(dvd ? s.read : s.disc, c.turn * .7, c.turn * .7 + .3), digits = !dvd || t >= .5;
      g.globalAlpha = dvd ? Math.abs(t * 2 - 1) : t; g.fillStyle = digits ? RED : INK; g.font = digits ? serif : mono; g.fillText(digits ? c.pair : c.byte, x + u * r, y + v * r);
    }
    g.globalAlpha = 1;
    if (dvd) {
      g.fillStyle = RED;
      BARS.forEach(([row, from, n], i) => { const t = span(s.bars, i / BARS.length * .7, i / BARS.length * .7 + .3); if (t > 0) g.fillRect(x - r + from * w, y - r + (row + .12) * w, n * w * t, w * .76); });
      g.fillStyle = '#ffd3c4'; g.beginPath(); g.arc(x, y, r * hub, 0, 7); g.fill(); g.strokeStyle = '#bd3822'; g.lineWidth = Math.max(1, r * .008); for (const q of [hub, hub * .62]) { g.beginPath(); g.arc(x, y, r * q, 0, 7); g.stroke(); }
    }
    g.restore();
  }

  // ---- the moon: NASA's map of it, in the site's own colours ----
  let face = null;
  const ready = fetch('moon.jpg').then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(createImageBitmap).then(map => {
    const c = document.createElement('canvas'), n = c.width = c.height = 760, q = c.getContext('2d', { willReadFrequently: true });
    q.drawImage(map, 0, 0, n, n);
    const im = q.getImageData(0, 0, n, n), d = im.data, dark = [238, 156, 135], light = [255, 243, 236];
    for (let i = 0; i < d.length; i += 4) { const t = span(d[i] / 255, .04, .86); for (let j = 0; j < 3; j++) d[i + j] = dark[j] + (light[j] - dark[j]) * t; }
    q.putImageData(im, 0, 0); face = c; drawn = '';
  }).catch(console.error);

  // ---- one star for every number that was not prime ----
  const STARS = 35442, spots = Array.from({ length: STARS }, () => {
    const river = rand() < .55; let x = rand(), y = rand();                 // about half of them gather in the river of stars
    if (river) { y = .08 + x * .55 + (rand() + rand() + rand() - 1.5) * .42; if (y < 0 || y > 1) y = rand(); }
    const big = rand(); return [x, y, big > .996 ? 3.4 : big > .97 ? 2.3 : big > .8 ? 1.5 : 1, rand()];
  });
  const night = document.createElement('canvas'), n2 = night.getContext('2d'); let up = 0, laid = '';
  function starsTo(n, s) {
    const key = [W, H, k, s.hz, s.quiet].join();
    if (key !== laid || n < up - 4000) { laid = key; up = 0; night.width = canvas.width; night.height = canvas.height; n2.setTransform(k, 0, 0, k, 0, 0); }
    const put = i => { const [a, b, big] = spots[i]; return [a * W, b * s.hz * H * 1.02, big]; };
    for (; up > n; up--) { const [x, y, big] = put(up - 1); n2.clearRect(x - big, y - big, 2 * big, 2 * big); }
    for (; up < n; up++) {
      const [x, y, big] = put(up), hue = spots[up][3], low = 1 - .7 * span(y / H, s.hz - .3, s.hz);
      const hush = 1 - .8 * (1 - span(x / W, s.quiet[0] - .12, s.quiet[0] + .06)) * (1 - span(y / H, s.quiet[1] - .1, s.quiet[1] + .04));
      n2.globalAlpha = (big > 1.4 ? .95 : .62) * low * hush; n2.fillStyle = hue < .3 ? '#ff9478' : hue < .65 ? '#ffd3c4' : '#fff1ea';
      if (big > 1.4) { n2.beginPath(); n2.arc(x, y, big / 2, 0, 7); n2.fill(); } else n2.fillRect(x, y, big, big);
    }
  }

  function draw(s) {
    if (!W) return;
    const key = JSON.stringify([s.sky, s.ground, s.hz, s.sun, s.show, s.halo, s.glow, s.disc, s.hub > .5, s.read, s.bars, s.moon, s.light, Math.round(s.stars)]);
    if (key === drawn) return;
    drawn = key; g.setTransform(k, 0, 0, k, 0, 0);
    const level = s.hz * H, air = g.createLinearGradient(0, 0, 0, level);
    s.sky.forEach((c, i) => air.addColorStop([0, .5, 1][i], css(c)));
    g.fillStyle = air; g.fillRect(0, 0, W, H);
    if (s.stars > 0 && s.light > 0) { starsTo(Math.min(STARS, Math.round(s.stars)), s); g.globalAlpha = s.light; g.drawImage(night, 0, 0, W, H); g.globalAlpha = 1; }
    const [x, y, r] = s.sun;
    if (s.show > 0) {
      g.globalAlpha = s.show;
      if (s.halo > 0) { const far = r * 3.5, light = g.createRadialGradient(x, y, r, x, y, far); for (const [at, a] of [[0, .6], [.35, .34], [.7, .1], [1, 0]]) light.addColorStop(at, css(s.glow, a * s.halo)); g.fillStyle = light; g.fillRect(x - far, y - far, 2 * far, 2 * far); }
      if (s.disc < 1 || s.hub < .5) {
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        if (s.moon > 0 && face) { g.globalAlpha = s.show * s.moon; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.drawImage(face, x - r, y - r, 2 * r, 2 * r); g.restore(); }
      }
      if (s.disc > 0 && s.hub < .5) disc(x, y, r, s);
      else if (s.disc > 0) {
        // The disc opens over the sun from its middle, and closes the same way.
        g.globalAlpha = s.show; g.save(); g.beginPath(); g.arc(x, y, (r + 1) * s.disc, 0, 7); g.clip();
        g.fillStyle = air; g.beginPath(); g.arc(x, y, r + 1, 0, 7); g.fill(); disc(x, y, r, s); g.restore();
      }
      g.globalAlpha = 1;
    }
    // The land, whose edge rolls exactly as the meadow's does.
    g.fillStyle = css(s.ground); g.beginPath(); g.moveTo(0, H);
    for (let i = 0; i <= 60; i++) { const u = i / 60; g.lineTo(u * W, level + (Math.sin(u * 5 + 1) + .5 * Math.sin(u * 11)) * H * .016 + 1); }
    g.lineTo(W, H); g.fill();
  }
  function fit() {
    W = canvas.clientWidth; H = canvas.clientHeight; k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / Math.max(1, W * H)));
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); drawn = laid = '';
  }
  return { draw, fit, ready, again() { drawn = ''; } };
}
