/* One correction after focus or keyboard resizing settles. Typing and native
   viewport panning do not initiate scrolling. */
function mobileInputLayout(){
 return window.innerWidth<500||window.matchMedia('(pointer: coarse)').matches;
}
function revealInput(field,viewportTop,viewportBottom){
 if(field.closest('#cmBar,#mvp'))return;
 let sc=field.parentElement;
 while(sc&&sc!==document.body){
  if(/^(auto|scroll)$/.test(getComputedStyle(sc).overflowY)&&sc.scrollHeight>sc.clientHeight+1)break;
  sc=sc.parentElement;
 }
 if(!sc||sc===document.body)return;
 const bounds=sc.getBoundingClientRect(),r=field.getBoundingClientRect();
 const top=Math.max(viewportTop,bounds.top)+8;
 let bottom=Math.min(viewportBottom,bounds.bottom)-8;
 const sheet=field.closest('#sheet,#sheet2');
 for(const bar of (sheet||document).querySelectorAll(sheet?'.sh-btns':'#nowBar,#slpbar,#nav')){
  if(!bar.offsetHeight||bar.contains(field))continue;
  const b=bar.getBoundingClientRect();
  if(b.top>top&&b.bottom>=r.top&&b.left<r.right&&b.right>r.left)bottom=Math.min(bottom,b.top-6);
 }
 if(bottom<=top)return;
 const delta=r.height>bottom-top?(r.bottom<top||r.top>bottom?r.top-top:0):
  r.bottom>bottom?r.bottom-bottom:Math.min(0,r.top-top);
 if(Math.abs(delta)>2)sc.scrollTop+=Math.round(delta);
}
let inputTimer=0,imeField=null,inputPending=false;
// Safari may end composition just before delivering the same Enter key.
let imeCommit=null,imeAt=0;
function imeKey(e){
 return e.isComposing||e.keyCode===229||e.target===imeField||
  (e.target===imeCommit&&Date.now()-imeAt<60);
}
function settleInput(){
 const app=$('app'),field=document.activeElement,vv=window.visualViewport;
 if(!app)return;
 if(imeField&&imeField===field){inputPending=true;return;}
 inputPending=false;
 const typing=kvTxt(field)&&app.contains(field);
 const top=vv?vv.offsetTop:0,bottom=top+(vv?vv.height:window.innerHeight);
 const fit=typing&&mobileInputLayout()&&vv&&Math.abs(vv.scale-1)<0.02&&window.innerHeight-vv.height>80;
 if(fit){
  const height=Math.max(1,Math.round(bottom-app.getBoundingClientRect().top));
  const value=height+'px';
  if(app.style.height!==value)app.style.height=value;
  app.style.setProperty('--input-room',Math.max(60,Math.floor(vv.height*0.52))+'px');
 }else if(app.classList.contains('kbfit')){
  app.style.removeProperty('height');app.style.removeProperty('--input-room');
 }
 app.classList.toggle('kbfit',!!fit);
 app.classList.toggle('fp-typing',!!(typing&&mobileInputLayout()&&field.closest('#fpForm')));
 if(!typing){document.querySelectorAll('.kbty').forEach(el=>el.classList.remove('kbty'));return;}
 if(!vv||Math.abs(vv.scale-1)<0.02)revealInput(field,top,bottom);
}
function scheduleInput(){
 clearTimeout(inputTimer);
 inputTimer=setTimeout(settleInput,180);
}
document.addEventListener('focusin',event=>{
 const t=event.target;
 if(!kvTxt(t))return;
 const sheet=t.closest('#sheet');
 if(sheet){
  sheet.classList.add('kbty');
  if(t.tagName==='TEXTAREA'&&!mobileInputLayout()&&!t.closest('#cmBar')&&cmbEl()&&!t.classList.contains('cm-away'))cmbOpen(t);
 }
 scheduleInput();
});
document.addEventListener('focusout',event=>{
 if(imeField===event.target)imeField=null;
 if(imeCommit===event.target)imeCommit=null;
 if(kvTxt(event.target))scheduleInput();
});
document.addEventListener('compositionstart',event=>{imeField=event.target;imeCommit=null;},true);
document.addEventListener('compositionend',event=>{
 if(imeField===event.target)imeField=null;
 imeCommit=event.target;imeAt=Date.now();
 if(event.target.id==='cmTa'&&event.target===$('cmTa'))cmbSync();
 else if(event.target.oninput&&event.target.matches('#o1t,.fr-t,.mvpi'))event.target.oninput();
 if(inputPending)scheduleInput();
},true);
(window.visualViewport||window).addEventListener('resize',scheduleInput);
