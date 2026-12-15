function coach(result){
 if(round.i>5||round.tower||round.branch||state.learning.guide?.off)return ''
 const l=state.learning
 if(!l.guide&&state.serial>0)return ''
 const guide=l.guide??={answer:false,skill:false}
 let text='',act=''
 if(result?.study?.promoted&&!guide.growth){
  guide.growth=true;guide.off=true;save()
  text='你靠间隔后的独立作答掌握了这道题，知识树上有新变化。'
  act=btn('看枝条','knowledgeTree()')
 }else if(!guide.answer){
  if(!result)text='先看敌人的招式。选出答案，就能用书里的魔法迎战。'
  else{
   guide.answer=true;save()
   text=result.ok?'第一次命中！下一题可以试试魔法。':'先读解析，隔开几题再来试一次。'
  }
 }else if(!guide.skill&&!result&&round.spell===null&&!skillBlock(round,turn.id,0)){
  text='星光盾可以挡住这一题的反击。也可以直接作答。'
  act=btn('试试星光盾','skillInfo(0)')
 }else if(guide.skill&&!guide.treeTip&&result){
  guide.treeTip=true;save()
  text='间隔至少 3 次作答或隔天再挑战。独立答对两次，知识树就会长出新芽。'
 }
 if(!text)return ''
 return `<div class="coach"><span>${text}</span>${act}${btn(guide.off?'知道了':'跳过引导','skipCoach()','link')}</div>`
}
function skipCoach(){
 state.learning.guide={off:true};save()
 document.querySelector('.coach')?.remove()
}
