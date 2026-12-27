// The wall of digits: every digit of a number as one square. It zooms from the whole number into single digits,
// and a lens shows the real digits under the mouse. It knows nothing about the rest of the page.
//
//   const wall = digitWall({ canvas, lens, colors, font, onLook, onLeave, onPick });
//   wall.show(digits, split, marked, dim)   split: where the padding starts; marked: a digit to pick out, or -1; dim: darken the rest
//   wall.also(places)                  more digits to pick out, however many
//   wall.pose(index, t, size, aim)          hold the zoom at t, from 0 (the whole number) to 1 (this digit, size px wide, with that digit at `aim`, parts of the way across and down)
//   wall.zoom(index, seconds)          fly from the whole number into one digit; returns a promise
//   wall.out(seconds)                  and back out again

const mix = (a, b, m) => [16, 8, 0].map(s => Math.round((parseInt(a.slice(1), 16) >> s & 255) * (1 - m) + (parseInt(b.slice(1), 16) >> s & 255) * m));

// n cells filling a W by H box, as one small picture with a pixel for each cell.
function mosaic(n, W, H, shade) {
  const cols = Math.ceil(Math.sqrt(n * W / H)), rows = Math.ceil(n / cols), picture = document.createElement('canvas');
  picture.width = cols; picture.height = rows;
  const c = picture.getContext('2d'), im = c.createImageData(cols, rows);
  for (let i = 0, d = im.data; i < n; i++) { const s = shade(i), j = i * 4; d[j] = s[0]; d[j + 1] = s[1]; d[j + 2] = s[2]; d[j + 3] = 255; }
  c.putImageData(im, 0, 0);
  const recolour = (i, [red, green, blue]) => { c.fillStyle = `rgb(${red},${green},${blue})`; c.fillRect(i % cols, Math.floor(i / cols), 1, 1); };
  return { n, cols, rows, cw: W / cols, ch: H / rows, picture, recolour };
}
// Draws a mosaic seen through view {x, y, k}. Close enough to read, each cell gets its glyph.
function drawMosaic(g, m, view, W, H, glyph, ink, font) {
  const { x, y, k } = view, w = m.cw * k, h = m.ch * k;
  g.imageSmoothingEnabled = false;
  g.drawImage(m.picture, -x * k, -y * k, W * k, H * k);
  if (w <= 9) return;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(Math.min(w, h) * .74);
  g.globalAlpha = Math.min(1, (w - 9) / 7);
  const c1 = Math.min(m.cols - 1, Math.floor((x + W / k) / m.cw)), r1 = Math.min(m.rows - 1, Math.floor((y + H / k) / m.ch));
  for (let r = Math.max(0, Math.floor(y / m.ch)); r <= r1; r++) for (let c = Math.max(0, Math.floor(x / m.cw)); c <= c1; c++) {
    const i = r * m.cols + c;
    if (i >= m.n) break;
    g.fillStyle = ink(i);
    g.fillText(glyph(i), ((c + .5) * m.cw - x) * k, ((r + .5) * m.ch - y) * k + h * .04);
  }
  g.globalAlpha = 1;
}
function fitCanvas(canvas) {
  const W = canvas.clientWidth, H = canvas.clientHeight, r = Math.min(2, devicePixelRatio || 1), g = canvas.getContext('2d');
  if (canvas.width !== Math.round(W * r) || canvas.height !== Math.round(H * r)) { canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); }
  g.setTransform(r, 0, 0, r, 0, 0);
  return { g, W, H };
}

