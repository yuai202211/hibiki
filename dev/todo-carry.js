'use strict';
// Anchor the confirmation to the displayed date, including when midnight passes.
function tfCarryPreview(day,to=addDays(day,1),onlyId){
 const rows=[], skipped=[], schedules=new Map(), links=new Map();
 const source=tfRows().filter(x=>tfDate(x)===day&&(!onlyId||x.id===onlyId)&&!x.quit&&!tdHib(x)).sort(tfOrder);
 const sourceIds=new Set(source.map(x=>x.id));
 for(const [date,entries] of Object.entries(state.entries||{})){
  for(const [key,entry] of Object.entries(entries||{})){
   if(!entry||entry.del||!Array.isArray(entry.acts))continue;
   for(const act of entry.acts){
    if(!act||!sourceIds.has(act.td))continue;
    if(!links.has(act.td))links.set(act.td,[]);
    links.get(act.td).push({date,key,entry,act});
   }
  }
 }
 const targetHasDivider=tfRows().some(x=>x.tfDivider&&tfDate(x)===to);
 let hasTask=false,hasDivider=targetHasDivider;
 for(const row of source){
  if(row.tfDivider){
   if(hasTask&&!hasDivider){rows.push(row);hasDivider=true;}
   continue;
  }
  const refs=links.get(row.id)||[];
  if(row.done||refs.some(r=>r.act.st==='done'))continue;
  if(refs.length){
   const {date,key,entry,act}=refs[0];
   // Only standalone generated schedule entries can change days wholesale.
   const plainSchedule=entry.tdo===1&&entry.acts.length===1&&!entry.p&&!entry.t&&
    !(entry.ph||[]).length&&Object.keys(act).every(k=>['t','m','s','e','td','c','k'].includes(k))&&Object.keys(entry).every(k=>
     ['tdo','s','e','ed','acts','p','t','ph','ts'].includes(k));
   if(refs.length!==1||date!==day||!plainSchedule||(state.entries[to]?.[key]&&!state.entries[to][key].del)){
    skipped.push(row);continue;
   }
   schedules.set(row.id,key);
  }
  rows.push(row);hasTask=true;
 }
 return {day,to,rows,skipped,schedules};
}
function tfCarryOpen(day){
 if(TF.busy||TF.composing||TF.edit||!day)return false;
 const preview=tfCarryPreview(day);
 TF.confirm='';TF.carry=preview;tfRender(true);
 $('tfCarryNo')?.focus();
 return true;
}
function tfCarryCommit(){
 const before=TF.carry;
 if(!before||TF.busy||TF.edit||TF.composing)return false;
 // Merge edits already saved by other tabs before assigning fresh timestamps.
 saveLocal(false);
 if(localSaveFail){tfMessage('端末に保存できないため繰り越せません。空き容量を確認してください。');return false;}
 const now=tfCarryPreview(before.day);
 const membership=p=>JSON.stringify([p.rows.map(x=>x.id),p.skipped.map(x=>x.id),[...p.schedules]]);
 TF.carry=null;
 if(membership(now)!==membership(before)){
  tfRender(true);tfMessage('一覧が更新されました。対象をもう一度確認してください。');return false;
 }
 const count=now.rows.filter(x=>!x.tfDivider).length;
 if(!count){tfRender(true);return false;}
 tfMovePlannedRows(now);
 TF.carrySavePending=localSaveFail;
 tfRender(true);
 tfMessage(localSaveFail?'繰り越しを端末に保存できませんでした。保存を再試行してください。':
  now.to+' に'+count+'件を繰り越しました。');
 return !localSaveFail;
}
function tfCarryControls(day){
 const preview=TF.carry;
 if(!preview)return '<button type="button" class="tf-quiet" data-carry-day="'+esc(day)+'">未完了を翌日に繰り越す</button>';
 const tasks=preview.rows.filter(x=>!x.tfDivider);
 const heading=tasks.length?esc(preview.day)+' の未完了'+tasks.length+'件を '+esc(preview.to)+' に移しますか？':esc(preview.day)+' から繰り越せるToDoはありません。';
 const excluded=preview.skipped.length?'<p>日記などに紐づくため元の日に残す項目：'+preview.skipped.map(x=>esc(x.t)).join('、')+'</p>':'';
 return '<section class="tf-panel"><b>'+heading+'</b>'+excluded+
  (tasks.length?'<ul>'+tasks.map(x=>'<li>'+esc(x.t)+'</li>').join('')+'</ul><p>翌日のToDoの末尾に、今の順番で追加します。</p>':'')+
  '<div class="tf-actions"><button id="tfCarryNo" class="tf-quiet" data-action="carryNo">戻る</button>'+
  (tasks.length?'<button class="tf-primary" data-action="carryYes">はい、繰り越す</button>':'')+'</div></section>';
}
function tfCarrySection(today,pending,matches){
 if(TF.carrySavePending)return '<button class="tf-quiet" data-action="retryCarrySave">端末保存を再試行</button>';
 if(TF.edit)return '';
 if(TF.carry)return tfCarryControls(TF.carry.day);
 if(!TF.search){
  const yesterday=addDays(today,-1);
  return '<div class="tf-actions" style="margin:0 0 16px"><button type="button" class="tf-quiet" data-carry-day="'+esc(yesterday)+'">昨日の未完了を今日へ</button>'+
   (pending.length?tfCarryControls(today):'')+'</div>';
 }
 const exactDay=TF.from&&TF.from===TF.to&&TF.from<=today;
 if(!exactDay||TF.q.trim()||TF.status==='done')return '';
 return matches.some(x=>!x.quit&&!tdHib(x)&&!tdDone(x))?tfCarryControls(TF.from):'';
}
function tfHandleCarry(button){
 if(button.dataset.carryDay){tfCarryOpen(button.dataset.carryDay);return true;}
 switch(button.dataset.action){
  case 'carryYes':tfCarryCommit();return true;
  case 'carryNo':TF.carry=null;tfRender(true);return true;
  case 'retryCarrySave':
   saveLocal(false);TF.carrySavePending=localSaveFail;tfRender(true);
   tfMessage(localSaveFail?'保存できませんでした。端末の空き容量を確認してください。':'端末に保存しました。');return true;
  default:
   if(!button.hasAttribute('data-day'))TF.carry=null;
   return false;
 }
}

function tfMovePlannedRows(now){
 const destination=tfRows().filter(x=>tfDate(x)===now.to);
 let rank=destination.reduce((max,x)=>Math.max(max,Number.isFinite(x.tfRank)?x.tfRank:(x.ts0||0)),0);
 let freePins=Math.max(0,3-tdPinnedOn(now.to).length);
 TF.busy=true;
 try{
  mutate(()=>{
   for(const {id} of now.rows){
    const row=state.todos[id];
    row.tfDay=now.to;row.sd=now.to;row.tfRank=++rank;row.ts=tfTs(row);
    if(row.pin===now.day){
     if(freePins>0){row.pin=now.to;freePins--;}else delete row.pin;
    }
    if(!now.schedules.has(id))continue;
    const key=now.schedules.get(id),original=state.entries[now.day][key],stamp=Math.max(tfTs(original),tfTs(state.entries[now.to]?.[key]));
    const target=state.entries[now.to]||(state.entries[now.to]={});
    target[key]=Object.assign({},original,{ts:stamp});
    if(original.ed===now.day)target[key].ed=now.to;
    if(original.ed===addDays(now.day,1))target[key].ed=addDays(now.to,1);
    state.entries[now.day][key]={del:1,ts:stamp};
   }
  });
 }finally{TF.busy=false;}
}
