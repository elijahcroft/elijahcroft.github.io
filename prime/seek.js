// Finds a visitor a prime for the full-size model while they look around. It starts only when they press a button, on the join
// page or over the story, shows the whole time that it is running, and has its own Stop. Each page of the site picks it up from the one before;
// it ends with the tab. join/join.js shares its three notes: the pages this browser found, the one in progress, and ON.
(() => {
const HERE = new URL('.', document.currentScript.src), PAGES = 2499, SIZE = 1024, PER_FILE = 64;
const MINE = 'daughter-pages', NOW = 'daughter-pages-now', ON = 'daughter-seeking';
const read = (key, other) => { try { return JSON.parse(localStorage.getItem(key)) ?? other; } catch { return other; } };
const SHORT = /\/(talk|story|fall|search)\//.test(location.pathname), DOING = SHORT ? 'Searching' : 'Finding your prime';
let workers = [], sign = null, ticking = 0, asked = 0;

function bar() {
  if (sign) return sign;
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
#seeking{position:fixed;z-index:9;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:14px;box-sizing:border-box;height:48px;padding:0 18px;white-space:nowrap;border-radius:6px;background:#2b0a10;color:#fff1ea;font:400 16px/1 "Hanken Grotesk",system-ui,sans-serif;font-variant-numeric:tabular-nums}
@media(min-width:801px){#seeking:not(.top){left:24px;bottom:24px;transform:none}}body:has(#seeking:not(.top)) footer p{translate:0 -58px}
#seeking.top{bottom:auto;top:max(10px,env(safe-area-inset-top));left:calc(50% + 21px);height:44px;padding:0 12px;gap:10px;font-size:15px}@media(max-width:350px){#seeking.top{padding:0 8px;gap:8px;font-size:14px}}
#seeking a,#seeking button{all:unset;cursor:pointer;color:inherit;font-style:normal;font-weight:600;line-height:44px;text-decoration:underline;text-underline-offset:4px}#seeking .shut{font-size:22px;font-weight:400;text-decoration:none;padding:0 6px;margin-right:-8px}#seeking :focus-visible{outline:2px solid #fff1ea;outline-offset:-6px}` }));
  sign = document.createElement('div'); sign.id = 'seeking'; document.body.append(sign);
  // The pages with something of their own along the bottom get a small one at the top, between Back and the sound.
  if (SHORT) sign.className = 'top';
  return sign;
}
function say(text, ...acts) { const words = document.createElement('span'); words.textContent = text; bar().replaceChildren(words, ...acts); return words; }
const button = (text, press) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick: press });
const ask = document.getElementById('seek');             // the story's own button: it gives its place to the bar
const tell = () => { if (ask) ask.hidden = !!sign; dispatchEvent(new Event('seeking')); };

function halt() { workers.forEach(w => w.terminate()); workers = []; clearInterval(ticking); }
function stop() { asked++; halt(); try { sessionStorage.removeItem(ON); localStorage.removeItem(NOW); } catch {} sign?.remove(); sign = null; tell(); }
function show() {
  halt();
  const link = Object.assign(document.createElement('a'), { href: new URL('join/index.html#new-prime', HERE), textContent: 'See it' });
  // Closing it loses nothing: the find is kept, and the join page lists it.
  const shut = button('×', stop); shut.setAttribute('aria-label', 'Close'); shut.className = 'shut';
  say(SHORT ? 'Found one!' : 'You found a prime!', link, shut).setAttribute('role', 'status'); tell();
}
// A find goes on the wall from wherever they are, unsigned. They can sign it on the join page. One that didn't get through is sent again
// from the next page they open.
const load = src => new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: new URL(src, HERE), onload: ok, onerror: no })));
async function send(tries = 3) {
  const waiting = () => read(MINE, []).filter(m => !m.sent && m.s1);
  if (!waiting().length) return;
  try { if (!window.JOIN) await load('join/config.js?4'); if (!window.SENDER) await load('join/send.js?1'); } catch { return; }
  if (!SENDER.ready()) return;
  for (let n = 0; n < tries && waiting().length; n++) {
    if (n) await new Promise(go => setTimeout(go, 15000));
    for (const m of waiting()) try {
      await SENDER.send(m, m.name || '');
      localStorage.setItem(MINE, JSON.stringify(read(MINE, []).map(x => { if (x.page !== m.page) return x; const { failed, ...rest } = x; return { ...rest, sent: x.sent || Date.now() }; })));
    } catch { /* the next try, or the next page */ }
  }
}
function keep(page, { c, digits }, secs) {
  const secret = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const mine = read(MINE, []).filter(m => m.page !== page);
  mine.push({ page, c, digits, when: new Date().toISOString(), secs, s1: secret(), s2: secret() });
  localStorage.setItem(MINE, JSON.stringify(mine)); localStorage.removeItem(NOW); sessionStorage.setItem(ON, 'found');
  // Somebody in another tab sees it in this one's name.
  if (document.hidden) { const was = document.title; document.title = 'You found a prime!'; addEventListener('visibilitychange', () => { document.title = was; }, { once: true }); }
  show(); send();
}
async function run() {
  halt();
  const { page, secs = 0 } = read(NOW, {}); if (!(page >= 0 && page < PAGES)) return stop();
  const t0 = Date.now(), words = say(DOING, button('Stop', stop)), so = () => Math.round(secs + (Date.now() - t0) / 1000);
  const clock = () => { const s = so(); words.textContent = `${DOING} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s % 5 === 0) localStorage.setItem(NOW, JSON.stringify({ page, secs: s })); };
  clock(); ticking = setInterval(clock, 1000); tell();
  try {
    const mark = ticking, got = await fetch(new URL(`join/pages/${String(Math.floor(page / PER_FILE)).padStart(2, '0')}.bin`, HERE)); if (!got.ok) throw Error(got.status);
    const file = await got.arrayBuffer(), at = page % PER_FILE * SIZE; if (mark !== ticking || !sign) return;       // stopped meanwhile
    // Half the processor, so the page they are looking at stays smooth.
    for (let n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 2) >> 1)); n--;) {
      const w = new Worker(new URL('join/worker.js', HERE));
      w.onmessage = ({ data }) => { if (data.found && workers.includes(w)) keep(page, data, so()); };
      w.postMessage({ k: page, page: file.slice(at, at + SIZE) }); workers.push(w);
    }
  } catch (err) { console.error(err); stop(); }
}
// Picks a prime nobody has found yet and starts, without leaving the page. A browser that keeps nothing goes to the join page, which
// does it all in one place.
async function begin() {
  const me = ++asked; say(DOING, button('Stop', stop)); tell();
  let taken = []; for (const at of [window.JOIN?.results, new URL('join/found.json', HERE)]) try { const got = await fetch(at, { cache: 'no-store' }); if (!got.ok) continue; const list = await got.json(); taken = Array.isArray(list) ? list : list.pages || []; break; } catch {}
  if (me !== asked) return;                              // stopped meanwhile
  const gone = new Set([...taken, ...read(MINE, [])].map(m => m.page)), open = [...Array(PAGES).keys()].filter(k => !gone.has(k));
  if (!open.length) { location.href = new URL('join/index.html', HERE); return; }
  try {
    if (!open.includes(read(NOW, {}).page)) localStorage.setItem(NOW, JSON.stringify({ page: open[Math.floor(Math.random() * open.length)], secs: 0 }));
    sessionStorage.setItem(ON, 'yes');
  } catch { location.href = new URL('join/index.html', HERE); return; }
  run();
}
ask?.addEventListener('click', begin);
window.seeking = () => { try { return sessionStorage.getItem(ON); } catch { return null; } };
const pick = () => { if (seeking() === 'yes') run(); else if (seeking() === 'found') show(); else { halt(); sign?.remove(); sign = null; tell(); } };
addEventListener('pagehide', halt);
addEventListener('pageshow', e => { if (e.persisted) pick(); });
if (seeking()) pick();
send(1);
})();
