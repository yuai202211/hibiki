// Time boxing, stage 6: earning rank (S to G), working time against the target shares, and "the plan broke" suggestions.
//  1) a rank on each to-do (rnk / ram / rdt / npc / cst on the to-do itself) and on each work action button (state.kbx.rk)
//  2) shares of ranked working time for the day, week, month and year against fixed targets; overlapping records are split, never counted twice
//  3) three suggestions from the open to-dos when the plan breaks; one tap starts the box
// The proposal is made by rules inside the app. Nothing is sent anywhere. Diary records are only read here, never changed.
(function(){
'use strict';
var RK=['S','A','B','C','D','E','F','G'],NONE='-',ODD=720,WORKG={A:1,D:1,V:1,B:1,P:1,Y:1,L:1};
var INFO={S:['24時間以内',20000,'2万円・実働2時間が目安'],A:['3日以内',0,'時給2万円が目安（案件ごと）'],B:['7日以内',50000,'5万円・実働8時間が目安'],C:['30日以内',200000,'最低20万円'],
  D:['90日以内',300000,'最低30万円'],E:['180日以内',500000,'最低50万円'],F:['365日以内',5000000,'最低500万円'],G:['365日より先',10000000,'最低1,000万円']};
var LIM=[1,3,7,30,90,180,365];
var GRP=[['SAB','S・A・B',50,['S','A','B']],['C','C',20,['C']],['D','D',10,['D']],['E','E',5,['E']],['FG','F・G',15,['F','G']]];
var PER=[['d','日'],['w','週'],['m','月'],['y','年']];
/* 名前から当てる決まり（一般の言葉だけ）。当たった言葉は画面に出すので、違えば本人が直す */
var WORDS=[['S',['集金','入金','納車','引き渡し','現金']],['A',['請求','見積','契約','商談','面談']],['B',['営業','提案','返信','問い合わせ','DM']],['C',['出品','仕入','下見','査定']],
  ['D',['教材','原稿','記事','講座','動画']],['E',['学習','勉強','リサーチ','調査','研究']],['F',['開発','仕組み','アプリ','サイト','自動化']],['G',['法人','上場','採用','資金調達']]];
var PCW=['PC','パソコン','資料','原稿','書類','作成','入力','編集','コード','開発','スライド'],COSTW=['買う','購入','仕入','支払','払う','予約','課金','振込','入会','申し込'];
var VIEW='rank',P='w',ALL=false,PCON=1,COSTON=0;

function $id(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function tip(m){try{toast(m);}catch(e){}}
function pad(n){return (n<10?'0':'')+n;}
function hm(min){min=Math.max(0,Math.round(min));return Math.floor(min/60)+':'+pad(min%60);}
function yen(n){n=Math.round(Number(n)||0);if(n>=10000&&n%10000===0)return (n/10000).toLocaleString('ja-JP')+'万円';return n.toLocaleString('ja-JP')+'円';}
function K(){return (typeof state!=='undefined'&&state&&state.kbx&&typeof state.kbx==='object')?state.kbx:{};}
function save(p){mutate(function(){var o=K();state.kbx=Object.assign({},o,p,{ts:Math.max(Date.now(),(Number(o.ts)||0)+1)});});}
function kinds(x){return [x&&x.k].concat((x&&x.kx)||[]).filter(function(k,i,a){return k&&a.indexOf(k)===i;});}
function kd(id){var k=null;try{k=kindOf(id);}catch(e){}return k||{ic:'',lb:id};}
function knm(id){var k=kd(id);return ((k.ic||'')+' '+(k.lb||id)).trim();}
function sms(d,s){var p=String(s||'').split(':'),t=new Date(d+'T00:00:00');t.setHours(Number(p[0])||0,Number(p[1])||0,0,0);return t.getTime();}
function dnum(d){return Math.round(new Date(d+'T00:00:00').getTime()/86400000);}
function today(){try{return bizDay();}catch(e){return todayStr();}}
function isRank(r){return RK.indexOf(r)>=0;}
function norm(t){return String(t||'').replace(/\s+/g,'').toLowerCase();}

/* ---------- 1) ランク ---------- */
/* 仕事のボタン＝アプリの並び（仕事・PC／スマホ作業の段）と同じ分け方。滞在は仕事に数えない。仕事の連絡は数える */
function isWork(id){if(!id||id==='stay')return false;if(id==='bizcall')return true;try{var s=qSec2(id);return s==='w'||s==='d';}catch(e){return !!WORKG[kd(id).g];}}
function workKinds(){var L=[];try{L=kindList().filter(function(k){return k&&!k.off&&isWork(k.id);});}catch(e){}return L;}
function usedKinds(){var t=todayStr(),U={};for(var i=0;i<30;i++){var eo=(state.entries||{})[addDays(t,-i)]||{};Object.keys(eo).forEach(function(q){var en=eo[q];if(!en||en.del)return;kinds(en).forEach(function(k){U[k]=1;});
    (Array.isArray(en.acts)?en.acts:[]).forEach(function(a){if(a&&!a.sk)kinds(a).forEach(function(k){U[k]=1;});});});}return U;}
function todosOpen(){var L=[];try{L=tdAll().filter(function(x){return !x.tfDivider&&!x.quit&&!tdDone(x);});}catch(e){}try{var S=tdSorted(L.slice());if(S&&S.length===L.length)L=S;}catch(e){}return L;}
function kRank(id){var r=(K().rk||{})[id];return r||'';}
function tRank(x){return (x&&x.rnk)||'';}
function byDate(dt){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(dt||'')))return '';var n=dnum(dt)-dnum(todayStr());for(var i=0;i<LIM.length;i++)if(n<=LIM[i])return RK[i];return 'G';}
function byWord(t){t=String(t||'');for(var i=0;i<WORDS.length;i++)for(var j=0;j<WORDS[i][1].length;j++)if(t.indexOf(WORDS[i][1][j])>=0)return {r:WORDS[i][0],w:WORDS[i][1][j]};return null;}
function propT(x){var r=byDate(x.rdt);if(r)return {r:r,why:'着金まで'+INFO[r][0]};
  r=(K().rkt||{})[norm(x.t)];if(isRank(r))return {r:r,why:'前に付けたランクと同じ'};
  var w=byWord(x.t);return w?{r:w.r,why:'名前に「'+w.w+'」'}:null;}
function propK(k){var w=byWord(k.lb||'');return w?{r:w.r,why:'名前に「'+w.w+'」'}:null;}
function under(r,am){var m=isRank(r)?INFO[r][1]:0;am=Number(am)||0;return !!(m&&am>0&&am<m);}
function setT(id,p,quiet){var x=(state.todos||{})[id];if(!x||x.del)return;var old={rnk:x.rnk==null?null:x.rnk,ram:x.ram==null?null:x.ram,rdt:x.rdt==null?null:x.rdt,npc:x.npc==null?null:x.npc,cst:x.cst==null?null:x.cst},mem=K().rkt||{},key=norm(x.t),was=mem[key];
  tdSet(id,p);
  if(isRank(p.rnk)&&key){var m2=Object.assign({},mem);m2[key]=p.rnk;save({rkt:m2});}   /* 直した履歴：同じ名前の やる事 には、次から同じランクを提案する */
  after();
  if(!quiet&&p.rnk!==undefined)undoBar(p.rnk===NONE?'ランクを付けない：'+String(x.t||''):(p.rnk?'ランク '+p.rnk+' にした：'+String(x.t||''):'ランクを外した：'+String(x.t||'')),function(){tdSet(id,old);if(isRank(p.rnk)&&key){var m3=Object.assign({},K().rkt||{});if(was)m3[key]=was;else delete m3[key];save({rkt:m3});}after();});}
function setK(id,r,quiet){var m=Object.assign({},K().rk||{}),was=m[id];if(r)m[id]=r;else delete m[id];save({rk:m});after();
  if(!quiet)undoBar(r===NONE?'ランクを付けない：'+knm(id):(r?'ランク '+r+' にした：'+knm(id):'ランクを外した：'+knm(id)),function(){var m2=Object.assign({},K().rk||{});if(was)m2[id]=was;else delete m2[id];save({rk:m2});after();});}
function pending(){var T=todosOpen().filter(function(x){return !tRank(x);}).map(function(x){return {tp:'t',id:x.id,nm:String(x.t||''),p:propT(x)};}),
    U=usedKinds(),Kk=workKinds().filter(function(k){return !kRank(k.id)&&U[k.id];}).map(function(k){return {tp:'k',id:k.id,nm:knm(k.id),p:propK(k)};});return T.concat(Kk);}
function takeAll(){var L=pending().filter(function(o){return o.p;});if(!L.length)return;var bt={},bk=Object.assign({},K().rk||{}),mem0=Object.assign({},K().rkt||{}),mem=Object.assign({},mem0),rk=Object.assign({},bk);
  L.forEach(function(o){if(o.tp==='t'){var x=(state.todos||{})[o.id];if(!x)return;bt[o.id]=x.rnk==null?null:x.rnk;tdSet(o.id,{rnk:o.p.r});var key=norm(x.t);if(key)mem[key]=o.p.r;}else rk[o.id]=o.p.r;});
  save({rk:rk,rkt:mem});after();
  undoBar('提案を '+L.length+'件 入れた',function(){Object.keys(bt).forEach(function(id){tdSet(id,{rnk:bt[id]});});save({rk:bk,rkt:mem0});after();});}

/* ---------- 2) 配分：実働だけを数える。重なった記録は等分して、同じ時間を二度数えない ---------- */
function boxTd(d,q){var B=state.tbox||{},id='';Object.keys(B).some(function(i){var r=B[i];if(r&&r.st==='kt'&&!r.del&&r.dd===d&&r.rk===q&&r.td){id=r.td;return true;}return false;});return id;}
function rankOfTd(id){var x=id?(state.todos||{})[id]:null;return (x&&!x.del&&isRank(x.rnk))?x.rnk:'';}
function addPiece(o,min,ks,td){if(!(min>0))return;var r=rankOfTd(td);if(r){o[r]=(o[r]||0)+min;return;}
  var wk=ks.filter(isWork);
  if(wk.length){wk.forEach(function(k){var kr=kRank(k),c=isRank(kr)?kr:'U';o[c]=(o[c]||0)+min/wk.length;});return;}
  if(ks.indexOf('mayoi')>=0){o.jw=(o.jw||0)+min;return;}
  if(ks.indexOf('mwait')>=0)o.wt=(o.wt||0)+min;}
function distOf(d,q,en,whole){if(en.mv)return {mv:1};
  var ek=kinds(en),o={},td=boxTd(d,q);
  if(rankOfTd(td)||ek.some(isWork))addPiece(o,whole,ek,td);
  else{var A=(Array.isArray(en.acts)?en.acts:[]).filter(function(a){return a&&!a.sk;}),PP=[],sum=0;
    A.forEach(function(a){var am=0;if(a.s&&a.e)am=durMin(a.s,a.e,(a.ed||a.e<a.s)?1:0);else if(Number(a.m)>0)am=Number(a.m);else{try{am=Number(actShareMin(en,a))||0;}catch(e){}}
      if(am>0){PP.push({m:am,ks:kinds(a),td:a.td||''});sum+=am;}});
    var sc=sum>whole?whole/sum:1;PP.forEach(function(p){addPiece(o,p.m*sc,p.ks,p.td);});
    var rest=whole-Math.min(sum,whole);if(rest>0.01)addPiece(o,rest,ek,'');}
  var f={},any=false;Object.keys(o).forEach(function(c){if(o[c]>0){f[c]=Math.min(1,o[c]/whole);any=true;}});return any?f:null;}
function dayAlloc(d,now,out){var eo=(state.entries||{})[d]||{},T=todayStr(),Y=addDays(T,-1),L=[];
  Object.keys(eo).forEach(function(q){var en=eo[q];if(!en||en.del||!en.s||en.noT)return;var a=sms(d,en.s),b;
    if(en.e)b=a+durMin(en.s,en.e,en.ed?1:0)*60000;else if(d===T||d===Y)b=now;else return;
    var whole=(b-a)/60000;if(!(whole>0)||whole>ODD)return;var f=distOf(d,q,en,whole);if(f)L.push({a:a,b:b,f:f});});
  if(!L.length)return;var bs=[];L.forEach(function(p){if(bs.indexOf(p.a)<0)bs.push(p.a);if(bs.indexOf(p.b)<0)bs.push(p.b);});bs.sort(function(x,y){return x-y;});
  for(var i=0;i<bs.length-1;i++){var lo=bs[i],hi=bs[i+1],act=L.filter(function(p){return p.a<=lo&&p.b>=hi;});if(!act.length)continue;var len=(hi-lo)/60000/act.length;
    act.forEach(function(p){Object.keys(p.f).forEach(function(c){out[c]=(out[c]||0)+len*p.f[c];});});}}
function range(p){var t=today(),o=new Date(t+'T00:00:00'),s=t;
  if(p==='w')s=addDays(t,-o.getDay());else if(p==='m')s=t.slice(0,8)+'01';else if(p==='y')s=t.slice(0,5)+'01-01';return {s:s,e:addDays(t,1)};}
function alloc(r,now){now=now||Date.now();var o={},t=todayStr();for(var d=r.s,i=0;d<r.e&&d<=t&&i<800;d=addDays(d,1),i++)dayAlloc(d,now,o);
  var W=0;RK.forEach(function(k){W+=o[k]||0;});
  var G=GRP.map(function(g){var m=0;g[3].forEach(function(k){m+=o[k]||0;});var pc=W>0?Math.round(m*100/W):0,df=pc-g[2];return {id:g[0],lb:g[1],goal:g[2],rk:g[3],min:m,pc:pc,df:W>0?df:0,st:W>0?(df<=-5?'lo':(df>=5?'hi':'ok')):''};});
  return {r:r,W:W,G:G,U:o.U||0,jw:o.jw||0,wt:o.wt||0,mv:o.mv||0,by:o};}
function shortOf(A){var g=null;if(A.W>0)A.G.forEach(function(x){if(x.df<0&&(!g||x.df<g.df))g=x;});return g;}
function label(r){var e=addDays(r.e,-1),f=function(d){return Number(d.slice(5,7))+'/'+Number(d.slice(8,10));};return r.s===e?f(e):f(r.s)+' 〜 '+f(e);}
function text(r){var A=alloc(r),o=[];o.push('■ 収益ランクの配分（ランクを付けた実働の時間）');
  if(!(A.W>0))o.push('ランクを付けた実働：記録なし');
  else{o.push('実働：'+hm(A.W));A.G.forEach(function(g){o.push(g.lb+'：'+g.pc+'%（'+hm(g.min)+'）／目標 '+g.goal+'%／差 '+(g.df>0?'＋':(g.df<0?'−':'±'))+Math.abs(g.df));});
    var s=shortOf(A);o.push('一番足りない：'+(s?s.lb:'なし'));}
  o.push('配分に数えない：ランク未設定 '+hm(A.U)+'／判断待ち '+hm(A.jw)+'／移動 '+hm(A.mv)+'／移動待機 '+hm(A.wt));
  o.push('数え方：重なった記録は等分して、同じ時間を二度数えない。実際の売上とは別。');return o.join('\n');}

/* ---------- 3) 予定が崩れた ---------- */
function has(t,W){t=String(t||'');return W.some(function(w){return t.indexOf(w)>=0;});}
function needPc(x){return x.npc===1||x.npc===0?x.npc:(has(x.t,PCW)?1:0);}
function hasCost(x){return x.cst===1||x.cst===0?x.cst:(has(x.t,COSTW)?1:0);}
function nowM(){var n=new Date();return n.getHours()*60+n.getMinutes();}
function minOf(s){var p=String(s||'').split(':');return (Number(p[0])||0)*60+(Number(p[1])||0);}
function place(){var t=todayStr(),E=(state.entries||{})[t]||{},b=null;Object.keys(E).forEach(function(k){var x=E[k];if(!x||x.del||!x.s||x.e||x.mv||!String(x.p||'').trim())return;if(!b||String(x.s)>String(b.s))b=x;});return b?String(b.p).trim():'';}
function nextPlan(){var L=[],n=nowM(),b=null;try{L=plnItems(todayStr());}catch(e){}
  L.forEach(function(o){var x=o&&o.x;if(!x||x.del||x.done||!x.hh)return;var a=minOf(x.hh);if(a>n&&(!b||a<b.a))b={a:a,t:String(x.t||''),hh:x.hh};});return b;}
function boxMin(){var o=(state.kinds||{}).work,m=(o&&Number(o.tbm)>0)?Math.round(Number(o.tbm)):0;if(!m){try{m=Math.round(Number(TB_MIN))||0;}catch(e){}}return (m>0&&m<=ODD)?m:25;}
function running(){try{return (window.kbxList()||[]).length>0;}catch(e){return false;}}
function picks(){var A=alloc(range('w')),sh=shortOf(A),nx=nextPlan(),free=nx?nx.a-nowM():-1,bm=boxMin(),t=todayStr();
  var L=todosOpen().filter(function(x){return !x.sd||x.sd<=t;}).map(function(x,i){var r=isRank(x.rnk)?x.rnk:'',pc=needPc(x),co=hasCost(x),ok=!((pc&&!PCON)||(co&&!COSTON)),sc=0,why=[];
    if(r)sc+=80-RK.indexOf(r)*10;
    if(r&&sh&&sh.rk.indexOf(r)>=0){sc+=40;why.push('今週 '+sh.lb+' が不足');}
    var dn=/^\d{4}-\d{2}-\d{2}$/.test(String(x.rdt||''))?dnum(x.rdt)-dnum(t):null;
    if(dn!==null){sc+=dn<=1?30:(dn<=3?20:(dn<=7?10:0));why.push('着金予定 '+Number(x.rdt.slice(5,7))+'/'+Number(x.rdt.slice(8,10)));}
    var am=Number(x.ram)||0;if(am>0){sc+=am>=200000?20:(am>=50000?15:(am>=20000?10:5));why.push('見込み '+yen(am));}
    if(free<0||bm<=free)sc+=10;
    if(!why.length)why.push(pc?'PC が要る':'スマホで出来る');
    var no=[];if(pc&&!PCON)no.push('PC が要る');if(co&&!COSTON)no.push('お金がかかる');
    return {x:x,r:r,ok:ok,sc:sc,i:i,why:why.join('・'),no:no.join('・')};});
  L.sort(function(a,b){return (a.ok===b.ok?0:(a.ok?-1:1))||b.sc-a.sc||a.i-b.i;});
  return {L:L,free:free,nx:nx,bm:bm,sh:sh};}
function start(id){if(running()){tip('今の箱が動いている。終わらせてから始める');return;}try{window.kblGoTodo(id);}catch(e){tip('始められなかった');return;}try{window.kbhOpen();}catch(e){}}

/* ---------- 画面 ---------- */
var CSS='.kr-seg{display:flex;gap:6px}.kr-seg button{flex:1 1 0;min-height:42px;border:1px solid #5e5e5e;border-radius:4px;background:transparent;color:#fff;font-size:15px;font-weight:700}.kr-seg button.on{background:#fff;color:#0b0b0b;border-color:#fff}'+
'.kr-h{font-size:12.5px;font-weight:700;color:#b3b3b3;letter-spacing:.06em;margin-top:8px}.kr-nt{font-size:12.5px;color:#b3b3b3;line-height:1.6}'+
'.kr-tot{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:13px;color:#b3b3b3}.kr-tot b{font-size:22px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums}'+
'.kr-g{border-top:1px solid #2c2c2c;padding:8px 0 2px}.kr-g .t{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}.kr-g .t b{font-size:16px;font-weight:700;color:#fff}'+
'.kr-g .t span{font-size:13.5px;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap}.kr-g small{display:block;font-size:11.5px;color:#b3b3b3}'+
'.kr-g.lo .t span{color:#ff6b6b;font-weight:700}.kr-g.hi .t span{color:#e8b339;font-weight:700}'+
'.kr-bar{position:relative;height:6px;background:#2c2c2c;border-radius:3px;margin:6px 0 4px}.kr-bar i{display:block;height:6px;border-radius:3px;background:#fff;max-width:100%}.kr-bar u{position:absolute;top:-3px;width:2px;height:12px;background:#878787}'+
'.kr-g.lo .kr-bar i{background:#ff6b6b}.kr-g.hi .kr-bar i{background:#e8b339}'+
'.kr-out{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.kr-out div{border:1px solid #2c2c2c;border-radius:4px;padding:6px 8px;font-size:12px;color:#b3b3b3}.kr-out b{display:block;font-size:15px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums}'+
'.kr-c{background:#111;border:1px solid #2c2c2c;border-radius:6px;padding:8px 10px}.kr-c .kr-t{display:flex;align-items:center;gap:8px;flex-wrap:nowrap}.kr-c .nm{flex:1 1 0;min-width:0;font-size:15px;font-weight:700;color:#fff;text-align:left;overflow-wrap:anywhere}'+
'.kr-c .nm small{display:block;font-size:11.5px;font-weight:500;color:#b3b3b3;margin-top:1px}.kr-c .nm small.w{color:#e8b339}'+
'.kr-rk{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:28px;border:1px solid #878787;border-radius:4px;font-size:15px;font-weight:700;color:#fff;padding:0 5px;box-sizing:border-box}.kr-rk.n{color:#878787;border-style:dashed;font-size:11px}'+
'.kr-bt{display:flex;gap:6px;margin-top:8px}.kr-bt button,.kr-b{flex:1 1 0;min-height:42px;border:1px solid #5e5e5e;border-radius:4px;background:transparent;color:#fff;font-size:13.5px;font-weight:700;padding:4px 6px;white-space:nowrap}'+
'.kr-bt button.w,.kr-b.w{background:#fff;color:#0b0b0b;border-color:#fff}.kr-b{flex:0 0 auto;padding:4px 12px}.kr-b.f{display:block;width:100%;box-sizing:border-box}'+
'.kr-sw{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;border-top:1px solid #2c2c2c}.kr-sw .ios{flex:1 1 auto;justify-content:space-between;color:#fff;font-size:15px;font-weight:700;min-height:44px}.kr-sw .ios .tl,.kr-sw .ios.on .tl{color:#fff;text-align:left}.kr-sw .ios .trk{background:#3a3a3c}.kr-sw .ios.on .trk{background:#34c759}'+
'.tf-link.kr-td{font-weight:800}'+
'.kr-f{display:block;margin-top:10px;font-size:13px;font-weight:800}.kr-f input{display:block;width:100%;box-sizing:border-box;min-height:44px;margin-top:4px;font-size:16px;padding:6px 10px;border:1px solid #c9ced9;border-radius:8px;background:#fff;color:#111}'+
'.kr-ss{display:flex;align-items:center;min-height:46px;margin-top:6px}.kr-ss .ios{flex:1 1 auto;justify-content:space-between;min-height:44px}.kr-ss .ios .tl,.kr-ss .ios.on .tl{color:#111;text-align:left}'+
'.kr-pk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:10px}.kr-pk button{display:flex;flex-direction:column;align-items:flex-start;gap:1px;min-height:54px;border:1.5px solid #c9ced9;border-radius:8px;background:#fff;color:#111;padding:6px 10px;text-align:left;font:inherit}'+
'.kr-pk button b{font-size:17px;font-weight:800}.kr-pk button small{font-size:11px;color:#4a5060;line-height:1.35}.kr-pk button.sg{border-color:#111;border-style:dashed}.kr-pk button.on{background:#111;border-color:#111;color:#fff}.kr-pk button.on small{color:#e6e6e6}'+
'.kr-pk button.x{grid-column:1/-1;min-height:46px;align-items:center;justify-content:center;font-size:14px;font-weight:800}';

function sw(id,on,lb){return iosSw(id,on?1:0,lb,'');}
function chip(r){return isRank(r)?'<span class="kr-rk">'+r+'</span>':'<span class="kr-rk n">なし</span>';}
function metaT(x){var a=[];if(isRank(x.rnk))a.push(INFO[x.rnk][0]);if(Number(x.ram)>0)a.push('見込み '+yen(x.ram));if(x.rdt)a.push('着金 '+Number(x.rdt.slice(5,7))+'/'+Number(x.rdt.slice(8,10)));return a.join('・');}
function rankHtml(){var A=alloc(range(P)),h='';
  h+='<div class="kr-seg" id="krSeg">'+PER.map(function(p){return '<button type="button" data-krp="'+p[0]+'" class="'+(p[0]===P?'on':'')+'" aria-pressed="'+(p[0]===P?'true':'false')+'">'+p[1]+'</button>';}).join('')+'</div>';
  h+='<div class="kr-tot" id="krTot"><span>⌛ ランクを付けた実働（'+label(A.r)+'）</span><b>'+hm(A.W)+'</b></div>';
  if(!(A.W>0))h+='<div class="kr-nt" id="krEmpty">この期間に、ランクを付けた仕事の記録がまだ無い。下でランクを付けると、ここに配分が出る。</div>';
  h+='<div id="krGs">'+A.G.map(function(g){var df=A.W>0?(g.df>0?'＋'+g.df:(g.df<0?'−'+Math.abs(g.df):'±0')):'';
    return '<div class="kr-g '+g.st+'" data-krg="'+g.id+'"><div class="t"><b>'+g.lb+'</b><span>📊 配分 '+g.pc+'％'+(df?'　🎯 差 '+df:'')+'</span></div><div class="kr-bar"><i style="width:'+Math.min(100,g.pc)+'%"></i><u style="left:'+g.goal+'%"></u></div><small>🎯 目標 '+g.goal+'％　⌛ 実働 '+hm(g.min)+(g.st==='lo'?'　足りない':(g.st==='hi'?'　多い':''))+'</small></div>';}).join('')+'</div>';
  h+='<div class="kr-h">配分に数えない時間</div><div class="kr-out" id="krOut"><div>🏷 ランク未設定<b>'+hm(A.U)+'</b></div><div>🤔 判断待ち<b>'+hm(A.jw)+'</b></div><div>🚗 移動<b>'+hm(A.mv)+'</b></div><div>⏳ 移動待機<b>'+hm(A.wt)+'</b></div></div>';
  var s=shortOf(A);
  if(s){var cand=todosOpen().filter(function(x){return s.rk.indexOf(x.rnk)>=0;}).slice(0,3);
    h+='<div class="kr-h">足りないのは '+s.lb+'</div><div id="krShort">'+(cand.length?cand.map(function(x){return '<div class="kr-c" style="margin-top:6px"><div class="kr-t">'+chip(x.rnk)+'<span class="nm">'+esc(x.t)+'</span><button type="button" class="kr-b w" data-krgo="'+esc(x.id)+'">▶ 始める</button></div></div>';}).join(''):'<div class="kr-nt">'+s.lb+' の ToDo がまだ無い。ToDo にランクを付けると、ここに出る。</div>')+'</div>';}
  var Pn=pending(),np=Pn.filter(function(o){return o.p;}).length;
  h+='<div class="kr-h" id="krPh">🏷 ランクがまだ無い仕事　'+Pn.length+'件</div>';
  if(np)h+='<button type="button" class="kr-b w f" id="krAll">✓ 提案を全部入れる（'+np+'件）</button>';
  h+='<div id="krPend" style="display:flex;flex-direction:column;gap:6px">'+Pn.map(function(o){var key=o.tp+':'+esc(o.id);
    return '<div class="kr-c" data-krrow="'+key+'"><div class="kr-t"><span class="nm">'+esc(o.nm)+'<small>'+(o.tp==='t'?'ToDo':'行動ボタン')+'　'+(o.p?'提案：'+esc(o.p.why):'提案なし（自分で選ぶ）')+'</small></span>'+(o.p?chip(o.p.r):'')+'</div>'+
      '<div class="kr-bt">'+(o.p?'<button type="button" class="w" data-kryes="'+key+'" data-krr="'+o.p.r+'">✓ 入れる</button>':'')+'<button type="button" data-krno="'+key+'">✕ 入れない</button><button type="button" data-kred="'+key+'">'+(o.p?'変える':'ランクを選ぶ')+'</button></div></div>';}).join('')+'</div>';
  var Td=todosOpen().filter(function(x){return isRank(x.rnk);}),Kd=workKinds().filter(function(k){return isRank(kRank(k.id));}),
      Tn=todosOpen().filter(function(x){return x.rnk===NONE;}),Kn=workKinds().filter(function(k){return kRank(k.id)===NONE;});
  h+='<div class="kr-h">🏷 ランクを付けた仕事　'+(Td.length+Kd.length)+'件</div><div id="krDone" style="display:flex;flex-direction:column;gap:6px">';
  RK.forEach(function(r){Td.filter(function(x){return x.rnk===r;}).forEach(function(x){var m=metaT(x);h+='<div class="kr-c"><div class="kr-t">'+chip(r)+'<span class="nm">'+esc(x.t)+'<small>ToDo'+(m?'　'+esc(m):'')+'</small>'+(under(r,x.ram)?'<small class="w">基準（'+yen(INFO[r][1])+'）より下。このまま登録できる</small>':'')+'</span><button type="button" class="kr-b" data-kred="t:'+esc(x.id)+'">直す</button></div></div>';});
    Kd.filter(function(k){return kRank(k.id)===r;}).forEach(function(k){h+='<div class="kr-c"><div class="kr-t">'+chip(r)+'<span class="nm">'+esc(knm(k.id))+'<small>行動ボタン　'+INFO[r][0]+'</small></span><button type="button" class="kr-b" data-kred="k:'+esc(k.id)+'">直す</button></div></div>';});});
  h+='</div>';
  if(Tn.length+Kn.length){h+='<div class="kr-h">ランクを付けない物　'+(Tn.length+Kn.length)+'件</div><div id="krNone" style="display:flex;flex-direction:column;gap:6px">'+
    Tn.map(function(x){return '<div class="kr-c"><div class="kr-t"><span class="nm">'+esc(x.t)+'<small>ToDo</small></span><button type="button" class="kr-b" data-krback="t:'+esc(x.id)+'">↩ 戻す</button></div></div>';}).join('')+
    Kn.map(function(k){return '<div class="kr-c"><div class="kr-t"><span class="nm">'+esc(knm(k.id))+'<small>行動ボタン</small></span><button type="button" class="kr-b" data-krback="k:'+esc(k.id)+'">↩ 戻す</button></div></div>';}).join('')+'</div>';}
  h+='<div class="kr-nt">ランクの目安：'+RK.map(function(r){return r+'＝'+INFO[r][0];}).join('／')+'。数えるのは時間だけ。実際の売上とは別。行動ボタンは、この30日に使った仕事のボタンだけ出している。提案はアプリの中の決まりで出していて、外へは何も送っていない。</div>';
  return h;}
function card(o){return '<div class="kr-c" data-krcard="'+esc(o.x.id)+'"><div class="kr-t">'+chip(o.r)+'<span class="nm">'+esc(o.x.t)+'<small>'+esc(o.why)+'・'+o.bm+'分</small>'+(o.no?'<small class="w">'+esc(o.no)+'（上のスイッチと合わない）</small>':'')+'</span><button type="button" class="kr-b w" data-krgo="'+esc(o.x.id)+'">▶ 始める</button></div></div>';}
function brokeHtml(){var R=picks(),pl=place(),ok=R.L.filter(function(o){return o.ok;}),top=ok.slice(0,3),h='';R.L.forEach(function(o){o.bm=R.bm;});
  h+='<div class="kr-nt">予定が崩れた・空き時間ができた時に、代わりにやる事を出す。押すとすぐ始まる。</div>';
  h+='<div class="kr-nt" id="krNow">📍 今いる場所：'+(pl?esc(pl):'記録なし')+'<br>⏱ '+(R.nx?'次の予定まで '+R.free+'分（'+esc(R.nx.hh)+' '+esc(R.nx.t)+'）':'今日はこの後の予定なし')+'</div>';
  h+='<div class="kr-sw">'+sw('krPc',PCON,'💻 PC が使える')+'</div><div class="kr-sw">'+sw('krCost',COSTON,'💴 お金をかけてよい')+'</div>';
  h+='<div class="kr-h" id="krTh">代わりにやる事（おすすめ '+top.length+'件）</div>';
  if(!R.L.length)h+='<div class="kr-nt" id="krNoTd">ToDo がまだ無い。</div><button type="button" class="kr-b w f" id="krTodo">📝 ToDo を開く</button>';
  else{if(!top.length)h+='<div class="kr-nt" id="krNoFit">今のスイッチに合う ToDo が無い。スイッチを変えるか、下の「全部見る」から選ぶ。</div>';
    h+='<div id="krTop" style="display:flex;flex-direction:column;gap:6px">'+top.map(card).join('')+'</div>';
    var rest=R.L.filter(function(o){return top.indexOf(o)<0;});
    if(rest.length){h+='<button type="button" class="kr-b f" id="krMore" aria-expanded="'+(ALL?'true':'false')+'">'+(ALL?'おすすめ3件だけにする':'全部見る（'+R.L.length+'件）')+'</button>';
      if(ALL)h+='<div id="krRest" style="display:flex;flex-direction:column;gap:6px">'+rest.map(card).join('')+'</div>';}}
  h+='<div class="kr-nt">順番の決まり：ランク（S が先）・今週足りないランク・着金予定の近さ・見込み利益・次の予定までに入るか。PC／お金は名前から当てている。違う時は「収益ランクと配分」で直す。</div><button type="button" class="kr-b f" id="krToRank">🏷 収益ランクと配分を開く</button>';
  return h;}
function isOpen(){var p=$id('page');try{return !!(p&&p.classList.contains('open')&&pageMode==='kbr'&&$id('krBody'));}catch(e){return false;}}
function draw(keep){var b=$id('krBody'),y=(keep&&b)?b.scrollTop:0,html=VIEW==='broke'?brokeHtml():rankHtml(),title=VIEW==='broke'?'🔀 予定が崩れた':'🏷 収益ランクと配分';
  if(keep&&b&&isOpen()&&b.dataset.krv===VIEW){b.innerHTML=html;b.scrollTop=y;return;}   /* 同じ画面の描き直し：開いているシートを閉じない */
  window.kbhHost(title,html,function(){try{window.kbhOpen();}catch(e){closePage();}});
  var nb=$id('krBody');if(nb){nb.dataset.krv=VIEW;if(keep)nb.scrollTop=y;}}
function open(v){if(typeof window.kbhHost!=='function'){tip('開けなかった');return;}VIEW=v==='broke'?'broke':'rank';if(VIEW==='broke')ALL=false;draw(false);}
function after(){try{if(isOpen())draw(true);}catch(e){}try{if(pageMode==='todo'&&typeof tfRender==='function')tfRender(true);}catch(e){}}

/* やる事・行動ボタンの設定（ランク・見込み利益・着金予定・PC・お金）。ランクを押すと保存して閉じる */
function sheet(tp,id){var isT=tp==='t',x=isT?(state.todos||{})[id]:null;if(isT&&(!x||x.del))return;var k=isT?null:kd(id),name=isT?String(x.t||''):knm(id);
  var cur=function(){return isT?tRank((state.todos||{})[id]||{}):kRank(id);},sg=function(){var o=isT?propT(Object.assign({id:id},(state.todos||{})[id]||{})):propK(k);return o?o.r:'';};
  var pick=function(){var c=cur(),s=sg();return RK.map(function(r){return '<button type="button" data-krset="'+r+'" class="'+(c===r?'on':(s===r&&!isRank(c)?'sg':''))+'" aria-pressed="'+(c===r?'true':'false')+'"><b>'+r+(s===r&&c!==r?'（提案）':'')+'</b><small>'+INFO[r][0]+'<br>'+INFO[r][2]+'</small></button>';}).join('')+
    '<button type="button" class="x'+(c===NONE?' on':'')+'" data-krset="'+NONE+'">ランクを付けない</button>'+(isRank(c)||c===NONE?'<button type="button" class="x" data-krset="">ランクを外す（まだ無い、に戻す）</button>':'');};
  openSub('<div class="sh-time"><span>🏷 '+esc(name)+'</span></div>'+
    '<div class="kr-f" style="margin-top:4px">ランク（押すと保存して閉じる）</div><div class="kr-pk" id="krPk">'+pick()+'</div>'+
    (isT?'<div class="kr-f" style="margin-top:16px">入れたい時だけ（入れると、すぐ保存される）</div>'+
      '<label class="kr-f">💴 見込み利益（円）<input id="krAm" type="text" inputmode="numeric" autocomplete="off" value="'+(Number(x.ram)>0?Math.round(Number(x.ram)):'')+'" aria-label="見込み利益（円）"></label>'+
      '<label class="kr-f">📅 着金予定日<input id="krDt" type="date" value="'+esc(x.rdt||'')+'" aria-label="着金予定日"></label>'+
      '<div class="kr-ss">'+sw('krNp',needPc(x),'💻 PC が要る')+'</div><div class="kr-ss">'+sw('krCs',hasCost(x),'💴 お金がかかる')+'</div>':'')+
    '<div class="sh-btns" style="margin-top:12px"><button class="savebtn" id="krShNo">閉じる</button></div>',null);
  var S=$id('sheet2'),num=function(){var v=String($id('krAm').value||'').replace(/[０-９]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-65248);}).replace(/[^\d]/g,'');return v?Number(v):null;};
  var keepF=function(){if(!isT)return;var o=(state.todos||{})[id]||{},am=num(),dt=$id('krDt').value||null,p={};if((o.ram==null?null:Number(o.ram))!==am)p.ram=am;if((o.rdt||null)!==dt)p.rdt=dt;if(Object.keys(p).length){tdSet(id,p);}};
  if(isT){$id('krAm').onchange=function(){keepF();after();};$id('krDt').onchange=function(){keepF();$id('krPk').innerHTML=pick();after();};
    $id('krNp').onclick=function(){var on=!this.classList.contains('on');this.classList.toggle('on',on);this.setAttribute('aria-checked',on?'true':'false');tdSet(id,{npc:on?1:0});after();};
    $id('krCs').onclick=function(){var on=!this.classList.contains('on');this.classList.toggle('on',on);this.setAttribute('aria-checked',on?'true':'false');tdSet(id,{cst:on?1:0});after();};}
  $id('krPk').onclick=function(ev){var b=ev.target.closest('[data-krset]');if(!b)return;var r=b.dataset.krset;keepF();closeSub();if(isT)setT(id,{rnk:r||null});else setK(id,r);};
  $id('krShNo').onclick=function(){keepF();closeSub();after();};}

