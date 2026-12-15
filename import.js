const example=`1. 哪一种做法属于主动回忆？
A. 合书复述   B. 划重点   C. 重读
答案：A
解析：不看资料，凭记忆提取要点。

2. 哪些是质数？（AC）
A. 2
B. 4
C. 5
D. 9

3. 声音可以在真空中传播。（×）`
const interactiveExample=`1. 【填空题】一年有____个月，一周有____天。
答案：12；7
解析：分别按公历月份和星期作答。

2. 【排序题】按从小到大排列
A. 12  B. 3  C. 8
答案：B→C→A
解析：3 小于 8，8 小于 12。

3. 【连线题】将行星和特征配对
左列：地球、火星、土星
右列：红色星球、显著的光环、我们的家园
答案：1-C，2-A，3-B

4. 【填空题】苹果的英文是____。
答案：apple

5. 【排序题】按时间先后排列
选项：午后、清晨、深夜、傍晚
答案：2143

6. 【连线题】将图形与边数相连
三角形 → 3
正方形 → 4
五边形 → 5`
let draft,request=0
function editor(ai){
 request++
 draft={ai,rows:[],page:0,filter:false}
 show(`<section class="import">
 <div class="row"><h2>${ai?'AI 出题':'导入题库'}</h2>${btn('返回首页','home()')}</div>
 <p>${ai?'选择教材或粘贴选段。确认生成后，才会向 DeepSeek 发送框内文字。':'支持单选、多选、判断、填空、排序、连线。本地识别，请附答案。'}</p>
 <div id="drop">
 <input hidden type="file" id="file" accept=".docx,.xlsx,.txt,.tsv,.pdf,.pptx,.md,.json">
 <button class="drop" id="browse" onclick="$('file').click()">
 <span class="upload">⇧</span><b>${ai?'选择教材':'选择题库文件'}</b><span>也可以把文件拖到这里</span>
 <small>Word (.docx)　Excel (.xlsx)　TXT　文字 PDF　PPTX　·　20 MB 以内</small></button>
 </div>
 <p id="status" role="status"></p>
 <div class="row"><b>${ai?'教材选段':'或粘贴题目'}</b>
 ${ai?'':`<div class="row">${btn('填空 · 排序 · 连线示例','fillExample(true)','link')+btn('试用示例','fillExample()','link')}<a href="题库模板.txt" download>选择题模板</a><a href="互动题库模板.txt" download>互动题模板</a></div>`}</div>
 <textarea aria-label="${ai?'教材选段':'题目原文'}" id="raw" rows="${ai?7:5}" placeholder="${ai?'粘贴需要出题的教材内容，最多 24000 字':example.split('\n').slice(0,3).join('\n')}"></textarea>
 ${ai?`<nav><select id="mode" aria-label="任务"><option>生成</option><option>已有题库 · 先本地检查</option></select>
 <label>题数 <input type="number" id="count" min="1" max="40" value="10"></label>
 <input aria-label="DeepSeek API Key" id="key" type="password" autocomplete="off" placeholder="DeepSeek API Key">
 <small>密钥不存档。可能产生费用，请勿上传隐私信息。</small></nav>`:
 `<details><summary>支持哪些题库排版？</summary><p>Word、TXT 或粘贴文本：题号开头，选项使用 A. 或 A、。答案可写在括号中或单独一行“答案：AC”。判断题可用 √、×。也支持旧版竖线模板。</p><p>Excel 按顺序读取所有可见工作表，每张表首行可写“题干、A、B、C、D、答案、解析”，每项一列。无表头时按模板顺序排列，最后一列解析可选。PDF 需能复制文字。</p><p>填空用 ____ 标记，多空答案用分号分开，同义答案用全角 ／ 分开。排序题写 A、B、C 等项目及答案顺序。连线题写左右列与对应关系，或每行一对「左 → 右」。Excel 可用题型、题干、左列、右列、答案、解析，排序项目放左列。</p></details>`}
 <nav>${btn(ai?'生成并预览':'识别题目',ai?'ask(this)':'preview()','gold')}
 ${ai?btn('改用本地识别','localInstead()','link'):btn('只有教材？用 AI 出题','toAI()','link')}</nav>
 </section>`,'editor')
 const file=$('file'),drop=$('drop')
 file.onchange=()=>{if(file.files[0])loadFile(file.files[0]);file.value=''}
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')}
 drop.ondragleave=()=>drop.classList.remove('drag')
 drop.ondrop=e=>{
  e.preventDefault();drop.classList.remove('drag')
  if(e.dataTransfer.files.length)loadFile(e.dataTransfer.files[0])
 }
}
function fillExample(interactive=false){
 if($('raw').value&&!confirm('用示例替换编辑区内容？'))return
 $('raw').value=interactive?interactiveExample:example;draft.name=interactive?'星书特训':'示例练习';preview()
}
function localInstead(){
 const text=$('raw').value,{marks,markText,name}=draft
 editor(false);Object.assign(draft,{marks,markText,name});$('raw').value=text
}
function toAI(){const text=$('raw').value;editor(true);$('raw').value=text}
async function loadFile(file){
 if($('raw').value&&!confirm('使用文件内容替换当前文本？'))return
 const status=$('status'),token=++request,box=$('raw')
 warn('')
 status.textContent='正在本地读取 '+file.name+'…'
 try{
  const marks=[],text=await extract(file,marks,!draft.ai)
  if(!box.isConnected||token!==request)return
  if(/\.json$/i.test(file.name)&&!text.trimStart().startsWith('{"starbook":1,'))return restore(text)
  box.value=text;draft.marks=marks;draft.markText=box.value
  draft.name=file.name.replace(/\.[^.]+$/,'')
  status.textContent=file.name+' · 已读取 '+text.length+' 字'
  if(!draft.ai)preview()
 }catch(e){if(status.isConnected&&token===request)status.textContent='读取失败。'+e.message+' 也可以复制题目到下方。'}
}
async function ask(b){
 if($('mode').selectedIndex===1){$('key').value='';localInstead();preview();return}
 const key=$('key'),token=++request
 b.disabled=true;b.textContent='生成中…';warn('')
 try{
  const text=await generate($('raw').value,key.value.trim(),+$('count').value,$('mode').value)
  if(text&&b.isConnected&&token===request)preview(text)
 }catch(e){if(b.isConnected)warn('未完成。'+e.message)}
 finally{key.value='';b.disabled=false;b.textContent='生成并预览'}
}
function preview(text=$('raw').value){
 warn('')
 try{
  if(!text.trim())throw Error('请先选择文件或粘贴题目。')
  const {rows,skipped,skippedCount,issues=[],changes=0}=smartRead(text,draft.markText===text?draft.marks:[])
  auditRows(rows,issues,text)
  classifyCards(rows,draft.ai?'DeepSeek 生成 · 待核对':draft.name||'粘贴文本')
  draft.original=$('raw').value;draft.repairSource=text
  Object.assign(draft,{rows,issues,changes,skipped,page:0,filter:false})
  show(`<section>
  <div class="row"><h2>核对题库</h2>${btn('返回原文','backToText()')}</div>
  <div class="row"><label>名称　<input id="name" maxlength="80" value="${esc(draft.name||'我的题库')}" placeholder="我的题库"></label>
  <nav>${btn('分类与去重','organize(true)')+btn('导出题库','exportDraft()')}<button class="gold" id="startBank" onclick="commitBank()"></button></nav></div>
  <div id="summary"></div>
  ${skipped.length?`<p class="goldText" id="skipNotice" role="status">已自动跳过 ${skippedCount==null?'大题':skippedCount+' 道大题'}（${skipped.join('、')}），不参与战斗。</p>`:''}<div id="smartReport"></div>
  ${repairPanel()}
  <small>${draft.ai?'AI 生成，请核对答案与原文。':''}选择题可点选答案，新题型点“编辑”修改。格式提示、AI 及外部答案需逐题点“我已核对”，未确认项不会入库。</small>
  <nav id="filters"></nav><div id="items"></div><nav id="pager"></nav>
  </section>`,'preview')
  listDraft()
  updateAudit()
 }catch(e){warn(e)}
}
function backToText(){
 const {ai,original,name,marks,markText}=draft
 editor(ai)
 Object.assign(draft,{name,marks,markText})
 $('raw').value=original
 if(ai)$('status').textContent='已返回教材。重新生成会再次请求 API。'
}
function accepted(){
 return draft.rows.filter(x=>!x.ignore&&!check(x))
}
function counts(){
 updateAudit()
 const good=accepted(),bad=draft.rows.filter(x=>!x.ignore&&check(x)).length
 $('summary').innerHTML=['单选','多选','判断',...extraTypes].map(k=>`<span>${k} <b>${good.filter(x=>kind(x)===k).length}</b></span>`).join('')+`<span class="${bad?'bad':'ok'}">待补全 ${bad}</span><span>已排除 ${draft.rows.length-good.length-bad}</span>`
 $('smartReport').innerHTML=ruleSummary()
 $('startBank').textContent='开始冒险 · '+good.length+' 题'
 $('startBank').disabled=!good.length
 $('filters').innerHTML=btn('全部 '+draft.rows.length,'listDraft(0,false)',draft.filter?'':'active')+btn('仅看待补全 '+bad,'listDraft(0,true)',draft.filter?'active':'')
}
function draftRow(i){
 const x=draft.rows[i],error=check(x)
 return `<article id="row${i}" class="${x.ignore?'ignored':''}">
 <div class="row"><strong class="${error?'bad':'ok'}">#${i+1}　${esc(x.source||'本地')}　${x.ignore?'已排除':error||kind(x)+' · 答案 '+esc(x.type?answerText(x):x.a)}</strong>
 <div>${btn('编辑','editItem('+i+')','link')+btn(x.ignore?'恢复':'排除','exclude('+i+')','link')}</div></div>
 <p>${esc(x.q)}</p>
 <small>${esc(x.chapter||'未分章')} · ${esc(x.topic||unknownTopic)} · ${esc(x.tagBy||'待确认')}</small>
 ${x.rule?`<small>${esc(x.rule)} · 提取答案：${esc(x.a)}　原文：${esc(x.rawStem)}</small>`:''}
 ${x.pending?btn('我已核对','approve('+i+')','link'):''}
 ${error&&x.note?'<small>'+esc(x.note)+'</small>':''}
 ${x.type?`<small>${esc(x.o.join('　·　'))}${x.right?'　↔　'+esc(x.right.join('　·　')):''}</small>`:`<div class="chips">${x.o.slice(0,6).map((o,j)=>`<button onclick="mark(${i},${j})" aria-pressed="${x.a.includes(letters[j])}">${x.a.includes(letters[j])?'✓ ':''}${letters[j]}. ${esc(o)}</button>`).join('')}</div>`}
 ${x.why?'<small>'+esc(x.why)+'</small>':''}</article>`
}
function listDraft(page=0,filter=draft.filter){
 if($('items').querySelector('textarea'))return warn('请先保存正在编辑的题目。')
 draft.filter=filter
 const ids=draft.rows.flatMap((x,i)=>!filter||!x.ignore&&check(x)?[i]:[])
 const pages=Math.max(1,Math.ceil(ids.length/8))
 draft.page=Math.min(page,pages-1)
 counts()
 $('items').innerHTML=ids.slice(draft.page*8,draft.page*8+8).map(draftRow).join('')||'没有待补全的题目。'
 $('pager').innerHTML=(draft.page?btn('上一页','listDraft('+(draft.page-1)+')'):'')+' '+(draft.page+1)+' / '+pages+' '+(draft.page<pages-1?btn('下一页','listDraft('+(draft.page+1)+')'):'')+btn('回到顶部','scrollTo(0,0)','link')
 scrollTo(0,0)
}
function refreshRow(i){$('row'+i).outerHTML=draftRow(i);counts()}
function mark(i,j){
 const x=draft.rows[i],key=letters[j]
 x.a=x.a.includes(key)?x.a.replace(key,''):[...x.a,key].sort().join('')
 delete x.note;refreshRow(i)
}
function exclude(i){const x=draft.rows[i];x.ignore=!x.ignore;refreshRow(i)}
function editItem(i){
 const x=draft.rows[i]
 $('row'+i).innerHTML=`<label>题干<textarea rows="2">${esc(x.q)}</textarea></label>
 <label>题型 <select onchange="editType(this)">${['选择或判断',...extraTypes].map(t=>`<option ${x.type===t?'selected':''}>${t}</option>`).join('')}</select></label>
 <label class="optionEdit">每行一项，按 A 到 F 排列（连线填左列）<textarea rows="4">${esc(x.o.join('\n'))}</textarea></label>
 <label class="rightEdit">右列，每行一项，按 A 到 F 排列<textarea rows="4">${esc((x.right||[]).join('\n'))}</textarea></label>
 <label><span class="answerTip"></span> <input value="${esc(x.a)}"></label>
 <label>解析（可选）<textarea rows="2">${esc(x.why)}</textarea></label>
 <nav>${btn('保存修改','applyItem('+i+')','gold')+btn('取消','refreshRow('+i+')')}</nav>`
 editType($('row'+i).querySelector('select'))
}
function editType(el){
 const row=el.closest('article')
 row.querySelector('.optionEdit').hidden=el.value==='填空'
 row.querySelector('.rightEdit').hidden=el.value!=='连线'
 row.querySelector('.answerTip').textContent=({填空:'按空依次写答案，用分号隔开。同义答案用 ／ 隔开',排序:'按正确顺序写字母，如 BCA',连线:'按左列顺序写右列字母，如 CAB'})[el.value]||'答案（如 AC）'
}
function applyItem(i){
 const [q,opts,right,a,why]=Array.from($('row'+i).querySelectorAll('input,textarea'),el=>el.value.trim())
 const type=typeName($('row'+i).querySelector('select').value)
 const lines=v=>v.split('\n').map(t=>t.trim()).filter(Boolean)
 const o=lines(opts)
 if(o.length>6)return warn('选项最多 6 个。')
 const updated=type?makeExtra(type,q,o,a,why,lines(right)):{q,o,a:keyOf(a,o),why}
 draft.rows[i]={...draft.rows[i],type:undefined,right:undefined,rule:undefined,rawStem:undefined,autoRule:false,...updated}
 warn('');refreshRow(i)
}
function checkedDraft(){
 if($('items').querySelector('textarea')){warn('请先保存正在编辑的题目。');return}
 const rows=accepted()
 if(draft.issues.length&&rows.length&&!confirm('检测到排版风险，请确认已对照原文：'+draft.issues.join('；')+'。继续？'))return
 if(!rows.length)return warn('请先补全或确认至少一道题。')
 const missing=draft.rows.filter(x=>!x.ignore&&check(x)).length
 if(missing&&!confirm('还有 '+missing+' 题未补全，只使用已核对的 '+rows.length+' 题？'))return
 return classifyCards(rows.map(questionFields),draft.name)
}
function commitBank(){
 const rows=checkedDraft()
 if(rows){addBank(rows,$('name').value.trim()||'我的题库');draft=null}
}
function exportDraft(){
 const rows=checkedDraft()
 if(rows?.some(x=>x.type||x.topic||x.chapter))return download('题库.json',JSON.stringify({starbook:1,cards:rows}))
 if(rows)download('题库.txt',rows.map(x=>[x.q,...x.o,x.a,x.why].map(v=>v.replace(/[\r\n\t]+/g,' ').replaceAll('|','｜')).join('|')).join('\n'))
}
