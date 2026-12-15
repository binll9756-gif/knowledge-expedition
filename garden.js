let garden
function treeEntry(){return btn(icon('star')+' 知识树','knowledgeTree()','treeEntry')}
function knowledgeTree(book=state,preferred=''){
 if(guardExam())return
 const isClass=book!==state,groups=topicGroups(book)
 garden={book,isClass,groups,chapter:null,selected:preferred,page:0,zoom:1,list:false,search:''}
 const level=growth(mastered(book),book.bank.length),night=new Date().getHours()<6||new Date().getHours()>=19
 show(`<div class="row pageTitle"><div><small>星书学院　／　${esc(book.name)}</small><h2>魔法知识树</h2></div>
 <nav>${!isClass?btn('整理知识点','organize()'):''}
 ${isClass?btn('回声教室','echoLobby()'):btn('世界地图','map()')+btn('学习手册','report()')}</nav></div>
 <div class="gardenLayout"><div class="groveBox">
 <div class="groveHead row"><div><b>✦ ${seasons[level]}</b>　掌握 ${mastered(book)} / ${book.bank.length}</div>
 <div class="groveTools"><button id="dayNight" aria-label="切换昼夜" title="切换昼夜">${night?'☀':'☾'}</button><button aria-label="缩小" id="shrink">−</button><button aria-label="放大" id="enlarge">＋</button><button id="listToggle">清单</button></div></div>
 <div class="orchard" id="orchard"><div id="grove" class="${night?'night':''}"><canvas id="treetop" aria-hidden="true"></canvas><div id="buds"></div></div></div>
 <div id="groveList" hidden></div>
 <div class="treeFoot"><div class="row"><span id="breadcrumb"></span><div id="treePager"></div></div>
 <input id="branchSearch" type="search" aria-label="搜索知识点、章节或题干" placeholder="搜索知识点、章节或题干">
 <small>独立答对后，间隔 3 次其他作答或跨日再答对，才会长出掌握之叶。</small></div>
 </div><div class="branchDetail" id="branchDetail" aria-live="polite"></div></div>
 <div class="seasonKey">${seasons.map((s,i)=>`<span class="${i===level?'now':''}"><i class="seed stage${i}"></i>${s} <small>${['0%','&gt;0% 至 &lt;30%','30% 至 &lt;60%','60% 至 &lt;90%','90% 起'][i]}</small></span>`).join('')}</div>`,'grove',15)
 if(preferred&&groups.length>6)garden.chapter=groups.find(g=>g.key===preferred)?.chapter??null
 $('dayNight').onclick=()=>{$('dayNight').textContent=$('grove').classList.toggle('night')?'☀':'☾'}
 $('branchSearch').oninput=e=>{garden.search=e.target.value.trim().toLowerCase();garden.page=0;garden.chapter=null;drawBranches()}
 $('shrink').onclick=()=>zoomGarden(-.3)
 $('enlarge').onclick=()=>zoomGarden(.3)
 $('listToggle').onclick=()=>{
  const list=garden.list=!garden.list
  $('orchard').hidden=list;$('groveList').hidden=!list
  $('listToggle').textContent=list?'树形':'清单'
  for(const id of ['dayNight','shrink','enlarge'])$(id).hidden=list
  drawBranches()
 }
 drawBranches()
}
function zoomGarden(delta){
 const box=$('orchard'),old=garden.zoom,next=garden.zoom=Math.min(2.2,Math.max(1,old+delta))
 const x=(box.scrollLeft+box.clientWidth*.5)/old,y=(box.scrollTop+box.clientHeight*.5)/old
 $('grove').style.width=100*next+'%'
 box.scrollTo(x*next-box.clientWidth*.5,y*next-box.clientHeight*.5)
}
function drawBranches(){
 const {book,groups,search,chapter}=garden
 let visible=groups.filter(g=>!search||[g.chapter,g.topic,...g.ids.map(i=>book.bank[i].q)].some(s=>s.toLowerCase().includes(search)))
 const aggregate=visible.length>6&&chapter==null&&!search&&new Set(visible.map(g=>g.chapter)).size>1
 if(aggregate){
  const chapters=new Map()
  for(const g of visible){
   if(!chapters.has(g.chapter))chapters.set(g.chapter,{chapter:g.chapter,key:g.chapter,topic:g.chapter,ids:[],known:0,seen:0,due:0,miss:0,children:[]})
   const entry=chapters.get(g.chapter)
   entry.children.push(g);entry.ids.push(...g.ids)
   for(const field of ['known','seen','due','miss'])entry[field]+=g[field]
  }
  visible=[...chapters.values()]
 }else if(chapter!=null)visible=visible.filter(g=>g.chapter===chapter)
 const pages=Math.max(1,Math.ceil(visible.length/6))
 const focus=visible.findIndex(g=>g.key===garden.selected)
 if(focus>=0)garden.page=Math.floor(focus/6)
 garden.page=Math.max(0,Math.min(garden.page,pages-1))
 const part=garden.part=visible.slice(garden.page*6,garden.page*6+6)
 $('treePager').innerHTML=pages<2?'':`<button onclick="treePage(-1)" aria-label="上一组" ${garden.page?'':'disabled'}>‹</button> ${garden.page+1} / ${pages} <button onclick="treePage(1)" aria-label="下一组" ${garden.page+1<pages?'':'disabled'}>›</button>`
 $('breadcrumb').innerHTML=(chapter==null?(aggregate?'按章节查看':'知识点'):btn('‹ 全树','treePage(0,true)','link')+' '+esc(chapter))+' · '+visible.length
 const points=gardenPoints(part)
 $('buds').innerHTML=part.map((g,i)=>`<button class="bud stage${points[i].stage}" onclick="selectBranch(${i},true)" data-branch="${i}" style="left:${points[i].x/4.8}%;top:${points[i].y/2.7}%" title="${esc(g.topic)} · 掌握 ${g.known}/${g.ids.length}"><i class="seed"></i><span>${esc(g.topic)}</span><small>${g.known}/${g.ids.length}</small></button>`).join('')
 $('groveList').innerHTML=part.map((g,i)=>`<button onclick="selectBranch(${i},true)" data-branch="${i}"><i class="seed stage${points[i].stage}"></i><span>${esc(g.topic)}</span><small>${g.known} / ${g.ids.length}　›</small></button>`).join('')
 const canvas=document.createElement('canvas')
 canvas.id='treetop';canvas.setAttribute('aria-hidden','true');$('treetop').replaceWith(canvas)
 if(!garden.list)paintGrove(canvas,points,part.map(g=>g.key).join('~'))
 if(part.length)selectBranch(Math.max(0,part.findIndex(g=>g.key===garden.selected)))
 else $('branchDetail').innerHTML='<h3>没有找到枝条</h3><p>可以试试更短的关键词。</p>'
}
function treePage(n,up=false){
 if(up){garden.chapter=null;garden.page=0}
 else garden.page+=n
 garden.selected='';drawBranches()
}
function selectBranch(i,focus=false){
 const {book,part,isClass}=garden,g=part[i]
 garden.selected=g.key;garden.branch=g
 for(const b of document.querySelectorAll('[data-branch]'))b.setAttribute('aria-pressed',+b.dataset.branch===i)
 const level=growth(g.known,g.ids.length)
 const reasonCount=reasons.map((r,j)=>[r,g.ids.filter(k=>book.log[k][2]&&(book.study[k].reason||0)===j).length]).filter(a=>a[1])
 const sample=g.ids.filter(id=>!isClass||book.log[id][0]).sort((a,b)=>book.log[b][2]-book.log[a][2]).slice(0,3)
 $('branchDetail').innerHTML=`<div class="kicker">${g.children?'章节 · '+g.children.length+' 个知识点':esc(g.chapter)}</div><h2>${esc(g.topic)}</h2>
 <div class="row"><b>${seasons[level]}</b><span>${g.known} / ${g.ids.length} 已掌握</span></div><div class="track"><i style="width:${g.known*100/g.ids.length}%"></i></div>
 <p>${g.seen?'已练 '+g.seen+' 题　待巩固 '+g.miss+' 题　到期 '+g.due+' 题':'尚未探索 · 从第一道题开始'}</p>
 ${g.children?btn('展开本章 →','garden.chapter=garden.branch.chapter;garden.page=0;drawBranches()','gold'):btn(isClass?'进入情境练习 →':'开始专项冒险 →','branchQuest()','gold')}
 ${!isClass&&state.branch?btn('继续上次专项 · '+state.branch.list.length+' 题','round=state.branch;battle()'):''}
 <div class="branchSample"><b>错因与代表题</b>
 <p>${reasonCount.length?reasonCount.map(([r,n])=>r+' '+n).join(' · '):g.seen?'当前没有待巩固题':'尚未记录错因'}</p>
 ${sample.map(id=>`<details><summary>${esc(book.bank[id].q)}</summary><small>${book.log[id][0]?memories[book.study[id].level]:'未练习'} · 正确 ${book.log[id][1]}/${book.log[id][0]} · 提示 ${book.study[id].assists} 次</small>
 ${book.log[id][0]?'<p>'+esc(book.bank[id].why||'原题没有解析')+'</p>':''}</details>`).join('')||'<small>完成测评后才展示题目。</small>'}</div>`
 if(focus){sound.play('select');if(innerWidth<840)$('branchDetail').scrollIntoView({behavior:lowMotion?'instant':'smooth',block:'nearest'})}
}
function branchQuest(){
 const g=garden.branch
 if(garden.isClass)return echoPractice(g.topic)
 if(state.branch&&!confirm('开始新专项会替换上次未完成的专项。已做题目和主线进度都保留。继续？'))return
 const ids=focusIds(g.ids,Math.min(g.ids.length,10))
 const r=newRound(5,1,true,ids,0,'知识枝 · '+g.topic)
 r.eventSize=0;r.branch=g.key
 state.branch=round=r
 save();battle()
}
