(() => {
  const ui = document.querySelector('[data-progress20]');
  if (!ui) return;
  const key = 'gta6-guides:route-20:' + ui.dataset.progress20;
  const field = ui.querySelector('input[type=search]');
  const rest = ui.querySelector('input[type=checkbox]');
  const output = ui.querySelector('output');
  const status = ui.querySelector('small');
  const norm = s => s.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f’']/g,'').trim();
  const groups = new Map();
  const items = Array.from(document.querySelectorAll('[data-pin20]'), a => {
    const row = a.closest('li,tr');
    const box = a;
    const group = row.closest('details');
    if(group && !groups.has(group)) groups.set(group,[]);
    const name = row.textContent;
    const label = group?.querySelector('summary')?.textContent || '';
    const entry = {row,box,text:norm(name+' '+label+' '+a.dataset.pin20+' '+row.id)};
    if(group) groups.get(group).push(entry);
    box.parentElement.hidden = false;
    return entry;
  });
  const error = () => {status.textContent=status.dataset.fail};
  function restore() {
    try {
      const values=JSON.parse(localStorage.getItem(key)||'[]');
      const checked = new Set(Array.isArray(values)?values:[]);
      items.forEach(x=>x.box.checked=checked.has(x.box.value));
    } catch {error()}
  }
  const previous = new Map();
  function update(){
    const q = norm(field.value);
    const words = q.split(/\s+/);
    const active=Boolean(q || rest.checked);
    let count=0;
    for (const {row,box,text} of items) {
      row.hidden = (rest.checked && box.checked) || !words.every(w=>text.includes(w));
      if(row.tagName==="TR") row.style.display=row.hidden?"none":"";
      if(!row.hidden) count++;
    }
    for (const [group,list] of groups) {
      if(active && !previous.has(group)) previous.set(group,group.open);
      group.hidden=active && list.every(x=>x.row.hidden);
      if(active && !group.hidden && (q || count<10))group.open=true;
      if(!active && previous.has(group)) group.open=previous.get(group);
    }
    if(!active)previous.clear();
    output.textContent=count+' / '+items.length;
    ui.querySelectorAll('[data-tally]').forEach(el=>{
      const group=items.filter(x=>x.box.dataset.group===el.dataset.tally);
      el.textContent=group.filter(x=>x.box.checked).length+' / '+group.length;
    });
  }
  field.addEventListener('input',update);
  rest.addEventListener('change',update);
  document.addEventListener('change',e=>{
    if(!e.target.matches('.pin20 input'))return;
    try {
      localStorage.setItem(key,JSON.stringify(items.filter(x=>x.box.checked).map(x=>x.box.value)));
      status.textContent=status.dataset.saved;
    } catch {error()}
    update();
  });
  window.addEventListener('storage',e=>{if(e.key===key){restore();update()}});
  window.addEventListener('hashchange',()=>{
    const el=document.getElementById(location.hash.slice(1));
    if(!el || !el.closest('main'))return;
    field.value='';rest.checked=false;update();
    const group=el.closest('details');if(group)group.open=true;
    el.scrollIntoView();
  });
  restore(); update(); ui.hidden=false;
  const target = document.getElementById(location.hash.slice(1));
  if (target?.closest('details')) {
    target.closest('details').open=true;
    target.scrollIntoView();
  }
})();