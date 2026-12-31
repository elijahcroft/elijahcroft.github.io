// Digits -> bytes -> unzip -> model -> verse. Everything the page shows comes through here.

function digitsToBytes(digits) {
  let hex = BigInt(digits).toString(16);
  if (hex.length % 2) hex = '0' + hex;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(2 * i, 2), 16);
  return out;
}

// A small gzip reader. The browser's own one rejects the padding that follows the zip inside the prime.
function gunzip(b) {
  if (b[0] !== 0x1f || b[1] !== 0x8b || b[2] !== 8 || b[3] !== 0) throw Error('not a zip file any more');
  let pos = 10, bit = 0;
  const out = [];
  const bits = n => {
    let v = 0;
    for (let i = 0; i < n; i++) {
      if (pos >= b.length) throw Error('the zip runs off the end');
      v |= (b[pos] >> bit & 1) << i;
      if (++bit === 8) { bit = 0; pos++; }
    }
    return v;
  };
  const table = lens => {
    const count = new Uint16Array(16), first = new Uint16Array(16), symbols = [];
    for (const l of lens) if (l) count[l]++;
    for (let l = 1; l < 16; l++) first[l] = first[l - 1] + count[l - 1];
    lens.forEach((l, s) => { if (l) symbols[first[l]++] = s; });
    return { count, symbols };
  };
  const symbol = t => {
    let code = 0, start = 0, index = 0;
    for (let l = 1; l < 16; l++) {
      code |= bits(1);
      const c = t.count[l];
      if (code - c < start) return t.symbols[index + code - start];
      index += c; start = start + c << 1; code <<= 1;
    }
    throw Error('the zip has a code that means nothing');
  };
  const LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
  const LX = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  const DX = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  const ORDER = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  let last;
  do {
    last = bits(1);
    const type = bits(2);
    if (type === 3) throw Error('the zip has a block that means nothing');
    if (type === 0) {
      if (bit) { bit = 0; pos++; }
      const n = b[pos] | b[pos + 1] << 8;
      if ((n ^ 0xffff) !== (b[pos + 2] | b[pos + 3] << 8)) throw Error('the zip contradicts itself');
      pos += 4;
      for (let i = 0; i < n; i++) out.push(b[pos++]);
      continue;
    }
    let lit, dist;
    if (type === 1) {
      lit = table(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8));
      dist = table(Array(30).fill(5));
    } else {
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = Array(19).fill(0);
      for (let i = 0; i < nc; i++) cl[ORDER[i]] = bits(3);
      const ct = table(cl), lens = [];
      while (lens.length < nl + nd) {
        const s = symbol(ct);
        if (s < 16) { lens.push(s); continue; }
        if (s === 16 && !lens.length) throw Error('the zip contradicts itself');
        const v = s === 16 ? lens[lens.length - 1] : 0;
        for (let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); r--;) lens.push(v);
      }
      lit = table(lens.slice(0, nl)); dist = table(lens.slice(nl, nl + nd));
    }
    for (;;) {
      const s = symbol(lit);
      if (s === undefined || s > 285) throw Error('the zip has a code that means nothing');
      if (s < 256) { out.push(s); continue; }
      if (s === 256) break;
      const n = LB[s - 257] + bits(LX[s - 257]), d = symbol(dist);
      if (d === undefined || d > 29) throw Error('the zip has a code that means nothing');
      const back = DB[d] + bits(DX[d]);
      if (back > out.length || out.length > 5e6) throw Error('the zip points at something that is not there');
      for (let i = 0; i < n; i++) out.push(out[out.length - back]);
    }
  } while (!last);
  if (bit) pos++;
  let crc = -1;
  for (const v of out) { crc ^= v; for (let k = 0; k < 8; k++) crc = crc >>> 1 ^ (crc & 1 ? 0xedb88320 : 0); }
  const want = b[pos] | b[pos + 1] << 8 | b[pos + 2] << 16 | b[pos + 3] << 24;
  if (~crc !== want) throw Error('the zip fails its own checksum');
  if ((b[pos + 4] | b[pos + 5] << 8 | b[pos + 6] << 16 | b[pos + 7] << 24) !== out.length) throw Error('the zip is the wrong length');
  return { bytes: Uint8Array.from(out), end: pos + 8 };
}

