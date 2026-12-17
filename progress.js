// Only the checklists write their own data. The homepage reads the latest open tasks.
(() => {
  const data = JSON.parse(document.querySelector('#companion-data').textContent);
  const [resume,gold,cars,pending,next,finished,saved,volatile,search,note,bulk,add,invalid,undo,suggestion,track]=data.labels;
  const $=s=>document.querySelector(s);
  const make=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const key=g=>'gta6-guides:reader:v1:'+g;
  function read(g){
    try{return JSON.parse(localStorage.getItem(key(g)))||{}}catch{return {}}
  }
  function sync(fn){
    fn();
    window.addEventListener('pageshow',fn);
    window.addEventListener('storage',fn);
  }
  const strip=$('#player-tools');
  if(strip){
    const initial=strip.innerHTML;
    function resumeHome(){
      const records=[];
      for(const [g,[path,name,max]] of Object.entries(data.guides)){
        const r=read(g);
        if(!Array.isArray(r.done)||!r.done.length||!Number.isInteger(r.total)||r.total!==max)continue;
        const count=new Set(r.done).size;
        if(count>=max||typeof r.next!=='string'||!/^[a-zA-Z0-9_-]+$/.test(r.next))continue;
        records.push({g,name,path:path+'#'+r.next,count,max,stamp:Number(r.updated)||0});
      }
      records.sort((a,b)=>b.stamp-a.stamp);
      strip.innerHTML=initial;
      strip.setAttribute('aria-label',strip.querySelector('.play-heading').textContent);
      const legacy=$('.vx-library > div:first-child');
      if(legacy && legacy.querySelector('a[href*="#"]')&&records.length){
        for(const a of legacy.querySelectorAll('a')){
          a.hidden=records.slice(0,3).some(r=>r.path===a.pathname+a.hash);
        }
        const more=legacy.querySelector('details');
        if(more)more.hidden=!more.querySelector('a:not([hidden])');
        legacy.hidden=!legacy.querySelector('a:not([hidden])');
      }
      if(!records.length)return;
      strip.querySelector('.play-heading').lastChild.textContent=resume;
      strip.setAttribute('aria-label',resume);
      const picks=records.slice(0,3).map(({name,path,count,max})=>{
        const a=make('a',null,'play-entry cp-active');
        a.href=path;
        a.style.setProperty('--tracked',(100*count/max)+'%');
        a.append(make('span','↗','cp-go'),make('span',name),make('b',count+' / '+max));
        return a;
      });
      // Fill remaining slots with other shortcuts, keeping the search area compact.
      for(const a of strip.querySelectorAll('.play-entry')){
        if(picks.length<3&&!records.some(r=>r.path.split('#')[0]===a.pathname)){
          const b=a.querySelector('b'),r=read(b.dataset.playCounter);
          b.textContent=(Array.isArray(r.done)?new Set(r.done).size:0)+' / '+b.dataset.total;
          picks.push(a);
        }
      }
      strip.replaceChildren(strip.querySelector('.play-intro'),...picks);
    }
    const original=strip.querySelectorAll('[data-play-counter]');
    sync(()=>{resumeHome();for(const b of original){
      const current=strip.querySelector('[data-play-counter="'+b.dataset.playCounter+'"]');
      if(current){current.textContent=b.textContent;current.closest('a').style.cssText=b.closest('a').style.cssText;}
    }});
    return;
  }
  const group=data.group;
  if(group==='completion'){
    const rows=[...document.querySelectorAll('.completion-table tbody tr')];
    const bar=make('aside',null,'cp-bar');
    $('.article-head').after(bar);
    function refresh(){
      const open=rows.find(row=>!row.classList.contains('rt-done')&&row.querySelector('th a'));
      bar.replaceChildren(make('strong',open?suggestion:finished));
      if(open){
        const a=open.querySelector('th a').cloneNode(true);
        a.append(' →');bar.append(a);
      }
    }
    new MutationObserver(refresh).observe($('.article-body'),{attributes:true,attributeFilter:['class'],subtree:true});
    refresh();return;
  }
  if(group==='flamingos'){
    const buttons=[...document.querySelectorAll('li[id^="flamingo-stop-"] .rt-mark')];
    if(buttons.length!==125)return;
    const box=make('details',null,'cp-box'),form=make('form',null,'cp-bar');
    const input=make('input'),submit=make('button',add),revert=make('button',undo),out=make('output');
    input.placeholder='1, 5, 12-16';input.maxLength=650;input.setAttribute('aria-label',bulk);
    revert.type='button';revert.hidden=true;
    const marked=b=>b.closest('li').classList.contains('rt-done');
    let batch=[];
    function reset(){batch=[];revert.hidden=true;out.textContent=''}
    window.addEventListener('storage',reset);
    buttons.forEach(b=>b.addEventListener('click',reset));
    form.onsubmit=e=>{
      e.preventDefault();
      const nums=new Set();
      const value=input.value.normalize('NFKC').trim().replace(/\s*[-–—~]\s*/g,'-');
      for(const token of value.split(/[,、;\s]+/)){
        const m=/^(\d+)(?:-(\d+))?$/.exec(token);
        if(!m||+m[1]<1||+m[1]>125||+m[2]>125||+m[2]<+m[1]){out.textContent=invalid;return}
        for(let n=+m[1];n<=Number(m[2]||m[1]);n++)nums.add(n);
      }
      const changes=[...nums].map(n=>buttons[n-1]).filter(b=>!marked(b));
      changes.forEach(b=>b.click());
      if(changes.length)batch=changes;
      revert.hidden=!batch.length;out.textContent='+'+changes.length;
      input.value='';input.focus();
    };
    revert.onclick=()=>{batch.slice().reverse().filter(marked).forEach(b=>b.click());reset();input.focus()};
    form.append(input,submit,revert,out);box.append(make('summary',bulk),form);
    $('.ct-nav').after(box);return;
  }
  const vehicle=group==='models';
  const entries=[...document.querySelectorAll(vehicle?'tr[data-vehicle-model]':'details[data-gold] > div')];
  if(entries.length!==(vehicle?96:42))return;
  const panels=new Map(),ids=new Set(),bar=make('section',null,'cp-bar');
  const label=make('label'),only=make('input'),score=make('strong'),hint=make('small'),go=make('button',next),query=make('input');
  only.type='checkbox';label.append(only,' '+pending);
  query.type='search';query.placeholder=search;query.setAttribute('aria-label',search);
  bar.append(score,label,go,hint);
  if(vehicle)bar.append(query,make('small',note));
  $('.article-head').after(bar);
  let done=new Set(),local=true;
  const rows=entries.map((entry,i)=>{
    const id=entry.id=group+'-'+(i+1);
    ids.add(id);
    const panel=entry.closest('details');
    if(!panels.has(panel)){
      const total=make('small',null,'cp-total');
      panel.querySelector('summary').append(total);
      panels.set(panel,{total,items:[]});
    }
    const host=entry.querySelector(vehicle?'th':'span');
    const title=host.textContent.trim(),tick=make('input');
    tick.type='checkbox';tick.setAttribute('aria-label',title);
    const line=make('label');
    line.append(tick,' ',...host.childNodes);host.append(line);
    const row={id,entry,panel,tick,title};
    panels.get(panel).items.push(row);
    tick.onchange=()=>{
      if(tick.checked)done.add(id);else done.delete(id);
      try{localStorage.setItem(key(group),JSON.stringify({
        done:[...done],total:rows.length,target:rows.length,next:rows.find(x=>!done.has(x.id))?.id||'',updated:Date.now()
      }));local=true}catch{local=false}
      render();if(entry.hidden)only.focus();
    };
    return row;
  });
  function render(){
    const q=query.value.trim().toLowerCase().replace(/[’']/g,'');
    for(const r of rows){
      r.tick.checked=done.has(r.id);
      r.entry.hidden=only.checked&&r.tick.checked||!r.title.toLowerCase().replace(/[’']/g,'').includes(q);
      r.entry.classList.toggle('cp-checked',r.tick.checked);
    }
    for(const [panel,{items,total}] of panels){
      total.textContent=items.filter(r=>r.tick.checked).length+' / '+items.length;
      panel.hidden=items.every(r=>r.entry.hidden);
      if(q&&!panel.hidden)panel.open=true;
    }
    score.textContent=(vehicle?cars:gold)+'  '+done.size+' / '+rows.length;
    hint.textContent=local?saved:volatile;
    const remaining=rows.filter(r=>!r.tick.checked&&!r.entry.hidden);
    go.disabled=!remaining.length;
    go.textContent=done.size===rows.length?finished:next+' ('+remaining.length+')';
  }
  function reveal(r){
    if(!r)return;
    r.panel.open=true;r.entry.scrollIntoView({block:'center'});r.tick.focus({preventScroll:true});
  }
  function jump(){
    const r=rows.find(r=>'#'+r.id===location.hash);
    if(r){query.value='';only.checked=false;render();reveal(r)}
  }
  go.onclick=()=>reveal(rows.find(r=>!r.tick.checked&&!r.entry.hidden));
  only.onchange=render;query.oninput=render;
  sync(()=>{
    if(local){
      const list=read(group).done;
      done=new Set(Array.isArray(list)?list.filter(id=>ids.has(id)):[]);
    }
    render();
  });
  window.addEventListener('hashchange',jump);
  jump();
})();