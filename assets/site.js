const menu=document.querySelector('#nav'), burger=document.querySelector('.burger');
function toggleMenu(show){
  menu.classList.toggle('open',show);
  burger.setAttribute('aria-expanded',show);
}
burger.addEventListener('click',()=>toggleMenu(!menu.classList.contains('open')));
document.addEventListener('click',e=>{if(!burger.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu.classList.contains('open')){toggleMenu(false);burger.focus()}
});
document.addEventListener('focusin',e=>{if(!e.target.closest('.top'))toggleMenu(false)});
document.querySelector('#copy')?.addEventListener('click',async()=>{
  const text=document.querySelector('.address a').textContent, feedback=document.querySelector('#feedback');
  try{await navigator.clipboard.writeText(text);feedback.textContent='Adresse copiée'}
  catch{feedback.textContent='Sélectionnez l’adresse pour la copier.'}
});
const cards=[...document.querySelectorAll('.project')],filters=document.querySelectorAll('.filters button');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function reveal(el,i){
  if(!reduced.matches)el.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:650,delay:i*65,easing:'cubic-bezier(.16,.85,.25,1)',fill:'backwards'});
}
const observer=new IntersectionObserver(entries=>{
  entries.filter(e=>e.isIntersecting).forEach(({target},i)=>{observer.unobserve(target);reveal(target,i)});
});
document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
filters.forEach((button,index)=>button.addEventListener('click',()=>{
  filters.forEach(btn=>btn.setAttribute('aria-pressed',btn===button));
  let i=0;
  cards.forEach(card=>{
    card.hidden=index!==0&&card.dataset.category!==button.textContent;
    if(!card.hidden){observer.unobserve(card);reveal(card,i++)}
  });
}));
cards.forEach(card=>card.addEventListener('pointermove',e=>{
  if(reduced.matches||e.pointerType!=='mouse')return;
  const box=card.getBoundingClientRect();
  card.style.setProperty('--ry',((e.clientX-box.left)/box.width-.5)*18+'deg');
  card.style.setProperty('--rx',(.5-(e.clientY-box.top)/box.height)*15+'deg');
}));

// Keep long project reports readable and bring navigation back on upward scroll.
const topbar=document.querySelector('.top');
const sections=[...document.querySelectorAll('main>.block')];
let previous=0,queued=false;
function onScroll(){
  const y=window.scrollY;
  const fixed=y>95;
  topbar.classList.toggle('floating',fixed);
  if(!fixed||y<previous-4)topbar.classList.remove('away');
  if(fixed&&y>previous+4&&!menu.classList.contains('open'))topbar.classList.add('away');
  if(sections.length){
    let current=0;
    sections.forEach((section,i)=>{
      if(section.getBoundingClientRect().top<=innerHeight*.38)current=i+1;
    });
    if(y+innerHeight>=document.documentElement.scrollHeight-4)current=sections.length;
    Array.from(menu.children).forEach((a,i)=>{
      if(i===current)a.setAttribute('aria-current',i?'location':'page');
      else a.removeAttribute('aria-current');
    });
  }
  if(Math.abs(y-previous)>4)previous=y;
  queued=false;
}
addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(onScroll)}},{passive:true});
onScroll();
