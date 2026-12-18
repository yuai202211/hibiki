'use strict';
const fs=require('fs'),path=require('path');
module.exports=function(h){const rep=(a,b)=>{const n=h.split(a).length-1;if(n!==1)throw Error('book-reading anchor '+n+': '+a.slice(0,100));h=h.replace(a,b);};
rep("['read','📖','読書','#8b5e3c','S',0,'h']", "['read','📖','読書','#8b5e3c','S',0,'h'],['dreambook','📖','夢手帳タイム','#15803d','S',0,'h']");
rep("return Array.isArray(L)?L.filter(id=>{const k=kindOf(id);return k&&!k.off;}):[];", "return ['dreambook',...(Array.isArray(L)?L:[])].filter((id,i,a)=>{const k=kindOf(id);return a.indexOf(id)===i&&k&&!k.off;});");
rep("if(!top.length)return '';", "if(!top.length&&!qFixIds().length)return '';");
rep('pane.innerHTML=fpCardHtml()+html;','pane.innerHTML=fpCardHtml()+brDiaryHtml()+html;');
// Only the day-opening jump should prefer the handbook. Explicit record jumps and いま keep their target.
rep("&&!ui._jump)ui._jump='last';","&&!ui._jump)ui._jump=brJump();");
rep("ui._jump=ui._jump||'last';diJumpKick();","ui._jump=ui._jump||brJump();diJumpKick();");
rep("function diJumpRun(){const j=ui._jump;if(!j)return;delete ui._jump;",
    "function diJumpRun(){const j=ui._jump;if(!j)return;delete ui._jump;if(j==='book'&&brJump()==='book'){$('scr').scrollTop=0;return;}");
rep('prepBind(pane);fpBind(pane);','prepBind(pane);fpBind(pane);brBind(pane);');
rep("if(a==='start'){mutate(()=>{state.prep[d]=Object.assign({},state.prep[d],{fpStart:Date.now(),ts:Date.now()});});}","if(a==='start'){brGate('before',()=>{if(d!==todayStr())return;mutate(()=>{state.prep[d]=Object.assign({},state.prep[d],{fpStart:Date.now(),ts:Date.now()});});});}");
rep("rn:((rn[x.r]&&rn[x.r].n)||'ルーティン')","rn:(x.br?brLabel(x):((rn[x.r]&&rn[x.r].n)||'ルーティン'))");
rep('function openRlogSheet(rid,lid){','function openRlogSheet(rid,lid){if(lid&&(state.rlog||{})[lid]&&state.rlog[lid].br)return (state.rlog[lid].brNoteOnly||state.rlog[lid].brReset)?bnEdit(lid):brEdit(lid);');
rep('prep:1,wake:1,tb:1,','prep:1,wake:1,book:1,tb:1,');
rep("row('wake','🌞 起きる',tin('ntWake',A.wake))+","row('wake','🌞 起きる',tin('ntWake',A.wake))+row('book','📖 熊谷手帳を読む','起床・就寝前・10分の目安')+");
rep('if(on.wake){','try{brNotifications(add,t,d1);}catch(e){}\nif(on.wake){');
rep('<button class="nb" id="navDocs">','<button class="nb" id="navBookNotes"><svg viewBox="0 0 24 24"><path d="M3 4h8v16H3zM13 4h8v16h-8zM6 8h2M16 8h2"/></svg><span>手帳</span></button><button class="nb" id="navDocs">');
rep("const HOKA=[[", "const HOKA=[['navEarn','💴','稼ぐ',''],[");
rep('all.forEach(id=>{if(L.indexOf(id)<0)L.push(id);});return L;', 'all.forEach(id=>{if(L.indexOf(id)<0)L.push(id);});return bnNavOrder(L);');
rep("$('navMemo').onclick=()=>navGo(openMemoPage);", "$('navBookNotes').onclick=()=>navGo(()=>bnOpen());$('navMemo').onclick=()=>navGo(openMemoPage);");
rep("else if(pageMode==='kime')renderKimePage();", "else if(pageMode==='booknotes')bnRender();else if(pageMode==='kime')renderKimePage();");
rep("pageMode==='docs'?'docs':''", "pageMode==='booknotes'?'booknotes':pageMode==='docs'?'docs':''");
rep("open&&(pageMode==='srch'||", "open&&(pageMode==='booknotes'||pageMode==='srch'||");
rep("['navDocs','docs']", "['navBookNotes','booknotes'],['navDocs','docs']");
rep("for(const x of rlogList()){if(x.d!==ui.date||!x.s)continue;", "for(const x of rlogList()){if(!bnInDiary(x)||x.d!==ui.date||!x.s)continue;");
rep("['incar','🚙','車内']];", "['incar','🚙','車内'],['booknote','📖','手帳のひと言']];");
rep("for(const d in state.entries){if(d<d1||d>d2)continue;const eo=state.entries[d];", "const srEntries=bnSearchEntries();for(const d in srEntries){if(d<d1||d>d2)continue;const eo=srEntries[d];");
rep("const ty=en.mv?'move':en.k==='incar'?'incar':'stay';", "const ty=en.brNoteId?'booknote':en.mv?'move':en.k==='incar'?'incar':'stay';");
rep("const dm=hitRows?hitRows.reduce", "const dm=en.brNoteId?0:hitRows?hitRows.reduce");
rep("function srCard(x){const en=x.en,", "function srCard(x){if(x.en.brNoteId){const n=(state.rlog||{})[x.en.brNoteId];return n?bnCard(Object.assign({id:x.en.brNoteId},n),true):'';}const en=x.en,");
rep("p.querySelectorAll('[data-srd]').forEach", "bnBind(p);p.querySelectorAll('[data-srd]').forEach");
// Only identical edit times need a stable tie-breaker. Book rows contain flat scalar fields.
rep('if(!cur||((nu.ts||0)>(cur.ts||0)))out[k][id]=nu;', "if(!cur||((nu.ts||0)>(cur.ts||0))||(k==='rlog'&&nu.br&&cur.br&&nu!==cur&&nu.ts===cur.ts&&bookOrder(nu)>bookOrder(cur)))out[k][id]=nu;");
rep('function mergeStates(a,b){','function mergeStates(a,b){\nfunction bookOrder(row){return (row.del?2:row.brReset?1:0)+JSON.stringify(Object.keys(row).sort().map(k=>[k,row[k]]));}');
const js=['book-reading.js','book-notes.js','book-page.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n'),css=['book-reading.css','book-notes.css','book-page.css'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
rep('</style>',css+'\n</style>');rep('\nboot();','\n'+js+'\nboot();');return h;};
