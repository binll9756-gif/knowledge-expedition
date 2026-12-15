const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const zones=['迷雾森林','遗忘沙漠','极寒雪山','熔岩深渊','魔王书城','亡灵墓地','刷题 · 逐题核对','刷题 · 交卷核对']
const boss=['远古树灵','黄金圣甲虫','冰晶巨羊','熔岩巨龟','禁书魔龙','遗忘之灵']
const btn=(s,fn,cls='')=>`<button class="${cls}" onclick="${fn}">${s}</button>`
const art=i=>`<div class="scene" style="--x:${i%2?99.6:0.4}%;--y:${[0.4,50,99.6][i>>1]}%"></div>`
const warn=e=>$('error').textContent=e.message||e
const prefix='quest3:',oldPrefix='quest2:',activeKey='quest-active'
let state,slot,round,selected=[],turn,screenName,lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
function show(content,name='menu',music){
 paperTick()
 $('printOut')?.remove()
 activeTimer.stop()
 closePanel()
 document.body.dataset.page=name
 document.body.classList.toggle('reading',name==='battle'&&round.i>=6&&!round.infinite)
 const battleTrack=()=>round.infinite?12:round.tower?9:round.i<6?round.i:14
 score.enter(music??(name==='battle'?battleTrack():({home:13,tower:9,camp:7,map:6,prepare:6,ending:8}[name]??-1)))
 arena.stop()
 turn=null;screenName=name
 warn('');$('screen').innerHTML=content
 applyReading()
 scrollTo(0,0)
}
function settings(which){
 if(which==='sound')sound.enabled=!sound.enabled
 if(which==='motion'){lowMotion=!lowMotion;uiPrefs.still=false}
 if(uiPrefs.still)lowMotion=true
 applyReading()
 $('sound').textContent=sound.enabled?'音效 开':'音效 关'
 $('motion').textContent=uiPrefs.still?'动效 静':lowMotion?'动效 轻':'动效 强'
 document.body.classList.toggle('light',lowMotion)
 if(which){
  if(sound.enabled&&which!=='sync'){sound.unlock();sound.play('select')}
  savePrefs()
  if($('treetop'))drawBranches()
  try{localStorage.setItem('quest-settings',JSON.stringify([sound.enabled,lowMotion]))}catch{}
 }
}
function save(){
 studyArchive.compact(state)
 try{
  localStorage.setItem(prefix+slot,JSON.stringify(state))
  localStorage.setItem(activeKey,slot)
  $('notice').textContent=''
  return true
 }catch{$('notice').textContent='浏览器空间不足或禁止存储，切换题库前请导出存档。';return false}
}
function validState(s){
 if(!s||typeof s.name!=='string'||!natural(s.done)||s.done>5||!natural(s.coins)||
  !Array.isArray(s.bank)||!s.bank.length||s.bank.length>1000||!Array.isArray(s.log)||s.log.length!==s.bank.length||
  s.log.some(v=>!Array.isArray(v)||v.length!==3||!v.every(natural)||v[1]>v[0]||v[2]>2)||
  s.bank.some(x=>!x||!Array.isArray(x.o)||![x.q,x.a,x.why,...x.o].every(v=>typeof v==='string')||check(x)||!x.type&&x.a!==keyOf(x.a)))throw Error('存档格式无效，请选择游戏导出的 JSON。')
 if(s.skills!==undefined&&(!Array.isArray(s.skills)||s.skills.length>s.done||new Set(s.skills).size!==s.skills.length||s.skills.some(k=>!natural(k)||k>=gifts.length)))throw Error('技能记录无效')
 if(!natural(s.location)||s.location>5)s.location=s.run?.i??Math.max(0,s.done-1)
 checkAscent(s)
 const r=s.run
 if(r){
  const ids=a=>Array.isArray(a)&&a.every(i=>natural(i)&&i<s.bank.length)
  if(![r.i,r.hp,r.max,r.stage,r.remaining,r.monster,r.cap,r.combo,r.n,r.score,r.gain,r.total,r.item].every(natural)
    ||r.i>5||r.item>3||!r.hp||r.hp>r.max||!r.monster||r.monster>r.cap||!ids(r.list)||!ids(r.miss)||!r.remaining||r.remaining>r.list.length)throw Error('战斗存档不完整。')
 }
 checkEcho(s)
 checkPaper(s)
 checkPlan(s)
 if(s.branch){
  if(s.branch.i!==5||typeof s.branch.branch!=='string'||s.branch.eventSize!==0||s.branch.tower)throw Error('专项进度不完整。')
  validState({...s,branch:null,run:s.branch})
 }
 return initProgress(s)
}
function openSlot(id){
 const data=localStorage.getItem(prefix+id)??localStorage.getItem(oldPrefix+id)??(id==='legacy'?localStorage.getItem('expedition1'):null)
 if(!data)throw Error('未找到存档')
 state=validState(JSON.parse(data));slot=id
 save();updateDeadline()
}
function download(name,text){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function backup(){
 if(guardExam())return
 const s=state
 try{download(s.name.replace(/[\\/:*?"<>|]/g,'_')+'-存档.json',await studyArchive.exportSave(s))}
 catch(e){warn(e)}
}
function freshProgress(bank,name){
 return initProgress({name,bank,done:0,coins:0,shuffle:true,log:bank.map(()=>[0,0,0])})
}
function addBank(bank,name,builtIn=false,explore=false){
 let id=builtIn===true?'demo':builtIn||crypto.randomUUID()
 if(builtIn){
  try{
   if(localStorage.getItem(prefix+id)||localStorage.getItem(oldPrefix+id)){
    openSlot(id)
    return explore?map():play()
   }
  }catch{
   // Preserve an unreadable local slot instead of overwriting it with a fresh game.
   id=crypto.randomUUID()
  }
 }
 slot=id
 state=freshProgress(bank,name)
 save();explore?map():play()
}
function restartButton(){
 return btn(icon('restart')+' 重新冒险','askNewAdventure()','restart')
}
function askNewAdventure(){
 if(!state||guardExam())return
 modal('从第一章重新冒险？',`<p>沿用「${esc(state.name)}」的 ${state.bank.length} 道题和当前难度。新冒险的关卡、金币、技能和背包从头开始。</p>
 <p class="goldText">旧存档会保留在「我的题库」，随时可以切回。</p>
 <label class="setting"><input type="checkbox" id="keepStudy"> 新档也带上错题、笔记、收藏和学习记录</label>
 <p id="saveWarning" class="bad" role="alert"></p>
 <nav>${btn('确认重新冒险','newAdventure()','gold')+btn('取消','closePanel()')}</nav>`)
}
function newAdventure(){
 if(!$('panel').open||!$('keepStudy'))return
 const warning=$('saveWarning')
 if(!save()){
  warning.textContent='旧进度暂时无法保存，已取消重开。请先导出存档。'
  return
 }
 const base=state.name.replace(/ · 第\d+次远征$/,'')
 const names=new Set()
 for(const key of Object.keys(localStorage)){
  if(!key.startsWith(prefix)&&!key.startsWith(oldPrefix))continue
  try{names.add(JSON.parse(localStorage.getItem(key)).name)}catch{}
 }
 let n=2
 while(names.has(base+' · 第'+n+'次远征'))n++
 const fresh=freshProgress(state.bank,base+' · 第'+n+'次远征')
 if(state.mainCount)fresh.mainCount=state.mainCount
 fresh.mode=state.mode
 fresh.shuffle=state.shuffle
 if($('keepStudy').checked){
  for(const key of ['log','study','serial','pins','records','learning','echo','plan'])fresh[key]=structuredClone(state[key])
 }
 // The old slot stays active if the browser has no space for a second copy.
 const nextId=crypto.randomUUID()
 try{
  localStorage.setItem(prefix+nextId,JSON.stringify(fresh))
  localStorage.setItem(activeKey,nextId)
 }catch{
  warning.textContent='新存档空间不足，已保留原进度。请先导出存档。'
  return
 }
 state=fresh;slot=nextId
 play()
}
function restore(text){
 const next=validState(JSON.parse(text))
 if(next.learning.books.length||next.echo?.learning.books.length)throw Error('请选择已导出的完整存档，不能使用浏览器缓存片段。')
 const prev=state,prevId=slot
 state=next;slot=crypto.randomUUID()
 if(!save()){
  state=prev;slot=prevId
  throw Error('存储空间不足，未切换存档。请先备份当前进度。')
 }
 updateDeadline();map()
}
function home(){
 const resume=state?state.run?'继续战斗':'继续冒险':'体验冒险'
 show(`<section class="cover frame">
 <canvas aria-hidden="true" id="titleArt"></canvas>
 <div class="title"><small>✦　星 书 学 院　✦</small><h1>知识远征</h1></div>
 <div class="play">${btn('▶　'+resume,state?'play()':'addBank(parse(demo),\'教育心理学\',true)','gold')}
 <span>${state?esc(state.name)+' · '+state.bank.length+' 题':'教育心理学 · 15 道示例题'}</span></div>
 </section>
 <div class="launchline"><span>把自己的题库变成一场冒险</span>
 <nav>
 ${btn(state?'继续学习':'恢复学习',state?'continueStudy()':'library()','learnEntry')}</nav></div>
 <div class="portals">
 <button onclick="editor(false)"><i>⇧</i><div><b>导入题库</b><small>选择文件、拖入或粘贴题目</small></div><em>›</em></button>
 <button onclick="editor(true)"><i>✧</i><div><b>AI 出题</b><small>从教材生成题目 · 需联网</small></div><em>›</em></button>
 </div>
 ${state?`<nav class="center">${btn(icon('map')+' 世界地图','map()')+btn(icon('book')+' 学习手册','report()')+treeEntry()+echoEntry()+btn(icon('fire')+' 旅行营地','camp()')+restartButton()+btn('导出存档','backup()')}</nav>${paperResume()}${state.plan?planWidget(true):dueNotice()}`:'<nav class="center"><button onclick="echoLobby()" class="classEntry">回声教室</button><button onclick="addBank(parse(demo),&quot;教育心理学&quot;,true,true)">探索大陆 · 自选路线</button><button onclick="academyDeck()">四境试炼 · 48 题</button><button onclick="handbook()">玩法指南</button></nav>'}`,'home')
 arena.mount($('titleArt'),state?.run?.i??Math.min(state?.done??0,4),true)
}
function library(){
 let ids=[]
 try{ids=[...new Set(Object.keys(localStorage).filter(k=>k.startsWith(prefix)||k.startsWith(oldPrefix)).map(k=>k.slice(prefix.length)))]}catch{}
 const cards=[]
 for(const [i,id] of ids.entries()){
  try{
   const s=validState(JSON.parse(localStorage.getItem(prefix+id)??localStorage.getItem(oldPrefix+id)))
   cards.push(`<button class="slot" data-slot="${i}"><b>${esc(s.name)}</b><small>${s.bank.length} 题 · 已通关 ${s.done} / 5 ${s.run?' · 战斗中':''}</small>${id===slot?'当前题库':'打开地图 →'}</button>`)
  }catch{}
 }
 show(`<section><div class="row"><h2>我的题库</h2>${btn('回到首页','home()')}</div>
 <div class="formLine"><input type="search" aria-label="搜索题库" placeholder="搜索题库名称" oninput="document.querySelectorAll('.slot').forEach(b=>b.hidden=!b.querySelector('b').textContent.toLowerCase().includes(this.value.trim().toLowerCase()))">${state?btn('当前题库 · 分类与去重','organize()'):''}</div>
 <div class="grid">${cards.join('')||'<p>尚未保存题库。可以先试玩示例。</p>'}</div>
 <nav>${btn('导入题库','editor(false)','gold')+btn('体验示例',`addBank(parse(demo),'教育心理学',true)`)+btn('四境试炼 · 48 题','academyDeck()')+btn('下载试炼题库','downloadAcademy()')+btn('恢复存档',`$('restore').click()`)}
 <input hidden type="file" accept=".json" id="restore" onchange="readSave(this)"></nav>
 <small>进度保存在当前浏览器。更换设备、移动文件或清理浏览器前，请从地图导出存档。</small></section>`)
 document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{
  try{openSlot(ids[b.dataset.slot]);map()}catch(e){warn(e)}
 })
}
async function readSave(input){
 try{if(input.files[0])restore(await extract(input.files[0]))}catch(e){warn(e)}finally{input.value=''}
}
function wrong(){return state.log.flatMap((x,i)=>x[2]?[i]:[])}
function continueStudy(){
 if(state.session)return resumePaper()
 if(state.echo?.unit?.current)return echoTurn()
 if(state.plan)return launchPlan()
 if(dueIds().length)return practice(1)
 return report()
}
function play(){
 if(state.run)return resume()
 if(!state.done&&!state.step[0])return begin(0,1)
 map()
}
function encounter(size){
 if(state.run||size===1&&state.ward||size===3&&!pagesAvailable())return map()
 const pool=focusIds(wrong(),size)
 if(pool.length<size)return map()
 begin(5,1,true,pool)
}
function begin(i,item,bonus=false,custom=null,part=state.step[i]||0,mode='',towerRun=false){
 if(i===6||i===7)return beginPaper(i===7,custom||challenge(i),mode)
 if(guardExam())return
 if(item===3&&state.coins<10)return warn('金币不足，可以选守护斗篷或连击星戒。')
 const r=newRound(i,item,bonus,custom,part,mode,towerRun)
 if(!r)return map()
 round=r
 if(i<6){state.location=i;state.run=round;save()}
 battle()
}
function resume(){
 if(guardExam())return
 if(!state.run)return map()
 round=state.run
 battle()
}
function unfinishedExam(){
 return screenName==='battle'&&!round.paper&&round.i===7&&!turn?.end&&(round.n||selected.some(Boolean))
}
function leaveBattle(){
 if(round.paper){saveDraft();return map()}
 if(unfinishedExam()&&!confirm('本次考试尚未交卷，退出会丢失本轮作答。继续退出？'))return
 if(round.branch)return knowledgeTree(state,round.branch)
 if(round.infinite)return ascentLobby()
 if(round.tower)return tower()
 map()
}
document.querySelector('header').addEventListener('click',e=>{
 if(unfinishedExam()&&e.target.closest('.brand,button[onclick="library()"]')&&!confirm('本次考试尚未交卷，离开会丢失本轮作答。继续离开？')){
  e.stopPropagation();e.preventDefault()
 }
},true)
addEventListener('beforeunload',e=>{
 if(unfinishedExam()){e.preventDefault();e.returnValue=true}
})
function restartLabel(r){
 if(r.infinite)return '重新爬塔'
 return r.tower?'重开本层':r.i===7?'重新考试':r.i===6?'重做本轮':'重开本场'
}
function askReplay(){
 if(round.infinite)return restartAscent()
 if(screenName!=='battle'||!turn||turn.end)return
 const r=round
 const description=r.i===7?'本次未交卷的答案会清空，重新从第一题作答。':
  r.i===6?'从本轮第一题重新作答。已提交的答题记录和笔记会保留。':
  (r.tower?'回到本层入口，保留之前楼层的进度和宝箱。':'从本场第一题重新战斗，恢复开场生命和魔力，沿用路线和装备，不重复扣费。')
 const details=r.i<6?'<small>保留答题记录、错题和笔记。扣回本场所得金币和经验，退还本场消耗的道具，每种最多 5 件。</small>':''
 modal(restartLabel(r)+'？',`<p>${description}</p>${details}
 <nav>${btn('确认重开','replayBattle()','gold')+btn('取消','closePanel()')}</nav>`)
}
function replayBattle(){
 if(screenName!=='battle'||!turn||turn.end||!$('panel').open)return
 if(round.paper&&state.session){const p=state.session;return beginPaper(p.exam,p.ids,p.title,p.limit,true)}
 const next=restartRound(round)
 if(!next){closePanel();return warn('未找到本轮题目，请返回地图重新选择。')}
 round=next
 battle()
}
function battle(){
 const r=round,fight=r.i<6
 show(`<div id="battle" class="frame">
 <div class="row battleTop"><strong>${icon('flag')} ${r.studyMode?esc(r.studyMode):zones[r.i]} <small id="wave"></small></strong><div class="battleTools"><button id="restartRound" onclick="askReplay()">${icon('restart')} ${restartLabel(r)}</button><button onclick="leaveBattle()">${fight||r.infinite?'暂离':'退出本轮'}　×</button></div></div>
 ${fight?`<div id="hud"></div><div id="land"><div id="intent"></div>
 <canvas id="arena" aria-label="星书学徒对战${foe(r)}"></canvas><button id="arrival" hidden onclick="skipIntro()"></button></div>
 <div id="actions"></div>`:''}
 ${r.infinite?'<div id="ascentView"></div>':''}
 ${r.paper?paperToolbar():''}<div id="quiz"></div></div>
 <div class="help">${r.infinite?'每升 5 层回复 1 颗心 · 每题自动保存':fight?'答对 +1 魔力，暴击 +2 · 每题可施法一次 · 自动存档':r.i===7?'最后一题确认交卷后，统一显示答案和解析。':'答题后查看解析。'}<span id="keyHelp">1–6 或 A–F 选择　↵ 继续</span></div>`,'battle')
 if(fight)arena.mount($('arena'),r.i)
 question()
 if(fight){introduce(r);r.intro=false;save()}
}
function hud(r){
 if(r.infinite)return drawAscent()
 if(r.i>=6)return
 const bar=(title,n,max,cls)=>`<div class="${cls}"><div class="bartext"><b>${title}</b><span>${n} / ${max}</span></div><div class="hp" role="meter" aria-label="${title}生命" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${max}"><i style="width:${100*n/max}%"></i></div></div>`
 const hero=document.querySelector('.hero .hp i')?.style.width,enemy=document.querySelector('.enemy .hp i')?.style.width
 $('hud').innerHTML=bar(heroRanks[rankOf()],r.hp,r.max,'hero')+`<div class="mult ${r.combo>=2?'hot':''}">${r.combo?'× '+r.combo:'VS'}<small>${r.combo?'连击':'对决'}</small></div>`+bar(foe(r),r.monster,r.cap,'enemy')
 if(!lowMotion)for(const [prev,sel] of [[hero,'.hero'],[enemy,'.enemy']]){
  const el=document.querySelector(sel+' .hp i')
  if(prev&&parseFloat(prev)>parseFloat(el.style.width))el.animate([{width:prev},{width:el.style.width}],{duration:310,easing:'ease-out'})
 }
 const mark=r.tower?'星穹塔 '+r.floor+'/5':r.i===4?'形态 '+r.phase+'/3':r.eventSize?'支线':r.segments>1?'路段 '+(r.segment+1)+'/'+r.segments:'第 '+r.stage+' 波'
 $('wave').textContent=`${modes[r.mode]} · ${mark} · ${['星书','斗篷','星戒','药水'][r.item]} · ✦ ${state.coins}`
}
function question(){
 const r=round,id=r.list[0],x=state.bank[id],fight=r.i<6
 activeTimer.start()
 selected=[];turn={id,ready:false,answered:false,order:r.paper&&state.session.entries[state.session.at]?.order?.slice()||permutation(x,id),hints:r.i===7?0:state.study[id].pendingHints||0}
 hud(r)
 if(fight){
  const m=turn.move=intent(r,id)
  const banner=$('intent')
  banner.className=m.charged?'danger':''
  banner.innerHTML=`<strong>${m.name}</strong>　${m.tip} <span>失误 −${m.hurt}</span>`
  renderActions()
 }
 const theme={单选:'破解招式',判断:'识破幻象',多选:'组合符文',填空:'修复咒语',排序:'重建时间线',连线:'恢复联结'}[kind(x)]
 $('quiz').dataset.form=fight?kind(x):''
 const multi=!x.type&&x.a.length>1,manual=!!x.type||multi||r.i===7
 const taskHint=({填空:'填完所有空后确认',排序:'按正确顺序点击各项',连线:'先点左侧，再点右侧'})[x.type]
 $('quiz').innerHTML=`<div class="row quizTop"><div><span class="kind">${kind(x)}${fight?' · '+theme:''}</span>
 <small><span id="progress">${r.infinite?'本次第 '+(state.ascent.n+1)+' 题':fight?'击破进度 '+(r.total-r.list.length):r.n+1}${r.infinite?'':' / '+r.total}</span> ${fight&&r.miss.includes(id)?'· 再挑战':fight&&r.spirits.includes(id)?'· 旧错重逢':''}</small></div>
 <small id="prompt">${taskHint||(manual?multi?'可选多项':'选好后确认':'点击即'+(fight?'出击':'作答'))}</small>${pinButton(id)}</div>
 ${r.i===7?'':'<div id="partner"></div>'}
 <h3>${esc(x.q)}</h3><div id="aid" hidden></div>
 ${x.type?`<div id="task">${taskView(x)}</div>`:`<div class="options ${x.o.some(s=>s.length>48)?'long':''}">
 ${turn.order.map((j,k)=>`<button class="choice" aria-pressed="false" onclick="pick(${k})"><kbd>${letters[k]}</kbd><span>${esc(x.o[j])}</span><b></b></button>`).join('')}</div>`}
 <div class="response" id="response" ${manual?'':'hidden'}>
 <div><small id="mobileStatus"></small><div id="feedback" aria-live="polite">${taskHint|| (multi?'选齐答案后确认':'考试中，交卷后查看解析')}</div></div>
 <button id="go" class="gold" disabled onclick="submitTurn()">${fight?'出击':r.i===7&&r.list.length===1?'确认交卷':'确认答案'}</button></div>`
 $('keyHelp').textContent=x.type?(x.type==='填空'?'回车跳到下一空或提交':'点选完成后确认'):'1–6 或 A–F 选择　↵ 继续'
 if(x.type)updateTask()
 if(fight)showAid()
 renderPartner()
 if(r.paper)hydratePaper()
 if(window.scrollY>0)scrollTo({top:0,behavior:'instant'})
}
function pick(i){
 if(!turn||turn.answered||$('panel').open)return
 const x=state.bank[turn.id],a=letters[turn.order[i]]
 if(x.type||!a||document.querySelectorAll('.choice')[i].disabled)return
 skipIntro()
 if(x.a.length===1)selected=[a]
 else selected=selected.includes(a)?selected.filter(v=>v!==a):selected.concat(a)
 document.querySelectorAll('.choice').forEach((b,j)=>b.setAttribute('aria-pressed',String(selected.includes(letters[turn.order[j]]))))
 if(x.a.length===1&&round.i!==7)return answer()
 $('go').disabled=!selected.length;sound.play('select')
 if(round.paper){saveDraft();setPaperControls()}
}
function submitTurn(){
 if(!turn||$('panel').open)return
 if(!turn.answered)answer()
 else if(turn.ready)advance()
}
function answer(){
 if(!turn||turn.answered||!selected.length||$('panel').open)return
 const t=turn,r=round,id=t.id,x=state.bank[id],fight=r.i<6
 if(x.type&&$('go').disabled)return
 if(r.paper)return submitPaperAnswer()
 t.ms=activeTimer.stop()
 t.answered=true
 t.spell=r.spell
 const info=t.result=resolveTurn(r,t,taskValue(x))
 const {ok,damage,crit,duo,kill,coins}=info
 if(r.infinite)stepAscent(r,info,id)
 t.end=info.end
 $('restartRound').disabled=!!t.end
 if(r.i!==7||t.end)save()
 const buttons=[...document.querySelectorAll('.choice')]
 buttons.forEach(b=>b.disabled=true)
 document.querySelectorAll('#task input,#task button').forEach(b=>b.disabled=true)
 if(fight)document.querySelectorAll('#actions button').forEach(b=>b.disabled=true)
 const go=$('go')
 go.disabled=true
 $('response').hidden=false
 go.textContent=t.end?'查看结算':r.infinite?(ok?'继续攀登 ↑':'再试一题'):info.wave?r.i===4?'下一形态 →':'下一波 →':'下一题 →'
 $('feedback').textContent=fight?(ok?'星书蓄力…':'敌人反击！'):''
 if(fight){
  sound.play(ok?'launch':'growl')
  const rect=$('arena').getBoundingClientRect()
  if(rect.bottom<90||rect.top< -rect.height*.4)$('battle').scrollIntoView({block:'start'})
  arena.strike({form:kind(x),pieces:selected.length,move:t.move.name,ok,crit,duo,damage,kill,blocked:!ok&&!damage,burst:info.effects,spell:t.spell},resolve)
 }else resolve()
 function resolve(){
  if(turn!==t)return
  hud(r)
  if(fight){
   renderActions()
   const banner=$('intent')
   banner.className=ok||!damage?'cleared':'danger'
   banner.textContent=t.move.name+' · '+(ok?(r.i===5?(r.eventSize?r.eventSize===1?'成功救援':'收回残页':info.study.cleared?'已净化':info.assisted||!info.study.eligible?'仅练习':'收回记忆'):t.move.charged?'成功打断':'破解成功'):damage?'反击 −'+damage:'完全格挡')
   if(!lowMotion)banner.animate([{scale:'1.1'},{scale:'1'}],{duration:260})
   $('progress').textContent='击破进度 '+(r.total-r.list.length)+' / '+r.total
  }
  if(r.i!==7){
   sound.play(ok?crit?'crit':duo?'duo':'hit':fight&&!damage?'magic':'hurt')
   if(x.type)markTask(x)
   renderPartner(info)
   const key=paintChoices(x)
   const move=crit?'星雷暴击！':duo?'团子合击！':'命中！'
   const hit=ok?(fight?move+' −'+damage+'　+'+coins+' 金币':'回答正确'):(fight?(damage?'受伤 −'+damage:'已格挡')+'　':'答错了　')+'正确答案 '+(x.type?esc(answerText(x)):key.join(''))
   const msg=!ok?(fight&&r.list.includes(id)&&!t.end?'隔 3 题再战':'已收录错题'):info.assisted?'借助提示 · 需独立复习':info.study.cleared?'错题已净化':info.study.promoted?'已掌握':!info.study.eligible?'间隔不足 · 暂不升级':fight&&duo&&!kill?'下次答对将暴击':'已答对'
   $('prompt').textContent=msg
   $('mobileStatus').textContent=msg
   if(!ok)document.querySelector('.quizTop').insertAdjacentHTML('beforeend',reflectionButton(id))
   $('feedback').innerHTML=`<strong class="${ok?'ok':'bad'}">${hit}${info.effects.map(s=>'　'+s).join('')}${kill?(ok?'　击破！':'　生命耗尽'):''}</strong>${x.why?'<span>'+esc(x.why)+'</span>':''}`
  }else $('feedback').textContent='答案已记录'
  if(kill)setTimeout(()=>{if(turn===t)sound.play(ok?'win':'lose')},300)
  setTimeout(()=>{
   if(turn!==t)return
   go.disabled=false;t.ready=true
   if(t.buffer)return advance()
   const box=$('response')
   if(go.getBoundingClientRect().bottom>innerHeight-8)
    box.scrollIntoView({block:box.clientHeight>innerHeight*.75?'start':'nearest',behavior:lowMotion?'instant':'smooth'})
  },r.infinite&&ok&&!lowMotion?climbDuration:fight&&!lowMotion?kill?620:305:65)
 }
}
function advance(){
 if(!turn?.ready)return
 const r=round,t=turn
 if(r.paper)return nextPaper()
 if(r.infinite)return t.end?ascentLobby():nextAscent()
 if(!t.end)return t.result.wave?resume():question()
 results(r,t.result)
}
document.addEventListener('keydown',e=>{
 if($('panel').open||screenName!=='battle'||e.altKey||e.ctrlKey||e.metaKey||e.repeat||!turn)return
 if(e.isComposing||e.keyCode===229)return
 if(e.target.matches('.blanks input')){
  if(e.key==='Enter'){
   e.preventDefault()
   const next=[...document.querySelectorAll('.blanks input')].find(b=>!b.value.trim())
   if(next)next.focus()
   else submitTurn()
  }
  return
 }
 if(e.target.closest('#task button'))return
 const k=e.key.toUpperCase()
 if(!state.bank[turn.id].type&&/^[1-6A-F]$/.test(k)){e.preventDefault();pick(/\d/.test(k)?Number(k)-1:letters.indexOf(k))}
 if(k==='ENTER'){
  if(e.target.matches('button:not(:disabled)')&&e.target.id!=='go'&&e.target.getAttribute('aria-pressed')!=='true')return
  e.preventDefault()
  if(turn.answered&&!turn.ready)turn.buffer=true
  else submitTurn()
 }
})
try{
 const prefs=JSON.parse(localStorage.getItem('quest-settings'))
 if(prefs)[sound.enabled,lowMotion]=prefs
 const last=localStorage.getItem(activeKey)
 if(last)openSlot(last)
 else if(localStorage.getItem('expedition1'))openSlot('legacy')
}catch{$('notice').textContent='未读取到上次进度，可从“我的题库”恢复备份。'}
settings();home();updateDeadline()

