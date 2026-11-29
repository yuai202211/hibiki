'use strict';
const fs=require('fs'),path=require('path');
module.exports=function(html){
 const rep=(a,b)=>{if(html.split(a).length!==2)throw Error('night goal anchor: '+a);html=html.replace(a,b);};
 rep('if(src.alarm&&typeof src.alarm', 'if(src.nightGoal&&(!out.nightGoal||src.nightGoal.ts>out.nightGoal.ts))out.nightGoal=src.nightGoal;\n    if(src.alarm&&typeof src.alarm');
 rep('function sleepBarInfo(){',fs.readFileSync(path.join(__dirname,'night-goal.js'),'utf8')+'\nfunction sleepBarInfo(){\n const nowMs=Date.now(),goal=state?.nightGoal;scheduleNightEdge(goal,nowMs);const special=nightNotice(goal,nowMs);if(special&&!openSleep())return special;');
 rep('function sleepBedPill(){','function sleepBedPill(){if(nightNotice(state?.nightGoal,Date.now()))return "";');
 rep("||fullPage||(info.act==='sleep'", "||(fullPage&&info.act!=='goal')||(info.act==='sleep'");
 rep("bar.innerHTML='<button class=\"sb-t\">'", "if(info.act==='goal'){bar.innerHTML='<div class=\"sb-t\" role=\"status\"><strong>'+esc(info.txt)+'</strong><small>'+esc(info.detail)+'</small></div><button class=\"sb-x lbl\" aria-label=\"この注意を閉じる\">✕</button>';}else bar.innerHTML='<button class=\"sb-t\">'");
 rep("bar.querySelector('.sb-t').onclick=", "if(info.act!=='goal')bar.querySelector('.sb-t').onclick=");
 rep('<span>⏰ 注意の時刻</span></div>', '<span>⏰ 注意の時刻</span></div><button class="chip" id="ngOpen">🌙 一晩の睡眠目標</button>');
 rep("$('alNo').onclick=closeSub;", "$('ngOpen').onclick=()=>openNightGoal();$('alNo').onclick=closeSub;");
 rep('</style>','.slpbar.night-goal{border:2px solid currentColor}.night-goal .sb-t strong,.night-goal .sb-t small{display:block}.night-goal .sb-t strong{font-size:17px}.night-goal .sb-t small{font-size:13px}.app:has(:is(input,textarea,select,[contenteditable=true]):focus) .slpbar.night-goal{display:none!important}\n</style>');
 return html;
};
