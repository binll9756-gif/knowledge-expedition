function echoEntry(){return btn(icon('book')+' 回声教室','echoLobby()','classEntry')}
function classroom(board,actor=0,adversary=false,interaction=false){
 const sprite=(i,cls='')=>`<i aria-hidden="true" class="pupil p${i} ${cls}"></i>`
 return `<div class="classScene ${adversary?'withImp':''}" id="classScene">
  <div id="chalkboard">${board}</div>
  ${interaction?`<button class="actor" type="button" aria-label="听${pupilNames[actor]}讲述变化" onclick="askPupil()">${sprite(actor)}<span>${pupilNames[actor]} · 听我说</span></button>`:sprite(0,'resident')+sprite(1,'resident')}
  ${adversary?sprite(3,'imp'):interaction?'<i class="tuanzi mood1 classCat" aria-hidden="true"></i>':sprite(2,'resident')}
  <span id="schoolObject"></span>
 </div>`
}
function echoLobby(){
 if(guardExam())return
 const book=prepareEcho(),u=book.unit,stage=u.results.length
 const locked=echoLocked(book),resume=!!u.current
 const desc=['先凭直觉判断，完成 6 题后再看反馈。','和学生一起重排事件，看看什么发生了变化。','回声精灵带来 6 个新情境，交卷后揭晓。','隔日换一组情境，看看还能分清多少。']
 show(`<div class="row pageTitle"><div><small>星书学院　／　教育心理学</small><h2>回声教室</h2></div>
 <nav>${btn('知识树','knowledgeTree(state.echo)')+btn('学习报告','dataCenter(3,true)')+btn('回到首页','home()')}</nav></div>
 <div class="echoGrid"><div class="studyPanel">
 ${classroom('<span>情境实验课</span><strong>强化与惩罚</strong><small>追踪一次行为的前因与后果</small>')}
 <div class="classNote"><b>帮三位同学找回被打乱的课堂记录。</b>
 <p>观察老师做了什么，再观察同一行为以后出现的次数。每组 6 道，进度独立保存。初测、变式和复测交卷后统一揭晓。</p>
 <small>课堂情境与次数均为虚构练习，用于辨认概念。请勿将题中措施直接作为教学建议。</small></div>
 </div><div class="studyPanel lessonPath">
 <div class="kicker">课堂进度 · ${stage} / 4</div>
 ${echoStages.map((s,i)=>`<button class="lessonStep ${i===stage?'current':''}" onclick="${i<stage?'echoResults('+i+')':'startEcho()'}" ${i>stage||i===stage&&(locked||resume)?'disabled':''}><b>${i<stage?'✓':'0'+(i+1)}</b><span>${s}<small>${i<stage?'答对 '+echoCount(u.results[i])+' / 6 · 查看记录':i===3&&locked?'明天开放 · 暂不展示新题':desc[i]}</small></span></button>`).join('')}
 ${resume?btn('继续课堂 · '+u.current.answers.length+' / '+u.current.list.length,'echoTurn()','gold'):
  stage===4||locked?btn('巩固已学情境','echoPractice()','gold'):btn(stage?'开始'+echoStages[stage]:'开始初测','startEcho()','gold')}
 ${stage>0&&!resume&&stage<4&&!locked?btn('再练已学题','echoPractice()','link'):''}
 </div></div>`,'echo',16)
}
function startEcho(){
 const b=prepareEcho(),u=b.unit,stage=u.results.length
 if(u.current)return echoTurn()
 if(stage>=4||echoLocked(b))return echoLobby()
 u.current={stage,list:echoOrder(b,stage),answers:[]}
 save();echoTurn()
}
function echoPractice(topic){
 const b=prepareEcho(),u=b.unit
 if(u.current)return echoTurn()
 let pool=b.bank.flatMap((q,id)=>Math.floor(id/6)<u.results.length&&(!topic||q.topic===topic)?[id]:[])
 if(!pool.length)return echoLobby()
 pool.sort((a,c)=>b.log[c][2]-b.log[a][2]||Number(spaced(b,c))-Number(spaced(b,a))||b.study[a].level-b.study[c].level)
 u.current={stage:4,list:pool.slice(0,6),answers:[]}
 save();echoTurn()
}
function echoDuel(b,s){
 const mixed=b.unit.results.slice(0,2).flatMap(t=>t.answers).filter(a=>echoCase(a.id).k===s.k&&a.choice!==s.k)
 const confusion=mixed.at(-1)
 const axis=!confusion?0:confusion.choice%2!==s.k%2?1:2
 const variants=[
  ['场景还原','每次'+s.action+'，'+s.change+'。','追踪结果',s.from+' 次 → '+s.to+' 次'],
  ['后果追踪','触发行为 · '+s.action,'当时的变化',s.change],
  ['逆向调查','追踪记录 · 从 '+s.from+' 次变为 '+s.to+' 次','回到当时',s.action+'之后，'+s.change]
 ]
 const [title,line,tag,result]=variants[axis]
 return `<div class="duelBrief"><b>✧ ${title}　·　第 ${b.unit.current.answers.length+1} 道封印</b><p>${line}</p><small>${tag}　${result}</small></div>`
}
function echoPrompt(s){
 return [`${s.name} · ${s.action}`,s.change,`后来每 10 次机会中，出现 ${s.to} 次`]
}
function chalkCase(s){
 return `<span>${s.where}　·　观察记录</span><strong>${s.action}</strong>
 <div class="tallies"><b>${s.from}</b> 次 <i>→</i> <b>${s.to}</b> 次</div><small>每 10 次相同机会</small>`
}
function echoTurn(){
 const b=state.echo,t=b.unit.current
 if(!t)return echoLobby()
 const n=t.answers.length-(t.revealed?1:0)
 if(n>=t.list.length)return finishEcho()
 const s=echoCase(t.list[n]),training=t.stage===1||t.stage===4,duel=t.stage===2
 const sequence=[1,2,0].map(k=>(k+s.id)%3)
 if(sequence[0]===0)sequence.reverse()
 const tutorial=training&&!t.quick
 const focus=echoErrors(b)
 const enemy=duel||t.stage===1&&focus[s.k]>0
 show(`<div class="row pageTitle"><div><small>回声教室　／　${t.stage===4?'原题巩固':echoStages[t.stage]}　·　${n+1} / ${t.list.length}</small>
 <h2>${duel?'回声精灵的考验':s.where}</h2></div>
 <nav>${training?btn(t.quick?'情境操作':'快速作答','toggleLesson()'):''}${btn('暂离课堂','pauseLesson()')}</nav></div>
 <div class="echoGrid playClass">
 <div class="studyPanel">
 ${classroom(chalkCase(s),s.actor,enemy,true)}
 <div class="classNote"><div class="row"><b>${duel?'封印进度':training?'事件记录':'观察任务'}</b><small>${training&&focus[s.k]?'根据先前混淆优先安排':duel?'根据前两组表现调整顺序':'同一行为 · 相同机会'}</small></div>
 <div class="lessonPips">${t.list.map((_,k)=>`<i class="${k<n?'filled':k===n?'next':''}"></i>`).join('')}</div>
 <p id="pupilLine" aria-live="polite">每当${s.name}${s.action}，${s.change}。之后该行为由每 10 次机会中的 ${s.from} 次变为 ${s.to} 次。</p></div></div>
 <div class="studyPanel lessonDesk">
 ${duel?echoDuel(b,s):''}
 ${tutorial?`<div id="chronology"><div class="row"><b>按发生顺序点选卡片</b>${btn('重排','orderScene(-1)','link')}</div>
 <div class="storyCards">${sequence.map(k=>`<button data-event="${k}" onclick="orderScene(${k})"><b>＋</b><span>${echoPrompt(s)[k]}</span></button>`).join('')}</div>
 <div id="sceneGuide" role="status"></div></div>`:''}
 <div id="conceptArea"><h3>这对「${s.action}」起了什么作用？</h3>
 <div class="concepts">${echoConcepts.map((v,k)=>`<button data-concept="${k}" onclick="chooseConcept(${k})"><kbd>${letters[k]}</kbd> ${v}</button>`).join('')}</div>
 <div id="lessonFeedback" aria-live="polite"></div>
 <div class="row compact">${training?btn('团子提示','lessonHint()','link'):'<small>交卷前不显示对错和解析</small>'}
 <button id="echoSubmit" class="gold" disabled onclick="submitEcho()">${training?'确认判断':n+1===t.list.length?'确认交卷':'记录并继续'}</button></div></div>
 </div></div>`,'echo',duel?17:16)
 if(tutorial)drawCards()
 if(t.revealed)return revealLesson()
 if(t.choice!=null)chooseConcept(t.choice)
 if(t.hints)showLessonHint()
 activeTimer.start(t.ms||0)
}
function currentScene(){
 const t=state.echo.unit.current
 return echoCase(t.list[t.answers.length-(t.revealed?1:0)])
}
function pauseLesson(){
 const t=state.echo.unit.current
 if(!t.revealed)t.ms=activeTimer.stop()
 save();echoLobby()
}
function toggleLesson(){
 const t=state.echo.unit.current
 if(!t.revealed)t.ms=activeTimer.stop()
 t.quick=!t.quick;save();echoTurn()
}
function askPupil(){
 const s=currentScene()
 $('pupilLine').textContent=`${s.name}说：“看的是我‘${s.action}’的次数。以前是 ${s.from} 次。每当我这样做，${s.change}。后来是 ${s.to} 次。”`
 const actor=document.querySelector('.actor')
 if(!lowMotion)actor.animate([{translate:'0 0'},{translate:'0 -10px'},{translate:'0 0'}],{duration:330})
 sound.play('select')
}
function orderScene(k){
 const t=state.echo.unit.current
 if(!t||t.revealed)return
 const a=t.cards??=[]
 if(k<0)a.length=0
 else if(a.includes(k))a.splice(a.indexOf(k),1)
 else a.push(k)
 t.ms=activeTimer.read();save();drawCards()
}
function drawCards(){
 const t=state.echo.unit.current,cards=t.cards||[],s=currentScene(),done=cards.join('')==='012'
 document.querySelectorAll('[data-event]').forEach(el=>{
  const i=cards.indexOf(+el.dataset.event)
  el.firstChild.textContent=i<0?'＋':i+1
  el.setAttribute('aria-pressed',i>=0)
  el.disabled=!!t.revealed
 })
 $('sceneGuide').innerHTML=done?`<span class="ok">记录复原</span> · 点击「${s.object}」观察刺激的变化。<button id="toggleObject" onclick="moveObject()">${s.object} ↔</button>`:
  cards.length===3?'<span class="bad">先找目标行为，再找当时发生的后果，最后看以后的频率。</span>':'已排 '+cards.length+' / 3　·　再点一次撤回'
 $('conceptArea').hidden=!done&&!t.revealed
 if(done&&!t.revealed)moveObject(true)
}
function moveObject(initial=false){
 const s=currentScene(),el=$('schoolObject')
 el.className=initial||el.classList.contains('before')?'after':'before'
 const present=el.className==='after'?s.add:!s.add
 el.textContent=(el.className==='after'?'措施后':'措施前')+' · '+(present?'有':'无')+s.object
 el.classList.toggle('hasObject',!!present)
 if(!initial)sound.play('select')
}
function chooseConcept(k){
 const t=state.echo.unit.current
 if(!t||t.revealed||$('conceptArea').hidden)return
 t.choice=k
 if(t.stage===2&&!lowMotion)document.querySelector('.imp').animate([{translate:'0 0'},{translate:'0 -8px',filter:'brightness(1.4)'},{translate:'0 0'}],{duration:350})
 for(const el of document.querySelectorAll('[data-concept]'))el.setAttribute('aria-pressed',+el.dataset.concept===k)
 $('echoSubmit').disabled=false
 sound.play('select')
}
function lessonHint(){
 const t=state.echo.unit.current
 if(!t||t.revealed||![1,4].includes(t.stage))return
 t.hints=Math.min(2,(t.hints||0)+1)
 showLessonHint();save()
}
function showLessonHint(){
 const s=currentScene(),t=state.echo.unit.current
 $('lessonFeedback').innerHTML=`<p class="lessonTip"><i class="tuanzi mood1"></i>${t.hints===1?'先只看同一行为的次数。更多是强化，更少是惩罚。再看手段，不要看老师的意图。':'这次'+(s.add?'增加了':'撤去了')+s.object+'。增添对应“正”，移除对应“负”。把两条线索合起来。'}</p>`
}

