// Searches one page of the daughter book for a proven prime. Same rules as ../pages.py:
//   N = (D * 2^32 + c) * 2^M + 1,  D = bytes 01, k (2 bytes), page;  M = bits(D * 2^32) >> 1 + 8;  c odd.
// Proof: Brillhart-Lehmer-Selfridge N-1 test, Theorem 5 with m = 1, via a^((N-1)/2) = -1 mod N.
const SIEVE = [];
for (let n = 3; n < 65536; n += 2) { let ok = true; for (const p of SIEVE) { if (p * p > n) break; if (n % p === 0) { ok = false; break; } } if (ok) SIEVE.push(n); }
const SMALL = SIEVE.slice(0, 300).map(BigInt);
const bits = n => n.toString(2).length;
function power(a, e, n) { let r = 1n; a %= n; for (const b of e.toString(2)) { r = r * r % n; if (b === '1') r = r * a % n; } return r; }
function npow(a, e, p) { let r = 1, x = a % p; while (e > 0) { if (e & 1) r = r * x % p; x = x * x % p; e = Math.floor(e / 2); } return r; }
function isqrt(n) { if (n < 2n) return n; let x = 1n << BigInt((bits(n) + 1) >> 1), y; while ((y = (x + n / x) >> 1n) < x) x = y; return x; }

function setup(k, page) {
  let D = BigInt(1) << 16n | BigInt(k);
  for (const b of page) D = D << 8n | BigInt(b);
  const D32 = D << 32n, M = (bits(D32) >> 1) + 8;
  return { D32, M, F: 1n << BigInt(M), Mb: BigInt(M) };
}
// True only if N = top * 2^M + 1 is proven prime.
function proven(s, top) {
  if (!(top & 1n)) return false;
  const N = (top << s.Mb) + 1n, F = s.F, s2 = top / (2n * F), r = top % (2n * F);
  if (N >= (F + 1n) * (2n * F * F + (r - 1n) * F + 1n)) return false;
  if (s2 && r * r - 8n * s2 >= 0n) { const d = r * r - 8n * s2, q = isqrt(d); if (q * q === d) return false; }
  for (const a of SMALL.slice(0, 40)) {
    const h = power(a, (N - 1n) >> 1n, N);
    if (h === N - 1n) return true;
    if (h !== 1n) return false;
  }
  return false;
}
function quickComposite(N) { for (const p of SMALL) if (N % p === 0n) return true; return false; }

let stop = false;
onmessage = ({ data }) => {
  if (data.stop) { stop = true; return; }
  stop = false;
  const s = setup(data.k, new Uint8Array(data.page));
  const W = 32768;
  const t0 = Date.now(); let tests = 0;
  const run = () => {
    // one window of 32,768 odd counters from a random odd start
    const base = (Math.floor(Math.random() * 2 ** 30) * 2 + 1);
    const alive = new Uint8Array(W).fill(1);
    for (const p of SIEVE) {
      const P = BigInt(p), t = npow(2, s.M, p); if (t === 0) continue;
      const d = Number(s.D32 % P);
      const c0 = ((p - npow(t, p - 2, p)) - d % p + 2 * p) % p;        // N = 0 mod p when c = -1/t - D32
      const i0 = ((c0 - base % p + p) % p) * ((p + 1) / 2) % p;           // c = base + 2i
      for (let i = i0; i < W; i += p) alive[i] = 0;
    }
    let i = 0;
    const chunk = () => {
      if (stop) return;
      const until = Date.now() + 200;
      for (; i < W && Date.now() < until; i++) {
        if (!alive[i]) continue;
        const c = base + 2 * i, top = s.D32 + BigInt(c);
        tests++;
        if (proven(s, top)) {
          const N = (top << s.Mb) + 1n;
          postMessage({ found: true, c, digits: N.toString().length, tests, seconds: (Date.now() - t0) / 1000 });
          return;
        }
      }
      postMessage({ tests, seconds: (Date.now() - t0) / 1000 });
      if (i < W) setTimeout(chunk, 0); else setTimeout(run, 0);
    };
    chunk();
  };
  run();
};
if (typeof module !== 'undefined') module.exports = { setup, proven };
