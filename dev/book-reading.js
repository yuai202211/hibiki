/* Three ten-minute reviews. Reading sessions use the existing synced rlog collection. */
var BR_SLOTS=[['wake','🌅','起床後'],['before','🚀','最初の行動の前'],['bed','🌙','就寝前']],BR_LIMIT=600000,BR_VIEW='',BR_NOTICE='',BR_CLEAN_AT=0;
var BR_DAY_CACHE=null;
function brWakeFromEntries(now,today){let latest='2026-11-27';const sleep=x=>x&&[x.k].concat(x.kx||[]).includes('sleep');
for(const d of Object.keys(state.entries||{})){if(d<'2026-11-26'||d>today)continue;for(const en of Object.values(state.entries[d]||{})){if(!en||en.del||en.noT||en.pe)continue;
const accept=(s,e,offset,days)=>{if(!/^\d{2}:\d{2}$/.test(s||'')||!/^\d{2}:\d{2}$/.test(e||''))return;const sd=addDays(d,offset),wd=addDays(sd,days),start=new Date(sd+'T'+s+':00').getTime(),end=new Date(wd+'T'+e+':00').getTime();if(end>start&&end<=now&&wd<=today&&wd>latest)latest=wd;};
if(sleep(en))accept(en.s,en.e,0,Number(en.ed)||((en.e&&en.s&&en.e<en.s)?1:0));
for(const a of en.acts||[]){if(!a||a.del||!sleep(a))continue;if(a.s&&a.e){const offset=en.s&&a.s<en.s&&(Number(en.ed)>0||!en.e||en.e<en.s)?1:0;accept(a.s,a.e,offset,a.e<a.s?1:0);}else if(a.w)accept(en.s,en.e,0,Number(en.ed)||((en.e&&en.s&&en.e<en.s)?1:0));}
}}return latest;}
function brDay(){const now=Date.now(),today=todayStr(),version=state.updatedAt;if(version&&BR_DAY_CACHE&&BR_DAY_CACHE.entries===state.entries&&BR_DAY_CACHE.prep===state.prep&&BR_DAY_CACHE.rlog===state.rlog&&BR_DAY_CACHE.today===today&&BR_DAY_CACHE.version===version&&now-BR_DAY_CACHE.at<30000)return BR_DAY_CACHE.day;
let day='2026-11-27';const sleeps=sleepSessions();for(const d of Object.keys(sleeps)){if(d<day||d>today)continue;if(sleeps[d].some(x=>x.e&&new Date(d+'T'+x.e+':00').getTime()<=now))day=d;}
const wakeDay=brWakeFromEntries(now,today);if(wakeDay>day)day=wakeDay;
// Explicit first-action progress also starts the day when sleep was not classified.
for(const d of Object.keys(state.prep||{})){const p=state.prep[d];if(!p||p.del||d<=day||d>today)continue;const started=Number(p.fpStart)>0&&Number(p.fpStart)<=now,awake=Number(p.brWakeAt)>0&&Number(p.brWakeAt)<=now;if(awake||(p.fp&&(started||!!(p.dd||[])[0])))day=d;}
// A saved reading day stays open across midnight until a later wake record exists.
for(const x of Object.values(state.rlog||{})){if(x&&x.br&&!x.del&&x.brDay>day&&x.brDay<=today)day=x.brDay;}
BR_DAY_CACHE={entries:state.entries,prep:state.prep,rlog:state.rlog,today,version,at:now,day};return day;}

