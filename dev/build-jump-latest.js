'use strict';
// Adds the "jump to newest record" button as a separately cached part.
module.exports=function(h){
  const anchor='<script src="./dev/diary-search.js?v=c50.52"></script>';
  if(h.split(anchor).length!==2)throw Error('jump-latest anchor changed');
  if(!h.includes('id="nowJump"')||!h.includes('<div id="acRows"></div>')||!h.includes('#sheet>.sh-btns.main{'))throw Error('jump-latest targets changed');
  return h.replace(anchor,()=>anchor+'<script src="./dev/jump-latest.js?v=c50.55"></script>');
};
