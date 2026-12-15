const percent=(n,d)=>d?Math.round(100*n/d)+'%':'—'
const gauge=(n,d)=>d?Math.min(100,100*n/d):0
function dueNotice(){
 const due=dueIds().length
 return due?`<div class="due row"><strong>${icon('clock')} 今天有 ${due} 道到期复习</strong>${btn('复习 '+Math.min(10,due)+' 题','practice(1)','gold')}</div>`:''
}
function showDay(day){
 const d=new Date(day*86400000)
 return (d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日'
}
function milestones(){
 return [
  ['第一束光','通过迷雾森林',state.done>=1,'star'],
  ['破茧','首次掌握一道题',mastered()>0,'bolt'],
  ['旅人的行囊','收藏一道题',!!state.pins.length,'chest'],
  ['遗忘克星','曾答错的题重新达到掌握',state.log.some(([n,y],i)=>n>y&&state.study[i].level>=2),'fire'],
  ['全卷足迹','练过题库中每一道题',state.log.every(([n])=>n),'map'],
  ['驯龙学者','通过魔王书城',state.done===5,'shield'],
  ['星书典藏','掌握整份题库',mastered()===state.bank.length,'book']
 ]
}
function stats(pairs){
 return `<div class="metrics">${pairs.map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>`
}
const reasons=['未标记','概念混淆','漏看条件','提取困难','知识空白']
const advice=['先标记一道错题，下一轮可按错因练习。','写出两个易混概念的区别，再各举一个例子。','作答前圈出否定词、限定范围和单位。','先合上资料完整复述，再查看选项。','先查原文，记下依据，明天再独立做。']
function reflectionButton(id){
 const mem=state.study[id]
 return `<button class="pin reflection" data-reflect="${id}" onclick="reflect(${id})">${mem.reason?'错因 · '+reasons[mem.reason]:'＋ 标记错因'}</button>`
}
function reflect(id){
 const mem=state.study[id]
 modal('给下次的自己留句话',`<small>${esc(state.bank[id].q)}</small>
 <div class="reasonOptions">${reasons.map((name,k)=>`<label><input type="radio" name="reason" value="${k}" ${(mem.reason||0)===k?'checked':''}> ${name}</label>`).join('')}</div>
 <label>我的提醒 <small>选填 · 最多 160 字</small><textarea id="memo" maxlength="160" rows="3" placeholder="下次先看清问的是原因还是结果……">${esc(mem.note||'')}</textarea></label>
 <small>保存在本题库，导出存档和学习报告时包含这条提醒。</small>
 <nav>${btn('保存提醒','saveReflection('+id+')','gold')+btn('取消','closePanel()')}</nav>`)
}
function saveReflection(id){
 const mem=state.study[id]
 mem.reason=Number(document.querySelector('#panel input:checked').value)
 mem.note=$('memo').value.trim()
 closePanel();save()
 for(const b of document.querySelectorAll('[data-reflect="'+id+'"]'))b.outerHTML=reflectionButton(id)
 const text=$('note'+id)
 if(text){text.textContent=mem.note?'我的提醒　'+mem.note:'';text.hidden=!mem.note}
 if($('diagnose'))$('diagnose').innerHTML=diagnose()
}
function reasonPool(reason){
 return wrong().filter(id=>state.study[id].reason===reason)
}
function diagnose(){
 if(!wrong().length)return ''
 const groups=reasons.map((name,i)=>[i,reasonPool(i).length]).filter(([i,n])=>i&&n).sort((a,b)=>b[1]-a[1])
 return `<div class="diagnostic"><strong>错因回顾</strong>　${groups.length?'当前待巩固 · '+reasons[groups[0][0]]+'最多':'可展开错题，记录这次卡在哪里。'}
 <nav>${groups.map(([i,n])=>btn(reasons[i]+' '+n+' 题 →',`practiceReason(${i})`)).join('')}</nav>
 <small>${advice[groups[0]?.[0]||0]}</small></div>`
}
function practiceReason(reason){
 const list=focusIds(reasonPool(reason),10)
 if(list.length)begin(6,0,false,reviewPath(list),0,reasons[reason]+' · 间隔练习')
}
function review(list,answers=[]){
 const byId=new Map(answers.map(a=>[a.id,a.choice]))
 return list.map(i=>{
  const x=state.bank[i],choice=byId.get(i)
  const text=a=>esc(answerText(x,a))
  return `<details class="questionLog"><summary><small>#${i+1}</small> ${esc(x.q)}</summary>
   <div class="row"><small>${studyLabel(i)} · 作答 ${state.log[i][0]} 次 · 提示 ${state.study[i].assists} 次</small><div>${state.log[i][0]>state.log[i][1]?reflectionButton(i):''} ${pinButton(i)} ${state.log[i][0]?btn('团子讲解','partner('+i+')','pin'):''}</div></div>
   <p id="note${i}" class="note" ${state.study[i].note?'':'hidden'}>我的提醒　${esc(state.study[i].note||'')}</p>
   ${choice?`<p class="${answerMatches(x,choice)?'ok':'bad'}">你的答案　${text(choice)}</p>`:''}
   <p class="ok">正确答案　${text(x.a)}</p>${x.why?'<p>'+esc(x.why)+'</p>':''}</details>`
 }).join('')
}
function results(r,info){
 const fight=r.i<6,win=!fight||info.win
 const rank=starsEarned(r,win)
 const last=r.segment===r.segments-1
 const total=state.bank.length,now=mastered()
 const towerText=r.tower&&towerFeedback(r,win)
 const heading=r.branch?win?'专项冒险完成':'专项冒险 · 先歇一会':towerText?towerText[0]:!fight?(r.i===7?'试卷已提交':'练习完成'):!win?(r.hp?'残页未集齐':'暂时撤退'):
  r.eventSize?'支线完成':r.i===4?'星书重燃 · 远征通关':r.i===5?'幽境归来':last?zones[r.i]+' · 挑战成功':'路段 '+(r.segment+1)+' 已通过'
 const reward=towerText?towerText[1]:r.eventSize===1?'团子祝福 · 下次主线生命 +20':r.eventSize===3?'三页残卷已归还 · 额外 35 金币已计入':
  r.i===4?'五枚徽记归位。星穹塔已经开启，领完技能就能挑战五王连战。':r.unlocked?'获得新技能选择机会 · '+(r.i<4?zones[r.i+1]+' 已开放':''):''
 const masteredChange=r.before==null?'尚未记录':`${r.before} → ${now} <small>/ ${total} 题</small>`
 const ending=win&&r.i===4&&!r.tower
 const action=r.branch?btn('回到知识树','knowledgeTree(state,round.branch)','gold'):r.tower?btn(state.climb?'选择下一层':'再闯星穹塔','tower()','gold'):!fight?'':!win&&r.i<5?btn('重试本路段',`prepare(${r.i},${r.segment})`,'gold'):
  win&&r.unlocked?btn('领取技能','map()','gold'):
  win&&!last?btn('前往下一段',`prepare(${r.i},${r.segment+1})`,'gold'):r.i===5&&wrong().length?btn('复习待巩固题','practice(2)','gold'):''
 const unresolved=r.paper?[...new Set([...r.miss,...r.helped])]:[...new Set([...r.miss,...r.helped])].filter(id=>r.i===7||state.log[id][2])
 const stars=`<div class="stamp" aria-label="${rank} 星">${[1,2,3].map(n=>'<span class="'+(rank>=n?'earned':'')+'">★</span>').join('')}</div>`
 const scene=r.summit?'tower':win?'dawn':'camp'
 const title=r.summit?'摘星登顶':ending?'天光重现':win?'战斗胜利':'战斗失利'
 show(`<section class="result ${fight?'settlement '+(win?'victory':'retreat'):''}">
 ${fight?`<div class="outcomeArt">
 <img src="assets/${scene}.png" alt="">
 <div class="verdict">
 <div class="outcomePlace">✦　${r.tower?'星穹塔 · 第 '+r.floor+' 层':zones[r.i]}　✦</div>
 <h2>${title}</h2>
 ${win?stars:'<div class="ember">✧　篝火未熄，再试一次　✧</div>'}
 </div>
 </div>
 <h3>${heading}</h3>`:stars+'<h2>'+heading+'</h2>'}
 ${win&&reward?`<p class="ok">${reward}</p>`:''}
 ${r.tower&&!win?`<p>${reward}</p>`:!win?`<p>${!r.hp?'生命耗尽。下次试试泉水小径和护盾。':r.eventSize?'支线需要全部答对。先回顾解析，再来救援。':r.i===5?'这次未能收回残页，先回顾解析再来。':'本轮可补位的题已用完，先回顾解析再来。'} 已获得的金币和历史记录保留。</p>`:''}
 ${stats([['答对次数',r.score+' / '+r.n],['正确率',percent(r.score,r.n)],['本轮首次独立答对',r.first+' / '+r.attempted],['整库掌握',masteredChange]])}
 ${ending?`<p>一路走过 ${Object.keys(state.stars).filter(k=>!k.startsWith('5-')).length} 个主线路段，练过 ${state.log.filter(a=>a[0]).length} 道原题。曾经答错、如今掌握的有 ${state.log.filter((a,i)=>a[0]>a[1]&&state.study[i].level>=2).length} 道。</p>`:''}
 <div class="ribbon"><span>提示 ${r.assisted} 次</span><span>待回顾 ${unresolved.length} 题</span>${fight?`<span>净化 ${r.released} 题</span><span>✦ +${r.gain} 金币</span>`:''}</div>
 ${r.paper?paperSummary(r):''}
 ${unresolved.length?`<div class="nextReview"><div><b>团子建议</b>　先回看「${esc(state.bank[unresolved[0]].topic)}」，再隔开练习。</div>
 ${btn('巩固本轮 '+unresolved.length+' 题','reviewRound()')}</div>`:r.paper?`<div class="nextReview"><span>已独立完成本轮。可以到知识树看看还有哪些枝条需要巩固。</span>${treeEntry()}</div>`:''}
 ${r.stolen?`<small>未追回的金币：${r.stolen}</small>`:''}
 <small class="rating">${r.tower?'本层评价　':''}${win?rank===3?'全程独立答对 · 三星':rank===2?'首次独立答对达到 70% · 二星':'完成挑战 · 一星':'本轮未获得星星'}${!r.tower&&r.mode===2&&win&&r.i<5?'　·　极夜奖励 +25 金币已计入':''}</small>
 <nav class="center">${action}${btn('世界地图','map()')+btn('学习手册','report()')+btn('营地','camp()')}</nav>
 ${unresolved.length?' <h3>本轮错题与提示题</h3>'+review(unresolved,r.history):''}
 ${r.i===7||r.paper?'<h3>其余试题</h3>'+review(r.seen.filter(id=>!unresolved.includes(id)),r.history):''}
 </section>`,r.tower?'towerResult':ending?'ending':'result',fight&&!ending?(win?10:11):undefined)
}
function reviewRound(){
 const r=round
 const ids=[...new Set([...r.miss,...r.helped])].filter(id=>r.paper||state.log[id][2])
 if(ids.length)beginPaper(false,reviewPath(ids),'本轮回顾 · 间隔巩固')
}
function pools(){
 return [state.bank.map((_,i)=>i),dueIds(),wrong(),state.pins,state.log.flatMap(([n],i)=>n?[]:[i]),state.study.flatMap((x,i)=>x.level>=2?[i]:[])]
}
const filters=['全部','今日到期','待巩固','收藏','未练习','已掌握']
function practice(filter){
 const pool=pools()[filter]
 if(!pool.length)return report()
 const list=filter===3?shuffled(pool).slice(0,10):focusIds(pool,10)
 const route=filter===2?reviewPath(list):list
 begin(6,0,false,route,0,filters[filter]+'练习'+(route.length>list.length?' · 穿插 '+(route.length-list.length)+' 题':''))
}
function journalList(filter=0,page=0){
 const sets=pools(),list=sets[filter]
 const offset=page*12,subset=list.slice(offset,offset+12)
 $('journalList').innerHTML=`<nav class="filters">${sets.map((ids,i)=>btn(filters[i]+' '+ids.length,'journalList('+i+')',i===filter?'active':'')).join('')}</nav>
 <div class="row"><small>展开查看答案和解析，收藏可单独复习。</small>${list.length?btn(filter===2?'开始间隔练习':'练习 '+Math.min(10,list.length)+' 题','practice('+filter+')'):''}</div>
 ${list.length?review(subset):'<p>此分类暂无题目。</p>'}
 <nav class="center">${page>0?btn('上一页',`journalList(${filter},${page-1})`):''}${list.length>12?`第 ${page+1} / ${Math.ceil(list.length/12)} 页`:''}${offset+12<list.length?btn('下一页',`journalList(${filter},${page+1})`):''}</nav>`
}
function report(){return dataCenter()}
function exportReport(){
 const lines=['知识远征 · 学习报告',state.name+'　'+new Date().toLocaleDateString('zh-CN')]
 const all=state.log.reduce((n,a)=>n+a[0],0),good=state.log.reduce((n,a)=>n+a[1],0)
 lines.push('原题覆盖 '+state.log.filter(x=>x[0]).length+'/'+state.bank.length+'　累计正确 '+good+'/'+all+'（含重答和提示）',
 '已掌握 '+mastered()+'/'+state.bank.length+'　今日到期 '+dueIds().length+'　待巩固 '+wrong().length,
 '掌握标准：跨日或间隔至少三次其他作答，两次无提示答对。错答重置，提示后需独立再练。','',
 '最近记录（最多 30 场）',...state.records.map(x=>showDay(x.day)+'　'+zones[x.i]+'　答对 '+x.good+'/'+x.n+'　整库掌握 '+x.mastered),'','逐题自查')
 state.bank.forEach((x,k)=>{
  const mem=state.study[k],[n,y]=state.log[k]
  lines.push('','['+(k+1)+'] '+studyLabel(k)+'　答对 '+y+'/'+n+'　提示 '+mem.assists+' 次'+(mem.due?'　复习日 '+showDay(mem.due):'')+(state.pins.includes(k)?'　★ 收藏':''),x.q)
  if(mem.reason||mem.note)lines.push('错因：'+reasons[mem.reason||0]+'　提醒：'+(mem.note||''))
  if(state.log[k][2])lines.push('正确答案：'+answerText(x),x.why)
 })
 download('知识远征-学习报告.txt','\uFEFF'+lines.join('\r\n'))
}
