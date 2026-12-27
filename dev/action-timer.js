/* HIBIKI 行動タイマー（c50.63・1版目＝土台）
   - 終わりの時刻が空いている記録（今やっている行動）に、行動ごとの標準時間でタイマーを付ける。
   - 日記の記録そのものは書き換えない（完了・中断・繰り越しの時に、今ある「終わり」の入れ方で終わりの時刻を入れるだけ）。
   - タイマーの控えは今ある箱の入れ物（同期される）に st:'kt' で置く。今ある「本番の箱」の数え方には入らない。
   - 残り時間は、記録の始まりの時刻から毎回計算し直す（カウントダウンだけに頼らない）。 */
(function(){
'use strict';
var DEF={ai:30,aibiz:60,aiwork:60,dreambook:10,diary:15,meal:30,mealto:30,snack:15,spa:60,shower:15,rest:15,nap:30,video:15,ytube:15,sns_xv:15,sns_iv:15,spplay:15,read:30,bath:15};
var MINS=[5,10,15,20,30,45,60,90,120,180],EXT=[5,10,15,30,45,60],CAPS=[1,2,3,5];
var WHY=['見積もり不足','作業量の増加','突発トラブル','顧客対応','外部要因','AIの過集中','新しいアイデア','区切りが悪い','その他'];
var SKIP={sleep:1,move:1,stay:1,drive:1};
var SIG='',LAST={},EXTM=15,OPEN='';

function $id(i){return document.getElementById(i);}
function kd(id){try{return kindOf(id)||{};}catch(e){return {};}}
function nm(id){var k=kd(id);return (k.ic||'')+' '+(k.lb||id);}
function std(id){var o=(state.kinds||{})[id];if(o&&o.tbm!=null)return Math.max(0,Math.round(Number(o.tbm))||0);return DEF[id]||0;}
function cap(id){var o=(state.kinds||{})[id];return (o&&Number(o.tbx)>0)?Math.round(Number(o.tbx)):0;}
function startMs(d,s){var p=String(s||'').split(':');var t=new Date(d+'T00:00:00');t.setHours(Number(p[0])||0,Number(p[1])||0,0,0);return t.getTime();}
function hm(ms){var t=new Date(ms);return pad(t.getHours())+':'+pad(t.getMinutes());}
function span(ms){ms=Math.max(0,ms);var s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor((s%3600)/60),c=s%60;return h?(h+'時間'+m+'分'):(m?(m+'分'+pad(c)+'秒'):(c+'秒'));}
function mins(m){m=Math.max(0,Math.round(m));return m>=60?(Math.floor(m/60)+'時間'+(m%60?(m%60)+'分':'')):(m+'分');}
function box(){return state.tbox||{};}
function put(id,p){mutate(function(){state.tbox=state.tbox||{};state.tbox[id]=Object.assign({},state.tbox[id]||{},p,{ts:Date.now()});});}
function kindsOf(en){var L=[];var add=function(k){if(k&&!SKIP[k]&&L.indexOf(k)<0)L.push(k);};add(en.k);(en.kx||[]).forEach(add);
  if(Array.isArray(en.acts)){for(var i=en.acts.length-1;i>=0;i--){var a=en.acts[i];if(a&&!a.e&&!a.sk){add(a.k);(a.kx||[]).forEach(add);break;}if(a&&a.e)break;}}
  return L;}
function busy(){try{var a=document.activeElement;if(a&&a.matches&&a.matches('input,textarea,select'))return true;var o=$id('ovl');if(o&&o.classList.contains('open'))return true;}catch(e){}return false;}
function typing(){try{var a=document.activeElement;return !!(a&&a.matches&&a.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=button])'));}catch(e){return false;}}
function driving(){try{if(typeof openMove==='function'&&openMove())return true;}catch(e){}try{if(typeof openInCar==='function'&&openInCar())return true;}catch(e){}return false;}

/* 今動いているタイマーの一覧（記録から毎回作る） */
function list(){var out=[],t=todayStr(),run=null,B=box();try{run=tbRun();}catch(e){}
  [t,addDays(t,-1)].forEach(function(d){var eo=(state.entries||{})[d]||{};Object.keys(eo).forEach(function(key){var en=eo[key];
    try{if(!recOpenOk(d,en))return;}catch(e){return;}
    if(en.mv||(run&&run.rk===key))return;
    kindsOf(en).forEach(function(k){var id='kt'+key+'_'+k,r=B[id];if(r&&(r.del||r.f))return;
      var m=r?Number(r.m)||0:std(k);if(!m)return;
      var x=(r&&Array.isArray(r.x))?r.x:[],ext=x.reduce(function(s,v){return s+(Number(v[0])||0);},0),a=startMs(d,en.s);
      out.push({id:id,d:d,key:key,k:k,en:en,rec:r||null,m:m,ext:ext,n:x.length,a:a,z:a+(m+ext)*60000});});});});
  out.sort(function(p,q){return p.z-q.z;});return out;}
function phase(T,now){var rem=T.z-now,tot=(T.m+T.ext);if(rem<=0)return 'r';if(rem<=Math.min(5,tot/6)*60000)return 'o';if(rem<=Math.min(10,tot/3)*60000)return 'y';return 'g';}

/* 控えを付ける・終わった記録の控えを閉じる（入力中と日記を開いている間は触らない） */
function keep(L){if(busy())return;var B=box(),ops=[],now=Date.now(),t=todayStr(),y=addDays(t,-1);
  L.forEach(function(T){if(!T.rec)ops.push([T.id,{st:'kt',dd:T.d,rk:T.key,k:T.k,m:T.m,x:[]}]);});
  Object.keys(B).forEach(function(id){var r=B[id];if(!r||r.st!=='kt'||r.del||r.f)return;var en=((state.entries||{})[r.dd]||{})[r.rk];
    if(!en){if(r.dd!==t&&r.dd!==y)ops.push([id,{f:'gone',ft:now}]);return;}
    if(en.del){ops.push([id,{f:'gone',ft:now}]);return;}
    if(en.e){var z=startMs(r.dd,en.e)+((en.ed||en.e<en.s)?86400000:0);ops.push([id,{f:'done',ft:z}]);return;}
    if(kindsOf(en).indexOf(r.k)<0)ops.push([id,{f:'gone',ft:now}]);});
  if(!ops.length)return;
  mutate(function(){state.tbox=state.tbox||{};ops.forEach(function(o){state.tbox[o[0]]=Object.assign({},state.tbox[o[0]]||{},o[1],{ts:Date.now()});});});}

/* 完了・中断・繰り越し */
function finish(T,how,date){var last=!list().some(function(o){return o.key===T.key&&o.id!==T.id;}),sn=null,now=Date.now(),td='';
  if(!T.rec)put(T.id,{st:'kt',dd:T.d,rk:T.key,k:T.k,m:T.m,x:[]});
  if(last){try{sn=ubSnap(T.d,T.key);}catch(e){}}
  put(T.id,{f:how,ft:now});
  if(last){try{quickKindEnd({d:T.d,k:T.key,en:T.en});}catch(e){}}
  if(how==='carry'&&date){try{td=tdNew(nm(T.k)+' の続き（'+Number(date.slice(5,7))+'/'+Number(date.slice(8,10))+'）',{sd:date});}catch(e){}}
  var lb={done:'完了',stop:'中断',carry:'繰り越し'}[how]||how;
  var back=function(){try{if(sn)ubBack(sn)();put(T.id,{f:null,ft:null});if(td)tdSet(td,{del:1});paint(true);}catch(e){}};
  try{undoBar('✓ '+nm(T.k)+' '+lb+'（'+mins((now-T.a)/60000)+'）',back);}catch(e){try{toast('✓ '+lb);}catch(_){}}
  paint(true);try{if(last&&!busy()&&typeof render==='function')render();}catch(e){}}
function extend(T,min,why){min=Math.round(Number(min)||0);if(min<=0)return false;var c=cap(T.k);if(c&&T.n>=c){try{toast('延長は '+c+'回まで（設定で変えられる）');}catch(e){}return false;}
  var x=(T.rec&&Array.isArray(T.rec.x))?T.rec.x.slice():[];x.push([min,why,Date.now()]);
  put(T.id,{st:'kt',dd:T.d,rk:T.key,k:T.k,m:T.m,x:x});try{toast('＋'+min+'分 延長（'+why+'）');}catch(e){}paint(true);return true;}
function change(T,min){put(T.id,{st:'kt',dd:T.d,rk:T.key,k:T.k,m:Math.max(0,Math.round(Number(min)||0)),x:(T.rec&&T.rec.x)||[]});try{toast(min?('今回は '+mins(min)):'今回は計らない');}catch(e){}paint(true);}

/* 帯 */
function css(){if($id('kbxCss'))return;var s=document.createElement('style');s.id='kbxCss';s.textContent=
'#kbx{flex:0 0 auto;display:none;flex-direction:column;gap:4px;padding:5px 8px 6px;background:#1f2430;box-sizing:border-box;width:100%;max-height:40dvh;overflow-y:auto;z-index:16;position:relative}'+
'#kbx.on{display:flex}'+
'.kb-row{border-radius:12px;padding:6px 8px;background:#fff;border-left:6px solid #0bc167;box-sizing:border-box;min-width:0}'+
'.kb-row.y{border-color:#eab308;background:#fefce8}.kb-row.o{border-color:#f97316;background:#fff7ed}.kb-row.r{border-color:#dc2626;background:#fef2f2}'+
'.kb-mini{display:flex;align-items:center;gap:8px;width:100%;min-height:34px;padding:4px 8px;font:inherit;text-align:left;border-top:0;border-right:0;border-bottom:0}.kb-mini .kb-cd{font-size:13.5px}.kb-op{flex:0 0 auto;font-size:11.5px;font-weight:800;color:#5b6475;background:#f1f3f8;border-radius:8px;padding:3px 7px;white-space:nowrap}'+
'.kb-top{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0}'+
'.kb-nm{font-size:13.5px;font-weight:800;color:#1a1c22;min-width:0;overflow-wrap:anywhere}'+
'.kb-cd{font-size:15px;font-weight:800;color:#0a7d45;font-variant-numeric:tabular-nums;margin-left:auto;white-space:nowrap}'+
'.kb-row.y .kb-cd{color:#a16207}.kb-row.o .kb-cd{color:#c2410c}.kb-row.r .kb-cd{color:#b91c1c}'+
'.kb-bar{height:7px;border-radius:4px;background:#e5e7eb;margin:4px 0 3px;overflow:hidden}.kb-bar i{display:block;height:7px;border-radius:4px;background:#0bc167}'+
'.kb-row.y .kb-bar i{background:#eab308}.kb-row.o .kb-bar i{background:#f97316}.kb-row.r .kb-bar i{background:#dc2626}'+
'.kb-sub{font-size:11px;font-weight:700;color:#5b6475;line-height:1.4;overflow-wrap:anywhere}'+
'.kb-btns{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}'+
'.kb-btns button{flex:1 1 auto;min-width:0;min-height:34px;border-radius:10px;background:#f1f3f8;color:#1a1c22;font:inherit;font-size:12px;font-weight:800;padding:5px 4px;white-space:nowrap;border:0}'+
'.kb-btns button[data-kba="done"]{background:#0bc167;color:#fff}.kb-row.r .kb-btns button[data-kba="ext"]{background:#fee2e2;color:#991b1b}'+
'.app.kbx-on>.page,.app.kbx-on>.ovl{top:var(--kbxh,0px)}#mgUndo,.app>.toast{margin-top:var(--kbxh,0px)}'+
'.kb-h{font-size:13px;font-weight:800;margin:12px 0 6px;text-align:left}'+
'.kb-ch{display:flex;flex-wrap:wrap;gap:6px;align-items:center}'+
'.kb-ch .chip{min-height:36px;padding:6px 14px;font-size:13.5px}.kb-ch .chip.sel{background:#1a1c22;color:#fff}'+
'.kb-any{width:84px;box-sizing:border-box;font:inherit;font-size:16px;padding:6px 8px;border-radius:10px;border:1px solid var(--line)}'+
'.kb-cfg{max-height:52dvh;overflow-y:auto;margin-top:6px;border-radius:12px;box-shadow:inset 0 0 0 1px var(--line)}'+
'.kb-cr{display:flex;align-items:center;gap:6px;padding:7px 8px;border-top:1px solid var(--line);flex-wrap:wrap}'+
'.kb-cr>b{flex:1 1 130px;min-width:0;font-size:13px;font-weight:800;text-align:left;overflow-wrap:anywhere}'+
'.kb-cr label{display:flex;align-items:center;gap:3px;font-size:11px;font-weight:700;color:#5b6475;white-space:nowrap}'+
'.kb-cr select,.kb-cr input{font:inherit;font-size:16px;padding:4px 4px;border-radius:8px;border:1px solid var(--line);background:#fff;max-width:96px}'+
'.kb-ct{font-size:12px;font-weight:800;color:#5b6475;padding:8px 8px 4px;text-align:left;background:#f6f7fb}';
  document.head.appendChild(s);}
function host(){var el=$id('kbx');if(el)return el;var app=document.querySelector('.app');if(!app)return null;css();el=document.createElement('div');el.id='kbx';app.insertBefore(el,app.firstChild);
  el.addEventListener('click',function(ev){var o=ev.target.closest&&ev.target.closest('[data-kbo]');if(o){ev.stopPropagation();OPEN=o.dataset.kb;paint(true);return;}var b=ev.target.closest&&ev.target.closest('[data-kba]');if(!b)return;ev.stopPropagation();var row=b.closest('[data-kb]'),T=list().filter(function(o){return o.id===row.dataset.kb;})[0];if(!T)return paint(true);OPEN=T.id;act(T,b.dataset.kba);});
  return el;}
function rowHtml(T,now,open){var ph=phase(T,now),rem=T.z-now,tot=(T.m+T.ext)*60000,pc=Math.max(0,Math.min(100,Math.round((now-T.a)/tot*100)));
  var sub='開始 '+hm(T.a)+' → 終了予定 '+hm(T.z)+'・設定 '+mins(T.m)+(T.n?'・延長 '+T.n+'回（＋'+mins(T.ext)+'）':'')+'・経過 <span data-kbe>'+mins(Math.floor((now-T.a)/60000))+'</span>';
  var btn=function(a,t){return '<button type="button" data-kba="'+a+'">'+t+'</button>';};
  if(!open)return '<button type="button" class="kb-row kb-mini '+ph+'" data-kb="'+esc(T.id)+'" data-kbo="1"><span class="kb-nm">'+esc(nm(T.k))+'</span><span class="kb-cd" data-kbc>'+(rem>0?'残り '+span(rem):'⚠ 超過 '+span(-rem))+'</span><span class="kb-op">▼ 開く</span></button>';
  return '<div class="kb-row '+ph+'" data-kb="'+esc(T.id)+'"><div class="kb-top"><span class="kb-nm">'+esc(nm(T.k))+'</span><span class="kb-cd" data-kbc>'+(rem>0?'残り '+span(rem):'⚠ 超過 '+span(-rem))+'</span></div>'+
    '<div class="kb-bar"><i data-kbw style="width:'+pc+'%"></i></div>'+'<div class="kb-sub">'+sub+'</div>'+
    '<div class="kb-btns">'+btn('done','✓ 完了')+btn('ext','＋ 延長')+btn('stop','⏸ 中断')+(ph==='r'?btn('c1','📅 明日へ')+btn('cn','🗓 後日へ'):btn('chg','⏱ 変える'))+'</div></div>';}
function fit(){var app=document.querySelector('.app'),el=$id('kbx');if(!app||!el)return;var on=el.classList.contains('on');app.classList.toggle('kbx-on',on);document.documentElement.style.setProperty('--kbxh',(on?el.offsetHeight:0)+'px');
  try{var sc=$id('scr'),st=sc?sc.getBoundingClientRect().top:0;['jfBtn','jlBtn'].forEach(function(i){var b=$id(i);if(!b)return;b.style.visibility='';if(on&&!b.classList.contains('jl-sheet')&&b.offsetParent&&b.getBoundingClientRect().top<st+2)b.style.visibility='hidden';});}catch(e){}}
function paint(force){var el=host();if(!el)return;var L=list(),now=Date.now(),ex=typing()?'':(L.filter(function(T){return T.id===OPEN;})[0]||L[0]||{}).id,sig=ex+'>'+L.map(function(T){return T.id+phase(T,now)+T.m+'/'+T.ext+'/'+T.n+'/'+T.a;}).join('|');
  if(force||sig!==SIG){SIG=sig;el.innerHTML=L.map(function(T){return rowHtml(T,now,T.id===ex);}).join('');el.classList.toggle('on',L.length>0);fit();}
  else L.forEach(function(T){var row=el.querySelector('[data-kb="'+T.id+'"]');if(!row)return;var rem=T.z-now,c=row.querySelector('[data-kbc]'),w=row.querySelector('[data-kbw]'),e=row.querySelector('[data-kbe]');
    if(c)c.textContent=rem>0?'残り '+span(rem):'⚠ 超過 '+span(-rem);if(w)w.style.width=Math.max(0,Math.min(100,Math.round((now-T.a)/((T.m+T.ext)*60000)*100)))+'%';if(e)e.textContent=mins(Math.floor((now-T.a)/60000));});
  return L;}

/* 知らせる（開いている間：色・バイブ・通知。運転中は鳴らさない） */
function alertOf(L){var now=Date.now();L.forEach(function(T){var ph=phase(T,now),over=ph==='r'?Math.floor((now-T.z)/600000):0,k='kt|'+T.id+'|'+T.z+'|'+ph+over;
  if(LAST[T.id]===k)return;var first=!(T.id in LAST);LAST[T.id]=k;if(first||ph==='g'||driving())return;
  var ti=ph==='r'?'⏰ '+nm(T.k)+' 予定の時間を過ぎた':'⏳ '+nm(T.k)+' あと'+Math.max(1,Math.ceil((T.z-now)/60000))+'分',bd=ph==='r'?'完了・延長・中断・繰り越しを選ぶ':'終了予定 '+hm(T.z);
  try{haptic(ph==='r'?300:120);}catch(e){}
  try{if(typeof depNotified==='function'&&!depNotified()[k]&&depShowNotif(ti,bd,'kt|'+T.id))depNotifMark(k);}catch(e){}});}

/* 延長・変える・後日へ・設定 */
function chips(L,attr,sel,suf){return L.map(function(v){return '<button type="button" class="chip'+(v===sel?' sel':'')+'" '+attr+'="'+esc(String(v))+'">'+esc(String(v))+(suf||'')+'</button>';}).join('');}
function sheetExt(T){var m=EXTM,c=cap(T.k);
  openSub('<div class="sh-time"><span>＋ 延長（'+esc(nm(T.k))+'）</span></div><div class="sh-note">当初の予定 '+mins(T.m)+(T.n?'・延長 '+T.n+'回（＋'+mins(T.ext)+'）':'')+(c?'・上限 '+c+'回':'')+'</div>'+
    '<div class="kb-h">① 何分のばす？</div><div class="kb-ch" id="kbM">'+chips(EXT,'data-kbm',m,'分')+'<input type="number" class="kb-any" id="kbAny" min="1" inputmode="numeric" placeholder="分" aria-label="延長する分数を入れる"></div>'+
    '<div class="kb-h">② 理由は？（押すと延長する）</div><div class="kb-ch">'+chips(WHY,'data-kbw','','')+'</div>'+
    '<div class="sh-btns" style="margin-top:14px"><button class="delbtn" id="kbNo" style="flex:1">やめる</button></div>',null);
  var S=$id('sheet2');S.querySelectorAll('[data-kbm]').forEach(function(b){b.onclick=function(){m=Number(b.dataset.kbm);EXTM=m;$id('kbAny').value='';S.querySelectorAll('[data-kbm]').forEach(function(x){x.classList.toggle('sel',x===b);});};});
  $id('kbAny').oninput=function(){var v=Math.round(Number($id('kbAny').value)||0);if(v>0){m=v;S.querySelectorAll('[data-kbm]').forEach(function(x){x.classList.remove('sel');});}};
  S.querySelectorAll('[data-kbw]').forEach(function(b){b.onclick=function(){var T2=list().filter(function(o){return o.id===T.id;})[0];closeSub();if(T2)extend(T2,m,b.dataset.kbw);};});
  $id('kbNo').onclick=function(){closeSub();};}
function sheetChg(T){
  openSub('<div class="sh-time"><span>⏱ 今回だけ変える（'+esc(nm(T.k))+'）</span></div><div class="sh-note">今の設定 '+mins(T.m)+'。押すとすぐ変わる（いつもの時間は変わらない）</div>'+
    '<div class="kb-ch" style="margin-top:10px">'+chips(MINS,'data-kbn',T.m,'分')+'<button type="button" class="chip" data-kbn="0">今回は計らない</button></div>'+
    '<div class="kb-ch" style="margin-top:8px"><input type="number" class="kb-any" id="kbAny2" min="1" inputmode="numeric" placeholder="分" aria-label="分数を入れる"><button type="button" class="chip" id="kbAnyGo">この分数にする</button></div>'+
    '<div class="sh-btns" style="margin-top:14px"><button class="delbtn" id="kbNo" style="flex:1">やめる</button><button class="savebtn" id="kbCfg" style="letter-spacing:0">⚙ いつもの時間を決める</button></div>',null);
  var S=$id('sheet2'),go=function(v){var T2=list().filter(function(o){return o.id===T.id;})[0];closeSub();if(T2)change(T2,v);};
  S.querySelectorAll('[data-kbn]').forEach(function(b){b.onclick=function(){go(Number(b.dataset.kbn));};});
  $id('kbAnyGo').onclick=function(){var v=Math.round(Number($id('kbAny2').value)||0);if(v>0)go(v);else{try{toast('分数を入れる');}catch(e){}}};
  $id('kbNo').onclick=function(){closeSub();};$id('kbCfg').onclick=function(){closeSub();sheetCfg();};}
function sheetDay(T){var d1=addDays(todayStr(),2);
  openSub('<div class="sh-time"><span>🗓 後日へ（'+esc(nm(T.k))+'）</span></div><div class="sh-note">今の記録はここで終わりにして、選んだ日の ToDo に「続き」を入れる</div>'+
    '<input type="date" id="kbDay" value="'+d1+'" min="'+addDays(todayStr(),1)+'" style="width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;border-radius:12px;border:1px solid var(--line);margin-top:10px" aria-label="繰り越す日">'+
    '<div class="sh-btns" style="margin-top:14px"><button class="delbtn" id="kbNo" style="flex:1">やめる</button><button class="savebtn" id="kbDayGo" style="letter-spacing:0">この日に回す</button></div>',null);
  $id('kbNo').onclick=function(){closeSub();};$id('kbDayGo').onclick=function(){var v=$id('kbDay').value;if(!/^\d{4}-\d\d-\d\d$/.test(v))return;var T2=list().filter(function(o){return o.id===T.id;})[0];closeSub();if(T2)finish(T2,'carry',v);};}
function sheetCfg(){var y=0;var draw=function(){var K=[];try{K=kindList().filter(function(x){return x&&!x.off&&!SKIP[x.id];});}catch(e){}
    var A=K.filter(function(x){return std(x.id)>0;}),Bk=K.filter(function(x){return !(std(x.id)>0);});
    var row=function(x){var v=std(x.id),c=cap(x.id),custom=v>0&&MINS.indexOf(v)<0;
      return '<div class="kb-cr"><b>'+esc((x.ic||'')+' '+(x.lb||x.id))+'</b><label>⏱ 時間<select data-kbs="'+esc(x.id)+'" aria-label="'+esc(x.lb||x.id)+' の標準時間"><option value="0"'+(v?'':' selected')+'>なし</option>'+
        MINS.map(function(n){return '<option value="'+n+'"'+(n===v?' selected':'')+'>'+mins(n)+'</option>';}).join('')+(custom?'<option value="'+v+'" selected>'+mins(v)+'</option>':'')+'<option value="x">自分で入れる</option></select></label>'+
        (v?'<label>＋ 延長<select data-kbx="'+esc(x.id)+'" aria-label="'+esc(x.lb||x.id)+' の延長の上限"><option value="0"'+(c?'':' selected')+'>何回でも</option>'+CAPS.map(function(n){return '<option value="'+n+'"'+(n===c?' selected':'')+'>'+n+'回まで</option>';}).join('')+'</select></label>':'')+'</div>';};
    openSub('<div class="sh-time"><span>⏱ 行動ごとの標準時間</span></div><div class="sh-note" style="text-align:left">行動ボタンを押して記録を始めると、この時間でタイマーが動く。「なし」は計らない。変えても、過去の記録は変わらない。</div>'+
      '<div class="kb-cfg" id="kbCfgL"><div class="kb-ct">⏱ 時間が入っている行動（'+A.length+'）</div>'+A.map(row).join('')+'<div class="kb-ct">ほかの行動（なし）</div>'+Bk.map(row).join('')+'</div>'+
      '<div class="sh-btns" style="margin-top:12px"><button class="savebtn" id="kbNo">閉じる</button></div>',null);
    var S=$id('sheet2'),Lz=$id('kbCfgL');Lz.scrollTop=y;
    S.querySelectorAll('[data-kbs]').forEach(function(s){s.onchange=function(){y=Lz.scrollTop;var id=s.dataset.kbs;
      if(s.value==='x'){var i=document.createElement('input');i.type='number';i.min='1';i.inputMode='numeric';i.placeholder='分';i.setAttribute('aria-label','分数を入れる');s.parentNode.replaceChild(i,s);i.focus();i.onchange=function(){var v=Math.round(Number(i.value)||0);if(v>0)kindSet(id,{tbm:v});draw();};return;}
      kindSet(id,{tbm:Number(s.value)||0});draw();};});
    S.querySelectorAll('[data-kbx]').forEach(function(s){s.onchange=function(){y=Lz.scrollTop;kindSet(s.dataset.kbx,{tbx:Number(s.value)||0});draw();};});
    $id('kbNo').onclick=function(){closeSub();paint(true);};};draw();}
function act(T,a){if(a==='done')finish(T,'done');else if(a==='stop')finish(T,'stop');else if(a==='c1')finish(T,'carry',addDays(todayStr(),1));else if(a==='cn')sheetDay(T);else if(a==='ext')sheetExt(T);else if(a==='chg')sheetCfgOrChg(T);}
function sheetCfgOrChg(T){sheetChg(T);}

/* 設定の画面に入口を1つ */
function setRow(){try{var p=$id('page');if(!p||!p.classList.contains('open')||typeof pageMode==='undefined'||pageMode!=='set'||(typeof SP_ROOM!=='undefined'&&SP_ROOM))return;var pb=p.querySelector('.page-body');if(!pb||pb.querySelector('#kbSet'))return;
  var d=document.createElement('div');d.className='sp-list';d.style.marginTop='12px';d.innerHTML='<button type="button" class="sp-row" id="kbSet"><span class="sp-ic">⏱</span><span class="sp-nm">行動ごとの標準時間（タイマー）</span></button>';
  pb.insertBefore(d,pb.firstChild);d.querySelector('#kbSet').onclick=function(ev){ev.stopPropagation();sheetCfg();};}catch(e){}}

function tick(){try{if(typeof state==='undefined'||!state||!state.entries)return;var L=paint(false)||[];keep(L);alertOf(L);fit();setRow();}catch(e){}}
window.kbxList=list;window.kbxStd=std;window.kbxPaint=function(){return paint(true);};window.kbxCfg=sheetCfg;window.kbxTick=tick;
var boot=setInterval(function(){if(typeof recOpenOk!=='function'||typeof mutate!=='function'||typeof kindOf!=='function'||typeof openSub!=='function'||!document.querySelector('.app'))return;clearInterval(boot);
  tick();setInterval(tick,1000);document.addEventListener('focusin',function(){setTimeout(function(){paint(false);},0);});document.addEventListener('focusout',function(){setTimeout(function(){paint(false);},60);});document.addEventListener('visibilitychange',function(){if(!document.hidden)tick();});window.addEventListener('resize',fit);},200);
})();
