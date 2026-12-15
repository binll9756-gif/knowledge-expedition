// Topic labels never decide whether a question is playable.
const unknownTopic='待分类'
const tagText=(v,n=48)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n):''
function questionFields(x){
 const {q,o,a,why,type,right}=x
 const item={q,o,a,why,type,right}
 for(const field of ['chapter','topic','source','uid','tagBy','variantOf']){
  const v=tagText(x[field],field==='source'?120:48)
  if(v)item[field]=v
 }
 return item
}
function cardSignature(x){
 return JSON.stringify([kind(x),x.q,...x.o,...(x.right||[]),x.a].map(normalizeWord))
}
function hashKey(s){
 let a=2166136261,b=912673
 for(let i=0;i<s.length;i++){
  a=Math.imul(a^s.charCodeAt(i),16777619)
  b=Math.imul(b^s.charCodeAt(i),1597334677)
 }
 return (a>>>0).toString(36)+'-'+(b>>>0).toString(36)
}
const topicLexicon=[
 ['学习理论','强化与惩罚',/强化|惩罚|操作性条件|行为频率|[表奖]扬.*更多|消退|刺耳的提醒声/],
 ['学习理论','观察学习',/观察学习|班杜拉|同伴演示|榜样示范/],
 ['学习理论','学习迁移',/正迁移|负迁移|学习迁移|应对新情境|练习骑|学会骑/],
 ['学习理论','支架与辨别',/支架教学|最近发展区|相似概念/],
 ['学习动机','自我效能',/自我效能|成功归因|成就动机/],
 ['记忆与策略','元认知',/元认知|自我监控|自我调节/],
 ['记忆与策略','记忆策略',/间隔练习|长时记忆|记忆|独立回忆|主动提取|主动回忆|精加工|联系生活经验/],
 ['教学评价','反馈与评价',/形成性评价|总结性评价|诊断性评价|告诉学生分数/],
 ['数学','数与运算',/分数的|百分|质数|倍数|算式|整除|最大公因|最小公倍|\d\s*[+÷×]\s*\d/],
 ['数学','空间与几何',/角形|边形|圆周|正方|长方|三角|平行线|体积|周长|面积/],
 ['数学','函数与代数',/函数|斜率|抛物线|一元|方程|多项式|导数/],
 ['数学','统计与概率',/概率|方差|平均数|中位数|频数|众数/],
 ['自然科学','天体与运动',/地球|太阳系|公转|自转|行星|月球/],
 ['自然科学','物质与变化',/分子式|化学|沸点|凝固|熔点|溶液|元素周期/],
 ['自然科学','生命活动',/细胞|遗传|光合作用|叶绿体|呼吸作用/],
 ['语言','语法',/比较级|过去式|时态|介词|动词|主谓|主语|现在完成|形容词/],
 ['语言','词义与表达',/词义|英文|译为|翻译|近义|同义|反义|词语|单词|(?:[a-zA-Z]{2,}\W+){5}/],
 ['语言','诗词与文学',/诗句|诗人|唐诗|宋词|文学作品|作者|李白|杜甫/],
 ['信息技术','计算思维',/循环|算法|编程|数组|变量|二进制|Python|JavaScript/i],
 ['历史与文化','年代与事件',/朝代|历史事件|战争|建国|运动爆发/],
 ['公共基础','组织与制度',/党章|党员|党的|中国共产党|入党|党组织/]
]
function grams(q){
 const words=q.normalize('NFKC').toLowerCase().replace(/(?:下列|选项|关于|以下|正确|错误|哪个|哪一|说法|的是|[^\p{L}])/gu,'')
 const keys=new Set()
 for(let i=1;i<Math.min(words.length,240);i++)keys.add(words.slice(i-1,i+1))
 return keys
}
function classifyCards(bank,source){
 const ids=new Set(),index=new Map(),unlabeled=[]
 const examples=new Map(academy.map((row,i)=>[row[0],i]))
 for(const [i,x] of bank.entries()){
  const base=/^[\w-]{1,40}$/.test(x.uid||'')?x.uid:'q-'+hashKey(cardSignature(x))
  x.uid=base
  for(let k=2;ids.has(x.uid);k++)x.uid=base+'-'+k
  ids.add(x.uid)
  x.source=tagText(x.source,120)||tagText(source,120)||'本地题库'
  x.chapter=tagText(x.chapter)
  x.topic=tagText(x.topic)
  if(x.topic)x.tagBy=tagText(x.tagBy)||'题库标注'
  else{
   const idx=examples.get(x.q),match=topicLexicon.find(([, ,re])=>re.test(x.q))
   if(idx!=null){
    const group=Math.floor(idx/12)
    x.chapter||='四境试炼'
    x.topic=['数学应用','英语表达','条件推理','规律与算法'][group]
    x.tagBy='学院编目'
   }else if(match){
    x.chapter||=match[0];x.topic=match[1];x.tagBy='本地词表'
   }
  }
  if(!x.topic){unlabeled.push(i);continue}
  if(x.topic===unknownTopic)continue
  const keys=grams(x.q)
  for(const key of keys){
   if(!index.has(key))index.set(key,[])
   index.get(key).push({i,size:keys.size})
  }
 }
 // Use only labelled neighbours, require distinct shared words and reject ties.
 for(const i of unlabeled){
  const x=bank[i],keys=grams(x.q),counts=new Map()
  for(const key of keys){
   const hits=index.get(key)
   if(!hits||hits.length>80)continue
   for(const h of hits)counts.set(h.i,(counts.get(h.i)||0)+2/(keys.size+h.size))
  }
  const best=[...counts].filter(([j,score])=>score>=.68&&keys.size>=5&&(!x.chapter||!bank[j].chapter||x.chapter===bank[j].chapter)).sort((a,b)=>b[1]-a[1])
  if(best.length&&!best.some(([j,v])=>v>best[0][1]-.06&&bank[j].topic!==bank[best[0][0]].topic)){
   const peer=bank[best[0][0]]
   x.topic=peer.topic;x.chapter||=peer.chapter;x.tagBy='相似题干'
  }else{x.topic=unknownTopic;x.tagBy='待确认'}
 }
 for(const x of bank)x.chapter||='未分章'
 return bank
}
