// All times in milliseconds. One frame clock drives the character poses, camera and spell.
const artFiles=['fields','hero','cast','companions','tower'].map(file=>{
 const img=new Image()
 img.src='assets/'+file+'.png'
 return img
})
const extraRects=[[63,78,246,226],[401,88,277,220],[780,84,264,228],[1142,72,258,232],
 [12,400,333,264],[380,396,319,276],[738,378,336,290],[1090,391,351,272],
 [30,770,310,260],[382,801,317,213],[724,730,349,320],[1086,716,355,338]]
const guardianRects=[[870,22,428,365],[1323,85,440,295],[20,457,423,336],[446,491,411,302],[856,455,459,341],[1327,462,435,344]]
const score=(()=>{
 const tracks=['林间疾行','流沙脉冲','极光飞驰','炽心熔炉','王座狂想','夜渡幽境','林海航线','月光小夜曲','书页归航','逐星奏鸣曲','晨光授星','篝火未熄','踏星回旋曲','晨曦与星书','窗边静读','枝间星河','粉笔圆舞','回声交锋']
 const levels=[0,12,26,42],names=['关','轻','中','强']
 let level=2,scene=-1,zone=-1,player,fade,duckUntil=0
 try{level=Number(localStorage.getItem('quest-volume')??2)}catch{}
 if(!levels[level]&&level!==0)level=2
 let volume=uiPrefs.music??levels[level]
 function label(){
  const el=document.getElementById('music')
  el.textContent='音乐 '+(names[levels.indexOf(volume)]??volume+'%')
  el.title=(tracks[zone]||'随场景切换')+' · 点击切换音量'
 }
 function mix(){
  clearInterval(fade)
  if(!player)return
  if(!volume||document.hidden||zone<0){player.pause();return}
  if(player.paused)player.play().catch(()=>{})
  fade=setInterval(()=>{
   const quiet=performance.now()<duckUntil
   const target=volume/100*(quiet?.38:1)*(zone===14?.55:zone>=6?.8:1)
   player.volume+=(target-player.volume)*(quiet?.65:.17)
   if(!quiet&&Math.abs(player.volume-target)<.002){player.volume=target;clearInterval(fade)}
  },22)
 }
 function enter(i){
  scene=i
  if(uiPrefs.track>=0)i=uiPrefs.track
  if(i===zone){label();mix();return}
  player?.pause()
  zone=i
  if(i>=0){
   player=new Audio('assets/zone'+i+'.ogg')
   player.loop=true;player.volume=0
  }
  label();mix()
 }
 function setVolume(value){
  volume=uiPrefs.music=value
  const step=levels.indexOf(value)
  if(step>=0)try{localStorage.setItem('quest-volume',step)}catch{}
  label();mix();savePrefs()
 }
 function toggle(){setVolume(levels.find(v=>v>volume)??0)}
 document.addEventListener('visibilitychange',mix)
 function resumeMusic(){if(player?.paused&&zone>=0&&volume)mix()}
 for(const event of ['pointerdown','click','keydown'])document.addEventListener(event,resumeMusic)
 label()
 return {enter,toggle,tracks,setVolume,refresh(){enter(scene)},get volume(){return volume},get name(){return tracks[zone]},duck(){duckUntil=performance.now()+210;mix()},get current(){return player}}
})()
const sound={
 ctx:null,enabled:true,
 unlock(){
  if(!this.enabled||!window.AudioContext)return
  try{
   this.ctx??=new AudioContext()
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }catch{this.enabled=false}
 },
 play(event){
  const a=this.ctx
  if(!a||!this.enabled)return
  const t=a.currentTime+.004
  function note(f,end,duration,v,wave='triangle',delay=0){
   const start=t+delay,g=a.createGain(),src=wave==='noise'?a.createBufferSource():a.createOscillator()
   if(wave==='noise'){
    const buffer=a.createBuffer(1,Math.ceil(a.sampleRate*duration),a.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
    src.buffer=buffer
    const low=a.createBiquadFilter()
    low.frequency.setValueAtTime(f,start)
    low.frequency.exponentialRampToValueAtTime(end,start+duration)
    src.connect(low).connect(g)
   }else{
    src.type=wave
    src.frequency.setValueAtTime(f,start)
    src.frequency.exponentialRampToValueAtTime(end,start+duration)
    src.connect(g)
   }
   g.gain.setValueAtTime(.0001,start)
   g.gain.linearRampToValueAtTime(v*uiPrefs.effects/100,start+.006)
   g.gain.exponentialRampToValueAtTime(.0001,start+duration)
   g.connect(a.destination)
   src.start(start);src.stop(start+duration)
  }
  if(event==='arrival'){
   note(150,61,.65,.22,'sine');note(640,90,.64,.18,'noise');note(233,196,.55,.1,'triangle',.14)
  }
  if(event==='magic')[740,988,1480].forEach((n,j)=>note(n,n*1.05,.28,.12,'triangle',j*.06))
  if(event==='step')note(175,72,.055,.075)
  if(event==='landing')[523,659,784,1046].forEach((n,j)=>note(n,n,.39,.085,'triangle',j*.065))
  if(event==='select')note(750,1080,.09,.12)
  if(event==='launch'||event==='growl'){
   note(600,4200,.24,.22,'noise')
   note(event==='launch'?440:235,event==='launch'?1500:85,.19,.17)
  }
  if(['hit','duo','crit','hurt'].includes(event)){
   const heavy=event==='crit',hurt=event==='hurt'
   note(heavy?320:220,48,heavy?.42:.27,.38,'sine')
   note(hurt?1300:4600,220,.18,.35,'noise')
   note(hurt?480:1350,hurt?90:490,.19,.23)
   if(!hurt)note(1760,1568,.2,.075,'square',.028)
   if(event==='duo')note(1320,1568,.27,.18,'triangle',.06)
   if(heavy){
    note(200,40,.32,.32,'sine',.078)
    note(2450,450,.23,.21,'noise',.088)
    note(1046,2093,.35,.18,'triangle',.1)
   }
  }
  if(event==='win'||event==='lose'){
   const notes=event==='win'?[523,659,784,1046,1568]:[330,262,196,130]
   notes.forEach((n,i)=>note(n,n,.38,.16,'triangle',i*.085))
  }
 }
}
document.addEventListener('pointerdown',()=>sound.unlock(),{passive:true})
document.addEventListener('keydown',()=>sound.unlock())

const arena=(()=>{
 const [fields,hero,actors,extras]=artFiles
 let spellFx
 // Atlas rectangles exclude neighbouring silhouettes and transparent padding.
 const poses=[[50,74,418,348],[538,101,366,321],[1001,84,480,338],[33,599,471,311],[554,556,362,354],[1024,487,444,422]]
 const creatures=guardianRects
 const tint=['#dfff75','#ffd080','#bff8ff','#ff7733','#f5acff','#73fff4']
 let canvas,c,h,z,raf,fx,resize,cover
 const tau=2*Math.PI,clamp=n=>Math.max(0,Math.min(1,n)),out=n=>1-(1-clamp(n))**3
 function stop(){
  cancelAnimationFrame(raf)
  resize?.disconnect()
  fx=null;spellFx=null
  canvas=null
 }
 function mount(el,zone,title=false){
  stop()
  canvas=el;z=zone;cover=title
  c=el.getContext('2d',{alpha:title})
  const fit=()=>{
   h=Math.round(960*el.clientHeight/(el.clientWidth||960))
   if(h<1)return
   el.width=960;el.height=h
   c.imageSmoothingEnabled=false
  }
  fit()
  resize=new ResizeObserver(fit)
  resize.observe(el)
  raf=requestAnimationFrame(draw)
 }
 function strike(data,impact){
  if(!canvas)return impact()
  fx={...data,start:performance.now(),delay:lowMotion?0:data.crit?390:data.duo?335:280,impact}
 }
 function sprite(img,rect,x,y,height,flash=false){
  if(!img.naturalWidth)return
  const w=height*rect[2]/rect[3]
  if(flash)c.filter='brightness(3.5) saturate(.2)'
  c.drawImage(img,...rect,Math.round(x-w/2),Math.round(y-height),Math.round(w),Math.round(height))
  if(flash)c.filter='none'
 }
 function shade(x,y,r){
  c.fillStyle='rgba(22,12,51,.34)'
  c.beginPath();c.ellipse(x,y,r,r*.15,0,0,tau);c.fill()
 }
 function glow(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function star(x,y,r,color){
  c.beginPath()
  for(let i=0;i<8;i++){
   const a=i*tau/8,l=i%2?r*.21:r
   c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)
  }
  c.closePath();c.fillStyle=color;c.fill()
 }
 function ring(x,y,r,color,width,angle=0,len=tau){
  c.lineWidth=width;c.strokeStyle=color
  c.beginPath();c.arc(x,y,r,angle,angle+len);c.stroke()
 }
 function line(x,y,u,v,col,w){
  c.strokeStyle=col;c.lineWidth=w
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function trail(x,y,toX,toY,u,color,scale){
  const px=x+(toX-x)*u,py=y+(toY-y)*u-32*Math.sin(u*Math.PI)
  c.save()
  c.globalCompositeOperation='lighter'
  for(let i=0;i<15;i++){
   let k=Math.max(u-.027*i,0)
   const a=x+(toX-x)*k,b=y+(toY-y)*k-32*Math.sin(k*Math.PI)
   c.globalAlpha=1-i/15
   line(a,b+Math.sin(i)*4,px,py,color,scale*(15-i))
   if(i%3===0)star(a,b+14*Math.cos(i*2),8,color)
  }
  glow(px,py,49*scale,color)
  star(px,py,30*scale,'#ffffda')
  c.restore()
 }
 function spellTrail(f,x,y,tx,ty,u){
  const hues={多选:'#d4a4ff',排序:'#ffd760',填空:'#6bffb8',连线:'#8edbff',判断:'#faaf6a'}
  const col=hues[f.form]
  if(!col)return
  c.save()
  c.globalCompositeOperation='lighter'
  const count=Math.max(2,Math.min(6,f.pieces))
  let last
  for(let j=0;j<count;j++){
   const t=clamp(u*1.22-.2*j/(count-1)),off=(j-(count-1)/2)
   const px=x+(tx-x)*t,py=y+(ty-y)*t-32*Math.sin(t*Math.PI)
   const a=t*5+j*tau/count,span=(1-t)*56
   let p=px,q=py
   if(f.form==='多选'){
    p+=Math.cos(a)*span;q+=Math.sin(a)*span
    ring(p,q,13,col,3)
    star(p,q,10,'#fffdea')
   }else if(f.form==='填空'){
    q+=off*18*(1-t)
    c.fillStyle=col;c.fillRect(p-12,q-4,24,8)
    c.fillStyle='#fff9cd';c.fillRect(p-10,q-2,16,3)
   }else if(f.form==='排序'){
    p-=j*17*(1-t)
    line(p-10,q-13,p+5,q,col,5);line(p+5,q,p-10,q+13,col,5)
   }else if(f.form==='连线'){
    q+=off*22*(1-t)+Math.sin(a)*span*.5
    if(last)line(last[0],last[1],p,q,col,4)
    star(p,q,11,col);last=[p,q]
   }else{
    q+=Math.sin(a)*span
    ring(p,q,24,col,4,a,2.8)
   }
  }
  c.restore()
 }
 function burst(x,y,age,ok,crit,kill,duo){
  const k=crit||kill?1.28:1,p=clamp(age/540)
  const color=ok?(crit?'#ffc22f':'#43fff7'):'#ff5265'
  if(p>=1)return
  c.save()
  c.translate(x,y)
  const d=out(age/290)
  c.globalAlpha=1-p
  glow(0,0,112*k,color)
  ring(0,0,(12+86*d)*k,color,Math.max(1,(1-d)*14))
  if(duo){
   ring(0,0,(20+118*d)*k,'#ffda66',6*(1-p),4*p,4.9)
   for(let i=0;i<5;i++)star(Math.cos(i*1.257+p)*105*d,Math.sin(i*1.257+p)*105*d,15*(1-p),'#fff190')
  }
  if(age<220){
   c.globalAlpha=1-(age/220)**2
   c.rotate(ok?-.68:.68)
   for(const [r,col] of [[1.18,color],[1,'#fffadf']]){
    c.save();c.scale(k*r,k*r)
    c.beginPath();c.moveTo(-155*d,0);c.lineTo(-8,-13);c.lineTo(171,0);c.lineTo(9,10)
    c.closePath();c.fillStyle=col;c.fill()
    star(0,0,77*(1-age/220),col)
    c.restore()
   }
   c.rotate(ok?.68:-.68)
   if(crit){
    const points=[[40,-300],[0,-149],[43,-142],[-17,-77],[8,-75],[0,0]]
    for(const [width,col] of [[14,color],[5,'#fff']])for(let i=1;i<points.length;i++)line(...points[i-1],...points[i],col,width)
   }
  }
  c.globalAlpha=1-p*p
  for(let i=0;i<(crit||kill?42:21);i++){
   const a=i*2.399,r=(18+out(p)*(47+i%8*17))*k
   let X=Math.cos(a)*r,Y=Math.sin(a)*r*.82+p*p*72
   const col=i%3?color:'#fffacd'
   if(i%4===0)star(X,Y,11*(1-p),col)
   else line(X,Y,X+(1-p)*24*Math.cos(a),Y+(1-p)*24*Math.sin(a),col,(1-p)*5)
  }
  c.restore()
 }
 function label(str,x,y,size,col){
  c.font='1000 '+size+'px "Microsoft YaHei",sans-serif'
  c.lineJoin='round';c.lineWidth=Math.max(4,size*.16);c.textAlign='center'
  c.strokeStyle='#17132b';c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y)
 }
 function sigil(x,y,r,time,col){
  c.save();c.translate(x,y);c.rotate(time)
  ring(0,0,r,col,2)
  ring(0,0,r*.76,'#fffdd4',1.5)
  for(let i=0;i<6;i++){
   c.rotate(tau/6)
   line(r,0,-r*.5,r*.866,col,2)
   star(r,0,r*.2,'#fffac8')
  }
  c.restore()
 }
 function weather(t,floor){
  c.save()
  if(z===1){
   // Wind carries sand across the ground; two dust devils curl at different depths.
   for(let i=0;i<2;i++){
    const x=((t*92+i*510+370)%1240)-120
    for(let j=0;j<55;j++){
     const v=j/55,a=j*.68+t*9
     c.globalAlpha=.65*(1-v)
     const px=x+Math.cos(a)*(7+44*v)+38*v
     const py=floor-14-i*30-v*h*.42+Math.sin(a)*v*7
     line(px,py,px+7+v*18,py-1,'#ffdf93',2+v*3)
    }
   }
  }
  for(let j=0;j<23;j++){
   const x=(j*217+t*[29,231,48,15,22,34][z])%1010-25
   const y=(h*4+(z===3||z===5?-1:1)*(j*117+t*(28+j%9*6))%h)%h
   c.globalAlpha=.46+.26*Math.sin(t+j)
   if(z===1)line(x,y,x+21+j%5*9,y-3,'#ffe8ac',2)
   else if(z===0||z===4){
    c.save();c.translate(x,y);c.rotate(t*2+j)
    c.fillStyle=z===0?'#c6fa62':'#ffecaf';c.fillRect(-5,-3,11,3+3*Math.cos(t+j));c.restore()
   }else if(z===2)star(x,y,4+j%5,'#edffff')
   else glow(x,y,6+j%9,tint[z])
  }
  c.restore()
 }
 function cast(k){
  if(!canvas||lowMotion)return
  spellFx={k,time:performance.now()}
 }
 function outfit(t,x,y,r){
  if(!state?.look)return
  const col=['','#ffde62','#69efff','#ffa5ca'][state.look]
  for(let i=0;i<9;i++){
   const a=t*2+i*2.399,b=(i*.29+t*.45)%1
   const X=x+Math.sin(a)*r*.76,Y=y-r*b*1.4
   if(state.look===3){
    c.save();c.translate(X,Y);c.rotate(a);c.fillStyle=col
    c.fillRect(-4,-2,10,5);c.fillStyle='#fff5f5';c.fillRect(-1,-3,4,2);c.restore()
   }else star(X,Y,3+6*Math.abs(Math.sin(t+i)),col)
  }
 }
 function wards(t,x,y,r,bx,by,w,now,f,age){
  if(cover||!round)return
  const s=round,attack=turn?.move,active=!turn?.answered
  c.save()
  if(attack&&s.role==='boss'&&active){
   if(s.vines){
    for(let j=0;j<2;j++){
     const a=t*.5+j*Math.PI
     ring(bx,by-w*.48,w*.61,'#164923',9,a,2.75)
     ring(bx,by-w*.48,w*.61,'#a6f671',4,a,2.75)
     for(let i=0;i<5;i++)star(bx+Math.cos(a+i*.64)*w*.61,by-w*.48+Math.sin(a+i*.64)*w*.61,10,'#f5ff88')
    }
   }
   if(s.i===1&&s.stolen>0){
    for(let j=0;j<5;j++){
     const a=j*tau/5+t,X=bx+Math.sin(a)*w*.73,Y=by-w*.51+Math.cos(a)*w*.52
     ring(X,Y,8,'#9c431a',6);ring(X,Y,8,'#ffd547',4)
     line(X,Y-4,X,Y+4,'#ffe388',3)
    }
   }
   if(s.chilled){
    for(let j=0;j<7;j++){
     const X=x+(j-3)*r*.21,Y=y-(.31+.2*Math.cos(j*3.7))*r
     c.fillStyle='#95f8ffba';c.beginPath();c.moveTo(X-13,y);c.lineTo(X+5,Y);c.lineTo(X+14,y);c.fill()
     line(X-13,y,X+5,Y,'#d8ffff',2)
    }
   }
   if(s.i===3){
    const q=s.n%3
    for(let j=0;j<=q;j++){
     const a=t*2+j*2.1,X=bx+Math.cos(a)*w*.76,Y=by-w*.46+Math.sin(a)*w*.4
     glow(X,Y,42,'#ff5200');star(X,Y,19,'#ffdf57');star(X,Y,9,'#fff8b5')
    }
    if(q===2){
     glow(x,y,80,'#f94014')
     c.save();c.translate(x,y);c.scale(1,.24);sigil(0,0,r*.9,t*2,'#ff6200');c.restore()
    }
   }
   if(s.i===4&&s.phase===3||s.i===5&&!s.eventSize){
    const count=Math.min(4,s.i===5?s.remaining:s.spirits.length)
    for(let j=0;j<count;j++){
     const X=bx-w*.58-32-j*41,Y=by-11-w*(.25+.22*Math.sin(t*3+j))
     glow(X,Y-16,34,'#70ffe1')
     sprite(extras,extraRects[9],X,Y,33)
    }
   }
  }
  const dt=spellFx?now-spellFx.time:1e6,k=spellFx?.k
  if(!lowMotion&&dt<720){
   const a=dt/720
   c.globalAlpha=1-a*a
   const color=['#95ffff','#66ffac','#ffe976','#92c4ff','#ffce88','#ff9984','#c9a6ff','#58eaff'][k]
   const X=k===3?bx:x,Y=k===3?by-w*.48:y-r*.52
   sigil(X,Y,r*.88*out(a*3),a*3,color)
   if(k===3){
    for(let j=0;j<3;j++){
     const m=X+Math.sin(21*j+a*6)*45
     line(m,0,X-20,Y*.5,color,7);line(X-20,Y*.5,X+20,Y*.5,color,7);line(X+20,Y*.5,X,Y,'#fff',5)
    }
   }
   for(let j=0;j<18;j++)star(X+Math.sin(j*5)*r*.79,Y+r*(.55-a-.5*Math.cos(j)),8,color)
   c.globalAlpha=1
  }
  if((active&&(turn.guarding||[0,6].includes(s.spell)))||f?.blocked&&age<300){
   c.save();c.translate(x+r*.56,y-r*.47);c.scale(.35,1)
   ring(0,0,r*.68,'#a6ffff',7)
   glow(0,0,r*.7,'#26e2ff');sigil(0,0,r*.61,t,'#e2ffff')
   c.restore()
  }
  if(!lowMotion&&f&&age>0&&age<460){
   const p=age/460
   if(f.move==='熔岩喷发'||f.move==='魔龙狂怒'){
    for(let j=0;j<14;j++){
     const X=(f.ok?bx:x)+Math.cos(j*7)*w*.7
     const Y=y-Math.sin(p*Math.PI)*(.42+Math.abs(Math.sin(j*8)))*w
     c.globalAlpha=1-p
     line(X,y,X,Y,'#ff681c',14*(1-p));line(X,y,X,Y,'#fff698',4*(1-p))
    }
   }
   if(f.ok&&[0,2,5].includes(s.i)){
    const color=['#baff75','','#83f9ff','','','#79ffda'][s.i]
    for(let j=0;j<16;j++){
     const a=j*2.4,X=bx+Math.sin(a)*180*out(p),Y=by-w*.5+Math.cos(a)*w*.72*out(p)
     c.globalAlpha=1-p
     if(s.i===5)star(X,Y-130*p,15,color)
     else line(X,Y,X+Math.sin(a)*22,Y+Math.cos(a)*22,color,6)
    }
   }
  }
  c.restore()
 }
 function draw(now){
  if(!canvas?.isConnected)return
  raf=requestAnimationFrame(draw)
  const f=fx,age=f?now-f.start-f.delay:-1e6
  const ok=f?.ok,crit=f?.crit,kill=f?.kill,duo=f?.duo
  if(age>=0&&f.impact){
   const cb=f.impact;f.impact=null;score.duck();cb()
  }
  const freeze=crit||kill?98:54,t=lowMotion?0:(now-Math.min(freeze,Math.max(0,age)))/1000
  if(cover){
   c.clearRect(0,0,960,h)
   for(let i=1;i<=28;i++){
    const x=(i*137.6+Math.sin(t*.6+i)*14)%960
    const y=(i*71+h-t*(5+i%9)%h)%h
    c.globalAlpha=.55+.43*Math.sin(t*2+i)
    if(i%4===0)star(x,y,5,'#fff5ba')
    else{c.fillStyle='#fffad5';c.fillRect(x,y,3,3)}
   }
   c.globalAlpha=1
   return
  }
  const elapsed=f?now-f.start:1e6,post=Math.max(0,age-freeze)
  const pulse=lowMotion?0:age>=0?(1-clamp(post/350))**2:0
  const wind=lowMotion||!f?0:clamp(elapsed/f.delay)
  const takeoff=clamp((wind-.27)/.73)
  const dash=lowMotion||!f?0:age<0?out(takeoff):1-out((post-32)/295)
  const coil=age<0?Math.sin(Math.PI*clamp(wind/.36)):0
  const leap=age<0?Math.sin(takeoff*Math.PI):Math.sin(dash*Math.PI)*.52
  const floor=.85*h, scale=Math.min(h,437),heroH=scale*.455
  const alternate=cover?-1:round.eventSize?9:round.role==='mob'?z:round.role==='elite'?4+z:z===4&&round.phase>1?8+round.phase:-1
  const targetH=scale*(alternate<0?[.66,.52,.62,.55,.67,.61][z]:alternate<4?.35:alternate<8?.51:alternate===9?.48:.69)
  const restX=cover?168:194,bossX=cover?779:757
  const x=restX+(ok?(crit?333:duo?164:244)*dash-28*coil:-54*pulse)
  const patrol=lowMotion?0:(1-dash)*Math.sin(t*2.1)*[4,25,11,7,13,20][z]
  const bx=bossX+patrol+(ok?64*pulse:32*coil-[293,373,356,310,245,270][z]*dash)
  const hy=floor+(lowMotion?0:Math.sin(t*3)*3)-(ok?(crit?.35:.19)*scale*leap:24*pulse)
  const by=floor-(alternate>=0&&alternate<4?Math.abs(Math.sin(t*4))*22:0)+(lowMotion?0:Math.sin(t*2.3)*4)-(z>=4?21+Math.sin(t*3)*13:0)-(ok?21*pulse:leap*scale*.23)
  const tx=ok?bossX:restX,ty=ok?floor-targetH*.54:floor-heroH*.56
  c.save()
  const shake=lowMotion||age<0?0:(kill||crit?12:6)*(1-clamp(age/225))**2
  c.translate(Math.sin(age*.128)*shake,Math.cos(age*.075)*shake)
  if(!cover&&round.tower&&artFiles[4].naturalWidth){
   const w=Math.max(998,(h+28)*3)
   c.drawImage(artFiles[4],(960-w)/2-7*Math.sin(t*.32),floor-w*.279,w,w/3)
  }else if(fields.naturalWidth){
   const w=Math.max(990,(h+26)*2.29),height=w/2.29
   c.drawImage(fields,z%2*768+5,Math.floor(z/2)*341+5,758,330,(960-w)/2-6*Math.sin(t*.38),floor-height*.84,w,height)
  }else{c.fillStyle='#112135';c.fillRect(0,0,960,h)}
  const dark=c.createLinearGradient(0,0,0,h)
  dark.addColorStop(0,'#07132e55');dark.addColorStop(.5,'#11173208');dark.addColorStop(1,'#070b3080')
  c.fillStyle=dark;c.fillRect(-16,-16,992,h+32)
  for(let i=1;i<=46;i++){
   const X=(i*153.6+Math.sin(t+i*21)*19+t*8)%960
   const Y=(h+(i*97+(z===2?1:-1)*t*(21+i%13))%h)%h
   c.globalAlpha=.6+.34*Math.sin(t*3+i)
   if(i%6===0)star(X,Y,6,tint[z])
   else{c.fillStyle=tint[z];c.fillRect(X,Y,2+i%4,2+i%4)}
  }
  c.globalAlpha=1
  if(!lowMotion)weather(t,floor)
  const dead=kill&&age>freeze,win=dead&&ok
  const gone=dead?lowMotion?1:clamp(post/430):0
  if(!lowMotion&&f&&age<0){
   c.fillStyle='rgba(6,5,41,.18)';c.fillRect(0,0,960,h)
   const a=ok?x+heroH*.52:bx-targetH*.39,b=ok?hy-heroH*.52:by-targetH*.54
   glow(a,b,crit?100:60,ok?'#97fbfe':'#ff6071')
   sigil(a,b,Math.min(scale*.22,71)*out(wind*3),wind*2,ok?'#fff1ad':tint[z])
   if(crit)sigil(tx,ty,98*wind,-wind*4,'#ffd34c')
   for(let j=0;j<14;j++){
    const Y=floor-((j*47)%Math.floor(scale*.68))
    const X=(ok?restX:bossX)+(ok?1:-1)*(j*63%270)*wind
    line(X,Y,X+(ok?1:-1)*100*dash,Y-3,ok?'#fff7c886':'#ff86468a',2)
   }
   for(let i=0;i<4;i++)ring(a,b,(crit?55:38)+i*4,ok?'#fff6a5':'#ff6378',3,elapsed*.014+i*1.57,1.1)
  }
  const jump=win&&!lowMotion?Math.sin(clamp((post-100)/480)*Math.PI)*60:0
  let pose=0
  if(!lowMotion&&f){
   if(ok)pose=elapsed<98?1:age<freeze?2:post<155?3:win&&post<880?5:post<280?1:0
   else if(age>=0&&(post<240||kill))pose=4
  }
  const heroAlpha=!ok&&dead?1-gone*.8:1
  c.globalAlpha=heroAlpha
  shade(x+20,floor,heroH*.36)
  if(ok&&dash>0&&!lowMotion){
   for(let j=3;j>0;j--){
    c.globalAlpha=.37*dash/j
    sprite(hero,poses[pose],x-dash*48*j,hy+j*6,heroH)
   }
  }
  c.globalAlpha=heroAlpha
  sprite(hero,poses[pose],x,hy-jump,heroH*[1,.92,1,.89,1,1.14][pose],!lowMotion&&!ok&&age>=0&&age<freeze)
  c.globalAlpha=1
  outfit(t,x,hy,heroH)
  const lost=!cover&&round.eventSize===1&&!win
  const catX=lost?529:restX-84+Math.sin(t*2)*15+(duo?dash*315:crit?dash*130:0)
  const catY=lost?floor-heroH*.47+Math.sin(t*3)*5:floor-heroH*(.96+Math.sin(t*3)*.095)-(duo?dash*39:0)
  if(!lowMotion){
   glow(catX,catY-24,32+Math.sin(t*4)*8,'#ffd96b')
   for(let j=0;j<3;j++)star(catX+40*Math.cos(t*3+j*2.1),catY-17+23*Math.sin(t*3+j*2.1),5,'#fff9ac')
  }
  sprite(actors,[504,132,286,226],catX,catY,heroH*.46)
  if(lost){
   glow(catX,catY-heroH*.23,heroH*.57,'#9659fb')
   sigil(catX,catY-heroH*.23,heroH*.48,t,'#ffd4ff')
  }
  if(!cover&&round.eventSize===3){
   for(let j=0;j<3;j++){
    const xx=(j<round.score?265:585)+j*38,yy=floor-30+Math.sin(t*3+j)*7
    c.save();c.translate(xx,yy);c.rotate(.16*Math.sin(j*3+t))
    glow(0,0,24,j<round.score?'#fff488':'#b0a4ff')
    c.fillStyle=j<round.score?'#ffeaa3':'#d2ceff';c.fillRect(-10,-13,20,26)
    for(let i=0;i<3;i++)line(-7,i*5-6,6,i*5-6,'#784b69',2)
    c.restore()
   }
  }
  c.globalAlpha=win?1-gone:1
  shade(bx,floor,targetH*.43)
  if(alternate>=10)glow(bx,by-targetH*.5,targetH*.76,alternate===10?'#507dff':'#ff4b15')
  if(alternate>=0)sprite(extras,extraRects[alternate],bx,by-gone*23,targetH,!lowMotion&&ok&&age>=0&&age<freeze)
  else sprite(actors,creatures[z],bx,by-gone*23,targetH,!lowMotion&&ok&&age>=0&&age<freeze)
  if(!lowMotion&&z===1&&alternate<0){
   const gemY=by-targetH*.57
   glow(bx-targetH*.18,gemY,25+10*Math.sin(t*4),'#25fffd')
   if(!ok&&age<0&&f)sigil(bx,gemY,targetH*.65,t*6,'#52f9ff')
  }
  c.globalAlpha=1
  wards(t,x,hy,heroH,bx,by,targetH,now,f,age)
  if(f&&!lowMotion&&age<0&&elapsed>65){
   const u=clamp((elapsed-65)/(f.delay-65))
   if(ok)spellTrail(f,x+heroH*.48,hy-heroH*.55,tx,ty,u)
   if(duo)trail(catX,catY-20,tx,ty,Math.sqrt(u),'#ffd947',.9)
   trail(ok?x+heroH*.48:bx-targetH*.4,ok?hy-heroH*.55:by-targetH*.5,tx,ty,u,ok?crit?'#ffbc43':'#42dff6':'#ff495b',crit?1.42:1)
  }
  if(f&&!lowMotion&&age>=0){
   burst(tx,ty,age,ok,crit,kill,duo)
   if((crit||duo)&&age>95&&age<435){
    const v=(age-95)/340
    c.save();c.globalAlpha=1-v
    ring(tx,ty,73+v*53,crit?'#ffbe37':'#7affff',14*(1-v),v*6,4.1)
    line(tx-120,ty-90,tx+120,ty+90,'#fff9c6',14*(1-v)**3)
    c.restore()
   }
   if(kill&&age>150&&age<870){
    const v=(age-150)/720
    c.save();c.globalAlpha=1-v*v
    for(let j=0;j<24;j++){
     const px=tx+Math.sin(j*17)*v*155,py=ty+v*v*285-v*(245+j%8*28)
     star(px,py,6+j%7,ok?'#ffe669':'#ff9481')
    }
    c.restore()
   }
  }
  c.restore()
  if(!uiPrefs.still&&age>=0&&age<1150){
   const u=lowMotion?1:out(age/345),size=(h>410?68:48)*(crit?1.24:1)
   const y=Math.max(size*1.62,ty-u*scale*.25)
   c.globalAlpha=1-clamp((age-780)/370)
   label(f.blocked?'格挡':'−'+f.damage,tx,y,Math.round(size),ok?(crit?'#ffdb49':'#92ffeb'):'#ff7888')
   label(crit?'暴击':duo?'合击':ok?'命中':f.move||'受伤',tx,y-size,Math.round(size*.52),'#fff3c2')
   c.globalAlpha=1
  }
  if(win&&age>470){
   c.globalAlpha=lowMotion?1:out((age-470)/230)
   label('击 破',bossX,floor-targetH*.39,h>410?55:36,'#ffdd78')
   c.globalAlpha=1
  }
 }
 return {mount,stop,strike,cast}
})()
