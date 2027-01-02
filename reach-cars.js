// progress.js owns the 96 checkboxes, saved progress, search and "unfinished" state.
(() => {
  const finder = document.getElementById('vehicle-finder');
  const search = document.querySelector('.cp-bar input[type="search"]');
  if (!finder || !search) return;
  const classes = finder.querySelector('select');
  const list = finder.querySelector('nav');
  const count = finder.querySelector('output');
  const models = [];
  for (const panel of document.querySelectorAll('details[id^="models-"]')) {
    const label = panel.querySelector('summary').firstChild.textContent.split(' · ')[0];
    classes.add(new Option(label, panel.id));
    for (const row of panel.querySelectorAll('tr[data-vehicle-model]')) {
      const link = document.createElement('a');
      link.href = '#' + row.id;
      link.textContent = row.querySelector('th').textContent.trim();
      models.push({panel, row, link});
    }
  }
  function refresh() {
    const active = classes.value || search.value.trim();
    const hits = active ? models.filter(({panel, row}) =>
      !row.hidden && (!classes.value || panel.id === classes.value)) : [];
    list.replaceChildren(...hits.map(hit => hit.link));
    count.textContent = !active ? '' : hits.length ? String(hits.length) : finder.dataset.empty;
  }
  classes.addEventListener('change', refresh);
  search.addEventListener('input', refresh);
  document.addEventListener('change', event => {
    if (event.target.matches('input[type="checkbox"]')) refresh();
  });
  for (const event of ['hashchange', 'pageshow', 'storage']) window.addEventListener(event, refresh);
  refresh();
  finder.hidden = false;
})();
