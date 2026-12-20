// Presentation only: scrolls to the newest record. Never writes entries, timestamps or settings.
(function(){
  'use strict';
  var ID='jlBtn',mode='';
  var CSS='#jlBtn{position:absolute;right:12px;bottom:90px;z-index:14;display:none;align-items:center;gap:7px;border:3px solid #fff;border-radius:999px;padding:4px 16px 4px 4px;background:#ffe0ec;color:#b0224f;font-weight:800;font-size:16px;line-height:1;white-space:nowrap;box-shadow:0 4px 12px rgba(176,34,79,.3);transition:transform .16s;-webkit-tap-highlight-color:transparent;touch-action:manipulation}'+
    '#jlBtn .jl-i{width:38px;height:38px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:22px}'+
    '#jlBtn.jl-go{transform:translateY(-12px) scale(1.07)}'+
    '#jlBtn.jl-sheet{z-index:22}'+
    '.ovl.open~#jlBtn:not(.jl-sheet),.ovl2.open~#jlBtn{display:none!important}'+
    '.jl-hit{outline:3px solid #ff8fb3!important;outline-offset:2px}';
  function el(id){return document.getElementById(id);}
  function shown(x){return !!x&&x.offsetHeight>0;}
  function rows(){return document.querySelectorAll('#sheet #acRows .actrow');}
  function keyboardUp(app){
    if(app.classList.contains('kbfit'))return true;
    var vv=window.visualViewport;
    return !!vv&&window.innerHeight-vv.height>120;
  }
  function pick(app){
    var ovl=el('ovl'),ovl2=el('ovl2');
    if(keyboardUp(app)||(ovl2&&ovl2.classList.contains('open')))return '';
    if(ovl&&ovl.classList.contains('open'))return rows().length>=2?'sheet':'';
    if(shown(el('page'))||shown(el('flash'))||shown(el('viewer')))return '';
    try{if(topView!=='diary')return '';}catch(e){return '';}
    return shown(el('scr'))?'list':'';
  }
  function pad(id,parent,before,on){
    var p=el(id);
    if(!on){if(p)p.style.display='none';return;}
    if(!parent||!before||before.parentNode!==parent)return;
    if(!p){p=document.createElement('div');p.id=id;p.setAttribute('aria-hidden','true');p.style.cssText='flex:none;height:70px;pointer-events:none';}
    if(p.parentNode!==parent||p.nextElementSibling!==before)parent.insertBefore(p,before);
    p.style.display='block';
  }
  function place(){
    var b=el(ID);if(!b)return;
    var app=b.parentNode,ar=app.getBoundingClientRect();
    mode=pick(app);
    pad('jlPadList',el('scr'),el('mvp')||el('nowBar'),mode==='list');
    pad('jlPadSheet',el('sheet'),document.querySelector('#sheet>.sh-btns.main'),mode==='sheet');
    b.classList.toggle('jl-sheet',mode==='sheet');
    if(!mode){b.style.display='none';return;}
    var top=ar.bottom;
    if(mode==='sheet'){
      var foot=document.querySelector('#sheet>.sh-btns.main');
      if(shown(foot))top=foot.getBoundingClientRect().top;
    }else{
      top=el('scr').getBoundingClientRect().bottom;
      ['nowBar','mvp'].forEach(function(id){var x=el(id);if(shown(x))top=Math.min(top,x.getBoundingClientRect().top);});
    }
    b.style.bottom=Math.max(8,Math.round(ar.bottom-top+10))+'px';
    b.style.display='flex';
  }
  function newest(){
    var a=document.querySelectorAll('#pane .hour.filled[data-k]');if(!a.length)return null;
    var first=false;try{first=!!sugNo('tl|new');}catch(e){}
    return first?a[0]:a[a.length-1];
  }
  function settle(){
    place();if(mode!=='list')return;
    var b=el(ID),sc=el('scr'),x=newest();if(!b||!sc||!x)return;
    var over=Math.round(x.getBoundingClientRect().bottom-(b.getBoundingClientRect().top-8));
    if(over>0)sc.scrollTop=sc.scrollTop+over;
  }
  function hit(x){if(!x)return;x.classList.add('jl-hit');setTimeout(function(){x.classList.remove('jl-hit');},1400);}
  function go(ev){
    if(ev){ev.preventDefault();ev.stopPropagation();}
    var b=el(ID);b.classList.add('jl-go');setTimeout(function(){b.classList.remove('jl-go');},200);
    place();
    if(mode==='sheet'){
      var r=rows(),last=r[r.length-1],sh=el('sheet');
      if(last&&sh){
        var max=Math.max(0,sh.scrollHeight-sh.clientHeight);
        var want=Math.min(max,Math.max(0,Math.round(sh.scrollTop+last.getBoundingClientRect().top-sh.getBoundingClientRect().top-8)));
        var add=el('acAdd');
        if(Math.abs(sh.scrollTop-want)<=2&&shown(add)){
          // Second press while already on the newest group: move on to the add-row button. It is only shown, never pressed.
          // The end of the sheet keeps everything clear of this button; step back only if the add-row button left the top.
          sh.scrollTop=max;
          var gone=Math.round(sh.getBoundingClientRect().top+8-add.getBoundingClientRect().top);
          if(gone>0)sh.scrollTop=Math.max(0,sh.scrollTop-gone);
          hit(add);
        }else{sh.scrollTop=want;hit(last);}
      }
    }else if(mode==='list'){
      var n=el('nowJump');if(n)n.click();
      setTimeout(settle,240);setTimeout(settle,520);
    }
    setTimeout(place,80);
  }
  function setup(){
    var ovl=el('ovl');if(!ovl||el(ID))return !!el(ID);
    var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
    var b=document.createElement('button');b.type='button';b.id=ID;b.setAttribute('aria-label','最新の記録まで飛ぶ');
    b.innerHTML='<span class="jl-i">🚀</span><span>最新</span>';
    b.addEventListener('click',go);
    ovl.parentNode.appendChild(b);
    var soon=function(){setTimeout(place,40);setTimeout(place,320);};
    document.addEventListener('click',soon,true);
    document.addEventListener('focusin',soon);document.addEventListener('focusout',soon);
    window.addEventListener('resize',soon);
    if(window.visualViewport)window.visualViewport.addEventListener('resize',soon);
    try{var mo=new MutationObserver(function(){place();});[ovl,el('ovl2'),el('page'),document.body].forEach(function(x){if(x)mo.observe(x,{attributes:true,attributeFilter:['class','style']});});}catch(e){}
    setInterval(place,600);
    place();
    return true;
  }
  var tries=0,t=setInterval(function(){if(setup()||++tries>200)clearInterval(t);},150);
})();
