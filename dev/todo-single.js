/* Add one item directly to today's ordered list. */
function tfListHeader(day,count){
 const toggle=TF.search?'':'<button type="button" class="tf-primary" id="tfToolsToggle" aria-controls="tfTools" aria-expanded="'+!!TF.tools+'">'+(TF.tools?'閉じる':'＋ 追加')+'</button>';
 return '<header class="tf-head"><div><small>'+esc(day)+'</small><h1>今日のToDo</h1></div>'+toggle+
  '<div><b class="tf-count">'+(TF.search?'検索 ':'あと ')+count+'件</b><button class="tf-quiet" data-action="search">🔍 検索</button></div></header>';
}

function tfSingleSection(){
 const draft=TF.single;
 if(!draft||draft.owner!==tfKey()){
  TF.single=null;
  return '<button type="button" class="tf-quiet" id="tfAddOne" style="margin-bottom:12px">＋ 1件追加</button>';
 }
 return '<form class="tf-panel" id="tfSingleForm"><label>大タイトル<input id="tfSingleTitle" required type="text" value="'+esc(draft.title)+'"></label>'+
  '<label>簡単な内容（任意）<textarea id="tfSingleBody" rows="2">'+esc(draft.body)+'</textarea></label>'+
  '<small role="status" id="tfSingleStatus"></small><div class="tf-actions"><button type="button" class="tf-quiet" id="tfSingleCancel">キャンセル</button>'+
  '<button type="submit" class="tf-primary">追加する</button></div></form>';
}
function tfBindSingle(){
 const toggle=$('tfToolsToggle');
 if(toggle)toggle.onclick=event=>{
  event.stopPropagation();
  TF.tools=!TF.tools;
  const tools=$('tfTools');
  tools.hidden=!TF.tools;
  toggle.setAttribute('aria-expanded',String(TF.tools));
  toggle.textContent=TF.tools?'閉じる':'＋ 追加';
  if(TF.tools)$('tfPaper').open=true;
 };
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
 if(!form)return;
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
  TF.single=null;TF.tools=false;
  tfRender(true);
  const card=$('tfList').querySelector('[data-row="'+draft.id+'"]');
  if(card)card.scrollIntoView({block:'nearest'});
  toast('ToDoを1件追加しました');
 };
}

function tfCard(x,next){
 const id=esc(x.id),done=tdDone(x),edit=TF.edit&&TF.edit.id===x.id;
 const grip=!TF.search&&!done&&tfDate(x)<=todayStr()?'<button type="button" class="tf-grip" data-grip="'+id+'" aria-label="長押しで並べ替え。上下キーでも移動">⠿</button>':'';
 if(x.tfDivider)return '<div class="tf-divider" data-row="'+id+'"><span>今日、最低ここまで</span>'+grip+'</div>';
 let h='<article class="tf-card'+(next?' tf-next':'')+'" data-row="'+id+'">';
 if(TF.search||tfDate(x)!==todayStr())h+='<small>'+esc(tfDate(x)||'日付なし')+' · '+(done?'完了':'未完了')+(x.quit?' · 保留済み':'')+'</small>';
 if(edit)return h+'<label>大タイトル<input id="tfTitle" type="text" value="'+esc(TF.edit.t)+'"></label><label>簡単な内容<textarea id="tfDetail" rows="3">'+esc(TF.edit.c)+'</textarea></label><div class="tf-actions"><button class="tf-quiet" data-action="cancelEdit">戻る</button><button class="tf-primary" data-action="saveEdit">保存する</button></div></article>';
 if(TF.confirm===x.id)return h+'<h3>完了にしてもいいですか？</h3><p>'+esc(x.t)+'</p><div class="tf-actions"><button id="tfNo" class="tf-quiet" data-action="no">いいえ、戻る</button><button class="tf-primary" data-yes="'+id+'">はい、完了にする</button></div></article>';
 if(TF.dateEdit?.id===x.id)return h+tfDateEditor(x)+'</article>';
 if(next)h+='<div class="tf-next-label">次はこれ</div>';
 h+='<div class="tf-row"><button class="tf-check" '+(done?'data-undo':'data-complete')+'="'+id+'" aria-label="'+(done?'未完了に戻す':'完了の確認')+'">'+(done?'☑':'□')+'</button><div class="tf-copy"><h3>'+esc(x.t)+'</h3>'+(x.c?'<p>'+esc(x.c)+'</p>':'')+'</div>'+grip+'</div><div class="tf-actions">'+(!done&&!x.quit&&!tdHib(x)?'<button class="tf-link" data-change-day="'+id+'">日付を変更</button>':'')+'<button class="tf-link" data-edit="'+id+'">✎ その場で編集</button><button class="tf-link" data-settings="'+id+'" aria-label="時刻・分類などの設定">⋯</button></div></article>';
 return h;
}

