// A paper owns the editable responses; the campaign and tower keep their own rounds.
const allForms=['单选','多选','判断','填空','排序','连线']
function paperChoice(x,values){
 return x.type==='填空'?values.join('；'):x.type?values.join(''):values.slice().sort().join('')
}
function completeValue(x,values){
 if(!values?.length)return false
 if(x.type==='填空')return values.length===blanks(x.q)&&values.every(v=>v.trim()&&!v.includes('；'))
 if(x.type)return values.length===x.o.length&&values.every(Boolean)
 return values.some(Boolean)
}
function checkPaper(s){
 for(const p of [s.session,s.lastPaper]){
  if(p==null)continue
  if(!p||p.before!=null&&(!natural(p.before)||p.before>s.bank.length)||typeof p.exam!=='boolean'||typeof p.title!=='string'||p.title.length>120||
   !Array.isArray(p.ids)||!p.ids.length||p.ids.length>s.bank.length||new Set(p.ids).size!==p.ids.length||
   !p.ids.every(i=>natural(i)&&i<s.bank.length)||!natural(p.at)||p.at>=p.ids.length||
   !Array.isArray(p.entries)||p.entries.length!==p.ids.length||!natural(p.deadline)||!natural(p.limit)||p.limit>86400000||
   !!p.deadline!==!!p.limit||p.deadline>8640000000000000||!!p.finished!==(p===s.lastPaper))dataError()
  p.entries.forEach((a,k)=>{
   if(a===null)return
   const x=s.bank[p.ids[k]],n=x.o.length
   if(!a||!natural(a.ms)||!natural(a.hints)||a.hints>2||p.exam&&(a.locked||a.hints)||
      !Array.isArray(a.order)||a.order.length!==n||new Set(a.order).size!==n||a.order.some(i=>!natural(i)||i>=n)||
      !Array.isArray(a.values)||a.values.some(v=>typeof v!=='string')||a.locked&&!completeValue(x,a.values))dataError()
   const v=a.values
   if(x.type==='填空'){
    if(v.length>blanks(x.q)||v.some(t=>t.length>200))dataError()
   }else if(v.length>(!x.type&&x.a.length===1?1:n)||new Set(v.filter(Boolean)).size!==v.filter(Boolean).length||
    v.some(t=>!(x.type==='连线'&&t==='')&&(t.length!==1||!letters.slice(0,n).includes(t))))dataError()
  })
 }
}
function guardExam(){
 const p=state?.session
 if(!p?.exam||p.finished||updateDeadline())return false
 modal('本轮还未交卷',`<p>交卷前暂不开放本题库的答案、讲解与其他答题模式。已作答 ${paperDone(p).length} / ${p.ids.length} 题。</p>
 <nav>${btn('继续考试','resumePaper()','gold')+btn('检查并交卷','resumePaper(); if(state.session) requestHandIn()')+btn('暂时离开','closePanel()')}</nav>`)
 return true
}
function paperSetup(){
 const p=state.session,groups=topicGroups()
 modal('刷题练习',`${p?`<div class="resumePaper"><b>${esc(p.title)}</b> · 已答 ${paperDone(p).length} / ${p.ids.length}
 <button class="gold" id="continuePaper" onclick="resumePaper()">继续上次练习</button>
 <small>${p.deadline?'截止 '+new Date(p.deadline).toLocaleString('zh-CN'):'暂存于当前题库'}</small></div>`:''}
 <div class="formLine"><label>练习范围<select id="range"><option value="all">全部题目</option><option value="wrong">错题与提示题</option><option value="pins">收藏</option><option value="unknown">未掌握</option><option value="topic">自选知识点</option></select></label>
 <label>出题方式<select id="ordering"><option value="random">随机</option><option value="original">原始顺序</option><option value="smart">智能推荐</option></select></label></div>
 <div id="scopeTopics" hidden>${groups.map((g,i)=>`<label><input type="checkbox" value="${i}"> ${esc(g.chapter)} · ${esc(g.topic)}（${g.ids.length}）</label>`).join('')}</div>
 <div class="formGrid">${allForms.map(form=>`<label><input type="checkbox" value="${form}" checked> ${form}</label>`).join('')}</div>
 <div class="formLine"><label>题目数量<select id="quantity"><option value="all">全部</option><option>10</option><option>20</option><option>50</option><option value="other">自订</option></select></label>
 <label id="customRow" hidden>自订题数<input id="customCount" type="number" min="1" max="1000" value="15"></label>
 <label>限时（分钟）<input id="timeLimit" type="number" min="0" max="1440" step="1" value="0"></label></div>
 <small>0 表示不限时。限时开始后，暂离和刷新都不会暂停倒计时。到时按已填写的完整答案交卷。</small>
 <p class="goldText" id="eligible" role="status"></p>
 <div class="giftList paperStart">
 <button id="checkNow">${icon('book')}<span>每题答完就看<small>立即公布答案，已核对题目不能改分。</small></span></button>
 <button id="checkEnd">${icon('clock')}<span>全部交卷后看<small>可返回修改，交卷后统一公布答案和解析。</small></span></button>
 </div>${state.lastPaper&&!p?.exam?btn('上次成绩与解析','previousPaper()','link'):''}`)
 function pool(){
  const range=$('range').value
  const filter=new Set(Array.from(document.querySelectorAll('.formGrid input:checked'),el=>el.value))
  const topics=new Set(Array.from(document.querySelectorAll('#scopeTopics input:checked')).flatMap(el=>groups[+el.value].ids))
  const ids=state.bank.flatMap((x,i)=>filter.has(kind(x))&&({
   all:true,wrong:state.log[i][2],pins:state.pins.includes(i),unknown:state.study[i].level<2,topic:topics.has(i)
  })[range]?[i]:[])
  const q=$('quantity').value
  const count=q==='all'?ids.length:q==='other'?+$('customCount').value:+q
  const minutes=+$('timeLimit').value
  $('customRow').hidden=q!=='other';$('scopeTopics').hidden=range!=='topic'
  const issue=!ids.length?'没有符合条件的题目，请调整范围或题型。':
   !natural(count)||count<1||count>1000?'题数须为 1 至 1000 的整数。':
   !natural(minutes)||minutes>1440?'限时须为 0 至 1440 的整数。':''
  const n=Math.min(count,ids.length)
  $('eligible').textContent=issue||'符合 '+ids.length+' 题 · 本轮 '+n+' 题'+(minutes?' · '+minutes+' 分钟':' · 不限时')
  $('checkEnd').disabled=$('checkNow').disabled=!!issue
  return {ids,n,minutes,issue}
 }
 function launch(exam){
  const {ids,n,minutes,issue}=pool()
  if(issue)return
  const order=$('ordering').value
  const list=order==='smart'?recommend(state,ids,n).map(r=>r.id):(order==='random'?shuffled(ids):ids).slice(0,n)
  beginPaper(exam,list,'',minutes*60000)
 }
 $('panel').oninput=ev=>{if($('eligible')&&ev.target.matches('input,select'))pool()}
 $('checkNow').onclick=()=>launch(false);$('checkEnd').onclick=()=>launch(true)
 pool()
}
function beginPaper(exam,ids,title='',limit=0,restart=false){
 const prev=state.session
 if(!restart&&prev&&(prev.limit||prev.entries.some(a=>a?.locked||a?.flag||a?.values.some(Boolean)))&&!confirm('新一轮会替换上次未完成的练习。已核对的成绩会保留，未交卷的答案会清空。继续？'))return
 ids=[...new Set(ids)]
 if(!ids.length)return
 state.session={ids,exam,before:mastered(),title:title||zones[exam?7:6],at:0,entries:ids.map(()=>null),limit,deadline:limit?Date.now()+limit:0}
 resumePaper()
}
function paperDone(p){
 return p.ids.flatMap((id,i)=>(p.exam?completeValue(state.bank[id],p.entries[i]?.values):p.entries[i]?.locked)?[i]:[])
}
function resumePaper(){
 const p=state.session
 if(!p)return paperSetup()
 if(p.deadline&&p.deadline<=Date.now())return finalizePaper(true)
 round=newRound(p.exam?7:6,0,false,p.ids,0,p.title)
 round.paper=true
 if(!p.exam)round.score=p.ids.filter((id,k)=>p.entries[k]?.locked&&answerMatches(state.bank[id],paperChoice(state.bank[id],p.entries[k].values))).length
 round.list=[p.ids[p.at]];round.n=p.at
 battle()
}
function paperToolbar(){
 return `<div class="paperBar">
 <button onclick="movePaper(-1)" id="prevPaper">‹ 上一题</button><button onclick="openSheet()" id="sheetBtn">答题卡</button>
 <button onclick="toggleDoubt()" id="doubt">☆ 存疑</button><button onclick="movePaper(1)" id="nextPaper">跳过 ›</button>
 <button id="focusRead" onclick="focusStudy()">专注</button><span id="remaining"></span><button class="submitAll" onclick="requestHandIn()">交卷</button></div>`
}
function saveDraft(write=true){
 const p=state?.session
 if(!p||!round?.paper||screenName!=='battle'||!turn?.paperLoaded||turn.answered)return
 const a=p.entries[p.at]
 if(!a||turn.paperEntry!==a||a.locked||p.deadline&&Date.now()>=p.deadline)return
 a.ms=activeTimer.read()
 a.values=selected.slice()
 a.hints=turn.hints||0
 if(write)save()
}
function setPaperControls(){
 const p=state.session,a=p.entries[p.at]
 $('prevPaper').disabled=p.at===0
 $('nextPaper').disabled=p.at===p.ids.length-1
 $('nextPaper').textContent=a.locked||a.values.some(Boolean)?'下一题 ›':'跳过 ›'
 $('doubt').textContent=a.flag?'★ 已存疑':'☆ 存疑'
 $('doubt').setAttribute('aria-pressed',!!a.flag)
 $('sheetBtn').textContent='答题卡 '+paperDone(p).length+'/'+p.ids.length
 if(p.exam&&!turn.answered)$('go').textContent=p.at===p.ids.length-1?'确认交卷':'记录答案'
}
function hydratePaper(){
 const p=state.session,x=state.bank[turn.id]
 const a=p.entries[p.at]??={order:turn.order.slice(),values:selected.slice(),ms:0,hints:0}
 turn.hints=Math.max(turn.hints||0,a.hints)
 turn.order=a.order.slice()
 selected=a.values.slice()
 if(x.type==='填空')document.querySelectorAll('.blanks input').forEach((el,i)=>el.value=selected[i]||'')
 if(x.type)updateTask()
 else{
  document.querySelectorAll('.choice').forEach((b,i)=>b.setAttribute('aria-pressed',String(selected.includes(letters[turn.order[i]]))))
  $('go').disabled=!selected.length
 }
 turn.paperEntry=a;turn.paperLoaded=true
 if(a.locked){
  activeTimer.stop()
  showPaperFeedback(a)
 }else activeTimer.start(a.ms)
 setPaperControls()
 updateDeadline()
 save()
}

