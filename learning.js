// All scheduling uses learning evidence. Elapsed time is descriptive only.
function initLearning(s){
 classifyCards(s.bank,s.name)
 const l=s.learning??={rows:[],books:[]}
 if(!l||!Array.isArray(l.rows)||!Array.isArray(l.books)||l.books.some(k=>typeof k!=='string'||!/^[\da-f-]{36}$/.test(k))||
  new Set(l.books).size!==l.books.length||!validEvents(s,l.rows))dataError()
 if(l.guide!=null&&(!l.guide||typeof l.guide!=='object'||Array.isArray(l.guide)||Object.values(l.guide).some(v=>typeof v!=='boolean')))dataError()
 if(l.seenTypes!=null&&(!Array.isArray(l.seenTypes)||l.seenTypes.some(k=>!['单选','多选','判断','填空','连线','排序'].includes(k))))dataError()
 for(const m of s.study){
  if(m.pendingHints!=null&&![0,1,2].includes(m.pendingHints))dataError()
  if([m.streak,m.lastAt,m.ms,m.hints,m.firstRight].some(v=>v!=null&&!natural(v)))dataError()
 }
 return s
}
function validEvents(s,rows){
 return Array.isArray(rows)&&rows.every(e=>e&&natural(e.id)&&e.id<s.bank.length&&e.uid===s.bank[e.id].uid&&
  [e.at,e.day,e.hints,e.level,e.seq].every(natural)&&e.day<1000000&&e.at<=8640000000000000&&e.level<=3&&
  (e.ms===null||natural(e.ms))&&typeof e.ok==='boolean'&&typeof e.first==='boolean'&&
  typeof e.mode==='string'&&typeof e.phase==='string')
}
function logAttempt(s,id,ok,assisted,detail={}){
 const m=s.study[id],x=s.bank[id],first=s.log[id][0]===1
 delete m.pendingHints
 const event={id,uid:x.uid,seq:s.serial,at:Date.now(),day:dayNumber(),ms:detail.ms??null,first,ok:!!ok,
  hints:Math.max(+!!assisted,detail.hints||0),level:m.level,mode:detail.mode||'冒险',
  phase:detail.phase||(x.variantOf?'变式':first?'初答':'原题重做')}
 if(detail.skipped)event.skipped=true
 if(detail.confusion)event.confusion=detail.confusion
 if(first&&!assisted&&!event.skipped)m.firstRight=+ok
 m.streak=ok?0:(m.streak||0)+1
 m.lastAt=event.at
 if(event.ms!=null)m.ms=(m.ms||0)+event.ms
 m.hints=(m.hints||0)+event.hints
 if(typeof countFocus==='function')countFocus(event.ms)
 s.learning.rows.push(event)
 return event
}
function topicGroups(s=state,ids=s.bank.map((_,i)=>i)){
 const grouped=new Map()
 for(const i of ids){
  const {topic,chapter}=s.bank[i],key=JSON.stringify([chapter,topic])
  if(!grouped.has(key))grouped.set(key,{key,chapter,topic,ids:[],known:0,seen:0,miss:0,due:0,first:0,right:0})
  const g=grouped.get(key),m=s.study[i]
  g.ids.push(i)
  if(m.level>=2)g.known++
  if(s.log[i][0])g.seen++
  if(s.log[i][2])g.miss++
  if(m.due&&m.due<=dayNumber())g.due++
  if(m.firstRight!=null){g.first++;g.right+=m.firstRight}
 }
 return [...grouped.values()].map(g=>({...g,ratio:g.known/g.ids.length,
  weak:g.seen?((g.seen-g.known)+2*g.miss+(g.first-g.right))/(4*g.seen):0}))
}
function recommend(s=state,pool=s.bank.map((_,i)=>i),count=10){
 const ids=[...new Set(pool)],stats=new Map()
 for(const g of topicGroups(s,ids))for(const i of g.ids)stats.set(i,g)
 const day=dayNumber()
 const danger=i=>s.log[i][2]||s.study[i].due&&s.study[i].due<=day
 const weight=i=>+spaced(s,i)*200+Math.min(12,s.study[i].streak||0)*5+s.log[i][2]*15+
  (s.study[i].due?Math.min(10,Math.max(0,day-s.study[i].due)):0)+stats.get(i).weak*20-s.study[i].level
 const ranked=ids.map(i=>[i,weight(i)]).sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(v=>v[0])
 const chosen=[],used=new Set()
 function take(n,filter,why){
  for(const i of ranked){
   if(chosen.length>=count||n<=0)return
   if(used.has(i)||!filter(i))continue
   used.add(i);chosen.push({id:i,why:why(i)});n--
  }
 }
 const rounds=Math.ceil(count/10)
 for(let r=0;r<rounds;r++){
  take(4,danger,i=>s.log[i][2]?'历史错题':'到期复习')
  take(3,i=>!danger(i)&&stats.get(i).weak>0&&s.study[i].level<2&&s.bank[i].topic!==unknownTopic,i=>'薄弱 · '+stats.get(i).topic)
  take(2,i=>!s.log[i][0],()=>'探索新题')
  take(1,i=>!danger(i)&&s.log[i][0]&&s.study[i].level>=2,()=>'已掌握抽查')
 }
 take(count,()=>true,i=>danger(i)?'补位 · 复习':s.log[i][0]?'补位 · 巩固':'补位 · 新题')
 return chosen
}
const activeTimer=(()=>{
 let elapsed=0,from=null,running=false
 function pause(){if(from!==null)elapsed+=performance.now()-from;from=null}
 function resume(){if(running&&from===null&&!document.hidden&&!$('panel').open)from=performance.now()}
 function read(){return Math.round(elapsed+(from==null?0:performance.now()-from))}
 function stop(){pause();running=false;return read()}
 if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
  document.getElementById('panel').addEventListener('close',resume)
 }
 return {start(ms=0){elapsed=ms;from=null;running=true;resume()},read,pause,resume,stop}
})()
