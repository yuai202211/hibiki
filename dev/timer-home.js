// Time boxing day sheet (c50.67): the seventh button of the bottom row opens one day as a calendar column.
// A box is a plan (state.plans) with tb:1 and td:<to-do id>, so the plan list, alerts and sync already know it.
// Hard boxes: when the time is up the box is finished or cut, and the next box starts. Nothing is extended, no reason is asked.
// c50.69: no strip above the diary. The running box sits on top of this page with a countdown and the two buttons.
// c50.70: three ways in (a to-do, the button of the bottom row, a card five minutes after arriving somewhere with nothing recorded).
//   A box enters at 30 minutes; a box that has not started can be made 30 minutes longer or shorter, never into the next box.
//   After a box is cut, one card asks where the rest goes (later today / tomorrow); unanswered, it stays in the to-do list.
(function(){
'use strict';
var MODE='kbt',tm=null,D='',SEL=-1,SIG='',JUMP=true,WAIT=5,KEEP=60,CONT=null;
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

var F='-apple-system,BlinkMacSystemFont,"Helvetica Neue","Hiragino Sans","Yu Gothic UI","Segoe UI",sans-serif',M='ui-monospace,"SF Mono",Menlo,Consolas,monospace';
/* 黒に白・細い線・秒読みの数字（本人「イーロンマスクのテイストで」2026-12-30）。色は今の時刻の赤い線と、時間切れの赤だけ */
var CSS='#navTimer span{font-size:9px;line-height:1.1;letter-spacing:-.2px;white-space:nowrap;text-align:center}'+
'.page-head.kh-head{background:#0b0b0b;color:#fff;border-bottom:1px solid #2c2c2c}.kh-head .bk{color:#b3b3b3}.kh-head .tt{color:#fff;letter-spacing:.04em}'+
'.page-body.kh-body{display:flex;flex-direction:column;overflow-x:hidden;overflow-y:auto;gap:8px;padding:8px 10px;background:#0b0b0b;color:#fff;font-family:'+F+'}'+
'.kh-body button,.kh-ask button{font-family:inherit}'+
'.kh-set{flex:0 0 auto;min-height:36px;border:1px solid #5e5e5e;border-radius:4px;background:transparent;color:#fff;font:inherit;font-size:12.5px;font-weight:700;padding:6px 10px;white-space:nowrap}'+
'.kh-wh{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.kh-wh b{flex:1 1 auto;font-size:17px;font-weight:700;color:#fff;text-align:left;white-space:nowrap;letter-spacing:.04em}'+
'.kh-wh button{flex:0 0 auto;min-height:34px;border:1px solid #2c2c2c;border-radius:4px;background:transparent;color:#d1d1d1;font-size:12px;font-weight:700;padding:5px 9px;white-space:nowrap}'+
'.kh-wd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;margin-top:4px}'+
'.kh-d{display:flex;flex-direction:column;align-items:center;gap:1px;border:0;background:none;padding:2px 0;min-height:52px;color:#fff}'+
'.kh-d small{font-size:11.5px;font-weight:700;color:#878787}.kh-d b{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;font-family:'+M+';font-size:15px;font-weight:500;box-sizing:border-box;color:#fff}'+
'.kh-d.sel b{border:1.5px solid #fff}.kh-d.on small{color:#fff}.kh-d.on b{background:#fff;color:#0b0b0b;border:0}.kh-d.on.sel b{box-shadow:0 0 0 2px #0b0b0b,0 0 0 3.5px #fff}'+
'.kh-nx{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#111;border:1px solid #2c2c2c;border-radius:6px;padding:8px 10px}'+
'.kh-nx .nm{flex:1 1 120px;min-width:0;font-size:15px;font-weight:700;color:#fff;text-align:left;overflow-wrap:anywhere}.kh-nx .nm small{display:block;font-size:11.5px;font-weight:500;color:#b3b3b3;letter-spacing:.06em}'+
'.kh-go{flex:0 0 auto;min-height:42px;border:1px solid #fff;border-radius:4px;background:#fff;color:#0b0b0b;font-size:14px;font-weight:700;padding:6px 14px;white-space:nowrap;letter-spacing:.04em}'+
'.kh-run{background:#111;border:1px solid #2c2c2c;border-radius:6px;padding:9px 12px 10px}.kh-run+.kh-run{margin-top:6px}'+
'.kh-run .hd{display:flex;justify-content:space-between;gap:8px;font-size:11.5px;font-weight:500;color:#b3b3b3;letter-spacing:.06em;white-space:nowrap}'+
'.kh-run .md{display:flex;align-items:flex-end;gap:10px;margin:3px 0 7px}.kh-run .nm{flex:1 1 0;min-width:0;font-size:16px;font-weight:700;color:#fff;text-align:left;line-height:1.3;overflow-wrap:anywhere}'+
'.kh-run .num{flex:0 0 auto;font-family:'+M+';font-size:32px;font-weight:400;line-height:1;letter-spacing:.03em;font-variant-numeric:tabular-nums;white-space:nowrap;color:#fff}.kh-run.r .num,.kh-run.r .hd span:last-child{color:#ff5a52}'+
'.kh-pb{height:2px;background:#2c2c2c;margin-bottom:9px}.kh-pb i{display:block;height:2px;background:#fff}.kh-run.r .kh-pb i{background:#ff5a52}'+
'.kh-two{display:flex;gap:8px}.kh-two button{flex:1 1 0;min-width:0;min-height:44px;border-radius:4px;font-size:15px;font-weight:700;letter-spacing:.04em;white-space:nowrap;padding:4px 6px}'+
'.kh-p1{background:#fff;color:#0b0b0b;border:1px solid #fff}.kh-p2{background:transparent;color:#fff;border:1px solid #878787}'+
'.kh-sc{flex:1 0 150px;min-height:150px;overflow-y:auto;background:#0b0b0b;border:1px solid #2c2c2c;border-radius:6px;scrollbar-width:thin}'+
'.kh-grid{display:grid;grid-auto-rows:minmax(40px,auto);padding:8px 6px 10px 0;position:relative}'+
'.kh-hr{grid-column:1;font-family:'+M+';font-size:11.5px;font-weight:500;color:#878787;text-align:right;padding:0 6px 0 0;line-height:1;transform:translateY(-6px)}'+
'.kh-ln{border-top:1px dotted #1f1f1f;min-height:40px;box-sizing:border-box}.kh-ln.h{border-top:1px solid #2c2c2c}'+
'.kh-free{border:0;background:none;min-height:40px;margin:1px 2px;border-radius:3px;color:#fff;font-size:12.5px;font-weight:700;text-align:left;padding:0 10px;z-index:1}'+
'.kh-free.sel{background:#1c1c1c;box-shadow:inset 0 0 0 1px #fff}'+
'.kh-it{z-index:2;margin:1px 2px;border-radius:3px;padding:5px 8px;box-sizing:border-box;min-width:0;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#161616;color:#e6e6e6;border-left:2px solid #878787}'+
'.kh-it .nm{flex:1 1 90px;min-width:0;font-size:13.5px;font-weight:700;line-height:1.35;text-align:left;overflow-wrap:anywhere}.kh-it .nm small{display:block;font-size:11px;font-weight:500;color:#b3b3b3}'+
'.kh-it.fix{border-left-style:dashed;color:#d1d1d1}.kh-it.done,.kh-it.cut{background:#101010;color:#878787;border-left-color:#444}.kh-it.done .nm small,.kh-it.cut .nm small{color:#878787}'+
'.kh-it.run{background:#222;color:#fff;border-left-color:#fff}'+
'.kh-it button{flex:0 0 auto;min-height:34px;border-radius:4px;font-size:12px;font-weight:700;padding:4px 9px;white-space:nowrap}'+
'.kh-it [data-khgo]{background:#fff;color:#0b0b0b;border:1px solid #fff}.kh-it [data-khrm]{background:transparent;color:#d1d1d1;border:1px solid #5e5e5e}'+
'.kh-nowc{grid-column:1/-1;position:relative;pointer-events:none;z-index:1}.kh-nowc i{position:absolute;left:38px;right:0;height:1px;background:#ff453a}.kh-nowc i:before{content:"";position:absolute;left:-4px;top:-3.5px;width:8px;height:8px;border-radius:50%;background:#ff453a}'+
'.kh-tray{flex:0 0 auto;background:#0b0b0b;border:1px solid #2c2c2c;border-radius:6px;padding:8px 10px}'+
'.kh-th{display:flex;align-items:center;gap:8px}.kh-th span{flex:1;min-width:0;font-size:12.5px;font-weight:500;color:#b3b3b3;text-align:left;overflow-wrap:anywhere}'+
'.kh-add{flex:0 0 auto;min-height:44px;min-width:76px;border:1px solid #fff;border-radius:4px;background:transparent;color:#fff;font-size:15px;font-weight:700;padding:6px 12px;white-space:nowrap}'+
'.kh-tds{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;max-height:96px;overflow-y:auto}'+
'.kh-td{min-height:40px;max-width:100%;border:1px solid #5e5e5e;border-radius:4px;background:transparent;color:#fff;font-size:13px;font-weight:700;padding:6px 10px;text-align:left;overflow-wrap:anywhere}'+
'.kh-td:disabled{opacity:.5}.kh-none{font-size:12.5px;font-weight:500;color:#878787;padding:6px 0;text-align:left}'+
'.kh-it [data-khm]{background:transparent;color:#fff;border:1px solid #5e5e5e}.kh-it [data-khm].off{color:#5e5e5e;border-color:#2c2c2c}'+
'#khOff:empty{display:none}.kh-off{display:flex;align-items:center;gap:8px;background:#111;border:1px solid #2c2c2c;border-radius:6px;padding:6px 10px}.kh-off span{flex:1;min-width:0;font-size:12.5px;font-weight:500;color:#b3b3b3;text-align:left;overflow-wrap:anywhere}'+
'.kh-off button{flex:0 0 auto;min-height:40px;border:1px solid #878787;border-radius:4px;background:transparent;color:#fff;font-size:13px;font-weight:700;padding:4px 12px;white-space:nowrap}'+
'.kh-cont{background:#111;border:1px solid #2c2c2c;border-radius:6px;padding:9px 12px 10px}.kh-run+.kh-cont,.kh-nx+.kh-cont{margin-top:6px}.kh-cont small{display:block;font-size:11.5px;font-weight:500;color:#b3b3b3;letter-spacing:.06em;text-align:left}'+
'.kh-cont b{display:block;font-size:15px;font-weight:700;line-height:1.35;margin:2px 0 8px;text-align:left;overflow-wrap:anywhere}'+
'.kh-ask{background:#0b0b0b;border:1px solid #2c2c2c;border-radius:6px;padding:10px 12px 12px;color:#fff;text-align:left;box-sizing:border-box;min-width:0;font-family:'+F+'}'+
'.kh-ask small{display:block;font-size:12px;font-weight:500;color:#b3b3b3;letter-spacing:.04em;overflow-wrap:anywhere}.kh-ask b{display:block;font-size:17px;font-weight:700;line-height:1.35;margin:3px 0 10px;letter-spacing:.02em}'+
'.kh-p3{display:block;width:100%;box-sizing:border-box;min-height:44px;margin-top:14px;border-radius:4px;background:transparent;color:#b3b3b3;border:1px solid #444;font-size:14px;font-weight:700;letter-spacing:.04em;white-space:nowrap;padding:4px 6px}'+
'.kh-pl{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--line)}.kh-pl span{flex:1;min-width:0;font-size:14px;font-weight:700;text-align:left;overflow-wrap:anywhere}'+
'.kh-pl button{flex:0 0 auto;min-height:40px;border:1px solid #0b0b0b;border-radius:4px;background:#fff;color:#0b0b0b;font:inherit;font-size:13px;font-weight:700;padding:6px 12px;white-space:nowrap}'+
'.kh-todo{display:block;width:100%;box-sizing:border-box;min-height:46px;margin:0 0 10px;border:1px solid #0b0b0b;border-radius:6px;background:#0b0b0b;color:#fff;font:inherit;font-size:15px;font-weight:700;letter-spacing:.04em;white-space:nowrap;padding:6px 10px}'+
'.kh-new{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;border-radius:12px;border:1px solid var(--line);margin-top:10px;resize:none;overflow:hidden;min-height:46px}'+
'.kh-btn{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:54px;padding:8px 12px;margin-top:6px;border:0;border-radius:6px;background:#0b0b0b;font:inherit;color:#fff;text-align:left}'+
'.kh-btn .ic{flex:0 0 auto;font-size:22px;width:30px;text-align:center}.kh-btn .tx{flex:1;min-width:0}.kh-btn .tx b{display:block;font-size:14.5px;font-weight:700;line-height:1.35;overflow-wrap:anywhere}'+
'.kh-btn .tx small{display:block;font-size:11.5px;font-weight:500;color:#b3b3b3;line-height:1.4;overflow-wrap:anywhere}';
var BTN=[['cfg','⏱','標準時間を決める','行動ボタンごとの時間'],['night','🌙','夜の時刻を決める','PCを閉じる・作業終了・就寝・起床'],['ntf','🔔','時間の知らせ','予定の時間に1回だけ・音'],
  ['rev','💰','収益活動','今日の実績・1日の目標・数える行動'],['ask','📍','着いた時に聞く','「この場所では聞かない」にした場所を戻す'],['ana','📊','数字を見る','予定と実績・超過・前の期間との比較'],['copy','📋','会議用にコピー','この7日の項目と数字だけ。日記の本文は入らない']];

function weekHtml(){var t=todayStr(),o=dobj(D),s=addDays(D,-o.getDay()),h='<div class="kh-wh"><b>'+(o.getMonth()+1)+'月</b><button type="button" data-khw="-7">‹ 前の週</button><button type="button" data-khw="0">今日</button><button type="button" data-khw="7">次の週 ›</button></div><div class="kh-wd">';
  for(var i=0;i<7;i++){var d=addDays(s,i);h+='<button type="button" class="kh-d'+(d===t?' on':'')+(d===D?' sel':'')+'" data-khd="'+d+'" aria-pressed="'+(d===D)+'"><small>'+WD[i]+'</small><b>'+Number(d.slice(8,10))+'</b></button>';}
  return h+'</div>';}
function mmss(ms){var s=Math.floor(Math.abs(ms)/1000),m=Math.floor(s/60);return p2(m)+':'+p2(s%60);}
function hmMs(ms){var t=new Date(ms);return p2(t.getHours())+':'+p2(t.getMinutes());}
function leftOf(T,now){var tot=(T.m+(Number(T.ext)||0))*60000,rem=T.z-now;return rem<=0?100:Math.max(0,Math.min(100,Math.round(rem/tot*100)));}
/* 今の箱：名前・残りの秒読み・減っていく線・✓ 完了・▶ 次へ（日記の上の帯はやめた。本人「ウザいから消せ」2026-12-30） */
function runHtml(){var R=running(),now=Date.now();
  return R.map(function(T){var rem=T.z-now;
    return '<div class="kh-run'+(rem<=0?' r':'')+'" data-kb="'+esc(T.id)+'"><div class="hd"><span>今の箱　'+hmMs(T.a)+' – '+hmMs(T.z)+'</span><span data-khl>'+(rem>0?'残り':'超過')+'</span></div>'+
      '<div class="md"><span class="nm">'+esc(nameOf(T))+'</span><span class="num" data-khc>'+(rem>0?'':'+')+mmss(rem)+'</span></div><div class="kh-pb"><i data-khb style="width:'+leftOf(T,now)+'%"></i></div>'+
      '<div class="kh-two"><button type="button" class="kh-p1" data-kba="done">✓ 完了</button><button type="button" class="kh-p2" data-kba="cut">▶ 次へ</button></div></div>';}).join('');}
function tickRun(){var R=running(),now=Date.now();R.forEach(function(T){var row=document.querySelector('#khNext .kh-run[data-kb="'+T.id+'"]');if(!row)return;var rem=T.z-now,over=rem<=0;
    if(row.classList.contains('r')!==over)row.classList.toggle('r',over);var c=row.querySelector('[data-khc]'),b=row.querySelector('[data-khb]'),l=row.querySelector('[data-khl]'),v=(over?'+':'')+mmss(rem),lb=over?'超過':'残り';
    if(c&&c.textContent!==v)c.textContent=v;if(l&&l.textContent!==lb)l.textContent=lb;if(b)b.style.width=leftOf(T,now)+'%';});}
/* 切った仕事の続きを聞く1枚（本人 2026-12-30「終わってない仕事をボタンを押す形で質問したい」）。次の箱は止めない。押さなければ「やる事」に残る */
function contHtml(){if(!CONT)return '';var x=(state.todos||{})[CONT.td],ok=!!(x&&!x.del&&CONT.day===todayStr()&&!boxed()[CONT.td]);
  if(ok){try{ok=tdOpen().some(function(o){return o.id===CONT.td;});}catch(e){}}
  if(!ok){CONT=null;return '';}
  return '<div class="kh-cont" data-khcont="'+esc(CONT.td)+'"><small>途中で切った</small><b>'+esc(x.t)+' の続きは？</b><div class="kh-two"><button type="button" class="kh-p1" data-khn="t">今日また入れる</button><button type="button" class="kh-p2" data-khn="m">明日へ</button></div></div>';}
function nextHtml(){return headHtml()+contHtml();}
function headHtml(){var rh=runHtml();if(rh)return rh;if(D!==todayStr())return '';var nx=nextBox(D);if(!nx)return '';
  return '<div class="kh-nx"><span class="nm"><small>次の箱　'+hmOf(nx.a)+(nx.a<nowM()?'（時刻を過ぎた）':'')+'</small>'+esc(nx.x.t)+'</span><button type="button" class="kh-go" data-khgo="'+esc(nx.k)+'">▶ 始める</button></div>';}
function itemHtml(it,N,O){var x=it.x,t=todayStr(),odd=(it.a%30)||(it.m%30)||(it.st==='box'&&it.m!==30),grow=!!(O&&it.s1<48&&!O[it.s1]&&it.m+30<=720),ic={run:'▶ ',done:'✓ ',cut:'⏭ ',fix:'📅 ',box:''}[it.st],tail={run:'今やっている',cut:'途中で切った',fix:'',done:'',box:''}[it.st];
  var sub=(odd?hmOf(it.a)+'–'+hmOf(it.a+it.m):'')+(tail?(odd?'・':'')+tail:''),can=(it.st==='box'||it.st==='fix');
  return '<div class="kh-it '+it.st+'" data-khk="'+esc(it.k)+'" style="grid-row:'+(it.s0+1)+'/'+(it.s1+1)+';grid-column:'+(N>1?(2+it.ln):'2/-1')+'"><span class="nm">'+ic+esc(x.t)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+
    ((can&&D===t)?'<button type="button" data-khgo="'+esc(it.k)+'">▶ 始める</button>':'')+((it.st==='box'&&D>=t)?'<button type="button" data-khm="-30" data-khmk="'+esc(it.k)+'"'+(it.m<=30?' class="off"':'')+'>－30分</button><button type="button" data-khm="30" data-khmk="'+esc(it.k)+'"'+(grow?'':' class="off"')+'>＋30分</button><button type="button" data-khrm="'+esc(it.k)+'">✕ 外す</button>':'')+'</div>';}
function gridHtml(L,N){var t=todayStr(),st=first(D),O=occ(L),nm=nowM(),cur=Math.floor(nm/30),h='';
  for(var i=0;i<48;i++){var r=i+1;
    if(i%2===0)h+='<div class="kh-hr" style="grid-row:'+r+'/span 2">'+(i/2)+':00</div>';
    h+='<div class="kh-ln'+(i%2===0?' h':'')+'" data-khl="'+i+'" style="grid-row:'+r+';grid-column:2/-1"></div>';
    if(!O[i]&&st>=0&&i>=st)h+='<button type="button" class="kh-free'+(SEL===i?' sel':'')+'" data-khs="'+i+'" aria-pressed="'+(SEL===i)+'" aria-label="'+hmOf(i*30)+' の空き" style="grid-row:'+r+';grid-column:2/-1">'+(SEL===i?'＋ ここに入れる（'+hmOf(i*30)+'）':'')+'</button>';}
  h+=L.map(function(it){return itemHtml(it,N,O);}).join('');
  if(D===t)h+='<div class="kh-nowc" id="khNow" style="grid-row:'+(cur+1)+'"><i style="top:'+Math.round((nm%30)/30*100)+'%"></i></div>';
  return h;}
function trayHtml(T,tg){if(!T.length)return '<div class="kh-none">やる事は無い。「＋ 足す」で足せる。</div>';
  return T.map(function(x){return '<button type="button" class="kh-td" data-khtd="'+esc(x.id)+'"'+(tg<0?' disabled':'')+'>＋ '+esc(x.t)+'</button>';}).join('');}
function isOpen(){var p=$id('page');try{return !!(p&&p.classList.contains('open')&&pageMode===MODE&&$id('khGrid'));}catch(e){return false;}}
function paint(force){if(!isOpen())return;if(!D)D=todayStr();
  var L=items(D),N=lanes(L),T=tray(),tg=target(L),run=running().map(function(r){return r.id;}).join(',');
  var sig=[D,SEL,nowM(),run,tg,N,L.map(function(it){return it.k+'|'+it.a+'|'+it.m+'|'+it.st+'|'+it.x.t;}).join(';'),T.map(function(x){return x.id+'|'+x.t;}).join(';'),CONT?CONT.td:'',offKey()].join('#');
  if(!force&&sig===SIG)return;SIG=sig;
  var g=$id('khGrid');$id('khOff').innerHTML=offHtml();$id('khWk').innerHTML=weekHtml();$id('khNext').innerHTML=nextHtml();
  g.style.gridTemplateColumns='44px repeat('+N+',minmax(0,1fr))';g.innerHTML=gridHtml(L,N);
  $id('khTl').textContent=tg<0?(first(D)<0?'過ぎた日には入れられない':'この日はもう空きが無い'):'やる事（押すと '+hmOf(tg*30)+' に入る）';
  $id('khTds').innerHTML=trayHtml(T,tg);
  if(JUMP){JUMP=false;var at=D===todayStr()?Math.max(0,Math.floor(nowM()/30)-2):16,ln=g.querySelector('[data-khl="'+at+'"]'),sc=$id('khSc');if(ln&&sc)sc.scrollTop=Math.max(0,ln.offsetTop-4);}}
function put(id,nameIfNew){var x=(state.todos||{})[id];if(!x||x.del)return;var L=items(D),i=target(L);if(i<0){tip(first(D)<0?'過ぎた日には入れられない':'この日はもう空きが無い');return;}
  var d=D,hh=hmOf(i*30),nk=String(Date.now())+Math.floor(Math.random()*1e4);
  mutate(function(){state.plans=state.plans||{};state.plans[d]=state.plans[d]||{};state.plans[d][nk]={t:String(x.t||''),hh:hh,pl:'',mm:30,e:hmOf(i*30+30),done:false,tb:1,td:id,ts:Date.now()};});
  SEL=-1;try{plnAfter();}catch(e){}paint(true);
  undoBar('📦 '+hh+' に入れた：'+String(x.t||''),function(){mutate(function(){state.plans[d][nk]={del:1,ts:Date.now()};if(nameIfNew){var o=(state.todos||{})[id];if(o)state.todos[id]={del:1,ts:Date.now()};}});try{plnAfter();}catch(e){}paint(true);});}
/* 箱の長さ：まだ始めていない箱だけ、30分ずつ。後ろに箱がある時は伸ばせない（区切りが無くなるので、後ろの箱は動かさない） */
function resize(k,dl){var d=D,x=plan(d,k);if(!x||x.del||!x.tb||x.done||d<todayStr())return;var L=items(d),it=L.filter(function(o){return o.k===k;})[0];if(!it||it.st!=='box')return;
  var m=it.m+dl;if(m<30){tip('30分より短くは出来ない');return;}
  if(dl>0){if(it.s1>=48||m>720){tip('これ以上は伸ばせない');return;}if(occ(L)[it.s1]){tip('後ろに箱があるので伸ばせない（時間で区切る）');return;}}
  mutate(function(){x.mm=m;x.e=hmOf(it.a+m);x.ts=Math.max(Date.now(),(Number(x.ts)||0)+1);});try{plnAfter();}catch(e){}paint(true);}
/* 切った仕事の続き：今日の次の空き／明日の最初の空きに、30分の箱を1つ入れる（時刻は聞かない） */
function slotOf(d){var t=todayStr(),st=d<t?-1:(d===t?Math.floor(nowM()/30)+1:18);if(st<0)return -1;var O=occ(items(d));for(var i=st;i<48;i++)if(!O[i])return i;return -1;}
function cont(w){var C=CONT;if(!C)return;var x=(state.todos||{})[C.td];if(!x||x.del){CONT=null;return paint(true);}
  var t=todayStr(),d=w==='m'?addDays(t,1):t,i=slotOf(d);if(i<0){tip(d===t?'今日はもう空きが無い（「明日へ」なら入る）':'明日はもう空きが無い（「やる事」に残してある）');return;}
  var hh=hmOf(i*30),nk=String(Date.now())+Math.floor(Math.random()*1e4);
  mutate(function(){state.plans=state.plans||{};state.plans[d]=state.plans[d]||{};state.plans[d][nk]={t:String(x.t||''),hh:hh,pl:'',mm:30,e:hmOf(i*30+30),done:false,tb:1,td:C.td,ts:Date.now()};});
  CONT=null;try{plnAfter();}catch(e){}paint(true);
  undoBar('📦 '+(d===t?'今日 ':'明日 ')+hh+' に入れた：'+String(x.t||''),function(){mutate(function(){state.plans[d][nk]={del:1,ts:Date.now()};});CONT=C;try{plnAfter();}catch(e){}paint(true);});}
function drop(k){var d=D,x=plan(d,k);if(!x||x.del||!x.tb||x.done)return;var old=JSON.parse(JSON.stringify(x));
  mutate(function(){state.plans[d][k]={del:1,ts:Date.now()};});try{plnAfter();}catch(e){}paint(true);
  undoBar('↩ 外した：'+String(old.t||'')+'（やる事に戻した）',function(){mutate(function(){state.plans[d][k]=Object.assign({},old,{ts:Date.now()});});try{plnAfter();}catch(e){}paint(true);});}
function go(k){if(D!==todayStr())return;if(running().length){tip('今の箱が動いている。上の「今の箱」で「✓ 完了」か「▶ 次へ」を押す');return;}try{kblGoPlan(D,k);}catch(e){}paint(true);}
function nameOf(T){if(T.nm)return String(T.nm).trim();var k=null;try{k=kindOf(T.k);}catch(e){}return k?((k.ic||'')+' '+k.lb).trim():'タイマー';}
/* 今の箱の「✓ 完了」「▶ 次へ」：今の箱を終える → 次の箱の時刻が来ていれば、続けて始める。戻すと両方まとめて戻る */
function step(T,how){var d=T.d,pk=T.en&&T.en.plk,P=pk?plan(d,pk):null,isBox=!!(P&&!P.del&&P.tb),cut=(how==='cut'),b1=null,g=null,nx=null;
  try{b1=kbxFinish(T,cut?'stop':'done',null,true);}catch(e){}
  if(cut&&isBox)mutate(function(){P.cut=1;P.ts=Math.max(Date.now(),(Number(P.ts)||0)+1);});
  if(isBox&&d===todayStr()&&!running().length){nx=nextBox(d);if(nx&&nx.a>nowM()+10)nx=null;}
  if(nx){try{g=kblGoPlan(d,nx.k,true);}catch(e){}}
  CONT=(cut&&isBox&&P.td&&(state.todos||{})[P.td]&&!(state.todos[P.td].del))?{td:P.td,day:d}:null;
  try{plnAfter();}catch(e){}paint(true);
  var nm=nameOf(T),msg=(cut?'⏭ '+nm+' を途中で切った'+((isBox&&P.td)?'（残りは「やる事」に戻した）':''):'✓ '+nm+' 完了')+((g&&nx)?'　→ ▶ '+String(nx.x.t||'')+' を始めた':'');
  try{undoBar(msg,function(){CONT=null;try{if(g&&g.back)g.back();}catch(e){}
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
  if(a==='ask')return sheetAsk();if(a==='cfg')return kbxCfg();if(a==='night')return kbxNightCfg();if(a==='ntf')return kblNtf();if(a==='rev')return kblRev();
  if(a==='copy'){var t=todayStr();return copy(kbsText({s:addDays(t,-6),e:addDays(t,1)}));}
  if(a==='ana'){try{var o=Object.assign({},anaOpenGet());o.kbs=1;anaOpenSet(o);}catch(e){}closePage();openAnaPage();setTimeout(function(){try{var s=document.querySelector('#page .kbs-sec');if(s)s.scrollIntoView({block:'start'});}catch(e){}},80);}
  }catch(e){tip('開けなかった');}}
/* ───── 着いたら聞く：着いて5分、何も記録が無い時に1回だけ「タイムボクシングを設定する？」（自宅も入れて全部の場所・本人 2026-12-30）。
   聞かないのは、今日の箱をもう並べてある時と、箱が動いている最中だけ。「この場所では聞かない」は、直後の元に戻す／この画面の一番上の1行／設定の一覧 の3か所で戻せる ───── */
function K(){return (typeof state!=='undefined'&&state&&state.kbx&&typeof state.kbx==='object')?state.kbx:{};}
function ksave(p){mutate(function(){var o=K();state.kbx=Object.assign({},o,p,{ts:Math.max(Date.now(),(Number(o.ts)||0)+1)});});try{if(typeof ntfReplan==='function')ntfReplan(false);}catch(e){}}
function stay(){var t=todayStr(),E=(state.entries||{})[t]||{},b=null,bk='';
  Object.keys(E).forEach(function(k){var x=E[k];if(!x||x.del||!x.s||x.e)return;var ok=false;try{ok=recOpenOk(t,x);}catch(e){}if(!ok)return;if(!b||String(x.s)>String(b.s)){b=x;bk=k;}});
  if(!b||b.mv||b.pln||b.plk)return null;var p=String(b.p||'').trim();return p?{k:bk,x:b,d:t,p:p}:null;}   /* 今開いている記録のうち一番あとに始めた物が、場所だけの記録（滞在）の時 */
function askInfo(){var S=null;try{S=stay();}catch(e){}if(!S)return null;var x=S.x;
  if(x.k||(Array.isArray(x.acts)&&x.acts.some(function(a){return !!a;})))return null;   /* もう何か記録してある */
  var C=K();if((C.ask||{}).k===S.k||(C.nop||{})[S.p])return null;
  if(running().length||items(S.d).some(function(it){return it.st==='box';}))return null;
  return {k:S.k,p:S.p,s:String(x.s),at:dobj(S.d).getTime()+(minOf(x.s)+WAIT)*60000};}
function askHtml(now){var A=askInfo();if(!A)return '';var el=(now||Date.now())-A.at;if(el<0||el>(KEEP-WAIT)*60000)return '';
  return '<div class="kh-ask" data-khask="'+esc(A.k)+'"><small>📍 '+esc(A.s)+' 到着（'+esc(A.p)+'）</small><b>タイムボクシングを設定する？</b>'+
    '<div class="kh-two"><button type="button" class="kh-p1" data-khq="y">✓ はい</button><button type="button" class="kh-p2" data-khq="l">今はいい</button></div>'+
    '<button type="button" class="kh-p3" data-khq="n">この場所では聞かない</button></div>';}
function repaint(){try{kbxPaint();}catch(e){}paint(true);}
function answer(a){var A=askInfo();if(!A)return;
  if(a==='y'){ksave({ask:{k:A.k,a:'y'}});repaint();try{navGo(open);}catch(e){}return;}
  if(a==='l'){ksave({ask:{k:A.k,a:'l'}});repaint();return;}
  var n1=Object.assign({},K().nop||{});n1[A.p]=1;ksave({ask:{k:A.k,a:'n'},nop:n1});repaint();
  try{undoBar('📍 この場所では聞かない：'+A.p,function(){var n2=Object.assign({},K().nop||{});delete n2[A.p];ksave({ask:null,nop:n2});repaint();});}catch(e){}}
function askOn(p){var n=Object.assign({},K().nop||{});if(!n[p])return;delete n[p];var S=null,o={nop:n};try{S=stay();}catch(e){}if(S&&S.p===p&&(K().ask||{}).k===S.k&&(K().ask||{}).a==='n')o.ask=null;ksave(o);repaint();}
function offKey(){var S=null;try{S=stay();}catch(e){}return (S&&(K().nop||{})[S.p])?S.p:'';}
function offHtml(){var p=offKey();return p?'<div class="kh-off"><span>📍 ここでは聞かない設定中（'+esc(p)+'）</span><button type="button" data-khon="1">また聞く</button></div>':'';}
function sheetAsk(){var draw=function(){var L=Object.keys(K().nop||{}).filter(function(p){return (K().nop||{})[p];}).sort();
    openSub('<div class="sh-time"><span>📍 着いた時に聞く</span></div><div class="sh-note" style="text-align:left">着いて'+WAIT+'分、何も記録が無い時に「タイムボクシングを設定する？」と1回聞く。「この場所では聞かない」を押した場所は、ここで戻せる。</div>'+
      '<div id="khPl">'+(L.length?L.map(function(p,i){return '<div class="kh-pl"><span>'+esc(p)+'</span><button type="button" data-khpl="'+i+'">↩ また聞く</button></div>';}).join(''):'<div class="kh-none" style="color:#6a7080">聞かない場所は、まだ無い。</div>')+'</div>'+
      '<div class="sh-btns" style="margin-top:12px"><button class="savebtn" id="khPlNo">閉じる</button></div>',null);
    $id('sheet2').querySelectorAll('[data-khpl]').forEach(function(b){b.onclick=function(){askOn(L[Number(b.dataset.khpl)]);draw();};});
    $id('khPlNo').onclick=function(){closeSub();};};draw();}
function sheetSet(){openSub('<div class="sh-time"><span>⚙ タイムボクシングの設定</span></div>'+BTN.map(function(b){return '<button type="button" class="kh-btn" data-kh="'+b[0]+'"><span class="ic">'+b[1]+'</span><span class="tx"><b>'+b[2]+'</b><small>'+b[3]+'</small></span></button>';}).join('')+
    '<div class="sh-btns" style="margin-top:12px"><button class="savebtn" id="khSetNo">閉じる</button></div>',null);
  var S=$id('sheet2');S.querySelectorAll('[data-kh]').forEach(function(b){b.onclick=function(){var a=b.dataset.kh;closeSub();setTimeout(function(){act(a);},a==='copy'?0:60);};});$id('khSetNo').onclick=function(){closeSub();};}
function onClick(ev){if(!isOpen())return;var q=function(s){return ev.target.closest&&ev.target.closest(s);},b;
  if((b=q('[data-khd]'))){D=b.dataset.khd;SEL=-1;JUMP=true;return paint(true);}
  if((b=q('[data-khw]'))){var n=Number(b.dataset.khw);D=n?addDays(D,n):todayStr();SEL=-1;JUMP=true;return paint(true);}
  if((b=q('#khNext [data-kba]'))){var rw=b.closest('[data-kb]');try{if(rw)kbxAct(rw.dataset.kb,b.dataset.kba);}catch(e){}return;}
  if((b=q('[data-khn]')))return cont(b.dataset.khn);
  if(q('[data-khon]'))return askOn(offKey());
  if((b=q('[data-khm]')))return resize(b.dataset.khmk,Number(b.dataset.khm));
  if((b=q('[data-khgo]')))return go(b.dataset.khgo);
  if((b=q('[data-khrm]')))return drop(b.dataset.khrm);
  if((b=q('[data-khs]'))){var i=Number(b.dataset.khs);SEL=SEL===i?-1:i;return paint(true);}
  if((b=q('[data-khtd]')))return put(b.dataset.khtd,false);
  if(q('#khAdd'))return sheetAdd();
  if(q('#khSet'))return sheetSet();}
function sync(){try{var pg=$id('page'),on=isOpen(),want=on?'var(--navh,62px)':'',b=$id('navTimer');if(pg&&pg.style.bottom!==want)pg.style.bottom=want;if(b&&b.classList.contains('on')!==on)b.classList.toggle('on',on);}catch(e){}}
function draw(){var p=$id('page');
  p.innerHTML='<div class="page-head kh-head"><button class="bk" id="pgBk">‹ 戻る</button><span class="tt">⏱ タイムボクシング</span><button type="button" class="kh-set" id="khSet">⚙ 設定</button></div>'+
    '<div class="page-body kh-body"><div id="khOff"></div><div id="khWk"></div><div id="khNext"></div><div class="kh-sc" id="khSc"><div class="kh-grid" id="khGrid"></div></div>'+
    '<div class="kh-tray"><div class="kh-th"><span id="khTl"></span><button type="button" class="kh-add" id="khAdd">＋ 足す</button></div><div class="kh-tds" id="khTds"></div></div></div>';
  p.classList.add('open');$id('pgBk').onclick=function(){closePage();};
  try{navPaint();}catch(e){}sync();paint(true);}
function open(){try{closeSheet();}catch(e){}pageMode=MODE;D=todayStr();SEL=-1;JUMP=true;SIG='';draw();if(!tm)tm=setInterval(function(){paint(false);if(isOpen())tickRun();},1000);}
function boot(){var p1=document.querySelector('#nvw .nvp'),pg=$id('page');if(!p1||!pg||typeof window.bnNavOrder!=='function'||typeof window.navPaint!=='function'||typeof navGo!=='function'||typeof window.kbxList!=='function'||typeof window.kbxFinish!=='function'||typeof window.kbxAct!=='function'||typeof window.kblGoPlan!=='function')return false;
  if(!$id('khCss')){var st=document.createElement('style');st.id='khCss';st.textContent=CSS;document.head.appendChild(st);}
  if(!$id('navTimer')){var b=document.createElement('button');b.className='nb';b.id='navTimer';b.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5M12 2.5V6"/></svg><span>タイム<br>ボクシング</span>';p1.appendChild(b);b.onclick=function(){navGo(open);};}
  if(!window.bnNavOrder.kbh){var o0=window.bnNavOrder,o1=function(ids){var L=o0(ids).filter(function(x){return x!=='navTimer'&&x!=='navBookNotes';});
      if(ids.indexOf('navTimer')>=0)L.splice(Math.min(6,L.length),0,'navTimer');if(ids.indexOf('navBookNotes')>=0)L.splice(Math.min(7,L.length),0,'navBookNotes');return L;};o1.kbh=1;window.bnNavOrder=o1;}
  if(!window.navPaint.kbh){var n0=window.navPaint,n1=function(){var r=n0.apply(this,arguments);sync();return r;};n1.kbh=1;window.navPaint=n1;}
  /* 下の段を出したままにする：元の描き直しが触らない所（このページの style）で場所を空ける。class は取り合いになるので使わない */
  if(!pg.dataset.kbh){pg.dataset.kbh='1';pg.addEventListener('click',onClick);try{if(typeof MutationObserver!=='undefined')new MutationObserver(sync).observe(pg,{attributes:true,attributeFilter:['class'],childList:true});}catch(e){}}
  window.kbhStep=step;
  if(typeof window.tfListHeader==='function'&&!window.tfListHeader.kbh){var h0=window.tfListHeader,h1=function(){return '<button type="button" class="kh-todo" data-khopen="1">⏱ タイムボクシングに並べる</button>'+h0.apply(this,arguments);};h1.kbh=1;window.tfListHeader=h1;}   /* ToDo の画面の一番上（本人 OK 2026-12-30） */
  if(!document.documentElement.dataset.kbhq){document.documentElement.dataset.kbhq='1';document.addEventListener('click',function(ev){var q=function(s){return ev.target&&ev.target.closest?ev.target.closest(s):null;},b;
      if((b=q('.kh-ask [data-khq]'))){ev.preventDefault();ev.stopPropagation();return answer(b.dataset.khq);}
      if(q('[data-khopen]')){ev.preventDefault();ev.stopPropagation();try{navGo(open);}catch(e){}}},true);}
  try{kbxPaint();}catch(e){}
  try{window.navPaint();}catch(e){}return true;}
window.kbhAsk=askHtml;window.kbhAskAt=function(){var A=null;try{A=askInfo();}catch(e){}return A?{k:A.k,at:A.at,p:A.p}:null;};
window.kbhOpen=function(){navGo(open);};window.kbhPaint=function(){paint(true);};window.kbhDay=function(d){if(d){D=d;SEL=-1;JUMP=true;paint(true);}return D;};
var tries=0,t=setInterval(function(){var ok=false;try{ok=boot();}catch(e){}if(ok||++tries>200)clearInterval(t);},150);
})();
