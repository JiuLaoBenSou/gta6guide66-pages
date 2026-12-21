(() => {
  const panel = document.querySelector('[data-kit21]');
  if (!panel) return;
  const key = 'gta6-guides:plan:v1:' + panel.dataset.kit21;
  const controls = [...panel.querySelectorAll('input,select')];
  const status = panel.querySelector('small[data-local]');
  const temp = () => { if (status) status.textContent = status.dataset.local; };
  const slots = panel.dataset.kit21 === 'slots';
  const scans = panel.dataset.kit21 === 'scans';
  const refresh = () => {
    if (scans) {
      const [total,tags,boards] = controls.map(c => c.valueAsNumber);
      panel.querySelector('output').textContent = controls.every(c => c.validity.valid)
        ? Math.max(0,100-total-tags-boards) : '—';
    } else if (slots) {
      const values = controls.map(c=>c.value);
      for (const c of controls) for (const o of c.options)
        o.disabled = o.value !== '' && c.value !== o.value && values.includes(o.value);
    } else {
      for (const model of panel.querySelectorAll('details')) {
        const group = [...model.querySelectorAll('input')];
        model.querySelector('output').textContent = group.filter(c=>c.checked).length+' / '+group.length;
      }
    }
  };
  if (!scans) {
    try {
      const state = JSON.parse(localStorage.getItem(key)) || {};
      const used = new Set();
      for (const c of controls) {
        if (slots) {
          const v = state[c.name];
          c.value = typeof v === 'string' && /^(?:[1-9]|1[0-5])$/.test(v) && !used.has(v) ? v : '';
          used.add(c.value);
        } else c.checked = state[c.name] === true;
      }
    } catch { temp(); }
  }
  panel.addEventListener('input', () => {
    refresh();
    if (scans) return;
    try { localStorage.setItem(key,JSON.stringify(Object.fromEntries(controls.map(c=>[c.name,slots?c.value:c.checked])))); }
    catch { temp(); }
  });
  refresh();
  panel.hidden = false;
})();
