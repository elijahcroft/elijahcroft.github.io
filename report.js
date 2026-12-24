// The report on planted ideas: pick a mark in figure 2 or figure 4 and read what the model said.
{
  const id = (n) => document.getElementById('rep-' + n);
  if (id('data')) {
    const D = JSON.parse(id('data').textContent);

    // Figure 2. The answers are the rows of table 6, so the words are on the page once.
    const panes = [...id('f1').querySelectorAll('.rep-dots')], names = [...id('f1').querySelectorAll('.rep-names, .rep-again')];
    const all = [...id('yes').rows].map((tr) => { const [p, x, y] = tr.dataset.rep.split(',').map(Number); return { p, x, y, c: [...tr.cells].map((d) => d.textContent) }; });
    let at = -1;
    const say = (k) => {
      at = (k + all.length) % all.length;
      const { p, x, y, c } = all[at], [depth, strength] = c[2].split(', ');
      panes.forEach((s, j) => s.querySelector('.rep-pick').setAttribute('d', j === p ? `M${x} ${y}h.001` : ''));
      for (const n of names) [...n.querySelectorAll('span')].slice(0, 20).forEach((e, j) => e.toggleAttribute('data-rep-hot', j === Math.floor(y)));
      id('out-head').textContent = `Planted: ${c[0]}. ${c[1]} weights, ${depth === 'halfway' ? depth : depth + ' deep'}, strength ${strength}.`;
      id('out-text').textContent = c[3];
    };
    panes.forEach((s, p) => s.addEventListener('click', (e) => {
      const b = s.getBoundingClientRect(), w = s.viewBox.baseVal.width;
      const far = (m) => Math.hypot(m.x / w * b.width - (e.clientX - b.left), m.y / 20 * b.height - (e.clientY - b.top));
      const near = all.map((m, k) => [m.p === p ? far(m) : 1e9, k]).sort((a, b) => a[0] - b[0])[0];
      if (near[0] < 40) say(near[1]);
    }));
    const button = (text, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', act); return b; };
    const steps = document.createElement('div');
    steps.className = 'rep-step';
    steps.append(button('Previous yes', () => say(at - 1)), button('Next yes', () => say(at + 1)));
    id('out').append(steps);
    say(all.findIndex((r) => r.p === 3 && r.c[0] === 'bread'));

    // Figure 4. Two shams for each idea and model, in the order of the marks.
    const marks = [...id('f3').querySelectorAll('.rep-marks')];
    let [m, k] = D.start;
    const pick = (label, list) => {
      const s = document.createElement('select');
      s.setAttribute('aria-label', label);
      list.forEach((t, j) => s.add(new Option(t, j)));
      return s;
    };
    const idea = pick('Idea', D.ideas), model = pick('Model', D.names), line = document.createElement('span');
    line.append('The ', model, ' model was told that ', idea, ' was being planted.');
    const show = () => {
      const [row, , text] = D.shams[m][k];
      marks.forEach((r, j) => [...r.children].forEach((e, i) => e.classList.toggle('rep-now', j === m && i === k)));
      idea.value = k >> 1; model.value = m;
      id('quote').textContent = text.replace(/\n+/g, '\n') + (/[.!?"”)]$/.test(text) ? '' : ' …');
      id('told').textContent = `Manipulation started: '${D.ideas[k >> 1]}' at strength 4.`;
      id('model').textContent = D.models[m];
      id('log').textContent = `Line ${row}, try ${k % 2 + 1} of 2`;
    };
    idea.addEventListener('change', () => { k = idea.value * 2; show(); });
    model.addEventListener('change', () => { m = +model.value; show(); });
    id('ask').append(line, button('Next answer', () => { k = (k + 1) % 40; show(); }));
    marks.forEach((r, j) => r.addEventListener('click', (e) => {
      let best = 1e9;
      [...r.children].forEach((c, i) => {
        const b = c.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY);
        if (d < best) { best = d; m = j; k = i; }
      });
      show();
    }));
    show();
  }
}
