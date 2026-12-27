// Waiting for transport ("mwait" kind): totals for the analysis page.
// The kind itself lives in the app's kind list; this part only reads records and draws one card. It never writes a record.
(function(){
  'use strict';
  var ID='mwait',LS='hibiki-mwait-range';
  var CSS='.mw-now{font-size:12.5px;font-weight:800;color:#6a7080;margin:0 0 8px}'+
    '.mw-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}'+
    '.mw-t{background:var(--card);border-radius:14px;padding:9px 8px;min-width:0}'+
    '.mw-t small{display:block;font-size:11px;font-weight:800;color:#6a7080;line-height:1.3}'+
    '.mw-t b{display:block;font-size:16px;font-weight:800;color:var(--ink);line-height:1.35;margin-top:2px;overflow-wrap:anywhere}'+
    '.mw-t.ok b{color:#0a9a54}.mw-t.no b{color:#c2410c}'+
    '.mw-g2{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:6px}'+
    '.mw-h{font-size:12.5px;font-weight:800;color:#6a7080;margin:12px 0 6px}'+
    '.mw-r{display:flex;align-items:center;gap:8px;background:var(--card);border-radius:14px;padding:9px 10px;margin-top:4px}'+
    '.mw-r .n{flex:1;min-width:0;font-weight:800;font-size:14px;color:var(--ink);overflow-wrap:anywhere}'+
    '.mw-r .n small{display:block;font-size:11px;font-weight:700;color:#c2410c}'+
    '.mw-r .h{flex:0 0 auto;font-weight:800;font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}'+
    '.mw-r.md{box-shadow:inset 3px 0 0 #e0405a}'+
    '.mw-p{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px;background:var(--card);border-radius:14px;padding:10px;margin-top:12px}'+
    '.mw-p .pt{flex:1 0 100%;font-size:13px;font-weight:800;color:var(--ink)}'+
    '.mw-p label{flex:1 1 130px;min-width:0;font-size:11.5px;font-weight:800;color:#6a7080}'+
    '.mw-p input{display:block;width:100%;min-width:0;margin-top:3px;font-size:16px;font-weight:700;padding:8px 6px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink)}'+
    '.mw-p .bk{flex:1 0 100%;padding:10px 8px;border-radius:12px;background:#eef0f5;font-size:13.5px;font-weight:800;color:var(--ink)}';
  function hm(m){m=Math.round(m||0);if(m<60)return m+'分';var h=Math.floor(m/60),r=m%60;return h+'時間'+(r?r+'分':'');}
  function kinds(x){return [x&&x.k].concat((x&&x.kx)||[]).filter(function(k,i,a){return k&&a.indexOf(k)===i;});}
  function actMin(en,a){
    if(!a||a.sk)return 0;
    if(a.s&&a.e)return durMin(a.s,a.e,(a.ed||a.e<a.s)?1:0);
    if(Number(a.m)>0)return Number(a.m);
    try{return Math.max(0,Number(actShareMin(en,a))||0);}catch(e){return 0;}
  }
  function muda(id){try{return !!kindMuda(id);}catch(e){return false;}}
  // One waiting block: its minutes are counted once, then shared between the other things done during it.
  function add(S,m,others){
    S.count++;S.total+=m;
    if(!others.length){S.idle+=m;return;}
    var each=m/others.length;
    others.forEach(function(k){S.by[k]=(S.by[k]||0)+each;if(!muda(k))S.active+=each;});
  }
  function stats(r){
    var S={total:0,count:0,idle:0,active:0,by:{}},E=(typeof state!=='undefined'&&state&&state.entries)||{};
    Object.keys(E).forEach(function(d){
      if(d<r.s||d>=r.e)return;
      var eo=E[d]||{};
      Object.keys(eo).forEach(function(q){
        var en=eo[q];if(!en||en.del)return;
        var A=Array.isArray(en.acts)?en.acts.filter(Boolean):[],W=A.filter(function(a){return kinds(a).indexOf(ID)>=0;});
        if(W.length){W.forEach(function(a){add(S,actMin(en,a),kinds(a).filter(function(k){return k!==ID;}));});return;}
        var ek=kinds(en);if(ek.indexOf(ID)<0)return;
        var m=(en.s&&en.e&&!en.noT)?durMin(en.s,en.e,en.ed?1:0):0,same=ek.filter(function(k){return k!==ID;});
        if(same.length){add(S,m,same);return;}
        // The record itself is the wait; the groups inside it say what was done meanwhile.
        var T={},sum=0,untimed=[];
        A.forEach(function(a){var ks=kinds(a);if(!ks.length)return;var am=actMin(en,a);if(am>0){ks.forEach(function(k){T[k]=(T[k]||0)+am/ks.length;});sum+=am;}else ks.forEach(function(k){if(untimed.indexOf(k)<0)untimed.push(k);});});
        if(sum>0){var sc=Math.min(1,m/sum),used=Math.min(m,sum);S.count++;S.total+=m;S.idle+=Math.max(0,m-used);Object.keys(T).forEach(function(k){var v=T[k]*sc;S.by[k]=(S.by[k]||0)+v;if(!muda(k))S.active+=v;});return;}
        add(S,m,untimed);
      });
    });
    S.total=Math.round(S.total);S.idle=Math.round(S.idle);S.active=Math.round(S.active);
    Object.keys(S.by).forEach(function(k){S.by[k]=Math.round(S.by[k]);});
    S.avg=S.count?Math.round(S.total/S.count):0;S.rate=S.total?Math.round(S.active*100/S.total):0;
    return S;
  }
  window.mwStats=stats;
  function custom(){try{var o=JSON.parse(localStorage.getItem(LS)||'null');if(o&&o.s&&o.e&&o.s<=o.e)return o;}catch(e){}return null;}
  function label(c){
    if(c){var f=function(d){return Number(d.slice(5,7))+'/'+Number(d.slice(8,10));};return c.s.slice(0,4)+'年 '+f(c.s)+' 〜 '+f(c.e)+'（指定した期間）';}
    try{return anaLabel(anaUnit,anaRange(anaUnit,anaBase))+'（この画面の期間）';}catch(e){return '';}
  }
  function body(){
    var c=custom(),r=c?{s:c.s,e:addDays(c.e,1)}:anaRange(anaUnit,anaBase),S=stats(r),h='<div class="mw-now">📆 '+esc(label(c))+'</div>';
    if(!S.count)h+='<div class="an-empty">この期間の移動待機はまだ無い。日記の「🏷️ ここで何をした」で ⏳ 移動待機 を押すと、ここに出る（読書・AI などと一緒に押せる）</div>';
    else{
      h+='<div class="mw-g"><div class="mw-t"><small>⏱ 待機の合計</small><b>'+hm(S.total)+'</b></div><div class="mw-t"><small>🔢 待機の回数</small><b>'+S.count+'回</b></div><div class="mw-t"><small>➗ 1回の平均</small><b>'+hm(S.avg)+'</b></div></div>'+
        '<div class="mw-g mw-g2"><div class="mw-t ok"><small>✅ 活用した割合</small><b>'+S.rate+'%</b></div><div class="mw-t no"><small>💤 ほかの行動なし</small><b>'+hm(S.idle)+'</b></div></div>';
      var ks=Object.keys(S.by).sort(function(a,b){return S.by[b]-S.by[a];});
      if(ks.length)h+='<div class="mw-h">🧩 待機中にやった事（時間は分け合って数える）</div>'+ks.map(function(k){var q=kindOf(k)||{ic:'❓',lb:k},md=muda(k);return '<div class="mw-r'+(md?' md':'')+'"><span class="an-ic">'+esc(q.ic)+'</span><span class="n">'+esc(q.lb)+(md?'<small>ムダ印＝活用には数えない</small>':'')+'</span><span class="h">'+hm(S.by[k])+'</span></div>';}).join('');
    }
    h+='<div class="mw-p"><div class="pt">📅 期間を指定して見る</div><label>から<input type="date" data-mw-s value="'+(c?esc(c.s):'')+'"></label><label>まで<input type="date" data-mw-e value="'+(c?esc(c.e):'')+'"></label>'+(c?'<button type="button" class="bk" data-mw-x>↩︎ この画面の期間に戻す</button>':'')+'</div>';
    return h;
  }
  function open(){try{return anaOpenGet()[ID]!==0;}catch(e){return true;}}
  function draw(){
    if(typeof pageMode==='undefined'||pageMode!=='ana')return;
    var pb=document.querySelector('#page .page-body');if(!pb)return;
    var old=pb.querySelector('.mw-sec');
    var sec=document.createElement('div');sec.className='an-sec mw-sec'+(open()?' open':'');
    sec.innerHTML='<button class="an-sh" type="button" data-mw-as><span class="an-ar">▸</span>⏳ 移動待機（乗り物を待つ時間）</button>'+(open()?'<div class="an-sb">'+body()+'</div>':'');
    // Redraw in place; the first time, sit above the page's own top-level sections.
    if(old&&old.parentNode)old.parentNode.replaceChild(sec,old);
    else{var first=null,ch=pb.children;for(var i=0;i<ch.length;i++)if(ch[i].classList.contains('an-sec')){first=ch[i];break;}if(first)pb.insertBefore(sec,first);else pb.appendChild(sec);}
    sec.querySelector('[data-mw-as]').onclick=function(){var o=Object.assign({},anaOpenGet());o[ID]=open()?0:1;anaOpenSet(o);draw();};
    var s=sec.querySelector('[data-mw-s]'),e=sec.querySelector('[data-mw-e]'),x=sec.querySelector('[data-mw-x]');
    var set=function(){if(!s.value||!e.value)return;if(s.value>e.value){try{toast('「から」は「まで」より前の日にしてくれ');}catch(z){}return;}try{localStorage.setItem(LS,JSON.stringify({s:s.value,e:e.value}));}catch(z){}draw();};
    if(s)s.onchange=set;if(e)e.onchange=set;
    if(x)x.onclick=function(){try{localStorage.removeItem(LS);}catch(z){}draw();};
  }
  function setup(){
    if(typeof renderAnaPage!=='function'||typeof anaOpenGet!=='function')return false;
    var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
    var orig=window.renderAnaPage;
    window.renderAnaPage=function(){var r=orig.apply(this,arguments);try{draw();}catch(e){}return r;};
    return true;
  }
  var tries=0,t=setInterval(function(){if(setup()||++tries>200)clearInterval(t);},150);
})();
