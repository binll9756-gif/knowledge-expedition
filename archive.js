// Immutable history pages can be shared safely by a new adventure that inherits study data.
// The save points at a page only after its IndexedDB transaction has committed.
const studyArchive=(()=>{
 let connection
 const writing=new WeakSet(),fallback=new WeakSet()
 function open(){
  return connection??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('starbook-evidence',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('pages')
   req.onsuccess=()=>resolve(req.result)
   req.onblocked=req.onerror=()=>reject(Error('本地数据库不可用'))
  })
 }
 async function page(key,value){
  const db=await open()
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('pages',value?'readwrite':'readonly'),table=tx.objectStore('pages')
   const req=value?table.add(value,key):table.get(key)
   tx.oncomplete=()=>resolve(req.result)
   tx.onabort=tx.onerror=()=>reject(Error('读写学习历史失败'))
  })
 }
 async function compact(s){
  const l=s.learning
  if(!l||l.rows.length<400||writing.has(l)||fallback.has(l)||s.showcase)return
  writing.add(l)
  try{
   const key=crypto.randomUUID(),n=Math.floor((l.rows.length-100)/300)*300
   const batch=l.rows.slice(0,n)
   await page(key,batch)
   if(state!==s||s.learning!==l||l.rows[0]!==batch[0])return
   const before=l.rows
   l.rows=l.rows.slice(n);l.books.push(key)
   if(!save()){l.books.pop();l.rows=before}
  }catch{
   fallback.add(l)
   $('notice').textContent='数据库不可用，已改用浏览器存储。请定期导出存档。'
  }finally{writing.delete(l)}
 }
 async function read(s){
  const l=s.learning
  const tail=l.rows.slice()
  if(!l.books.length)return tail
  try{
   const books=await Promise.all(l.books.map(k=>page(k)))
   if(books.some(b=>!validEvents(s,b)))throw Error()
   return books.flat().concat(tail)
  }catch{throw Error('本机历史页不可用，无法生成完整报告或备份。请回到原浏览器，或恢复完整 JSON 存档。')}
 }
 async function exportSave(s){
  const snapshot=structuredClone(s)
  snapshot.learning={...snapshot.learning,books:[],rows:await read(snapshot)}
  return JSON.stringify(snapshot)
 }
 return {compact,read,exportSave}
})()
