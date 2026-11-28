/* Add one item directly to today's ordered list. */
function tfSingleSection(){
 const draft=TF.single;
 if(!draft||draft.owner!==tfKey()){
  TF.single=null;
  return '<button type="button" class="tf-primary" id="tfAddOne" style="width:100%;margin-bottom:16px">＋ 1件追加</button>';
 }
 return '<form class="tf-panel" id="tfSingleForm"><label>大タイトル<input id="tfSingleTitle" required type="text" value="'+esc(draft.title)+'"></label>'+
  '<label>簡単な内容（任意）<textarea id="tfSingleBody" rows="2">'+esc(draft.body)+'</textarea></label>'+
  '<small role="status" id="tfSingleStatus"></small><div class="tf-actions"><button type="button" class="tf-quiet" id="tfSingleCancel">キャンセル</button>'+
  '<button type="submit" class="tf-primary">追加する</button></div></form>';
}
function tfBindSingle(){
 const open=$('tfAddOne');
 if(open){
  open.onclick=()=>{
   TF.single={id:tfId(),owner:tfKey(),title:'',body:''};
   tfRender(true);
   $('tfSingleTitle').focus();
  };
  return;
 }
 const form=$('tfSingleForm'), draft=TF.single;
 const title=$('tfSingleTitle'), body=$('tfSingleBody');
 title.oninput=()=>{draft.title=title.value;title.setCustomValidity('');};
 body.oninput=()=>{draft.body=body.value;};
 $('tfSingleCancel').onclick=()=>{TF.single=null;tfRender(true);$('tfAddOne').focus();};
 form.onsubmit=event=>{
  event.preventDefault();
  if(TF.busy||TF.composing||TF.single!==draft||draft.owner!==tfKey())return;
  const t=title.value.trim(), c=body.value.trim();
  if(!t){title.setCustomValidity('大タイトルを入力してください。');title.reportValidity();return;}
  TF.busy=true;
  try{
   const existing=(state.todos||{})[draft.id];
   if(existing){
    if(existing.t!==t||existing.c!==c)tdSet(draft.id,{t,c});
    else saveLocal(false);
   }else{
    const day=todayStr();
    const rank=tfRows().filter(x=>tfDate(x)===day).reduce((last,x)=>Math.max(last,Number.isFinite(x.tfRank)?x.tfRank:(x.ts0||0)),Date.now())+1;
    tdSet(draft.id,{t,c,d:day,tfDay:day,tfRank:rank});
   }
   if(localSaveFail){$('tfSingleStatus').textContent='端末に保存できませんでした。もう一度「追加する」を押してください。';return;}
  }finally{TF.busy=false;}
  TF.single=null;
  tfRender(true);
  const card=$('tfList').querySelector('[data-row="'+draft.id+'"]');
  if(card)card.scrollIntoView({block:'nearest'});
  toast('ToDoを1件追加しました');
 };
}
