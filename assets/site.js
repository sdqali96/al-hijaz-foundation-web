'use strict';
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const desktopMenu=window.matchMedia('(min-width:1001px)');
const navToggle=document.querySelector('.nav-toggle'),nav=document.querySelector('#site-navigation');
const aboutGroup=document.querySelector('.nav-about'),aboutToggle=document.querySelector('.about-toggle'),aboutSubmenu=document.querySelector('#about-submenu');
function setAbout(open){
 if(!aboutGroup||!aboutToggle||!aboutSubmenu)return;
 aboutToggle.setAttribute('aria-expanded',String(open));
 aboutGroup.classList.toggle('submenu-open',open);
 aboutSubmenu.toggleAttribute('inert',!open);
}
function setMenu(open){
 if(!navToggle||!nav)return;
 const expanded=!desktopMenu.matches&&open;
 navToggle.setAttribute('aria-expanded',String(expanded));
 nav.classList.toggle('open',expanded);
 nav.toggleAttribute('inert',!desktopMenu.matches&&!expanded);
 if(!expanded)setAbout(false);
}
if(navToggle&&nav){
 document.documentElement.classList.add('motion-enhanced');
 setMenu(false);
 navToggle.addEventListener('click',()=>setMenu(navToggle.getAttribute('aria-expanded')!=='true'));
 nav.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
 aboutToggle?.addEventListener('click',()=>setAbout(aboutToggle.getAttribute('aria-expanded')!=='true'));
 // Hover is an additional shortcut on desktop: the separate toggle remains usable with touch and keyboard.
 aboutGroup?.addEventListener('pointerenter',e=>{if(desktopMenu.matches&&e.pointerType==='mouse')setAbout(true)});
 aboutGroup?.addEventListener('pointerleave',e=>{if(desktopMenu.matches&&e.pointerType==='mouse'&&!aboutGroup.contains(document.activeElement))setAbout(false)});
 aboutGroup?.addEventListener('focusout',e=>{if(!aboutGroup.contains(e.relatedTarget))setAbout(false)});
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(aboutToggle?.getAttribute('aria-expanded')==='true'){setAbout(false);aboutToggle.focus();return}
  if(navToggle.getAttribute('aria-expanded')==='true'){setMenu(false);navToggle.focus()}
 });
 document.addEventListener('click',e=>{
  if(aboutGroup&&!aboutGroup.contains(e.target))setAbout(false);
  if(navToggle.getAttribute('aria-expanded')==='true'&&!nav.contains(e.target)&&!navToggle.contains(e.target))setMenu(false);
 });
 desktopMenu.addEventListener('change',()=>setMenu(false));
}

