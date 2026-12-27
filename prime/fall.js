// The fall: opens the prime, grows the meadow and starts the scrolling story.
(async () => {
  const $ = id => document.getElementById(id), prime = PRIMES[ACTIVE];
  let story = null;
  // Until the poet is awake, the words already follow the scroll.
  const words = fallWords(), early = () => { $('mist').style.opacity = words(); };
  addEventListener('scroll', early, { passive: true });
  const wall = digitWall({ canvas: $('grain'), colors: { live: WALL, rest: WALLREST, petal: PETAL, bud: '#c4240f', dim: '#2b0a10b3', mark: '#ffffff', dark: '#2b0a10', light: '#fff1ea' }, onPick: i => story && story.pick(i) });
  try {
    const got = await fetch('../' + prime.file);
    if (!got.ok) throw Error(got.status);
    const digits = (await got.text()).trim(), opened = unzipPrime(digits);
    wall.show(digits, prime.ends);
    const field = meadow({ canvas: $('field'), digits, split: prime.ends, colors: GRASS, flowers: true, horizon: .5 });
    if (!field) { $('field').remove(); document.documentElement.className = 'bare'; }
    await new Promise(r => setTimeout(r, 60));   // let the meadow appear before the longer work
    opened.model = await readModel(opened, prime.reader);
    removeEventListener('scroll', early);
    story = tellStory({ wall, sheet: $('sheet'), field, prime, digits, opened, padFrom: prime.ends });
    story.line(prime.first);
  } catch (err) { console.error(err); $('hero').querySelector('h1').textContent = 'The number did not load. Refresh the page to try again.'; }
})();
