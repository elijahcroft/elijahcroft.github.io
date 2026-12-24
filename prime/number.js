// Loads every digit, then counts how many you've scrolled past.
{
  const box = document.querySelector('.digits'), where = document.querySelector('.where');
  let total = 0;
  const show = () => {
    const r = box.getBoundingClientRect();
    if (!total || !r.height) return; // not on screen yet
    const seen = Math.min(1, Math.max(0, (innerHeight - r.top) / r.height));
    where.textContent = Math.round(total * seen).toLocaleString('en-US') + ' of ' + total.toLocaleString('en-US') + ' digits';
  };
  const whole = box.dataset.src ? fetch(box.dataset.src).then((r) => { if (!r.ok) throw 0; return r.text(); }) : Promise.resolve(box.textContent);
  whole.then((t) => {
    box.textContent = t.trim(); total = t.trim().length; show();
    let soon = 0; // about ten times a second is plenty for a counter
    addEventListener('scroll', () => { soon ||= setTimeout(() => { soon = 0; show(); }, 90); }, { passive: true });
    new ResizeObserver(show).observe(box);
  }).catch(() => { where.textContent = 'The full number didn’t load. These are its first digits.'; });
}