function split(v){var i=String(v).indexOf(':');return [String(v).slice(0,i),String(v).slice(i+1)];}
function onClick(ev){if(!isOpen())return;var q=function(s){return ev.target.closest&&ev.target.closest(s);},b,a;
  if((b=q('[data-krp]'))){P=b.dataset.krp;return draw(true);}
  if((b=q('[data-krgo]')))return start(b.dataset.krgo);
  if(q('#krAll'))return takeAll();
  if((b=q('[data-kryes]'))){a=split(b.dataset.kryes);return a[0]==='t'?setT(a[1],{rnk:b.dataset.krr}):setK(a[1],b.dataset.krr);}
  if((b=q('[data-krno]'))){a=split(b.dataset.krno);return a[0]==='t'?setT(a[1],{rnk:NONE}):setK(a[1],NONE);}
  if((b=q('[data-krback]'))){a=split(b.dataset.krback);return a[0]==='t'?setT(a[1],{rnk:null}):setK(a[1],'');}
  if((b=q('[data-kred]'))){a=split(b.dataset.kred);return sheet(a[0],a[1]);}
  if((b=q('#krPc'))){PCON=PCON?0:1;return draw(true);}
  if((b=q('#krCost'))){COSTON=COSTON?0:1;return draw(true);}
  if(q('#krMore')){ALL=!ALL;return draw(true);}
  if(q('#krToRank')){VIEW='rank';return draw(false);}
  if(q('#krTodo')){try{navGo(openTodoPage);}catch(e){}return;}}

