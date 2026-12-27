'use strict';
// Adds the waiting-for-transport analysis card as a separately cached part.
module.exports=function(h){
  const anchor='<script src="./dev/group-day.js?v=c50.60"></script>';
  if(h.split(anchor).length!==2)throw Error('move-wait anchor changed');
  for(const t of ["['mwait','⏳','移動待機'",'function renderAnaPage(','function anaOpenGet(','function anaRange(','function kindMuda('])if(!h.includes(t))throw Error('move-wait target changed: '+t);
  return h.replace(anchor,()=>anchor+'<script src="./dev/move-wait.js?v=c50.62"></script>');
};
