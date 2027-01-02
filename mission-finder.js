(() => {
  const finder = document.getElementById('mission-finder');
  const input = finder.querySelector('input');
  const status = finder.querySelector('[role="status"]');
  const fold = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const groups = Array.from(finder.querySelectorAll('details'), group => ({
    group, count: group.querySelector('small'),
    items: Array.from(group.querySelectorAll('a[href*="#"]'), link =>
      [link, fold(link.textContent + ' ' + (link.dataset.en || ''))])
  }));
  let previous;
  function filter() {
    const query = fold(input.value);
    if (query && !previous) previous = groups.map(({group}) => group.open);
    let total = 0;
    groups.forEach(({group, count, items}, i) => {
      let matches = 0;
      for (const [link, names] of items) {
        link.hidden = !names.includes(query);
        if (!link.hidden) matches++;
      }
      count.textContent = matches;
      group.hidden = !matches;
      if (query) group.open = !!matches;
      else if (previous) group.open = previous[i];
      total += matches;
    });
    if (!query) previous = null;
    status.textContent = !query ? '' : total ? status.dataset.matches.replace('#', total) : status.dataset.empty;
  }
  input.addEventListener('input', filter);
  input.closest('label').hidden = false;
  window.addEventListener('pageshow', filter);
  filter();
})();