/* ToDo のカードにも入口を1つ（ランクを付ける／今のランク） */
function wrapCard(){if(typeof window.tfCard!=='function'||!window.tfCard.kbl)return false;if(window.tfCard.kbr)return true;var c0=window.tfCard;
  var c1=function(x,next){var h=c0(x,next);try{var a='<div class="tf-actions">';
    if(x&&!x.tfDivider&&!x.quit&&h.indexOf('data-complete="')>=0&&h.split(a).length===2){var r=tRank(x);
      h=h.replace(a,function(){return a+'<button type="button" class="tf-link kr-td" data-krtd="'+esc(x.id)+'">🏷 '+(isRank(r)?'ランク '+r:(r===NONE?'ランクなし':'ランクを付ける'))+'</button>';});}}catch(e){}return h;};
  c1.kbr=1;c1.kbl=1;window.tfCard=c1;return true;}
document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('[data-krtd]'):null;if(!b)return;ev.preventDefault();ev.stopPropagation();sheet('t',b.dataset.krtd);},true);
function boot(){var pg=$id('page');if(!pg||typeof window.kbhHost!=='function'||typeof window.kblGoTodo!=='function'||typeof mutate!=='function'||typeof tdSet!=='function')return false;
  if(!$id('krCss')){var st=document.createElement('style');st.id='krCss';st.textContent=CSS;document.head.appendChild(st);}
  if(!pg.dataset.kbr){pg.dataset.kbr='1';pg.addEventListener('click',onClick);}
  return wrapCard();}
window.kbrOpen=function(v){navGo(function(){open(v);});};window.kbrAlloc=alloc;window.kbrRange=range;window.kbrText=text;window.kbrPicks=picks;window.kbrPending=pending;window.kbrSheet=sheet;
window.kbrProp=function(tp,id){if(tp==='t'){var x=(state.todos||{})[id];return x?propT(x):null;}return propK(kd(id));};
var tries=0,t=setInterval(function(){var ok=false;try{ok=boot();}catch(e){}if(ok||++tries>200)clearInterval(t);},150);
})();