function toggleDoubt(){
 const p=state.session
 if(!p)return
 const a=p.entries[p.at]
 a.flag=!a.flag
 setPaperControls();save()
}
function jumpPaper(index){
 const p=state.session
 if(!p||index<0||index>=p.ids.length)return
 if(updateDeadline())return
 saveDraft(false);closePanel()
 p.at=index;round.list=[p.ids[index]];round.n=index
 question()
}
function movePaper(delta){if(state.session)jumpPaper(state.session.at+delta)}
function openSheet(){
 const p=state.session
 if(!p||updateDeadline())return
 saveDraft()
 const done=new Set(paperDone(p))
 modal('答题卡',`<p>已答 ${done.size}　未答 ${p.ids.length-done.size}　存疑 ${p.entries.filter(a=>a?.flag).length}</p>
 <small>${p.exam?'交卷前可改答案，填空、排序和连线需完整。':'已核对的题目只能回看。'}星号表示存疑。</small>
 <div class="sheet">${p.ids.map((_,i)=>`<button onclick="jumpPaper(${i})" class="${done.has(i)?'filled':''}" aria-label="第${i+1}题 ${done.has(i)?'已答':'未答'} ${p.entries[i]?.flag?'存疑':''}" aria-current="${i===p.at}">${i+1}${p.entries[i]?.flag?'★':''}</button>`).join('')}</div>
 <nav>${done.size<p.ids.length?btn('去第一道未答题','jumpPaper('+p.ids.findIndex((_,k)=>!done.has(k))+')'):''}${btn('继续答题','closePanel()')+btn('交卷','requestHandIn()','gold')}</nav>`)
}
function requestHandIn(){
 const p=state.session
 if(!p||updateDeadline())return
 saveDraft()
 const done=paperDone(p),n=p.ids.length-done.length,flag=p.entries.filter(a=>a?.flag).length
 modal('确认交卷？',`<p>${n?'还有 '+n+' 道未答，未答题在试卷中计零分，不写入掌握记录。':'全部题目已作答。'}${flag?'另有 '+flag+' 道存疑。':''}</p>
 <p>交卷后本轮成绩不能修改。</p><nav>${btn('返回检查','openSheet()')+btn('确认交卷','finalizePaper()','gold')}</nav>`)
}
function paperTick(){
 if(screenName==='battle'&&round?.paper&&state?.session)saveDraft()
}
addEventListener('pagehide',paperTick)
document.addEventListener('visibilitychange',()=>document.hidden?paperTick():updateDeadline())
function updateDeadline(){
 const p=state?.session
 if(!p?.deadline)return false
 const seconds=Math.ceil((p.deadline-Date.now())/1000)
 if(seconds<=0){finalizePaper(true);return true}
 if($('remaining')){
  $('remaining').textContent='剩 '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  $('remaining').classList.toggle('urgent',seconds<=60)
 }
 return false
}
setInterval(updateDeadline,400)
function commitItem(p,k){
 const id=p.ids[k],a=p.entries[k],x=state.bank[id]
 if(!completeValue(x,a?.values))return
 if(!p.exam&&a.locked)return
 const choice=paperChoice(x,a.values),ok=answerMatches(x,choice)
 const study=recordStudy(state,id,ok,!!a.hints,{ms:a.ms,hints:a.hints,mode:p.exam?'交卷核对':'逐题练习'})
 if(!p.exam)a.locked=true
 return study
}
function submitPaperAnswer(){
 const p=state.session
 if(!p||updateDeadline()||turn.answered)return
 const a=p.entries[p.at]
 if(!completeValue(state.bank[turn.id],selected)||a.locked)return
 saveDraft(false);activeTimer.stop()
 if(!p.exam){
  const study=commitItem(p,p.at)
  if(answerMatches(state.bank[turn.id],paperChoice(state.bank[turn.id],a.values)))round.score++
  save();showPaperFeedback(a,study);setPaperControls()
  return
 }
 save()
 if(p.at===p.ids.length-1){
  if(paperDone(p).length===p.ids.length)return finalizePaper(false,true)
  activeTimer.start(a.ms)
  return requestHandIn()
 }
 disableAnswers()
 turn.answered=turn.ready=true;turn.result={}
 $('response').hidden=false;$('feedback').textContent='答案已记录'
 $('go').disabled=false;$('go').textContent='下一题 →'
 setPaperControls()
}
function disableAnswers(){
 document.querySelectorAll('#quiz .choice,#task input,#task button').forEach(b=>b.disabled=true)
}
function paintChoices(x){
 const key=[]
 document.querySelectorAll('.choice').forEach((b,i)=>{
  const a=letters[turn.order[i]],right=x.a.includes(a)
  if(right)key.push(letters[i])
  if(right||selected.includes(a)){
   b.classList.add(right?'right':'incorrect')
   b.querySelector('b').textContent=right?'✓':'✕'
  }
 })
 return key
}
function showPaperFeedback(a,study){
 const p=state.session,id=turn.id,x=state.bank[id]
 const ok=answerMatches(x,paperChoice(x,a.values))
 turn.answered=turn.ready=true;turn.result={ok,study,assisted:!!a.hints}
 disableAnswers()
 if(x.type)markTask(x)
 const key=paintChoices(x),label=ok?(a.hints?'提示后答对':'回答正确'):'正确答案 '+(x.type?esc(answerText(x)):key.join(''))
 $('response').hidden=false;$('prompt').textContent='已核对 · 本题锁定'
 $('feedback').innerHTML=`<strong class="${ok?'ok':'bad'}">${label}</strong>${x.why?'<span>'+esc(x.why)+'</span>':''}`
 if(!ok)document.querySelector('.quizTop').insertAdjacentHTML('beforeend',reflectionButton(id))
 $('go').disabled=false
 $('go').textContent=paperDone(p).length===p.ids.length?'查看结算':p.at===p.ids.length-1?'检查未答':'下一题 →'
 renderPartner(turn.result)
 if(study)sound.play(ok?'hit':'hurt')
}
function nextPaper(){
 const p=state.session
 if(!p)return results(round,{})
 if(!p.exam&&paperDone(p).length===p.ids.length)return finalizePaper()
 if(p.at+1>=p.ids.length)return openSheet()
 jumpPaper(p.at+1)
}
function paperRound(p){
 const r=newRound(p.exam?7:6,0,false,p.ids,0,p.title)
 r.paper=true;r.before=p.before??null;r.n=p.ids.length;r.list=[];r.seen=p.ids.slice()
 r.timedOut=p.timedOut;r.pending=[];r.flags=[]
 for(const [i,id] of p.ids.entries()){
  const a=p.entries[i],x=state.bank[id]
  if(a?.flag)r.flags.push(id)
  if(!a||!completeValue(x,a.values)||!p.exam&&!a.locked){
   r.pending.push(id);r.miss.push(id);continue
  }
  const choice=paperChoice(x,a.values)
  r.history.push({id,choice})
  if(answerMatches(x,choice)){r.score++;if(!a.hints)r.first++}
  else r.miss.push(id)
  if(a.hints){r.assisted++;r.helped.push(id)}
 }
 r.attempted=r.n
 return r
}
function previousPaper(){
 if(!state.lastPaper||guardExam())return
 round=paperRound(state.lastPaper);results(round,{})
}
function finalizePaper(timeout=false,afterLast=false){
 const p=state?.session
 if(!p||p.finished)return
 const inRoom=screenName==='battle'&&round?.paper&&!!turn&&p.entries[p.at]===turn.paperEntry&&p.ids[p.at]===turn.id
 if(inRoom&&!timeout)saveDraft(false)
 p.finished=true;p.timedOut=timeout
 for(let k=0;k<p.ids.length;k++)if(p.exam||timeout)commitItem(p,k)
 const r=paperRound(p)
 state.session=null;state.lastPaper=p
 noteResult(r)
 save()
 if(inRoom){
  closePanel();activeTimer.stop();round=r
  if(afterLast){
   turn.answered=turn.ready=turn.end=true
   turn.result={ok:answerMatches(state.bank[turn.id],taskValue(state.bank[turn.id]))}
   disableAnswers()
   document.querySelectorAll('.paperBar button,#restartRound').forEach(b=>b.disabled=true)
   $('feedback').textContent='答案已记录'
   $('go').disabled=false;$('go').textContent='查看结算'
   return
  }
  results(round,{})
 }else if(timeout){
  if(screenName==='home')home()
  $('notice').textContent='本轮限时练习已自动交卷。可在刷题练习中查看上次成绩。'
 }
}
function paperResume(){
 const p=state?.session
 if(!p)return ''
 return `<div class="due row"><span>已暂存 · ${esc(p.title)}　已答 ${paperDone(p).length}/${p.ids.length}${p.deadline?'　截止 '+new Date(p.deadline).toLocaleString('zh-CN'):''}</span><button class="gold" onclick="resumePaper()">继续练习</button></div>`
}
function paperSummary(r){
 return `<p>${r.timedOut?'本轮到时自动交卷。':''}已作答 ${r.n-r.pending.length} 题，未答 ${r.pending.length} 题。${r.pending.length?'未答题计入试卷总题数，不写入掌握记录。':''}</p>
 ${r.pending.length?'<p>未答题　'+r.pending.map(id=>'#'+(id+1)).join(' · ')+'</p>':''}
 ${r.flags.length?'<p>存疑题　'+r.flags.map(id=>'#'+(id+1)).join(' · ')+'</p>':''}`
}
