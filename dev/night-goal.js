// A private, dated wake-up goal. All displayed times are Japan Standard Time.
const nightHour=3600000;
function nightClock(ms){return new Date(ms+9*nightHour).toISOString().slice(11,16);}
function nightTimes(goal,now){
 if(!goal||goal.del||!/^\d{4}-\d{2}-\d{2}$/.test(goal.day)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(goal.wake))return null;
 let wake=Date.parse(goal.day+'T'+goal.wake+':00+09:00');
 if(!Number.isFinite(wake)||new Date(wake+9*nightHour).toISOString().slice(0,10)!==goal.day)return null;
 if(goal.nights===7 && now!==undefined){
  const offset=Math.max(0,Math.floor((now-wake)/(24*nightHour))+1);
  if(offset>=7)return null;
  wake+=offset*24*nightHour;
 }
 return {notice:wake-10*nightHour,read:wake-7.5*nightHour,bed:wake-7*nightHour,wake};
}
function nightNotice(goal,now){
 const t=nightTimes(goal,now);
 if(!t||now<(goal.nights===7?t.read:t.notice)||now>=t.wake)return null;
 const phase=now<t.read?'plan':now<t.bed?'read':'bed';
 const words={
  plan:[nightClock(t.bed)+'までに眠る！',nightClock(t.read)+'に熊谷手帳を読んで、寝る準備。'],
  read:['仕事はここまで。熊谷手帳を開こう。',nightClock(t.bed)+'までに眠れるよう、寝る準備を。'],
  bed:[now<t.bed+60000?'就寝の目標時刻です。':'就寝の目標時刻を過ぎました。','今日はここまで。今から休もう。']
 };
 if(goal.nights===7){
  words.read=['仕事はここまで。熊谷手帳を10分読んで、寝る準備！','📖 就寝前の手帳を開く'];
  words.bed=['今日はここまで。今から寝よう！',nightClock(t.bed)+' 就寝目標'];
 }
 const overdue=now>=t.bed+60000;
 return {k:['night',t.wake,phase].join('|'),book:goal.nights===7&&phase==='read',reopen:goal.nights===7&&phase==='bed',cls:'night-goal '+(overdue?'over':'warn'),act:'goal',
  txt:words[phase][0],detail:words[phase][1]+' 起床目標 '+goal.wake+'（7時間睡眠）。'};
}
let nightTimer=0,nightDue=0;
let nightHidden='';
function nightOpenBook(){
 bnOpen(null,'today');
 $('page').querySelector('[data-br-clock="bed"]')?.closest('.br-row')?.scrollIntoView({block:'center'});
}
function nightSlept(goal,now){
 if(openSleep())return true;
 const t=nightTimes(goal,now),sessions=sleepSessions();
 const dayAt=ms=>new Date(ms+9*nightHour).toISOString().slice(0,10);
 for(const day of [dayAt(t.notice),dayAt(t.wake)]){
  for(const s of sessions[day]||[]){
   const end=Date.parse(day+'T'+s.e+':00+09:00');
   if(end>t.notice&&end<=now)return true;
  }
 }
 return false;
}
function scheduleNightEdge(goal,now){
 const t=nightTimes(goal,now),next=t&&[t.notice,t.read,t.bed,t.bed+60000,t.wake].find(v=>v>now);
 const due=next&&next-now<2147483647?next:0;
 if(due===nightDue)return;
 clearTimeout(nightTimer);nightDue=due;
 if(due)nightTimer=setTimeout(()=>{nightDue=0;sleepBedTick();},Math.max(1,due-now));
}
function openNightGoal(preset){
 const saved=state.nightGoal,day=new Date(Date.now()+9*nightHour+24*nightHour).toISOString().slice(0,10);
 const goal=preset||(nightTimes(saved,Date.now())?.wake>Date.now()?saved:{day,wake:alarmCfg().wake});
 openSub('<div class="sh-time"><span>🌙 睡眠目標</span></div><label class="al-row">最初に起きる日（日本時間）<input type="date" id="ngDay" value="'+esc(goal.day)+'"></label>'+
  '<label class="al-row">起きる時刻<input type="time" id="ngWake" value="'+esc(goal.wake)+'"></label><p class="sh-note" id="ngPreview" role="status"></p>'+
  '<label class="al-row">期間<select id="ngNights"><option value="1">一晩だけ</option><option value="7">7晩連続</option></select></label><div class="sh-btns"><button class="delbtn" id="ngBack">戻る</button><button class="savebtn" id="ngSave">睡眠目標を保存</button></div>',null);
 $('ngNights').value=goal.nights===7?'7':'1';
 const read=()=>({day:$('ngDay').value,wake:$('ngWake').value,nights:Number($('ngNights').value)});
 const preview=()=>{const g=read(),times=nightTimes(g,Date.now()),valid=times&&times.wake>Date.now();$('ngSave').disabled=!valid;
  $('ngPreview').textContent=valid?nightClock(times.read)+' 熊谷手帳 → '+nightClock(times.bed)+' 就寝 → '+nightClock(times.wake)+' 起床。'+(g.nights===7?addDays(g.day,6)+'の朝まで。':'')+'アプリ内でお知らせします。':'これから起きる日と時刻を選んでください。';};
 $('ngDay').oninput=preview;$('ngWake').oninput=preview;$('ngNights').onchange=preview;preview();
 $('ngBack').onclick=closeSub;$('ngSave').onclick=()=>{
  const target=read();if(!(nightTimes(target,Date.now())?.wake>Date.now()))return preview();
  mutate(()=>{state.nightGoal={...target,ts:Math.max(Date.now(),Number(state.nightGoal?.ts||0)+1)};});
  if(localSaveFail){$('ngPreview').textContent='端末に保存できませんでした。もう一度押してください。';return;}
  closeSub();sleepBarTick();toast(target.day+' '+target.wake+' 起床の目標を保存しました');
 };
}
function nightGoalLink(){
 const match=/^#sleep-goal=(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?:&(nights=7))?$/.exec(location.hash);
 if(!match||!state)return;
 const goal={day:match[1],wake:match[2],nights:match[3]?7:1};
 if(nightTimes(goal)){openNightGoal(goal);history.replaceState(history.state,'',location.pathname+location.search);}
}
window.addEventListener('hashchange',nightGoalLink);
window.addEventListener('pageshow',()=>{nightHidden='';nightGoalLink();sleepBarTick();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){nightHidden='';sleepBarTick();}});
