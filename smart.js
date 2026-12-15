// Only store the name of a confirmed pattern, never questions or answers.
const formatKey='quest-format-v1'
const delimiters={
 '中文括号':/（([^（）\n]+)）/g,'英文括号':/\(([^()\n]+)\)/g,
 '方头括号':/【([^【】\n]+)】/g,'双方括号':/\[\[([^\[\]\n]+)\]\]/g,
 '双花括号':/\{\{([^{}\n]+)\}\}/g,'双星号':/\*\*([^*\n]+)\*\*/g
}
const separator=/^[#@~^*:：＝=＋+!?！·◆★◇▸→＞>—-]{2,6}$/
const validRule=v=>typeof v==='string'&&(Object.hasOwn(delimiters,v)||['Word 红字','Word 加粗'].includes(v)||v.startsWith('分隔符 ')&&separator.test(v.slice(4)))
function rememberedFormats(){
 try{
  const rules=JSON.parse(localStorage.getItem(formatKey)||'[]')
  return Array.isArray(rules)?rules.filter(validRule):[]
 }catch{return []}
}
function formatCandidate(row,style){
 if(row.o.length||row.a||row.pending||row.type&&row.type!=='填空'||/答案|解析/.test(row.q))return
 if(/[_＿]{2,}|□/.test(row.q)){
  const m=row.q.match(/^(.+?)([#@~^*:：＝=＋+!?！·◆★◇▸→＞>—-]{2,6})\s*(.{1,180})$/u)
  if(!m||!/[_＿]{2,}|□/.test(m[1])||!/[\p{L}\p{N}]/u.test(m[3]))return
  const q=m[1].trim(),a=fillKey(q,m[3])
  if(!check({...row,type:'填空',q,a}))return {rule:'分隔符 '+m[2],q,a}
  return
 }
 const options=[]
 if(style)options.push(style)
 else for(const [rule,re] of Object.entries(delimiters)){
  const parts=[...row.q.matchAll(re)]
  if(!parts.length||parts.some(m=>!m[1].trim()||m[1].length>80||/[；;／]|^第?\d+分$/.test(m[1])))continue
  options.push({rule,q:row.q.replace(re,'____'),a:parts.map(m=>m[1].trim()).join('；')})
 }
 if(options.length!==1)return
 const v=options[0]
 if(!/[\p{L}\p{N}]/u.test(v.q)||check({...row,type:'填空',q:v.q,a:v.a}))return
 return v
}
function smartRead(source,marks=[]){
 if(source.length>500000)throw Error('材料超过 50 万字，请分批导入。')
 if(source.trimStart().startsWith('{"starbook":1,'))return parseBank(source)
 const lines=source.replace(/\r\n?/g,'\n').replace(/^\uFEFF/,'').split('\n')
 const output=[],issues=[],unverified=new Set(),tableLabels=new Set()
 let changes=0
 for(let i=0;i<lines.length;i++){
  const raw=lines[i],line=raw.trim()
  if(/^(?:左栏|左列|左侧|左项|术语|单词|英文)\s*[\t|]\s*(?:右栏|右列|右侧|右项|释义|含义|中文|翻译|解释)$/.test(line)){
   const pairs=[]
   while(i+1<lines.length){
    const cols=lines[i+1].trim().split(/[\t|]/).map(s=>s.trim())
    if(cols.length!==2||cols.some(v=>!v||/→|↔/.test(v)))break
    pairs.push(cols);i++
   }
   if(pairs.length>1){
    for(let k=0;k<pairs.length;){
     const n=pairs.length-k===7?5:6
     const title='将「'+line.replace(/[\t|]/,'」与「')+'」配对'+(pairs.length>6?'（第 '+(k+1)+' 项起）':'')
     if(line.startsWith('左'))unverified.add(title)
     tableLabels.add('【连线题】'+title)
     output.push('【连线题】'+title,...pairs.slice(k,k+n).map(p=>p.join(' → ')))
     changes++;k+=n
    }
    continue
   }
   issues.push('两列表格至少需要两行完整配对，请检查原表')
   output.push(raw,...pairs.map(p=>p.join('\t')));continue
  }
  if(/[\t|]/.test(raw)){output.push(raw);continue}
  const sortKey=/^(?:正确顺序|正确排序|排序答案|排列顺序)\s*[:：]/.test(line)
  if(sortKey){
   for(let j=output.length-1;j>=0&&j>=output.length-10;j--){
    if(!output[j]||/^答案/.test(output[j]))break
    if(/^(?:第\s*)?\d+[.、．)）:：]/.test(output[j])){
     if(!/排序|排列|【/.test(output[j]))output[j]=output[j].replace(/^((?:第\s*)?\d+[.、．)）:：]\s*)/,'$1【排序题】')
     break
    }
   }
  }
  const fixed=line.replace(/【(?:参考|正确|标准)?答案】\s*[:：]?\s*/g,'答案：').replace(/^(?:【答】|答\s*[:：]|参考解答\s*[:：]|正确顺序\s*[:：]|排序答案\s*[:：]|配对答案\s*[:：]|连线答案\s*[:：]|Answer\s*[:：])\s*/i,'答案：')
   .replace(/^(【(?:连线|配对|匹配)题?】)?([^，。！？\n]{1,60}?)\s*(?:--+|<->|⇔|⟷)\s*([^，。！？\n]{1,60})$/,'$1$2 → $3')
   .replace(/^(?:左组|左边栏|A组)\s*[:：]/,'左列：').replace(/^(?:右组|右边栏|B组)\s*[:：]/,'右列：')
   .replace(/^(?:待排项目|排序项|待选项)\s*[:：]/,'选项：')
   .replace(/^(?:答案：)?(?:正确排序|排列顺序)\s*[:：]/,'答案：')
  const cleaned=fixed.includes(' → ')&&!line.includes(' → ')&&!/连线|配对|匹配/.test(output.slice(-7).join(' '))?line:fixed
  if(cleaned!==line)changes++
  output.push(cleaned)
 }
 const result=parseBank(output.join('\n'),tableLabels)
 result.issues=[...(result.issues||[]),...issues]
 const styles=new Map()
 for(const m of marks)if(m&&typeof m==='object')styles.set(m.original,styles.has(m.original)?null:m)
 const trusted=rememberedFormats()
 for(const x of result.rows){
  if(x.type==='连线'&&unverified.has(x.q)&&!check(x))x.pending='暂按同行配对，请核对左右对应关系'
 }
 const candidates=result.rows.map(row=>formatCandidate(row,styles.get(row.q)))
 const counts=new Map()
 for(const v of candidates)if(v)counts.set(v.rule,(counts.get(v.rule)||0)+1)
 for(const [i,row] of result.rows.entries()){
  const v=candidates[i]
  if(!v||(!row.type||v.rule.startsWith('分隔符 '))&&counts.get(v.rule)<2&&!trusted.includes(v.rule))continue
  const explicit=row.type==='填空'
  row.rawStem=row.q;row.q=v.q;row.a=v.a;row.rule=v.rule;row.type='填空'
  // Only infer repeated numeric runs in an explicitly identified Word fill question.
  const numericBlanks=explicit&&v.rule.startsWith('Word ')&&/^\d+(?:\.\d+)?(?:；\d+(?:\.\d+)?)+$/.test(v.a)&&
   !/____\s*(?:年版|分[）)]|____)/.test(v.q)
  if(!numericBlanks&&(!explicit||!trusted.includes(row.rule)))row.pending=row.rule+' 提取的填空，请核对'
  else row.autoRule=true
 }
 result.changes=changes
 return result
}
function ruleSummary(){
 const groups=new Map()
 let auto=0
 for(const x of draft.rows){
  if(x.ignore)continue
  if(x.autoRule)auto++
  if(!draft.ai&&x.rule&&x.pending)groups.set(x.rule,(groups.get(x.rule)||0)+1)
 }
 const known=rememberedFormats()
 return `<div class="ruleSummary">${draft.changes?'已整理 '+draft.changes+' 处排版。 ':''}${auto?'沿用已确认格式 '+auto+' 题。 ':''}
 ${[...groups].map(([rule,n])=>btn('核对「'+rule+'」'+n+' 题',`reviewRule('${rule}')`)).join('')}
 ${known.length?btn('管理已记住的格式','manageFormats()','link'):''}</div>`
}
function reviewRule(rule){
 if($('items').querySelector('textarea'))return warn('请先保存修改。')
 const targets=draft.rows.filter(x=>x.rule===rule&&x.pending&&!x.ignore)
 if(draft.ai||!targets.length||!validRule(rule))return
 modal('核对同格式填空 · '+targets.length+' 题',`<p>以下加亮部分将作为答案。取消勾选的题目继续留在待补全区。</p>
 <div class="ruleRows">${targets.map((x,i)=>`<label><input type="checkbox" checked value="${i}"> ${x.q.split('____').map((v,j)=>esc(v)+(j<blanks(x.q)?'<mark>'+esc(x.a.split('；')[j])+'</mark>':'')).join('')}</label>`).join('')}</div>
 <label class="setting"><input id="remember" type="checkbox"> 以后在填空题中自动采用「${rule}」格式（仅本机）</label>
 <nav><button class="gold" id="applyRule">确认选中项</button>${btn('取消','closePanel()')}</nav>`)
 $('applyRule').onclick=()=>{
  const chosen=[...document.querySelectorAll('.ruleRows input:checked')]
  if(!chosen.length)return closePanel()
  if($('remember').checked&&chosen.length===targets.length){
   try{localStorage.setItem(formatKey,JSON.stringify([...new Set([...rememberedFormats(),rule])]))}catch{warn('浏览器无法记住格式，本次确认仍有效。')}
  }
  for(const b of chosen)delete targets[+b.value].pending
  closePanel();listDraft(0,draft.filter&&draft.rows.some(x=>!x.ignore&&check(x)))
 }
 for(const b of document.querySelectorAll('.ruleRows input'))b.onchange=()=>{
  $('remember').disabled=!!document.querySelector('.ruleRows input:not(:checked)')
  if($('remember').disabled)$('remember').checked=false
 }
}
function manageFormats(){
 modal('本机格式记忆',`<p>已记住：${rememberedFormats().map(esc).join('、')}。清除后，下次导入会重新询问，不改动已有题库。</p>
 <nav>${btn('清除格式记忆','forgetFormats()')+btn('返回','closePanel()')}</nav>`)
}
function forgetFormats(){
 closePanel()
 try{localStorage.removeItem(formatKey);counts()}catch{warn('浏览器不允许修改本地设置。')}
}
