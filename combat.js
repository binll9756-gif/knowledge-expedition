// Actions that grant information also mark this answer as assisted.
const spells=[
 ['星光盾','抵消本题全部伤害和盗金',2,'shield'],
 ['治愈术','恢复 30 生命',3,'heal'],
 ['真知眼','排除一个错误选项',3,'eye'],
 ['落星雷','本题打断敌招。答对加速破甲，失误免伤。',4,'bolt'],
 ['团子助战','获得解题线索；没有专属线索时提供选项分析',5,'cat'],
 ['生命药水','恢复 45 生命',0,'potion'],
 ['月光护符','抵消本题伤害',0,'charm'],
 ['秘法卷轴','立刻恢复 4 魔力',0,'scroll']
]
const demoHints=[
 '先看发言次数怎样变，再看老师增加了什么。','先判断提示音是出现还是消失，再看系安全带行为的频率。',
 '哪项活动必须先离开材料？','看看各次练习之间有没有留出时间。','留意学习者第一次接触示范的方式。',
 '之前的经验对新技能起促进还是阻碍作用？','关注是否在检查自己理解到了哪一步。','想想评价发生在教学过程中还是结束以后。',
 '目标是能独立完成。想想外界帮助应如何随能力改变。','关注概念间的差异，而非重复次数。','想一想背出公式与解决新问题有什么不同。',
 '留意答案是不是直接摆在眼前。','分数能说明具体错在哪一步吗？','关注学习者如何在新旧内容之间建立联系。','观察刺激出现之后，行为的频率怎样变化。'
]
function skillBlock(r,id,k){
 const x=state.bank[id]
 if(r.tower&&k>=5)return '塔内无法使用道具'
 if(r.eventSize===1&&k===4)return '先解开团子的封印'
 if(r.spell!==null)return '本题已施法'
 if(r.casts.includes(k))return r.mode===2?'本场已使用':r.tower?'本层已使用':'本波已使用'
 if(k>=5&&!state.bag[k-5])return '库存不足'
 if(spells[k][2]>r.mp)return '魔力不足'
 if((k===1||k===5)&&r.hp===r.max)return '生命已满'
 if(k===2&&(x.o.length<3||x.a.length===x.o.length))return '本题不适用'
 if(k===7&&r.mp>=8)return '魔力已满'
 return ''
}
function spellAid(x,k){
 if(k===2){
  const j=x.o.findIndex((_,i)=>!x.a.includes(letters[i]))
  return {excluded:j,text:'真知眼排除了一个干扰项。'}
 }
 if(k===4){
  if(x.type==='填空')return {text:'各空参考答案长度：'+x.a.split('；').map(s=>[...s.split('／')[0]].length).join('、')+' 个字符。'}
  if(x.type==='排序')return {text:'第一步是「'+x.o[letters.indexOf(x.a[0])]+'」。'}
  if(x.type==='连线')return {text:'第一组：'+x.o[0]+' ↔ '+x.right[letters.indexOf(x.a[0])]}
  const n=sampleIndex(x)
  if(n>=0)return {text:demoHints[n]}
  const match=academy.find(row=>row[0]===x.q&&row.at(-3)===x.a&&row.slice(1,-3).join('\n')===x.o.join('\n'))
  if(match)return {text:match.at(-1)}
  if(kind(x)==='判断')return {text:/总是|所有|一定|任何|全部|必须|从不/.test(x.q)?'检查绝对条件，尝试举一个反例。':'把陈述拆成条件和结论，再检查结论是否总能成立。'}
  const clues=x.o.map((_,i)=>i).filter(j=>!x.a.includes(letters[j])).slice(0,Math.max(0,x.o.length-2)).slice(0,2)
  return {text:'团子提示：需要选 '+x.a.length+' 项。'+(clues.length?'已标出 '+clues.length+' 个干扰项。':'逐项检验是否满足题干的所有条件。'),clues}
 }
 return {}
}
let exampleRows
function sampleIndex(x){
 exampleRows??=parse(demo)
 return exampleRows.findIndex(y=>x.q===y.q&&x.a===y.a&&x.o.join('\n')===y.o.join('\n'))
}
function applySkill(r,id,k){
 if(skillBlock(r,id,k))return false
 if(k>=5){
  state.bag[k-5]--
  ;(r.spent??=[0,0,0])[k-5]++
 }
 else if(k===1||r.mode===2||r.tower)r.casts.push(k)
 r.mp-=spells[k][2]
 if(k===1||k===5)r.hp=Math.min(r.max,r.hp+restoreAmount(r,k===1?30:45))
 if(k===7)r.mp=Math.min(8,r.mp+4)
 r.spell=k;r.castCount++
 return true
}
function restoreAmount(r,amount){return r.mode===2?Math.floor(amount/2):amount}
function newRound(i,item,bonus,custom,segment,studyMode,towerRun=false,replay=null){
 const list=custom?.slice()||challenge(i,segment)
 if(!list.length)return null
 const segments=segmentCount(mainSize(),i)
 const ward=replay?replay.ward:i<5&&!towerRun&&state.ward
 const camp=replay?replay.camp:i<5&&!towerRun?state.blessing||0:0
 const max=replay?replay.max:75+(ward?20:0)+(i<6&&learned(3)?15:0)+(bonus?15:0)+[0,25,0,40][item]+(camp===1?25:0)
 const r={...extraRun(state,i),i,item,list,opening:list.slice(),total:list.length,bonus,ward,max,hp:max,n:0,score:0,combo:0,
  miss:[],stage:0,gain:0,segment,segments,camp,studyMode,eventSize:i===5&&custom?list.length:0,
  mp:camp===2?7:3,spirits:list.filter(id=>state.log[id][0]>state.log[id][1])}
 if(replay){
  r.mode=replay.mode
  r.eventSize=replay.eventSize
  if(replay.legacy){r.legacy=true;r.segments=1}
 }
 if(i<6){
  if(towerRun)loadClimb(r)
  else if(i<5&&!replay){state.ward=false;state.blessing=0}
  if(item===3&&!replay)state.coins-=10
  wave(r)
 }
 return r
}
function restartRound(r){
 // Earlier saves did not keep the opening queue. Recover it from attempted and pending cards.
 const cards=r.opening??(r.legacy&&r.i<4?chapterPool(mainSize(),r.i):
  [...new Set([...r.seen,...r.list,...r.miss])].slice(0,r.total))
 const fresh=newRound(r.i,r.item,r.bonus,cards,r.segment,r.studyMode,r.tower,r)
 if(!fresh)return null
 if(r.i<6){
  state.coins=Math.max(0,state.coins-r.gain)
  state.fame=Math.max(0,state.fame-(r.fameGain||0))
  r.spent?.forEach((n,k)=>state.bag[k]=Math.min(5,state.bag[k]+n))
  if(r.branch){fresh.branch=r.branch;fresh.eventSize=0;state.branch=fresh}
  else state.run=fresh
 }
 return fresh
}
// No immediate replay of an exposed answer. Keep the encounter length bounded.
// If the tail is too short, substitute a different card and queue this one for review.
function delayMiss(r,id){
 if(r.eventSize||r.i===5||r.n-r.score>r.total+3)return false
 if(r.list.length>=3&&!r.retried.includes(id)){
  r.list.splice(3,0,id);r.retried.push(id)
  return true
 }
 const excluded=new Set([...r.recent,...r.list])
 const candidates=state.bank.flatMap((_,i)=>excluded.has(i)?[]:[i])
 const practiced=candidates.filter(k=>state.log[k][0]>0)
 if(!candidates.length)return false
 const reserve=focusIds(practiced.length?practiced:candidates,1)[0]
 r.list.push(reserve)
 return true
}
function winReward(r){
 if(r.i>=6)return
 if(r.i<5){
  const last=r.segment===r.segments-1
  if(r.i===state.done){
   if(last){state.done++;r.unlocked=true}
   else state.step[r.i]=Math.max(state.step[r.i],r.segment+1)
  }
 }
 const extra=r.i===5&&!r.eventSize&&!r.souls?0:(r.mode===2?25:0)+(r.eventSize===3?35:0)+(!r.bonus?20:0)+(r.camp===3?30:0)
 if(r.eventSize===1)state.ward=true
 if(r.eventSize===3)state.pagesAt=state.serial
 state.coins+=extra;r.gain+=extra
}
function starsEarned(r,win){
 return !win?0:!r.miss.length&&!r.assisted?3:r.first/r.attempted>=.7?2:1
}
function noteResult(r){
 state.records.push({day:dayNumber(),i:r.i,good:r.score,n:r.n,mastered:mastered()})
 if(state.records.length>30)state.records.shift()
}
// Resolve one turn atomically. Presentation and storage run after the rules have settled.
function resolveTurn(r,t,choice){
 const id=r.list.shift(),x=state.bank[id],ok=answerMatches(x,choice),fight=r.i<6
 const assisted=r.spell===2||r.spell===4||!!t.hints
 const detail={ms:t.ms,hints:(t.hints||0)+Number(r.spell===2||r.spell===4),mode:r.branch?'专项冒险':r.infinite?'无尽之塔':r.tower?'星穹塔':r.i===7?'交卷核对':r.i===6?'逐题练习':'冒险'}
 const result={ok,assisted,damage:0,coins:0,effects:[],crit:false,duo:false}
 r.n++
 if(!r.seen.includes(id)){
  r.seen.push(id);r.attempted++
  if(ok&&!assisted)r.first++
 }
 if(assisted){r.assisted++;if(!r.helped.includes(id))r.helped.push(id)}
 if(!ok&&!r.miss.includes(id)){
  r.miss.push(id)
  if(fight)r.history.push({id,choice})
 }
 if(ok)r.score++
 if(!fight){
  r.history.push({id,choice,detail})
  result.end=!r.list.length
  if(r.i===6)result.study=recordStudy(state,id,ok,assisted,detail)
  else if(result.end)for(const a of r.history)recordStudy(state,a.id,answerMatches(state.bank[a.id],a.choice),false,a.detail)
  if(result.end&&!r.infinite)noteResult(r)
  return result
 }
 r.recent.push(id)
 if(r.recent.length>3)r.recent.shift()
 const m=t.move,fx=result.effects
 result.study=recordStudy(state,id,ok,assisted,detail)
 const block=[0,3,6].includes(r.spell),bolt=r.spell===3
 if(t.guarding)r.guarded=true
 const guardian=r.role==='boss'
 const ice=guardian&&r.i===2&&r.chilled
 r.combo=ok?r.combo+1:0
 if(ok){
  const crit=result.crit=r.combo%3===0
  const duo=result.duo=r.combo%3===2
  const shatter=r.vines&&(r.combo>=2||bolt)
  const extra=bolt||shatter||ice?8:0
  const raw=20+(crit?8:0)+extra-(r.vines&&!shatter?8:0)
  r.remaining--
  // Never erase an unanswered card, even on stacked critical hits.
  result.damage=r.i===5?Math.min(20,r.monster):r.remaining?Math.max(0,Math.min(r.monster-r.remaining*8,raw)):r.monster
  r.monster-=result.damage
  if(shatter){r.vines=false;fx.push('藤盾破裂')}
  if(ice){r.chilled=false;fx.push('碎冰反击')}
  if(m.name==='熔岩喷发')fx.push('打断喷发')
  if(r.stolen&&(r.combo>=2||bolt)){
   fx.push('夺回 '+r.stolen+' 金币');result.recovered=r.stolen;r.stolen=0
  }
  if(r.i===5&&!r.eventSize&&result.study.eligible&&!assisted){r.souls++;fx.push('释放亡魂')}
  if(result.study.cleared)r.released++
  const heal=Math.min(r.max-r.hp,restoreAmount(r,(m.heal||0)+(crit&&learned(0)?8:0)+(r.miss.includes(id)&&learned(5)?10:0)))
  if(heal){r.hp+=heal;fx.push('回血 '+heal)}
  result.coins=(crit?10:5)*(r.item===2&&r.combo>1?2:1)+(duo&&learned(2)?8:0)+(crit&&learned(6)?15:0)+(m.bonus||0)
  if(r.i===5&&!r.eventSize&&(!result.study.eligible||assisted))result.coins=0
  const credit=result.coins+(result.recovered||0)
  state.coins+=credit;r.gain+=credit
  r.mp=Math.min(8,r.mp+(crit?2:1))
  if(result.study.eligible){
   const xp=assisted?1:2
   state.fame+=xp;r.fameGain=(r.fameGain||0)+xp
  }
 }else{
  const shield=!block&&learned(1)&&!r.shieldUsed
  if(shield){r.shieldUsed=true;fx.push('团子守护')}
  if(t.guarding)fx.push('防御')
  if(block)fx.push(bolt?'雷霆打断':'护盾吸收')
  result.damage=block?0:Math.min(r.hp,Math.max(0,m.hurt-(shield?20:0)-(t.guarding?15:0)))
  r.hp-=result.damage
  if(guardian&&r.i===1&&!block){
   const loss=Math.min(10,r.gain,state.coins)
   if(loss){r.stolen+=loss;state.coins-=loss;r.gain-=loss;fx.push('被偷 '+loss+' 金币')}
  }
  if(guardian&&r.i===2)r.chilled=!block
  if(!r.hp&&learned(4)&&!r.revived){r.hp=restoreAmount(r,20);r.revived=true;fx.push('浴火重生 +'+r.hp)}
  if(r.hp){
   if(r.i===5&&!r.eventSize){
    // A review session can end with unresolved cards. Never report them as mastered.
    r.remaining--
   }else if(!delayMiss(r,id))r.withdrawn=true
  }
 }
 r.spell=null
 result.end=!r.hp||r.withdrawn||!r.list.length
 result.win=result.end&&r.hp>0&&!r.withdrawn&&(r.i!==5||r.score>0)
 result.kill=!r.hp||(!r.monster&&ok)
 if(result.end){
  if(r.branch)state.branch=null
  else state.run=null
  if(r.tower)settleGate(r,result.win)
  else if(result.win){
   winReward(r)
   if(!r.eventSize&&!r.branch){
    const key=r.i+'-'+r.segment
    state.stars[key]=Math.max(state.stars[key]||0,starsEarned(r,true))
   }
  }
  noteResult(r)
 }else if(!r.remaining){
  const next={...r}
  wave(next)
  if(r.i===4)next.hp=Math.min(r.max,r.hp+restoreAmount(r,5))
  state.run=next;result.wave=true
 }else if(r.branch)state.branch=r
 else state.run=r
 return result
}
