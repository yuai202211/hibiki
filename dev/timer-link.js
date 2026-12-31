// Time boxing, stage 4: the links.
//  1) timer alerts go into the app's existing "rings even when closed" plan (10 and 5 minutes before, at the end, repeats after it)
//  2) a short sound while the app is open
//  3) earning activity: which actions count, today's minutes against the goal, days reached
//  4) start from a plan row or a to-do card with one tap (the plan's minutes / the to-do length become the limit)
// Settings live beside the night times in state.kbx (n = alerts, rv = earning). Existing records are never changed here.
(function(){
'use strict';
var REV0=['b_sell','nb_pitch','nb_test','c_list','c_buy','c_sell','c_cust','c_inq','c_dig','c_mkfind','c_mkdm','c_mkpost','sns_xp','sns_xd','sns_ip','sns_id','mk_blog','mk_video','mk_lp','mk_ads','mk_gmap','mk_reply'];
var WORKG={A:1,D:1,V:1,B:1,P:1,Y:1,L:1},RE=[5,10,15,30],GOAL=[30,45,60,90,120],ODD=720;
var CSS='.kl-go{font-weight:800}.chip.kl-go{background:#0bc167;color:#fff;border-color:#0bc167}.tf-link.kl-go{color:#0a7f48;font-weight:800}.tf-link.kl-go.on{color:#6a7080}'+
'.kl-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.kl-t{background:var(--card);border-radius:14px;padding:9px 6px;min-width:0;text-align:left}'+
'.kl-t small{display:block;font-size:11px;font-weight:800;color:#6a7080;line-height:1.3;overflow-wrap:anywhere}.kl-t b{display:block;font-size:15px;font-weight:800;color:var(--ink);line-height:1.35;margin-top:2px;overflow-wrap:anywhere}'+
'.kl-t.ok b{color:#0a9a54}.kl-t.no b{color:#c2410c}'+
'.kl-n{font-size:11.5px;font-weight:700;color:#6a7080;line-height:1.55;margin:8px 0 0;text-align:left;overflow-wrap:anywhere}'+
'.kl-l{font-size:13px;font-weight:800;color:var(--ink);background:var(--card);border-radius:14px;padding:9px 10px;margin-top:6px;text-align:left;line-height:1.5;overflow-wrap:anywhere}'+
'.kl-h{font-size:12.5px;font-weight:800;color:#6a7080;margin:14px 0 6px;text-align:left}'+
'.kl-box{border-radius:12px;box-shadow:inset 0 0 0 1px var(--line);overflow:hidden;flex:0 0 auto}.kl-g,.kl-l,.kl-n,.kl-h,.kl-btn{flex:0 0 auto}'+
'.kl-box .kl-sw{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;box-sizing:border-box;padding:9px 10px;border:0;border-top:1px solid var(--line);background:transparent;font:inherit;font-size:13.5px;font-weight:800;color:var(--ink);text-align:left;min-height:46px}'+
'.kl-box .kl-sw .tl{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;line-height:1.4}.kl-box .kl-sw .trk{flex:0 0 auto}'+
'.kl-box>.kl-sw:first-child,.kl-box>.kl-row:first-child{border-top:0}.kl-box .kl-sw>*:first-child{flex:1;min-width:0;overflow-wrap:anywhere}'+
'.kl-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-top:1px solid var(--line);font-size:13.5px;font-weight:800;color:var(--ink);text-align:left}'+
'.kl-row>span{flex:1;min-width:0;overflow-wrap:anywhere}.kl-row select{flex:0 0 auto;font:inherit;font-size:16px;padding:4px 6px;border-radius:8px;border:1px solid var(--line);background:#fff}'+
'.kl-list{max-height:30dvh;overflow-y:auto}.kl-ct{font-size:12px;font-weight:800;color:#5b6475;padding:8px 10px 4px;text-align:left;background:#f6f7fb;border-top:1px solid var(--line)}'+
'.kl-btn{display:block;width:100%;box-sizing:border-box;margin-top:8px;min-height:44px;padding:8px;border-radius:12px;border:0;background:#eef0f5;color:var(--ink);font:inherit;font-size:13.5px;font-weight:800}'+
'.kb-mini.kb-rev{flex-wrap:wrap;gap:2px 10px;box-shadow:inset 4px 0 0 #f59e0b}.kb-mini.kb-rev .kb-op{margin-left:auto}';
function $id(i){return document.getElementById(i);}
function K(){return (typeof state!=='undefined'&&state&&state.kbx&&typeof state.kbx==='object')?state.kbx:{};}
function nts(o){return Math.max(Date.now(),(Number(o&&o.ts)||0)+1);}
function save(p){mutate(function(){var o=K();state.kbx=Object.assign({},o,p,{ts:nts(o)});});}
function kinds(x){return [x&&x.k].concat((x&&x.kx)||[]).filter(function(k,i,a){return k&&a.indexOf(k)===i;});}
function kd(id){var k=null;try{k=kindOf(id);}catch(e){}return k||{ic:'❓',lb:id};}
function nm(id){var k=kd(id);return (k.ic||'')+' '+(k.lb||id);}
function hm(ms){var t=new Date(ms);return pad(t.getHours())+':'+pad(t.getMinutes());}
function sms(d,s){var p=String(s||'').split(':'),t=new Date(d+'T00:00:00');t.setHours(Number(p[0])||0,Number(p[1])||0,0,0);return t.getTime();}
function sw(id,on,lb,attrs){return iosSw(id,on?1:0,lb,attrs||'','kl-sw');}
function flip(b){var on=!b.classList.contains('on');b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false');return on;}

/* ---------- 1) 知らせの設定と、閉じていても鳴る予定 ---------- */
function ncf(){var n=K().n||{};return {off:n.off?1:0,snd:n.snd===0?0:1};}   /* 知らせは予定の時刻に1回だけ（c50.67）。前の版の p10・p5・re は保存されていても使わない */
function nset(p){save({n:Object.assign({},K().n||{},p)});try{if(typeof ntfReplan==='function')ntfReplan(false);}catch(e){}}
function rows(now){var C=ncf(),out=[];if(C.off)return out;var drv=false;try{drv=!!((typeof openMove==='function'&&openMove())||(typeof openInCar==='function'&&openInCar()));}catch(e){}
  var L=[];try{L=kbxList();}catch(e){}
  if(!drv)L.forEach(function(T){var n=String(T.nm||nm(T.k)).trim(),z=T.z,tg='kbt|'+T.id+'|'+Math.round(z/60000)+'|',tot=T.m+T.ext;
    if(T.rec&&T.rec.dc)out.push([tg+'end',z,'⏰ 判断の時間です','決断・保留・返答待ち・やらない から1つ押す']);   /* 意思決定タイマー（c50.71） */
    else out.push([tg+'end',z,'⏰ '+n+' 予定の時間','✓ 完了 か ▶ 次へ を押す']);});
  var A=null;try{A=(typeof window.kbhAskAt==='function')?window.kbhAskAt():null;}catch(e){}   /* 着いて5分、何も記録が無い時に1回聞く（c50.70） */
  if(A&&!drv)out.push(['kba|'+A.k+'|ask',A.at,'⏱ タイムボクシングを設定する？','着いて5分。開いて「✓ はい」を押すと並べられる']);
  try{((typeof window.kbhPrepAt==='function')?window.kbhPrepAt(now):[]).forEach(function(P){out.push(['kbp|'+P.d+'|21',P.at,'🌙 翌日準備の時間（21:00〜21:15）','手帳・反省・明日の予定・最重要3つ・稼ぐ行動・代替案・タイムボクシング']);});}catch(e){}   /* 毎日21時（c50.71） */
  var N=null,sl=null;try{N=kbxNight(now);}catch(e){}try{sl=openSleep();}catch(e){}
  if(N&&!sl){out.push(['kbn|'+N.a+'|w30',N.wend-1800000,'✋ あと30分で作業終了（'+N.C.wend+'）','新しい作業・AIへの新しい指示はここまで']);out.push(['kbn|'+N.a+'|w0',N.wend,'✋ 作業終了の時刻（'+N.C.wend+'）','続きは明日の自分に渡す']);}
  return out;}
function wrapPlan(){if(typeof window.ntfPlan!=='function'||window.ntfPlan.kbl)return;var orig=window.ntfPlan;
  var f=function(){var R=orig.apply(this,arguments)||[];try{var now=Date.now(),lo=now-180000,hi=now+36*3600000;
    rows(now).forEach(function(x){if(x[1]<lo||x[1]>hi)return;R.push({tag:String(x[0]).slice(0,80),fire_at:new Date(x[1]),title:Array.from(String(x[2])).slice(0,40).join(''),body:Array.from(String(x[3]||'')).slice(0,60).join('')});});
    R.sort(function(a,b){return a.fire_at-b.fire_at;});R=R.slice(0,100);}catch(e){}return R;};
  f.kbl=1;window.ntfPlan=f;}

/* ---------- 2) 音（アプリを開いている間だけ。最初に画面へ触れた時に鳴らせるようにする） ---------- */
var AC=null,BEEPS=0;
function arm(){try{if(!ncf().snd)return;if(!AC){var C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C();}if(AC.state==='suspended')AC.resume();}catch(e){}}
function beep(ph,force){BEEPS++;try{if((!force&&!ncf().snd)||!AC||AC.state!=='running')return false;var n=ph==='r'?3:(ph==='o'?2:1),t=AC.currentTime+0.02;
  for(var i=0;i<n;i++){var o=AC.createOscillator(),g=AC.createGain(),a=t+i*0.3;o.type='sine';o.frequency.value=ph==='r'?880:660;g.gain.setValueAtTime(0.0001,a);g.gain.exponentialRampToValueAtTime(0.25,a+0.02);g.gain.exponentialRampToValueAtTime(0.0001,a+0.24);o.connect(g);g.connect(AC.destination);o.start(a);o.stop(a+0.26);}
  return true;}catch(e){return false;}}
function pushOn(){try{return !!(typeof ntfCfg==='function'&&ntfCfg().en);}catch(e){return false;}}
function sheetNtf(){var C=ncf(),po=pushOn();
  openSub('<div class="sh-time"><span>🔔 時間の知らせ</span></div><div class="sh-note" style="text-align:left">タイマーの予定の時間に、1回だけ知らせる。運転中は鳴らさない。押すとすぐ変わる。</div>'+
    '<div class="kl-box">'+sw('klOn',!C.off,'<b>🔔 知らせを出す</b>')+
    sw('klSnd',C.snd,'<span>🔊 音を鳴らす（開いている時）</span>')+'</div>'+
    '<button type="button" class="kl-btn" id="klTry">🔊 音を試す</button>'+
    '<div class="kl-l" id="klPush">📱 閉じていても鳴らす（スマホの通知）：今は '+(po?'ON':'OFF')+'</div>'+(typeof openNtfSheet==='function'?'<button type="button" class="kl-btn" id="klPushGo">🔔 通知の設定を開く</button>':'')+
    '<div class="kl-n">閉じていても届くのは、通知が ON で、ログインしている時。iPhone はホーム画面に置いたアプリだけに届く。届いた時の音は iPhone の通知音で、アプリからは変えられない。</div>'+
    '<div class="sh-btns" style="margin-top:12px"><button class="savebtn" id="klNo">閉じる</button></div>',null);
  var b=function(id,key,inv){var el=$id(id);el.onclick=function(){var on=flip(el),p={};p[key]=inv?(on?0:1):(on?1:0);nset(p);if(key==='snd'&&on)arm();};};
  b('klOn','off',true);b('klSnd','snd');
  $id('klTry').onclick=function(){try{if(!AC){var C2=window.AudioContext||window.webkitAudioContext;if(C2)AC=new C2();}if(AC&&AC.state==='suspended')AC.resume();}catch(e){}setTimeout(function(){if(!beep('r',true)){try{toast('この端末では音を出せなかった');}catch(e){}}},120);};
  var pg=$id('klPushGo');if(pg)pg.onclick=function(){closeSub();try{openNtfSheet();}catch(e){}};
  $id('klNo').onclick=function(){closeSub();try{kbxPaint();}catch(e){}};}

/* ---------- 3) 収益活動（数えるのは時間だけ。売上とは別） ---------- */
function rcf(){var r=K().rv||{};return {goal:GOAL.indexOf(Number(r.goal))>=0?Number(r.goal):60,warn:r.warn?1:0,on:(r.on&&typeof r.on==='object')?r.on:{}};}
function rset(p){save({rv:Object.assign({},K().rv||{},p)});}
function isRev(id,C){var v=(C||rcf()).on[id];if(v===1)return true;if(v===0)return false;return REV0.indexOf(id)>=0;}
function today(){try{return bizDay();}catch(e){return todayStr();}}
function revDay(d,C,now){C=C||rcf();now=now||Date.now();var eo=(state.entries||{})[d]||{},min=0,first=null,T=todayStr(),Y=addDays(T,-1);
  Object.keys(eo).forEach(function(q){var en=eo[q];if(!en||en.del||!en.s||en.noT||en.mv)return;
    var whole=0;if(en.e)whole=durMin(en.s,en.e,en.ed?1:0);else if(d===T||d===Y)whole=Math.max(0,Math.round((now-sms(d,en.s))/60000));
    if(whole>ODD)return;
    var ek=kinds(en),A=(Array.isArray(en.acts)?en.acts:[]).filter(function(a){return a&&!a.sk;}),all=ek.slice();A.forEach(function(a){kinds(a).forEach(function(k){if(all.indexOf(k)<0)all.push(k);});});
    var m=0;
    if(ek.some(function(k){return isRev(k,C);}))m=whole;
    else{A.forEach(function(a){if(!kinds(a).some(function(k){return isRev(k,C);}))return;var am=0;if(a.s&&a.e)am=durMin(a.s,a.e,(a.ed||a.e<a.s)?1:0);else if(Number(a.m)>0)am=Number(a.m);else{try{am=Number(actShareMin(en,a))||0;}catch(e){}}m+=am;});m=Math.min(m,whole);}
    min+=m;
    var wk=all.filter(function(k){return WORKG[kd(k).g];});
    if(wk.length&&(!first||en.s<first.s))first={s:en.s,k:wk[0],rev:all.some(function(k){return isRev(k,C);})};});
  min=Math.round(min);return {d:d,min:min,goal:C.goal,left:Math.max(0,C.goal-min),rate:Math.round(min*100/C.goal),done:min>=C.goal,first:first};}
function revRange(r,C){C=C||rcf();var t=todayStr(),o={days:0,done:0,some:0,none:0,sum:0,streak:0,firstN:0,firstRev:0};
  for(var d=r.s,i=0;d<r.e&&d<=t&&i<800;d=addDays(d,1),i++){var x=revDay(d,C);o.days++;o.sum+=x.min;if(x.done)o.done++;else if(x.min>0)o.some++;else o.none++;if(x.first){o.firstN++;if(x.first.rev)o.firstRev++;}}
  var s=today();if(!revDay(s,C).done)s=addDays(s,-1);var n=0;while(n<400&&revDay(s,C).done){n++;s=addDays(s,-1);}o.streak=n;return o;}
function revAll(r){var C=rcf();return {C:C,today:revDay(today(),C),R:revRange(r,C)};}
function revRow(now){try{var C=rcf();if(!C.warn)return '';var x=revDay(today(),C,now);if(x.done||!x.first)return '';
  return '<button type="button" class="kb-row kb-mini kb-rev" data-kbz="rev"><span class="kb-nn">💰 収益活動 '+x.min+'/'+x.goal+'分</span><span class="kb-nn">あと '+x.left+'分</span><span class="kb-op">▼ 開く</span></button>';}catch(e){return '';}}
function sheetRev(){var y=0;var draw=function(){var C=rcf(),t=today(),x=revDay(t,C),R=revRange({s:addDays(todayStr(),-29),e:addDays(todayStr(),1)},C),K2=[];
    try{K2=kindList().filter(function(k){return k&&!k.off&&WORKG[k.g];});}catch(e){}
    var on=K2.filter(function(k){return isRev(k.id,C);}),off=K2.filter(function(k){return !isRev(k.id,C);});
    var row=function(k){return sw('klR_'+k.id,isRev(k.id,C),'<span>'+esc((k.ic||'')+' '+(k.lb||k.id))+'</span>','data-klr="'+esc(k.id)+'"');};
    var tile=function(lb,v,c){return '<div class="kl-t'+(c?' '+c:'')+'"><small>'+lb+'</small><b>'+v+'</b></div>';};
    openSub('<div class="sh-time"><span>💰 収益活動（仕事の最初の'+C.goal+'分）</span></div>'+
      '<div class="kl-g" id="klToday">'+tile('🎯 目標',C.goal+'分')+tile('⌛ 実績',x.min+'分',x.done?'ok':'')+tile('⏳ 残り',x.left+'分',x.left?'no':'ok')+tile('📈 達成率',x.rate+'%',x.done?'ok':'')+'</div>'+
      '<div class="kl-l" id="klFirst">🥇 今日、最初にやった仕事：'+(x.first?esc(x.first.s+' '+nm(x.first.k))+(x.first.rev?'（収益活動 ✓）':'（収益活動ではない）'):'まだ無い')+'</div>'+
      '<div class="kl-l" id="klDays">🔥 連続達成 '+R.streak+'日／この30日：達成 '+R.done+'日・途中 '+R.some+'日・なし '+R.none+'日</div>'+
      '<div class="kl-n">数えるのは時間だけ。実際の売上とは別。</div>'+
      '<div class="kl-h">⚙ 決める</div><div class="kl-box"><div class="kl-row"><span>🎯 1日の目標</span><select id="klGoal" aria-label="収益活動の1日の目標">'+GOAL.map(function(n){return '<option value="'+n+'"'+(n===C.goal?' selected':'')+'>'+n+'分</option>';}).join('')+'</select></div>'+
      '</div>'+
      '<div class="kl-h">💰 収益活動にする行動（'+on.length+'）</div><div class="kl-box kl-list" id="klList"><div class="kl-ct" style="border-top:0">入っている行動（'+on.length+'）</div>'+on.map(row).join('')+'<div class="kl-ct">ほかの仕事の行動</div>'+off.map(row).join('')+'</div>'+
      '<div class="sh-btns" style="margin-top:12px"><button class="savebtn" id="klNo2">閉じる</button></div>',null);
    var S=$id('sheet2'),L=$id('klList');L.scrollTop=y;
    $id('klGoal').onchange=function(){y=L.scrollTop;rset({goal:Number($id('klGoal').value)||60});draw();};
    S.querySelectorAll('[data-klr]').forEach(function(b){b.onclick=function(){y=L.scrollTop;var o=Object.assign({},rcf().on);o[b.dataset.klr]=flip(b)?1:0;rset({on:o});draw();};});
    $id('klNo2').onclick=function(){closeSub();try{kbxPaint();}catch(e){}};};draw();}

/* ───── 予定・ToDo の行から1回押して始める ───── */
function hesc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function plMin(x){var m=Number(x.mm)>0?Math.round(Number(x.mm)):((x.hh&&x.e)?durMin(x.hh,x.e,0):0);return (m>0&&m<=ODD)?m:0;}
function tdMin(){var o=(state.kinds||{}).work,m=(o&&Number(o.tbm)>0)?Math.round(Number(o.tbm)):0;if(!m){try{m=Math.round(Number(TB_MIN))||0;}catch(e){}}return (m>0&&m<=ODD)?m:25;}
function tdRun(id){var B=state.tbox||{};return Object.keys(B).some(function(i){var r=B[i];if(!r||r.st!=='kt'||r.del||r.f||r.td!==id)return false;var en=((state.entries||{})[r.dd]||{})[r.rk];try{return !!(en&&recOpenOk(r.dd,en));}catch(e){return false;}});}
function goPlan(d,k,quiet){var x=((state.plans||{})[d]||{})[k];if(!x||x.del||x.done||d!==todayStr())return null;
  var s=nowMin(),ek='e'+Date.now()+Math.floor(Math.random()*1e4),msg=[],m=plMin(x),td=x.td&&(state.todos||{})[x.td]&&!(state.todos[x.td].del)?x.td:'';
  mutate(function(){state.entries[d]=state.entries[d]||{};var ne={p:x.pl||'',t:'',ph:[],s:s,e0:'',ts:Date.now(),mn:1,mt:'s',pln:1,plk:k};state.entries[d][ek]=ne;x.done=true;x.rk=ek;x.ts=Math.max(Date.now(),(Number(x.ts)||0)+1);try{mvJoin(d,ek,ne,false,msg);}catch(e){}
    if(td&&m){state.tbox=state.tbox||{};state.tbox['kt'+ek+'_pln']={st:'kt',dd:d,rk:ek,k:'pln',m:m,x:[],td:td,ts:Date.now()};}});   /* やる事から入れた箱：完了で、その やる事 も完了になる */
  var J=null;try{J=(msg.length&&mvJoin.last&&(mvJoin.last.snap.length||mvJoin.last.legs.length))?mvJoin.last:null;}catch(e){}
  try{plnAfter();}catch(e){}try{kbxPaint();}catch(e){}
  var lbl='▶ '+s+'『'+String(x.t||'予定')+'』を始めた'+(m?'（'+m+'分のタイマー）':'（予定に時間が無いのでタイマーなし）')+(msg.length?'　'+msg[0]:'');
  var back=function(){try{if(J)mvJoinUndo(J);}catch(e){}
    mutate(function(){var en=(state.entries[d]||{})[ek];if(en)state.entries[d][ek]={del:1,ts:Math.max(Date.now(),(Number(en.ts)||0)+1)};var y=((state.plans||{})[d]||{})[k]||x;y.done=false;delete y.rk;y.ts=Math.max(Date.now(),(Number(y.ts)||0)+1);});
    try{plnAfter();}catch(e){}try{kbxPaint();}catch(e){}};
  if(!quiet)undoBar(lbl,back,{d:d,k:ek});
  return {ek:ek,back:back,lbl:lbl};}
function goTodo(id){var x=(state.todos||{})[id];if(!x||x.del||x.quit)return;try{if(tdDone(Object.assign({id:id},x)))return;}catch(e){}
  if(tdRun(id)){toast('もう計っている（タイムボクシングの画面）');return;}
  var m=tdMin(),d=todayStr(),key=quickKindStart('work','💼','仕事',String(x.t||''),true);if(!key)return;
  mutate(function(){state.tbox=state.tbox||{};state.tbox['kt'+key+'_work']={st:'kt',dd:d,rk:key,k:'work',m:m,x:[],td:id,ts:Date.now()};});
  try{kbxPaint();}catch(e){}try{if(pageMode==='todo'&&typeof tfRender==='function')tfRender(true);}catch(e){}}
function wrapRows(){
  if(typeof window.plnRowHtml==='function'&&!window.plnRowHtml.kbl){var p0=window.plnRowHtml;
    var p1=function(o,opt){var h=p0(o,opt);try{var x=o&&o.x;if(x&&!x.done&&!x.del&&o.d===todayStr()){var m=plMin(x),a='<div class="pln-ac">';
      if(h.split(a).length===2)h=h.replace(a,function(){return a+'<button type="button" class="chip pln-ok kl-go" data-kbgo="1">▶ 今から始める'+(m?'（'+m+'分）':'')+'</button>';});}}catch(e){}return h;};
    p1.kbl=1;window.plnRowHtml=p1;}
  if(typeof window.tfCard==='function'&&!window.tfCard.kbl){var c0=window.tfCard;
    var c1=function(x,next){var h=c0(x,next);try{var a='<div class="tf-actions">';
      if(x&&!x.tfDivider&&!x.quit&&h.indexOf('data-complete="')>=0&&h.split(a).length===2&&!(typeof tdHib==='function'&&tdHib(x))){var id=hesc(x.id);
        h=h.replace(a,function(){return a+(tdRun(x.id)?'<button type="button" class="tf-link kl-go on" data-kbtd="'+id+'" disabled>⏱ 計っている（タイムボクシング）</button>':'<button type="button" class="tf-link kl-go" data-kbtd="'+id+'">▶ 始める（'+tdMin()+'分）</button>');});}}catch(e){}return h;};
    c1.kbl=1;window.tfCard=c1;}
  return !!(window.plnRowHtml&&window.plnRowHtml.kbl&&window.tfCard&&window.tfCard.kbl);}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('[data-kbgo],[data-kbtd]'):null;if(!b||b.disabled)return;
  ev.preventDefault();ev.stopPropagation();
  if(b.dataset.kbtd){goTodo(b.dataset.kbtd);return;}
  var r=b.closest('.pln-row');if(r)goPlan(r.dataset.plndd,r.dataset.plnk);},true);
window.kblGoPlan=goPlan;window.kblGoTodo=goTodo;
window.kblN=ncf;window.kblBeep=beep;window.kblBeeps=function(){return BEEPS;};window.kblRows=rows;window.kblNtf=sheetNtf;
window.kblRev=sheetRev;window.kblRevRow=revRow;window.kblRevDay=revDay;window.kblRevStats=revAll;window.kblIsRev=isRev;
var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
document.addEventListener('pointerdown',arm,{passive:true,capture:true});
var tries=0,t=setInterval(function(){var ok=false;try{wrapPlan();}catch(e){}try{ok=wrapRows();}catch(e){}if((ok&&typeof window.ntfPlan==='function'&&window.ntfPlan.kbl)||++tries>200)clearInterval(t);},150);
})();
