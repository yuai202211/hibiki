'use strict';
module.exports=function(html){
 const rep=(a,b)=>{if(html.split(a).length!==2)throw Error('night goal anchor: '+a);html=html.replace(a,b);};
 rep('if(src.alarm&&typeof src.alarm', 'if(src.nightGoal&&(!out.nightGoal||src.nightGoal.ts>out.nightGoal.ts))out.nightGoal=src.nightGoal;\n    if(src.alarm&&typeof src.alarm');
 rep('</style>','</style>\n<script src="./dev/night-goal.js?v=c50.49"></script>');
 // Derive the sleep flags, rule score and time analysis from the same delay.
 rep('function lateBed(s){if(!s)return false;const b=hmMin(SLEEP_BED),m=hmMin(s);return b>=720?(m>=b||m<660):(m>=b&&m<660);}',
  `function bedLateMinutes(s){
    if(!s)return 0;
    const target=hmMin(SLEEP_BED),start=hmMin(s);
    if(start>=660&&target<720)return 0;
    const nextDay=target>=720&&start<660;
    return Math.max(0,start+(nextDay?1440:0)-target);
  }
  function lateBed(s){return bedLateMinutes(s)>0;}`);
 rep("if(night&&night.date===wd&&lateBed(night.s))flags.push('🦉 夜更かし');",
  "const lateMinutes=night&&night.date===wd?bedLateMinutes(night.s):0;\n  if(lateMinutes)flags.push('🦉 夜更かし');");
 rep('return {wd,ss,total,main,night,lastWake,flags,good:', 'return {wd,ss,total,main,night,lastWake,lateMinutes,flags,good:');
 rep("const ok=!same||bs<='01:00',mid=!same||bs<='02:00';bedS=ok?'ok':mid?'mid':'ng';","bedS=sd.lateMinutes?'ng':'ok';");
 rep('bedM=hmMin(A0.bed),wakeM=', 'wakeM=');
 rep("if(sd.night&&sd.night.date===wd&&sd.night.s>=A0.bed&&sd.night.s<'11:00')mdLate+=Math.max(0,hmMin(sd.night.s)-bedM);","mdLate+=sd.lateMinutes;");
 rep("esc(SLEEP_BED)+'以降に就寝", "esc(SLEEP_BED)+'を過ぎて就寝");
 rep("label:'1時に寝る',type:'auto'", "get label(){return alarmCfg().bed+'までに寝る';},type:'auto'");
 rep("if(l&&RULE_DEFS[i])RULE_DEFS[i].label", "if(l&&RULE_DEFS[i]&&RULE_DEFS[i].id!=='bed')RULE_DEFS[i].label");
 rep("ch('🌙','1時に寝る','bed')","ch('🌙',alarmCfg().bed+'までに寝る','bed')");
 rep("const RULES=FLASH_RULES;", "const RULES=FLASH_RULES.map(label=>/^(?:自宅で)?(?:[0-9]{1,2}時|[0-9]{2}:[0-9]{2})(?:まで)?に寝る/.test(label)?alarmCfg().bed+'までに寝る':label);");
 rep("return slept?'':'<button class=\"bed over\"",
  "if(!slept&&hh*60+mm===hmMin(A.bed))return '<button class=\"bed hot\" id=\"bedPill\">🌙 '+esc(A.bed)+' 就寝の目標時刻です<b>寝る</b></button>';\n      return slept?'':'<button class=\"bed over\"");
 rep("if(rel>=0&&hh<5&&!sleptToday)", "if(rel===0&&!sleptToday)return {k:'bed:'+t,cls:'warn',txt:'🌙 '+A9.bed+' 就寝の目標時刻です。今から寝よう。',act:'sleep'};\n    if(rel>0&&hh<5&&!sleptToday)");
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