const READERS = {
  // The Whitman poets: weights are letters in the Python source, 'a' to 'o' meaning -7 to 7.
  whitman(source) {
    const grab = re => { const m = source.match(re); if (!m) throw Error('the program inside is damaged'); return m[1]; };
    const letters = grab(/^E="([a-o]+)"/m) + grab(/^W="([a-o]+)"/m);
    const scale = JSON.parse(grab(/^S=(\[[^\]]+\])/m));
    const alphabet = grab(/^A="([^"]+)"/m).replace('\\n', '\n');
    const D = +grab(/^D=(\d+)/m), V = alphabet.length, H = 4, h = D / H, CONTEXT = 96;
    let at = 0;
    const matrix = (s, r, c) => Array.from({ length: r }, () => Float64Array.from({ length: c }, () => (letters.charCodeAt(at++) - 104) * s));
    const norm = x => { let s = 0; for (const a of x) s += a * a; s = Math.sqrt(s / x.length + 1e-5); return Float64Array.from(x, a => a / s); };
    const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
    const mul = (M, x) => Float64Array.from(M, r => dot(r, x));
    const shapes = [[V, D]];
    for (let l = 0; l < 2; l++) shapes.push([D, D], [D, D], [D, D], [D, D], [2 * D, D], [D, 2 * D]);
    const Z = shapes.map(([r, c], i) => matrix(scale[i], r, c));
    if (at !== letters.length) throw Error('the program inside is damaged');
    Z[0] = Z[0].map(norm);

    const start = () => [[], []];
    const step = (t, past) => {
      let x = Float64Array.from(Z[0][t]);
      for (let l = 0; l < 2; l++) {
        const [q, k, v, o, a, b] = Z.slice(1 + 6 * l, 7 + 6 * l), y = norm(x), Q = mul(q, y), K = mul(k, y);
        const heads = Array.from({ length: H }, (_, j) => norm(K.slice(j * h, j * h + h)));
        past[l].push([heads, mul(v, y)]);
        if (past[l].length > CONTEXT) past[l].shift();
        const n = past[l].length, O = new Float64Array(D);
        for (let j = 0; j < H; j++) {
          const u = norm(Q.slice(j * h, j * h + h));
          const p = past[l].map((c, i) => 2 * dot(u, c[0][j]) / Math.sqrt(h) - (n - 1 - i) / 2 ** (2 * j + 1));
          const top = Math.max(...p), e = p.map(z => Math.exp(z - top)), sum = e.reduce((m, z) => m + z, 0);
          for (let i = j * h; i < j * h + h; i++) { let s = 0; for (let m = 0; m < n; m++) s += e[m] * past[l][m][1][i]; O[i] = s / sum; }
        }
        const r1 = mul(o, O); x = x.map((z, i) => z + r1[i]);
        const r2 = mul(b, mul(a, norm(x)).map(z => Math.max(0, z))); x = x.map((z, i) => z + r2[i]);
      }
      return mul(Z[0], norm(x)).map(z => z * 2.577 / Math.sqrt(D));
    };
    return { alphabet, weights: letters.length, start, step };
  },
};


