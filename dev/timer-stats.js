// Time boxing, stage 3: the numbers (past results per action, the analysis card, the text for meetings).
// It reads records and never changes one. The only thing it can write is an action's standard time,
// and only when the "adopt" button is pressed. Nothing here is sent anywhere.
(function(){
'use strict';
var ID='kbs',LS='hibiki-kbs-range',LSP='hibiki-kbs-period',ODD=720;   /* 1回が12時間をこえる物は「異常値」として数に入れない */
var AIK={ai:1,aibiz:1,aiwork:1},SKIP={sleep:1,move:1,stay:1,drive:1};
var NIGHT_OK={spa:1,shower:1,bath:1,wc:1,sleep:1,nap:1,dreambook:1,diary:1,reflect:1,laundry:1,fold:1};
var PER=[[7,'7日'],[30,'30日'],[90,'90日'],[182,'半年'],[365,'1年'],[0,'全期間'],[-1,'期間を決める']];
var CSS='.kbs-now{font-size:12.5px;font-weight:800;color:#6a7080;margin:0 0 8px}'+
'.kbs-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.kbs-g.two{grid-template-columns:repeat(2,minmax(0,1fr))}'+
'.kbs-t{background:var(--card);border-radius:14px;padding:9px 8px;min-width:0;text-align:left}'+
'.kbs-t small{display:block;font-size:11px;font-weight:800;color:#6a7080;line-height:1.3;overflow-wrap:anywhere}'+
'.kbs-t b{display:block;font-size:15px;font-weight:800;color:var(--ink);line-height:1.35;margin-top:2px;overflow-wrap:anywhere}'+
'.kbs-t.ok b{color:#0a9a54}.kbs-t.no b{color:#c2410c}'+
'.kbs-h{font-size:12.5px;font-weight:800;color:#6a7080;margin:14px 0 6px;text-align:left}'+
'.kbs-n{font-size:11.5px;font-weight:700;color:#6a7080;line-height:1.55;margin:8px 0 0;text-align:left;overflow-wrap:anywhere}'+
'.kbs-e{font-size:13px;font-weight:700;color:#6a7080;background:var(--card);border-radius:14px;padding:12px 10px;line-height:1.6;text-align:left}'+
'.kbs-r{background:var(--card);border-radius:14px;padding:9px 10px;margin-top:4px;text-align:left}'+
'.kbs-r .a{display:flex;align-items:baseline;gap:8px}.kbs-r .n{flex:1;min-width:0;font-weight:800;font-size:14px;color:var(--ink);overflow-wrap:anywhere}'+
'.kbs-r .h{flex:0 0 auto;font-weight:800;font-size:13.5px;font-variant-numeric:tabular-nums;white-space:nowrap}.kbs-r .h.no{color:#c2410c}.kbs-r .h.ok{color:#0a9a54}'+
'.kbs-r small{display:block;font-size:11.5px;font-weight:700;color:#6a7080;line-height:1.5;overflow-wrap:anywhere}'+
'.kbs-b{display:flex;align-items:center;gap:6px;margin-top:4px}.kbs-b i{flex:0 0 34px;font-style:normal;font-size:10.5px;font-weight:800;color:#6a7080}'+
'.kbs-b span{display:block;height:8px;border-radius:4px;background:#b9c0cf;min-width:2px}.kbs-b span.ok{background:#12b76a}.kbs-b span.no{background:#f97316}'+
'.kbs-b em{flex:0 0 auto;font-style:normal;font-size:11px;font-weight:800;color:var(--ink);white-space:nowrap;font-variant-numeric:tabular-nums}'+
'.kbs-cp{display:block;width:100%;margin-top:14px;padding:13px 8px;border-radius:14px;background:#1f2a52;color:#fff;font:inherit;font-size:15px;font-weight:800;border:0}'+
'.kbs-p{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px;background:var(--card);border-radius:14px;padding:10px;margin-top:12px;text-align:left}'+
'.kbs-p .pt{flex:1 0 100%;font-size:13px;font-weight:800;color:var(--ink)}.kbs-p label{flex:1 1 130px;min-width:0;font-size:11.5px;font-weight:800;color:#6a7080}'+
'.kbs-p input{display:block;width:100%;min-width:0;box-sizing:border-box;margin-top:3px;font-size:16px;font-weight:700;padding:8px 6px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink)}'+
'.kbs-p .bk{flex:1 0 100%;padding:10px 8px;border-radius:12px;background:#eef0f5;font:inherit;font-size:13.5px;font-weight:800;color:var(--ink);border:0}'+
'.kbs-nm{font-size:15px;font-weight:800;color:var(--ink);text-align:center;margin:2px 0 8px;overflow-wrap:anywhere}'+
'.kbs-ch{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.kbs-ch button{flex:1 1 auto;min-height:38px;padding:6px 10px;border-radius:19px;border:0;background:#eef0f5;color:var(--ink);font:inherit;font-size:13px;font-weight:800;white-space:nowrap}'+
'.kbs-ch button.on{background:#1f2a52;color:#fff}'+
'.kbs-ad{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.kbs-ad button{flex:1 1 210px;min-width:0;min-height:48px;padding:8px 8px;border-radius:14px;border:0;background:#12b76a;color:#fff;font:inherit;font-size:14px;font-weight:800}'+
'.kbs-ad button.cur{background:#eef0f5;color:#6a7080}'+
'.kb-hs{flex:1 0 100%;min-height:34px;margin-top:2px;padding:5px 8px;border-radius:10px;border:0;background:#eef4ff;color:#1f3a8a;font:inherit;font-size:12px;font-weight:800;text-align:left;overflow-wrap:anywhere}';
function $id(i){return document.getElementById(i);}
function hm(m){m=Math.round(m||0);var s=m<0?'−':'';m=Math.abs(m);if(m<60)return s+m+'分';var h=Math.floor(m/60),r=m%60;return s+h+'時間'+(r?r+'分':'');}
function pc(a,b){return b?Math.round(a*100/b)+'%':'—';}
function kinds(x){return [x&&x.k].concat((x&&x.kx)||[]).filter(function(k,i,a){return k&&a.indexOf(k)===i;});}
function kd(id){var k=null;try{k=kindOf(id);}catch(e){}return k||{ic:'❓',lb:id};}
function nm(id){if(id==='pln')return '📅 予定から始めた記録';var k=kd(id);return (k.ic||'')+' '+(k.lb||id);}
function EN(){return (typeof state!=='undefined'&&state&&state.entries)||{};}
function std(id){try{return Number(kbxStd(id))||0;}catch(e){return 0;}}
function sms(d,s){var p=String(s||'').split(':'),t=new Date(d+'T00:00:00');t.setHours(Number(p[0])||0,Number(p[1])||0,0,0);return t.getTime();}
function dn(d){var p=d.split('-');return Math.round(Date.UTC(+p[0],+p[1]-1,+p[2])/86400000);}
function md(d){return Number(d.slice(5,7))+'/'+Number(d.slice(8,10));}

/* ---------- 1) 行動ごとの過去の実績 ---------- */
function fin(h,id){var L=h.list.slice().sort(function(a,b){return a-b;}),n=L.length,s=L.reduce(function(a,b){return a+b;},0),sd=std(id);
  h.n=n;h.sum=s;h.avg=n?Math.round(s/n):0;h.med=n?(n%2?L[(n-1)/2]:Math.round((L[n/2-1]+L[n/2])/2)):0;h.min=n?L[0]:0;h.max=n?L[n-1]:0;h.std=sd;h.over=sd?L.filter(function(v){return v>sd;}).length:0;return h;}
function blank(){return {list:[],open:0,unk:0,odd:0};}
function histAll(r){var H={},g=function(id){return H[id]||(H[id]=blank());},e=EN();
  var put=function(id,m){var h=g(id);if(!(m>0)){h.unk++;return;}if(m>ODD){h.odd++;return;}h.list.push(Math.round(m));};
  Object.keys(e).forEach(function(d){if(r&&(d<r.s||d>=r.e))return;var eo=e[d]||{};Object.keys(eo).forEach(function(q){var en=eo[q];if(!en||en.del)return;
    var running=!!(en.s&&!en.e&&!en.noT),whole=(en.s&&en.e&&!en.noT)?durMin(en.s,en.e,en.ed?1:0):0,seen={};
    (Array.isArray(en.acts)?en.acts:[]).forEach(function(a){if(!a||a.sk)return;kinds(a).forEach(function(id){if(SKIP[id]||seen[id])return;seen[id]=1;
      if(a.s&&a.e)return put(id,durMin(a.s,a.e,(a.ed||a.e<a.s)?1:0));
      if(Number(a.m)>0)return put(id,Number(a.m));
      if(running){g(id).open++;return;}
      var m=0;try{m=Number(actShareMin(en,a))||0;}catch(z){}
      put(id,m);});});
    kinds(en).forEach(function(id){if(SKIP[id]||seen[id])return;if(running){g(id).open++;return;}put(id,whole);});});});
  Object.keys(H).forEach(function(id){fin(H[id],id);});return H;}
function hist(id,r){return histAll(r)[id]||fin(blank(),id);}
function per(){try{var o=JSON.parse(localStorage.getItem(LSP)||'null');if(o&&typeof o.n==='number'&&PER.some(function(x){return x[0]===o.n;}))return o;}catch(e){}return {n:30};}
function perSet(o){try{localStorage.setItem(LSP,JSON.stringify(o));}catch(e){}}
function prange(p){var t=todayStr();if(p.n>0)return {s:addDays(t,-(p.n-1)),e:addDays(t,1)};if(p.n===-1&&p.s&&p.e&&p.s<=p.e)return {s:p.s,e:addDays(p.e,1)};if(p.n===-1)return {s:t,e:t};return null;}
function plabel(p){var x=PER.filter(function(q){return q[0]===p.n;})[0];if(p.n===-1)return (p.s&&p.e)?(p.s+'〜'+p.e):'期間';return x?x[1]:'';}
function rd5(v){return Math.max(5,Math.round(v/5)*5);}

var FROM='';
function sheetHist(id,from){if(from!=null)FROM=from;var p=per(),h=hist(id,prange(p)),sd=h.std,a5=rd5(h.avg),m5=rd5(h.med);
  var tile=function(lb,v,c){return '<div class="kbs-t'+(c?' '+c:'')+'"><small>'+lb+'</small><b>'+v+'</b></div>';};
  openSub('<div class="sh-time"><span>📊 過去の実績</span></div><div class="kbs-nm">'+esc(nm(id))+'</div>'+
    '<div class="kbs-ch" role="group" aria-label="集計する期間">'+PER.map(function(x){return '<button type="button" data-kbp="'+x[0]+'" class="'+(x[0]===p.n?'on':'')+'" aria-pressed="'+(x[0]===p.n)+'">'+x[1]+'</button>';}).join('')+'</div>'+
    (p.n===-1?'<div class="kbs-p" style="margin:0 0 10px"><label>から<input type="date" id="kbsS" value="'+esc(p.s||'')+'"></label><label>まで<input type="date" id="kbsE" value="'+esc(p.e||'')+'"></label></div>':'')+
    (h.n?'<div class="kbs-g">'+tile('🔢 回数',h.n+'回')+tile('➗ 平均',hm(h.avg))+tile('🎯 中央値',hm(h.med))+tile('⬇ 最短',hm(h.min))+tile('⬆ 最長',hm(h.max))+tile('∑ 累計',hm(h.sum))+'</div>'+
      '<div class="kbs-g two" style="margin-top:6px">'+tile('⏱ 今の標準時間',sd?hm(sd):'なし')+tile('📈 標準時間をこえた割合',sd?pc(h.over,h.n)+'（'+h.over+'/'+h.n+'回）':'—',sd&&h.over*2>h.n?'no':'')+'</div>'
      :'<div class="kbs-e">この期間に、時間の分かる記録がまだ無い。</div>')+
    '<div class="kbs-n" id="kbsCnt">数に入れた '+h.n+'件。入れていない：終わりの時刻なし '+h.open+'件・時間が分からない '+h.unk+'件・12時間をこえる '+h.odd+'件</div>'+
    (h.n?'<div class="kbs-n">平均も中央値も、勝手には入らない。下のボタンを押した時だけ、この行動の標準時間になる（5分きざみ・過去の記録は変わらない）。</div>'+
      '<div class="kbs-ad"><button type="button" data-kbad="'+a5+'"'+(a5===sd?' class="cur" disabled':'')+'>➗ 平均を採用（'+hm(a5)+'）</button><button type="button" data-kbad="'+m5+'"'+(m5===sd?' class="cur" disabled':'')+'>🎯 中央値を採用（'+hm(m5)+'）</button></div>':'')+
    '<div class="sh-btns" style="margin-top:12px"><button class="savebtn" id="kbsOwn" style="background:#eef0f5;color:#1a1c22;box-shadow:none">✏ 自分で決める</button><button class="savebtn" id="kbsBk">閉じる</button></div>',null);
  var S=$id('sheet2');
  S.querySelectorAll('[data-kbp]').forEach(function(b){b.onclick=function(){var n=Number(b.dataset.kbp),o=per();perSet(n===-1?{n:-1,s:o.s||addDays(todayStr(),-29),e:o.e||todayStr()}:{n:n,s:o.s,e:o.e});sheetHist(id);};});
  var s=$id('kbsS'),e=$id('kbsE'),set=function(){if(!s.value||!e.value)return;if(s.value>e.value){try{toast('「から」は「まで」より前の日にしてくれ');}catch(z){}return;}perSet({n:-1,s:s.value,e:e.value});sheetHist(id);};
  if(s)s.onchange=set;if(e)e.onchange=set;
  S.querySelectorAll('[data-kbad]').forEach(function(b){b.onclick=function(){var v=Number(b.dataset.kbad),o=(state.kinds||{})[id],prev=(o&&o.tbm!=null)?o.tbm:null;if(!(v>0))return;
    kindSet(id,{tbm:v});sheetHist(id);
    try{undoBar('⏱ '+nm(id)+' の標準時間を '+hm(v)+' にした',function(){kindSet(id,{tbm:prev});if($id('kbsCnt'))sheetHist(id);});}catch(z){}};});
  $id('kbsOwn').onclick=function(){try{kbxCfg();}catch(z){closeSub();}};
  $id('kbsBk').onclick=function(){if(FROM==='cfg'){try{kbxCfg();return;}catch(z){}}closeSub();};}

/* 標準時間の一覧（設定のシート）の各行に、過去30日の実績を1行で足す */
var HC=null,HCT=0;
function hint(id){var now=Date.now();if(!HC||now-HCT>4000){HC=histAll(prange({n:30}));HCT=now;}var h=HC[id];
  return '<button type="button" class="kb-hs" data-kbh="'+esc(id)+'">📊 '+((h&&h.n)?'30日の実績：平均 '+hm(h.avg)+'・中央値 '+hm(h.med)+'・'+h.n+'回':'過去の実績を見る（30日は 0回）')+'</button>';}

/* ---------- 2) タイマーの集計 ---------- */
function tstats(r){var B=(state&&state.tbox)||{},e=EN(),S={use:0,n:0,run:0,none:0,odd:0,plan:0,act:0,inT:0,ov:0,ovm:0,ext:0,extm:0,why:{},stop:0,carry:0,by:{},ans:{cut:0,c1:0,idea:0,todo:0,end:0,go:0},ansN:0,goWhy:{},pc1:0,pc0:0};
  Object.keys(B).forEach(function(id){var x=B[id];if(!x||x.st!=='kt'||x.del||!x.dd||x.dd<r.s||x.dd>=r.e||x.f==='gone')return;
    var en=(e[x.dd]||{})[x.rk];if(!en||en.del||!en.s)return;
    if(Array.isArray(x.w)&&S.ans[x.w[0]]!=null){S.ans[x.w[0]]++;S.ansN++;if(x.w[0]==='go'){var gw=String(x.w[1]||'理由なし');S.goWhy[gw]=(S.goWhy[gw]||0)+1;}}
    S.use++;var m=Math.round(Number(x.m)||0);if(!(m>0)){S.none++;return;}
    var a=sms(x.dd,en.s),act=-1;
    if(x.f&&x.ft)act=(x.ft-a)/60000;else if(en.e)act=durMin(en.s,en.e,en.ed?1:0);
    if(act<0){S.run++;return;}
    act=Math.round(act);if(act>ODD){S.odd++;return;}
    var X=Array.isArray(x.x)?x.x:[],xm=X.reduce(function(s,v){return s+(Number(v&&v[0])||0);},0),over=Math.max(0,act-m);
    var K=S.by[x.k]||(S.by[x.k]={n:0,plan:0,act:0,ov:0,ovm:0,ext:0,stop:0,carry:0});
    S.n++;K.n++;S.plan+=m;K.plan+=m;S.act+=act;K.act+=act;
    if(over>0){S.ov++;K.ov++;S.ovm+=over;K.ovm+=over;}else S.inT++;
    S.ext+=X.length;K.ext+=X.length;S.extm+=xm;X.forEach(function(v){var w=String((v&&v[1])||'理由なし');S.why[w]=(S.why[w]||0)+1;});
    if(x.f==='stop'){S.stop++;K.stop++;}if(x.f==='carry'){S.carry++;K.carry++;}});
  Object.keys(B).forEach(function(id){var x=B[id];if(!x||x.st!=='kn'||x.del||!x.dd||x.dd<r.s||x.dd>=r.e)return;if(x.pc===1)S.pc1++;else if(x.pc===0)S.pc0++;});
  return S;}
var ANS=[['cut','✂ 短縮'],['c1','📅 明日へ回す'],['idea','💡 アイデアに保存して終わる'],['todo','📝 明日のToDoに入れて終わる'],['end','⏹ 終了する'],['go','▶ 理由を付けて続ける']];
function ansText(T){return ANS.filter(function(a){return T.ans[a[0]];}).map(function(a){return a[1].replace(/^\S+\s/,'')+' '+T.ans[a[0]]+'回';}).join('・');}
function prevOf(r){var len=Math.max(1,dn(r.e)-dn(r.s));return {s:addDays(r.s,-len),e:r.s};}
function trend(a,an,b,bn){if(!an||!bn)return '';var x=Math.round(a*100/an),y=Math.round(b*100/bn);return y<x?'改善':(y>x?'悪化':'同じ');}

/* ---------- 3) 生活 ---------- */
function ncf(){var A={bed:'02:00',wake:'09:00'};try{A=alarmCfg();}catch(e){}var s=(state.kbx&&typeof state.kbx==='object')?state.kbx:{},ok=function(v,d){return /^\d\d:\d\d$/.test(String(v||''))?String(v):d;};
  return {wend:ok(s.wend,'23:30'),bed:A.bed,wake:A.wake,slp:Math.max(180,Math.min(720,Math.round(Number(s.slp))||420))};}
function nightAt(ms,C){var d=new Date(ms);if(d.getHours()<12)d=new Date(ms-86400000);var a=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  var at=function(v,next){return sms(a,v)+((next||v<'12:00')?86400000:0);};return {wend:at(C.wend),bed:at(C.bed),wake:at(C.wake,1)};}
function lap(a,z,s,e){return Math.max(0,Math.min(z,e)-Math.max(a,s))/60000;}
function life(r){var C=ncf(),t=todayStr(),L={C:C,days:0,rec:0,bedN:0,bedOk:0,wakeN:0,wakeOk:0,slpOk:0,short:0,tot:0,ai:0,aiN:0,late:{},lateSum:0},by={};
  try{by=sleepSessions();}catch(e){}
  for(var d=r.s,i=0;d<r.e&&d<=t&&i<800;d=addDays(d,1),i++){L.days++;var sd=null;try{sd=sleepDay(d,by);}catch(e){}if(!sd)continue;L.rec++;L.tot+=sd.total;
    if(sd.night){L.bedN++;if(!sd.lateMinutes)L.bedOk++;}
    if(sd.lastWake){L.wakeN++;if(sd.lastWake<=C.wake)L.wakeOk++;}
    if(sd.total>=C.slp)L.slpOk++;if(sd.total<=360)L.short++;}
  var e=EN();Object.keys(e).forEach(function(d){if(d<r.s||d>=r.e)return;var eo=e[d]||{};Object.keys(eo).forEach(function(q){var en=eo[q];if(!en||en.del||!en.s||!en.e||en.noT)return;
    var m=durMin(en.s,en.e,en.ed?1:0);if(!(m>0)||m>ODD)return;
    var a=sms(d,en.s),z=a+m*60000,N=nightAt(a,C),all=kinds(en);(Array.isArray(en.acts)?en.acts:[]).forEach(function(x){if(x&&!x.sk)kinds(x).forEach(function(k){if(all.indexOf(k)<0)all.push(k);});});
    if(all.indexOf('sleep')>=0)return;
    if(all.some(function(k){return AIK[k];})){var x=lap(a,z,N.wend,N.wake);if(x>0){L.ai+=x;L.aiN++;}}
    var lk=all.filter(function(k){return !NIGHT_OK[k]&&!SKIP[k];});if(!lk.length)return;
    var y=lap(a,z,N.bed,N.wake);if(y>0){L.lateSum+=y;lk.forEach(function(k){L.late[k]=(L.late[k]||0)+y/lk.length;});}});});
  L.ai=Math.round(L.ai);L.lateSum=Math.round(L.lateSum);Object.keys(L.late).forEach(function(k){L.late[k]=Math.round(L.late[k]);});return L;}

function all(r){var H=histAll(r),W=null;try{if(typeof mwStats==='function')W=mwStats(r);}catch(e){}
  var V=null;try{if(typeof window.kblRevStats==='function')V=window.kblRevStats(r);}catch(e){}
  return {r:r,T:tstats(r),P:tstats(prevOf(r)),L:life(r),H:H,W:W,V:V};}
function order(by,key){return Object.keys(by).sort(function(a,b){return (by[b][key]-by[a][key])||(by[b].n-by[a].n);});}
function unused(H){var out=[];try{kindList().forEach(function(x){if(!x||x.off||SKIP[x.id]||!(std(x.id)>0))return;var h=H[x.id];if(!h||(!h.n&&!h.open&&!h.unk))out.push(x.id);});}catch(e){}return out;}
function fitOf(H){var o=[];Object.keys(H).forEach(function(id){var h=H[id];if(!h.std||h.n<3)return;if(h.med>h.std*1.2)o.push([id,h,'短い']);else if(h.med<h.std*0.6)o.push([id,h,'長い']);});return o;}

/* ---------- 4) 会議用のテキスト（項目と数字だけ。日記の本文・場所・相手は入れない） ---------- */
function text(r){var A=all(r),T=A.T,P=A.P,L=A.L,H=A.H,o=[],len=dn(r.e)-dn(r.s);
  o.push('【HIBIKI タイムボクシング集計】'+r.s+' 〜 '+addDays(r.e,-1)+'（'+len+'日間）');
  o.push('');o.push('■ 基本');
  o.push('タイマー使用：'+T.use+'回（集計の対象 '+T.n+'・進行中 '+T.run+'・計らない '+T.none+'・12時間超 '+T.odd+'）');
  if(T.n){o.push('当初の予定：'+hm(T.plan)+'／実績：'+hm(T.act)+'／差：'+(T.act>=T.plan?'＋':'')+hm(T.act-T.plan));
    o.push('時間内の完了率：'+pc(T.inT,T.n)+'（'+T.inT+'/'+T.n+'）／超過率：'+pc(T.ov,T.n)+'（'+T.ov+'/'+T.n+'）／累計超過：'+hm(T.ovm));
    o.push('延長：'+T.ext+'回（合計 '+hm(T.extm)+'）／中断：'+T.stop+'回／繰り越し：'+T.carry+'回');
    var ws=Object.keys(T.why).sort(function(a,b){return T.why[b]-T.why[a];});if(ws.length)o.push('延長の理由：'+ws.map(function(w){return w+' '+T.why[w]+'回';}).join('・'));}
  o.push('');o.push('■ 何に時間を使いすぎたか（累計超過の多い順）');
  var ks=order(T.by,'ovm').filter(function(k){return T.by[k].ovm>0;});
  if(!ks.length)o.push('超過した行動はなし');
  ks.forEach(function(k){var b=T.by[k],p=P.by[k],tr=p?trend(p.ov,p.n,b.ov,b.n):'';o.push('・'+nm(k).trim()+'：'+b.n+'回・予定 '+hm(b.plan)+'・実績 '+hm(b.act)+'・超過 '+b.ov+'回（＋'+hm(b.ovm)+'）・延長 '+b.ext+'回'+(tr?'・前の期間より'+tr:''));});
  o.push('');o.push('■ 延長を繰り返している行動（延長の多い順）');
  var xs=order(T.by,'ext').filter(function(k){return T.by[k].ext>0;});o.push(xs.length?xs.map(function(k){return nm(k).trim()+' '+T.by[k].ext+'回';}).join('・'):'なし');
  o.push('');o.push('■ 何に時間を使えていないか（標準時間を決めているのに、この期間 0回）');
  var un=unused(H);o.push(un.length?un.map(function(k){return nm(k).trim();}).join('・'):'なし');
  o.push('');o.push('■ 就寝の遅れと重なっている行動（就寝目標 '+L.C.bed+' のあとまで続いた記録）');
  var lk=Object.keys(L.late).sort(function(a,b){return L.late[b]-L.late[a];}).filter(function(k){return L.late[k]>0;});
  o.push(lk.length?lk.map(function(k){return nm(k).trim()+' '+hm(L.late[k]);}).join('・')+'（合計 '+hm(L.lateSum)+'）':'なし');
  o.push('');o.push('■ AIの過集中・夜の知らせ');
  o.push('夜のAI（作業終了 '+L.C.wend+' 〜 起床）：'+hm(L.ai)+'（'+L.aiN+'回）／延長の理由「AIの過集中」：'+(T.why['AIの過集中']||0)+'回');
  o.push('夜の知らせへの答え：'+(T.ansN?ansText(T):'まだ無い')+(Object.keys(T.goWhy).length?'（続けた理由：'+Object.keys(T.goWhy).map(function(w){return w+' '+T.goWhy[w]+'回';}).join('・')+'）':''));
  o.push('PCを充電しながら使わない（22時の確認）：守った '+T.pc1+'日・使った '+T.pc0+'日');
  o.push('');o.push('■ 収益活動を優先できているか（時間だけ。売上とは別）');
  if(A.V){var V=A.V,R=V.R;o.push('目標 1日 '+V.C.goal+'分：達成 '+R.done+'/'+R.days+'日・途中 '+R.some+'日・なし '+R.none+'日・連続達成 '+R.streak+'日・合計 '+hm(R.sum));
    o.push('最初にやった仕事が収益活動だった日：'+(R.firstN?R.firstRev+'/'+R.firstN+'日':'記録なし')+'／今日：'+V.today.min+'/'+V.today.goal+'分（達成率 '+V.today.rate+'%）');}
  else o.push('まだ集計していない');
  o.push('');o.push('■ 前の期間（'+prevOf(r).s+' 〜 '+addDays(r.s,-1)+'）との比較');
  if(T.n&&P.n){o.push('超過率：'+pc(P.ov,P.n)+' → '+pc(T.ov,T.n)+'（'+trend(P.ov,P.n,T.ov,T.n)+'）／累計超過：'+hm(P.ovm)+' → '+hm(T.ovm)+'／延長：'+P.ext+'回 → '+T.ext+'回');
    o.push('確保できた時間（前の期間の累計超過 − 今の期間の累計超過）：'+(P.ovm-T.ovm>=0?'＋':'')+hm(P.ovm-T.ovm));}
  else o.push('まだ比べられない（どちらかの期間にタイマーの記録が無い）');
  o.push('');o.push('■ 標準時間は現実的か（3回以上ある行動・中央値と比べる）');
  var ft=fitOf(H);o.push(ft.length?ft.map(function(x){return nm(x[0]).trim()+'：標準 '+hm(x[1].std)+'／中央値 '+hm(x[1].med)+'（'+x[1].n+'回・標準が'+x[2]+'かも）';}).join('\n'):'大きくずれている行動はなし');
  o.push('');o.push('■ 生活（睡眠の記録がある日 '+L.rec+'/'+L.days+'日）');
  o.push('就寝目標 '+L.C.bed+'：'+(L.bedN?L.bedOk+'/'+L.bedN+'日（'+pc(L.bedOk,L.bedN)+'）':'記録なし')+'／起床目標 '+L.C.wake+'：'+(L.wakeN?L.wakeOk+'/'+L.wakeN+'日（'+pc(L.wakeOk,L.wakeN)+'）':'記録なし'));
  o.push('目標の睡眠 '+hm(L.C.slp)+'：'+(L.rec?L.slpOk+'/'+L.rec+'日（'+pc(L.slpOk,L.rec)+'）・平均 '+hm(L.tot/L.rec)+'・6時間以下 '+L.short+'日':'記録なし'));
  o.push('夜のAI（作業終了 '+L.C.wend+' 〜 起床）：'+hm(L.ai)+'（'+L.aiN+'回）');
  var nap=H.nap,db=H.dreambook;o.push('仮眠：'+((nap&&nap.n)?hm(nap.sum)+'（'+nap.n+'回）':'記録なし')+'／熊谷手帳：'+((db&&db.n)?hm(db.sum)+'（'+db.n+'回）':'記録なし'));
  if(A.W)o.push('移動待機：'+(A.W.count?hm(A.W.total)+'（'+A.W.count+'回）・活用 '+A.W.rate+'%':'記録なし'));
  o.push('');o.push('数え方：対象＝標準時間つきで終わった記録。完了率＝予定の時間内に終わった件数÷対象。超過率＝予定をこえた件数÷対象。延長しても「当初の予定」は変えずに比べる。');
  var out=o.join('\n');try{if(typeof window.kbrText==='function')out+='\n\n'+window.kbrText(r);}catch(e){}return out;}   /* c50.72：収益ランクの配分の行を続ける */
function copy(t){var done=function(){try{toast('📋 コピーした（AIとの会議に貼れる）');}catch(e){}},old=function(){try{var a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();done();}catch(e){try{toast('コピーできなかった');}catch(z){}}};
  try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,old);return;}}catch(e){}old();}

