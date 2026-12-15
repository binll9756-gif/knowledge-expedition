// The four sets share the same concept mix. No scenario is used twice across assessments.
// [learner, setting, target behaviour, observable consequence, added, before, after, stimulus]
const echoConcepts=['正强化','负强化','正惩罚','负惩罚']
const echoStages=['入学初测','教学练习','变式挑战','隔日复测']
const echoScenarios=[
 [
  [0,'晨读课','主动分享摘抄','老师给她一枚喜欢的书签',1,2,6,'书签'],
  [1,'练琴房','主动校音','原本刺耳的校音提示声随即停止',0,3,8,'提示声'],
  [2,'桌游社','抢先翻牌','裁判收回他已获得的一枚积分牌',0,6,2,'积分牌'],
  [1,'版画课','把刻印垫留在桌上','老师增加一次她不喜欢的整理登记',1,5,1,'额外登记'],
  [0,'机房','提交实验记录','系统撤去她觉得烦人的弹窗',0,1,7,'弹窗'],
  [2,'配音课','在同伴录音时插话','老师取消他已获得的一次选曲机会',0,7,3,'选曲机会']
 ],[
  [2,'图书角','按时归还绘本','管理员撤下他不喜欢的催还标记',0,2,8,'催还标记'],
  [0,'拼图社','跳过队友的回合','队长收回她已赢得的一颗游戏星',0,5,2,'游戏星'],
  [1,'天文社','填写观测笔记','老师送给她喜欢的星图贴纸',1,2,7,'星图贴纸'],
  [0,'合唱排练','主动站回分声部标线','她耳机中令人分心的节拍提醒随即关闭',0,4,9,'节拍提醒'],
  [2,'校园广播','忘记关闭试音开关','老师增加一道他不喜欢的设备核查手续',1,6,2,'核查手续'],
  [1,'绘画课','未经允许拿同伴画笔','老师收回她原有的优先选色权',0,7,1,'优先选色权']
 ],[
  [1,'校园定向赛','越过规定路线抄近道','裁判扣除她已拿到的一枚赛徽',0,6,1,'赛徽'],
  [0,'烘焙社','把工具放回原位','工作台上令她烦躁的红色闪灯熄灭',0,3,7,'闪灯'],
  [2,'乐队合练','在休止符处抢拍','教练增加一次他不喜欢的单独节拍复核',1,7,2,'节拍复核'],
  [0,'辩论队','发言超出约定时长','主持人收回她已拥有的一张加时卡',0,5,2,'加时卡'],
  [1,'植物观察站','主动标记新芽','导师给她一次期待的显微摄影体验',1,1,5,'摄影体验'],
  [2,'自习室','调低耳机音量','他讨厌的音量警示音消失',0,2,9,'警示音']
 ],[
  [0,'机器人社','按步骤完成自检','控制台上干扰她的滚动提示停止',0,4,9,'滚动提示'],
  [2,'班级书展','擅自在展台堆放私人物品','组织者收回他原有的展位优先选择权',0,6,2,'优先选择权'],
  [1,'广播剧社','提前提交对白稿','导演给她一张期待的角色纪念卡',1,3,7,'纪念卡'],
  [2,'星空摄影课','盖上镜头盖','相机上使他烦心的蜂鸣提醒停止',0,2,6,'蜂鸣提醒'],
  [0,'沙盘演练','在规则说明时移动棋子','裁判拿走她已得到的一张道具券',0,8,3,'道具券'],
  [1,'共享画室','将颜料盘混放','管理员增加一项她不喜欢的颜色核对任务',1,7,1,'核对任务']
 ]
]
const pupilNames=['小禾','阿紫','小安']
function quadrant(added,up){return (added?0:1)+(up?0:2)}
function echoCase(id){
 const [actor,where,action,change,add,from,to,object]=echoScenarios[Math.floor(id/6)][id%6]
 const name=pupilNames[actor],up=to>from,k=quadrant(add,up)
 return {id,actor,name,where,action,change,add,from,to,object,up,k}
}
function echoDeck(){
 return echoScenarios.flat().map((_,id)=>{
  const s=echoCase(id)
  return {uid:'echo-v1-'+(id+1),q:`${s.where}，${s.name}每次${s.action}后，${s.change}。相同条件下，每 10 次机会中该行为从 ${s.from} 次变为 ${s.to} 次。这属于哪种后果？`,
   o:echoConcepts.slice(),a:letters[s.k],topic:echoConcepts[s.k],chapter:'强化与惩罚',source:'星书学院 · '+echoStages[Math.floor(id/6)],
   why:`${s.add?'增加':'移除'}了「${s.object}」，对应「${s.add?'正':'负'}」。目标行为「${s.action}」从 ${s.from} 次到 ${s.to} 次，频率${s.up?'升高，属于强化':'降低，属于惩罚'}。合起来是${echoConcepts[s.k]}。`}
 })
}
function echoErrors(book){
 const trouble=[0,0,0,0]
 for(const trial of book.unit.results.slice(0,2)){
  for(const {id,choice} of trial.answers){
   const target=echoCase(id).k
   if(choice!==target){trouble[target]+=2;trouble[choice]++}
  }
 }
 return trouble
}
function echoOrder(book,stage){
 const trouble=echoErrors(book)
 return Array.from({length:6},(_,i)=>stage*6+i).sort((a,b)=>{
  if(stage!==1&&stage!==2)return a-b
  return trouble[echoCase(b).k]-trouble[echoCase(a).k]||a-b
 })
}

