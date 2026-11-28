'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'todo-flow.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const timers=new Map(),store=new Map();let n=0,writes=0,scheduled=0;
const ctx={state:{todos:{},memos:{}},Date,Math,localSaveFail:false,todayStr:()=> '2026-11-28',CL:{uid:'test'},
 localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},mutate:fn=>{writes++;fn();},
 setTimeout:fn=>{timers.set(++n,fn);scheduled++;return n;},clearTimeout:id=>timers.delete(id),$:()=>null,toast:()=>{}};
vm.createContext(ctx);vm.runInContext(src,ctx);const run=s=>vm.runInContext(s,ctx);
run("TF.composing=true;tfInput('・にほんご')");assert.equal(writes,0);assert.equal(scheduled,0);assert.equal(run('tfApply()'),false);assert.equal(run('tfSaveDraft()'),false);assert(store.size);
run("TF.composing=false;tfInput('・日本語の大タイトル\n長い内容'.repeat(300))".replace(/\n/g,'\\n'));assert.equal(scheduled,1);assert.equal(timers.size,1);[...timers.values()][0]();assert.equal(writes,1);assert.equal(run('TF.draft.dirty'),false);
const before=run('TF.draft.text');run('TF.draft=null;tfLoad()');assert.equal(run('TF.draft.text'),before);
// The shipped guard prevents a direct background renderer from replacing focused/IME fields.
ctx.document={activeElement:{closest:()=>true}};assert.equal(run('tfRender()'),undefined);run('TF.composing=true');assert.equal(run('tfRender(true)'),undefined);run('TF.composing=false');
const controller=fs.readFileSync(path.join(__dirname,'input-viewport.js'),'utf8');
const events={}, viewportEvents={};
const vv={height:500,offsetTop:0,scale:1,addEventListener:(key,fn)=>viewportEvents[key]=fn};
const classes=new Set(),style={setProperty(k,v){this[k]=v;},removeProperty(k){delete this[k];}};
const app={style,contains:()=>true,getBoundingClientRect:()=>({top:0}),classList:{
 contains:k=>classes.has(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)
}};
const container={scrollTop:0,scrollHeight:1000,clientHeight:500,getBoundingClientRect:()=>({top:50,bottom:500})};
const field={tagName:'TEXTAREA',closest:()=>null,parentElement:container,getBoundingClientRect:()=>({top:300-container.scrollTop,bottom:540-container.scrollTop,height:240})};
ctx.document={activeElement:field,body:{},addEventListener:(key,fn)=>events[key]=fn,querySelectorAll:()=>[]};
ctx.window={innerWidth:390,innerHeight:800,visualViewport:vv};
ctx.$=()=>app;ctx.kvTxt=el=>el===field;ctx.getComputedStyle=()=>({overflowY:'auto'});
vm.runInContext(controller,ctx);
const fire=(type)=>events[type]?.({target:field});
const settle=()=>{const pending=[...timers.values()];timers.clear();pending.forEach(fn=>fn());};
timers.clear();fire('focusin');for(let i=0;i<10;i++)viewportEvents.resize();assert.equal(timers.size,1);
settle();assert.equal(container.scrollTop,48);assert.equal(style.height,'500px');assert(!style.transform);
container.scrollTop=60;
for(const type of ['input','keyup','selectionchange'])fire(type);
assert.equal(timers.size,0);assert.equal(viewportEvents.scroll,undefined);
fire('compositionstart');vv.height=380;viewportEvents.resize();settle();assert.equal(container.scrollTop,60);assert.equal(style.height,'500px');
fire('compositionend');settle();assert.equal(container.scrollTop,168);assert.equal(style.height,'380px');
ctx.document.activeElement=null;fire('focusout');settle();assert(!classes.has('kbfit'));assert(!style.height);
assert(html.includes("ta===document.activeElement"));assert(html.includes("#sheet2,#page'"));assert(!html.includes('function kvSheetTop('));assert(!html.includes('function tfKeepVisible('));
console.log('PASS: IME draft protection, focus retention, viewport resize coalescing, visible-field correction, independent manual scroll, zero typing-induced scrolling, composition deferral and keyboard cleanup.');
