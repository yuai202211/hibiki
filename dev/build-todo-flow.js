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
