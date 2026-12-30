// The join page: picks an unfound page of the daughter book, searches it in Web Workers, and helps claim it.
(() => {
  const C = window.JOIN, $ = id => document.getElementById(id);
  const fmt = n => n.toLocaleString('en-US');
  const KEY = 'daughter-pages', NOW = 'daughter-pages-now', NAME = 'daughter-pages-name';
  // Set in this tab while a search is on, so that ../seek.js carries it on when they go to look at something else.
  const seeking = set => { try { if (set === undefined) return sessionStorage.getItem('daughter-seeking'); if (set) sessionStorage.setItem('daughter-seeking', 'yes'); else sessionStorage.removeItem('daughter-seeking'); } catch (e) { return null; } };
  // Some browsers block site storage; then nothing is remembered, but the search and the line still work.
  let kept = true;
  const mem = {};                                       // this visit's copy, for when storage is blocked
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { kept = false; return mem[k] ?? null; } },
    set: (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { kept = false; } },
    del: k => { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { kept = false; } },
  };
  const loadMine = () => { try { return JSON.parse(store.get(KEY) || '[]'); } catch (e) { return []; } };
  let info, found = new Set(), records = new Map(), mine = loadMine();
  let workers = [], current = null, run = 0, last = null;     // last: the prime on show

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
    [...book.children].forEach((el, k) => { el.className = k === current || (last && k === last.page) ? 'now' : found.has(k) ? 'f' : me.has(k) ? 'me' : ''; el.title = 'Page ' + k; });
    $('found').textContent = fmt(found.size);
    const unclaimed = mine.filter(m => !found.has(m.page)).length;
    $('yours').textContent = unclaimed ? `, ${unclaimed} by you, not yet signed` : '';
    $('mine-box').hidden = !mine.length;
    $('mine').innerHTML = '';
    for (const m of mine) {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = '#p' + m.page; a.textContent = `Page ${fmt(m.page)}`;
      li.append(a, ' · ' + signer(m.page));
      if (canSend() && !found.has(m.page) && !(m.sent > Date.now() - 1800000)) {
        const b = document.createElement('button'); b.textContent = m.sent ? 'Send again' : 'Send it';
        b.onclick = () => send(m, m.name || '').then(paint, e => { b.textContent = 'Try again'; b.title = e.why || e.message; $('mine-note').textContent = failed(e.why || e.message); });
        li.append(' ', b);
      }
      if (!found.has(m.page) && !canSend() && C.claimRepo) {
        const g = document.createElement('a'); g.textContent = 'Put it on the wall'; g.href = ghUrl(m); g.target = '_blank'; g.rel = 'noopener';
        li.append(' · ', g);
      }
      $('mine').appendChild(li);
    }
    const open = mine.filter(m => !found.has(m.page) && !m.sent && (!canSend() || m.failed));
    $('unsent').hidden = !open.length;
    if (open.length) {
      const m = open.find(x => !x.copied) || open[0];
      $('unsent-head').textContent = open.length > 1 ? `${open.length} of your pages aren't on the wall yet` : `Your page ${fmt(m.page)} isn't on the wall yet`;
      $('unsent-why').textContent = (canSend() ? "It couldn't be sent from here. It tries again on your next visit, or send this line to whoever shared this page with you." : 'It’s saved in this browser. The button opens GitHub: press Create there. No account? Copy its line and send it to whoever shared this page with you.') + (open.length > 2 ? ' The others are under Your pages.' : open.length > 1 ? ' The other is under Your pages.' : '');
      $('unsent-line').textContent = line(named(m));
      $('unsent-go').onclick = () => copyLine(named(m), $('unsent-note'));
      $('unsent-gh').href = ghUrl(m); $('unsent-gh').hidden = !C.claimRepo;
    }
    // Everyone who signed a page, in page order. Names are plain text, never links; only the page number links.
    // A GitHub name carries an @ and "GitHub ✓"; a typed name can hold neither, so it can't pass for one.
    const signed = [...records.values()].filter(f => f.by && f.by !== 'seed' && f.by !== 'visitor');
    for (const m of mine) {                              // only in the finder's own browser, until it's added
      const f = records.get(m.page);
      if (m.name && (!f || (f.c === m.c && f.by === 'visitor'))) signed.push({ page: m.page, by: m.name, waiting: true, sent: !!m.sent });
    }
    signed.sort((a, b) => a.page - b.page);
    $('signed-none').hidden = signed.length > 0; $('signed').innerHTML = '';
    for (const f of signed) {
      const li = document.createElement('li'), n = document.createElement('span'), s = document.createElement('small'), a = document.createElement('a');
      const gh = f.via === 'github';
      n.textContent = gh ? '@' + f.by : f.by; s.textContent = gh ? ' GitHub ✓ · ' : f.waiting ? (f.sent ? ' · shows for everyone once approved · ' : ' · not on the wall yet · ') : ' · ';
      a.href = '#p' + f.page; a.textContent = 'page ' + fmt(f.page);
      s.append(a); li.append(n, s); $('signed').appendChild(li);
    }
  }
  function signer(k) {
    const f = records.get(k), m = mine.find(x => x.page === k);
    if (!f) return !m ? 'not found yet' : m.sent ? 'sent, waiting to be checked' : canSend() ? 'found here, not sent yet'
      : m.copied ? 'line copied: it goes up once it reaches whoever shared this page' : 'not on the wall yet';
    if (m && m.c !== f.c) return 'someone else claimed it first';
    if (m && f.via === 'name') return 'on the wall, signed by you, ' + f.by;    // the finder, once it's added
    if (m && f.via === 'github') return 'on the wall, signed by you, @' + f.by + ' on GitHub ✓';
    if (f.via === 'github') return 'signed by @' + f.by + ' on GitHub ✓';
    if (f.via === 'name') return 'signed by ' + f.by;
    if (f.by === 'seed') return 'found by the project';
    if (f.by === 'visitor') return m && m.name ? 'found by you, your name shows once approved' : 'found by a visitor, unsigned';
    return 'signed by ' + f.by;
  }
  // Signing without an account: the find goes to a public message topic, and a typed name goes sealed with the
  // review key, so only the owner can read it until they approve it. Every find is proven again before it counts.
  const canSend = () => !!(C.inbox && C.sealKey && window.crypto?.subtle);
  function tidy(raw) {
    const s = raw.normalize('NFKC').replace(/\s+/g, ' ').trim();        // same rules as names.py: Latin letters only
    return s.length <= 24 && /^[\p{Script=Latin}0-9 .'-]+$/u.test(s) && /\p{L}/u.test(s) && (s.match(/\d/g) || []).length <= 4 ? s : null;
  }
  async function seal(page, c, name) {                    // the page and c go inside, so a name can't be moved
    const der = Uint8Array.from(atob(C.sealKey), ch => ch.charCodeAt(0));
    const key = await crypto.subtle.importKey('spki', der, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    const plain = new TextEncoder().encode(JSON.stringify({ p: page, c, n: name }));
    return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, plain))));
  }
  // Two secrets stay in this browser. Their hashes go with the find: s1 later proves a name comes from the finder,
  // s2 lets the finder move the find to GitHub. Nobody reading the public topic can do either.
  const secret = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
  async function send(m, name) {
    const msg = { page: m.page, c: m.c };
    if (!m.sent && m.s1) { msg.h1 = await hash(m.s1); msg.h2 = await hash(m.s2); }
    if (name && m.s1) { msg.sealed = await seal(m.page, m.c, name); msg.s1 = m.s1; }
    let r;
    let j = null;                                         // plain text body: a simple request, no preflight
    try { r = await fetch(C.inbox, { method: 'POST', body: JSON.stringify(msg) }); j = await r.json(); }
    catch (e) { throw Object.assign(new Error('blocked'), { why: 'the connection was blocked' }); }
    if (!r.ok || !j || j.ok !== true) throw Object.assign(new Error('refused'), { why: j && j.why === 'busy' ? 'the wall is busy' : `the wall said ${(j && j.why) || r.status}` });
    mine = loadMine();
    const e = mine.find(x => x.page === m.page);
    if (e) { e.sent = e.sent || Date.now(); delete e.failed; if (name) e.name = name; store.set(KEY, JSON.stringify(mine)); }
  }
  // Every find goes on the wall by itself, unsigned; the page says so before the search starts.
  async function post(m, tries = 3) {
    let why = '';
    for (let i = 0; i < tries; i++) {
      try { await send(m, m.name || ''); return ''; } catch (e) { why = e.why || e.message; if (i < tries - 1) await new Promise(ok => setTimeout(ok, 15000)); }
    }
    mine = loadMine(); const e = mine.find(x => x.page === m.page);
    if (e) { e.failed = Date.now(); store.set(KEY, JSON.stringify(mine)); }
    return why;
  }
  const failed = why => `Couldn't put it on the wall just now (${why}). It's saved in this browser.`;
  // The line a finder sends to whoever shared the page with them. Every find is proven again before it's added.
  const its = name => name ? `It's yours, ${name}` + (name.endsWith('.') ? '' : '.') : "It's yours.";
  const line = m => `Page ${m.page} · number ${m.c}` + (m.name ? ` · ${m.name}` : '');
  // A saved page without a name takes the name typed in the box above, so the finder needn't add it by hand.
  // A GitHub claim for a saved page; key: s2 lets it take over the finder's own unsigned find.
  const ghUrl = m => `https://github.com/${C.claimRepo}/issues/new?title=${encodeURIComponent('Page ' + m.page)}&body=${encodeURIComponent(`page: ${m.page}\nc: ${m.c}\n` + (m.s2 ? `key: ${m.s2}\n` : ''))}`;
  const named = m => m.name ? m : (n => n ? { ...m, name: n } : m)(tidy($('pre-name').value || ''));
  function copied(m) {
    mine = loadMine(); const e = mine.find(x => x.page === m.page);
    if (e) { e.copied = Date.now(); if (m.name && !e.name) e.name = m.name; store.set(KEY, JSON.stringify(mine)); }
    paint();
  }
  async function copyLine(m, note) {
    const who = m.name || 'your page', after = `Once it reaches whoever shared this page, ${who} goes on the wall.`;
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {          // a phone: straight to Messages
      try { await navigator.share({ text: line(m) }); copied(m); note.textContent = 'Sent. ' + after; return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(line(m)); copied(m); note.textContent = 'Copied. Now paste it in a message to them. ' + after; }
    catch (e) { note.textContent = 'Copy this and send it to whoever shared this page with you: ' + line(m); }
  }
  function showLine(m) {
    $('copy-head').textContent = 'Send this line to whoever shared this page with you, and they can put it up.';
    $('copy-line').textContent = line(m); $('copy-note').textContent = ''; $('copy-box').hidden = false;
    $('copy-go').onclick = () => copyLine(m, $('copy-note'));
    if (!kept) $('copy-note').textContent = "This browser isn't keeping this site's data, so copy the line before you leave.";
  }
  // Keeps a phone's screen on while it searches; browsers pause pages that are hidden.
  let lock = null;
  async function awake(on) {
    try {
      if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
      if (!on && lock) { const l = lock; lock = null; await l.release(); }
    } catch (e) { /* not allowed here: fine */ }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && workers.length) awake(true); });
  function pageNumber(k, page, c) {
    let D = 1n << 16n | BigInt(k);
    for (const b of new Uint8Array(page)) D = D << 8n | BigInt(b);
    const D32 = D << 32n, M = BigInt((D32.toString(2).length >> 1) + 8);
    return ((D32 + BigInt(c)) << M) + 1n;
  }
  // One page's own view, at join/#p<page>: who carries it, what it holds, and its whole prime.
  async function showLeaf() {
    const m = /^#p(\d+)$/.exec(location.hash), k = m ? +m[1] : -1;
    const on = info && k >= 0 && k < info.pages;
    $('leaf').hidden = !on; $('head').hidden = on;
    if (!on) return;
    const rec = records.get(k) || mine.find(x => x.page === k);
    $('l-title').textContent = `Page ${fmt(k)} of ${fmt(info.pages)}`;
    $('l-what').textContent = 'It holds ' + describe(k) + '.';
    $('l-note').textContent = ''; $('l-digits').textContent = '';
    $('l-step').hidden = true; $('l-who').hidden = false;
    if (!rec) { $('l-who').textContent = 'Not found yet.'; $('l-digits').textContent = ''; $('l-copyd').hidden = true; scrollTo(0, 0); return; }
    $('l-who').textContent = signer(k).replace(/^./, s => s.toUpperCase()) + '.';
    const own = mine.find(x => x.page === k);              // the finder's own page, not on the wall yet
    $('l-step').hidden = !(own && !found.has(k) && !(canSend() && own.sent));
    $('l-who').hidden = !$('l-step').hidden;               // the box says it
    if (!$('l-step').hidden) {
      $('l-line').textContent = line(named(own)); $('l-stepnote').textContent = '';
      $('l-go').onclick = () => copyLine(named(own), $('l-stepnote'));
      $('l-gh').href = ghUrl(own); $('l-gh').hidden = !C.claimRepo;
    }
    const bytes = await pageBytes(k);
    if (location.hash !== '#p' + k) return;               // the reader moved on to another page meanwhile
    const N = pageNumber(k, bytes, rec.c).toString();
    $('l-digits').textContent = N; $('l-copyd').hidden = false;
    $('l-what').textContent = `This ${fmt(N.length)}-digit prime holds ` + describe(k) + '.';
    scrollTo(0, 0);
  }
  // What a page holds, in plain words: part of her description, her weights, or both.
  function describe(k) {
    const a = k * info.page_bytes, b = Math.min(a + info.page_bytes, info.book_bytes), parts = [];
    if (a < info.meta_bytes) parts.push('part of her description');
    if (b > info.meta_bytes) parts.push(`her weights ${fmt(Math.floor((Math.max(a, info.meta_bytes) - info.meta_bytes) / 4) + 1)} to ${fmt(Math.ceil((b - info.meta_bytes) / 4))}`);
    return parts.join(' and ');
  }
  async function pageBytes(k) {
    const per = info.pages_per_file, file = String(Math.floor(k / per)).padStart(2, '0');
    const r = await fetch(`pages/${file}.bin`); if (!r.ok) throw new Error('page file ' + r.status);
    const buf = await r.arrayBuffer(), at = (k % per) * info.page_bytes;
    return buf.slice(at, Math.min(at + info.page_bytes, buf.byteLength));
  }
  function stopAll() { run++; workers.forEach(w => w.terminate()); workers = []; awake(false); }
  const saved = () => { try { return JSON.parse(store.get(NOW) || 'null'); } catch (e) { return null; } };

  async function start() {
    if (!info) return;
    const raw = $('pre-name').value, name = tidy(raw);
    if (raw.trim() && !name) { $('pre-note').textContent = "Use Latin letters, spaces and . ' - only, up to 24, with at most 4 digits."; $('pre-name').focus(); return; }
    $('pre-note').textContent = '';
    if (name) store.set(NAME, name); else store.del(NAME);
    stopAll(); last = null;
    const me = run;                                      // this search's ticket; any newer click cancels it
    $('start-box').hidden = true; $('done').hidden = true; $('work').hidden = false;
    document.querySelectorAll('#start span').forEach((s, i) => { s.textContent = i ? 'Find a prime here' : 'Find a prime'; });
    $('bar').style.width = '0'; $('detail').textContent = ''; $('status').textContent = 'Opening your page…';
    await loadFound();
    if (me !== run) return;
    mine = loadMine();
    const taken = new Set([...found, ...mine.map(m => m.page)]), open = [];
    for (let k = 0; k < info.pages; k++) if (!taken.has(k)) open.push(k);
    if (!open.length) { $('status').textContent = 'Every page is found. She is whole.'; return; }
    const was = saved(), again = was && open.includes(was.page);        // carry on after a lock, a switch or a reload
    const k = again ? was.page : open[Math.floor(Math.random() * open.length)], before = again ? was.secs || 0 : 0;
    let page;
    try { page = await pageBytes(k); } catch (e) { $('status').textContent = 'Could not open the page: ' + e.message; return; }
    if (me !== run) return;
    current = k; paint(); seeking(true); store.set(NOW, JSON.stringify({ page: k, secs: before }));
    const n = Math.max(1, Math.min((navigator.hardwareConcurrency || 2) - 1, 8));
    const bitsN = Math.round(((page.byteLength + 3) * 8 + 32) * 1.5);
    const expect = Math.round(bitsN * Math.LN2 / (1.781 * Math.log(65536)));   // typical number of tries
    $('status').textContent = again ? `Carrying on with page ${fmt(k)}, lit up in the book.` : `Finding page ${fmt(k)}, lit up in the book.`;
    let wrote = 0;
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
        $('detail').textContent = timeText(total, secs, expect, before + secs);
        if (Date.now() - wrote > 5000) { wrote = Date.now(); store.set(NOW, JSON.stringify({ page: k, secs: Math.round(before + secs) })); }
        if (data.found) finish({ page: k, c: data.c, digits: data.digits, seconds: before + secs });
      };
      w.postMessage({ k, page: page.slice(0) });
      workers.push(w);
    }
    awake(true);
    navigator.getBattery?.().then(b => { if (!b.charging && me === run) $('status').textContent += ' (you are on battery)'; }).catch(() => {});
  }
  // Time, not machinery. Luck decides, so the total is a guess, and it never pretends to count down.
  function timeText(total, secs, expect, shown = secs) {
    const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    if (secs < 8 || !total) return 'Looking for its prime…';
    const usual = expect / (total / secs);
    if (secs < usual * 1.15) {
      const mins = Math.max(1, Math.round(usual / 60));
      return `Usually about ${mins} minute${mins > 1 ? 's' : ''} here. ${clock(shown)} so far.`;
    }
    return `Longer than usual, but it could finish any moment. ${clock(shown)} so far.`;
  }
  function finish(r) {
    stopAll(); store.del(NOW); seeking(false); last = r;
    mine = loadMine();                                   // another tab may have saved a page meanwhile
    const name = tidy(store.get(NAME) || '') || '';
    if (!mine.some(m => m.page === r.page)) mine.push({ page: r.page, c: r.c, digits: r.digits, when: new Date().toISOString(), secs: Math.round(r.seconds || 0), s1: secret(), s2: secret(), ...(name && { name }) });
    store.set(KEY, JSON.stringify(mine));
    const m = mine.find(x => x.page === r.page);
    $('work').hidden = true; $('done').hidden = false;
    $('d-digits').textContent = fmt(r.digits);
    $('d-time').textContent = m.secs ? ` in ${m.secs < 60 ? m.secs + ' seconds' : `${Math.floor(m.secs / 60)} min ${m.secs % 60} s`}` : '';
    $('d-holds').textContent = `It holds page ${fmt(r.page)} of ${fmt(info.pages)}: ${describe(r.page)}.`;
    $('d-prime').textContent = ''; $('d-prime').classList.remove('all'); $('d-all').hidden = false; $('d-all').textContent = `Show all ${fmt(r.digits)} digits`;
    pageBytes(r.page).then(bytes => { if (last === r) $('d-prime').textContent = pageNumber(r.page, bytes, r.c).toString(); }).catch(() => { $('d-all').hidden = true; });
    const text = `page: ${r.page}\nc: ${r.c}\n` + (m.s2 ? `key: ${m.s2}\n` : '');
    const gh = $('claim-gh'), mail = $('claim-mail');
    gh.hidden = !C.claimRepo; mail.hidden = !C.claimEmail;
    const easy = canSend(), yours = its(m.name);
    $('sign').hidden = !easy || !!m.name; $('gh-line').hidden = easy; $('sign-note').textContent = ''; $('sign-go').disabled = false;
    $('other').hidden = easy; $('other').open = false; $('copy-box').hidden = true;
    $('d-sent').textContent = easy ? yours + ' Adding it to the wall…' : '';
    if (found.has(r.page)) {                             // come back to see it, and it's up
      const who = signer(r.page); $('d-sent').textContent = who[0].toUpperCase() + who.slice(1) + '.';
      gh.hidden = $('gh-line').hidden = $('sign').hidden = $('other').hidden = true;
    } else if (easy) post(m).then(why => {
      $('d-sent').textContent = why ? failed(why) : m.name ? `${yours} It goes on the wall within half an hour, and your name shows once it's approved.` : `${yours} It goes on the wall within half an hour.`;
      if (why) { showLine(m); $('other').hidden = false; $('other').open = true; } paint();
    });
    else showLine(m);
    gh.classList.toggle('solid', !easy); gh.textContent = easy ? 'Or sign with GitHub, verified' : 'Put it on the wall';
    gh.href = `https://github.com/${C.claimRepo}/issues/new?title=${encodeURIComponent('Page ' + r.page)}&body=${encodeURIComponent(text)}`;
    mail.href = `mailto:${C.claimEmail}?subject=${encodeURIComponent('Page ' + r.page)}&body=${encodeURIComponent(text + 'Name to credit (optional): ')}`;
    $('d-link').href = '#p' + r.page;
    current = null; paint();
  }

  async function signIt(name) {
    const r = last; if (!r) return;
    mine = loadMine();
    const m = mine.find(x => x.page === r.page); if (!m) return;
    if (!canSend() || !$('copy-box').hidden) {
      m.name = name; store.set(KEY, JSON.stringify(mine)); store.set(NAME, name);
      $('sign').hidden = true; showLine(m); paint(); return;
    }
    $('sign-go').disabled = true; $('sign-note').textContent = 'Sending…';
    try {
      await send(m, name);
      $('sign').hidden = true; $('claim-gh').hidden = true;      // one name per find
      $('sign-note').textContent = "Sent. Your name shows once it's approved.";
    } catch (e) {
      $('sign-go').disabled = false;
      $('sign-note').textContent = failed(e.why || e.message);
    }
    paint();
  }
  $('sign').onsubmit = e => {
    e.preventDefault();
    const raw = $('name').value, name = tidy(raw);
    if (!raw.trim()) { $('sign-note').textContent = 'Type a name or initials first.'; return; }
    if (!name) { $('sign-note').textContent = "Use Latin letters, spaces and . ' - only, up to 24, with at most 4 digits."; return; }
    signIt(name);
  };
  $('start').onclick = start;
  $('again').onclick = start;
  $('d-all').onclick = () => { $('d-prime').classList.add('all'); $('d-all').hidden = true; };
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
    $('c-title').textContent = `Page ${fmt(k)}:`; $('c-who').textContent = signer(k); $('c-open').href = '#p' + k; $('card').hidden = false;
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
  $('stop').onclick = () => { stopAll(); store.del(NOW); seeking(false); current = null; $('work').hidden = true; $('start-box').hidden = false; paint(); };
  $('backstop').textContent = C.backstop;
  $('auto-line').hidden = !canSend();
  $('q-on').hidden = !canSend(); $('q-off').hidden = canSend();
  $('pre-name').value = store.get(NAME) || '';
  $('pre-name').addEventListener('input', () => { if (info) paint(); });
  $('pre-name').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('start').click(); } });
  // A shared page link shows its own view at once, so the join page doesn't flash first while the book loads.
  if (/^#p\d+$/.test(location.hash)) { $('head').hidden = true; $('leaf').hidden = false; $('l-title').textContent = 'Page ' + fmt(+location.hash.slice(2)); }

  (async () => {
    info = await json('info.json');
    $('total2').textContent = fmt(info.pages);
    $('sha').textContent = info.sha256.weights;
    await loadFound();
    const was = saved();
    if (was && !found.has(was.page)) document.querySelectorAll('#start span').forEach(s => { s.textContent = `Carry on with page ${fmt(was.page)}`; });
    $('start').disabled = false;
    // Come from another page of the site: with a prime found there, or with a search still going.
    if (location.hash === '#new-prime' && mine.length) { $('start-box').hidden = true; finish(mine.at(-1)); history.replaceState('', '', location.pathname); }
    else if (seeking() === 'yes' && saved()) start();
    if (canSend()) (async () => {                          // in the background; the page is ready meanwhile
      for (const m of loadMine().filter(m => !found.has(m.page) && !m.sent)) await post(m, 1);
      paint();
    })();
    showLeaf().catch(() => {});
    setInterval(() => loadFound().catch(() => {}), 180000);
  })().catch(e => { info = null; $('stale').textContent = ' (the book could not be loaded: ' + e.message + ')'; });
})();