// The daughter. Her program unpacks her weights with a small arithmetic coder, then runs a two-layer model that can
// also copy characters it has already seen. This follows her own code line for line; the names in quotes are hers.
READERS.daughter = async function (source, bytes) {
  const D = 128, V = 384;
  // "S" and "I": the packed weights, as the bytes between the triple quotes, skipping the values a program cannot hold.
  const find = (text, from) => { for (let i = from; i < bytes.length; i++) { let k = 0; while (k < text.length && bytes[i + k] === text.charCodeAt(k)) k++; if (k === text.length) return i; } throw Error('the program inside is damaged'); };
  let at = find('S=r"""', 0) + 6; const end = find('"""', at), packed = [at, end];
  const next = () => { if (at >= end) return 0; const b = bytes[at++]; return b - 1 - (b > 13) - (b > 34); };
  // "g": one symbol from the coder, by the counts in F, which learn as they go.
  let R = 1, C = 0;
  function draw(F, total) {
    while (R < 4294967296) { R *= 253; C = C * 253 + next(); }
    R = Math.floor(R / total);
    let s = 0;
    while (s < F.length - 1 && C >= F[s] * R) { C -= F[s] * R; s++; }
    R *= F[s]; return s;
  }
  const g = F => { let sum = 0; for (const f of F) sum += f; const s = draw(F, sum); F[s] += 2; return s; };
  // "X" and "u": whole numbers of any size.
  const X = new Map(), seen = key => { let f = X.get(key); if (!f) X.set(key, f = [1, 1]); return f; };
  const u = k => { let n = 0, v = 0; while (g(seen(`${k},${n}`))) n++; for (let i = 0; i < n; i++) v += g([1, 1]) * 2 ** i; return 2 ** n + v - 1; };
  // "M": one table of weights. Rests every few rows, because all of it takes a phone a second or two and the page has to stay usable.
  let U = [], rest = performance.now();
  async function M(r, c) {
    const l = u(2), size = u(3) + 1, F = new Float64Array(size).fill(1), s = 2 ** (8 - u(4) / 512);
    let x = u(5), p = null;
    const d = x & 3, v = x >> 2 & 3; x >>= 4;
    const b = x >> 1 << 6, A = new Float64Array(c), H = Array.from({ length: 96 }, () => new Float64Array(size)), Y = [1, 1, 1];
    const W = v > 1 && U.length ? U[0].map((_, j) => U.map(row => row[j])) : U, J = [], m = [], pull = d + v > 0 ? 64 : 0, mixed = new Float64Array(size);
    const C2 = v > 2 ? Array.from({ length: c }, () => new Float64Array(c)) : null, N = new Int32Array(c);
    for (let i = 0; i < r; i++) {
      if (performance.now() - rest > 30) { await new Promise(done => setTimeout(done)); rest = performance.now(); }
      let t = b && i % b > 0 ? 1 : 0, a = x & 1, q = [], T = 1;
      for (const z of A) T += z;
      const y = d > 1 ? g(Y) + 1 : 0;
      if (y !== 1) for (let j = 0; j < c; j++) {
        const n = t < 1 ? 1 : g(seen(`${Math.min(j, 5)},${p[j]},${b},${size}`)), k = (t && p[j] + n) || (a && l);
        t &= 1 - n;
        let h = y * 4 + (d & 1 ? Math.min(3, Math.floor(2 * c * A[j] / T)) : 0);
        if (v > 0 && v < 3) h += W[i][j];
        else if (v > 2) { const f = C2[j][N[j]]; if (Math.abs(f) > 7) h += 16 * (3 + Math.max(-2, Math.min(2, (q[N[j]] - l) * (f > 0 ? 1 : -1)))); }
        const G = H[h];
        let e = k;
        if (n) {
          let total = 0; const left = size - k, some = mixed.subarray(0, left);
          for (let z = 0; z < left; z++) total += some[z] = F[k + z] + pull * G[k + z];
          e += draw(some, total);
        }
        F[e] += 2; G[e] += 1; q.push(e); a &= e === l ? 1 : 0; A[j] += Math.abs(e - l);
      }
      if (!q.length) q = Array(c).fill(l);
      J.push(q.map(e => 16 * Math.min(4, Math.max(0, e - l + 2))));
      if (v > 2) for (let j = 0; j < c; j++) if (q[j] !== l) for (let k = 0; k < j; k++) if (q[k] !== l) {
        const row = C2[j]; row[k] += (q[j] > l) === (q[k] > l) ? 1 : -1;
        if (Math.abs(row[k]) >= Math.abs(row[N[j]])) N[j] = k;
      }
      m.push(Float64Array.from(q, e => (e - l) * s)); p = q;
    }
    U = J; return m;
  }
  const flip = m => Array.from(m[0], (_, j) => Float64Array.from(m, row => row[j]));
  let c = 0, alphabet = '';
  for (let i = 0; i < V - 1; i++) { c += 1 + u(0); alphabet += String.fromCharCode(c); }
  let B = Array.from({ length: V }, () => u(1) + 1); const mean = B.reduce((a, b) => a + b) / V; B = B.map(b => Math.log(b / mean) - .7);
  const E = flip(await M(D, V)), O = flip(await M(D, V)), Z = []; while (Z.length < 22) Z.push(await M(D, D));
  const P = [2.5, .7, .45].map(b => Float64Array.from({ length: D }, (_, d) => -b * Math.log(d || 2)));

  // Running her. `now` holds her window, newest first, and what each head remembers of it.
  const dot = (a, b) => { let s = 0; for (let i = 0; i < b.length; i++) s += a[i] * b[i]; return s; };
  const L = (m, x) => Float64Array.from(m, r => dot(r, x));
  const norm = x => { const s = Math.sqrt(dot(x, x) / D + 1e-6); return x.map(a => a / s); };
  function Q(m, p, q, k, x, e = []) {
    k = L(k, x); const key = new Float64Array(D); key.set(m[1]); key.set(k.subarray(64), 64); m[0].unshift(key); m[1] = k.slice(0, 64);
    const ask = L(q, x), s = [...e, ...m[0].map((r, i) => dot(r, ask) / Math.sqrt(D) + p[i])];
    const top = Math.max(...s), w = s.map(a => Math.exp(a - top)), sum = w.reduce((a, b) => a + b);
    return w.map(a => a / sum);
  }
  const start = () => ({ W: [], G: null });
  function step(t, now) {
    if (now.W.length === D) { const w = now.W.slice(0, 64).reverse(); now.W = []; for (const i of w) step(i, now); }
    if (!now.W.length) now.G = Array.from({ length: 5 }, () => [[], new Float64Array(64), []]);
    now.W.unshift(t);
    let x = E[t];
    for (const l of [0, 10]) {
      const y = norm(x);
      for (const h of [0, 4]) {
        const [q, k, v, o] = Z.slice(l + h, l + h + 4), m = now.G[l + h >> 2], s = Q(m, P[h ? 1 : 0], q, k, y), sum = new Float64Array(D);
        m[2].unshift(L(v, y));
        m[2].forEach((row, i) => { for (let z = 0; z < D; z++) sum[z] += row[z] * s[i]; });
        const out = L(o, sum); x = x.map((a, i) => a + out[i]);
      }
      const out = L(Z[l + 9], L(Z[l + 8], norm(x)).map(e => Math.max(0, e))); x = x.map((a, i) => a + out[i]);
    }
    const y = norm(x), s = Q(now.G[4], P[2], Z[20], Z[21], y, Array.from(L(O, y), (a, i) => a + B[i]));
    for (const w of [...now.W].reverse()) s[w] += s.pop();
    return s;   // how likely each character is next; the last one is "unknown"
  }
  return { alphabet, start, step, packed };
};

