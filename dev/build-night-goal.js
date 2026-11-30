'use strict';
module.exports=function(html){
 const rep=(a,b)=>{if(html.split(a).length!==2)throw Error('night goal anchor: '+a);html=html.replace(a,b);};
 rep('if(src.alarm&&typeof src.alarm', 'if(src.nightGoal&&(!out.nightGoal||src.nightGoal.ts>out.nightGoal.ts))out.nightGoal=src.nightGoal;\n    if(src.alarm&&typeof src.alarm');
 rep('</style>','</style>\n<script src="./dev/night-goal.js?v=c50.45"></script>');
 rep('function sleepBarInfo(){','function sleepBarInfo(){\n if(typeof nightNotice==="function"){const now=Date.now(),g=state?.nightGoal;scheduleNightEdge(g,now);const n=nightNotice(g,now);if(n&&g.nights===7)return nightSlept(g,now)?null:n;if(n&&!openSleep())return n;}');
 rep('function sleepBedPill(){','function sleepBedPill(){if(typeof nightNotice==="function"&&nightNotice(state?.nightGoal,Date.now()))return "";');
 rep("||fullPage||(info.act==='sleep'", "||(fullPage&&info.act!=='goal')||(info.act==='sleep'");
 rep("bar.innerHTML='<button class=\"sb-t\">'", "if(info.act==='goal'){const tag=info.book?'button':'div';bar.innerHTML='<'+tag+' class=\"sb-t\" '+(info.book?'type=\"button\"':'role=\"status\"')+'><strong>'+esc(info.txt)+'</strong><small>'+esc(info.detail)+'</small></'+tag+'><button class=\"sb-x lbl\" aria-label=\"この注意を閉じる\">✕</button>';if(info.book)bar.querySelector('.sb-t').onclick=()=>{bar.querySelector('.sb-x').click();nightOpenBook();};}else bar.innerHTML='<button class=\"sb-t\">'");
 rep('||sleepBarDismissed(info.k);',"||$('ovl2').classList.contains('open')||(info.reopen?nightHidden===info.k:sleepBarDismissed(info.k));");
 rep("try{localStorage.setItem('nippo10-slpbar',info.k);}", "try{if(info.reopen)nightHidden=info.k;else localStorage.setItem('nippo10-slpbar',info.k);}");
 rep("bar.querySelector('.sb-t').onclick=()=>{if(info.act", "if(info.act!=='goal')bar.querySelector('.sb-t').onclick=()=>{if(info.act");
 rep('<span>⏰ 注意の時刻</span></div>', '<span>⏰ 注意の時刻</span></div><button class="chip" id="ngOpen">🌙 睡眠目標</button>');
 rep("$('alNo').onclick=closeSub;", "$('ngOpen').onclick=()=>openNightGoal();$('alNo').onclick=closeSub;");
 rep('</style>','.slpbar.night-goal{border:2px solid currentColor}.night-goal .sb-t strong,.night-goal .sb-t small{display:block}.night-goal .sb-t strong{font-size:17px}.night-goal .sb-t small{font-size:13px}.app:has(:is(input,textarea,select,[contenteditable=true]):focus) .slpbar.night-goal{display:none!important}\n</style>');
 return html;
};