function tfOtherDays(day){
 const tomorrow=addDays(day,1),earlier=[],next=[];
 const candidates=tfRows().filter(x=>!x.tfDivider&&!x.done&&!x.quit&&!tdHib(x)&&
  (tfDate(x)<day||tfDate(x)===tomorrow));
 // Match tdRowOf's first linked activity, scanning the diary only once.
 const ids=new Set(candidates.map(x=>x.id)),linkedDone=new Set();
 if(ids.size)for(const entries of Object.values(state.entries||{})){
  for(const entry of Object.values(entries||{})){
   if(!entry||entry.del||!Array.isArray(entry.acts))continue;
   for(const act of entry.acts)if(act&&ids.delete(act.td)&&act.st==='done')linkedDone.add(act.td);
  }
  if(!ids.size)break;
 }
 for(const x of candidates){
  if(!linkedDone.has(x.id))(tfDate(x)===tomorrow?next:earlier).push(x);
 }
 earlier.sort((a,b)=>tfDate(b).localeCompare(tfDate(a))||tfOrder(a,b));
 return {earlier,next:next.sort(tfOrder)};
}
function tfQueue(day,today,earlier){
 const dividers=today.length?tfRows().filter(x=>x.tfDivider&&!x.quit&&!tdHib(x)&&tfDate(x)===day):[];
 const rows=today.concat(dividers).sort(tfOrder).concat(earlier);
 const sortedToday=rows.some(x=>x.tfSortedOn===day&&x.tfQueueDate===tfDate(x));
 // Keep legacy day order until the user sorts. A changed scheduled date gets a fresh slot.
 return rows.sort((a,b)=>{
  if(!sortedToday&&tfDate(a)!==tfDate(b)){
   if(tfDate(a)===day)return -1;
   if(tfDate(b)===day)return 1;
  }
  const rankedA=a.tfQueueDate===tfDate(a),rankedB=b.tfQueueDate===tfDate(b);
  if(rankedA&&rankedB)return tfOrder(a,b);
  return Number(rankedB)-Number(rankedA);
 });
}
function tfReorder(ids){
 saveLocal(false);
 if(localSaveFail)return false;
 const day=todayStr(),rows=tfQueue(day,tfToday(false),tfOtherDays(day).earlier);
 const slots=new Set(ids);
 if(slots.size!==rows.length||ids.length!==rows.length||rows.some(x=>!slots.has(x.id)))return false;
 if(TF.renderedOrder&&rows.some((x,i)=>x.id!==TF.renderedOrder[i]))return false;
 if(rows.every((x,i)=>x.id===ids[i]))return true;
 TF.busy=true;
 try{
  mutate(()=>{
   ids.forEach((id,rank)=>{
    const row=state.todos[id],date=tfDate(row);
    if(row.tfSortedOn===day&&row.tfQueueDate===date&&row.tfRank===rank)return;
    row.tfSortedOn=day;row.tfQueueDate=date;row.tfRank=rank;row.ts=tfTs(row);
   });
  });
 }finally{TF.busy=false;}
 return !localSaveFail;
}
function tfPlaceCard(list,card,before){
 // Move the neighbours, keeping the captured touch target attached on iOS.
 if(card.nextElementSibling===(before||null))return;
 const cards=Array.from(list.children);
 const from=cards.indexOf(card),to=before?cards.indexOf(before):cards.length;
 if(to<from){
  const after=card.nextElementSibling;
  for(const neighbour of cards.slice(to,from))list.insertBefore(neighbour,after);
 }else{
  for(const neighbour of cards.slice(from+1,to))list.insertBefore(neighbour,card);
 }
}
function tfOtherSections({next}){
 const cards=rows=>rows.map(x=>tfCard(x,false)).join('');
 let h='';
 if(next.length){
  h+='<details class="tf-done" id="tfTomorrow"'+(TF.tomorrowOpen?' open':'')+'><summary>明日のToDo · '+next.length+'件</summary>'+cards(next)+'</details>';
 }
 return h;
}
function tfDateEditor(x){
 const today=todayStr(),tomorrow=addDays(today,1);
 const shortcut=(day,label)=>day===tfDate(x)?'':'<button class="tf-quiet" data-move-to="'+esc(day)+'">'+label+'</button>';
 return '<h3>'+esc(x.t)+'</h3><label>予定日<input type="date" id="tfPickedDate" value="'+esc(tfDate(x))+'"></label>'+
  '<div class="tf-actions">'+shortcut(today,'今日に移す')+shortcut(tomorrow,'明日に移す')+'</div>'+
  '<div class="tf-actions"><button class="tf-quiet" data-action="dateCancel">戻る</button><button class="tf-primary" data-action="dateSave">この日付に変更</button></div>';
}
function tfHandleDate(button){
 const {changeDay,moveTo,action}=button.dataset;
 if(changeDay){
  if(TF.edit||TF.busy||TF.composing)return true;
  const x=state.todos[changeDay];
  if(!x||x.del)return true;
  TF.confirm='';TF.carry=null;TF.dateEdit={id:changeDay,from:tfDate(x)};
  tfRender(true);return true;
 }
 if(action==='dateCancel'){TF.dateEdit=null;tfRender(true);return true;}
 if(!moveTo&&action!=='dateSave')return false;
 const edit=TF.dateEdit,to=moveTo||$('tfPickedDate')?.value;
 if(!edit||TF.busy)return true;
 if(!to||!/^\d{4}-\d{2}-\d{2}$/.test(to)||fmt(parseD(to))!==to){tfMessage('予定日を選んでください。');return true;}
 if(edit.from===to){TF.dateEdit=null;tfRender(true);return true;}
 saveLocal(false);
 if(localSaveFail){tfMessage('端末に保存できません。もう一度お試しください。');return true;}
 const plan=tfCarryPreview(edit.from,to,edit.id);
 TF.dateEdit=null;
 if(!plan.rows.length){
  tfRender(true);tfMessage(plan.skipped.length?'日記と一緒に記録した予定です。元の日付に残しました。':'別の画面で更新されています。予定日を確認してください。');return true;
 }
 tfMovePlannedRows(plan);
 TF.carrySavePending=localSaveFail;
 tfRender(true);tfMessage(localSaveFail?'端末への保存を再試行してください。':to+' に変更しました。');
 return true;
}