// Unzips the number. Throws when a digit of the program has changed.
function unzipPrime(digits) {
  const bytes = digitsToBytes(digits), zip = gunzip(bytes);
  return { program: zip.bytes, source: new TextDecoder('latin1').decode(zip.bytes), bytes, zipBytes: zip.end, totalBytes: bytes.length };
}
// Reads the model out of the program, which takes longer. Returns a promise.
const readModel = async (opened, reader) => READERS[reader](opened.source, opened.program);
async function openPrime(digits, reader) { const opened = unzipPrime(digits); return { ...opened, model: await readModel(opened, reader) }; }

// The daughter's odds for each next character, warmed the way her own sampler does it. The last one is "unknown", so it is left out.
const warm = (odds, heat) => odds.slice(0, -1).map(p => p ** (1 / heat));
// One poem from the daughter, starting with `opening`, one sentence to a line. She ends a poem herself with ~, and after `most` sentences
// the page stops listening. Drafts of a single line, or that mostly repeat themselves, are dropped. She writes up to five, or as many as
// fit in the time. The page keeps the one whose sentences hold together best, by `broken` in words.js, and among equals the one she finds
// likeliest. Pauses often, so the page keeps moving. With a `luck` of its own instead of chance, the same luck always gives the same
// poem: she stops at the first draft that holds together, and never looks at the clock.
async function poem(model, opening, heat, most = 4, luck) {
  const flaws = typeof broken === 'function' ? all => all.reduce((n, l) => n + broken(l), 0) : () => 0;
  const began = performance.now(); let best = '', likeliest = -Infinity, fewest = Infinity, kept = 0;
  for (let draft = 0; ; draft++) {
    const past = model.start(); let odds, text = opening, rest = performance.now(), likely = 0, count = 0;
    for (const c of '~' + opening) odds = model.step(model.alphabet.indexOf(c), past);
    while (text.length < 60) {
      const p = warm(odds, heat); let r = (luck || Math.random)() * p.reduce((a, b) => a + b, 0), t = 0;
      while (t < p.length - 1 && (r -= p[t]) > 0) t++;
      const c = model.alphabet[t];
      likely += Math.log(odds[t]); count++;
      if (c === '~') break;
      text += c;
      if (lines(text).length > most) break;
      odds = model.step(t, past);
      if (performance.now() - rest > 24) { await new Promise(r => setTimeout(r)); rest = performance.now(); }
    }
    const out = lines(text).filter(l => /[。！？，]$/.test(l)).slice(0, most), all = out.join('').replace(/[。！？，]/g, '');
    const good = out.length > 1 && all.length > 6 && new Set(all).size / all.length > .6 && out.every(l => l.length > 1 && l.length < 14) && new Set(out).size === out.length;
    const bad = good ? flaws(out) : 0;
    if (good && (bad < fewest || bad === fewest && likely / count > likeliest)) { best = out.join('\n'); likeliest = likely / count; fewest = bad; }
    if (good) kept++;
    if (best && (kept > 4 || (luck ? !fewest : performance.now() - began > 600))) return best;
    if (draft > 14 && (best || out.length)) return best || out.join('\n');
  }
}
// The poem of a minute. Every four digits there are, 0000 to 9999, are somewhere in her number, so the year, the day and the time are too.
// The digits that follow the three of them, added up, make all her choices, six to a character, so no minute ever comes round again. Her
// first word goes with the hour. Returns the three, as [four digits, where they start], and the poem.
const HOURS = '夜 夢 星 夜 月 早 朝 日 光 風 花 雲 天 日 葉 水 山 晚 燈 月 星 夜 夜 夢'.split(' ');
async function poemAt(model, digits, heat, when = new Date()) {
  const four = (a, b) => String(a * 100 + b).padStart(4, '0');
  const places = [four(0, when.getFullYear()), four(when.getMonth() + 1, when.getDate()), four(when.getHours(), when.getMinutes())].map(d => [d, digits.indexOf(d)]);
  let next = 4;
  const luck = () => { const sum = places.reduce((n, [, at]) => n + +digits.slice(at + next, at + next + 6), 0); next += 6; return sum % 1e6 / 1e6; };
  return { places, text: await poem(model, HOURS[when.getHours()], heat, 4, luck) };
}
const lines = text => text.replace(/([。！？])/g, '$1\n').split('\n').map(l => l.trim()).filter(Boolean);

