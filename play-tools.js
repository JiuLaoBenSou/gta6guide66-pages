// Mirror the reader and map counters. Only their own pages write progress.
(() => {
  const dock=document.querySelector('.play-dock');
  if(!dock)return;
  const counters=document.querySelectorAll('[data-play-counter]');
  function refresh(){
    const values=new Map();
    for(const node of counters){
      const group=node.dataset.playCounter;
      if(!values.has(group)){
        const map=group==='map';
        try{
          const key=map?'gta6-guides:leonida-mapgenie:v1':'gta6-guides:reader:v1:'+group;
          const saved=JSON.parse(localStorage.getItem(key));
          const list=map?saved?.visited:saved?.done;
          values.set(group,Array.isArray(list)?new Set(list.filter(id=>typeof id==='string' && id)).size:0);
        }catch{values.set(group,null)}
      }
      const value=values.get(group), max=Number(node.dataset.total);
      if(value==null||value>max){node.textContent='—';continue}
      node.textContent=value+' / '+max;
      node.closest('a').style.setProperty('--tracked',100*value/max+'%');
    }
  }
  function close(){dock.open=false}
  dock.querySelector('summary').addEventListener('click',()=>{
    if(!dock.open){
      refresh();
      document.querySelector('.language-switch')?.removeAttribute('open');
    }
  });
  document.addEventListener('click',e=>{if(!dock.contains(e.target))close()});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&dock.open){close();dock.querySelector('summary').focus()}
  });
  dock.addEventListener('focusout',e=>{if(e.relatedTarget&&!dock.contains(e.relatedTarget))close()});
  window.addEventListener('storage',refresh);
  window.addEventListener('pageshow',refresh);
  refresh();
})();