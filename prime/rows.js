// A few rows of the number, one digit to a cell, large enough to read on a phone. The front page and the page of digits share it.
//
//   const rows = digitRows(box, digits, { ends, lines, changed })
//   ends: where the padding starts
//   lines(cell)            how many rows to show when one row is `cell` pixels tall
//   least                  the fewest rows to show, 3 unless told
//   changed()              called after every change, also when the screen is turned
//   rows.show(from)        the rows that begin at digit `from`, counted from 0
//   rows.ring(at, length)  puts those digits in the middle, with a pencil ring round them
//   rows.from, rows.size, rows.across
function digitRows(box, digits, { ends = digits.length, lines = () => 6, least = 3, changed = () => {} } = {}) {
  const grid = document.createElement('div'), rows = { from: 0, size: 0, across: 0, show, ring };
  let hit = null;
  grid.className = 'cells'; box.setAttribute('role', 'img'); box.replaceChildren(grid);
  function draw() {
    const { from, size, across } = rows, cells = [];
    for (let i = from; i < from + size; i++) {
      const cell = document.createElement('span'); cell.textContent = digits[i] ?? '';
      if (hit && i >= hit[0] && i < hit[0] + hit[1]) cell.className = 'hit'; else if (i >= ends) cell.className = 'spare';
      cells.push(cell);
    }
    // One ring to a row: digits that run on to the next line get two.
    if (hit) for (let i = hit[0]; i < hit[0] + hit[1];) {
      const x = (i - from) % across, y = Math.floor((i - from) / across) + 1, long = Math.min(across - x, hit[0] + hit[1] - i), ring = document.createElement('i');
      ring.style.gridArea = `${y} / ${x + 1} / ${y + 1} / ${x + 1 + long}`; cells.push(ring); i += long;
    }
    grid.replaceChildren(...cells); box.classList.toggle('ringed', !!hit);
    const fmt = n => n.toLocaleString('en-US');
    box.setAttribute('aria-label', `Digits ${fmt(Math.max(0, from) + 1)} to ${fmt(Math.min(digits.length, from + size))} of ${fmt(digits.length)}`);
    changed();
  }
  function show(from) { hit = null; rows.from = Math.max(0, Math.min(digits.length - rows.size, from)); draw(); }
  function ring(at, length) {
    hit = [at, length];
    const { across, size } = rows, deep = Math.ceil(length / across), left = length < across ? across - length >> 1 : 0;
    rows.from = at - left - (size / across - deep >> 1) * across; draw();
  }
  // As many digits to a row as stand comfortably, so a narrow screen gets fewer of them, not smaller ones.
  new ResizeObserver(() => {
    const W = grid.clientWidth, across = Math.max(8, Math.floor(W / (W < 520 ? 27 : 36))), cell = W / across, size = across * Math.max(least, lines(cell * 1.3));
    if (!W) return;
    grid.style.setProperty('--cell', cell + 'px'); grid.style.setProperty('--across', across);
    if (across === rows.across && size === rows.size) return;
    rows.across = across; rows.size = size;
    if (hit) ring(...hit); else show(rows.from);
  }).observe(box);
  return rows;
}
// What somebody typed, as the digits to look for. A date may come as 4/12, 04-12 or 0412, or as a word and a number: April 12, 12 Apr.
// With a year as well, the month and day are enough.
function digitsWanted(typed, digits) {
  const text = typed.toLowerCase(), month = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').findIndex(m => new RegExp(`\\b${m}`).test(text)), day = text.match(/\b\d{1,2}(?!\d)/);
  if (month >= 0 && day) return String(month + 1).padStart(2, '0') + day[0].padStart(2, '0');
  const date = typed.match(/^\s*(\d{1,2})[/. -](\d{1,2})(?:[/. -]\d{2,4})?\s*$/), want = date ? date[1].padStart(2, '0') + date[2].padStart(2, '0') : typed.replace(/\D/g, '');
  return /^\d{8}$/.test(want) && !digits.includes(want) ? want.slice(0, 4) : want;
}
function everyPlace(digits, want) {
  const places = [];
  for (let i = digits.indexOf(want); i >= 0; i = digits.indexOf(want, i + 1)) places.push(i);
  return places;
}
