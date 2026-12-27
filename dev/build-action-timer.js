'use strict';
// Adds the per-action timer strip and the night target times (time boxing, stages 1-2) as a separately cached part.
module.exports=function(h){
  const anchor='<script src="./dev/move-wait.js?v=c50.62"></script>';
  if(h.split(anchor).length!==2)throw Error('action-timer anchor changed');
  for(const t of ['function recOpenOk(','function quickKindEnd(','function kindSet(','function openSub(','function undoBar(','function ubSnap(','function ubBack(','function tdNew(','function depShowNotif(','function alarmCfg(','function openSleep(','function iosSw(',"'tbox'",'id="scr"'])if(!h.includes(t))throw Error('action-timer target changed: '+t);
  return h.replace(anchor,()=>anchor+'<script src="./dev/action-timer.js?v=c50.64"></script>');
};
