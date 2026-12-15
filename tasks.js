// Keep the original item indices for grading. Only the displayed tiles move.
function taskView(x){
 const n=x.o.length
 if(x.type==='填空')return `<div class="blanks">${Array.from({length:blanks(x.q)},(_,i)=>`<label>第 ${i+1} 空<input maxlength="200" autocomplete="off" placeholder="输入答案" oninput="updateTask()"></label>`).join('')}</div>`
 const remembered=round.paper&&state.session.entries[state.session.at]?.order
 turn.order=remembered?remembered.slice():shuffled(x.o.map((_,i)=>i))
 if(!remembered&&turn.order.map(i=>letters[i]).join('')===x.a&&n>2)turn.order.push(turn.order.shift())
 const reset=btn('清空','resetTask()','link')
 const footer=`<div class="taskFoot"><span id="taskProgress" aria-live="polite"></span>${reset}</div>`
 if(x.type==='排序')return `<div class="sortTiles">${turn.order.map(i=>`<button data-sort="${i}" onclick="sortTile(${i})"><b>＋</b>${esc(x.o[i])}</button>`).join('')}</div>${footer}`
 selected=Array(n).fill('')
 return `<div class="pairs" style="--rows:${n}">${x.o.map((v,i)=>`<button data-left="${i}" onclick="pairLeft(${i})"><b>${i+1}</b>${esc(v)}</button><button data-right="${turn.order[i]}" onclick="pairRight(${turn.order[i]})"><b></b>${esc(x.right[turn.order[i]])}</button>`).join('')}<svg viewBox="0 0 100 ${n*100}" preserveAspectRatio="none" aria-hidden="true"></svg></div>${footer}`
}
function sortTile(i){
 if(turn.answered)return
 const key=letters[i],pos=selected.indexOf(key)
 if(pos<0)selected.push(key)
 else selected.splice(pos,1)
 updateTask();sound.play('select')
}
function pairLeft(i){
 if(turn.answered)return
 turn.left=turn.left===i?null:i
 updateTask();sound.play('select')
}
function pairRight(j){
 if(turn.answered)return
 if(turn.left==null){$('taskProgress').textContent='先点左侧，再选右侧';return}
 const prev=selected.indexOf(letters[j])
 if(prev>=0)selected[prev]=''
 selected[turn.left]=letters[j]
 turn.left=null
 updateTask();sound.play('select')
}
function resetTask(){
 if(turn.answered)return
 selected=selected.map(()=>'')
 if(state.bank[turn.id].type==='排序')selected=[]
 turn.left=null;updateTask()
}
function updateTask(){
 const x=state.bank[turn.id]
 if(x.type==='填空'){
  selected=Array.from(document.querySelectorAll('.blanks input'),b=>b.value.trim())
  $('go').disabled=selected.some(v=>!v||v.includes('；'))
  if(turn.paperLoaded){saveDraft();setPaperControls()}
  return
 }
 if(turn.paperLoaded){saveDraft();setPaperControls()}
 const ready=selected.filter(Boolean).length
 $('go').disabled=ready!==x.o.length
 if(x.type==='排序'){
  document.querySelectorAll('[data-sort]').forEach(b=>{
   const pos=selected.indexOf(letters[b.dataset.sort])
   b.setAttribute('aria-pressed',pos>=0)
   b.firstChild.textContent=pos<0?'＋':pos+1
  })
  $('taskProgress').textContent=ready?answerText(x,selected.join('')):'按顺序点击，再点一次可撤回该项'
 }else{
  const colors=['#70efd1','#ffd078','#b7abff','#ff98be','#83d9ff','#eff390']
  const links=[]
  document.querySelectorAll('[data-left]').forEach((b,i)=>{
   b.style.setProperty('--wire',colors[i])
   b.setAttribute('aria-pressed',turn.left===i)
   b.classList.toggle('linked',!!selected[i])
   if(selected[i]){
    const j=turn.order.indexOf(letters.indexOf(selected[i]))
    links.push(`<path d="M0 ${50+100*i} L100 ${50+100*j}" stroke="${colors[i]}" stroke-width="3" vector-effect="non-scaling-stroke"/>`)
   }
  })
  document.querySelector('.pairs svg').innerHTML=links.join('')
  document.querySelectorAll('[data-right]').forEach(b=>{
   const i=selected.indexOf(letters[b.dataset.right])
   b.firstChild.textContent=i<0?'·':i+1
   b.classList.toggle('linked',i>=0)
   b.style.setProperty('--wire',colors[i]||'')
  })
  $('taskProgress').textContent=turn.left!=null?'为左侧第 '+(turn.left+1)+' 项选择配对':'已连接 '+ready+' / '+x.o.length+'　点左侧可改连'
 }
}
function taskValue(x){
 return x.type==='填空'?selected.join('；'):x.type?selected.join(''):selected.slice().sort().join('')
}
function markTask(x){
 const paint=(el,right)=>el.classList.add(right?'taskRight':'taskWrong')
 if(x.type==='填空'){
  const keys=x.a.split('；')
  document.querySelectorAll('.blanks input').forEach((el,i)=>paint(el,answerMatches({type:'填空',a:keys[i]},selected[i])))
 }else if(x.type==='连线'){
  document.querySelectorAll('[data-left]').forEach((el,i)=>paint(el,selected[i]===x.a[i]))
 }else{
  document.querySelectorAll('[data-sort]').forEach(el=>{
   const key=letters[el.dataset.sort]
   paint(el,x.a.indexOf(key)===selected.indexOf(key))
  })
 }
}
