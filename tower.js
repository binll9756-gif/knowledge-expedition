// A tower expedition shares health, magic, defensive passives and a risk pot.
// Checkpoints live in the same slot, but never replace story stars or consume camp buffs.
const gates=['恢复 22 生命','宝箱再加 25 金币','恢复 3 魔力','生命上限和生命 +12','全胜领取宝箱']
function checkTower(s){
 const t=s.climb
 if(s.crowns!=null&&(!Array.isArray(s.crowns)||s.crowns.length!==3||s.crowns.some(n=>!natural(n)||n>3)))dataError()
 if(s.run?.tower&&!t)dataError()
 if(!t)return
 if(s.done!==5||![0,1,2].includes(t.mode)||!Array.isArray(t.path)||t.path.length>4||
   t.path.some(i=>!natural(i)||i>3)||new Set(t.path).size!==t.path.length||
   !Array.isArray(t.seen)||t.seen.length>s.bank.length||t.seen.some(i=>!natural(i)||i>=s.bank.length)||
   ![t.hp,t.max,t.mp,t.pot,t.good,t.n,t.clean].every(natural)||t.max>120||!t.hp||t.hp>t.max||t.mp>8||
   t.pot>350||t.good>t.n||t.clean>t.good||!Array.isArray(t.casts)||t.casts.some(k=>!natural(k)||k>4))dataError()
 const r=s.run
 if(r?.tower&&(r.i>4||r.floor!==t.path.length+1||r.eventSize||r.mode!==t.mode||t.path.includes(r.i)||(r.i===4)!==(t.path.length===4)))dataError()
}
function freshClimb(){
 const max=85+(learned(3)?15:0)
 return {mode:state.mode,hp:max,max,mp:3,casts:[],path:[],seen:[],pot:0,n:0,good:0,clean:0}
}
function towerCount(i){
 const n=state.bank.length
 return Math.min(n,i===4?Math.min(6,Math.max(3,n-12)):3)
}
function towerCards(i){
 const pool=state.bank.map((_,id)=>id)
 const used=new Set(state.climb.seen)
 const ranked=focusIds(pool,pool.length)
 return [...ranked.filter(id=>!used.has(id)),...ranked.filter(id=>used.has(id))].slice(0,towerCount(i))
}
function enterGate(i){
 if(state.done!==5||pendingGift()||state.run||i<0||i>4)return
 const t=state.climb??freshClimb()
 if(t.path.includes(i)||(i===4)!==(t.path.length===4))return
 state.climb=t
 begin(i,0,false,towerCards(i),0,'',true)
}
function loadClimb(r){
 const t=state.climb
 Object.assign(r,{tower:true,floor:t.path.length+1,mode:t.mode,hp:t.hp,max:t.max,mp:t.mp,casts:t.casts.slice(),segments:1,
  guarded:!!t.guarded,revived:!!t.revived,shieldUsed:!!t.shieldUsed})
}
function settleGate(r,win){
 const t=state.climb
 t.n+=r.n;t.good+=r.score;t.clean+=r.first
 if(!win){
  r.lost=t.pot
  state.climb=null
  return
 }
 const {hp,max,mp,guarded,revived,shieldUsed}=r
 Object.assign(t,{hp,max,mp,guarded,revived,shieldUsed,casts:t.mode===2?r.casts.slice():[]})
 t.seen=[...new Set(t.seen.concat(r.seen))]
 t.pot+=10*r.floor+(r.i===1?25:0)+(!r.assisted&&!r.miss.length?5:0)
 if(r.i===0)t.hp=Math.min(t.max,t.hp+restoreAmount(r,22))
 if(r.i===2)t.mp=Math.min(8,t.mp+3)
 if(r.i===3){t.max+=12;t.hp+=12}
 t.path.push(r.i)
 if(r.i===4){
  if(t.mode===2)t.pot+=50
  state.coins+=t.pot;r.gain+=t.pot
  const stars=t.n===t.clean?3:t.clean>=t.n*.7?2:1
  state.crowns??=[0,0,0]
  state.crowns[t.mode]=Math.max(stars,state.crowns[t.mode])
  r.summit={stars,good:t.good,n:t.n,pot:t.pot}
  state.climb=null
 }
}
function retireTower(){
 const t=state.climb
 if(!t||state.run&&!state.run.tower)return
 if(!confirm('带走宝箱中的 '+t.pot+' 金币，结束这次登塔？下次将从第一层开始。'))return
 state.coins+=t.pot
 state.climb=null
 if(state.run?.tower)state.run=null
 save();sound.play('select');map()
}
function gateText(i,mode){return i===0&&mode===2?'恢复 11 生命':gates[i]}
function tower(){
 if(guardExam())return
 if(state.done!==5||pendingGift())return map()
 const t=state.climb??freshClimb()
 const live=state.run?.tower?state.run:null
 const statsNow=live||t
 const n=t.path.length
 show(`<section class="towerHall">
 <div class="towerSky"><div><small>星书学院　✦　通关挑战</small><h2>星穹塔</h2><p>五王连战　/　${modes[t.mode]}</p></div>
 <button onclick="map()">返回地图</button></div>
 <div class="towerPanel"><div class="row"><strong>${live?'战斗已保存':n===4?'塔顶 · 魔龙苏醒':'第 '+(n+1)+' 层 · 选择守关者'}</strong>
 <span>${icon('chest')} 宝箱 ${t.pot} 金币</span></div>
 <div class="towerLine"><span>${icon('heal')} 生命 ${statsNow.hp} / ${statsNow.max}</span><span>${icon('charm')} 魔力 ${statsNow.mp} / 8</span><span>${icon('shield')} 防御${statsNow.guarded?'已用':'可用'}</span></div>
 <div class="gates">${boss.slice(0,5).map((b,i)=>{
 const done=t.path.includes(i),locked=done||!!state.run||(i===4&&n<4)
 return `<button class="gate g${i} ${done?'won':''}" data-gate="${i}" onclick="enterGate(${i})" ${locked?'disabled':''}>
 <small>${done?'✓ 已通过':i===4&&n<4?'集齐四枚星印':towerCount(i)+' 题'}</small>${portrait(i)}<strong>${b}</strong>
 <small>${gateText(i,t.mode)}</small></button>`
 }).join('')}</div>
 ${state.run?`<nav>${btn(live?'继续挑战 · '+foe(live):'先完成已保存的战斗','resume()','gold')}</nav>`:''}
 <p>前四层顺序由你决定。生命、魔力和已学技能带到下一层，防御与保命被动全程各一次。优先抽取薄弱题，击败魔龙登顶。</p>
 <small>不消耗背包、祝福和营地增益。每种法术${t.mode===2?'全程一次，登顶额外奖励 50 金币':'每层一次'}。每过一层宝箱增加「层数 × 10」金币，全程独立答对该层再加 5。失败会失去宝箱，途中可选择带走。</small>
 <div class="row towerBottom"><small>最佳星级　${modes.map((m,i)=>m+' '+('★'.repeat(state.crowns?.[i]||0)||'—')).join('　')}</small>
 ${state.climb&&(!state.run||live)?btn('带走宝箱并离塔','retireTower()','link'):btn('世界地图','map()','link')}</div>
 </div></section>`,'tower')
}
function towerFeedback(r,win){
 if(!win)return ['星穹塔 · 止步第 '+r.floor+' 层','未带出的宝箱失去 '+r.lost+' 金币。先看解析，再换一条登塔路线。']
 if(r.summit){
  const v=r.summit
  return ['星穹塔 · 五王连战达成','全塔 '+v.good+' / '+v.n+' 次答对　'+('★'.repeat(v.stars))+'　宝箱 '+v.pot+' 金币已计入']
 }
 const t=state.climb
 return ['星穹塔 · 第 '+r.floor+' 层通过',gateText(r.i,r.mode)+'　·　生命 '+t.hp+'/'+t.max+'　魔力 '+t.mp+'/8　宝箱 '+t.pot+' 金币']
}
 
