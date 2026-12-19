(() => {
  const box = document.querySelector('#road-trip-stops form');
  if (!box) return;
  const stops = [...box.querySelectorAll('label input[type="checkbox"]')];
  if (stops.length !== 14) return;
  const key = 'g6:road-trip:14:v1';
  const panel = box.querySelector('.trip-now');
  const [next, missed, completed, saved, temporary, mark, undo] = JSON.parse(panel.dataset.labels);
  const [add, back] = panel.querySelectorAll('button');
  const history = [];
  const read = () => stops.map(el => el.checked);
  function restore(raw) {
    const values = JSON.parse(raw);
    if (Array.isArray(values) && values.length === stops.length && values.every(v => typeof v === 'boolean'))
      stops.forEach((el, i) => el.checked = values[i]);
  }
  let local = false;
  try { restore(localStorage.getItem(key)); local = true; } catch {}
  let previous = read();
  const name = i => stops[i].closest('label').textContent.trim();
  function render() {
    const values = read();
    const first = values.indexOf(false);
    const last = values.lastIndexOf(true);
    const count = values.filter(Boolean).length;
    const gaps = values.flatMap((done,i) => !done && i < last ? [name(i)] : []);
    panel.querySelector('progress').value = count;
    panel.querySelector('output').textContent = count + '/14 · ' + (first < 0 ? completed : next + ' → ' + name(first));
    panel.querySelector('small').textContent = (gaps.length ? missed + ' · ' + gaps.join(', ') + ' · ' : '') + (local ? saved : temporary);
    add.disabled = first < 0;
    add.textContent = mark;
    back.textContent = undo;
    back.disabled = !history.length;
    stops.forEach((el,i) => el.closest('label').classList.toggle('trip-target', first === i));
    panel.hidden = false;
  }
  function save(push = true) {
    if (push) history.push(previous);
    previous = read();
    try { localStorage.setItem(key, JSON.stringify(previous)); local = true; } catch { local = false; }
    render();
  }
  box.addEventListener('change', () => save());
  box.addEventListener('reset', () => setTimeout(() => save(),0));
  add.onclick = () => {
    const el = stops.find(el => !el.checked);
    if (el) { el.checked = true; save(); }
  };
  back.onclick = () => {
    const old = history.pop();
    if (old) { stops.forEach((el,i) => el.checked = old[i]); save(false); }
  };
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    try {
      restore(event.newValue || JSON.stringify(stops.map(() => false)));
      history.length = 0;
      previous = read();
      render();
    } catch {}
  });
  render();
})();