function digitWall({ canvas, lens, colors, font = '"Old Standard TT",serif', onLook = () => {}, onLeave = () => {}, onPick = () => {} }) {
  const live = [...Array(10)].map((_, d) => mix(...colors.live, d / 9)), rest = [...Array(10)].map((_, d) => mix(...colors.rest, d / 9)), petal = mix(colors.petal, colors.petal, 0);
  let digits = '', split = 0, marked = -1, more = [], dim = false, at = -1, m = null, flight = 0, view = { x: 0, y: 0, k: 1 };
  const type = px => `700 ${px}px ${font}`;

  function draw() {
    if (!m) return;
    const { g, W, H } = fitCanvas(canvas), { x, y, k } = view;
    drawMosaic(g, m, view, W, H, i => digits[i], i => nines(i) ? colors.bud : colors.light, type);
    for (const i of more) {
      const w = m.cw * k, h = m.ch * k, X = ((i % m.cols + .5) * m.cw - x) * k, Y = ((Math.floor(i / m.cols) + .5) * m.ch - y) * k, a = Math.max(4, w / 2), b = Math.max(4, h / 2);
      if (X < -a || Y < -b || X > W + a || Y > H + b) continue;
      if (w < 9) {   // from far away, neighbours share one square
        if (more.includes(i - 1)) continue;
        g.fillStyle = colors.dark; g.fillRect(X - a - 2, Y - b - 2, 2 * a + 4, 2 * b + 4);
      }
      g.fillStyle = colors.mark; g.fillRect(X - a, Y - b, 2 * a + .5, 2 * b);
      if (w > 9) { g.fillStyle = colors.dark; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = type(Math.min(w, h) * .74); g.fillText(digits[i], X, Y + h * .04); }
    }
    if (marked < 0) return;
    const w = m.cw * k, h = m.ch * k, X = ((marked % m.cols + .5) * m.cw - x) * k, Y = ((Math.floor(marked / m.cols) + .5) * m.ch - y) * k;
    const a = Math.max(9, w * .72), b = Math.max(9, h * .72);
    if (dim) { g.fillStyle = colors.dim; g.beginPath(); g.rect(0, 0, W, H); g.rect(X - a, Y - b, 2 * a, 2 * b); g.fill('evenodd'); }
    g.fillStyle = colors.mark; g.fillRect(X - a, Y - b, 2 * a, 2 * b);
    g.fillStyle = colors.dark; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = type(b * 1.5); g.fillText(digits[marked], X, Y + b * .06);
  }
  const nines = i => digits[i] === '9' && digits[i - 1] === '9';
  const shade = i => nines(i) ? petal : (i < split ? live : rest)[digits.charCodeAt(i) - 48];
  function lay() {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!digits || !W || !H) return;
    m = mosaic(digits.length, W, H, shade);
  }
  function target(i, size, [across, down] = [.5, .5]) {
    const W = canvas.clientWidth, H = canvas.clientHeight, k = size / m.cw;
    return { k, x: Math.max(0, Math.min(W - W / k, (i % m.cols + .5) * m.cw - W / k * across)), y: Math.max(0, Math.min(H - H / k, (Math.floor(i / m.cols) + .5) * m.ch - H / k * down)) };
  }
  // Slide the corner so the target closes in steadily at every zoom level.
  function between(from, to, e) {
    const W = canvas.clientWidth, H = canvas.clientHeight, k = from.k * (to.k / from.k) ** e;
    const s = to.k === from.k ? e : (1 / from.k - 1 / k) / (1 / from.k - 1 / to.k);
    return { k, x: Math.max(0, Math.min(W - W / k, from.x + (to.x - from.x) * s)), y: Math.max(0, Math.min(H - H / k, from.y + (to.y - from.y) * s)) };
  }
  const WHOLE = { x: 0, y: 0, k: 1 };
  function look(i) {
    if (!lens || !m) return;
    at = Math.max(0, Math.min(digits.length - 1, i));
    const w = 210, h = 126, r = devicePixelRatio || 1, col = at % m.cols, row = Math.floor(at / m.cols), cx = (col + .5) * m.cw, cy = (row + .5) * m.ch;
    lens.width = w * r; lens.height = h * r; lens.classList.add('on');
    lens.style.left = Math.max(4, Math.min(canvas.clientWidth - w - 4, cx - w / 2)) + 'px';
    lens.style.top = (cy > h + 24 ? cy - h - 18 : cy + 18) + 'px';
    const g = lens.getContext('2d'); g.scale(r, r);
    g.fillStyle = colors.dark; g.fillRect(0, 0, w, h);
    g.font = type(21); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let y = -2; y <= 2; y++) for (let x = -4; x <= 4; x++) {
      const c = col + x, i = (row + y) * m.cols + c, mid = !x && !y;
      if (c < 0 || c >= m.cols || i < 0 || i >= digits.length) continue;
      if (mid) { g.fillStyle = colors.light; g.fillRect(w / 2 - 12, h / 2 - 13, 24, 26); }
      g.fillStyle = mid ? colors.dark : i < split ? colors.near : colors.far;
      g.fillText(digits[i], w / 2 + x * 23, h / 2 + y * 25 + 1);
    }
    onLook(at);
  }
  const hide = () => lens && lens.classList.remove('on');
  function fly(to, seconds) {
    cancelAnimationFrame(flight); hide();
    const from = { ...view }, start = performance.now();
    return new Promise(done => {
      const frame = now => {
        const t = seconds ? Math.min(1, (now - start) / 1000 / seconds) : 1;
        view = between(from, to, t * t * (3 - 2 * t)); draw();
        if (t < 1) flight = requestAnimationFrame(frame); else done();
      };
      flight = requestAnimationFrame(frame);
    });
  }
  const spot = e => {
    const b = canvas.getBoundingClientRect(), { x, y, k } = view;
    return Math.min(digits.length - 1, Math.floor(((e.clientY - b.top) / k + y) / m.ch) * m.cols + Math.min(m.cols - 1, Math.max(0, Math.floor(((e.clientX - b.left) / k + x) / m.cw))));
  };
  canvas.addEventListener('pointermove', e => { if (m && e.pointerType === 'mouse' && view.k === 1) look(spot(e)); });
  canvas.addEventListener('pointerleave', () => { hide(); onLeave(); });
  canvas.addEventListener('click', e => { if (m) onPick(spot(e)); });
  const resized = new ResizeObserver(() => { hide(); lay(); view = WHOLE; draw(); });
  resized.observe(canvas);
  return {
    show(d, s, mark = -1, darken = false) {
      const was = digits, fresh = d.length !== was.length || s !== split;
      digits = d; split = s; marked = mark; dim = darken;
      if (fresh || !m) { lay(); view = WHOLE; }
      else if (d !== was) for (let i = 0; i < d.length; i++) if (d.charCodeAt(i) !== was.charCodeAt(i)) { m.recolour(i, shade(i)); if (i + 1 < d.length) m.recolour(i + 1, shade(i + 1)); }   // usually a single digit
      draw();
    },
    pose(i, t, size = 46, aim) { if (!m) return; cancelAnimationFrame(flight); if (t > 0) hide(); view = between(WHOLE, target(i, size, aim), Math.max(0, Math.min(1, t))); draw(); },
    // The digit in the middle column, on the row that holds digit i.
    middle: i => Math.floor(i / m.cols) * m.cols + (m.cols >> 1),
    view: () => ({ ...view }),
    cell: () => ({ w: m.cw * view.k, h: m.ch * view.k }),
    also(places) { more = places; draw(); },
    look, hide,
    zoom: (i, seconds = 4) => fly(target(i, 46), seconds),
    out: (seconds = 3) => fly(WHOLE, seconds),
    shade: d => live[d],
  };
}