// Endless play uses the practice grader and never replaces the campaign run.
function checkAscent(s){
 const a=s.ascent
 if(s.ascentBest!=null&&!natural(s.ascentBest))dataError()
 if(a==null)return
 const ids=v=>Array.isArray(v)&&v.length<=s.bank.length&&new Set(v).size===v.length&&v.every(i=>natural(i)&&i<s.bank.length)
 if(![a.floor,a.n,a.life,a.streak,a.peak].every(natural)||a.life>3||a.floor>a.n||a.floor>(s.ascentBest||0)||a.streak>a.peak||a.peak>a.floor||!ids(a.deck)||!ids(a.missed)||a.life&&!a.deck.length)dataError()
}
function ascentLobby(){
 if(guardExam())return
 if(!state)addBank(parse(demo),'教育心理学',true,true)
 const a=state.ascent,over=a&&a.life===0
 show(`<section class="frame ascentLobby">
 <div class="towerSky"><div><small>星书学院　✦　无限挑战</small><h2>${over?'登塔结束':'无尽之塔'}</h2>
 <p>${esc(state.name)} · ${state.bank.length} 题</p></div></div>
 <div class="ascentInfo">
 ${stats([['最高层',state.ascentBest||0],['当前层',a?.floor||0],['最佳连对',a?.peak||0],['已答题数',a?.n||0]])}
 <p>${over?'本次登上 '+a.floor+' 层，正确率 '+percent(a.floor,a.n)+'。错题已记入学习手册。':'答对一题升一层，答错失去一颗心。每升 5 层回复一颗心，最多三颗。'}</p>
 <small>题库用完自动洗牌，不限层数。进度随题库保存，不影响主线战斗。</small>
 <nav class="center">${btn(a&&!over?'继续攀登 · '+a.life+' 颗心':over?'再次挑战':'开始攀登',a&&!over?'nextAscent()':'startAscent()','gold')}
 ${a&&!over?btn('重新爬塔','restartAscent()'):''}${btn('世界地图','map()')}${btn('回到首页','home()')}</nav>
 ${over&&a.missed.length?'<h3>本次错题</h3>'+review(a.missed):''}
 </div></section>`,'ascent',over?11:12)
}
function restartAscent(){
 if(confirm('从第 0 层重新挑战？最高层和学习记录会保留。'))startAscent()
}
function refillAscent(a,last){
 a.deck=shuffled(state.bank.map((_,i)=>i))
 if(a.deck.length>1&&a.deck.at(-1)===last){
  const i=a.deck.length-1
  ;[a.deck[0],a.deck[i]]=[a.deck[i],a.deck[0]]
 }
}
function startAscent(){
 state.ascent={floor:0,n:0,life:3,streak:0,peak:0,missed:[]}
 refillAscent(state.ascent)
 save()
 nextAscent()
}
function nextAscent(){
 const a=state.ascent
 if(!a?.life)return ascentLobby()
 round=newRound(6,0,false,[a.deck.at(-1)],0,'无尽之塔')
 round.infinite=true
 if(screenName==='battle'&&$('ascentView')){
  $('restartRound').disabled=false
  question()
 }else battle()
}
function stepAscent(r,info,id){
 const a=state.ascent
 a.deck.pop()
 a.n++
 if(info.ok){
  a.floor++
  a.peak=Math.max(a.peak,++a.streak)
  state.ascentBest=Math.max(state.ascentBest||0,a.floor)
  info.effects.push('升至 '+a.floor+' 层')
  if(a.floor%5===0){
   info.rest=a.life<3?'回复一颗心':'生命已满'
   if(a.life<3){a.life++;info.effects.push('生命 +1')}
  }
 }else{
  a.life--;a.streak=0
  if(!a.missed.includes(id))a.missed.push(id)
  info.effects.push('生命 −1')
 }
 info.end=!a.life
 if(info.end)noteResult({...r,n:a.n,score:a.floor})
 else if(!a.deck.length)refillAscent(a,id)
}
function drawAscent(){
 const a=state.ascent
 const view=$('ascentView')
 if(!view.firstChild){
  view.innerHTML='<canvas aria-hidden="true"></canvas><div class="climbHud"></div>'
  mountStairs(view.firstChild,a.floor)
 }
 view.lastChild.innerHTML=`<div class="ascentLevel"><small>${skyNames[Math.floor(a.floor/5)%skyNames.length]}</small><strong>${a.floor} 层</strong>
 <span aria-label="剩余 ${a.life} 颗心">${'♥'.repeat(a.life)+'♡'.repeat(3-a.life)}</span></div>
 <div class="ascentSteps">${Array.from({length:5},(_,i)=>`<i class="${i<a.floor%5?'lit':''}">${5*Math.floor(a.floor/5)+i+1}</i>`).join('')}</div>
 <div class="ascentRecord">最高 ${state.ascentBest||0} 层<br>连对 × ${a.streak}</div>`
 if(turn?.result?.rest)view.lastChild.insertAdjacentHTML('beforeend',`<div class="landing" role="status">♥　${a.floor} 层休息台 · ${turn.result.rest}</div>`)
 if(turn?.answered)view.firstChild.react(turn.result.ok)
}
const climbDuration=1180
const skyNames=['星辉回廊','极光书廊','暮霞穹顶','月海长阶']
function mountStairs(canvas,floor){
 const c=canvas.getContext('2d')
 const rise=144,steps=9
 let start=-Infinity,won=false,lastStep=-1,prev=0
 canvas.react=ok=>{start=performance.now();won=ok;lastStep=0;if(ok)floor++}
 const ink=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
 const gem=(x,y,r,color)=>{ink(x-r,y,2*r+1,2,color);ink(x,y-r,2,2*r+1,color)}
 function draw(now){
  if(!canvas.isConnected)return
  requestAnimationFrame(draw)
  if(now-prev<(lowMotion?90:15))return
  prev=now
  const w=Math.round(300*canvas.clientWidth/Math.max(1,canvas.clientHeight))
  if(!w)return
  if(canvas.width!==w||canvas.height!==300){canvas.width=w;canvas.height=300;c.imageSmoothingEnabled=false}
  const t=lowMotion?0:now/1000,age=lowMotion?Infinity:Math.max(0,now-start)
  const progress=won?Math.min(1,age/climbDuration):1
  const moving=progress<1,base=moving?floor-1:floor
  const u=moving?progress*steps:0,step=Math.floor(u),frac=u-step
  if(won&&age<climbDuration+120&&step!==lastStep&&moving){sound.play('step');lastStep=step}
  if(won&&!moving&&lastStep>=0){lastStep=-1;if(floor%5===0)sound.play('landing')}
  const camera=(base+(moving?progress*progress*(3-2*progress)-.19*Math.sin(Math.PI*progress)**2:0))*rise,mid=w/2,span=Math.min(171,w*.255)
  const side=i=>i%2?-1:1
  const px=i=>mid-side(i)*span
  const py=i=>207+camera-i*rise
  const theme=Math.floor(base/5)%4
  const [night,horizon,light]=[['#141043','#6962cf','#7deaff'],['#072b45','#32a199','#93ffce'],['#311846','#dd6678','#ffcf80'],['#0a1542','#396ab2','#dbbaff']][theme]
  const sky=c.createLinearGradient(0,0,0,300)
  sky.addColorStop(0,night);sky.addColorStop(1,horizon)
  ink(0,0,w,300,sky)
  for(let j=0;j<100;j++){
   c.globalAlpha=.68+.3*Math.sin(t*2+j)
   gem((j*137)%w,(j*47+camera*.13)%300,j%11?0:3,'#fff4c9')
  }
  c.globalAlpha=1
  const moonX=mid+span*.52
  c.shadowColor=light;c.shadowBlur=26
  c.fillStyle='#fff3c6';c.beginPath();c.arc(moonX,108,32,0,7);c.fill();c.shadowBlur=0
  if(theme===1){
   for(let x=0;x<w;x+=4){
    const y=30+22*Math.sin(x*.019+t*.44)+18*Math.cos(x*.032-t*.57)
    for(let j=0;j<8;j++)ink(x,y+j*6,4,6,j<3?'#72ffc636':'#aefeff1c')
   }
  }else if(theme===2){
   for(let k=0;k<3;k++)for(let x=0;x<w;x+=4){
    const y=90+36*k+23*Math.sin(x*.024+k*6)+12*Math.cos(x*.063+k*13)
    ink(x,y,4,300-y,['#cb6a9080','#774377a8','#402858cd'][k])
   }
  }else if(theme===3){
   for(let j=0;j<3;j++){
    const a=t*.17+j*2.1
    c.strokeStyle=light;c.globalAlpha=.46;c.lineWidth=1.5
    c.beginPath();c.ellipse(moonX,108,68+j*7,19+j*4,a,0,2*Math.PI);c.stroke()
    gem(moonX+Math.cos(a)*(68+j*7),108+Math.sin(a)*(68+j*7),4,'#ffe397')
    c.globalAlpha=1
   }
  }
  for(let j=0;j<18;j++){
   const x=j*w/17-20,y=145+(j*43+camera*.08)%110
   ink(x,y,31,165,'#242052')
   for(let k=0;k<8;k++)ink(x+2*k,y-k*5,32-4*k,5,'#332f72')
   for(let k=0;k<3;k++)ink(x+5+8*k,y+9,3,8,k%2?light:'#ffca82')
  }
  for(let j=0;j<26;j++){
   const x=(j*113+t*(j%3+2))%(w+180)-110,y=175+(j*53+camera*.24)%154
   for(let k=0;k<4;k++)ink(x+9*k,y-4*k,100-k*21,6,'#e0d6ff24')
  }
  // Tall arched windows scroll more slowly than the stairs.
  for(let i=-4;i<=4;i++){
   const x=mid+i*242-121
   ink(x-16,0,32,300,'#171533');ink(x-10,0,20,300,'#45416f');ink(x-8,0,4,300,'#9384bc')
   for(let y=(camera*.55)%240-240;y<300;y+=240){
    for(let j=0;j<8;j++){
     const len=112-Math.round(Math.sqrt(1-(1-j/8)**2)*101)
     for(const d of [-1,1])ink(x+(d<0?-len:0),y+j*10,len,11,'#201c46')
    }
    for(const [off,width,col] of [[71,46,'#ada0cc'],[75,50,'#564579'],[82,40,'#c79856']])ink(x-width/2,y+off,width,5,col)
    gem(x,y+105,6,light)
    for(let j=0;j<4;j++){
     ink(x-11,y+120+j*26,22,2,'#221f42')
     ink(x+4,y+122+j*26,4,16,'#322857')
    }
    for(const d of [-1,1]){
     ink(x+d*40,y+37,1,57,'#be9765')
     ink(x+d*40-4,y+92,9,15,'#804d48')
     ink(x+d*40-2,y+94,5,10,'#ffd878')
     gem(x+d*40,y+98,3,'#ffebb5')
    }
   }
  }
  function slab(x,y,width,lit,rest){
   const l=x-width/2
   ink(l-2,y-1,width+4,24,'#110e2c')
   ink(l,y,width,20,rest?'#905035':'#514573')
   ink(l,y,width,6,lit?'#ffdea0':'#bcb4e5')
   ink(l,y+6,width,3,lit?'#d0904c':'#756ca2')
   ink(l+3,y+10,width-6,7,'#302954')
   ink(l+width/2-2,y+11,4,4,lit?'#ffce6c':light)
  }
  for(let i=base+2;i>=Math.max(0,base-1);i--){
   const x=px(i),y=py(i),d=side(i),rest=i>0&&i%5===0
   const breadth=rest?112:88
   for(let j=1;j<steps;j++){
    const xx=x+d*(40+(2*span-80)*(j-.5)/(steps-1))
    slab(xx,y-j*16,Math.ceil((2*span-80)/(steps-1))+4,i<base||i===base&&j<=step,false)
   }
   slab(x,y,breadth,i<=base,rest)
   const post=x-d*35
   ink(post-2,y-48,5,48,'#271839');ink(post-1,y-47,2,46,'#cf9552')
   c.shadowColor=rest?'#ffa243':light;c.shadowBlur=13
   gem(post,y-50,rest?10:6,rest?'#ffcf72':light);c.shadowBlur=0
   if(rest){
    ink(post-16,y-82,32,21,'#602e54')
    c.fillStyle='#fff2be';c.font='bold 16px sans-serif';c.textAlign='center';c.fillText('♥',post,y-66)
   }
   c.font='bold 13px monospace';c.fillStyle='#fff5d1';c.textAlign='center'
   ink(x-20,y+7,40,16,'#211b3a');c.fillText(i+'F',x,y+20)
  }
  const d=side(base),foot=j=>j===0?0:j===steps?span*2:40+(2*span-80)*(j-.5)/(steps-1)
  const x=px(base)+d*(foot(step)+(foot(step+1)-foot(step))*frac)
  const lift=moving?16*frac+Math.sin(frac*Math.PI)*8:0
  const stumble=!won&&age<380?Math.sin(age*.045)*6*(1-age/380):0
  const y=py(base)-step*16-lift
  function actor(sheet,rect,x,y,h,dir){
   if(!sheet.naturalWidth)return
   const width=Math.round(rect[2]*h/rect[3])
   c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1)
   c.drawImage(sheet,...rect,-Math.round(width/2),-h,width,h);c.restore()
  }
  ink(x-19,y+2,38,3,'#15122a9c')
  actor(artFiles[1],moving&&frac>.25&&frac<.83?[538,101,366,321]:[50,74,418,348],x+stumble,y,65,d)
  actor(artFiles[2],[504,132,286,226],x-d*35,y-53+Math.sin(t*4)*4,26,d)
  if(!won&&age<300)ink(0,0,w,300,'#ff416530')
  if(moving){
   for(let j=0;j<9;j++)gem(x-d*(9+j*4),y-5-Math.sin(j*3+t*11)*7,1,j%2?light:'#ffdf86')
  }
  if(won&&age>climbDuration&&age<climbDuration+650){
   const p=(age-climbDuration)/650
   c.globalAlpha=1-p
   for(let j=0;j<14;j++)gem(x+Math.cos(j*2.7)*p*65,y-12-p*(30+j*6),3,'#ffe597')
   c.globalAlpha=1
  }
 }
 requestAnimationFrame(draw)
}