// A letter-by-letter poet spells by chance, and people put their own names on these.
const UNKIND = /\b(nig+[aeu]\w*|fag+\w*|cunt\w*|rap(e|ed|es|ist)|slut\w*|whore\w*|shit\w*|fuck\w*|cock\w*|dicks?|slaves?|breasts?|tits?|bitch\w*|penis|vagina|kike\w*|spic|hitler|nazi\w*)\b/;

// Surnames and first names that the filter would catch at the start of a verse.
const unkind = text => UNKIND.test(text.replace(/^(dick|cock(burn|er|s|croft|rell))\b/, ''));

function verse(model, name, heat, lines = 3, most = 300) {
  for (let tries = 0; ; tries++) {
    const past = model.start(), seed = name ? '\n' + name + ', ' : '\n\n';
    let z, text = name ? name + ', ' : '', done = 0;
    for (const c of seed) { const t = model.alphabet.indexOf(c); if (t >= 0) z = model.step(t, past); }
    while (text.length < most) {
      const top = Math.max(...z), p = z.map(e => Math.exp((e - top) / heat));
      let r = Math.random() * p.reduce((a, b) => a + b, 0), t = 0;
      while (t < p.length - 1 && (r -= p[t]) > 0) t++;
      const c = model.alphabet[t];
      if (c === '\n') { if (text && !text.endsWith('\n') && ++done >= lines) break; if (text && !text.endsWith('\n')) text += c; }
      else text += c;
      z = model.step(t, past);
    }
    // Too long to finish: stop at the last whole line, or the last whole word.
    if (text.length >= most) text = text.slice(0, Math.max(text.lastIndexOf('\n'), 0) || text.lastIndexOf(' '));
    text = text.trim();
    const body = name ? text.slice(name.length) : text;
    if ((!unkind(body) && body.length > 40) || tries > 8) return text;
  }
}

if (typeof module !== 'undefined') module.exports = { openPrime, unzipPrime, readModel, poem, poemAt, verse, digitsToBytes, gunzip, unkind };
