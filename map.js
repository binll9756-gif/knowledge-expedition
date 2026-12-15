const gifts=[
 ['星辉回响','每次暴击恢复 8 生命'],
 ['团子守护','每场战斗首次受伤减免 20'],
 ['寻宝直觉','每次合击额外获得 8 金币'],
 ['古树祝福','开战时生命上限与生命 +15'],
 ['浴火重生','每场首次致命伤后恢复到 20 生命'],
 ['破晓','本关答错的题重答正确时恢复 10 生命'],
 ['赏金契约','每次暴击额外获得 15 金币']
]
const learned=k=>state.skills?.includes(k)
const areaLore=[
 '古树用藤蔓封住书页。连续答对，让第一束光穿过枝叶。',
 '黄沙下埋着失落的借书证。留住连击，从甲虫手里夺回金币。',
 '寒气会在失误后凝结。用下一次正确回答击碎冰层。',
 '听见第三次轰鸣之前，决定要不要用盾挡下喷发。',
 '把四枚徽记放回书脊。最后一页上，魔龙会唤回你曾错过的题。',
 '在幽灯下找回迷路的记忆。两次间隔作答，才能把它们送回书中。'
]
const roads=['林间小径','砂岩回廊','霜松栈道','黑曜石桥']
const giftIcons=['bolt','cat','chest','heal','fire','star','coin']
function portrait(i){
 const [x,y,w,h]=guardianRects[i]
 return `<i class="portrait" aria-hidden="true" style="aspect-ratio:${w}/${h};background-size:${177400/w}% ${88700/h}%;background-position:${100*x/(1774-w)}% ${100*y/(887-h)}%"></i>`
}
function bestStars(i){
 const key=i+'-'+(segmentCount(mainSize(),i)-1)
 return state.stars[key]||0
}
function pendingGift(){return !state.run&&(state.skills?.length||0)<state.done}
function rewardPanel(){
 const choices=gifts.map((_,i)=>i).filter(i=>!learned(i)).slice(0,3)
 return `<div class="kicker">第 ${(state.skills?.length||0)+1} 章 · 星书升阶</div><h2>选择一项永久技能</h2>
 <div class="giftList">${choices.map(i=>btn(icon(giftIcons[i])+'<span>'+gifts[i][0]+'<small>'+gifts[i][1]+'</small></span>',`learn(${i})`)).join('')}</div>
 <small>每章首通可选一项，保留在当前题库中。</small>`
}
function chooseMode(){
 modal('选择难度',`<p>更改从下一场战斗生效，不影响当前进度。</p><div class="giftList">${modes.map((m,i)=>btn(icon(['book','flag','fire'][i])+'<span>'+m+(i===state.mode?'　✓':'')+'<small>'+modeTips[i]+'</small></span>',`state.mode=${i};save();map()`)).join('')}</div>`)
}
function map(){
 const count=wrong().length,active=state.run?.i??Math.min(4,state.done)
 const pending=pendingGift()
 const nav=btn(icon('fire')+' 旅行营地','camp()')+btn(icon('book')+' 学习手册','report()')+btn(icon('star')+' 星书图鉴','codex()')+treeEntry()+echoEntry()+practiceEntry()+btn('智能推荐','recommendation()')+btn('导出存档','backup()')
 show(`<div class="row atlasHead"><strong>星书大陆 <small>／ ${esc(state.name)}</small></strong><span>${restartButton()} <button class="difficulty" onclick="chooseMode()">难度 · ${modes[state.mode]} ⌄</button>　主线 ${state.done}/5　 ${icon('coin')} ${state.coins}</span></div>
 <div class="worldGrid"><div class="atlas"><canvas id="world" width="900" height="507" aria-hidden="true"></canvas>
 ${[[18,91],[54,87],[86,61],[83,29],[48,29],[16,30]].map(([x,y],i)=>{
 const open=i===5?count||state.run?.i===5:i<=state.done
 return `<button style="left:${x}%;top:${y}%" class="${i===active?'gold':''}" ${open&&!pending?'':'disabled'} data-zone="${i}" title="${open?areaLore[i]:i===5?'有错题后开放':'通过上一章后解锁'}">${i===5?'错题 '+count:i<state.done?'✓':open?'▶':'◇'} ${zones[i]}</button>`
 }).join('')}
 <button class="skyEntry" onclick="ascentLobby()" title="无尽答题 · 最高 ${state.ascentBest||0} 层"><img src="assets/island.png" alt=""><span>无尽之塔</span></button></div>
 <div id="journey" aria-live="polite">${pending?rewardPanel():`
 <div class="kicker">${state.run?'战斗已保存':state.done===5?'远征通关 · 自由探索':'第 '+(active+1)+' 章 · '+boss[active]}</div>
 <div class="foePreview">${portrait(active)}<span>${bestStars(active)?'★'.repeat(bestStars(active)):''}</span></div>
 <h2>${zones[active]}</h2><p>${areaLore[active]}</p>
 ${state.run?btn('▶ 继续战斗 · 剩 '+state.run.list.length+' 题','resume()','gold'):
 btn(state.done===5?'再战魔龙 →':'前往'+zones[active]+' →',`document.querySelectorAll('.atlas button')[${active}].click()`,'gold')}
 ${state.done===5?btn(icon('star')+(state.climb?' 返回星穹塔':' 星穹塔 · 五王连战'),'tower()','towerEntry'):''}
 <small>${state.run?'可暂离战斗，到手册中复习。':active===4?'三形态 · 最多 18 题':'路段 '+(state.step[active]+1)+' / '+segmentCount(mainSize(),active)+'　·　每段独立保存'}</small>`}
 </div></div>
 <nav class="mapNav">${nav}</nav>
 ${state.ward||state.blessing?`<div class="boons">${state.ward?'✦ 团子祝福 · 生命 +20　':''}${state.blessing?campGifts[state.blessing-1]:''}　·　下场主线生效</div>`:''}
 ${paperResume()}${state.plan?planWidget(true):dueNotice()}
 ${count&&!pending&&!state.run?`<aside class="quest"><strong>✦ 迷途残页 · ${count} 道待巩固</strong>
 <small>优先挑选已间隔的薄弱题。支线需全部答对，借助提示不算掌握。</small>
 <nav>${!state.ward?btn('救援团子 · 1 题换下场主线生命 +20','encounter(1)'):''}
 ${count>=3?(pagesAvailable()?btn('追回残卷 · 3 题额外得 35 金币','encounter(3)'):`<small>再练 ${3-state.serial+state.pagesAt} 题，开启下一次追踪</small>`):''}${btn('前往墓地 · 最多 8 题','prepare(5)')}</nav></aside>`:''}
 ${state.skills?.length?'<details><summary>已学技能　'+state.skills.map(k=>gifts[k][0]).join(' · ')+'</summary>'+state.skills.map(k=>gifts[k].join('　')).join('<br>')+'</details>':''}
 <small>点击地标出发 · 前四章覆盖原题，第五章优先挑战薄弱题。◇ 通过上一章后解锁。</small>`,'map')
 animateWorld()
}
function learn(i){
 if(state.run||learned(i)||(state.skills?.length||0)>=state.done)return
 ;(state.skills??=[]).push(i)
 save();sound.play('win');map()
}
function prepare(i,part=state.step[i]||0){
 if(state.run?.i===i)return resume()
 if(pendingGift())return map()
 if(i>state.done&&i!==5)return map()
 const count=segmentCount(mainSize(),i)
 const available=i<state.done||i===5?count-1:state.step[i]||0
 if(part<0||part>available)return map()
 const role=segmentRole(part,count)
 const heading=role==='boss'?boss[i]:role==='mob'?miniboss[i]:elites[i]
 const n=i===4?Math.min(18,state.bank.length):i===5?Math.min(8,wrong().length):segmentIds(i,part).length
 if(!n)return map()
 const road=i<4&&count>1?`<div class="stages" aria-label="路段">${Array.from({length:count},(_,k)=>`<button class="${k===part?'active':''}" title="第 ${k+1} 段" ${k>available?'disabled':''} onclick="prepare(${i},${k})">${k<available||i<state.done?'★'.repeat(state.stars[i+'-'+k]||1):k===count-1?'♛':k+1}</button>`).join('')}</div>`:''
 const choices=`<div class="kicker">${zones[i]}　/　${count>1?'路段 '+(part+1)+' / '+count+' · ':''}${n} 题</div><h2>${heading}</h2>
 ${road}
 <small>${i<4&&count>1?roads[i]+' · '+(role==='boss'?'守关战':role==='mob'?'遭遇战':'精英战'):areaLore[i]}</small>
 <div class="giftList">${btn(icon('heal')+' 泉水小径 · 生命 +15',`equip(${i},true,${part})`)+btn(icon('chest')+' 寻宝岔路 · 通关 +20 金币',`equip(${i},false,${part})`)}</div>
 <nav>${btn('旅行营地','camp()','link')+btn('取消','map()','link')}</nav>`
 if(screenName!=='map')show(`<section class="prepare">${art(i)}<div id="journey"></div></section>`,'prepare')
 $('journey').innerHTML=choices
 $('journey').scrollIntoView({block:'nearest'})
}
function equip(i,bonus,part){
 $('journey').innerHTML=`<div class="kicker">${bonus?'泉水小径 · 生命 +15':'寻宝岔路 · 通关 +20 金币'}</div><h2>选一件装备</h2>
 <div class="giftList">${['守护斗篷 · 生命 +25','连击星戒 · 连击金币翻倍','补给药水 · 10 金币换 40 生命'].map((s,j)=>btn(icon(['shield','charm','potion'][j])+s,`begin(${i},${j+1},${bonus},null,${part})`)).join('')}</div>
 ${btn('重选路线',`prepare(${i},${part})`,'link')+btn('返回地图','map()','link')}`
 $('journey').scrollIntoView({block:'nearest'})
}
// Junctions and road centres in the original 900 × 507 atlas coordinates.
const worldTrails=(()=>{
 const fork=[438,251]
 const south=[fork,[438,327],[434,335],[426,340],[412,341],[399,337],[389,335],[378,337],[366,343],[355,351],[352,361],[344,366],[334,369],[330,379],[318,383],[306,390],[301,399],[300,411],[291,419],[271,423],[254,423],[246,427]]
 const sand=[...south,[263,433],[279,434],[287,439],[299,442],[306,451],[324,453],[348,449],[365,449],[386,451],[410,451],[424,445],[438,439],[450,422],[461,413],[477,411],[492,405]]
 const north=[fork,[454,246],[463,242],[460,234],[466,229],[482,226],[481,207],[488,202],[499,197]]
 return [
  [...south,[227,433],[211,435],[194,428],[191,416],[179,402],[174,394]],
  sand,
  [...sand,[516,406],[539,401],[558,399],[578,397],[604,392],[622,385],[627,375],[617,366],[603,362],[609,351],[620,347],[625,340],[641,334],[652,334],[669,340],[687,335],[697,323],[712,316],[715,307],[737,296],[754,288],[768,279]],
  [...north,[520,202],[548,202],[569,198],[581,189],[599,185],[616,180],[632,184],[628,170],[634,162],[650,155],[652,148],[642,138],[646,130],[660,124],[683,125],[703,126]],
  [...north,[506,190],[501,185],[483,180],[468,173],[458,159],[451,146],[441,125]],
  [fork,[429,254],[420,267],[403,263],[383,267],[377,260],[359,253],[355,242],[347,237],[314,236],[304,230],[309,221],[302,215],[289,209],[264,204],[244,209],[222,203],[202,207],[182,201],[176,187],[163,176],[165,169],[182,160],[197,153],[206,142],[199,135],[180,126],[166,116],[153,95]]
 ]
})()
function worldRoute(from,to){
 const a=worldTrails[from],b=worldTrails[to]
 let junction=0
 while(junction+1<Math.min(a.length,b.length)&&a[junction+1]===b[junction+1])junction++
 return [...a.slice(junction).reverse(),...b.slice(junction+1)]
}
const desertTrack=worldRoute(0,1).filter(p=>!worldTrails[0].includes(p)||worldTrails[1].includes(p))
function drawRiverBridge(c){
 // Continue the desert track along the southern edge of the ruins.
 c.save()
 c.lineJoin=c.lineCap='round'
 c.beginPath()
 for(const [x,y] of desertTrack)c.lineTo(x,y)
 c.strokeStyle='#92502ab0';c.lineWidth=9;c.stroke()
 c.strokeStyle='#ffcf80';c.lineWidth=6;c.stroke()
 c.setLineDash([2,5]);c.strokeStyle='#ffefaa';c.lineWidth=3;c.stroke()
 c.restore()
 c.fillStyle='#251d32aa';c.fillRect(430,268,21,48)
 for(let y=264;y<319;y+=5){
  c.fillStyle='#512b26';c.fillRect(428,y,20,5)
  c.fillStyle=y%2?'#d68b44':'#e19f58';c.fillRect(429,y,18,4)
  c.fillStyle='#ffce79';c.fillRect(429,y,18,1)
 }
 for(const x of [428,446]){
  c.fillStyle='#59281a';c.fillRect(x,261,3,56)
  c.fillStyle='#ffb956';c.fillRect(x+1,262,1,53)
  for(const y of [261,278,296,314]){
   c.fillStyle='#41202a';c.fillRect(x-1,y,5,7)
   c.fillStyle='#ffc45e';c.fillRect(x,y,3,3)
  }
 }
}
function regionLights(c,t){
 c.save()
 for(let j=0;j<30;j++){
  const phase=j*5.37+t,glow=.5+.5*Math.sin(phase)
  c.globalAlpha=.4+.6*glow
  c.fillStyle='#fff'
  c.fillRect(686+(j*41%180)+8*Math.cos(phase),174+(j*23+t*14)%130,2+j%2,2+j%2)
  c.fillStyle='#ffe5a4'
  c.fillRect(343+(j*79+t*24)%276,356+j*31%66+4*Math.sin(phase),3+j%9,1)
  if(j>=14)continue
  c.shadowBlur=6
  c.shadowColor=c.fillStyle='#f7ff83'
  c.fillRect(60+j*61%220+7*Math.cos(phase),276+j*23%123+10*Math.sin(phase),3,3)
  c.shadowColor=c.fillStyle='#69ffdf'
  c.fillRect(84+j*47%150+3*Math.cos(phase),139-(j*29+t*10)%60,3,4)
  c.shadowColor=c.fillStyle='#fff0a2'
  c.fillRect(366+j*37%115,42+j*19%56,3,6)
  c.shadowBlur=0
 }
 c.translate(594,92);c.scale(1,.32);c.rotate(t*.45)
 for(let j=0;j<6;j++){
  c.rotate(Math.PI/3)
  c.fillStyle='#d9ffff';c.fillRect(61,-5,4,12)
 }
 c.restore()
}
function animateWorld(){
 const canvas=$('world'),c=canvas.getContext('2d')
 c.imageSmoothingEnabled=false
 let facing=1
 let pos=state.location??0,route=[],start=0,target,distance=0
 function arrive(){
  pos=target;state.location=pos;save();route=[]
  prepare(pos)
 }
 canvas.parentElement.querySelectorAll('[data-zone]').forEach(b=>b.onclick=()=>{
  if(route.length||guardExam())return
  target=Number(b.dataset.zone)
  if(target===state.run?.i)return resume()
  if(state.run?.tower)return tower()
  if(state.run&&!confirm('出发后选择装备会替换当前战斗，继续吗？'))return
  sound.play('select')
  if(lowMotion||target===pos)return arrive()
  document.querySelector('.quest')?.remove()
  route=worldRoute(pos,target)
  distance=0
  for(let j=0;j<route.length;j++){
   if(j)distance+=Math.hypot(route[j][0]-route[j-1][0],route[j][1]-route[j-1][1])
   route[j]=[...route[j],distance]
  }
  start=performance.now()
  $('journey').innerHTML=`<div class="kicker">沿路出发</div><h2>${zones[target]}</h2><p>${areaLore[target]}</p><div class="track" role="progressbar" aria-label="行进进度" aria-valuemin="0" aria-valuemax="100"><i id="trekBar"></i></div>`
 })
 function draw(now){
  if(!canvas.isConnected)return
  requestAnimationFrame(draw)
  const t=lowMotion?0:now/1000
  c.clearRect(0,0,900,507)
  if(!lowMotion)regionLights(c,t)
  function sprite(i,rect,x,y,w,h){
   if(artFiles[i].naturalWidth)c.drawImage(artFiles[i],...rect,Math.round(x-w/2),Math.round(y-h),w,h)
  }
  for(const [x,y] of [[219,240],[398,201],[771,336],[253,169]]){
   c.fillStyle='#c5ffffab'
   for(let i=0;i<9;i++)c.fillRect(x-11+i*3,y+(i*13+t*42)%22,2,6)
  }
  for(let i=0;i<24;i++){
   const v=(t*.65+i/24)%1
   c.fillStyle=i%2?'#ffb32e':'#fff692'
   c.fillRect(752+Math.sin(i*9)*v*40,32-v*39,3,3)
  }
  for(let i=0;i<3;i++){
   const x=(i*367+t*9)%1100-120,y=46+i*151
   c.fillStyle='#ffffff66'
   for(const [dx,dy,w,h] of [[0,0,91,8],[16,-8,55,8],[29,-16,22,8]])c.fillRect(x+dx,y+dy,w,h)
  }
  c.save();c.translate(185,340);c.rotate(t*.65)
  for(let i=0;i<4;i++){
   c.rotate(Math.PI/2);c.fillStyle='#532a20';c.fillRect(-3,-30,10,30)
   c.fillStyle='#ffdfa0';c.fillRect(-1,-28,6,21)
  }
  c.restore()
  c.shadowColor="#28102a";c.shadowBlur=5;c.shadowOffsetY=2
  sprite(2,[856,455,459,341],405+91*Math.sin(t*.6),80+7*Math.sin(t*3),83,61)
  c.shadowBlur=0;c.shadowOffsetY=0
  drawRiverBridge(c)
  let [x,y]=worldTrails[pos].at(-1)
  if(route.length){
   const u=lowMotion?distance:Math.max(0,now-start)*Math.max(.27,distance/2750)
   const meter=$('trekBar')
   if(meter){
    const done=Math.round(gauge(u,distance))
    meter.style.width=done+'%';meter.parentElement.setAttribute('aria-valuenow',done)
   }
   const j=route.findIndex(point=>point[2]>u)
   if(j<0){[x,y]=route.at(-1);arrive()}
   else{
    const a=route[j-1],b=route[j],fraction=(u-a[2])/(b[2]-a[2])
    if(b[0]!==a[0])facing=Math.sign(b[0]-a[0])
    x=a[0]+(b[0]-a[0])*fraction;y=a[1]+(b[1]-a[1])*fraction
    c.save();c.beginPath();c.moveTo(x,y)
    for(const p of route.slice(j))c.lineTo(p[0],p[1])
    c.setLineDash([5,6]);c.lineDashOffset=-t*26;c.lineWidth=4;c.strokeStyle='#8f4a20';c.stroke()
    c.lineWidth=2;c.strokeStyle='#fff5a5';c.stroke();c.restore()
   }
  }
  c.fillStyle='#29182c99';c.beginPath();c.ellipse(x,y,23,5,0,0,7);c.fill()
  c.shadowColor="#fff8ba";c.shadowBlur=5
  const moving=route.length&&Math.sin(t*14)<0
  c.save()
  if(facing<0){c.translate(2*x,0);c.scale(-1,1)}
  sprite(1,moving?[538,101,366,321]:[50,74,418,348],x,y-Math.abs(Math.sin(t*(route.length?14:2)))*(route.length?8:2),62,52)
  sprite(2,[504,132,286,226],x-32,y-33+4*Math.sin(t*4),32,25)
  c.restore();c.shadowBlur=0
 }
 requestAnimationFrame(draw)
}
