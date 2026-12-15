let analytics
const tabs=['学习总览','知识分析','学习历程','效果验证']
function duration(ms){
 if(ms==null)return '尚未记录'
 const s=Math.max(0,Math.round(ms/1000))
 if(ms>0&&!s)return '不足 1 秒'
 return s<60?s+' 秒':s<3600?Math.floor(s/60)+' 分 '+s%60+' 秒':Math.floor(s/3600)+' 时 '+Math.floor(s%3600/60)+' 分'
}
function summarize(rows){
 let n=0,ok=0,hints=0,ms=0,timed=0,unanswered=0
 for(const a of rows){
  if(a.skipped){unanswered++;continue}
  n++;ok+=Number(a.ok);hints+=Number(!!a.hints)
  if(a.ms!=null){ms+=a.ms;timed++}
 }
 return {n,ok,hints,ms:timed?ms:null,timed,unanswered,acc:n?percent(ok,n):'尚未记录',mean:timed?Math.round(ms/timed):null}
}
function groupsOfAttempts(rows){
 return [
  ['首次作答',rows.filter(a=>a.first)],['首次且无提示',rows.filter(a=>a.first&&!a.hints)],
  ['重复作答',rows.filter(a=>!a.first)],['有提示',rows.filter(a=>a.hints)],
  ['无提示',rows.filter(a=>!a.hints)],['原题重做',rows.filter(a=>a.phase==='原题重做')],
  ['变式题',rows.filter(a=>a.phase==='变式')],['延迟复测',rows.filter(a=>a.phase==='延迟复测')]
 ]
}
function createAnalytics(book,rows){
 const today=dayNumber(),days=new Map(),items=new Map(),groups=topicGroups(book)
 for(const a of rows){
  if(!days.has(a.day))days.set(a.day,[])
  if(!items.has(a.id))items.set(a.id,[])
  days.get(a.day).push(a)
  items.get(a.id).push(a)
 }
 for(const g of groups)g.history=g.ids.flatMap(id=>items.get(id)||[])
 return {book,rows,today,days,items,groups,partitions:groupsOfAttempts(rows),summary:summarize(rows),current:summarize(days.get(today)||[])}
}
async function dataCenter(tab=0,lesson=false){
 if(guardExam())return
 if(!state)return home()
 const s=state,b=lesson?state.echo:s
 if(!b)return echoLobby()
 show(`<div class="row pageTitle"><div><small>${lesson?'回声教室 · 独立记录':'学习手册　／　'+esc(b.name)}</small><h2>学习数据中心</h2></div>
 <nav>${lesson?btn('回到课堂','echoLobby()')+btn('当前题库','report()'):btn('世界地图','map()')+treeEntry()+practiceEntry()}</nav></div>
 <div class="tabs" aria-label="学习数据页面">${tabs.map((v,i)=>`<button onclick="switchTab(${i})" data-tab="${i}" aria-pressed="${tab===i}">${v}</button>`).join('')}</div>
 <div id="analysisBody" class="studyPanel"><p role="status">正在读取本地记录…</p></div>`,'data',lesson?16:14)
 const body=$('analysisBody')
 try{
  const rows=await studyArchive.read(b)
  if(!body.isConnected||state!==s)return
  analytics=createAnalytics(b,rows)
  switchTab(tab)
 }catch(e){
  if(!body.isConnected)return
  body.textContent=e.message
  body.insertAdjacentHTML('beforeend',`<p>可核实的累计记录</p>${aggregateLine(b)}`)
 }
}
function switchTab(tab){
 const a=analytics
 if(!a||!$('analysisBody'))return
 a.tab=tab
 const lesson=a.book!==state
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tab===tab))
 const action=`<nav class="dataExports">
 ${btn('打印 / 另存 PDF','printLearning()')+btn('匿名数据','anonymousReport()')}
 ${!lesson?btn('导出学习报告','exportReport()')+btn('导出存档','backup()'):''}</nav>`
 $('analysisBody').innerHTML=[overviewData,topicData,historyData,effectData][tab](a)+action+
 (!tab&&!lesson?`<div class="journal">
 <div id="diagnose">${diagnose()}</div>
 <h3>我的题目</h3>
 <label class="setting"><input type="checkbox" ${state.shuffle?'checked':''} onchange="state.shuffle=this.checked;save()"> 再练时打乱选项 <small>判断及引用选项顺序的题目保持原序。</small></label>
 <div id="journalList"></div></div>`:'')
 if($('journalList'))journalList(dueIds().length?1:wrong().length?2:0)
}
function aggregateLine(b){
 const total=b.bank.length,n=b.log.reduce((m,v)=>m+v[0],0),ok=b.log.reduce((m,v)=>m+v[1],0)
 return stats([['原题覆盖',b.log.filter(v=>v[0]).length+' / '+total],['累计作答',n+' 次'],['累计正确率',n?percent(ok,n):'尚未记录'],['整库掌握',mastered(b)+' / '+total]])
}
function nextStep(a){
 const {book:b,groups}=a,due=dueIds(b)
 const weak=groups.filter(g=>g.seen&&g.weak>0).sort((x,y)=>y.weak-x.weak)[0]
 if(due.length)return '今天有 '+due.length+' 道到期题，先试着不看提示回忆。'
 if(weak)return '优先练习「'+weak.topic+'」。还有 '+(weak.ids.length-weak.known)+' 题未掌握，先练其他题，再回头巩固。'
 if(b.log.some(v=>!v[0]))return '还有未探索的题目，开始一次短练习吧。'
 return '已覆盖全卷。隔天用不同情境检验自己，再看看掌握情况。'
}
function overviewData(a){
 const {book:b,current:m,rows}=a,lesson=b!==state
 return `<div class="row"><h3>今日学习</h3><button class="link" onclick="traceEvents('day',${a.today})">查看今日明细 ›</button></div>
 ${stats([['今日作答',m.n+' 次'],['有效用时',duration(m.ms)],['今日正确率',m.acc],['到期复习',dueIds(b).length+' 题']])}
 <div class="insight"><i class="tuanzi mood${m.n?0:1}"></i><div><b>团子的下一步建议</b><p>${esc(nextStep(a))}</p></div>
 ${lesson?btn('去课堂','echoLobby()','gold'):btn('智能推荐','recommendation()','gold')}</div>
 ${!lesson?planWidget():''}
 <div class="row"><h3>累计进度</h3>${btn('查作答记录',"traceEvents('all')",'link')}</div>
 ${aggregateLine(b)}
 <div class="track"><i style="width:${gauge(mastered(b),b.bank.length)}%"></i></div>
 <small>累计统计含旧存档、提示与重答。掌握要求至少两次独立答对，间隔 3 次其他作答或跨日。${rows.length<b.serial?'旧存档缺少 '+(b.serial-rows.length)+' 次逐题明细，不推算历史。':''}</small>
 ${!lesson?dueNotice():''}`
}
function topicData(a){
 const groups=a.groups.slice().sort((x,y)=>y.weak-x.weak||y.miss-x.miss)
 return `<div class="row"><h3>知识点掌握情况</h3>${btn('打开知识树','knowledgeTree(analytics.book)')}</div>
 <p>优先显示练过但未掌握、待巩固或首次独立作答失误较多的知识点。点击查看同一知识点下各题差异。</p>
 <div class="topicList">${groups.map(g=>{
  const i=a.groups.indexOf(g)
  return `<button class="topicBar" onclick="topicEvidence(${i})">
   <span><b>${esc(g.topic)}</b><small>${esc(g.chapter)} · ${g.seen?'已练 '+g.seen+' 题':'尚未探索'}</small></span>
   <span><span class="track"><i style="width:${100*g.ratio}%"></i></span><small>${g.miss?'待巩固 '+g.miss+' 题':g.seen?'初次独立正确率 '+(g.first?percent(g.right,g.first):'尚未记录'):'尚未记录'}</small></span>
   <span>${g.known} / ${g.ids.length}　›</span></button>`
 }).join('')}</div>`
}
function topicEvidence(i){
 const a=analytics,b=a.book,g=a.groups[i]
 modal(esc(g.topic),`<p>${esc(g.chapter)}　·　掌握 ${g.known} / ${g.ids.length}</p>
 <nav>${btn('查看枝条','knowledgeTree(analytics.book,analytics.groups['+i+'].key)','gold')+btn('本组作答',"traceEvents('topic',"+i+")")}</nav>
 ${g.ids.map(id=>{
  const m=b.study[id],log=b.log[id],x=b.bank[id],summary=summarize(a.items.get(id)||[])
  return `<div class="clue"><b>#${id+1}　${log[0]?memories[m.level]:'未练习'}</b>
  <p>${b!==state&&!log[0]?'情境尚未揭晓':esc(x.q)}</p>
  <small>累计答对 ${log[1]} / ${log[0]} · 连错 ${m.streak??'尚未记录'} · 提示 ${m.assists} 次 · 平均用时 ${duration(summary.mean)}<br>
  最近作答　${m.lastAt?new Date(m.lastAt).toLocaleString('zh-CN'):'尚未记录'}　${m.reason?reasons[m.reason]:''}</small></div>`
 }).join('')}`)
}

