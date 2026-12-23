'use strict';
// Adds the same-day / next-day switch of each group as a separately cached part.
module.exports=function(h){
  const anchor='<script src="./dev/jump-latest.js?v=c50.57"></script>';
  if(h.split(anchor).length!==2)throw Error('group-day anchor changed');
  if(!h.includes('data-ed="')||!h.includes("if(r.dataset.ed&&s&&e&&e>=s){o.ed=1;o.m+=1440;}")||!h.includes('class="ac-e"'))throw Error('group-day targets changed');
  return h.replace(anchor,()=>anchor+'<script src="./dev/group-day.js?v=c50.60"></script>');
};
