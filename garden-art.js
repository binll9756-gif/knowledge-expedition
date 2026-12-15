// Native pixel drawing. The garden is empty scenery; every bough here has a data group.
const seasons=['沉睡枝干','新生嫩芽','繁茂绿叶','花朵绽放','星光果实']
function growth(known,total){return !known?0:known/total<.3?1:known/total<.6?2:known/total<.9?3:4}
function gardenPoints(groups){
 const layouts=[[],[[240,60]],[[148,73],[333,73]],[[110,103],[240,46],[370,103]],
  [[98,121],[187,56],[292,55],[382,121]],[[80,150],[142,89],[240,40],[338,89],[400,150]],
  [[75,158],[115,99],[178,44],[302,44],[365,99],[405,158]]]
 return layouts[groups.length].map(([x,y],i)=>{
  const h=parseInt(hashKey(groups[i].key),36)
  return {x:x+h%13-6,y:y+(h>>>8)%11-5,stage:growth(groups[i].known,groups[i].ids.length)}
 })
}
function paintGrove(canvas,points,seed){
 const ctx=canvas.getContext('2d'),base=document.createElement('canvas')
 const w=base.width=canvas.width=480,h=base.height=canvas.height=270,c=base.getContext('2d')
 let n=parseInt(hashKey(seed),36)>>>0
 const rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
 function rect(p,x,y,w,h,color){p.fillStyle=color;p.fillRect(Math.round(x),Math.round(y),w,h)}
 function dot(p,x,y,r,col){
  const size=Math.round(r)
  for(let k=-size;k<=size;k++){
   const half=Math.floor(Math.sqrt(size*size-k*k))
   rect(p,x-half,y+k,half*2+1,1,col)
  }
 }
 function glow(p,x,y,size,hue){
  const g=p.createRadialGradient(x,y,0,x,y,size)
  g.addColorStop(0,hue+'bb');g.addColorStop(1,hue+'00')
  rect(p,x-size,y-size,size*2,size*2,g)
 }
 const spark=(p,x,y,col,r=2)=>{
  rect(p,x,y-r,1,r*2+1,col);rect(p,x-r,y,r*2+1,1,col)
 }
 function wood(line,r1,r2,texture=true){
  const [a,b,d,e]=line,steps=Math.ceil(Math.hypot(e[0]-a[0],e[1]-a[1])*1.8)+5
  const sample=t=>{
   const u=1-t
   return [0,1].map(i=>u**3*a[i]+3*u*u*t*b[i]+3*u*t*t*d[i]+t**3*e[i])
  }
  const path=[]
  for(let k=0;k<=steps;k++){
   const t=k/steps,[x,y]=sample(t),[nx,ny]=sample(t+.001)
   const angle=Math.atan2(ny-y,nx-x)+Math.PI/2
   path.push([x,y,r1+(r2-r1)*t,Math.cos(angle),Math.sin(angle)])
  }
  for(const [scale,bias,color] of [[1,0,'#271c3b'],[.86,-.05,'#553053'],[.63,-.18,'#88415b'],[.38,-.34,'#b96058'],[.13,-.54,'#ed9962']]){
   if(scale<1&&r1<2)break
   for(const [x,y,r,vx,vy] of path){
    if(r*scale<.7&&scale!==1)continue
    dot(c,x+bias*r*vx,y+bias*r*vy,scale*r,color)
   }
  }
  if(texture&&r1>4)for(let k=0;k<r1*1.8;k++){
   const at=rand()*steps|0,side=rand()*1.65-.85,scale=rand()*.08
   const color=rand()<.55?'#4b2740':side<.25?'#ffc675':'#ae5953'
   for(let j=0;j<Math.min(steps-at,rand()*30+7);j++){
    const [x,y,r,vx,vy]=path[at+j],dist=(side+.09*Math.sin(j/5))*r
    dot(c,x+dist*vx,y+dist*vy,scale*r*.55,color)
   }
  }
  return path
 }
 const leaves=[['#132947','#236276','#4d9093','#89e4ad'],['#16354b','#196864','#36a86e','#a1e76c'],['#0e3044','#146467','#37a577','#afe765'],['#352046','#893869','#e87385','#ffcd9c'],['#132847','#126665','#2ca174','#94e381']]
 function cluster(x,y,size,stage){
  const c=foliage,colors=leaves[stage]
  for(let layer=0;layer<4;layer++){
   for(let j=0;j<(layer===3?7:13);j++){
    const a=rand()*Math.PI*2,r=rand()*.78*size
    dot(foliage,x+Math.sin(a)*r+2-layer*1.3,y+Math.cos(a)*r*.53+size*(.32-layer*.16),
     size*(.32+rand()*.22-layer*.063),colors[layer])
   }
  }
  for(let j=0;j<size*1.4;j++){
   const a=rand()*Math.PI*2,r=rand()*size
   const u=x+Math.sin(a)*r,v=y+Math.cos(a)*r*.7,col=colors[rand()>.4?2:3]
   rect(c,u,v,2,1,col);rect(c,u-1,v+1,2,1,col)
  }
  if(stage===3)for(let j=0;j<4;j++){
   const u=x+rand()*size*1.4-size*.7,v=y+rand()*size-size*.35
   dot(c,u,v,2,'#db517d');spark(c,u,v,'#ffe1c2');rect(c,u,v,1,1,'#fff293')
  }
  if(stage===4){
   const u=x+rand()*7-4,v=y+size*.6
   glow(c,u,v,14,'#ffbb4a');dot(c,u,v,4,'#b8573a');dot(c,u,v-1,3,'#ffbd37');spark(c,u,v-1,'#fff7ac',3)
  }
 }
 // The heartwood stays visible before the first correct answer.

 for(let i=0;i<4;i++)rect(c,175+i*8,219-i,130-i*16,5,'#27194033')
 for(const side of [-1,1]){
  for(let j=0;j<3;j++){
   const len=[67,54,38][j],y=216+j*4
   wood([[241,190],[240+side*16,225],[240+side*len*.65,y-10],[240+side*len,y]],13-j*2,.6)
  }
 }
 const sway=rand()*15-6
 wood([[241,199],[218+sway,174],[272+sway,146],[234,94]],22,6)
 wood([[233,205],[260,170],[215+sway,155],[248,84]],11,3)
 wood([[256,213],[213,175],[272,165],[235,130]],8,1)
 const lights=[],blooms=[]
 function twig(x,y,angle,len,r,depth,stage){
  const u=x+Math.sin(angle)*len,v=y-Math.cos(angle)*len
  if(u<14||u>466||v<6||v>196)return
  const bend=rand()*len*.4-len*.2
  wood([[x,y],[x+(u-x)*.33+bend,y+(v-y)*.25],[u-bend,v+len*.22],[u,v]],r,r*.42,false)
  if(depth>0){
   for(const dir of [-1,1])twig(u,v,angle+dir*(.28+rand()*.65),len*(.56+rand()*.23),r*.6,depth-1,stage)
  }else{
   if(stage>=2||stage===1&&rand()<.38)blooms.push([u,v,stage===1?5+rand()*4:10+rand()*8,stage])
   else{dot(c,u,v,1,'#ed9b60');if(rand()<.38)lights.push([u,v])}
  }
 }
 for(const [i,{x,y,stage}] of points.entries()){
  const sign=x<240?-1:1,span=Math.abs(x-240),joint=128+span*.24
  const path=wood([[240+rand()*7-3,joint],[240+sign*(span*.25+18),joint-38],[x-sign*16,y+74],[x,y]],11,2)
  for(const ratio of [.44,.71,.93]){
   const [u,v]=path[Math.floor(ratio*path.length)]
   for(const d of [-1,1]){
    const angle=sign*(ratio===.44?.65:.2)+d*(.28+rand()*.73)
    twig(u,v,angle,(ratio===.44?28:18)+rand()*13,ratio===.44?4:2.8,2,stage)
   }
  }
  if(stage)blooms.push([x,y,stage===1?10:22,stage])
  points[i].path=path
 }
 for(const side of [-1,1]){
  twig(240,169,side*1.28,44,7,3,points[side===1?points.length-1:0]?.stage||0)
  twig(242,112,side*.52,33,5,3,points[Math.floor(points.length/2)]?.stage||0)
 }
 const canopy=document.createElement('canvas')
 canopy.width=w;canopy.height=h
 const foliage=canopy.getContext('2d')
 blooms.sort((a,b)=>b[1]-a[1])
 let emerged=0
 canvas.onclick=e=>{
  const box=canvas.getBoundingClientRect(),x=(e.clientX-box.x)*w/box.width,y=(e.clientY-box.y)*h/box.height
  let best=16,pick=-1
  points.forEach((p,i)=>p.path.forEach(([u,v])=>{
   const d=Math.hypot(x-u,y-v)
   if(d<best){best=d;pick=i}
  }))
  if(pick>=0)selectBranch(pick,true)
 }
 for(let i=0;i<28;i++){
  const x=238+Math.sin(i*.19)*19,y=170+i*1.4
  dot(c,x,y,1,'#e6984d');if(i%3===0)rect(c,x,y,1,2,'#fff299')
 }
 function jewel(x,y){
  glow(c,x,y,20,'#f5c76c')
  for(let i=-10;i<=10;i++){
   const a=Math.round((10-Math.abs(i))*.75)
   rect(c,x-a,y+i,2*a+1,1,'#6b3444')
   if(a>0)rect(c,x-a+1,y+i,2*a-1,1,'#ffc85f')
   if(a>2)rect(c,x-a+3,y+i,2*a-5,1,i<0?'#68f6ed':'#1797bd')
  }
  spark(c,x-1,y-2,'#ffffcc',2)
 }
 jewel(240,179)
 const t0=performance.now()
 let prev=-100
 function draw(time){
  if(!canvas.isConnected)return
  if(!lowMotion)requestAnimationFrame(draw)
  if(time-prev<42&&!lowMotion)return
  prev=time
  const t=lowMotion?2.3:(time-t0)/1000
  ctx.clearRect(0,0,w,h)
  ctx.drawImage(base,0,0)
  const target=Math.min(blooms.length,Math.ceil(blooms.length*t/.85))
  while(emerged<target)cluster(...blooms[emerged++])
  ctx.drawImage(canopy,0,0)
  for(const [i,b] of points.entries()){
   const path=b.path,[x,y]=path[Math.floor(((t*.27+i*.38)%1)*path.length)]
   glow(ctx,x,y,6,'#ffe36e');spark(ctx,x,y,'#fff6bf',1)
   if(b.stage&&t<1.5)glow(ctx,b.x,b.y,Math.ceil(22*Math.sin(t*2.09)),'#b4ffbe')
  }
  for(const [i,[x,y]] of lights.entries())if(Math.sin(t*1.4+i*4.7)>.38){
   glow(ctx,x,y,6,'#ffc560');spark(ctx,x,y,'#fff5a8',1)
  }
  for(let j=0;j<36;j++){
   const x=46+j*71%386+12*Math.cos(t*.37+j),y=187-j*59%159+17*Math.sin(t*.41+j)
   if(Math.sin(t*1.1+j*3.7)<0)continue
   glow(ctx,x,y,4,'#eaff70');rect(ctx,x,y,1,2,'#fffccb')
  }
  if(emerged)for(let j=0;j<9;j++){
   const [x,y]=blooms[j*17%blooms.length],a=(t*.083+j*.31)%1
   const u=x+Math.sin(j+a*13)*17,v=y+(223-y)*a
   rect(ctx,u,v,3,1,'#ffe076');rect(ctx,u+1,v+1,2,1,'#ea9452')
  }
 }
 draw(t0)
}
