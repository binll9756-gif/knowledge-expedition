// Original, tiny inline icons. Text labels remain usable at small sizes.
const symbols={
 shield:'M3 3L10 1L17 3V11L15 14L10 18L5 14L3 11ZM10 4V14L14 10V6Z',
 bolt:'M10 1H17L11 8H16L5 19L8 11H3Z',
 heal:'M7 2H13V7H18V13H13V18H7V13H2V7H7Z',
 eye:'M1 9L5 5L10 3L15 5L19 9V11L15 15L10 17L5 15L1 11ZM5 10L10 14L15 10L10 6ZM8 8H12V12H8Z',
 cat:'M2 2L7 5H13L18 2V13L15 17H5L2 13ZM5 8V11H7V8ZM13 8V11H15V8ZM8 12L10 15L12 12Z',
 potion:'M7 1H13V4H12V7L17 11V16L15 18H5L3 16V11L8 7V4H7ZM9 4V8L6 11H14L11 8V4Z',
 charm:'M10 1L17 10L10 19L3 10ZM10 6L7 10L10 14L13 10Z',
 scroll:'M3 1H18V7H15V17L13 19H2V14H4V6H2V2ZM6 5H13V3H6ZM6 10H12V8H6ZM6 14H10V12H6Z',
 book:'M1 3H8L10 5L12 3H19V16H12L10 18L8 16H1ZM3 6V13H8V6ZM12 6V13H17V6Z',
 fire:'M8 1L13 5L14 9L16 7L18 11V15L14 19H6L2 15V10L5 5L6 9L9 6ZM10 10L7 14L10 17L13 14Z',
 coin:'M6 1H14L19 6V14L14 19H6L1 14V6ZM8 5V15H12V5Z',
 restart:'M1 3H4V6L7 3H14L18 7V14L14 18H6L2 14V12H5V13L7 15H13L15 13V8L13 6H8L6 8H9V11H1Z',
 flag:'M3 1H5V3H11L13 5H19L16 9L19 13H12L10 11H5V19H3Z',
 star:'M10 1L13 7L19 8L14 12L16 19L10 15L4 19L6 12L1 8L7 7Z',
 map:'M1 4L7 1L13 4L19 1V16L13 19L7 16L1 19ZM7 4V13L12 16V7Z',
 chest:'M1 6L5 2H15L19 6V17H1ZM3 6V9H8V7H12V9H17V6ZM3 11V15H17V11H12V13H8V11Z',
 clock:'M5 2H15L18 5V15L15 18H5L2 15V5ZM6 4L4 6V14L6 16H14L16 14V6L14 4ZM9 5H11V10H14V12H9Z'
}
function icon(key){
 return `<svg class="rune" viewBox="0 0 20 20" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${symbols[key]}"/></svg>`
}
function modal(title,body){
 activeTimer.pause()
 const el=$('panel')
 el.innerHTML=`<div class="row"><h2 id="panelTitle">${title}</h2><button class="close" onclick="closePanel()" aria-label="关闭">×</button></div>${body}`
 if(!el.open)el.showModal()
 el.scrollTop=0
}
function closePanel(){
  if($('panel').open)$('panel').close()
  activeTimer.resume()
 }