function submitEcho(){
 const b=state.echo,t=b?.unit.current
 if(!t||$('conceptArea').hidden)return
 if(t.revealed){
  t.revealed=false;t.cards=[];t.ms=0;t.hints=0;delete t.choice
  if(t.answers.length===t.list.length)return finishEcho()
  save();return echoTurn()
 }
 if(t.choice==null)return
 const a={id:t.list[t.answers.length],choice:t.choice,hints:t.hints||0,ms:activeTimer.stop()}
 t.answers.push(a)
 if(t.stage===1||t.stage===4){
  t.revealed=true
  const ok=echoScore(a,t.stage)
  save();sound.play(ok?'magic':'hurt')
  return revealLesson()
 }
 delete t.choice;t.ms=0
 if(t.answers.length===t.list.length)return finishEcho()
 save();echoTurn()
}
function echoFeedback(s,choice){
 const correct=s.k===choice
 const mixAdd=choice%2!==s.k%2,mixFreq=(choice>=2)!==(s.k>=2)
 const focus=mixAdd&&mixFreq?'刺激方向和行为变化都要重看。':mixAdd?'你找对了行为趋势，再看刺激是增加还是移除。':'你找对了刺激方向，再看同一行为以后增多还是减少。'
 return `<b class="${correct?'ok':'bad'}">${correct?'判断正确':'你选了'+echoConcepts[choice]+'，这里是'+echoConcepts[s.k]}</b>
 <p>${correct?'':focus}${esc(state.echo.bank[s.id].why)}</p>`
}
function revealLesson(){
 const t=state.echo.unit.current,a=t.answers.at(-1),s=echoCase(a.id),ok=s.k===a.choice
 document.querySelectorAll('[data-concept]').forEach(el=>{
  el.disabled=true
  if(+el.dataset.concept===s.k)el.classList.add('yes')
  else if(+el.dataset.concept===a.choice)el.classList.add('no')
 })
 document.querySelectorAll('.lessonDesk .link,[data-event]').forEach(el=>el.disabled=true)
 $('lessonFeedback').innerHTML=`<div class="lessonTip"><i class="tuanzi mood${ok?4:3}"></i><div>${echoFeedback(s,a.choice)}${a.hints?'<small>使用了提示 · 待独立复习</small>':''}</div></div>
 <details class="lab"><summary>试一试 · 改变条件会怎样？</summary>
 <small>这是概念推演，变化方向由你假设。</small><div class="formLine">
 <select id="labAdd" aria-label="刺激变化" onchange="drawLab()"><option>加入刺激</option><option>移除刺激</option></select>
 <select id="labUp" aria-label="行为趋势" onchange="drawLab()"><option>行为更多</option><option>行为更少</option></select></div>
 <p id="labResult" aria-live="polite"></p></details>`
 $('labAdd').selectedIndex=+!s.add;$('labUp').selectedIndex=+!s.up;drawLab()
 $('classScene').classList.add(ok?'restored':'ponder')
 $('echoSubmit').disabled=false;$('echoSubmit').textContent=t.answers.length===t.list.length?'查看课堂记录':'下一幕 →'
}
function drawLab(){
 const added=!$('labAdd').selectedIndex,up=!$('labUp').selectedIndex,s=currentScene()
 $('labResult').textContent=`假如${added?'加入':'移除'}「${s.object}」，而「${s.action}」变得${up?'更常见':'更少见'}，那就是${echoConcepts[quadrant(added,up)]}。`
}
function finishEcho(){
 const b=state.echo,u=b.unit,t=u.current
 if(!t||t.answers.length!==t.list.length)return
 t.day=dayNumber()
 if(t.stage!==1&&t.stage!==4)for(const a of t.answers)echoScore(a,t.stage)
 u.current=null
 if(t.stage<4)u.results.push(t)
 else u.last=t
 save()
 echoResults(t.stage)
}
function echoResults(stage){
 const b=state.echo,u=b.unit,t=stage===4?u.last:u.results[stage]
 if(!t)return echoLobby()
 const score=echoCount(t),weak=t.answers.filter(a=>a.choice!==echoCase(a.id).k)
 const wrongTags=[...new Set(weak.map(a=>echoConcepts[echoCase(a.id).k]))]
 const next=u.results.length
 const action=stage!==4&&stage===next-1&&next<4&&!echoLocked(b)&&!u.current?
  btn('进入'+echoStages[next]+' →','startEcho()','gold'):btn('回到课堂','echoLobby()','gold')
 show(`<div class="studyPanel echoResult">
 <div class="row"><div><small>回声教室　／　${stage===4?'原题巩固':echoStages[stage]}</small>
 <h2>${stage===2?'回声精灵现形':stage===3?'隔日复测完成':'课堂记录'} · ${score} / ${t.answers.length}</h2></div><i class="tuanzi mood${weak.length?3:4}"></i></div>
 <p>${weak.length?'下一步区分「'+wrongTags.join('、')+'」。'+(stage<2?'后续关卡将优先安排相关情境。':'点开下面的记录，对照两条线索。'):'本组全部答对。用自己的话说出刺激与行为改变的方向。'}</p>
 ${stage===2&&echoLocked(b)?'<p class="goldText">变式已完成。下一自然日开放复测，今天可以练习已做过的情境。</p>':''}
 ${stats([['独立答对',t.answers.filter(a=>!a.hints&&a.choice===echoCase(a.id).k).length+' 题'],['使用提示',t.answers.filter(a=>a.hints).length+' 题'],['作答用时',Math.round(t.answers.reduce((n,a)=>n+a.ms,0)/1000)+' 秒'],['掌握',mastered(b)+' / 24']])}
 <nav>${action+btn('课堂知识树','knowledgeTree(state.echo)')+btn('巩固已学情境','echoPractice()')+btn('学习报告','dataCenter(3,true)')}</nav>
 <h3>这次的判断</h3>
 ${t.answers.map((a,i)=>{
  const s=echoCase(a.id)
  return `<details class="questionLog" ${weak[0]===a?'open':''}><summary>${a.choice===s.k?'✓':'✕'}　${i+1} · ${s.where} · ${s.action}</summary><p>${esc(b.bank[a.id].q)}</p>${echoFeedback(s,a.choice)}</details>`
 }).join('')}</div>`,'echo',16)
 sound.play(score*3>=t.answers.length*2?'win':'select')
}
document.addEventListener('keydown',e=>{
 if(screenName!=='echo'||!$('echoSubmit')||$('panel').open||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,textarea,select'))return
 const k=e.key.toUpperCase()
 if(/^[A-D1-4]$/.test(k)){e.preventDefault();chooseConcept(/\d/.test(k)?+k-1:letters.indexOf(k))}
 if(k==='ENTER'&&!e.target.matches('button,summary')&&!$('echoSubmit').disabled){e.preventDefault();submitEcho()}
})
