// Same-day / next-day switch for each group of a record with two or more groups.
// The app reads only the row's data-ed mark; this part draws the switch and keeps the mark in step with the times.
(function(){
  'use strict';
  // The first time line keeps 56px free for the remove button; the time row sits below that button, so it may use the full width.
  var CSS='.actrow .ac-l2{flex-wrap:wrap}'+
    '.actrow.unit>.tmline:first-of-type.open .tmw{margin-right:-56px}'+
    '.actrow .ac-l2 .ac-s,.actrow .ac-l2 .ac-e{padding-left:6px!important;padding-right:6px!important;min-width:70px!important}'+
    '.actrow .ac-l2 .ac-d{flex:1 0 100%;text-align:right;margin-left:0}'+
    '.actrow .ac-l2 .ac-d:empty{display:none}'+
    '@media (max-width:380px){.actrow .ac-l2 input[type=time]::-webkit-calendar-picker-indicator{display:none}}'+
    '.actrow .ac-ed{flex:0 0 auto;width:54px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:9px 0;font-size:13px;font-weight:700;outline:none;text-align:center;text-align-last:center;-webkit-appearance:none;appearance:none;color:var(--ink)}'+
    '.actrow .ac-ed:focus{border-color:var(--green)}';
  function say(t){try{toast(t);}catch(e){}}
  function parts(r){var s=r.querySelector('.ac-s'),e=r.querySelector('.ac-e');return s&&e?{s:s.value||'',e:e.value||'',end:e}:null;}
  // End earlier than start is always the next day; a later end is the next day only when picked by hand (the mark).
  function sync(r){
    var p=parts(r);if(!p)return;
    var sel=r.querySelector('.ac-ed');
    if(!sel){
      sel=document.createElement('select');sel.className='ac-ed';sel.lang='ja-JP';sel.setAttribute('aria-label','終わりは当日か翌日か');
      sel.innerHTML='<option value="0">当日</option><option value="1">翌日</option>';
      p.end.insertAdjacentElement('afterend',sel);
    }
    if(!p.s||!p.e||p.e<p.s)r.dataset.ed='';
    var v=(p.s&&p.e&&(p.e<p.s||r.dataset.ed))?'1':'0';
    if(sel.value!==v)sel.value=v;
  }
  function all(){var a=document.querySelectorAll('#acRows .actrow');for(var i=0;i<a.length;i++)sync(a[i]);}
  function onChange(ev){
    var t=ev.target;if(!t||!t.matches)return;
    var r=t.closest&&t.closest('#acRows .actrow');if(!r)return;
    if(t.matches('.ac-s,.ac-e')){var p0=parts(r);if(p0&&(!p0.s||!p0.e||p0.e<p0.s))r.dataset.ed='';setTimeout(all,0);setTimeout(all,260);return;}
    if(!t.matches('.ac-ed'))return;
    var p=parts(r);if(!p)return;
    if(!p.s||!p.e){t.value='0';say('先に始まりと終わりの時刻を入れてくれ');return;}
    if(t.value==='0'&&p.e<p.s){t.value='1';say('終わりが始まりより前の時刻なので翌日');return;}
    r.dataset.ed=(t.value==='1'&&p.e>=p.s)?'1':'';
    // Let the app recalculate this group exactly as after a time edit.
    p.end.dispatchEvent(new Event('change',{bubbles:true}));
    setTimeout(all,0);
  }
  function setup(){
    var ovl=document.getElementById('ovl');if(!ovl)return false;
    var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
    document.addEventListener('change',onChange,true);
    try{new MutationObserver(all).observe(ovl,{childList:true,subtree:true});}catch(e){setInterval(all,500);}
    all();
    return true;
  }
  var tries=0,t=setInterval(function(){if(setup()||++tries>200)clearInterval(t);},150);
})();