document.getElementById('panel').addEventListener('close',()=>{
 if(!$('panel').open)for(const field of $('panel').querySelectorAll('input[type=password]'))field.value=''
})
function practiceEntry(){
 return btn(icon('book')+' 刷题练习','chooseFeedback()')
}
function chooseFeedback(){paperSetup()}
function handbook(){
 modal('远征指南',`<div class="instructions">
 <h3>01　带上自己的题库</h3><p>点「体验冒险」直接试玩。也能导入带答案的题库，核对后再出发。每份题库有独立地图和学习记录。</p>
 <h3>02　先看敌招，再选答案</h3><p>单选、判断选中即出击，多选需确认。答对积累魔力，二连击团子助战，三连击触发暴击。点法术查看效果再决定是否施放。每场还能免费防御一次，减伤 15。</p>
 <h3>03　沿路收集星书残页</h3><p>前四章覆盖原题，每个路段独立结算。选路线、逛营地、学习技能。最后进入魔王书城，挑战最多 18 题的三形态魔龙。通关后可随时重访。</p>
 <h3>04　找回遗忘的知识</h3><p>答错后先读解析，隔开 3 次作答再试。末尾题量不足时用别题补位。旧错和提示题保留在手册里，隔开练习并独立答对，才提升掌握等级。</p>
 <p>想重打这一场，可点战斗右上角的「重开本场」。首页和地图的「重新冒险」会用同一份题库开新档，旧档仍在「我的题库」。</p>
 <p>键盘　1–6 或 A–F 选择，回车确认或继续，Esc 关闭弹窗。进度保存在此浏览器；移动文件前请先导出存档。</p></div>
 <nav class="center">${btn('知道了','closePanel()','gold')}</nav>`)
}
function pin(id,button){
 if(state.pins.includes(id))state.pins=state.pins.filter(k=>k!==id)
 else state.pins.push(id)
 button.textContent=state.pins.includes(id)?'★ 已收藏':'☆ 收藏'
 button.setAttribute('aria-pressed',String(state.pins.includes(id)))
 save()
}
function pinButton(id){
 return `<button class="pin" aria-pressed="${state.pins.includes(id)}" onclick="pin(${id},this)">${state.pins.includes(id)?'★ 已收藏':'☆ 收藏'}</button>`
}
function renderActions(){
 const r=round,id=turn.id
 if(r.i>=6)return
 const slots=spells.map((s,k)=>k>=5&&(r.tower||!state.bag[k-5]&&r.spell!==k)?'':`<button class="magic m${k} ${r.spell===k?'used':skillBlock(r,id,k)?'dim':''}"
  title="${s[1]}" onclick="skillInfo(${k})" ${turn.answered?'disabled':''}>${icon(s[3])}<span>${s[0]}</span><sup>${s[2]||'×'+state.bag[k-5]}</sup></button>`).join('')
 $('actions').innerHTML=`<div class="mana" aria-label="魔力 ${r.mp} / 8"><b>MP ${r.mp}/8</b><div>${Array.from({length:8},(_,k)=>`<i class="${r.mp>k?'charged':''}"></i>`).join('')}</div></div>
 <div class="spells">${slots}</div>
 <button id="guard" title="每场一次，减伤 15" aria-pressed="${!!turn.guarding}" onclick="guard()" ${r.guarded||turn.answered||r.spell!==null?'disabled':''}>${r.guarded?'防御已用':turn.guarding?'取消防御':'防御 −15'}</button>`
}
function skillInfo(k){
 if(!turn||turn.answered||round.i>=6)return
 const [name,base,cost,symbol]=spells[k]
 const tip=(round.mode===2?base.replace(/恢复 (30|45) 生命/,(_,n)=>'恢复 '+Math.floor(n/2)+' 生命'):base)+(round.tower?round.mode===2?' · 全塔一次':' · 每层一次':k===1&&round.mode!==2?' · 每波限一次':'')
 const block=skillBlock(round,turn.id,k)
 modal(icon(symbol)+' '+name,`<p>${tip}</p>
 ${k===2||k===4?'<p class="goldText">本题会标记为借助提示，需再独立作答。</p>':''}
 <small>${cost?'消耗 '+cost+' 魔力，现有 '+round.mp+' / 8':'背包剩余 '+state.bag[k-5]+' 件'} · 每题可用一项，使用后不能撤回。${turn.guarding?'施法将解除本题的免费防御。':''}</small>
 <nav>${block?'<b>'+block+'</b>':btn('确认使用',`castSpell(${k})`,'gold')}${btn('返回战斗','closePanel()')}</nav>`)
}
function castSpell(k){
 if(!turn||turn.answered||round.i>=6||!applySkill(round,turn.id,k))return
 closePanel()
 turn.guarding=false
 if(state.learning.guide)state.learning.guide.skill=true
 document.querySelector('.coach')?.remove()
 save();hud(round);renderActions();showAid()
 arena.cast(k);sound.play('magic')
}
function showAid(){
 const k=round.spell
 if(k===null)return
 const aid=spellAid(state.bank[turn.id],k)
 $('aid').hidden=false
 $('aid').textContent=aid.text||spells[k][0]+' · '+spells[k][1]
 for(const j of aid.clues??(aid.excluded==null?[]:[aid.excluded])){
  const b=document.querySelectorAll('.choice')[turn.order.indexOf(j)]
  selected=selected.filter(a=>a!==letters[j])
  b.setAttribute('aria-pressed','false');b.disabled=true;b.classList.add('excluded')
  b.querySelector('b').textContent='排除'
 }
 if(state.bank[turn.id].type)updateTask()
 else $('go').disabled=!selected.length
}
function guard(){
 if(!turn||turn.answered||round.guarded||round.i>=6||round.spell!==null)return
 turn.guarding=!turn.guarding
 renderActions()
 if(turn.guarding)arena.cast(0)
 sound.play('select')
}
function introduce(r){
 if(lowMotion||!r.intro)return
 const el=$('arrival')
 const vow=r.eventSize===1?'团子被困在书页里了，解开封印！':r.eventSize===3?'追上书怪，取回三张残页！':['连击，才能穿透我的藤甲。','旅人的金币归我了！','一旦犹豫，便会陷入寒冰。','第三次心跳，大地就会沸腾。',r.phase===3?'你还记得那些答错的题吗？':r.phase===2?'墨水凝成了霜。':'翻开禁书，就别想逃开。','让走失的记忆回家吧。'][r.i]
 el.innerHTML=`<div><small>${r.tower?'星穹塔 · 第 '+(state.climb.path.length+1)+' 层':r.i===4?'终章 · 第 '+r.phase+' 形态':r.eventSize?'迷途残页 · 支线':r.i===5?'遗忘之境':'第 '+(r.i+1)+' 章 · 守关者'}</small><strong>${foe(r)}</strong><span>${vow}</span></div><small>点击跳过</small>`
 el.hidden=false
 sound.play('arrival')
 setTimeout(()=>el.hidden=true,2100)
}
function skipIntro(){
 const el=$('arrival')
 if(el)el.hidden=true
}
