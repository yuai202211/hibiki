'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
function part(a,b){
 const i=html.indexOf(a),j=html.indexOf(b,i+1);
 assert(i>=0&&j>i,a);return html.slice(i,j);
}
const line=start=>part(start,'\n');
for(const width of [390,1280]){
 const actions={},timers=[],fields={},doc={addEventListener:(k,f)=>(actions[k]??=[]).push(f)};
 const fire=(type,target,extra={})=>(actions[type]||[]).forEach(f=>f({target,...extra}));
 const field=id=>({id,tagName:'TEXTAREA',isConnected:true,value:'',dataset:{},
  matches:()=>true,closest:()=>true,dispatchEvent(e){this.oninput?.({target:this,type:e.type});fire(e.type,this);}});
 const ta=doc.activeElement=fields.cmTa=field('cmTa');
 const rows=[field('a'),field('b')].map(t=>({dataset:{},querySelector:s=>s==='.ac-t'?t:nullTime(s)}));
 function nullTime(s){return ['.ac-s','.ac-e'].includes(s)?{value:''}:null;}
 fields.acRows={querySelectorAll:()=>rows,querySelector:()=>rows[0].querySelector('.ac-t')};
 fields.o1t=field('o1t');
 let sent=0,hidden=0,refresh=0,clock=1000;
 const ctx=vm.createContext({document:doc,window:{innerWidth:width,addEventListener(){}},Event,
  Date:{now:()=>clock},$:id=>fields[id],wmRead(){},wmCopy(){},AI_KINDS:{},sheetSt:{},k0o:null,
  setTimeout:f=>timers.push(f),clearTimeout(){},go:()=>sent++,hide:()=>hidden++,render:()=>refresh++});
 const run=s=>vm.runInContext(s,ctx);
 run(part('const kvTxt=','function cmbEl()')+line('function cmbSync()')+'\n'+
  line("document.addEventListener('input',ev=>{const t=ev.target;if(t&&t.id==='cmTa'")+
  '\n'+part('function paneBusy()','function verBusy()'));
 run("let acts=[];"+part('const acRead=()=>','const acSum=')+"\n"+part("$('o1t').oninput=",";{const s=$('hitoSw1')"));
 const read=()=>run('acRead();(()=>{'+line('const actsS=acts.map(a=>')+'return actsS.map(x=>x.t).join("|")})()');
 for(const [src,expected] of [[fields.o1t,'日本語'],[rows[1].querySelector('.ac-t'),'日本語|変換']]){
  ctx.src=src;run('CMB.t=src;CMB.open=true');
  ta.value='';fire('compositionstart',ta);
  for(const s of ['に','にほ','にほん']){ta.value=s;fire('input',ta,{isComposing:true});assert.equal(src.value,'');}
  fire('input',ta,{isComposing:false});assert.equal(src.value,'');
  ta.value=expected.split('|').pop();fire('compositionend',ta);
  assert.equal(read(),expected);fire('input',ta);assert.equal(read(),expected);
 }
 // The real quick-comment handler must leave selection and cancellation to the IME.
 ctx.ip=ta;run(line('ip.onkeydown=ev=>{if(imeKey(ev))'));
 const key=(key,props={})=>ta.onkeydown({key,target:ta,preventDefault(){},...props});
 fire('compositionstart',ta);key('Enter');key('Escape');key(' ');
 run('renderSoon()');timers.shift()();assert.equal(refresh,0);
 fire('compositionend',ta);key('Enter');clock+=100;
 key('Enter',{keyCode:229});key('Enter',{isComposing:true});assert.equal(sent+hidden,0);
 key('Enter');assert.equal(sent,1);
 doc.activeElement=null;fire('focusout',ta);timers.splice(0).pop()();assert.equal(refresh,1);
}
console.log('PASS diary IME: single and multiple saved activity payloads, commit/cancel, Enter, key 229, delayed refresh and blur.');
