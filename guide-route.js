(() => {
  const panel = document.querySelector('[data-route-checks]');
  if (panel) {
    const boxes = [...panel.querySelectorAll('input')];
    const key = 'gta6-guides:routes:v1:' + panel.dataset.routeChecks;
    const status = panel.querySelector('small');
    const count = panel.querySelector('output');
    const update = () => { count.textContent = boxes.filter(b => b.checked).length + ' / ' + boxes.length; };
    const unavailable = () => { status.textContent = status.dataset.fail; };
    try {
      const selected = JSON.parse(localStorage.getItem(key) || '[]');
      boxes.forEach(box => { box.checked = Array.isArray(selected) && selected.includes(box.value); });
    } catch { unavailable(); }
    update();
    panel.addEventListener('change', () => {
      update();
      try {
        localStorage.setItem(key, JSON.stringify(boxes.filter(b => b.checked).map(b => b.value)));
        status.textContent = status.dataset.saved;
      } catch { unavailable(); }
    });
    panel.hidden = false;
  }
  const input = document.getElementById('secret-filter');
  if (!input) return;
  const nav = input.closest('div').nextElementSibling;
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '');
  const items = Array.from(nav.querySelectorAll('a[href^="#"]'), link => {
    const heading = document.getElementById(link.hash.slice(1));
    let text = link.textContent;
    if (heading) {
      text += ' ' + heading.textContent;
      for (let el = heading.nextElementSibling; el && !el.matches('h2,aside,section'); el = el.nextElementSibling) {
        text += ' ' + el.textContent;
      }
    }
    return {link, text:norm(text)};
  });
  function filter() {
    const words = norm(input.value.trim()).split(/\s+/);
    let n = 0;
    items.forEach(({link,text}) => {
      link.hidden = !words.every(w => text.includes(w));
      if (!link.hidden) n++;
    });
    const out = input.nextElementSibling;
    out.textContent = n ? n + ' / ' + items.length : out.dataset.empty;
  }
  input.addEventListener('input',filter);
  input.closest('div').hidden = false;
  filter();
})();
