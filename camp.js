const campGifts=['篝火休整 · 生命 +25','研读秘卷 · 魔力 +4','商队委托 · 通关 +30 金币']
const shop=[
 ['生命药水','恢复 45 生命',35,'potion'],
 ['月光护符','完全挡下一次攻击',55,'charm'],
 ['秘法卷轴','恢复 4 魔力',30,'scroll'],
 ['流萤','旅装 · 琥珀光点',60,'star'],
 ['极光','旅装 · 冰蓝星芒',100,'charm'],
 ['晚樱','旅装 · 飘落花瓣',140,'fire']
]
const tales=[
 ['守夜人的火种','夜风卷起了火星。团子叼回半页星书，你想怎样度过今晚？'],
 ['沙海商队','狐狸摆开货架，亮出一卷地图。明天有商队要穿过流沙。'],
 ['冰川来信','雪落在信封上，老馆长嘱咐你把魔力留在最需要的时候。'],
 ['火山脚下','狐狸递来隔热手套。熔岩每三回合喷发，团子建议留一次防御。'],
 ['最后一盏灯','熔岩逐渐冷却。团子望着天边的书城，这是出发前的最后一晚。'],
 ['旅人的归途','书城重新点亮了灯。下一次远行，你打算带上什么？']
]
function campKey(){return state.done+'-'+(state.step[state.done]||0)}
function rested(){return state.done===5?state.restDay===dayNumber():state.events.includes(campKey())}
function camp(message=''){
 const rank=rankOf(),achievements=milestones(),[name,story]=tales[state.done]
 const used=rested()
 show(`<section class="camp">
 <div class="row"><strong>${icon('fire')} 月光营地</strong><b>${icon('coin')} ${state.coins} 金币</b>${btn('返回地图','map()')}</div>
 <div class="campArt"><canvas id="campScene" width="1086" height="362" aria-label="星书学徒、团子与旅行商人围坐在篝火旁"></canvas>
 <div class="nameTag">Lv.${rank+1}　${heroRanks[rank]} <small>${rank===5?'满级':state.fame+' / '+(8*(rank+1)**2)+' 经验'}</small></div></div>
 <div class="campBody"><div class="row"><h2>${name}</h2><b role="status" id="tradeMessage">${esc(message)}</b></div>
 <p>${story}</p>
 ${state.blessing?`<div class="boons">${campGifts[state.blessing-1]} · 下场主线生效</div>`:
 used?(state.done===5?'<small>今天已休整过。明天再来，团子为你留着位置。</small>':'<small>本路段已休整。首次完成下一路段后，篝火会再度燃起。</small>'):
 `<div class="grid picks">${campGifts.map((g,k)=>btn(icon(['heal','scroll','coin'][k])+g,`bless(${k+1})`)).join('')}</div><small>免费三选一，下场主线生效。${state.done===5?'通关后每天可休整一次。':'每个新路段可休整一次。'}</small>`}
 <div class="row shopTitle"><h3>${icon('chest')} 狐狸的行囊</h3>
 <small>消耗品最多携带 5 件 · 旅装为永久外观</small></div>
 <div class="grid shop">${shop.map(([label,desc,price,symbol],k)=>{
 const owned=k>=3&&state.perks.includes(k-2),wear=state.look===k-2&&k>=3
 const less=!owned&&state.coins<price
 return `<div class="ware"><div class="goods">${icon(symbol)}<div><strong>${label}${k<3?' × '+state.bag[k]:''}</strong><small>${desc}</small></div></div>
 <button onclick="buy(${k})" ${less||k<3&&state.bag[k]>=5?'disabled':''}>${owned?wear?'取下':'穿戴':k<3&&state.bag[k]>=5?'已满':icon('coin')+price+(less?' · 不足':' · 购买')}</button></div>`
 }).join('')}</div>
 <h3>星书徽章　${achievements.filter(a=>a[2]).length} / ${achievements.length}</h3>
 <div class="badges">${achievements.map(([s,desc,got,key])=>`<div class="${got?'won':''}" title="${desc}">${icon(key)}<strong>${s}</strong><small>${got?'已获得':desc}</small></div>`).join('')}</div>
 <nav>${btn('世界地图','map()','gold')+btn('学习手册','report()')+btn('导出存档','backup()')}</nav></div></section>`,'camp')
 campArt()
}
function bless(n){
 if(state.blessing||rested())return
 if(state.done===5)state.restDay=dayNumber()
 else state.events.push(campKey())
 state.blessing=n;save();sound.play('magic')
 camp('已休整')
}
function buy(k){
 const [label,,price]=shop[k],style=k-2
 let message=label+' 已放入背包'
 if(k<3||!state.perks.includes(style)){
  if(state.coins<price||state.bag[k]>=5)return
  state.coins-=price
  if(k<3)state.bag[k]++
  else state.perks.push(style)
 }
 if(k>=3){
  state.look=state.look===style?0:style
  message=label+(state.look?' 已穿戴':' 已取下')
 }
 const y=scrollY
 save();sound.play('select');camp(message);scrollTo(0,y)
}
function campArt(){
 const el=$('campScene'),c=el.getContext('2d')
 c.imageSmoothingEnabled=false
 function draw(time){
  if(!el.isConnected)return
  requestAnimationFrame(draw)
  const t=lowMotion?0:time/1000
  c.clearRect(0,0,el.width,el.height)
  const sprite=(i,rect,x,y,h)=>{
   const art=artFiles[i]
   if(art.naturalWidth)c.drawImage(art,...rect,x,Math.round(y),Math.round(h*rect[2]/rect[3]),Math.round(h))
  }
  c.fillStyle='#170e2780'
  for(const x of [288,716]){
   c.beginPath();c.ellipse(x,299,60,10,0,0,Math.PI*2);c.fill()
  }
  sprite(1,[50,74,418,348],175,141+Math.sin(t*2)*2,161)
  sprite(2,[504,132,286,226],114,107+Math.sin(t*3)*10,65)
  sprite(3,extraRects[8],612,140+Math.sin(t*2.3)*2,161)
  if(!lowMotion){
   const fire=c.createRadialGradient(480,241,10,480,241,100+11*Math.sin(t*6))
   fire.addColorStop(0,'#fff88199');fire.addColorStop(1,'#ff650000')
   c.fillStyle=fire;c.fillRect(340,110,270,270)
   for(let i=0;i<35;i++){
    const v=(i*13.67+t*.6)%1
    c.fillStyle=i%3?'#ffab2c':'#fff989'
    c.globalAlpha=1-v
    c.fillRect(475+Math.sin(i*4+t*4)*29+v*30,245-v*165,3,4)
   }
   c.globalAlpha=1
  }
 }
 requestAnimationFrame(draw)
}
const fieldNotes=[
 '藤盾会吸收部分伤害。把上一波的连击带过来，或者用落星雷配合答对来破盾。',
 '甲虫只会拿走本场获得的金币。连击夺回失物，也可以施放星光盾防盗。',
 '留意脚边的冰晶。冰封后再失误会受到更重的反击，答对就能碎冰回血。',
 '每三回合喷发。将免费防御留给不确定的题，或提前攒两点魔力开盾。',
 '第一形态积蓄力量，第二形态合击回血，第三形态召回旧错。保留魔力，最后阶段再求助团子。',
 '墓地一次最多挑战八题。隔开三次其他作答，或次日再来，独立答对才能净化。'
]
function codex(){
 show(`<section><div class="row"><h2>${icon('star')} 星书图鉴</h2>${btn('返回地图','map()')}</div>
 <p>收集守关者的星印。首次独立答对率达到 70% 可得两星，全程独立答对获得三星。</p>
 <div class="bestiary">${boss.map((name,i)=>{
 const stars=bestStars(i),cleared=stars>0||i<state.done
 return `<article class="${cleared?'found':''}">
 <div class="codexTop">${portrait(i)}<div><small>${zones[i]}</small><h3>${name}</h3>
 <b aria-label="最高 ${stars} 星">${stars?'★'.repeat(stars)+'☆'.repeat(3-stars):cleared?'已通过':i===5||i<=state.done?'待挑战':'未解锁'}</b></div></div>
 <p>${fieldNotes[i]}</p>
 ${i<4?`<small>沿途生灵　${miniboss[i]} · ${elites[i]}</small>`:i===4?'<small>觉醒形态　霜墨魔龙 · 焚天魔龙</small>':'<small>支线生灵　缚灵书怪 · 盗页书怪</small>'}</article>`
 }).join('')}</div>
 <nav>${btn('世界地图','map()','gold')+btn('旅行营地','camp()')+btn('学习手册','report()')}</nav></section>`,'codex')
}
