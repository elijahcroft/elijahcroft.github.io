// The number as a sheet of digits with a zipper down the middle. It opens like a jacket, on whatever lies behind the canvas.
//
//   const zip = zipper({ canvas, digits, colors, font })     colors: { sheet: [dark, light], ink, tape, teeth, pull }
//   zip.open(seconds, to)  runs the pull down and parts the two halves, all the way unless `to` is less than 1; returns a promise
//   zip.pose(t)            holds it part open, from 0 to 1
//
// The sheet is drawn once and then only slid about, so nothing on it shimmers.
function zipper({ canvas, digits, colors, font = '"Old Standard TT",serif' }) {
  const sheet = document.createElement('canvas'), g = canvas.getContext('2d'), clamp = v => Math.max(0, Math.min(1, v)), ease = t => t * t * (3 - 2 * t);
  const mix = (a, b, m) => `rgb(${[16, 8, 0].map(s => Math.round((parseInt(a.slice(1), 16) >> s & 255) * (1 - m) + (parseInt(b.slice(1), 16) >> s & 255) * m))})`;
  const round = (c, ...box) => c.roundRect ? c.roundRect(...box) : c.rect(...box);   // older browsers get square corners
  let W = 0, H = 0, r = 1, tooth = 12, tape = 13, at = 0;   // at: 0 is closed, 1 is open

  function sew() {
    W = canvas.clientWidth; H = canvas.clientHeight; r = Math.min(2, devicePixelRatio || 1);
    if (!W || !H) return;
    canvas.width = sheet.width = Math.round(W * r); canvas.height = sheet.height = Math.round(H * r);
    const c = sheet.getContext('2d'), size = Math.max(23, Math.min(34, W / 19)), cols = 2 * Math.ceil(W / size / 2), rows = Math.ceil(H / size), w = W / cols, h = H / rows;
    c.setTransform(r, 0, 0, r, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `400 ${h * .72}px ${font}`;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      c.fillStyle = mix(...colors.sheet, digits[i] / 9); c.fillRect(Math.floor(x * w * r) / r, Math.floor(y * h * r) / r, w + 1, h + 1);
      c.fillStyle = colors.ink; c.fillText(digits[i], (x + .5) * w, (y + .54) * h);
    }
    // Teeth on the left half and on the right half take turns.
    tape = Math.max(10, size * .42); tooth = Math.max(9, size * .36);
    c.fillStyle = colors.tape; c.fillRect(W / 2 - tape, 0, 2 * tape, H);
    c.fillStyle = colors.teeth;
    for (let y = 0, k = 0; y < H; y += tooth / 2 + 1, k++) { const side = k % 2 ? 1 : -1; c.beginPath(); round(c, side < 0 ? W / 2 - tape * .62 : W / 2 - tape * .3, y, tape * .92, tooth / 2 - .5, 1.5); c.fill(); }
    draw();
  }
  function draw() {
    const reach = H * .75, y0 = at * (H + reach), wide = W / 2 - Math.max(14, W * .055), gap = y => wide * ease(clamp((y0 - y) / reach));
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    const BANDS = at > 0 ? 40 : 1, edge = b => Math.round(canvas.height * b / BANDS);
    for (let b = 0; b < BANDS; b++) {
      const top = edge(b), bottom = edge(b + 1), a = gap(top / r) * r, slope = (gap(bottom / r) * r - a) / (bottom - top), half = canvas.width / 2;
      for (const side of [-1, 1]) {
        g.save(); g.beginPath(); g.rect(0, top, canvas.width, bottom - top); g.clip();
        g.setTransform(1, 0, side * slope, 1, side * (a - slope * top), 0);
        g.beginPath(); g.rect(side < 0 ? 0 : half, top - 1, half, bottom - top + 2); g.clip();
        g.drawImage(sheet, 0, 0); g.restore();
      }
    }
    if (y0 < H + 60) pull(Math.max(tape * 1.1, y0));
  }
  function pull(y) {
    const s = tape;
    g.setTransform(r, 0, 0, r, 0, 0); g.save(); g.translate(W / 2, y);
    g.shadowColor = '#2b0a1066'; g.shadowBlur = 10 * r; g.shadowOffsetY = 3 * r;
    g.fillStyle = colors.pull;
    g.beginPath(); g.moveTo(-s * 1.25, -s); g.quadraticCurveTo(0, -s * 1.5, s * 1.25, -s); g.lineTo(s * .8, s); g.quadraticCurveTo(0, s * 1.3, -s * .8, s); g.closePath(); g.fill();
    g.beginPath(); round(g, -s * .62, s * .5, s * 1.24, s * 3.6, s * .5); round(g, -s * .26, s * 2.6, s * .52, s, s * .26); g.fill('evenodd');
    g.restore();
  }
  new ResizeObserver(() => { if (canvas.clientWidth !== W || canvas.clientHeight !== H) sew(); }).observe(canvas);
  sew();
  return {
    pose(t) { at = t; draw(); },
    open(seconds, to = 1) {
      const began = performance.now(), from = at, swift = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
      return new Promise(done => { const frame = now => { const t = seconds ? clamp((now - began) / 1000 / seconds) : 1; at = from + (to - from) * swift(t); draw(); if (t < 1) requestAnimationFrame(frame); else done(); }; requestAnimationFrame(frame); });
    },
  };
}
