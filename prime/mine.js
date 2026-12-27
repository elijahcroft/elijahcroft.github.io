// Any short text -> its own proven prime, and back again. Same recipe as the big number, without the zip:
//   N = (D * 2^16 + c) * 2^M + 1, where D is a 1 byte followed by the text, and c is an odd counter.
// Proof: the N - 1 test of Brillhart, Lehmer and Selfridge, as in finish.py. Works in a browser or in Node.
const bitlen = n => n.toString(16).length * 4 - Math.clz32(parseInt(n.toString(16)[0], 16)) + 28;
const SMALL = (() => { const p = []; for (let n = 3; p.length < 300; n += 2) if (p.every(q => n % q)) p.push(n); return p.map(BigInt); })();
function power(a, e, n) {
  let r = 1n; a %= n;
  for (const bit of e.toString(2)) { r = r * r % n; if (bit === '1') r = r * a % n; }
  return r;
}
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
function square(n) {
  if (n < 2n) return n >= 0n;
  let x = 1n << BigInt((bitlen(n) + 1) >> 1), y;
  while ((y = (x + n / x) >> 1n) < x) x = y;
  return x * x === n;
}
// True only when N is proven prime. False means composite, or not a number of this shape.
function proven(N) {
  if (N < 1000000n || !(N & 1n)) return false;
  const low = (N - 1n) & -(N - 1n), v = BigInt(bitlen(low) - 1), R = (N - 1n) >> v, F = low, q = R / (2n * F), r = R % (2n * F);
  if (N >= (F + 1n) * (2n * F * F + (r - 1n) * F + 1n)) return false;
  if (q && square(r * r - 8n * q)) return false;
  for (const a of SMALL.slice(0, 60)) {
    const h = power(a, (N - 1n) >> 1n, N);
    if (h * h % N !== 1n) return false;
    if (gcd((h - 1n + N) % N, N) === 1n) return true;
  }
  return false;
}
// Rests every few candidates, so a page stays responsive while it searches.
async function primeOf(text) {
  let D = 1n;
  for (const b of new TextEncoder().encode(text)) D = D << 8n | BigInt(b);
  D <<= 16n;
  const M = BigInt((bitlen(D) >> 1) + 2);
  let rest = performance.now();
  for (let c = 1n; c < 65536n; c += 2n) {
    const N = ((D + c) << M) + 1n;
    if (SMALL.every(p => N % p) && proven(N)) return { digits: N.toString(), tried: Number(c + 1n) / 2 };
    if (performance.now() - rest > 30) { await new Promise(r => setTimeout(r)); rest = performance.now(); }
  }
  return null;   // never seen: a verse-length text needs about 500 tries on average
}
// The text inside a number made by primeOf, or null.
function textIn(digits) {
  if (!/^\d{8,20000}$/.test(digits)) return null;
  let n = BigInt(digits) - 1n;
  if (n <= 0n) return null;
  while (!(n & 1n)) n >>= 1n;
  let hex = (n >> 16n).toString(16);
  if (hex.length % 2) hex = '0' + hex;
  if (!hex.startsWith('01')) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(hex.slice(2).match(/../g) || [], h => parseInt(h, 16))); } catch { return null; }
}
if (typeof module !== 'undefined') module.exports = { primeOf, textIn, proven };
