// The owner's review page for typed names. Names arrive sealed with the public half of the review key; only the
// private half, kept in this browser, can open them. Answers go back as a GitHub issue that only the owner can file.
(() => {
  const C = window.JOIN, $ = id => document.getElementById(id), KEY = 'daughter-review-key';
  const base = C.results.replace(/found\.json$/, '');
  const fromB64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
  // The same rules as names.py clean(), so the owner is only offered names the workflow will accept.
  const STEMS = ['fuck', 'shit', 'cunt', 'nigg', 'faggot', 'kike', 'chink', 'retard', 'rapist', 'nazi', 'hitler', 'porn', 'whore', 'slut', 'bitch', 'pussy', 'penis', 'vagina', 'dildo', 'wank', 'twat', 'bastard', 'asshole', 'jizz', 'boob', 'heil', 'kkk', 'isis', 'pedo', 'molest', 'incest', 'tranny', 'spastic', 'elijahcroft'];
  const WORDS = new Set(['fag', 'fags', 'spic', 'cock', 'dick', 'anal', 'anus', 'sex', 'cum', 'tits', 'rape', 'ass', 'kill', 'hate', 'jap', 'coon', 'gook', 'dyke', 'nonce', 'sexy', 'xxx', '88', '1488']);
  const RESERVED = new Set(['seed', 'visitor', 'project', 'admin', 'owner', 'openai', 'github', 'anthropic', 'claude', 'moderator']);
  const tidy = raw => {
    const s = raw.normalize('NFKC').replace(/\s+/g, ' ').trim();
    if (!(s.length <= 24 && /^[\p{Script=Latin}0-9 .'-]+$/u.test(s) && /\p{L}/u.test(s) && (s.match(/\d/g) || []).length <= 4)) return null;
    if (/[.'-]{2}|\w\.\w{2,}|[\u0300-\u036f]{2}/u.test(s)) return null;
    const folded = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\x00-\x7f]/g, '');
    const leet = folded.replace(/[0134578@$!|]/g, ch => 'oieastbasil'['0134578@$!|'.indexOf(ch)]);
    const squashed = leet.replace(/[^a-z0-9]/g, ''), once = squashed.replace(/(.)\1+/g, '$1');
    const words = new Set([...(leet.match(/[a-z0-9]+/g) || []), ...(folded.match(/\d+/g) || [])]);
    if (RESERVED.has(squashed) || [...words].some(w => RESERVED.has(w) || WORDS.has(w))) return null;
    if (STEMS.some(t => squashed.includes(t) || (new Set(t).size > 3 && once.includes(t.replace(/(.)\1+/g, '$1'))))) return null;
    return s;
  };
  // A key is saved only if it is the private half of the site's own sealKey, and never silently replaces one.
  async function matches(b64) {
    try {
      const priv = await crypto.subtle.importKey('pkcs8', fromB64(b64), { name: 'RSA-OAEP', hash: 'SHA-256' }, true, ['decrypt']);
      const pub = await crypto.subtle.importKey('spki', fromB64(C.sealKey), { name: 'RSA-OAEP', hash: 'SHA-256' }, true, ['encrypt']);
      return (await crypto.subtle.exportKey('jwk', priv)).n === (await crypto.subtle.exportKey('jwk', pub)).n;
    } catch (e) { return false; }
  }
  async function keep(b64) {
    if (!(await matches(b64))) { $('r-status').textContent = "That isn't this site's review key, so it wasn't saved."; return false; }
    const old = localStorage.getItem(KEY);
    if (old && old !== b64 && !confirm('Replace the review key saved on this phone?')) return false;
    localStorage.setItem(KEY, b64); return true;
  }
  async function takeKey() {                             // from the review link, once; then out of the address bar
    const got = /#key=([A-Za-z0-9+/=]+)/.exec(location.hash);
    if (!got) return;
    history.replaceState(null, '', location.pathname);
    if (await keep(got[1])) $('r-key').hidden = true;
  }
  const start = () => takeKey().then(load).catch(e => { $('r-status').textContent = 'Could not load: ' + e.message; });
  addEventListener('hashchange', () => { if (location.hash.startsWith('#key=')) start(); });
  const answers = new Map();

  function update() {
    const lines = [...answers.values()].slice(0, 100);
    $('r-send').hidden = !lines.length;
    $('r-send').textContent = `Send my answers (${lines.length})`;
    $('r-send').href = `https://github.com/${C.claimRepo}/issues/new?title=Answers&body=${encodeURIComponent(lines.join('\n') + '\n')}`;
  }
  function row(list, label, name, choices) {
    const li = document.createElement('li'), t = document.createElement('span'), n = document.createElement('b');
    t.textContent = label + ' '; n.textContent = name; li.append(t, n);
    for (const [text, key, line] of choices) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
      b.onclick = () => { answers.set(key, line); li.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); update(); };
      li.append(' ', b);
    }
    list.appendChild(li);
  }
  async function load() {
    const k = localStorage.getItem(KEY);
    if (!k) { $('r-key').hidden = false; $('r-status').textContent = 'This phone has no review key yet.'; return; }
    const key = await crypto.subtle.importKey('pkcs8', fromB64(k), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
    const get = async f => (await fetch(base + f, { cache: 'no-store' })).json();
    const [pending, found] = await Promise.all([get('pending.json').catch(() => []), get('found.json')]);
    $('r-list').innerHTML = ''; $('r-shown').innerHTML = ''; answers.clear(); update();
    for (const p of pending) {
      if (!Number.isSafeInteger(p.page) || !Number.isSafeInteger(p.c)) continue;
      let name = null;
      try {
        const box = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, key, fromB64(p.sealed))));
        if (box.p === p.page && box.c === p.c && typeof box.n === 'string') name = box.n;   // sealed for this very find
      } catch (e) { /* not sealed with this key, or for another find */ }
      const ok = name && tidy(name);
      row($('r-list'), `Page ${p.page}:`, ok || (name ? name.slice(0, 40) + ' (not allowed)' : '(unreadable)'),
        [...(ok ? [['Show', p.page, `yes ${p.page} ${p.c} ${ok}`]] : []), ['Hide', p.page, `no ${p.page} ${p.c}`]]);
    }
    const shown = found.filter(f => f.via === 'name' && Number.isSafeInteger(f.page) && Number.isSafeInteger(f.c));
    $('r-shown-h').hidden = !shown.length;
    for (const f of shown) row($('r-shown'), `Page ${f.page}:`, f.by, [['Hide it', 's' + f.page, `no ${f.page} ${f.c}`]]);
    $('r-status').textContent = pending.length ? `${pending.length} waiting. Choose Show or Hide for each, then send.` : 'Nothing is waiting.';
  }
  $('r-key').onsubmit = async e => {
    e.preventDefault(); const v = $('r-keyin').value.replace(/\s+/g, '');
    if (v && await keep(v)) { $('r-key').hidden = true; load().catch(err => { $('r-status').textContent = 'Could not load: ' + err.message; }); }
  };
  start();
})();
