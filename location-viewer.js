(() => {
  const root=document.querySelector('main');
  if (!root || !root.querySelector('.spot-pics') || !window.HTMLDialogElement?.prototype.showModal) return;
  const modal=document.createElement('dialog');
  modal.className='vx-zoom spot-modal';
  modal.innerHTML='<form method="dialog"><button aria-label="×">×</button></form><img alt=""><footer><button type="button">‹</button><span aria-live="polite"></span><button type="button">›</button></footer>';
  document.body.append(modal);
  const image=modal.querySelector('img'), title=modal.querySelector('span');
  const [prev,next]=modal.querySelectorAll('footer button');
  let group=[], index=0;
  function display(i) {
    index=(i+group.length)%group.length;
    modal.classList.remove('vx-original');
    const el=group[index];
    image.alt=el.querySelector('img').alt;
    image.src=el.href;
    title.textContent=image.alt;
    modal.setAttribute('aria-label',title.textContent);
    prev.hidden=next.hidden=group.length<=1;
    prev.setAttribute('aria-label','‹ '+group[(index+group.length-1)%group.length].querySelector('img').alt);
    next.setAttribute('aria-label','› '+group[(index+1)%group.length].querySelector('img').alt);
    modal.scrollTo(0,0);
  }
  root.addEventListener('click',e=>{
    const a=e.target.closest('a.spot-pic');
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    group=[...a.closest('.spot-pics').querySelectorAll('a.spot-pic')];
    display(group.indexOf(a));modal.showModal();
    document.documentElement.classList.add('vx-zooming');
  });
  modal.onclose=()=>{document.documentElement.classList.remove('vx-zooming');image.removeAttribute('src');group=[]};
  prev.onclick=()=>display(index-1);next.onclick=()=>display(index+1);
  modal.onclick=e=>{if(e.target===modal)modal.close()};
  modal.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();display(index+(e.key==='ArrowRight'?1:-1))}
  };
  let start=null;
  image.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
  image.ontouchend=e=>{
    if(!start||modal.classList.contains('vx-original'))return;
    const dx=start.clientX-e.changedTouches[0].clientX,dy=start.clientY-e.changedTouches[0].clientY;
    if(Math.abs(dx)>50&&Math.abs(dx)>2*Math.abs(dy)&&group.length>1)display(index+Math.sign(dx));
    start=null;
  };
  image.onclick=()=>modal.classList.toggle('vx-original');
})();
