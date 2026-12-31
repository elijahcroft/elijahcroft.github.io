// Puts a find on the wall: posts it to the site's inbox. The join page uses it, and so does ../seek.js, which finds primes on every
// other page. A name goes sealed with the review key. Each find has two secrets that stay in this browser. Their hashes go with the find:
// s1 later proves that a name comes from the finder, and s2 lets the finder move the find to GitHub.
window.SENDER = (() => {
  const C = window.JOIN, text = new TextEncoder(), hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
  const ready = () => !!(C.inbox && C.sealKey && window.crypto?.subtle);
  const hash = async s => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', text.encode(s))));
  async function seal(page, c, name) {                    // the page and c go inside, so a name can't be moved
    const der = Uint8Array.from(atob(C.sealKey), ch => ch.charCodeAt(0));
    const key = await crypto.subtle.importKey('spki', der, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, text.encode(JSON.stringify({ p: page, c, n: name }))))));
  }
  async function send(m, name) {
    const msg = { page: m.page, c: m.c };
    if (!m.sent && m.s1) { msg.h1 = await hash(m.s1); msg.h2 = await hash(m.s2); }
    if (name && m.s1) { msg.sealed = await seal(m.page, m.c, name); msg.s1 = m.s1; }
    let r, j = null;                                      // plain text body: a simple request, no preflight. It goes through even if they leave the page.
    try { r = await fetch(C.inbox, { method: 'POST', body: JSON.stringify(msg), keepalive: true }); j = await r.json(); }
    catch (e) { throw Object.assign(new Error('blocked'), { why: 'the connection was blocked' }); }
    if (!r.ok || !j || j.ok !== true) throw Object.assign(new Error('refused'), { why: j && j.why === 'busy' ? 'the wall is busy' : `the wall said ${(j && j.why) || r.status}` });
  }
  return { ready, send, secret: () => hex(crypto.getRandomValues(new Uint8Array(16))) };
})();