/* ---------- 5) 分析ページのカード ---------- */
function custom(){try{var o=JSON.parse(localStorage.getItem(LS)||'null');if(o&&o.s&&o.e&&o.s<=o.e)return o;}catch(e){}return null;}
function label(c){if(c)return c.s.slice(0,4)+'年 '+md(c.s)+' 〜 '+md(c.e)+'（指定した期間）';try{return anaLabel(anaUnit,anaRange(anaUnit,anaBase))+'（この画面の期間）';}catch(e){return '';}}
function rangeNow(){var c=custom();return c?{s:c.s,e:addDays(c.e,1)}:anaRange(anaUnit,anaBase);}
function tile(lb,v,c){return '<div class="kbs-t'+(c?' '+c:'')+'"><small>'+lb+'</small><b>'+v+'</b></div>';}
function body(){var c=custom(),r=rangeNow(),A=all(r),T=A.T,P=A.P,L=A.L,H=A.H,h='<div class="kbs-now">📆 '+esc(label(c))+'</div>';
  if(!T.use)h+='<div class="kbs-e">この期間にタイマーが動いた記録はまだ無い。標準時間のある行動ボタンを押して記録を始めると、ここに数字が出る。</div>';
  else{
    h+='<div class="kbs-g">'+tile('⏱ タイマー使用',T.use+'回')+tile('🎯 当初の予定',T.n?hm(T.plan):'—')+tile('⌛ 実績',T.n?hm(T.act):'—')+
      tile('± 予定との差',T.n?((T.act>=T.plan?'＋':'')+hm(T.act-T.plan)):'—',T.n?(T.act>T.plan?'no':'ok'):'')+tile('✅ 時間内の完了率',T.n?pc(T.inT,T.n):'—',T.n?'ok':'')+tile('⚠ 超過率',T.n?pc(T.ov,T.n):'—',T.ov?'no':'')+
      tile('➕ 累計超過',T.n?hm(T.ovm):'—',T.ovm?'no':'')+tile('＋ 延長',T.ext+'回')+tile('⏸ 中断',T.stop+'回')+tile('📅 繰り越し',T.carry+'回')+'</div>'+
      '<div class="kbs-n">数え方：対象 '+T.n+'件＝標準時間つきで終わった記録（進行中 '+T.run+'・計らない '+T.none+'・12時間超 '+T.odd+' は入れていない）。完了率＝時間内に終わった件数÷対象（'+T.inT+'/'+T.n+'）。超過率＝予定をこえた件数÷対象（'+T.ov+'/'+T.n+'）。延長しても当初の予定で比べる。</div>';
    var ws=Object.keys(T.why).sort(function(a,b){return T.why[b]-T.why[a];});
    if(ws.length)h+='<div class="kbs-h">＋ 延長の理由</div>'+ws.map(function(w){return '<div class="kbs-r"><div class="a"><span class="n">'+esc(w)+'</span><span class="h">'+T.why[w]+'回</span></div></div>';}).join('');
    var ks=order(T.by,'ovm'),mx=1;ks.forEach(function(k){mx=Math.max(mx,T.by[k].plan,T.by[k].act);});
    if(ks.length)h+='<div class="kbs-h">📊 行動別（累計超過の多い順・上の棒＝予定／下の棒＝実績）</div>'+ks.map(function(k){var b=T.by[k],p=P.by[k],tr=p?trend(p.ov,p.n,b.ov,b.n):'',hh=H[k];
      return '<div class="kbs-r" data-kbk="'+esc(k)+'"><div class="a"><span class="n">'+esc(nm(k))+'</span><span class="h '+(b.ovm?'no':'ok')+'">'+(b.ovm?'超過 ＋'+hm(b.ovm):'時間内')+'</span></div>'+
        '<small>'+b.n+'回・超過 '+b.ov+'回・延長 '+b.ext+'回'+(b.stop?'・中断 '+b.stop+'回':'')+(b.carry?'・繰り越し '+b.carry+'回':'')+(tr?'・前の期間より'+tr+'（超過率 '+pc(p.ov,p.n)+'→'+pc(b.ov,b.n)+'）':'')+'</small>'+
        '<div class="kbs-b"><i>予定</i><span style="flex:0 0 '+Math.max(1,Math.round(b.plan*62/mx))+'%"></span><em>'+hm(b.plan)+'</em></div>'+
        '<div class="kbs-b"><i>実績</i><span class="'+(b.act>b.plan?'no':'ok')+'" style="flex:0 0 '+Math.max(1,Math.round(b.act*62/mx))+'%"></span><em>'+hm(b.act)+'</em></div>'+
        ((hh&&hh.n&&hh.std)?'<small>標準 '+hm(hh.std)+'／この期間の中央値 '+hm(hh.med)+'（'+hh.n+'回）</small>':'')+'</div>';}).join('');
    h+='<div class="kbs-h">↔ 前の期間との比較（同じ長さのひとつ前）</div>'+((T.n&&P.n)?'<div class="kbs-g">'+tile('⚠ 超過率',pc(P.ov,P.n)+' → '+pc(T.ov,T.n),T.ov*P.n<=P.ov*T.n?'ok':'no')+tile('➕ 累計超過',hm(P.ovm)+' → '+hm(T.ovm),T.ovm<=P.ovm?'ok':'no')+tile('🕊 確保できた時間',(P.ovm-T.ovm>=0?'＋':'')+hm(P.ovm-T.ovm),P.ovm-T.ovm>=0?'ok':'no')+'</div>':'<div class="kbs-e">まだ比べられない（どちらかの期間にタイマーの記録が無い）</div>');
  }
  h+='<div class="kbs-h">🌙 生活（睡眠の記録がある日 '+L.rec+'/'+L.days+'日）</div><div class="kbs-g">'+
    tile('🛏 就寝目標 '+esc(L.C.bed)+' の達成',L.bedN?pc(L.bedOk,L.bedN)+'（'+L.bedOk+'/'+L.bedN+'日）':'記録なし')+tile('🌞 起床目標 '+esc(L.C.wake)+' の達成',L.wakeN?pc(L.wakeOk,L.wakeN)+'（'+L.wakeOk+'/'+L.wakeN+'日）':'記録なし')+tile('😴 目標の睡眠 '+hm(L.C.slp)+' の達成',L.rec?pc(L.slpOk,L.rec)+'（'+L.slpOk+'/'+L.rec+'日）':'記録なし')+
    tile('😵 6時間以下の日',L.rec?L.short+'日':'記録なし',L.short?'no':'')+tile('🤖 夜のAI（'+esc(L.C.wend)+'〜起床）',hm(L.ai)+'（'+L.aiN+'回）',L.ai?'no':'')+tile('💤 仮眠',(H.nap&&H.nap.n)?hm(H.nap.sum)+'（'+H.nap.n+'回）':'記録なし')+
    tile('📓 熊谷手帳',(H.dreambook&&H.dreambook.n)?hm(H.dreambook.sum)+'（'+H.dreambook.n+'回）':'記録なし')+(A.W?tile('⏳ 移動待機の活用',A.W.count?A.W.rate+'%（'+hm(A.W.total)+'）':'記録なし'):'')+'</div>';
  if(A.V){var V=A.V,R=V.R,x=V.today;h+='<div class="kbs-h">💰 収益活動（1日の目標 '+V.C.goal+'分・時間だけ。売上とは別）</div><div class="kbs-g" data-kbs-rev>'+tile('⌛ 今日の実績',x.min+'/'+x.goal+'分',x.done?'ok':'')+tile('⏳ 今日の残り',x.left+'分',x.left?'no':'ok')+tile('📈 今日の達成率',x.rate+'%',x.done?'ok':'')+
    tile('✅ 期間の達成',R.done+'/'+R.days+'日',R.done?'ok':'')+tile('🔥 連続達成',R.streak+'日')+tile('🥇 最初の仕事が収益活動',R.firstN?R.firstRev+'/'+R.firstN+'日':'記録なし')+'</div>'+
    '<div class="kbs-n">'+(x.first?'今日、最初にやった仕事：'+esc(x.first.s+' '+nm(x.first.k))+(x.first.rev?'（収益活動 ✓）':'（収益活動ではない）'):'今日、仕事の記録はまだ無い')+'。どの行動を数えるかは ⚙設定 →「収益活動」。</div>';}
  if(T.ansN||T.pc1||T.pc0)h+='<div class="kbs-h">🌙 夜の知らせにどう答えたか</div>'+ANS.filter(function(a){return T.ans[a[0]];}).map(function(a){return '<div class="kbs-r" data-kbans="'+a[0]+'"><div class="a"><span class="n">'+esc(a[1])+'</span><span class="h">'+T.ans[a[0]]+'回</span></div>'+((a[0]==='go'&&Object.keys(T.goWhy).length)?'<small>'+esc(Object.keys(T.goWhy).map(function(w){return w+' '+T.goWhy[w]+'回';}).join('・'))+'</small>':'')+'</div>';}).join('')+
    ((T.pc1||T.pc0)?'<div class="kbs-r" data-kbans="pc"><div class="a"><span class="n">🔌 PCを充電しながら使わない</span><span class="h '+(T.pc0?'no':'ok')+'">守った '+T.pc1+'日・使った '+T.pc0+'日</span></div></div>':'');
  var lk=Object.keys(L.late).sort(function(a,b){return L.late[b]-L.late[a];}).filter(function(k){return L.late[k]>0;});
  if(lk.length)h+='<div class="kbs-h">🦉 就寝目標 '+esc(L.C.bed)+' のあとまで続いた行動</div>'+lk.slice(0,8).map(function(k){return '<div class="kbs-r"><div class="a"><span class="n">'+esc(nm(k))+'</span><span class="h no">'+hm(L.late[k])+'</span></div></div>';}).join('');
  h+='<button type="button" class="kbs-cp" data-kbs-cp>📋 会議用にコピー（項目と数字だけ）</button><div class="kbs-n">コピーするのは集計の数字と行動の名前だけ。日記の本文・場所・相手は入らない。どこにも自動では送らない。</div>';
  h+='<div class="kbs-p"><div class="pt">📅 期間を指定して見る</div><label>から<input type="date" data-kbs-s value="'+(c?esc(c.s):'')+'"></label><label>まで<input type="date" data-kbs-e value="'+(c?esc(c.e):'')+'"></label>'+(c?'<button type="button" class="bk" data-kbs-x>↩︎ この画面の期間に戻す</button>':'')+'</div>';
  return h;}