// Filter changes remain instantaneous; only the newly displayed results get a short visual entrance.
const resultAnimations=new WeakMap();
function animateResults(elements){
 if(reducedMotion.matches||!Element.prototype.animate)return;
 let visibleIndex=0;
 for(const el of elements){
  const rect=el.getBoundingClientRect();
  if(rect.bottom<0||rect.top>window.innerHeight+24||!rect.height)continue;
  resultAnimations.get(el)?.cancel();
  const animation=el.animate([{opacity:.88,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,delay:Math.min(visibleIndex++*24,72),easing:'cubic-bezier(.22,.68,.23,1)',fill:'backwards'});
  resultAnimations.set(el,animation);
  animation.onfinish=()=>{if(resultAnimations.get(el)===animation)resultAnimations.delete(el)};
 }
}
const params=new URLSearchParams(location.search);
const filters=[...document.querySelectorAll('[data-category-filter]')],search=document.querySelector('#course-search'),groups=[...document.querySelectorAll('[data-group]')],cards=[...document.querySelectorAll('.category-group .course-card')];
if(filters.length){
 let selected=filters.some(x=>x.dataset.categoryFilter===params.get('category'))?params.get('category'):'all';
 const visibleCard=c=>!c.hidden&&!c.closest('.category-group').hidden;
 const apply=(animate=false,categoryChange=false)=>{const before=animate?new Set(cards.filter(visibleCard)):null;const term=search.value.trim().toLocaleLowerCase('en-GB');let total=0;
 filters.forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.categoryFilter===selected)));
 groups.forEach(g=>{const active=selected==='all'||selected===g.dataset.group;const children=[...g.querySelectorAll('.course-card')];let count=0;children.forEach(c=>{const show=active&&c.dataset.search.toLocaleLowerCase('en-GB').includes(term);c.hidden=!show;if(show)count++});g.hidden=!active||(children.length>0&&count===0)||(children.length===0&&!!term);total+=count});
 document.querySelector('#course-count').textContent='Showing '+total+' '+(total===1?'course':'courses');
 document.querySelector('#no-results').hidden=total>0||(!term&&selected==='adult');
 if(animate)animateResults(cards.filter(c=>visibleCard(c)&&(categoryChange||!before.has(c))));
 };
 const select=(v,scroll=false)=>{const categoryChange=selected!==v;selected=v;const u=new URL(location.href);if(v==='all')u.searchParams.delete('category');else u.searchParams.set('category',v);history.replaceState({},'',u);apply(true,categoryChange);if(scroll)document.querySelector('.filter-bar').scrollIntoView({block:'center'})};
 filters.forEach(f=>f.addEventListener('click',()=>select(f.dataset.categoryFilter)));
 document.querySelectorAll('[data-show-category]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.showCategory,true)));
 search.addEventListener('input',()=>apply(true));
 reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)for(const c of cards)resultAnimations.get(c)?.cancel()});
 document.querySelector('#reset-filters').addEventListener('click',()=>{search.value='';select('all')});
 apply();
}
const form=document.getElementById('enquiry-form');
if(form){
 const select=form.elements.course||form.elements.kind;const value=params.get(form.elements.course?'course':'type');
 if(value&&[...select.options].some(o=>o.value===value))select.value=value;
 if(form.elements.subject&&params.get('subject'))form.elements.subject.value=params.get('subject').slice(0,150);
 select.addEventListener('change',()=>{if(form.elements.subject&&!form.elements.subject.value)form.elements.subject.value=select.value});
 const feedback=document.getElementById('form-feedback'),submit=form.querySelector('[type=submit]');
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!form.reportValidity())return;
  submit.disabled=true;const label=submit.textContent;submit.textContent='Sending…';feedback.className='';feedback.textContent='';
  try{
   const payload=Object.fromEntries(new FormData(form));const response=await fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload)});
   const result=await response.json();
   if(!response.ok||!result.ok)throw new Error(result.error||'Unable to send your request. Please try again.');
   feedback.className='feedback-success';feedback.textContent='Thank you. Your request has been recorded. Your reference is '+result.reference+'. This is not a confirmed enrolment or booking.';form.reset();
  }catch(err){feedback.className='feedback-error';feedback.textContent=err.message||'Unable to send your request. Please try again.';}
  finally{submit.disabled=false;submit.textContent=label;feedback.focus();}
 });
}
const support=document.querySelector('#support-button');
if(support){
 let amount=25;const custom=document.getElementById('custom-amount'),buttons=[...document.querySelectorAll('[data-amount]')];
 buttons.forEach(b=>b.addEventListener('click',()=>{amount=Number(b.dataset.amount);custom.value='';buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.getElementById('support-feedback').hidden=true}));
 custom.addEventListener('input',()=>{amount=Number(custom.value);buttons.forEach(x=>x.setAttribute('aria-pressed','false'));document.getElementById('support-feedback').hidden=true});
 support.addEventListener('click',()=>{if(custom.value&&!custom.reportValidity())return;if(!Number.isFinite(amount)||amount<1){custom.focus();return}document.getElementById('support-feedback').hidden=false;document.getElementById('support-enquiry').href='/contact/?type=Education%20support%20enquiry&subject='+encodeURIComponent('Support Islamic education – £'+amount);document.getElementById('support-enquiry').focus()});
}

