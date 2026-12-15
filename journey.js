// Local calendar days, independent of DST and time zone offsets.
function dayNumber(date=new Date()){
 return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000
}
function shuffled(xs){
 const list=xs.slice()
 for(let i=list.length-1;i>0;i--){
  const k=Math.floor(Math.random()*(i+1))
  ;[list[i],list[k]]=[list[k],list[i]]
 }
 return list
}
const natural=n=>Number.isSafeInteger(n)&&n>=0
const dataError=()=>{throw Error('进度数据不完整，请使用未修改的存档。')}
const modes=['研习','远征','极夜']
const modeTips=[
 '来敌伤害降低 35%，适合初次学习和集中复习。',
 '标准难度。每波可用一次治愈术，击败守关者解锁下一章。',
 '来敌伤害提高 35%，回血减半，每种法术每场限用一次。通关多得 25 金币。'
]
const memories=['待巩固','初识','掌握','熟练']
function mainSize(s=state){return s.mainCount??s.bank.length}
function initProgress(s){
 if(s.mainCount!=null&&(!natural(s.mainCount)||s.mainCount<1||s.mainCount>s.bank.length||s.bank.slice(s.mainCount).some(q=>!q.variantOf)))dataError()
 const today=dayNumber()
 if(s.v!==undefined&&s.v!==3)dataError()
 // Old records had no dates. Never infer long-term retention from a total score.
 if(s.v===undefined){
  s.v=3
  s.step=[0,0,0,0]
  s.study=s.log.map(([n,good,miss])=>({
   level:n&&good&&!miss?1:0,last:0,day:0,due:n?today:0,assists:0
  }))
  s.serial=s.log.reduce((v,x)=>v+x[0],0)
  s.bag=[0,0,0]
  s.records=[]
  s.perks=[]
  s.pins=[]
  s.events=[]
  s.fame=0
  s.ward=s.ward===true
  s.mode=1;s.stars={}
  if(s.run){
   const r=s.run
   Object.assign(r,extraRun(s,r.i),{eventSize:r.eventSize||0,legacy:true,segment:0,segments:1,role:'boss',phase:1})
  }
 }
 if(![0,1,2].includes(s.mode)||!s.stars||typeof s.stars!=='object'||Array.isArray(s.stars)||
   Object.entries(s.stars).some(([key,v])=>!/^[0-5]-\d{1,3}$/.test(key)||![1,2,3].includes(v)))dataError()
 if(![s.serial,s.fame].every(natural)||s.restDay!=null&&!natural(s.restDay)||
    s.pagesAt!=null&&(!natural(s.pagesAt)||s.pagesAt>s.serial)||!Array.isArray(s.step)||s.step.length!==4||
    s.step.some((n,i)=>!natural(n)||n>=segmentCount(mainSize(s),i))||
    !Array.isArray(s.study)||s.study.length!==s.bank.length||
    s.study.some(x=>!x||![x.level,x.last,x.day,x.due,x.assists].every(natural)||x.level>3||x.last>s.serial||x.day>1000000||x.due>1000000||
      x.reason!=null&&(!natural(x.reason)||x.reason>4)||x.note!=null&&(typeof x.note!=='string'||x.note.length>160))||
    !Array.isArray(s.bag)||s.bag.length!==3||s.bag.some(x=>!natural(x)||x>5)||
    !Array.isArray(s.records)||s.records.length>30||
    s.records.some(x=>!x||![x.day,x.i,x.good,x.n,x.mastered].every(natural)||x.i>7||x.day>1000000||x.good>x.n||x.mastered>s.bank.length)||
    !Array.isArray(s.perks)||s.perks.some(x=>!natural(x)||x>3)||
    !Array.isArray(s.pins)||s.pins.some(x=>!natural(x)||x>=s.bank.length)||
    !Array.isArray(s.events)||s.events.some(x=>typeof x!=='string'||!/^[0-4]-\d{1,3}$/.test(x))||
    ![undefined,0,1,2,3].includes(s.blessing)||![undefined,0,1,2,3].includes(s.look))dataError()
 if(s.run){
  const r=s.run
  if(r.opening!=null&&(!Array.isArray(r.opening)||r.opening.length!==r.total||r.opening.some(id=>!natural(id)||id>=s.bank.length))||
     r.spent!=null&&(!Array.isArray(r.spent)||r.spent.length!==3||!r.spent.every(natural))||
     r.fameGain!=null&&!natural(r.fameGain))dataError()
  if(!r.phase||r.phase>3||!r.stage||r.n<r.score||r.list.length>r.total||r.total>1000||r.phase>1&&r.i!==4||
    ![0,1,2].includes(r.mode)||!Array.isArray(r.casts)||r.casts.some(k=>!natural(k)||k>4)||
     !Array.isArray(r.history)||r.history.some(a=>!a||!natural(a.id)||a.id>=s.bank.length||typeof a.choice!=='string'||(s.bank[a.id].type==='填空'?a.choice.length>2500:!/^[A-F]+$/.test(a.choice)))||
     r.segments!==1&&r.segments!==segmentCount(mainSize(s),r.i)||r.i>=4&&r.role!=='boss')dataError()
  if(![r.phase,r.mp,r.segment,r.segments,r.before,r.first,r.attempted,r.assisted,r.stolen,r.souls,r.castCount,r.released].every(natural)
    ||r.mp>8||r.segment>=r.segments||!['boss','mob','elite'].includes(r.role)
    ||![0,1,3].includes(r.eventSize)||![0,1,2,3].includes(r.camp)
    ||![r.seen,r.helped,r.retried,r.spirits,r.recent].every(a=>Array.isArray(a)&&a.every(id=>natural(id)&&id<s.bank.length))
    ||(r.spell!=null&&(!natural(r.spell)||r.spell>7))||r.stolen>s.coins+1000000)dataError()
 }
 checkTower(s)
 if(typeof initLearning==='function')initLearning(s)
 return s
}
function mastered(s=state){return s.study.filter(x=>x.level>=2).length}
function dueIds(s=state){
 const day=dayNumber()
 return s.study.flatMap((x,id)=>x.due&&x.due<=day?[id]:[])
}
function spaced(s,id){
 const mem=s.study[id]
 return !mem.last||mem.day<dayNumber()||s.serial-mem.last>=3
}
function recordStudy(s,id,ok,assisted,detail){
 const x=s.study[id],log=s.log[id],today=dayNumber()
 const eligible=spaced(s,id)
 const oldLevel=x.level,oldDebt=log[2]
 log[0]++
 if(ok)log[1]++
 if(assisted)x.assists++
 if(!ok){
  log[2]=2;x.level=0
 }else if(assisted){
  x.level=Math.min(x.level,1)
  log[2]=Math.max(log[2],1)
 }else if(eligible){
  x.level=Math.min(x.level+1,3)
  log[2]=Math.max(0,log[2]-1)
 }
 x.last=++s.serial;x.day=today
 if(!ok||assisted||eligible)x.due=today+[1,1,3,7][x.level]
 if(s.learning)logAttempt(s,id,ok,assisted,detail)
 return {eligible,cleared:oldDebt>0&&!log[2],promoted:x.level>=2&&oldLevel<2}
}
function reviewPath(targets){
 // Put other cards before recently exposed errors without shortening the interval.
 const queue=[],others=state.bank.flatMap((_,i)=>targets.includes(i)?[]:[i])
 const extras=focusIds(others,3)
 for(const id of targets){
  while(!spaced(state,id)&&state.serial+queue.length-state.study[id].last<3&&extras.length){
   queue.push(extras.shift())
  }
  queue.push(id)
 }
 return queue
}
function pagesAvailable(){return state.pagesAt==null||state.serial-state.pagesAt>=3}
function priority(id){
 const [n,good,debt]=state.log[id],mem=state.study[id]
 return (spaced(state,id)?1000:0)+debt*150+(mem.due&&mem.due<=dayNumber()?90:0)+
  Math.min(10,n-good)*4+(3-mem.level)*5+(state.pins.includes(id)?20:0)
}
function focusIds(pool,limit){
 const scores=new Map(pool.map(id=>[id,priority(id)]))
 return shuffled(pool).sort((a,b)=>scores.get(b)-scores.get(a)).slice(0,limit)
}
function chapterPool(n,i){
 const first=Math.ceil(n*i/4),end=Math.ceil(n*(i+1)/4)
 return end>first?Array.from({length:end-first},(_,j)=>j+first):[i%n]
}
function segmentCount(n,i){
 return i<4?Math.max(1,Math.ceil((Math.ceil(n*(i+1)/4)-Math.ceil(n*i/4))/9)):1
}
function segmentIds(i,part){
 const pool=chapterPool(mainSize(),i),count=segmentCount(mainSize(),i)
 return pool.slice(Math.floor(part*pool.length/count),Math.floor((part+1)*pool.length/count))
}
function segmentRole(part,count){
 return part===count-1?'boss':part===count-2||part%3===2?'elite':'mob'
}
function challenge(i,part=0){
 if(i<4)return shuffled(segmentIds(i,part))
 if(i===5)return focusIds(wrong(),8)
 if(i===4){
  const all=state.bank.map((_,j)=>j)
  const n=Math.min(all.length,18)
  const chosen=focusIds(all,n)
  // The last form summons the player's weakest memories, including old mistakes.
  const echo=chosen.slice(0,Math.floor(n/3))
  return shuffled(chosen.slice(echo.length)).concat(shuffled(echo))
 }
 return shuffled(state.bank.map((_,j)=>j))
}
function extraRun(s,i){
 return {phase:1,mp:3,segment:0,segments:1,role:'boss',before:mastered(s),first:0,attempted:0,
  assisted:0,stolen:0,souls:0,released:0,castCount:0,seen:[],helped:[],retried:[],recent:[],spirits:[],
  eventSize:0,camp:0,spell:null,studyMode:'',history:[],mode:s.mode,casts:[],intro:false}
}
// Reference-dependent options must retain their original positions.
function permutation(x,id){
 const order=x.o.map((_,k)=>k)
 if(!state.log[id][0]||x.o.length<3||!state.shuffle||
    /以上|上述|前[两三四]|下列.*组合|都[不正对]|均[可不正]|[A-FＡ-Ｆ](?:[项、和或与.]|选项)|选项|(?:^|[^a-z])[A-F](?![a-z])|all of|none of|both |above|below/i.test([x.q,x.why,...x.o].join(' ')))return order
 const offset=(state.log[id][0]-1)%(order.length-1)+1
 return order.slice(offset).concat(order.slice(0,offset))
}
const heroRanks=['见习学徒','星墨行者','符文使者','秘卷学者','星书贤者','远征馆长']
function rankOf(s=state){return Math.min(5,Math.floor(Math.sqrt(s.fame/8)))}
const miniboss=['伞菇小妖','流沙团','雪尾狐','小火蜥']
const elites=['青苔角甲','紫晶蝎王','霜脊狼','黑曜巨像']
const dragonNames=['禁书魔龙','霜墨魔龙','焚天魔龙']
function foe(r){
 if(r.eventSize===1)return '缚灵书怪'
 if(r.eventSize===3)return '盗页书怪'
 if(r.role==='mob')return miniboss[r.i]
 if(r.role==='elite')return elites[r.i]
 return r.i===4?dragonNames[r.phase-1]:boss[r.i]
}
function wave(r){
 r.stage++
 if(!r.tower&&r.mode!==2)r.casts=[]
 if(r.i===4&&!r.legacy){
  r.phase=Math.min(3,r.stage)
  r.remaining=Math.ceil(r.list.length/(4-r.phase))
 }else if(r.legacy){
  r.remaining=Math.min(5,r.list.length)
 }else{
  // Compact decks still meet a scout and an elite before the guardian.
  const mini=r.i<4&&r.segments===1&&!r.tower
  r.role=mini&&r.stage===1&&r.total>=4?'mob':mini&&r.stage===(r.total>=4?2:1)&&r.total>=3?'elite':segmentRole(r.segment,r.segments)
  r.remaining=mini&&r.role!=='boss'?(r.role==='mob'?1:Math.max(1,Math.floor(r.total/4))):r.list.length
 }
 r.monster=r.cap=r.remaining*20
 r.vines=r.i===0&&r.role==='boss'&&r.remaining>=2
 r.chilled=false
 r.intro=r.role==='boss'&&r.i<6
}
function intent(r,id){
 const action=baseIntent(r,id)
 action.hurt=Math.round(action.hurt*[.65,1,1.35][r.mode])
 if(r.mode===2)action.tip=action.tip.replace(/(回血|恢复)\s*(\d+)/,(_,k,n)=>k+' '+Math.floor(n/2))
 return action
}
function baseIntent(r,id){
 if(r.eventSize===1)return {name:'封印',tip:'答对一题，解救团子',hurt:25}
 if(r.eventSize===3)return {name:'残页 '+r.score+'/3',tip:'连续找回三页',hurt:25}
 const lead=r.combo+1
 if(r.role==='mob')return {name:'试探',tip:'答对积攒魔力',hurt:22}
 if(r.role==='elite')return {name:'精英突袭',tip:'每逢双连击多得 5 金币',hurt:27,bonus:lead%2?0:5}
 switch(r.i){
  case 0:return r.vines?{name:'藤蔓护盾',tip:'两连击破盾并回血 12',hurt:26,heal:lead>=2?12:0}:
    {name:'回春',tip:'重答成功恢复 12 生命',hurt:23,heal:r.miss.includes(id)?12:0}
  case 1:return {name:r.stolen?'夺回宝藏':'流沙盗金',tip:r.stolen?'双连击夺回 '+r.stolen+' 金币':'答错会被偷走本场最多 10 金币',hurt:26,bonus:lead%2===0?10:0}
  case 2:return r.chilled?{name:'冰封',tip:'答对碎冰回血 8',hurt:35,heal:8,charged:true}:
    {name:'寒霜',tip:'失误将被冰封',hurt:25}
  case 3:return r.n%3===2?{name:'熔岩喷发',tip:'答对打断并回血 10',hurt:40,heal:10,charged:true}:
    {name:'蓄热 '+(r.n%3+1)+'/3',tip:'第三回合喷发',hurt:25}
  case 4:return [
    {name:'禁书封印',tip:'答对恢复 3 生命',hurt:24,heal:3},
    {name:'霜墨侵蚀',tip:'合击时恢复 6 生命',hurt:29,heal:lead%3===2?6:0},
    {name:r.spirits.includes(id)?'旧错幻影':'魔龙狂怒',tip:'暴击回血 10',hurt:35,heal:lead%3===0?10:0,charged:true}
   ][r.phase-1]
  case 5:if(!spaced(state,id))return {name:'近期重现',tip:'间隔不足，本题仅练习',hurt:25}
   return state.log[id][2]===1?{name:'终末回响',tip:'独立答对可净化，额外 10 金币',hurt:25,bonus:10}:
    {name:'灵魂汲取',tip:'独立答对释放亡魂，回血 8',hurt:25,heal:8}
 }
}
function studyLabel(id){
 const m=state.study[id]
 return state.log[id][2]?'待巩固':state.log[id][0]?memories[m.level]:'未练习'
}
