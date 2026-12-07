(() => {
  'use strict';
  const controls=document.getElementById('projectFilter');
  const count=document.getElementById('projectCount');
  const cards=[...document.querySelectorAll('.project-case')];
  if(!controls || !count || !cards.length) return;
  controls.hidden=false;
  function filter(category){
    let shown=0;
    cards.forEach(card=>{const visible=category==='all'||card.dataset.category.split(' ').includes(category);card.hidden=!visible;if(visible)shown++;});
    controls.querySelectorAll('button[data-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.filter===category)));
    count.textContent=shown+' '+(shown===1?'project':'projects')+' shown';
  }
  controls.addEventListener('click',event=>{const button=event.target.closest('button[data-filter]');if(button)filter(button.dataset.filter);});
  window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);const target=cards.find(card=>card.id===id);if(target){filter('all');target.scrollIntoView({block:'start'});}});
})();