// ===== Motion and dynamic graphics (progressive, no third-party animation library) =====
(() => {
 const header=document.querySelector('.site-header');
 const photos=[...document.querySelectorAll('.hero-visual,.pathway-image,.service-image,.detail-media,.revert-media,.support-image')];
 const ornaments=[...document.querySelectorAll('.hero,.page-intro,.detail-top,.dark-section,.cta-band,.footer,.welcome-emblem,.service-plain')];
 const parallaxItems=[...photos.map(el=>({el,kind:'photo',property:'--photo-y',value:null})),...ornaments.map(el=>({el,kind:'ornament',property:'--ornament-y',value:null}))];
 const byElement=new Map(parallaxItems.map(item=>[item.el,item]));
 const near=new Set();
 const revealTargets=[...new Set(document.querySelectorAll(
  '.section-head,.section .split>div,.section .split>blockquote,.pathway-card,.course-card,.service-card,.category-heading,.revert-banner,.pillar-grid>article,.review-empty,.booking-card,.form-aside,.portal-card,.portal-grid>div,.support-layout>div:first-child,.article-text>h2,.article-wide>h2,.cta-inner>div,.footer-grid>div'
 ))];
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 let observer,enterObserver,frame=0,lastTime=0,enabled=false,headerScrolled=false;
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(render)};
 function updateHeader(){
  const scrolled=window.scrollY>12;
  if(scrolled!==headerScrolled){header?.classList.toggle('is-scrolled',scrolled);headerScrolled=scrolled}
 }
 function render(time){
  frame=0;
  updateHeader();
  if(!enabled||document.hidden)return;
  const dt=lastTime?clamp(time-lastTime,8,60):16;
  lastTime=time;
  const smoothing=1-Math.exp(-dt/105);
  const vh=window.innerHeight;
  // Read every visible frame before any write, limiting layout work to nearby graphics.
  const updates=[];
  let unfinished=false;
  for(const item of near){
   const r=item.el.getBoundingClientRect();
   if(!r.height||r.bottom<-120||r.top>vh+120)continue;
   const position=clamp((vh/2-(r.top+r.height/2))/((vh+r.height)/2),-1,1);
   // Every photo has more overscan than its maximum displacement.
   const range=item.kind==='photo'?Math.min(28,r.height*.042):Math.min(36,r.height*.11);
   const target=position*range;
   const current=item.value===null?target:item.value+(target-item.value)*smoothing;
   item.value=Math.abs(target-current)<.15?target:current;
   if(Math.abs(target-item.value)>.15)unfinished=true;
   updates.push(item);
  }
  for(const item of updates)item.el.style.setProperty(item.property,item.value.toFixed(2)+'px');
  if(unfinished)schedule();else lastTime=0;
 }
 function stopMotion(){
  enabled=false;
  observer?.disconnect();enterObserver?.disconnect();
  observer=enterObserver=undefined;
  if(frame)cancelAnimationFrame(frame);
  frame=0;lastTime=0;near.clear();
  for(const item of parallaxItems){
   item.value=null;
   item.el.classList.remove('motion-active','motion-photo','motion-ornament');
   item.el.style.removeProperty(item.property);
  }
  for(const el of revealTargets){el.classList.remove('motion-enter');el.style.removeProperty('--motion-delay')}
 }
 function startMotion(){
  if(enabled||reducedMotion.matches||!('IntersectionObserver' in window))return;
  enabled=true;
  for(const item of parallaxItems)item.el.classList.add(item.kind==='photo'?'motion-photo':'motion-ornament');
  observer=new IntersectionObserver(entries=>{
   if(!enabled)return;
   for(const entry of entries){
    const item=byElement.get(entry.target);
    if(!item)continue;
    if(entry.isIntersecting){near.add(item);item.el.classList.add('motion-active')}
    else{near.delete(item);item.el.classList.remove('motion-active');item.value=null;item.el.style.removeProperty(item.property)}
   }
   schedule();
  },{rootMargin:'120px 0px 120px 0px',threshold:0});
  parallaxItems.forEach(item=>observer.observe(item.el));
  enterObserver=new IntersectionObserver(entries=>{
   if(!enabled||!enterObserver)return;
   let i=0;
   for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const el=entry.target;
    // All content is always readable; animate only once as it enters the viewport.
    el.style.setProperty('--motion-delay',Math.min(i++*25,75)+'ms');
    el.classList.add('motion-enter');
    enterObserver.unobserve(el);
    const finish=event=>{if(event.target!==el)return;el.classList.remove('motion-enter');el.style.removeProperty('--motion-delay');el.removeEventListener('animationend',finish)};
    el.addEventListener('animationend',finish);
   }
  },{rootMargin:'0px 0px 8px 0px',threshold:.03});
  for(const el of revealTargets)enterObserver.observe(el);
  schedule();
 }
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0;lastTime=0}else schedule()});
 reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)stopMotion();else startMotion();schedule()});
 updateHeader();startMotion();
})();

// Smooth native details/summary disclosures: preserve keyboard and native semantics.
(() => {
 if(!Element.prototype.animate)return;
 const disclosures=[...document.querySelectorAll('.module-list details')];
 const active=new WeakMap();
 function finish(el,target,animation){
  el.open=target;
  el.classList.remove('motion-disclosure');
  if(animation){animation.onfinish=null;animation.cancel()}
  active.delete(el);
 }
 for(const el of disclosures){
  const summary=el.querySelector('summary');
  if(!summary)continue;
  summary.addEventListener('click',event=>{
   if(reducedMotion.matches||event.defaultPrevented)return;
   event.preventDefault();
   const previous=active.get(el);
   const target=previous?!previous.target:!el.open;
   const from=el.getBoundingClientRect().height;
   if(previous){previous.animation.onfinish=null;previous.animation.cancel()}
   el.classList.add('motion-disclosure');
   el.open=target;
   const to=el.getBoundingClientRect().height;
   el.open=true;
   if(Math.abs(from-to)<1){finish(el,target);return}
   const animation=el.animate([{height:from+'px'},{height:to+'px'}],{duration:340,easing:'cubic-bezier(.22,.68,.23,1)',fill:'both'});
   active.set(el,{target,animation});
   animation.onfinish=()=>{if(active.get(el)?.animation===animation)finish(el,target,animation)};
  });
 }
 reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)for(const el of disclosures){const state=active.get(el);if(state)finish(el,state.target,state.animation)}});
})();