function prepareEcho(){
 if(!state){
  addBank(parse(demo),'教育心理学',true,true)
 }
 if(!state.echo){
  const book=state.echo=freshProgress(echoDeck(),'回声教室')
  book.unit={results:[],current:null}
  save()
 }
 return state.echo
}
function checkEcho(s){
 const book=s.echo
 if(!book)return
 if(book.echo||book.run||book.branch||book.session||!book.unit||!Array.isArray(book.bank)||book.bank.length!==24)dataError()
 const deck=echoDeck()
 if(book.bank.some((x,i)=>!x||x.uid!==deck[i].uid||x.a!==deck[i].a))dataError()
 book.bank=deck
 validState(book)
 const {results,current,last}=book.unit
 if(!Array.isArray(results)||results.length>4)dataError()
 function validate(trial,stage,complete){
  if(!trial||trial.stage!==stage||!Array.isArray(trial.list)||!trial.list.length||trial.list.length>6||
    !trial.list.every(id=>natural(id)&&id<24&&(stage<4?Math.floor(id/6)===stage:Math.floor(id/6)<results.length))||
    new Set(trial.list).size!==trial.list.length||stage<4&&trial.list.length!==6||
    !Array.isArray(trial.answers)||trial.answers.length>trial.list.length||
    trial.answers.some((a,i)=>!a||a.id!==trial.list[i]||!natural(a.choice)||a.choice>3||!natural(a.ms)||!natural(a.hints))||
    complete&&(!natural(trial.day)||trial.answers.length!==trial.list.length))dataError()
 }
 results.forEach((t,j)=>validate(t,j,true))
 if(last)validate(last,4,true)
 if(current){
  if(current.choice!=null&&(!natural(current.choice)||current.choice>3)||current.revealed&&(!current.answers.length||![1,4].includes(current.stage))||current.ms!=null&&!natural(current.ms))dataError()
  if(current.stage!==4&&current.stage!==results.length)dataError()
  validate(current,current.stage,false)
  if(current.cards&&(!Array.isArray(current.cards)||current.cards.some(k=>![0,1,2].includes(k))))dataError()
  if(current.hints!=null&&(!natural(current.hints)||current.hints>2))dataError()
 }
}
function echoCount(trial){return trial.answers.filter(a=>echoCase(a.id).k===a.choice).length}
function echoLocked(book){
 return book.unit.results.length===3&&dayNumber()<=book.unit.results[2].day
}
function echoScore(a,stage){
 const book=state.echo
 const ok=echoCase(a.id).k===a.choice
 recordStudy(book,a.id,ok,a.hints>0,{ms:a.ms,hints:a.hints,phase:['初测','教学','变式','延迟复测','原题重做'][stage],
 mode:'回声教室',confusion:ok?'':echoConcepts[a.choice]})
 if(!ok)book.study[a.id].reason=1
 return ok
}