function historyData(a){
 const {days,today}=a,week=Array.from({length:7},(_,i)=>today-6+i)
 const last=week.map(d=>summarize(days.get(d)||[]))
 const max=Math.max(1,...last.map(v=>v.mean||0))
 const history=Array.from({length:28},(_,i)=>today-27+i)
 return `<div class="row"><h3>最近七天</h3><small>绿柱为正确率　金柱为平均用时</small></div>
 <div class="week">${week.map((d,i)=>{
  const s=last[i]
  return `<button onclick="traceEvents('day',${d})" title="${showDay(d)} · ${s.n} 次"><b>${s.n?s.acc:'—'}</b>
  <span class="columns"><i style="height:${gauge(s.ok,s.n)}%"></i><i style="height:${gauge(s.mean,max)}%"></i></span>
  <span>${s.mean!=null?Math.round(s.mean/100)/10+'秒':'—'}</span><small>${d===today?'今天':showDay(d).replace(/ /g,'').replace('月','/').replace('日','')}</small></button>`
 }).join('')}</div>
 <small>用时柱以本周最大平均用时为满格。空白代表尚未记录。切到后台或暂停的时间不计入作答。</small>
 <div class="row"><h3>学习日历 · 最近 28 天</h3><small>格中数字是作答次数</small></div>
 <div class="calendar">${history.map(d=>{
  const n=summarize(days.get(d)||[]).n
  return `<button onclick="traceEvents('day',${d})" class="heat${!n?0:n<5?1:n<15?2:3}" aria-label="${showDay(d)} · ${n}次"><small>${showDay(d).replace(/ /g,'').replace('月','/').replace('日','')}</small><b>${n||'—'}</b></button>`
 }).join('')}</div>
 <p><small>点击日期查看原始作答。累计正确率和有效用时只统计确实提交的答案，未答和旧版缺失明细单独处理。</small></p>
 ${btn('全部作答明细',"traceEvents('all')")}`
}
function evidenceTable(a,interactive=true){
 return `<div class="evidenceTable">${a.partitions.map(([name,rows],i)=>{
  const s=summarize(rows)
  return `<button ${interactive&&rows.length?'onclick="traceEvents(\'part\','+i+')"':'disabled'}><span>${name}</span><b>${s.n?s.ok+' / '+s.n:'—'}</b><span>${s.acc}${interactive&&rows.length?' ›':''}</span></button>`
 }).join('')}</div>`
}
function outcomeSeries(b,interactive=true){
 const series=b?.unit?.results||[]
 const delta=series.length>=3?echoCount(series[2])-echoCount(series[0]):null
 const compare=delta==null?'完成初测和变式后可比较两次成绩。':(delta?'与初测相比，变式测验答对题数'+(delta>0?'增加 ':'减少 ')+Math.abs(delta)+' 题。':'初测和变式测验答对题数相同。')
 return `<div class="proofGrid">${echoStages.map((name,i)=>{
  const t=series[i]
  return `<button ${interactive&&t?'onclick="echoResults('+i+')"':'disabled'}><small>0${i+1}　${name}</small>
   <strong>${t?echoCount(t)+' / 6':'尚未记录'}</strong>
   <span class="track"><i style="width:${t?echoCount(t)/6*100:0}%"></i></span>
   <small>${t?showDay(t.day)+' · 提示 '+t.answers.filter(a=>a.hints).length+' 题':i===3&&series[2]&&echoLocked(b)?'下一自然日开放':'每组 6 个不同情境'}</small></button>`
 }).join('')}</div>
 <p>${compare} 四组情境互不重复。教学组允许提示，原题重做不改变三次测评结果。小样本个人表现仅作复习参考。</p>`
}
function effectData(a){
 const lesson=a.book!==state,b=lesson?a.book:state.echo
 return `<div class="row"><h3>回声教室 · 独立情境测评</h3>${btn(b?'进入课堂':'开始入学初测','echoLobby()','gold')}</div>
 ${!lesson?'<small>课堂单元与当前题库分开统计。以下四项仅对应教育心理学示范单元。</small>':''}
 ${outcomeSeries(b)}
 <div class="row"><h3>${lesson?'课堂':'当前题库'} · 作答证据</h3>${!lesson&&b?btn('切到课堂数据','dataCenter(3,true)','link'):''}</div>
 ${evidenceTable(a)}
 <small>以上各行可以重叠。首次且无提示只统计在该题第一次作答时未看提示的记录。原题重做不能替代变式测验或隔日复测。尚未记录的项目不推算分数。</small>`
}
function traceEvents(type,index=0,page=0){
 const a=analytics
 const rows=type==='day'?a.days.get(index)||[]:type==='topic'?a.groups[index].history:type==='part'?a.partitions[index][1]:a.rows
 const list=rows.slice().sort((x,y)=>y.seq-x.seq)
 const n=12,summary=summarize(list)
 const title=type==='day'?showDay(index):type==='topic'?a.groups[index].topic:type==='part'?a.partitions[index][0]:'全部作答'
 const go=k=>`traceEvents('${type}',${index},${k})`
 modal(esc(title)+' · 明细',`<small>正确 ${summary.ok} / ${summary.n}　有效时间 ${duration(summary.ms)}　未答 ${summary.unanswered} 题</small>
 ${list.slice(page*n,(page+1)*n).map(e=>`<div class="clue">
 <small>第 ${e.seq} 次 · ${new Date(e.at).toLocaleString('zh-CN')} · ${esc(e.mode)} · ${esc(e.phase)}</small>
 <p>#${e.id+1}　${esc(a.book.bank[e.id].q)}</p>
 <strong class="${e.ok?'ok':'bad'}">${e.skipped?'未答':e.ok?'正确':'错误'}</strong>　${e.hints?'提示 '+e.hints+' 次':'无提示'} · ${duration(e.ms)} · ${memories[e.level]}
 ${e.confusion?'<small>　当时判断为 '+esc(e.confusion)+'</small>':''}</div>`).join('')||'<p>尚未记录</p>'}
 <nav>${page?btn('上一页',go(page-1)):''}${(page+1)*n<rows.length?btn('下一页',go(page+1)):''}</nav>`)
}
function anonymousData(a){
 // Deliberately exclude all free text, hashes, exact dates/timestamps, paths, notes and selected answers.
 const groups=new Map(a.groups.flatMap((g,k)=>g.ids.map(id=>[id,k+1])))
 const phaseList=['初答','原题重做','初测','教学','变式','延迟复测']
 return {格式:'匿名作答 v1',范围:a.book===state?'自选题库':'回声教室',示例:!!state.showcase,
  题目总数:a.book.bank.length,旧版无明细:a.book.serial-a.rows.length,
  记录:a.rows.map(e=>({序号:e.seq,相对今天的天数:e.day-a.today,题号:e.id+1,知识组:groups.get(e.id),
   阶段:phaseList.includes(e.phase)?e.phase:'练习',首次:e.first,正确:e.ok,未答:!!e.skipped,提示次数:e.hints,用时秒:e.ms==null?null:Math.round(e.ms/1000),答后等级:e.level}))}
}
function anonymousReport(){
 download('知识远征-匿名学习记录.json',JSON.stringify(anonymousData(analytics),null,2))
}
function printLearning(){
 const a=analytics,b=a.book
 $('printOut')?.remove()
 const paper=document.createElement('div')
 paper.id='printOut'
 paper.innerHTML=`<h1>知识远征 · 个人学习报告${state.showcase?'（示例数据）':''}</h1><p>${esc(b.name)}　·　${new Date().toLocaleDateString('zh-CN')}　·　有效学习用时 ${duration(a.summary.ms)}</p>
 ${aggregateLine(b)}<p>下一步建议　${esc(nextStep(a))}</p>
 <h2>作答证据</h2>${evidenceTable(a,false)}
 <p>旧版缺少 ${b.serial-a.rows.length} 次明细。累计数据含重答和提示。各类明细有交集，不能相加。空缺表示尚未记录。</p>
 ${b.unit?'<h2>强化与惩罚 · 情境测评</h2>'+outcomeSeries(b,false):''}
 <h2>近七天</h2><table><thead><tr><th>日期</th><th>答对 / 作答</th><th>正确率</th><th>有效用时</th></tr></thead>
 <tbody>${Array.from({length:7},(_,i)=>a.today-6+i).map(d=>{const m=summarize(a.days.get(d)||[]);return `<tr><td>${showDay(d)}</td><td>${m.ok} / ${m.n}</td><td>${m.acc}</td><td>${duration(m.ms)}</td></tr>`}).join('')}</tbody></table>
 <h2>知识点明细</h2><table><thead><tr><th>章节</th><th>知识点</th><th>掌握 / 总题数</th><th>待巩固</th><th>到期</th></tr></thead><tbody>
 ${a.groups.map(g=>`<tr><td>${esc(g.chapter)}</td><td>${esc(g.topic)}</td><td>${g.known} / ${g.ids.length}</td><td>${g.miss}</td><td>${g.due}</td></tr>`).join('')}</tbody></table>
 <p>掌握需独立答对至少两次，间隔三次其他作答或跨日。个人练习数据不代表普遍教学效果。</p>`
 document.body.append(paper)
 window.print()
}
