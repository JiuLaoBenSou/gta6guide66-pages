(() => {
  const panel = document.querySelector('.pad24');
  if (!panel) return;
  const groups = [...panel.querySelectorAll('.switch24 > div')];
  const rows = [...document.querySelectorAll('.article-body table tbody tr')];
  function refresh() {
    const [device,layout] = groups.map(g => [...g.children].findIndex(b => b.getAttribute('aria-pressed') === 'true'));
    const result = panel.querySelector('dl');
    result.replaceChildren();
    for(const row of rows) {
      const term=document.createElement('dt'), value=document.createElement('dd');
      term.textContent=row.cells[0].textContent;
      value.textContent=row.cells[layout+1].textContent.split(' / ')[device];
      result.append(term,value);
    }
  }
  for (const group of groups) for (const item of group.children) {
    item.onclick=()=>{
      for (const peer of group.children) peer.setAttribute('aria-pressed',String(peer===item));
      refresh();
    };
  }
  refresh();
  panel.hidden=false;
})();
