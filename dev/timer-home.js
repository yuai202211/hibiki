// Time boxing day sheet (c50.67): the seventh button of the bottom row opens one day as a calendar column.
// A box is a plan (state.plans) with tb:1 and td:<to-do id>, so the plan list, alerts and sync already know it.
// Hard boxes: when the time is up the box is finished or cut, and the next box starts. Nothing is extended, no reason is asked.
(function(){
'use strict';
var MODE='kbt',tm=null,D='',SEL=-1,SIG='',JUMP=true;
var WD=['日','月','火','水','木','金','土'];
function $id(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function p2(n){return (n<10?'0':'')+n;}
function hmOf(min){min=((min%1440)+1440)%1440;return p2(Math.floor(min/60))+':'+p2(min%60);}
function minOf(s){var p=String(s||'').split(':');return (Number(p[0])||0)*60+(Number(p[1])||0);}
function nowM(){var n=new Date();return n.getHours()*60+n.getMinutes();}
function dobj(d){return new Date(d+'T00:00:00');}
function tip(m){try{toast(m);}catch(e){}}
function plan(d,k){return ((state.plans||{})[d]||{})[k]||null;}
function recOpen(d,x){var en=x&&x.rk?((state.entries||{})[d]||{})[x.rk]:null;return !!(en&&!en.del&&!en.e);}
function stOf(d,x){if(recOpen(d,x))return 'run';if(x.cut)return 'cut';if(x.done)return 'done';return x.tb?'box':'fix';}
function items(d){var L=[];try{L=plnItems(d);}catch(e){}
  L=L.filter(function(o){return o.x&&o.x.hh;}).map(function(o){var x=o.x,a=minOf(x.hh),m=Number(x.mm)>0?Math.round(Number(x.mm)):(x.e?((minOf(x.e)-a+1440)%1440):30);if(!(m>0)||m>720)m=30;
    var s0=Math.min(47,Math.floor(a/30)),s1=Math.min(48,Math.max(s0+1,Math.ceil((a+m)/30)));return {k:o.k,x:x,a:a,m:m,s0:s0,s1:s1,st:stOf(d,x),ln:0};});
  L.sort(function(p,q){return p.a-q.a||((p.x.ts||0)-(q.x.ts||0));});return L;}
function lanes(L){var ends=[];L.forEach(function(it){var i=0;while(i<ends.length&&ends[i]>it.s0)i++;it.ln=i;ends[i]=it.s1;});return Math.max(1,ends.length);}
function occ(L){var O=[];L.forEach(function(it){for(var i=it.s0;i<it.s1;i++)O[i]=1;});return O;}
function first(d){var t=todayStr();return d<t?-1:(d===t?Math.floor(nowM()/30)+1:18);}   /* 今日は次の区切りから。先の日は 9:00 から */
function target(L){var st=first(D);if(st<0)return -1;var O=occ(L);if(SEL>=st&&SEL<48&&!O[SEL])return SEL;for(var i=st;i<48;i++)if(!O[i])return i;return -1;}
function boxed(){var S={},t=todayStr(),P=state.plans||{};Object.keys(P).forEach(function(d){if(d<t)return;var o=P[d]||{};Object.keys(o).forEach(function(k){var x=o[k];if(x&&!x.del&&x.tb&&x.td&&(!x.done||recOpen(d,x)))S[x.td]=1;});});return S;}
function tray(){var L=[],B=boxed();try{L=tdSorted(tdOpen());}catch(e){}return L.filter(function(x){return !B[x.id];});}
function running(){var L=[];try{L=kbxList();}catch(e){}return L;}
function nextBox(d){return items(d).filter(function(it){return it.st==='box';})[0]||null;}

var CSS='#navTimer span{font-size:9px;line-height:1.1;letter-spacing:-.2px;white-space:nowrap;text-align:center}.page-body.kh-body{display:flex;flex-direction:column;overflow:hidden;gap:6px;padding:0 10px 8px}'+
'.kh-set{flex:0 0 auto;min-height:36px;border:0;border-radius:11px;background:var(--card);color:var(--ink);font:inherit;font-size:12.5px;font-weight:800;padding:6px 10px;white-space:nowrap}'+
'.kh-wh{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.kh-wh b{flex:1 1 auto;font-size:17px;font-weight:800;color:var(--ink);text-align:left;white-space:nowrap}'+
'.kh-wh button{flex:0 0 auto;min-height:34px;border:0;border-radius:10px;background:var(--card);color:var(--ink);font:inherit;font-size:12px;font-weight:800;padding:5px 9px;white-space:nowrap}'+
'.kh-wd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;margin-top:4px}'+
'.kh-d{display:flex;flex-direction:column;align-items:center;gap:1px;border:0;background:none;font:inherit;padding:2px 0;min-height:52px;color:var(--ink)}'+
'.kh-d small{font-size:11.5px;font-weight:800;color:#6a7080}.kh-d b{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;font-size:16px;font-weight:800;box-sizing:border-box}'+
'.kh-d.sel b{border:2px solid #0b57d0;color:#0b57d0}.kh-d.on small{color:#0b57d0}.kh-d.on b{background:#0b57d0;color:#fff;border:0}.kh-d.on.sel b{box-shadow:0 0 0 2px #fff,0 0 0 4px #0b57d0}'+
'.kh-nx{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--card);border-radius:14px;border-left:6px solid #0b57d0;padding:8px 10px}'+
'.kh-nx .nm{flex:1 1 120px;min-width:0;font-size:14px;font-weight:800;color:var(--ink);text-align:left;overflow-wrap:anywhere}.kh-nx .nm small{display:block;font-size:11.5px;font-weight:800;color:#6a7080}'+
'.kh-go{flex:0 0 auto;min-height:40px;border:0;border-radius:11px;background:#0bc167;color:#fff;font:inherit;font-size:13px;font-weight:800;padding:6px 12px;white-space:nowrap}'+
'.kh-sc{flex:1 1 0;min-height:0;overflow-y:auto;background:var(--card);border-radius:14px;scrollbar-width:thin}'+
'.kh-grid{display:grid;grid-auto-rows:minmax(40px,auto);padding:8px 6px 10px 0;position:relative}'+
'.kh-hr{grid-column:1;font-size:12px;font-weight:700;color:#6a7080;text-align:right;padding:0 6px 0 0;line-height:1;transform:translateY(-6px)}'+
'.kh-ln{border-top:1px dotted #e3e6ee;min-height:40px;box-sizing:border-box}.kh-ln.h{border-top:1px solid #d5d9e3}'+
'.kh-free{border:0;background:none;font:inherit;min-height:40px;margin:1px 2px;border-radius:9px;color:#0b57d0;font-size:12.5px;font-weight:800;text-align:left;padding:0 10px;z-index:1}'+
'.kh-free.sel{background:#e8f0fe;box-shadow:inset 0 0 0 2px #0b57d0}'+
'.kh-it{z-index:2;margin:1px 2px;border-radius:9px;padding:5px 8px;box-sizing:border-box;min-width:0;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#d3e3fd;color:#041e49}'+
'.kh-it .nm{flex:1 1 90px;min-width:0;font-size:13.5px;font-weight:800;line-height:1.35;text-align:left;overflow-wrap:anywhere}.kh-it .nm small{display:block;font-size:11px;font-weight:800;opacity:.75}'+
'.kh-it.fix{background:#e8eaed;color:#3c4043}.kh-it.done{background:#f0fdf4;color:#0a7d45;box-shadow:inset 0 0 0 1px #86efac}.kh-it.cut{background:#fffbeb;color:#92400e;box-shadow:inset 0 0 0 1px #fcd34d}'+
'.kh-it.run{background:#dcfce7;color:#064e2b;box-shadow:inset 0 0 0 2px #0bc167}'+
'.kh-it button{flex:0 0 auto;min-height:34px;border:0;border-radius:9px;font:inherit;font-size:12px;font-weight:800;padding:4px 9px;white-space:nowrap}'+
'.kh-it [data-khgo]{background:#0bc167;color:#fff}.kh-it [data-khrm]{background:#fff;color:#3c4043}'+
'.kh-nowc{grid-column:1/-1;position:relative;pointer-events:none;z-index:1}.kh-nowc i{position:absolute;left:38px;right:0;height:2px;background:#ea4335;margin-top:-1px}.kh-nowc i:before{content:"";position:absolute;left:-5px;top:-4px;width:10px;height:10px;border-radius:50%;background:#ea4335}'+
'.kh-tray{flex:0 0 auto;background:var(--card);border-radius:14px;padding:8px 10px}'+
'.kh-th{display:flex;align-items:center;gap:8px}.kh-th span{flex:1;min-width:0;font-size:12.5px;font-weight:800;color:#6a7080;text-align:left;overflow-wrap:anywhere}'+
'.kh-add{flex:0 0 auto;min-height:44px;min-width:76px;border:0;border-radius:14px;background:#d3e3fd;color:#0b57d0;font:inherit;font-size:15px;font-weight:800;padding:6px 12px;white-space:nowrap}'+
'.kh-tds{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;max-height:96px;overflow-y:auto}'+
'.kh-td{min-height:40px;max-width:100%;border:0;border-radius:11px;background:#f1f3f8;color:#1a1c22;font:inherit;font-size:13px;font-weight:800;padding:6px 10px;text-align:left;overflow-wrap:anywhere}'+
'.kh-td:disabled{opacity:.5}.kh-none{font-size:12.5px;font-weight:700;color:#6a7080;padding:6px 0;text-align:left}'+
'.kh-new{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;border-radius:12px;border:1px solid var(--line);margin-top:10px;resize:none;overflow:hidden;min-height:46px}'+
'.kh-btn{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:54px;padding:8px 12px;margin-top:6px;border:0;border-radius:14px;background:#f1f3f8;font:inherit;color:#1a1c22;text-align:left}'+
'.kh-btn .ic{flex:0 0 auto;font-size:22px;width:30px;text-align:center}.kh-btn .tx{flex:1;min-width:0}.kh-btn .tx b{display:block;font-size:14.5px;font-weight:800;line-height:1.35;overflow-wrap:anywhere}'+
'.kh-btn .tx small{display:block;font-size:11.5px;font-weight:700;color:#6a7080;line-height:1.4;overflow-wrap:anywhere}';
var BTN=[['cfg','⏱','標準時間を決める','行動ボタンごとの時間'],['night','🌙','夜の時刻を決める','PCを閉じる・作業終了・就寝・起床'],['ntf','🔔','時間の知らせ','予定の時間に1回だけ・音'],
  ['rev','💰','収益活動','今日の実績・1日の目標・数える行動'],['ana','📊','数字を見る','予定と実績・超過・前の期間との比較'],['copy','📋','会議用にコピー','この7日の項目と数字だけ。日記の本文は入らない']];

function weekHtml(){var t=todayStr(),o=dobj(D),s=addDays(D,-o.getDay()),h='<div class="kh-wh"><b>'+(o.getMonth()+1)+'月</b><button type="button" data-khw="-7">‹ 前の週</button><button type="button" data-khw="0">今日</button><button type="button" data-khw="7">次の週 ›</button></div><div class="kh-wd">';
  for(var i=0;i<7;i++){var d=addDays(s,i);h+='<button type="button" class="kh-d'+(d===t?' on':'')+(d===D?' sel':'')+'" data-khd="'+d+'" aria-pressed="'+(d===D)+'"><small>'+WD[i]+'</small><b>'+Number(d.slice(8,10))+'</b></button>';}
  return h+'</div>';}
function nextHtml(){if(D!==todayStr()||running().length)return '';var nx=nextBox(D);if(!nx)return '';
  return '<div class="kh-nx"><span class="nm"><small>次の箱　'+hmOf(nx.a)+(nx.a<nowM()?'（時刻を過ぎた）':'')+'</small>'+esc(nx.x.t)+'</span><button type="button" class="kh-go" data-khgo="'+esc(nx.k)+'">▶ 始める</button></div>';}
function itemHtml(it,N){var x=it.x,t=todayStr(),odd=(it.a%30)||(it.m%30),ic={run:'▶ ',done:'✓ ',cut:'⏭ ',fix:'📅 ',box:''}[it.st],tail={run:'今やっている（上の帯）',cut:'途中で切った',fix:'',done:'',box:''}[it.st];
  var sub=(odd?hmOf(it.a)+'–'+hmOf(it.a+it.m):'')+(tail?(odd?'・':'')+tail:''),can=(it.st==='box'||it.st==='fix');
  return '<div class="kh-it '+it.st+'" data-khk="'+esc(it.k)+'" style="grid-row:'+(it.s0+1)+'/'+(it.s1+1)+';grid-column:'+(N>1?(2+it.ln):'2/-1')+'"><span class="nm">'+ic+esc(x.t)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+
    ((can&&D===t)?'<button type="button" data-khgo="'+esc(it.k)+'">▶ 始める</button>':'')+((it.st==='box'&&D>=t)?'<button type="button" data-khrm="'+esc(it.k)+'">✕ 外す</button>':'')+'</div>';}
function gridHtml(L,N){var t=todayStr(),st=first(D),O=occ(L),nm=nowM(),cur=Math.floor(nm/30),h='';
  for(var i=0;i<48;i++){var r=i+1;
    if(i%2===0)h+='<div class="kh-hr" style="grid-row:'+r+'/span 2">'+(i/2)+':00</div>';
    h+='<div class="kh-ln'+(i%2===0?' h':'')+'" data-khl="'+i+'" style="grid-row:'+r+';grid-column:2/-1"></div>';
    if(!O[i]&&st>=0&&i>=st)h+='<button type="button" class="kh-free'+(SEL===i?' sel':'')+'" data-khs="'+i+'" aria-pressed="'+(SEL===i)+'" aria-label="'+hmOf(i*30)+' の空き" style="grid-row:'+r+';grid-column:2/-1">'+(SEL===i?'＋ ここに入れる（'+hmOf(i*30)+'）':'')+'</button>';}
  h+=L.map(function(it){return itemHtml(it,N);}).join('');
  if(D===t)h+='<div class="kh-nowc" id="khNow" style="grid-row:'+(cur+1)+'"><i style="top:'+Math.round((nm%30)/30*100)+'%"></i></div>';
  return h;}
function trayHtml(T,tg){if(!T.length)return '<div class="kh-none">やる事は無い。「＋ 足す」で足せる。</div>';
  return T.map(function(x){return '<button type="button" class="kh-td" data-khtd="'+esc(x.id)+'"'+(tg<0?' disabled':'')+'>＋ '+esc(x.t)+'</button>';}).join('');}
function isOpen(){var p=$id('page');try{return !!(p&&p.classList.contains('open')&&pageMode===MODE&&$id('khGrid'));}catch(e){return false;}}
function paint(force){if(!isOpen())return;if(!D)D=todayStr();
  var L=items(D),N=lanes(L),T=tray(),tg=target(L),run=running().map(function(r){return r.id;}).join(',');
  var sig=[D,SEL,nowM(),run,tg,N,L.map(function(it){return it.k+'|'+it.a+'|'+it.m+'|'+it.st+'|'+it.x.t;}).join(';'),T.map(function(x){return x.id+'|'+x.t;}).join(';')].join('#');
  if(!force&&sig===SIG)return;SIG=sig;
  var g=$id('khGrid');$id('khWk').innerHTML=weekHtml();$id('khNext').innerHTML=nextHtml();
  g.style.gridTemplateColumns='44px repeat('+N+',minmax(0,1fr))';g.innerHTML=gridHtml(L,N);
  $id('khTl').textContent=tg<0?(first(D)<0?'過ぎた日には入れられない':'この日はもう空きが無い'):'やる事（押すと '+hmOf(tg*30)+' に入る）';
  $id('khTds').innerHTML=trayHtml(T,tg);
  if(JUMP){JUMP=false;var at=D===todayStr()?Math.max(0,Math.floor(nowM()/30)-2):16,ln=g.querySelector('[data-khl="'+at+'"]'),sc=$id('khSc');if(ln&&sc)sc.scrollTop=Math.max(0,ln.offsetTop-4);}}
function put(id,nameIfNew){var x=(state.todos||{})[id];if(!x||x.del)return;var L=items(D),i=target(L);if(i<0){tip(first(D)<0?'過ぎた日には入れられない':'この日はもう空きが無い');return;}
  var d=D,hh=hmOf(i*30),nk=String(Date.now())+Math.floor(Math.random()*1e4);
  mutate(function(){state.plans=state.plans||{};state.plans[d]=state.plans[d]||{};state.plans[d][nk]={t:String(x.t||''),hh:hh,pl:'',mm:30,e:hmOf(i*30+30),done:false,tb:1,td:id,ts:Date.now()};});
  SEL=-1;try{plnAfter();}catch(e){}paint(true);
  undoBar('📦 '+hh+' に入れた：'+String(x.t||''),function(){mutate(function(){state.plans[d][nk]={del:1,ts:Date.now()};if(nameIfNew){var o=(state.todos||{})[id];if(o)state.todos[id]={del:1,ts:Date.now()};}});try{plnAfter();}catch(e){}paint(true);});}
function drop(k){var d=D,x=plan(d,k);if(!x||x.del||!x.tb||x.done)return;var old=JSON.parse(JSON.stringify(x));
  mutate(function(){state.plans[d][k]={del:1,ts:Date.now()};});try{plnAfter();}catch(e){}paint(true);
  undoBar('↩ 外した：'+String(old.t||'')+'（やる事に戻した）',function(){mutate(function(){state.plans[d][k]=Object.assign({},old,{ts:Date.now()});});try{plnAfter();}catch(e){}paint(true);});}
function go(k){if(D!==todayStr())return;if(running().length){tip('今の箱が動いている。上の帯で「✓ 完了」か「▶ 次へ」を押す');return;}try{kblGoPlan(D,k);}catch(e){}paint(true);}
function nameOf(T){if(T.nm)return String(T.nm).trim();var k=null;try{k=kindOf(T.k);}catch(e){}return k?((k.ic||'')+' '+k.lb).trim():'タイマー';}
/* 帯の「✓ 完了」「▶ 次へ」：今の箱を終える → 次の箱の時刻が来ていれば、続けて始める。戻すと両方まとめて戻る */
function step(T,how){var d=T.d,pk=T.en&&T.en.plk,P=pk?plan(d,pk):null,isBox=!!(P&&!P.del&&P.tb),cut=(how==='cut'),b1=null,g=null,nx=null;
  try{b1=kbxFinish(T,cut?'stop':'done',null,true);}catch(e){}
  if(cut&&isBox)mutate(function(){P.cut=1;P.ts=Math.max(Date.now(),(Number(P.ts)||0)+1);});
  if(isBox&&d===todayStr()&&!running().length){nx=nextBox(d);if(nx&&nx.a>nowM()+10)nx=null;}
  if(nx){try{g=kblGoPlan(d,nx.k,true);}catch(e){}}
  try{plnAfter();}catch(e){}paint(true);
  var nm=nameOf(T),msg=(cut?'⏭ '+nm+' を途中で切った'+((isBox&&P.td)?'（残りは「やる事」に戻した）':''):'✓ '+nm+' 完了')+((g&&nx)?'　→ ▶ '+String(nx.x.t||'')+' を始めた':'');
  try{undoBar(msg,function(){try{if(g&&g.back)g.back();}catch(e){}
    if(cut&&isBox)mutate(function(){var Q=plan(d,pk);if(Q&&!Q.del){delete Q.cut;Q.ts=Math.max(Date.now(),(Number(Q.ts)||0)+1);}});
    try{if(b1)b1();}catch(e){}try{plnAfter();}catch(e){}paint(true);});}catch(e){}}
function sheetAdd(){var L=items(D),i=target(L);
  openSub('<div class="sh-time"><span>＋ やる事を足す</span></div><div class="sh-note" style="text-align:left">'+(i<0?'この日の箱には入れられないので、「やる事」にだけ入る。':hmOf(i*30)+' の箱に入る（30分）。')+'</div>'+
    '<textarea class="kh-new" id="khNew" rows="1" placeholder="やる事の名前" aria-label="やる事の名前"></textarea>'+
    '<div class="sh-btns" style="margin-top:12px"><button class="delbtn" id="khNo" style="flex:1">やめる</button><button class="savebtn" id="khOk" style="letter-spacing:0">入れる</button></div>',null);
  var ta=$id('khNew');ta.oninput=function(){ta.style.height='auto';ta.style.height=ta.scrollHeight+'px';};setTimeout(function(){try{ta.focus();}catch(e){}},60);
  $id('khNo').onclick=function(){closeSub();};
  $id('khOk').onclick=function(){var t=String(ta.value||'').replace(/\s+/g,' ').trim();if(!t){tip('名前を入れる');try{ta.focus();}catch(e){}return;}var id='';try{id=tdNew(t);}catch(e){}closeSub();if(!id)return;
    if(i<0){paint(true);tip('「やる事」に入れた');}else put(id,true);};}
function copy(t){var ok=function(){tip('📋 コピーした（AIとの会議に貼れる）');},old=function(){try{var a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();ok();}catch(e){tip('コピーできなかった');}};
  try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,old);else old();}catch(e){old();}}
function act(a){try{
  if(a==='cfg')return kbxCfg();if(a==='night')return kbxNightCfg();if(a==='ntf')return kblNtf();if(a==='rev')return kblRev();
  if(a==='copy'){var t=todayStr();return copy(kbsText({s:addDays(t,-6),e:addDays(t,1)}));}
  if(a==='ana'){try{var o=Object.assign({},anaOpenGet());o.kbs=1;anaOpenSet(o);}catch(e){}closePage();openAnaPage();setTimeout(function(){try{var s=document.querySelector('#page .kbs-sec');if(s)s.scrollIntoView({block:'start'});}catch(e){}},80);}
  }catch(e){tip('開けなかった');}}
function sheetSet(){openSub('<div class="sh-time"><span>⚙ タイムボクシングの設定</span></div>'+BTN.map(function(b){return '<button type="button" class="kh-btn" data-kh="'+b[0]+'"><span class="ic">'+b[1]+'</span><span class="tx"><b>'+b[2]+'</b><small>'+b[3]+'</small></span></button>';}).join('')+
    '<div class="sh-btns" style="margin-top:12px"><button class="savebtn" id="khSetNo">閉じる</button></div>',null);
  var S=$id('sheet2');S.querySelectorAll('[data-kh]').forEach(function(b){b.onclick=function(){var a=b.dataset.kh;closeSub();setTimeout(function(){act(a);},a==='copy'?0:60);};});$id('khSetNo').onclick=function(){closeSub();};}
function onClick(ev){if(!isOpen())return;var q=function(s){return ev.target.closest&&ev.target.closest(s);},b;
  if((b=q('[data-khd]'))){D=b.dataset.khd;SEL=-1;JUMP=true;return paint(true);}
  if((b=q('[data-khw]'))){var n=Number(b.dataset.khw);D=n?addDays(D,n):todayStr();SEL=-1;JUMP=true;return paint(true);}
  if((b=q('[data-khgo]')))return go(b.dataset.khgo);
  if((b=q('[data-khrm]')))return drop(b.dataset.khrm);
  if((b=q('[data-khs]'))){var i=Number(b.dataset.khs);SEL=SEL===i?-1:i;return paint(true);}
  if((b=q('[data-khtd]')))return put(b.dataset.khtd,false);
  if(q('#khAdd'))return sheetAdd();
  if(q('#khSet'))return sheetSet();}
function sync(){try{var pg=$id('page'),on=isOpen(),want=on?'var(--navh,62px)':'',b=$id('navTimer');if(pg&&pg.style.bottom!==want)pg.style.bottom=want;if(b&&b.classList.contains('on')!==on)b.classList.toggle('on',on);}catch(e){}}
function draw(){var p=$id('page');
  p.innerHTML='<div class="page-head"><button class="bk" id="pgBk">‹ 戻る</button><span class="tt">⏱ タイムボクシング</span><button type="button" class="kh-set" id="khSet">⚙ 設定</button></div>'+
    '<div class="page-body kh-body"><div id="khWk"></div><div id="khNext"></div><div class="kh-sc" id="khSc"><div class="kh-grid" id="khGrid"></div></div>'+
    '<div class="kh-tray"><div class="kh-th"><span id="khTl"></span><button type="button" class="kh-add" id="khAdd">＋ 足す</button></div><div class="kh-tds" id="khTds"></div></div></div>';
  p.classList.add('open');$id('pgBk').onclick=function(){closePage();};
  try{navPaint();}catch(e){}sync();paint(true);}
function open(){try{closeSheet();}catch(e){}pageMode=MODE;D=todayStr();SEL=-1;JUMP=true;SIG='';draw();if(!tm)tm=setInterval(function(){paint(false);},1000);}
function boot(){var p1=document.querySelector('#nvw .nvp'),pg=$id('page');if(!p1||!pg||typeof window.bnNavOrder!=='function'||typeof window.navPaint!=='function'||typeof navGo!=='function'||typeof window.kbxList!=='function'||typeof window.kbxFinish!=='function'||typeof window.kblGoPlan!=='function')return false;
  if(!$id('khCss')){var st=document.createElement('style');st.id='khCss';st.textContent=CSS;document.head.appendChild(st);}
  if(!$id('navTimer')){var b=document.createElement('button');b.className='nb';b.id='navTimer';b.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5M12 2.5V6"/></svg><span>タイム<br>ボクシング</span>';p1.appendChild(b);b.onclick=function(){navGo(open);};}
  if(!window.bnNavOrder.kbh){var o0=window.bnNavOrder,o1=function(ids){var L=o0(ids).filter(function(x){return x!=='navTimer'&&x!=='navBookNotes';});
      if(ids.indexOf('navTimer')>=0)L.splice(Math.min(6,L.length),0,'navTimer');if(ids.indexOf('navBookNotes')>=0)L.splice(Math.min(7,L.length),0,'navBookNotes');return L;};o1.kbh=1;window.bnNavOrder=o1;}
  if(!window.navPaint.kbh){var n0=window.navPaint,n1=function(){var r=n0.apply(this,arguments);sync();return r;};n1.kbh=1;window.navPaint=n1;}
  /* 下の段を出したままにする：元の描き直しが触らない所（このページの style）で場所を空ける。class は取り合いになるので使わない */
  if(!pg.dataset.kbh){pg.dataset.kbh='1';pg.addEventListener('click',onClick);try{if(typeof MutationObserver!=='undefined')new MutationObserver(sync).observe(pg,{attributes:true,attributeFilter:['class'],childList:true});}catch(e){}}
  window.kbhStep=step;
  try{window.navPaint();}catch(e){}return true;}
window.kbhOpen=function(){navGo(open);};window.kbhPaint=function(){paint(true);};window.kbhDay=function(d){if(d){D=d;SEL=-1;JUMP=true;paint(true);}return D;};
var tries=0,t=setInterval(function(){var ok=false;try{ok=boot();}catch(e){}if(ok||++tries>200)clearInterval(t);},150);
})();