function brEditTime(row){return Math.max(Date.now(),(Number(row&&row.ts)||0)+1);}
function brBeginDay(d){if(d!==todayStr()||d<=brDay())return false;const now=Date.now();BR_DAY_CACHE=null;brWrite(()=>{state.prep=state.prep||{};state.prep[d]=Object.assign({},state.prep[d],{brWakeAt:now,ts:brEditTime(state.prep[d])});});return true;}
function brBeginDayAsk(){const d=todayStr();openSub('<div class="sh-time"><span>🌅 起床して、今日の手帳タイムへ</span></div><p class="sh-note">'+esc(d)+'の3回を始めます。前日の読書・ひと言は残り、睡眠時刻は変更しません。</p><div class="br-gate"><button class="savebtn" id="brBeginYes">今日の3回へ切り替える</button><button class="br-secondary" id="brBeginNo">まだ就寝前なので戻る</button></div>',null);$('brBeginNo').onclick=closeSub;$('brBeginYes').onclick=()=>{brBeginDay(d);closeSub();brOpen();};}

function brSlots(d){return d==='2026-11-27'?BR_SLOTS.filter(x=>x[0]==='bed'):BR_SLOTS;}
function brExpected(d,slot){return brSlots(d).some(x=>x[0]===slot);}
function brSlot(id){return BR_SLOTS.find(x=>x[0]===id);}
function brLabel(x){const s=brSlot(x&&x.brSlot);return (x&&x.brNoteOnly?'熊谷手帳のひと言':'熊谷手帳を読む')+(s?'（'+s[2]+'）':'');}
function brLogs(d,slot){return Object.entries(state.rlog||{}).filter(([id,x])=>x&&x.br&&!x.del&&!x.brReset&&!x.brNoteOnly&&(!d||x.brDay===d)&&(!slot||x.brSlot===slot)).map(([id,x])=>Object.assign({id},x)).sort((a,b)=>(a.brStart||0)-(b.brStart||0));}
function brActive(){return brLogs().filter(x=>x.brStart&&!x.brEnd).sort((a,b)=>b.brStart-a.brStart)[0]||null;}
function brReflectionValid(v){const t=String(v||'').trim();return Array.from(t).length>=5&&!/^(ok|はい|いいえ|読んだ|全部読んだ|読みました|全部読みました|完了しました|確認しました|おわりました|チェックしました)[\s！!。．.]*$/i.test(t);}
function brDone(d,s){return brLogs(d,s).some(x=>x.brDone&&x.brEnd&&(x.brReviewed||brReflectionValid(x.brReflection)));}
function brElapsed(x,now){return Math.max(0,(x.brEnd||now||Date.now())-x.brStart);}
function brTotal(d,s){return brLogs(d,s).reduce((n,x)=>n+brElapsed(x),0);}
function brClock(ms){const s=Math.max(0,Math.floor(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function brTime(ms){const n=new Date(ms);return pad(n.getHours())+':'+pad(n.getMinutes());}
function brStamp(ms){const n=new Date(ms);return fmt(n)+'T'+brTime(ms);}

function brWrite(fn){mutate(fn);try{ntfKick();}catch(e){}brRefresh();}
function brStart(slot){if(!brSlot(slot)||!brExpected(brDay(),slot))return false;const active=brActive();if(active){brOpen();toast('いま読んでいる回を、完了か中断にしてください');return false;}
const d=brDay();if(brDone(d,slot)){toast('この回は読了済みです。直す場合は「履歴・修正」へ');return false;}
const pending=brLogs(d,slot).find(x=>x.brReview&&!x.brDone);if(pending&&brTotal(d,slot)>=BR_LIMIT){brReview(pending.id);return false;}
const now=Date.now(),id='br-'+d+'-'+slot+'-'+now+'-'+Math.random().toString(36).slice(2);
brWrite(()=>{state.rlog=state.rlog||{};state.rlog[id]={br:1,brDay:d,brSlot:slot,brStart:now,brEnd:0,brDone:0,r:'book-reading-'+slot,d:fmt(new Date(now)),s:brTime(now),e:'',m:0,t:'',ts:now};});
BR_NOTICE='';brOpen();toast('📖 手帳タイムを始めました。読む時間を10分、確保しましょう');return true;}
function brStop(id,done){const x=(state.rlog||{})[id];if(!x||x.del||!x.br||x.brEnd)return false;
if(done&&brTotal(x.brDay,x.brSlot)<BR_LIMIT){toast('読む時間を10分確保しましょう。中断・再開もできます');return false;}
const now=Date.now();if(now-x.brStart>18*3600000){brEdit(id);toast('終了時刻を確認して保存してください');return false;}
brWrite(()=>{const y=state.rlog[id];if(!y||y.del||y.brEnd)return;state.rlog[id]=Object.assign({},y,{brEnd:now,brDone:0,brReview:done?1:0,e:brTime(now),m:Math.round(Math.max(0,now-y.brStart)/60000),ts:brEditTime(y)});});
if(done)brReview(id);else toast('読んだ時間を記録しました。続きは「再開する」から');return true;}
function brCardHtml(dedicated,onlySlot){if(!dedicated&&!(topView==='diary'&&ui.tab==='di'&&ui.date===todayStr()))return '';const d=brDay(),slots=brSlots(d),done=slots.filter(x=>brDone(d,x[0])).length,active=brActive();
return '<section class="br-card" id="'+(onlySlot?'brDiaryCard':'brCard')+'" data-brday="'+esc(d)+'"><div class="br-head"><b>📖 熊谷手帳を読む</b><span>'+done+' / '+slots.length+' 回</span></div><p class="br-intro">自分で書いた中身を、すべて読み返す。<br><strong>1回10分</strong>、今日の行動につなげよう。</p>'+(slots.length===1?'<p class="br-hint">今日は就寝前の1回から。明日から3回です。</p>':'')+'<small class="br-date">'+esc(d)+'の手帳タイム · 起床・最初の行動で次の1日へ（0時では切り替わりません）</small>'+
(d<todayStr()?'<button type="button" class="br-secondary" data-br-begin>🌅 起床済み・今日の3回へ</button>':'')+
(active&&active.brDay!==d?'<div class="br-carry">'+esc(active.brDay)+'の読書が続いています。<button type="button" data-br-edit="'+esc(active.id)+'">終了時刻を確認</button></div>':'')+
slots.filter(x=>!onlySlot||x[0]===onlySlot).map(([slot,ic,lb])=>{const logs=brLogs(d,slot),ok=brDone(d,slot),review=brTotal(d,slot)>=BR_LIMIT&&logs.find(x=>x.brReview&&!x.brDone),running=active&&active.brDay===d&&active.brSlot===slot,total=brTotal(d,slot);return '<div class="br-row'+(ok?' done':running?' running':'')+'"><div class="br-row-head"><b>'+ic+' '+lb+'</b><span>'+(ok?'✓ 読了':running?'読んでいます':review?'振り返り待ち':'10分')+'</span></div>'+
('<div class="br-time"><span data-br-clock="'+slot+'">'+brClock(total)+'</span><small>読んだ時間</small></div>')+
(running?'<p class="br-hint" data-br-hint>'+ (total>=BR_LIMIT?'10分経ちました。全部読めたら、手帳を閉じて振り返ろう。':'あと '+brClock(BR_LIMIT-total)+'。ひとつずつ、読み返そう。')+'</p><div class="br-actions"><button type="button" class="br-primary" data-br-stop="'+esc(active.id)+'"'+(total<BR_LIMIT?' disabled':'')+'>読み終えて確認へ</button><button type="button" class="br-secondary" data-br-pause="'+esc(active.id)+'">中断する</button></div>':ok?'<p class="br-finished">'+(slot==='before'?'準備できた。最初の一歩へ！':slot==='bed'?'今日も読み返せた。おつかれさま。':'夢を思い出せた。今日を始めよう。')+'</p>':review?'<button type="button" class="br-primary" data-br-review="'+esc(review.id)+'">✎ 振り返りを仕上げる</button>':'<button type="button" class="br-primary" data-br-start="'+slot+'"'+(active?' disabled':'')+'>'+(logs.length?'▶ 再開する':'📖 読み始める')+'</button>')+
(logs.length?'<button type="button" class="br-history" data-br-reset="'+slot+'">↺ リセット</button>':'')+
(logs.length?'<button type="button" class="br-history" data-br-history="'+slot+'">履歴・修正</button>':'')+'</div>';}).join('')+'<p class="br-foot">10分読む → 手帳を閉じてひと言 → 読了。<br>ひと言は「手帳」の「ひと言・履歴」に保存します。入力時間は、読む時間に含めません。</p></section>';}
function brBind(root){const card=root&&root.querySelector('#brCard,#brDiaryCard');if(!card)return;const begin=card.querySelector('[data-br-begin]');if(begin)begin.onclick=brBeginDayAsk;card.querySelectorAll('[data-br-reset]').forEach(b=>b.onclick=()=>brResetAsk(card.dataset.brday,b.dataset.brReset));card.querySelectorAll('[data-br-start]').forEach(b=>b.onclick=()=>brStart(b.dataset.brStart));card.querySelectorAll('[data-br-stop]').forEach(b=>b.onclick=()=>brStop(b.dataset.brStop,true));card.querySelectorAll('[data-br-pause]').forEach(b=>b.onclick=()=>brStop(b.dataset.brPause,false));card.querySelectorAll('[data-br-history]').forEach(b=>b.onclick=()=>brHistory(card.dataset.brday,b.dataset.brHistory));card.querySelectorAll('[data-br-edit]').forEach(b=>b.onclick=()=>brEdit(b.dataset.brEdit));card.querySelectorAll('[data-br-review]').forEach(b=>b.onclick=()=>brReview(b.dataset.brReview));}
function brNextSlot(d){const active=brActive();if(active&&active.brDay===d)return active.brSlot;return (brSlots(d).find(x=>!brDone(d,x[0]))||[])[0]||'';}
function brJump(){return fpCurrent()&&$('brDiaryCard')?'book':'last';}
function brDiaryHtml(){
  if(!fpCurrent()||FP_EDIT)return '';
  const d=brDay();
  if(fpEnabled()&&!(fpRecord(d)?.dd||[])[0])return '';
  const slot=brNextSlot(d);
  if(slot)return brCardHtml(true,slot);
  if(d<bizDay())return '<div id="brDiaryCard" data-brday="'+esc(d)+'"><button class="br-secondary" data-br-begin>📖 熊谷手帳・起床済みなら今日の3回へ</button></div>';
  return '';
}
function brRefresh(){
  const full=$('brCard'),inline=$('brDiaryCard'),pane=$('pane');
  if(full){full.outerHTML=brCardHtml(true);brBind($('page'));}
  if(pane&&fpCurrent()){
    if(inline)inline.outerHTML=brDiaryHtml();
    else pane.insertAdjacentHTML('afterbegin',brDiaryHtml());
    brBind(pane);
  }
  BR_VIEW=brDay();
}
function brOpen(){if(!$('page'))return;if(!$('page').classList.contains('open')&&$('brDiaryCard')){brRefresh();return;}bnOpen(null,'today');}
function brTick(){if(document.hidden)return;if(typeof bnRefreshReceived==="function")bnRefreshReceived();const d=brDay();
if(fpCurrent()&&!$('brDiaryCard')&&BR_VIEW!==bizDay()&&!fpBusy()){brRefresh();BR_VIEW=bizDay();}
for(const card of [$('brCard'),$('brDiaryCard')]){if(!card)continue;if(card.dataset.brday!==d){if(!fpBusy())brRefresh();return;}
for(const el of card.querySelectorAll('[data-br-clock]'))el.textContent=brClock(brTotal(d,el.dataset.brClock));
const a=brActive(),hint=card.querySelector('[data-br-hint]');if(a&&hint&&a.brDay===d){const total=brTotal(d,a.brSlot);hint.textContent=total>=BR_LIMIT?'10分経ちました。全部読めたら、手帳を閉じて振り返ろう。':'あと '+brClock(BR_LIMIT-total)+'。ひとつずつ、読み返そう。';const button=card.querySelector('[data-br-stop]');if(button)button.disabled=total<BR_LIMIT;if(total>=BR_LIMIT&&BR_NOTICE!==a.id){BR_NOTICE=a.id;toast('📖 10分経ちました。全部読めたら「読み終えて確認へ」');}}
}}

function brGate(slot,go){if(slot==='before')brBeginDay(todayStr());if(!brExpected(brDay(),slot)||brDone(brDay(),slot)){go();return;}const s=brSlot(slot),active=brActive();openSub('<div class="sh-time"><span>'+s[1]+' '+s[2]+'に、手帳を10分</span></div><p class="sh-note">自分で書いた中身を、すべて読み返しましょう。</p><div class="br-gate"><button type="button" class="savebtn" id="brGateRead">📖 手帳を読む</button><button type="button" class="br-secondary" id="brGateSkip">'+(active?'読書を中断して、':'今回は')+(slot==='bed'?'そのまま寝る':'先に行動を始める')+'</button></div>',null);
$('brGateRead').onclick=()=>{closeSub();if(brActive())brOpen();else brStart(slot);};$('brGateSkip').onclick=()=>{closeSub();const a=brActive();if(a&&!brStop(a.id,false))return;go();};}
function brHistory(d,slot){const logs=brLogs(d,slot);openSub('<div class="sh-time"><span>📖 '+esc(brSlot(slot)[2])+' · 履歴・修正</span></div><div class="br-log-list">'+logs.map(x=>'<button type="button" class="br-log" data-br-log="'+esc(x.id)+'"><b>'+esc(x.d)+' '+esc(x.s)+' → '+esc(x.e||'読書中')+'</b><span>'+brClock(brElapsed(x))+' · '+(x.brDone?'✓ 全部読んだ':x.brEnd?'中断':'読書中')+'　✎ 編集</span></button>').join('')+'</div><button type="button" class="br-secondary" id="brHistClose">閉じる</button>',null);$('sheet2').querySelectorAll('[data-br-log]').forEach(b=>b.onclick=()=>brEdit(b.dataset.brLog));$('brHistClose').onclick=closeSub;}
function brEdit(id){const x=(state.rlog||{})[id];if(!x||!x.br||x.del)return;const snap=JSON.stringify(x);
openSub('<div class="sh-time"><span>✎ '+esc(brLabel(x))+'</span></div><form id="brEditForm" class="br-edit"><label>何日分の手帳タイム？<input type="date" id="brEditDay" value="'+esc(x.brDay)+'" max="'+todayStr()+'"></label><label>読み始めた日時<input type="datetime-local" id="brEditStart" value="'+brStamp(x.brStart)+'"></label><label>読み終えた日時（読書中なら空欄）<input type="datetime-local" id="brEditEnd" value="'+(x.brEnd?brStamp(x.brEnd):'')+'"></label><label class="br-check"><input type="checkbox" id="brEditDone"'+(x.brDone?' checked':'')+'>全部読んだ</label><p id="brEditError" role="alert"></p><button type="submit" class="savebtn">変更を保存</button><button type="button" class="br-secondary" id="brEditNote">ひと言を追記・編集</button><div class="br-actions"><button type="button" class="br-secondary" id="brEditCancel">戻る</button><button type="button" class="delbtn" id="brEditDelete">この記録を削除</button></div></form>',null);
$('brEditNote').onclick=()=>bnEdit(id);$('brEditCancel').onclick=()=>brHistory(x.brDay,x.brSlot);$('brEditForm').onsubmit=e=>{e.preventDefault();const error=brSaveEdit(id,snap,$('brEditDay').value,$('brEditStart').value,$('brEditEnd').value,$('brEditDone').checked);if(error){$('brEditError').textContent=error;return;}closeSub();toast('✓ 手帳タイムを修正しました');};
let armed=false;$('brEditDelete').onclick=()=>{if(!armed){armed=true;$('brEditDelete').textContent='本当に削除する';return;}const current=(state.rlog||{})[id];if(!current||JSON.stringify(current)!==snap){$('brEditError').textContent='別の画面で更新されました。開き直してください。';return;}brWrite(()=>{state.rlog[id]=Object.assign({},current,{del:1,ts:brEditTime(current)});});closeSub();toast('記録を削除しました');};}
function brSaveEdit(id,snap,d,start,end,done){const x=(state.rlog||{})[id];if(!x||x.del||JSON.stringify(x)!==snap)return '別の画面で更新されました。開き直してください。';
const s=start===brStamp(x.brStart)?x.brStart:new Date(start).getTime(),e=end?(x.brEnd&&end===brStamp(x.brEnd)?x.brEnd:new Date(end).getTime()):0,now=Date.now();if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>todayStr()||!Number.isFinite(s)||s>now)return '日付と開始日時を確認してください。';if(end&&(!Number.isFinite(e)||e<s||e>now||e-s>18*3600000))return '終了日時を確認してください（開始から18時間以内）。';if(done&&!e)return '全部読んだ場合は、終了日時も入れてください。';const active=brActive();if(!e&&active&&active.id!==id)return 'ほかの回を読書中です。先に終了してください。';
if(done&&(!(x.brReviewed||brReflectionValid(x.brReflection))||brLogs(d,x.brSlot).filter(y=>y.id!==id).reduce((n,y)=>n+brElapsed(y),0)+e-s<BR_LIMIT))return '読了には、10分読むことと内容の振り返りが必要です。';
brWrite(()=>{state.rlog[id]=Object.assign({},x,{brDay:d,brStart:s,brEnd:e,brDone:done?1:0,brReview:done||!e?0:(x.brReview||0),d:fmt(new Date(s)),s:brTime(s),e:e?brTime(e):'',m:e?Math.round((e-s)/60000):0,ts:brEditTime(x)});});return '';}
function brNotifications(add,t,d1){const C=ntfCfg();if(!C.on.book)return;const now=Date.now(),A=alarmCfg();for(const d of [t,d1]){const wake=ntfAt(d,A.wake).getTime(),wakeDay=d,bed=ntfAt(d,A.bed).getTime(),bedDay=d===todayStr()&&bed>=now?brDay():(hmMin(A.bed)<720?addDays(d,-1):d);
if(brExpected(wakeDay,'wake')&&!brDone(wakeDay,'wake'))add('book-wake|'+wakeDay,wake,'📖 起床後、熊谷手帳を10分','自分で書いた中身を、すべて読み返そう。');
if(!brDone(bedDay,'bed'))add('book-bed|'+bedDay,bed-10*60000,'📖 就寝前、熊谷手帳を10分','今日の夢と行動を読み返してから、おやすみ。');}
const a=brActive();if(a){const previous=brLogs(a.brDay,a.brSlot).filter(x=>x.id!==a.id).reduce((n,x)=>n+brElapsed(x),0),at=a.brStart+Math.max(0,BR_LIMIT-previous);if(at>=now-180000)add('book-timer|'+a.id,at,'📖 手帳タイム、10分経ちました','全部読めたら、手帳を閉じて内容をひと言で振り返ろう。');}}
function brReview(id){const x=(state.rlog||{})[id];if(!x||x.del||!x.brEnd)return;const snap=JSON.stringify(x);let draft=bnText(x);try{draft=localStorage.getItem(bnDraftKey(id))||draft;}catch(e){}
openSub('<div class="sh-time"><span>📖 手帳を閉じて、ひと言</span></div><form id="brReviewForm" class="br-edit"><p class="br-review-intro">読んだ内容から、覚えておきたいことを1つ思い出そう。</p><small>「読んだ」だけではなく、手帳に書いた夢・言葉・行動をひと言で。入力した文章は「手帳」の「ひと言・履歴」に保存し、あとで読み返せます。入力時間は読む10分に含みません。</small><label>今回、覚えておきたいこと<textarea id="brReflection" autocomplete="off" rows="3" maxlength="500" placeholder="例：目先の作業だけでなく、今年の目標につながる一歩を選ぶ">'+esc(draft)+'</textarea></label><label class="br-check"><input type="checkbox" id="brConfirmRead">今回も、手帳の中身をすべて読み返した</label><p id="brReviewError" role="alert"></p><button type="submit" class="savebtn">ひと言を保存して読了にする</button><button type="button" class="br-secondary" id="brReviewLater">あとで振り返る</button></form>',null);
$('brReflection').oninput=()=>{try{localStorage.setItem(bnDraftKey(id),$('brReflection').value);}catch(e){}};$('brReviewLater').onclick=()=>{$('brReflection').value='';closeSub();};
$('brReviewForm').onsubmit=e=>{e.preventDefault();const error=brSaveReview(id,$('brReflection').value,$('brConfirmRead').checked,snap);if(error){$('brReviewError').textContent=error;return;}$('brReflection').value='';closeSub();toast('✓ 読んで、思い出せた。今日の自分につながりました。');};}
function brSaveReview(id,text,confirmed,snap){const x=(state.rlog||{})[id];if(!x||x.del||!x.brEnd)return '記録が変わりました。開き直してください。';if(snap&&JSON.stringify(x)!==snap)return '別の画面で更新されました。開き直してください。';if(x.brDone)return '';if(brTotal(x.brDay,x.brSlot)<BR_LIMIT)return '読む時間が10分に届いていません。再開して読み返しましょう。';if(!brReflectionValid(text))return '手帳に書いた具体的な内容を、5文字以上でひと言お願いします。';if(!confirmed)return '中身をすべて読み返したことを確認してください。';
brWrite(()=>{state.rlog[id]=Object.assign({},state.rlog[id],{brDone:1,brReview:0,brReviewed:1,brNote:String(text).trim(),ts:brEditTime(x)});});try{localStorage.removeItem(bnDraftKey(id));}catch(e){}return '';}
var brSleepBase=quickSleepStart;quickSleepStart=function(){if(openSleep())return brSleepBase.apply(this,arguments);brGate('bed',()=>brSleepBase());};
var brWakeBase=quickWake;quickWake=function(){const had=!!openSleep(),result=brWakeBase.apply(this,arguments);if(had&&!openSleep()&&brExpected(brDay(),'wake')&&!brDone(brDay(),'wake')){brOpen();toast('🌅 おはよう。熊谷手帳を読む10分から始めよう。');}return result;};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){brRefresh();brTick();}});
setInterval(brTick,1000);

function brResetAsk(d,slot){const snap=JSON.stringify(brLogs(d,slot));openSub('<div class="sh-time"><span>↺ '+esc((brSlot(slot)||[])[2]||'手帳タイム')+'をリセット</span></div><p class="sh-note">この回の計測・読了状態を0に戻します。保存済みのひと言は残ります。</p><div class="br-gate"><button class="savebtn" id="brResetYes">計測を0に戻す</button><button class="br-secondary" id="brResetNo">戻る</button></div>',null);$('brResetNo').onclick=closeSub;$('brResetYes').onclick=()=>{if(JSON.stringify(brLogs(d,slot))!==snap){toast('別の画面で更新されました。開き直してください');return;}brResetSlot(d,slot);closeSub();toast('✓ 計測を0に戻しました');};}
function brResetSlot(d,slot){const logs=brLogs(d,slot);if(!logs.length)return false;brWrite(()=>{for(const x of logs){state.rlog[x.id]=Object.assign({},state.rlog[x.id],{brReset:1,brDone:0,brReview:0,s:'',e:'',m:0,ts:brEditTime(state.rlog[x.id])});}});return true;}
