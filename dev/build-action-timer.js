'use strict';
// Adds the per-action timer strip (time boxing) as a separately cached part.
// The part itself loads dev/timer-stats.js (numbers) and dev/timer-link.js (alerts, earning activity), so the page grows by one tag only.
module.exports=function(h){
  const anchor='<script src="./dev/move-wait.js?v=c50.62"></script>';
  if(h.split(anchor).length!==2)throw Error('action-timer anchor changed');
  for(const t of ['function recOpenOk(','function quickKindEnd(','function kindSet(','function openSub(','function undoBar(','function ubSnap(','function ubBack(','function tdNew(','function depShowNotif(','function alarmCfg(','function openSleep(','function iosSw(','function ntfPlan(','function plnItems(','function plnAfter(','function tdOpen(','function tdSorted(','function tdNew(','function tdAll(','function bnNavOrder(','function navPaint(','navGo=fn=>','function navOrd(','id="nvw"','function plnRowHtml(','function plnAfter(','function mvJoin(','function mvJoinUndo(','function quickKindStart(','function tdComplete(','function tdUndo(','function tdSet(','<div class="pln-ac">','function durMin(','function sleepSessions(','function renderAnaPage(','function anaRange(','function actShareMin(','function kindList(',"'tbox'",'id="scr"'])if(!h.includes(t))throw Error('action-timer target changed: '+t);
  const fs=require('fs'),path=require('path'),main=fs.readFileSync(path.join(__dirname,'action-timer.js'),'utf8');
  if(!main.includes("var VER='c50.73';"))throw Error('action-timer.js and its tag must carry the same version');
  for(const f of ['timer-stats.js','timer-link.js','timer-home.js','timer-rank.js'])if(!fs.existsSync(path.join(__dirname,f)))throw Error('missing part: '+f);
  return h.replace(anchor,()=>anchor+'<script src="./dev/action-timer.js?v=c50.73"></script>');
};
