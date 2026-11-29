// A private, dated wake-up goal. All displayed times are Japan Standard Time.
const nightHour=3600000;
function nightClock(ms){return new Date(ms+9*nightHour).toISOString().slice(11,16);}
function nightTimes(goal){
 if(!goal||goal.del||!/^\d{4}-\d{2}-\d{2}$/.test(goal.day)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(goal.wake))return null;
 const wake=Date.parse(goal.day+'T'+goal.wake+':00+09:00');
 if(!Number.isFinite(wake)||new Date(wake+9*nightHour).toISOString().slice(0,10)!==goal.day)return null;
 return {notice:wake-10*nightHour,read:wake-7.5*nightHour,bed:wake-7*nightHour,wake};
}
function nightNotice(goal,now){
 const t=nightTimes(goal);
 if(!t||now<t.notice||now>=t.wake)return null;
 const phase=now<t.read?'plan':now<t.bed?'read':'bed';
 const words={
  plan:[nightClock(t.bed)+'までに眠る！',nightClock(t.read)+'に熊谷手帳を読んで、寝る準備。'],
  read:['仕事はここまで。熊谷手帳を開こう。',nightClock(t.bed)+'までに眠れるよう、寝る準備を。'],
  bed:[now<t.bed+60000?'就寝の目標時刻です。':'就寝の目標時刻を過ぎました。','今日はここまで。今から休もう。']
 };
 return {k:['night',goal.day,goal.wake,phase].join('|'),cls:'night-goal '+(phase==='bed'?'over':'warn'),act:'goal',
  txt:words[phase][0],detail:words[phase][1]+' 起床目標 '+goal.wake+'（7時間睡眠）。'};
}
let nightTimer=0,nightDue=0;
function scheduleNightEdge(goal,now){
 const t=nightTimes(goal),next=t&&[t.notice,t.read,t.bed,t.bed+60000,t.wake].find(v=>v>now);
 const due=next&&next-now<2147483647?next:0;
 if(due===nightDue)return;
 clearTimeout(nightTimer);nightDue=due;
 if(due)nightTimer=setTimeout(()=>{nightDue=0;sleepBedTick();},Math.max(1,due-now));
}
function openNightGoal(preset){
 const saved=state.nightGoal,day=new Date(Date.now()+9*nightHour+24*nightHour).toISOString().slice(0,10);
 const goal=preset||(nightTimes(saved)?.wake>Date.now()?saved:{day,wake:alarmCfg().wake});
 openSub('<div class="sh-time"><span>🌙 一晩の睡眠目標</span></div><label class="al-row">起きる日（日本時間）<input type="date" id="ngDay" value="'+esc(goal.day)+'"></label>'+
  '<label class="al-row">起きる時刻<input type="time" id="ngWake" value="'+esc(goal.wake)+'"></label><p class="sh-note" id="ngPreview" role="status"></p>'+
  '<div class="sh-btns"><button class="delbtn" id="ngBack">戻る</button><button class="savebtn" id="ngSave">この一晩の目標を保存</button></div>',null);
 const read=()=>({day:$('ngDay').value,wake:$('ngWake').value});
 const preview=()=>{const times=nightTimes(read()),valid=times&&times.wake>Date.now();$('ngSave').disabled=!valid;
  $('ngPreview').textContent=valid?nightClock(times.read)+' 熊谷手帳 → '+nightClock(times.bed)+' 就寝 → '+nightClock(times.wake)+' 起床。アプリ内でお知らせします。':'これから起きる日と時刻を選んでください。';};
 $('ngDay').oninput=preview;$('ngWake').oninput=preview;preview();
 $('ngBack').onclick=closeSub;$('ngSave').onclick=()=>{
  const target=read();if(!(nightTimes(target)?.wake>Date.now()))return preview();
  mutate(()=>{state.nightGoal={...target,ts:Math.max(Date.now(),Number(state.nightGoal?.ts||0)+1)};});
  if(localSaveFail){$('ngPreview').textContent='端末に保存できませんでした。もう一度押してください。';return;}
  closeSub();sleepBarTick();toast(target.day+' '+target.wake+' 起床の目標を保存しました');
 };
}
function nightGoalLink(){
 const match=/^#sleep-goal=(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(location.hash);
 if(!match||!state)return;
 const goal={day:match[1],wake:match[2]};
 if(nightTimes(goal)){openNightGoal(goal);history.replaceState(history.state,'',location.pathname+location.search);}
}
window.addEventListener('hashchange',nightGoalLink);
window.addEventListener('pageshow',()=>{nightGoalLink();sleepBarTick();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sleepBarTick();});
