// The wall while people look at it: reads the public list of finds about once a minute, and says what is new. The front page and the
// join page both use it. GitHub's own service has the list at most a minute old, and lets each visitor ask 60 times an hour. When that runs out, the
// plain file does, which can be five minutes old.
window.FEED = (() => {
  const move = !matchMedia('(prefers-reduced-motion: reduce)').matches, HERE = new URL('.', document.currentScript.src);
  const named = f => !!f.by && f.by !== 'seed' && f.by !== 'visitor';
  const who = f => !named(f) ? 'Someone' : (f.via === 'github' ? '@' : '') + f.by;      // a typed name can't hold an @
  const join = names => names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names.join('');
  let known = null, asked = 0, rest = 0, size = 0;
  // Null when the list can't be had. The copy on this site is older, so it is only for a page that has nothing yet.
  async function read() {
    for (const url of [Date.now() > rest && JOIN.fresh, JOIN.results, !known && new URL('found.json', HERE)].filter(Boolean)) try {
      const got = await fetch(url, url === JOIN.fresh ? { headers: { Accept: 'application/vnd.github.raw+json' } } : { cache: 'no-cache' });
      if (!got.ok) { if (url === JOIN.fresh) rest = Date.now() + 900000; continue; }
      const all = await got.json(), list = Array.isArray(all) ? all : all.pages || [], was = known, now = list.length + list.filter(named).length;
      if (now < size) return null;                       // an older copy than the one on show
      size = now;
      known = new Map(list.map(f => [f.page, named(f)]));
      // New: a page that wasn't there, or one that has just got its name.
      return { list, fresh: was ? list.filter(f => !was.has(f.page) || (named(f) && !was.get(f.page))).sort((a, b) => (b.t || 0) - (a.t || 0)) : [] };
    } catch { /* the next one */ }
    return null;
  }
  // Calls back with each new copy: every 70 seconds while the page is on the screen, and when they come back to it.
  function watch(tell) {
    asked = Date.now();
    const turn = async () => { asked = Date.now(); const got = await read(); if (got) tell(got.list, got.fresh); };
    setInterval(() => { if (!document.hidden && Date.now() - asked > 70000) turn(); }, 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > 60000) turn(); });
  }
  function ago(t, short) {
    const m = Math.round((Date.now() / 1000 - t) / 60), h = Math.round(m / 60), d = Math.round(h / 24), some = (n, word) => `${n} ${word}${n > 1 ? 's' : ''} ago`;
    return m < 2 ? 'just now' : m < 60 ? some(m, 'minute').replace(/minutes?/, short ? 'min' : '$&') : h < 24 ? some(h, 'hour') : some(d, 'day');
  }
  // "James joined 12 minutes ago, after Paul and Dolan."
  function latest(list) {
    const last = list.filter(f => f.t && named(f)).sort((a, b) => b.t - a.t), names = [...new Set(last.map(who))].slice(0, 3);
    return names.length ? `${names[0]} joined ${ago(last[0].t)}${names.length > 1 ? ', after ' + join(names.slice(1)) : ''}.` : '';
  }
  // What to say when finds arrive. mine: the pages found in this browser, which it has already counted.
  function news(fresh, mine) {
    if (fresh.some(f => mine.has(f.page) && named(f))) return 'Your name is up. Everyone can see it now.';
    const others = fresh.filter(f => !mine.has(f.page) && f.by !== 'seed'); if (!others.length) return '';
    const names = [...new Set(others.filter(named).map(who))], rest = others.length - names.length;
    return (!names.length ? (rest > 1 ? `${rest} people` : 'Someone') : join([...names.slice(0, 2), ...(names.length + rest > 2 ? [`${names.length + rest - 2} more`] : rest && names.length < 2 ? ['someone else'] : [])])) + ' just joined.';
  }
  // Writes new words or a new number in place, coming up softly. The first time, and when nothing changed, it just stands there.
  function put(el, text) {
    const was = el.textContent; if (was === text) return; el.textContent = text;
    if (move && was) el.animate([{ transform: 'translateY(.3em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'ease-out' });
  }
  // A ring that opens once around a square: x, y and size in pixels inside box.
  function ring(box, x, y, size, wait = 0) {
    if (!move) return;
    const el = document.createElement('span'), s = Math.max(size, 6); el.setAttribute('aria-hidden', 'true');
    el.style.cssText = `position:absolute;pointer-events:none;z-index:2;left:${x + size / 2 - s / 2}px;top:${y + size / 2 - s / 2}px;width:${s}px;height:${s}px;box-sizing:border-box;border:1.5px solid #d92a14;border-radius:50%;opacity:0`;
    box.append(el);
    el.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(7)', opacity: 0 }], { duration: 1300, delay: wait, easing: 'cubic-bezier(.2,.7,.3,1)', iterations: 2 }).finished.catch(() => {}).then(() => el.remove());
  }
  return { read, ago, watch, latest, news, put, ring, named };
})();
