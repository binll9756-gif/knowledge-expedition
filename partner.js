// Local first. A hint becomes evidence when revealed, not when the panel is opened.
const typeGuide={
 单选:'选一个最符合题意的答案，点选即提交。',
 多选:'选齐所有符合项，再确认。点亮的符文可以再点一次取消。',
 判断:'找出陈述中的条件，再判断整句话是否成立。',
 填空:'依次输入每一空。回车可跳到下一空，英文不区分大小写。',
 排序:'按顺序点选卡片。再点已选项可以撤回，按清空可重排。',
 连线:'先点左侧再点右侧。重新选择左项就能更改连线。'
}
const tutorSteps={
 单选:'把题干改写成一句提问。先找出一个与条件冲突的选项，再比较其他项。',
 多选:'逐项做一次独立判断。留意“且”“或”“全部”，不要只找最熟悉的一项。',
 判断:'先找判断的对象和适用范围，再尝试举一个反例。',
 填空:'看空格两侧的词。这里需要的是概念、数值还是单位？先在心里读一遍完整句子。',
 排序:'找一个不依赖其他步骤的起点，再试着找终点。最后检查相邻两项能否互换。',
 连线:'从最确定的一对开始。每个右项只能连一次，用排除法检查剩余配对。'
}
const quickNotes={
 '强化与惩罚':'先看行为以后变多还是变少。变多是强化，变少是惩罚。再看刺激是加入（正）还是移除（负）。负强化会让行为变多。',
 '记忆策略':'间隔练习关注何时再练，提取练习关注能否不看材料回忆。两者可以同时使用。',
 '学习迁移':'旧经验帮助新任务是正迁移，妨碍新任务是负迁移。先区分旧任务和新任务。',
 '反馈与评价':'形成性评价关注如何调整下一步学习，终结性评价用于概括阶段性成果。',
 '元认知':'解题本身是认知活动。检查自己是否理解、决定如何调整策略，属于元认知监控与调节。',
 '统计与概率':'平均数会受极端值影响。中位数要先排序，偶数个数值时取中间两项的平均。',
 '空间与几何':'先分清长度、面积与体积，分别对应一次、平方和立方单位。',
 '条件推理':'从“如果甲就乙”能推出“非乙则非甲”。仅知道乙成立时，不能倒推甲一定成立。'
}
let sessionStudyMs=0,lastStudied=0
function countFocus(ms){
 if(Date.now()-lastStudied>300000)sessionStudyMs=0
 sessionStudyMs+=ms||0;lastStudied=Date.now()
}
function partnerHint(id){
 const x=state.bank[id],m=state.study[id]
 const one=m.reason?advice[m.reason]:tutorSteps[kind(x)]
 const detail=spellAid(x,4)
 return [one,detail.text+(detail.clues?.length?'　请再检查「'+detail.clues.map(i=>x.o[i]).join('」「')+'」。':'')]
}
function renderPartner(result=null){
 const host=$('partner')
 if(!host||!turn||round.i===7)return
 const l=state.learning,id=turn.id,x=state.bank[id],label=kind(x)
 let mood=1,message='',prominent=false
 const n=l.rows.length
 const minutes=sessionStudyMs/60000
 if(result){
  if(!result.ok){
   mood=n>1&&!l.rows[n-2].ok?3:2
   message=mood===3?'连续两次失误。把条件和结论分开看，先看一步讲解。':'看看哪里容易混淆'
   prominent=mood===3
  }else if(result.study?.cleared||result.study?.promoted){
   mood=4;message=`「${x.topic===unknownTopic?'这道题':x.topic}」${result.study.promoted?'多掌握了一题':'独立答对，已完成这道题的巩固'}。`;prominent=true
  }else{mood=0;message='查看本题回顾'}
  if(minutes>=25){mood=5;message='已专注约 25 分钟。伸伸肩，看看远处再继续。';prominent=true;sessionStudyMs=0}
 }else{
  const seen=l.seenTypes??=[]
  if(!seen.includes(label)&&!l.guide?.off){
   seen.push(label);message=typeGuide[label];prominent=true;save()
  }else if(n>1&&!l.rows.at(-1).ok&&!l.rows.at(-2).ok){
   mood=3;message='我们慢一点。需要时可以看分步提示。';prominent=true
  }else if(turn.hints){message='本题已查看提示，之后再独立复习。';prominent=true}
 }
 host.innerHTML=`<button type="button" class="partnerButton" onclick="partner(${id})"><i class="tuanzi mood${mood}"></i>团子${turn.answered?'讲解':'提示'}</button>
 ${message?`<span class="${prominent?'prominent':''}">${esc(message)}</span>`:''}`
 host.insertAdjacentHTML('beforeend',coach(result))
 if(prominent)host.classList.add('speaking')
 else host.classList.remove('speaking')
}
function examPrivate(){
 return screenName==='battle'&&round?.i===7&&!turn?.end||!!state?.session?.exam&&!state.session.finished
}
function partner(id){
 if(examPrivate()||!state.bank[id])return
 const live=screenName==='battle'&&turn?.id===id&&!turn.answered
 const x=state.bank[id],m=state.study[id],[n,y]=state.log[id],note=Object.hasOwn(quickNotes,x.topic)?quickNotes[x.topic]:''
 const similar=state.bank.flatMap((q,i)=>i!==id&&(x.topic===unknownTopic?kind(x)===kind(q):x.topic===q.topic&&x.chapter===q.chapter)?[i]:[])
 if(live){
  const clues=partnerHint(id),steps=turn.hints||0
  modal('团子 · 分步提示',`<div class="tutorIntro"><i class="tuanzi mood1"></i><p>${esc(typeGuide[kind(x)])}</p></div>
  <p>展开线索会标为使用提示。本题仍可得分，之后需要独立复习。</p>
  ${clues.slice(0,steps).map((v,i)=>`<div class="clue"><b>线索 ${i+1}</b>　${esc(v)}</div>`).join('')}
  <nav>${steps<2?btn('展开第 '+(steps+1)+' 步','revealClue('+id+')','gold'):''}${btn('继续作答','closePanel()')}</nav>`)
  return
 }
 if(!n)return
 const choice=turn?.id===id&&turn.answered?taskValue(x):''
 const local=note||advice[m.reason||0]
 modal('团子 · 本题回顾',`<div class="tutorIntro"><i class="tuanzi mood${state.log[id][2]?3:0}"></i><div><b>${esc(x.topic)}</b><p>${esc(x.q)}</p></div></div>
 <div class="clue"><b>原题解析</b><p>${esc(x.why||'原题未附解析，请对照教材核实。')}</p>
 <small>参考答案　${esc(answerText(x))}</small></div>
 <p><b>${note?'易混概念':'下一步'}</b>　${esc(local)}</p>
 <p>这道题答对 ${y} / ${n} 次，使用提示 ${m.assists} 次。${m.streak?'最近连续答错 '+m.streak+' 次。':''}${m.due?'建议 '+showDay(m.due)+' 再独立答一次。':''}</p>
 ${m.note?`<p>上次的提醒　${esc(m.note)}</p>`:''}
 ${similar.length?`<details><summary>${x.topic===unknownTopic?'同题型':'同知识点'} · ${similar.length} 题</summary>${similar.slice(0,3).map(i=>'<p>'+esc(state.bank[i].q)+'</p>').join('')}
 ${screenName!=='battle'?btn('练同类题','similarPractice('+id+')'):''}</details>`:''}
 ${onlinePrompt('讲解与变式')}<p>发送本题题干、选项、参考答案、解析${choice?'和本次作答':''}。不会发送其他学习记录。</p>
 <div class="formLine"><select id="tutorSkill" aria-label="讲解方式">${['通俗讲解','生活化例子','分析错误选项','生成一道变式题'].map(v=>'<option>'+v+'</option>').join('')}</select>
 <button id="askTutor">确认发送</button></div><div id="assistOut" role="status"></div></details>
 <nav>${btn('知道了','closePanel()','gold')}</nav>`)
 $('askTutor').onclick=e=>requestTutor(e.target,id,choice)
}
function revealClue(id){
 if(examPrivate()||!turn||turn.id!==id||turn.answered||turn.hints>=2)return
 turn.hints=(turn.hints||0)+1
 state.study[id].pendingHints=turn.hints
 if(round.paper)saveDraft(false)
 save();renderPartner();partner(id)
}
function similarPractice(id){
 if(examPrivate())return
 const x=state.bank[id]
 const pool=state.bank.flatMap((q,i)=>id!==i&&(x.topic===unknownTopic?kind(x)===kind(q):q.topic===x.topic&&q.chapter===x.chapter)?[i]:[])
 if(pool.length)begin(6,0,false,focusIds(pool,10),0,'团子 · 同类练习')
}
function requestTutor(button,id,choice){
 if(examPrivate())return
 const x=state.bank[id],mode=$('tutorSkill').value
 const {q,o,a,why,type,right}=x,variant=$('tutorSkill').selectedIndex===3
 const instruction=variant?'生成考查同一知识点的新情境单选题。不要复制原题。输出 {"q":"题干","o":["选项1","选项2","选项3","选项4"],"a":"A","why":"解析"}。':
 mode+'，以参考答案和解析为依据，信息不足时如实说明。用中文给出不超过300字的 {"text":"讲解"}。'
 deliberateAI(button,{q,o,a,why,type,right,choice},instruction,(reply,el)=>{
  if(examPrivate())return
  if(!variant){
   if(typeof reply.text!=='string'||!reply.text.trim())throw Error()
   el.textContent='DeepSeek 生成 · 请对照教材核实\n'+reply.text.slice(0,1400);return
  }
  const item={q:tagText(reply.q,500),o:Array.isArray(reply.o)?reply.o.map(v=>tagText(v,240)):[],
    a:tagText(reply.a).toUpperCase(),why:tagText(reply.why,700),topic:x.topic,chapter:x.chapter,source:'DeepSeek 变式 · 已核对',variantOf:x.uid,tagBy:'沿用原题'}
  if(!item.why||item.a.length!==1||check(item)||state.bank.some(q=>normalizeWord(q.q)===normalizeWord(item.q)))throw Error()
  el.innerHTML=`<div class="clue"><b>DeepSeek 变式 · 尚未入库</b><p>${esc(item.q)}</p>
  ${item.o.map((v,i)=>'<p>'+letters[i]+'. '+esc(v)+'</p>').join('')}<p>参考答案 ${item.a}　${esc(item.why)}</p>
  <label class="block"><input type="checkbox" id="verifyVariant"> 我已核对题意、答案和解析</label>
  <button id="addVariant" disabled>加入当前题库</button></div>`
  $('verifyVariant').onchange=e=>$('addVariant').disabled=!e.target.checked
  $('addVariant').onclick=()=>{
   if(!$('verifyVariant').checked||examPrivate()||state.bank[id]!==x)return
   if(state.bank.length>=1000){el.textContent='题库已达到 1000 题上限。';return}
   state.mainCount??=state.bank.length
   state.bank.push(item);classifyCards(state.bank,state.name)
   state.log.push([0,0,0]);state.study.push({level:0,last:0,day:0,due:0,assists:0})
   if(!save()){
    state.bank.pop();state.log.pop();state.study.pop()
    el.textContent='空间不足，本次未加入，请先备份。';return
   }
   el.textContent='已加入当前题库，可在刷题练习和知识树中找到。主线路段保持不变。'
  }
 })
}
