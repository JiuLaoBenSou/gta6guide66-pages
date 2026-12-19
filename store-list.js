// Use a separate key per branch so other lists and open tabs keep their progress.
(() => {
  const strip = document.querySelector('#store-list');
  if (!strip) return;
  const entries = [...document.querySelectorAll('[data-shop]')];
  const status = strip.querySelector('output');
  const next = strip.querySelector('[data-next-shop]');
  const storageHint = strip.querySelector('small');
  const key = box => 'gta6:stick-ups:v1:' + box.dataset.shop;
  let local = true;
  function temporary(){
    local = false;
    storageHint.textContent = storageHint.dataset.fallback;
  }
  function show(){
    const open = entries.filter(x => !x.checked);
    status.value = (entries.length - open.length) + ' / ' + entries.length;
    next.hidden = open.length === 0;
    if(open.length) next.href = '#' + open[0].closest('li').id;
  }
  function load(){
    if(local) {
      try { for(const box of entries) box.checked = localStorage.getItem(key(box)) === '1'; }
      catch { temporary(); }
    }
    show();
  }
  for(const box of entries) {
    box.addEventListener('change', () => {
      if(local) {
        try {
          if(box.checked) localStorage.setItem(key(box),'1');
          else localStorage.removeItem(key(box));
        } catch { temporary(); }
      }
      show();
    });
  }
  window.addEventListener('pageshow', load);
  window.addEventListener('storage', load);
  load();
})();