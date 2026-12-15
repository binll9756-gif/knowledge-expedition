// Plan membership is fixed for a local day. Completion comes from the same study record as the tree.
const planNames=['到期复习','薄弱巩固','探索新题']
const planDate=day=>new Date(day*86400000).toISOString().slice(0,10)
function checkPlan(s){
 const p=s.plan
 if(p==null)return
 if(!p||![p.examDay,p.minutes,p.goal,p.day,p.pace].every(natural)||p.examDay>1000000||p.day>1000000||
  p.minutes<1||p.minutes>240||p.goal<1||p.goal>100||p.pace<30||p.pace>150||
  !Array.isArray(p.groups)||p.groups.length!==3||p.groups.some(a=>!Array.isArray(a)||
   a.some(i=>!natural(i)||i>=s.bank.length))||new Set(p.groups.flat()).size!==p.groups.flat().length)dataError()
}
function schedulePlan(s,examDay,minutes,goal){
 const day=dayNumber(),days=Math.max(1,examDay-day+1),groups=[[],[],[]]
 const times=s.learning.rows.slice(-50).map(x=>x.ms).filter(v=>v>0).sort((a,b)=>a-b)
 const pace=times.length<5?60:Math.max(30,Math.min(150,Math.round(times[times.length>>1]/1000)))
 const limit=Math.max(1,Math.floor(minutes*60/pace))
 const candidates=s.study.flatMap((m,id)=>m.day!==day?[id]:[])
 const pools=[[],[],[]]
 for(const {id} of recommend(s,candidates,candidates.length)){
  const m=s.study[id]
  if(m.due&&m.due<=day)pools[0].push(id)
  else if(!s.log[id][0])pools[2].push(id)
  else if(m.level<2||s.log[id][2])pools[1].push(id)
 }
 const gap=Math.max(0,Math.ceil(s.bank.length*goal/100)-mastered(s))
 const target=Math.max(0,Math.ceil((gap-pools[1].length)/days))
 let left=limit
 function take(group,n){
  const next=pools[group].splice(0,Math.min(n,left))
  groups[group].push(...next)
  left-=next.length
 }
 take(0,Math.ceil(limit*.4))
 take(2,Math.min(Math.max(Math.floor(limit*.2),target),Math.ceil(limit*.4)))
 take(1,Math.ceil(limit*.3))
 for(const i of [0,1,2])take(i,left)
 return {examDay,minutes,goal,day,pace,groups}
}
function currentPlan(){
 let p=state.plan
 if(!p)return
 if(p.day!==dayNumber()){
  p=state.plan=schedulePlan(state,p.examDay,p.minutes,p.goal)
  save()
 }
 const left=p.groups.map(group=>group.filter(i=>state.study[i].day!==p.day))
 const total=p.groups.flat().length,done=total-left.flat().length
 const days=p.examDay-p.day
 return {p,left,total,done,when:days<0?'考试日期已过':days?'距考试 '+days+' 天':'今天考试'}
}
function planWidget(compact=false){
 const info=currentPlan()
 if(!info)return compact?'':`<div class="planBox row"><div><h3>每日学习计划</h3><small>设定考试日期和每天能投入的时间，生成今天的练习。</small></div>${btn('制定计划','editPlan()')}</div>`
 const {p,left,total,done,when}=info
 const ready=left.flat().length>0
 const status=total?'已完成 '+done+' / '+total+' 题':'今天没有待练题'
 const start=ready?btn('练习余下 '+(total-done)+' 题','launchPlan()','gold'):'<strong class="ok">今日已完成</strong>'
 if(compact)return `<div class="due row"><span>${icon('clock')} 今日计划 · ${status}　<small>${when}</small></span><nav>${start}${btn('查看计划','report()')}</nav></div>`
 const gap=Math.max(0,Math.ceil(state.bank.length*p.goal/100)-mastered())
 const notice=daysWarning(gap,p)
 return `<div class="planBox">
 <div class="row"><h3>每日学习计划</h3>${btn('修改计划','editPlan()','link')}</div>
 <p>${when} · 每天 ${p.minutes} 分钟 · 目标掌握 ${p.goal}%</p>
 <small>${planDate(p.examDay)}　${gap?'距目标还差 '+gap+' 题':'已达成目标'}。${notice}</small>
 <div class="planParts">${p.groups.map((g,i)=>`<button onclick="launchPlan(${i})" ${left[i].length?'':'disabled'}>${planNames[i]}<b>${g.length-left[i].length} / ${g.length}</b></button>`).join('')}</div>
 <div class="row"><strong>${status}</strong>${start}</div>
 <small>每日按约 ${p.pace} 秒一题安排。完成代表已作答，掌握仍需间隔后独立答对。</small>
 </div>`
}
function daysWarning(gap,p){
 if(p.examDay<p.day)return '可调整日期，原有学习成果保留。'
 if(gap>Math.max(1,Math.floor(p.minutes*60/p.pace))*(p.examDay-p.day+1))return '按当前时间预算很难覆盖目标，可加长练习时间或调整日期。'
 return '每天首次打开时更新任务。'
}
function launchPlan(index){
 const info=currentPlan()
 if(!info||guardExam())return
 const ids=index==null?info.left.flat():info.left[index]
 if(!ids.length)return report()
 if(state.session?.title==='今日计划'&&ids.every(i=>state.session.ids.includes(i)))return resumePaper()
 beginPaper(false,ids,'今日计划')
}
function editPlan(){
 const p=state.plan,today=dayNumber()
 modal('每日学习计划',`<p>为「${esc(state.name)}」单独安排任务。每次保存重新安排今天尚未做过的题。</p>
 <label>考试日期<input id="examDate" type="date" min="${planDate(today)}" value="${planDate(Math.max(today,p?.examDay??today+14))}"></label>
 <div class="formLine"><label>每天学习（分钟）<input id="planMinutes" type="number" min="1" max="240" value="${p?.minutes??15}"></label>
 <label>目标掌握比例（%）<input id="planGoal" type="number" min="1" max="100" value="${p?.goal??80}"></label></div>
 <small>优先复习到期题，再兼顾薄弱点和新题。前五次作答采用每题 60 秒的估算，之后参考近期用时的中位数。用时不影响掌握等级。</small>
 <p role="alert" class="bad" id="planError"></p>
 <nav>${btn('保存计划','applyPlan()','gold')+btn('取消','closePanel()')+(p?btn('停止计划','applyPlan(true)','link'):'')}</nav>`)
}
function applyPlan(remove=false){
 const date=$('examDate').valueAsNumber/86400000,mins=+$('planMinutes').value,goal=+$('planGoal').value
 if(remove){
  if(!confirm('停止安排每日任务？所有已完成的学习记录会保留。'))return
  delete state.plan
 }else{
  if(!natural(date)||date<dayNumber()||date>1000000||!natural(mins)||mins<1||mins>240||!natural(goal)||goal<1||goal>100){
   $('planError').textContent='请选择今天或之后的日期。每天 1 至 240 分钟，目标 1 至 100，均需整数。'
   return
  }
  state.plan=schedulePlan(state,date,mins,goal)
 }
 save();closePanel()
 if(screenName==='data')switchTab(0)
 else home()
}