function isOpen(){try{return anaOpenGet()[ID]!==0;}catch(e){return true;}}
function draw(){if(typeof pageMode==='undefined'||pageMode!=='ana')return;var pb=document.querySelector('#page .page-body');if(!pb)return;
  var old=pb.querySelector('.kbs-sec'),sec=document.createElement('div');sec.className='an-sec kbs-sec'+(isOpen()?' open':'');
  sec.innerHTML='<button class="an-sh" type="button" data-kbs-as><span class="an-ar">▸</span>⏱ タイムボクシング（予定の時間と実績）</button>'+(isOpen()?'<div class="an-sb">'+body()+'</div>':'');
  if(old&&old.parentNode)old.parentNode.replaceChild(sec,old);
  else{var mw=pb.querySelector('.mw-sec'),first=null,ch=pb.children;   /* 移動待機のカードがあれば、そのすぐ下に置く（今ある並びを変えない） */
    if(mw&&mw.parentNode){mw.parentNode.insertBefore(sec,mw.nextSibling);}
    else{for(var i=0;i<ch.length;i++)if(ch[i].classList.contains('an-sec')){first=ch[i];break;}if(first)pb.insertBefore(sec,first);else pb.appendChild(sec);}}
  sec.querySelector('[data-kbs-as]').onclick=function(){var o=Object.assign({},anaOpenGet());o[ID]=isOpen()?0:1;anaOpenSet(o);draw();};
  var s=sec.querySelector('[data-kbs-s]'),e=sec.querySelector('[data-kbs-e]'),x=sec.querySelector('[data-kbs-x]'),cp=sec.querySelector('[data-kbs-cp]');
  var set=function(){if(!s.value||!e.value)return;if(s.value>e.value){try{toast('「から」は「まで」より前の日にしてくれ');}catch(z){}return;}try{localStorage.setItem(LS,JSON.stringify({s:s.value,e:e.value}));}catch(z){}draw();};
  if(s)s.onchange=set;if(e)e.onchange=set;if(x)x.onclick=function(){try{localStorage.removeItem(LS);}catch(z){}draw();};
  if(cp)cp.onclick=function(){copy(text(rangeNow()));};}

window.kbsHistAll=histAll;window.kbsHist=hist;window.kbsStats=all;window.kbsText=text;window.kbsSheet=sheetHist;window.kbsHint=hint;
function setup(){if(typeof renderAnaPage!=='function'||typeof anaOpenGet!=='function'||typeof durMin!=='function')return false;
  var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  var orig=window.renderAnaPage;window.renderAnaPage=function(){var r=orig.apply(this,arguments);try{draw();}catch(e){}return r;};return true;}
var tries=0,t=setInterval(function(){if(setup()||++tries>200)clearInterval(t);},150);
})();
