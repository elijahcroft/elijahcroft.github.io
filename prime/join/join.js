// The join page: picks an unfound page of the daughter book, searches it in Web Workers, and helps claim it.
(() => {
  const C = window.JOIN, $ = id => document.getElementById(id);
  const fmt = n => n.toLocaleString('en-US');
  const KEY = 'daughter-pages';
  const loadMine = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  let info, meta, found = new Set(), records = new Map(), mine = loadMine();
  let workers = [], current = null, run = 0;

  async function json(url) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); }
  async function loadFound() {
    let list = null;
    for (const url of [C.results, 'found.json']) { try { list = await json(url); break; } catch (e) { /* try the next */ } }
    $('stale').textContent = list ? '' : ' (progress could not be loaded just now)';
    if (list) { const all = Array.isArray(list) ? list : list.pages || []; found = new Set(all.map(f => f.page)); records = new Map(all.map(f => [f.page, f])); }
    paint();
  }
  function paint() {
    const book = $('book');
    if (!book.children.length) for (let k = 0; k < info.pages; k++) book.appendChild(document.createElement('i'));
    const me = new Set(mine.map(m => m.page));
    [...book.children].forEach((el, k) => { el.className = k === current ? 'now' : found.has(k) ? 'f' : me.has(k) ? 'me' : ''; el.title = 'Page ' + k; });
    $('found').textContent = fmt(found.size);
    const unclaimed = mine.filter(m => !found.has(m.page)).length;
    $('yours').textContent = unclaimed ? ` · ${unclaimed} found by you, not yet claimed` : '';
    $('mine-box').hidden = !mine.length;
    $('mine').innerHTML = '';
    for (const m of mine) {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = '#p' + m.page; a.textContent = `Page ${fmt(m.page)}`;
      li.append(a, ` · ${found.has(m.page) ? signer(m.page) : 'found here, not signed yet'}`); $('mine').appendChild(li);
    }
    // Everyone who signed a page, in page order. Pages found before launch are not listed.
    const signed = [...records.values()].filter(f => f.by && f.by !== 'seed').sort((a, b) => a.page - b.page);
    $('signed-none').hidden = signed.length > 0; $('signed').innerHTML = '';
    for (const f of signed) {
      const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('small');
      a.href = '#p' + f.page; a.textContent = '@' + f.by; s.textContent = ' page ' + fmt(f.page);
      li.append(a, s); $('signed').appendChild(li);
    }
  }
  function signer(k) {
    const f = records.get(k);
    if (!f) return mine.some(m => m.page === k) ? 'found in this browser, not signed yet' : 'not found yet';
    return f.by === 'seed' ? 'found before launch' : 'carried by @' + f.by;
  }
  function pageNumber(k, page, c) {
    let D = 1n << 16n | BigInt(k);
    for (const b of new Uint8Array(page)) D = D << 8n | BigInt(b);
    const D32 = D << 32n, M = BigInt((D32.toString(2).length >> 1) + 8);
    return ((D32 + BigInt(c)) << M) + 1n;
  }
  // One page's own view, at join/#p<page>: who carries it, what it holds, and its whole prime.
  async function showLeaf() {
    const m = /^#p(\d+)$/.exec(location.hash), k = m ? +m[1] : -1;
    const on = info && meta && k >= 0 && k < info.pages;
    $('leaf').hidden = !on; $('head').hidden = on;
    if (!on) return;
    const rec = records.get(k) || mine.find(x => x.page === k);
    $('l-title').textContent = `Page ${fmt(k)} of ${fmt(info.pages)}`;
    $('l-what').textContent = 'It holds ' + describe(k) + '.';
    $('l-note').textContent = '';
    if (!rec) { $('l-who').textContent = 'Nobody has found this page yet.'; $('l-digits').textContent = ''; $('l-copyd').hidden = true; scrollTo(0, 0); return; }
    $('l-who').textContent = signer(k).replace(/^./, s => s.toUpperCase()) + '.';
    const N = pageNumber(k, await pageBytes(k), rec.c).toString();
    $('l-digits').textContent = N; $('l-copyd').hidden = false;
    $('l-what').textContent = `This ${fmt(N.length)}-digit prime holds ` + describe(k) + '.';
    scrollTo(0, 0);
  }
  // What a page holds, in words: part of her description, her weights, or both.
  function describe(k) {
    const a = k * info.page_bytes, b = Math.min(a + info.page_bytes, info.book_bytes), parts = [];
    if (a < info.meta_bytes) parts.push('part of her description: her 384 characters and the shape of her network');
    if (b > info.meta_bytes) {
      const v0 = Math.floor((Math.max(a, info.meta_bytes) - info.meta_bytes) / 4), v1 = Math.ceil((b - info.meta_bytes) / 4) - 1;
      let off = 0; const names = [];
      for (const [name, [r, c]] of meta.weights) { const n = r * c; if (v0 < off + n && v1 >= off) names.push(name); off += n; }
      parts.push(`her weights number ${fmt(v0 + 1)} to ${fmt(v1 + 1)}, from the table${names.length > 1 ? 's' : ''} “${names.join('” and “')}”`);
    }
    return parts.join(', and ');
  }
  async function pageBytes(k) {
    const per = info.pages_per_file, file = String(Math.floor(k / per)).padStart(2, '0');
    const r = await fetch(`pages/${file}.bin`); if (!r.ok) throw new Error('page file ' + r.status);
    const buf = await r.arrayBuffer(), at = (k % per) * info.page_bytes;
    return buf.slice(at, Math.min(at + info.page_bytes, buf.byteLength));
  }
  function stopAll() { run++; workers.forEach(w => w.terminate()); workers = []; }

  async function start() {
    if (!info) return;
    stopAll();
    const me = run;                                      // this search's ticket; any newer click cancels it
    $('start-box').hidden = true; $('done').hidden = true; $('work').hidden = false;
    $('bar').style.width = '0'; $('detail').textContent = ''; $('status').textContent = 'Opening your page…';
    await loadFound();
    if (me !== run) return;
    mine = loadMine();
    const taken = new Set([...found, ...mine.map(m => m.page)]), open = [];
    for (let k = 0; k < info.pages; k++) if (!taken.has(k)) open.push(k);
    if (!open.length) { $('status').textContent = 'Every page is found. She is whole.'; return; }
    const k = open[Math.floor(Math.random() * open.length)];
    let page;
    try { page = await pageBytes(k); } catch (e) { $('status').textContent = 'Could not open the page: ' + e.message; return; }
    if (me !== run) return;
    current = k; paint();
    const n = Math.max(1, Math.min((navigator.hardwareConcurrency || 2) - 1, 8));
    const bitsN = Math.round(((page.byteLength + 3) * 8 + 32) * 1.5);
    const expect = Math.round(bitsN * Math.LN2 / (1.781 * Math.log(65536)));   // typical number of tries
    $('status').textContent = `Finding page ${fmt(k)}, lit up in the book.`;
    if (matchMedia('(pointer:coarse)').matches) setTimeout(() => document.querySelector('#book i.now')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 600);
    $('detail').textContent = 'Looking for its prime…';
    const tests = new Array(n).fill(0), t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const w = new Worker('worker.js');
      w.onmessage = ({ data }) => {
        if (me !== run) return;
        tests[i] = data.tests;
        const total = tests.reduce((a, b) => a + b, 0), secs = (Date.now() - t0) / 1000;
        $('bar').style.width = (100 * (1 - Math.exp(-total / expect))).toFixed(1) + '%';
        $('detail').textContent = timeText(total, secs, expect);
        if (data.found) finish({ page: k, c: data.c, digits: data.digits, tests: total, seconds: secs });
      };
      w.postMessage({ k, page: page.slice(0) });
      workers.push(w);
    }
    navigator.getBattery?.().then(b => { if (!b.charging && me === run) $('status').textContent += ' (you are on battery)'; }).catch(() => {});
  }
  // Time, not machinery. Luck decides, so the total is a guess, and it never pretends to count down.
  function timeText(total, secs, expect) {
    const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    if (secs < 8 || !total) return 'Looking for its prime…';
    const usual = expect / (total / secs);
    if (secs < usual * 1.15) {
      const mins = Math.max(1, Math.round(usual / 60));
      return `On this computer, usually about ${mins} minute${mins > 1 ? 's' : ''} in all, give or take. ${clock(secs)} so far.`;
    }
    return `Taking longer than usual: luck decides, and it could finish any moment. ${clock(secs)} so far.`;
  }
  function finish(r) {
    stopAll();
    mine = loadMine();                                   // another tab may have saved a page meanwhile
    if (!mine.some(m => m.page === r.page)) mine.push({ page: r.page, c: r.c, digits: r.digits, when: new Date().toISOString() });
    localStorage.setItem(KEY, JSON.stringify(mine));
    $('work').hidden = true; $('done').hidden = false;
    $('d-page').textContent = fmt(r.page); $('d-page2').textContent = r.page;
    $('d-digits').textContent = fmt(r.digits); $('d-tests').textContent = fmt(r.tests);
    $('d-c').textContent = r.c; $('d-what').textContent = describe(r.page);
    const text = `page: ${r.page}\nc: ${r.c}\n`;
    const gh = $('claim-gh'), mail = $('claim-mail');
    gh.hidden = !C.claimRepo; mail.hidden = !C.claimEmail;
    gh.href = `https://github.com/${C.claimRepo}/issues/new?title=${encodeURIComponent('Page ' + r.page)}&body=${encodeURIComponent(text)}`;
    mail.href = `mailto:${C.claimEmail}?subject=${encodeURIComponent('Page ' + r.page)}&body=${encodeURIComponent(text + 'Name to credit (optional): ')}`;
    $('d-link').href = '#p' + r.page;
    current = null; paint();
  }

  $('start').onclick = start;
  $('again').onclick = start;
  // On a phone a square is about 5 pixels wide, so a tap picks the nearest found square within a finger's reach.
  $('book').addEventListener('click', e => {
    if (!info) return;
    const squares = $('book').children, reach = matchMedia('(pointer:coarse)').matches ? 22 : 8;
    let k = -1, best = Infinity;
    for (const j of new Set([...found, ...mine.map(m => m.page)])) {
      const r = squares[j]?.getBoundingClientRect(); if (!r) continue;
      const d = Math.hypot(e.clientX - (r.left + r.right) / 2, e.clientY - (r.top + r.bottom) / 2);
      if (d < best) { best = d; k = j; }
    }
    if (k < 0 || best > reach + squares[k].offsetWidth / 2) { $('card').hidden = true; return; }
    const el = squares[k];
    document.querySelectorAll('#book i.pick').forEach(x => x.classList.remove('pick')); el.classList.add('pick');
    $('c-title').textContent = `Page ${fmt(k)}:`; $('c-who').textContent = signer(k);
    $('c-what').textContent = 'It holds ' + describe(k) + '.'; $('c-open').href = '#p' + k; $('card').hidden = false;
  });
  addEventListener('hashchange', () => showLeaf().catch(() => {}));
  $('l-own').onclick = e => { e.preventDefault(); history.pushState('', '', location.pathname); showLeaf(); };
  $('l-copy').onclick = async () => { try { await navigator.clipboard.writeText(location.href); $('l-note').textContent = 'Link copied.'; } catch (e) { $('l-note').textContent = location.href; } };
  $('l-copyd').onclick = async () => { try { await navigator.clipboard.writeText($('l-digits').textContent); $('l-note').textContent = 'Digits copied.'; } catch (e) { $('l-note').textContent = 'Could not copy here.'; } };
  $('show').onclick = () => document.querySelector('#book i.now')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('share').onclick = async () => {
    const url = location.href.split('#')[0];
    try { if (navigator.share) { await navigator.share({ title: 'Carry a page of her', url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); $('shared').textContent = 'Link copied. Open it on your laptop.'; }
    catch (e) { $('shared').textContent = 'Open this on your laptop: ' + url; }
  };
  $('stop').onclick = () => { stopAll(); current = null; $('work').hidden = true; $('start-box').hidden = false; paint(); };
  $('backstop').textContent = C.backstop;
  // A shared page link shows its own view at once, so the join page doesn't flash first while the book loads.
  if (/^#p\d+$/.test(location.hash)) { $('head').hidden = true; $('leaf').hidden = false; $('l-title').textContent = 'Page ' + fmt(+location.hash.slice(2)); }

  (async () => {
    info = await json('info.json');
    $('total').textContent = $('total2').textContent = fmt(info.pages);
    $('sha').textContent = info.sha256.weights;
    const parts = [];
    for (let k = 0; k * info.page_bytes < info.meta_bytes; k++) parts.push(await pageBytes(k));
    meta = JSON.parse(new TextDecoder().decode(new Uint8Array(await new Blob(parts).arrayBuffer()).slice(0, info.meta_bytes)));
    await loadFound();
    $('start').disabled = false;
    showLeaf().catch(() => {});
    setInterval(() => loadFound().catch(() => {}), 180000);
  })().catch(e => { info = null; $('stale').textContent = ' (the book could not be loaded: ' + e.message + ')'; });
})();
