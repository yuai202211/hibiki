'use strict';
const fs=require('fs'),path=require('path');
module.exports=function(h){
 const rep=(a,b)=>{if(h.split(a).length!==2)throw Error('todo-flow anchor: '+a.slice(0,100));h=h.replace(a,b);};
 const start=h.indexOf('function renderTodoPage(){'),end=h.indexOf("let QG_OPEN='';",start);
 if(start<0||end<start)throw Error('todo renderer missing');
 h=h.slice(0,start)+'function renderTodoPage(){return tfRender();}\n'+h.slice(end);
 rep("if(!pb||pb.querySelector('.pln-wrap'))return;","if(!pb||pb.querySelector('.tf-root')||pb.querySelector('.pln-wrap'))return;");
 rep('function closePage(){','function closePage(){try{TF.carry=null;tfSaveDraft();}catch(e){}');
 const section=(a,b,body)=>{
  const i=h.indexOf(a),j=h.indexOf(b,i+1);
  if(i<0||j<0||h.indexOf(a,i+1)>=0)throw Error('input viewport anchor: '+a);
  h=h.slice(0,i)+body+'\n'+h.slice(j);
 };
 rep("function taGrow(ta){if(!ta||ta._grow||ta.tagName!=='TEXTAREA')return;","function taGrow(ta){if(!ta||ta._grow||ta.tagName!=='TEXTAREA'||mobileInputLayout()||ta===document.activeElement||ta.closest('#sheet,#sheet2,.tf-root'))return;");
 section('function kbOn(host)','const kvTxt=', '');
 section('function kvCoverTop(el,top0)','const CMB=',fs.readFileSync(path.join(__dirname,'input-viewport.js'),'utf8'));
 section('function kvSheetTop(el)','function iosSw(', '');
 // Touch keyboards must keep the original native editing host and selection.
 rep("if(CMB.t&&CMB.t!==t){cmbSync();cmbBack();}","if(mobileInputLayout()&&!CMB.open){if(document.activeElement!==t&&t.offsetHeight)t.focus({preventScroll:true});return;}if(CMB.t&&CMB.t!==t){cmbSync();cmbBack();}");
 for(const start of ["$('o1t').oninput=()=>{","ta.oninput=()=>{frs[i]=ta.value;","x.oninput=()=>{mvPts[i]=x.value;"]){
  rep(start,start.replace('()=>{','(ev)=>{if(ev&&(ev.isComposing||imeField===ev.target))return;'));
 }
 // Keep IME candidates in the native editor until commit. A synthetic input
 // on the hidden source also writes into the activity and draft fields.
 rep("if(t&&t.id==='cmTa')cmbSync();","if(t&&t.id==='cmTa'&&!ev.isComposing&&imeField!==t)cmbSync();");
 rep("if(document.activeElement!==ta)return;const b=ev.target.closest","if(document.activeElement!==ta||imeField===ta)return;const b=ev.target.closest");
 rep("if(CMB.t&&CMB.t!==t){cmbSync();","if(CMB.t===t&&document.activeElement===ta)return;if(CMB.t&&CMB.t!==t){cmbSync();");
 rep("$('shSave').onclick=()=>{","$('shSave').onclick=()=>{if(imeField&&$('sheet').contains(imeField)){toast('変換を確定してから記録してください');return;}if(CMB.open)cmbSync();");
 // Never time out of protecting a focused editor during a cloud refresh.
 rep('if(window.__rendPend){window.__rendPend=false;try{render();','if(window.__rendPend&&!paneBusy()){window.__rendPend=false;try{render();');
 rep('function renderTimeline(pane){',"function renderTimeline(pane){if(pane.contains(document.activeElement)&&(imeField===document.activeElement||document.activeElement.matches('.hinl textarea'))){window.__rendPend=true;return;}");
 rep('if(sheetSt&&sheetSt.wr&&!sheetSt.saved&&sheetSt.mkDraft){const g=sheetSt.mkDraft();',"if(imeField&&sh.contains(imeField))return;if(sheetSt&&sheetSt.wr&&!sheetSt.saved&&sheetSt.mkDraft){const g=sheetSt.mkDraft();");
 rep("['input','change','click'].forEach(t=>sh.addEventListener(t,sv))","['input','change','click','compositionend'].forEach(t=>sh.addEventListener(t,sv))");
 rep("['input','change','click'].forEach(t=>sh.removeEventListener(t,sv))","['input','change','click','compositionend'].forEach(t=>sh.removeEventListener(t,sv))");
 for(const prefix of ["ip.onkeydown=ev=>{","$('nowHito').onkeydown=ev=>{","pi.onkeydown=ev=>{","pin.onkeydown=ev=>{","$('shPlace').addEventListener('keydown',ev=>{","x.onkeydown=ev=>{"]){
  const a=prefix+"if(ev.key==='Enter'&&!ev.isComposing";
  if(!h.includes(a))throw Error('diary IME anchor: '+prefix);
  h=h.split(a).join(prefix+"if(imeKey(ev))return;if(ev.key==='Enter'");
 }
 rep("a.closest('#scr,#pane,#sheet,#sheet2')","a.closest('#scr,#pane,#sheet,#sheet2,#page')");
 rep('if(f){try{f.scrollIntoView({block:\'center\'});}catch(e){}hitoFocus(f);}','if(f)hitoFocus(f);');
 rep('try{el.focus();const n=String(el.value', 'try{el.focus({preventScroll:true});const n=String(el.value');
 rep("setTimeout(()=>{if(!sh.contains(ctl)&&!nx)return;","setTimeout(()=>{if(kvTxt(document.activeElement)||!sh.contains(ctl))return;");
 rep("top=()=>{try{sh.scrollTop=0;}","top=()=>{try{if(!sh.contains(document.activeElement))sh.scrollTop=0;}");
 rep('function openTodoPage(){closeSheet();',"function openTodoPage(){TF.dateEdit=null;TF.tomorrowOpen=false;TF.top=true;TF.tools=false;TF.search=false;TF.confirm='';closeSheet();");
 rep("$('teDone').onclick=()=>{save();closeSub();tdComplete(id);if(after)after();};","$('teDone').onclick=()=>{save();closeSub();if(pageMode==='todo'&&$('page').querySelector('.tf-root')){tfComplete(id,false);return;}tdComplete(id);if(after)after();};");
 rep("t.closest('input,textarea,select,[contenteditable=\"true\"],.scrub,.mg-ghost')","t.closest('input,textarea,select,[contenteditable=\"true\"],.scrub,.mg-ghost,.tf-grip')");
 rep("filter(id=>!m[id].del&&!m[id].idea)","filter(id=>!m[id].del&&!m[id].idea&&!m[id].tfDraft)");
 rep("const op=tdOpen().filter(x=>!tdHib(x)).length+plnOpen(todayStr()).length+plnLate().length,dn=tdDoneToday().length;","const op=tfToday(false).length+tfOtherDays(todayStr()).earlier.length,dn=tfToday(true).length;");
 const nav=/(<button[^>]*id="navTodo"[\s\S]*?<span>)予定(<\/span>)/;if(!nav.test(h))throw Error('todo nav missing');h=h.replace(nav,'$1ToDo$2');
 // Replace the old renderer instead of retaining two full list implementations.
 fs.writeFileSync(path.join(__dirname,'../todo-flow.css'),fs.readFileSync(path.join(__dirname,'todo-flow.css')));
 rep('</style>',fs.readFileSync(path.join(__dirname,'input-viewport.css'),'utf8')+'</style>\n<link rel="stylesheet" href="./todo-flow.css?v=c50.39">\n<script src="./dev/todo-carry.js?v=c50.42"></script>\n<script src="./dev/todo-single.js?v=c50.43"></script>');
 rep('\nboot();','\n'+fs.readFileSync(path.join(__dirname,'todo-flow.js'),'utf8')+'\nboot();');
 return h;
};
