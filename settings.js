// Preferences are device-specific and kept outside exported learning saves.
const uiPrefs=(()=>{
 const cfg={track:-1,music:null,effects:100,still:false,font:100,focus:false}
 try{
  const p=JSON.parse(localStorage.getItem('quest-display'))
  if(p){
   for(const k of ['music','effects'])if(Number.isInteger(p[k])&&p[k]>=0&&p[k]<=100)cfg[k]=p[k]
   if(Number.isInteger(p.track)&&p.track>=0&&p.track<18)cfg.track=p.track
   if([100,115,130].includes(p.font))cfg.font=p.font
   cfg.still=p.still===true;cfg.focus=p.focus===true
  }
 }catch{}
 return cfg
})()
function savePrefs(){
 try{localStorage.setItem('quest-display',JSON.stringify(uiPrefs))}catch{
  $('notice').textContent='本次设置已生效，浏览器阻止记忆偏好。'
 }
}
function applyReading(){
 document.body.dataset.font=uiPrefs.font
 document.body.classList.toggle('focusStudy',uiPrefs.focus)
 document.body.classList.toggle('still',uiPrefs.still)
 const focus=$('focusRead')
 if(focus){focus.setAttribute('aria-pressed',uiPrefs.focus);focus.textContent=uiPrefs.focus?'退出专注':'专注'}
}
function focusStudy(){
 uiPrefs.focus=!uiPrefs.focus
 savePrefs();applyReading()
}
function displaySettings(){
 modal('声音与阅读',`<div class="displaySettings">
 <label>背景音乐　<output id="musicValue">${score.volume}%</output><input type="range" id="musicRange" min="0" max="100" value="${score.volume}"></label>
 <label>音乐选择<select id="chooseTrack">
 <option value="-1">跟随场景</option>${score.tracks.map((v,i)=>`<option value="${i}" ${uiPrefs.track===i?'selected':''}>${v}</option>`).join('')}</select></label>
 <small id="trackTitle" aria-live="polite"></small>
 <label>音效　<output id="fxValue">${sound.enabled?uiPrefs.effects:0}%</output><input type="range" id="fxRange" min="0" max="100" value="${sound.enabled?uiPrefs.effects:0}"></label>
 <div class="formLine">
 <label>画面动效<select id="setMotion"><option value="full">完整动效</option><option value="light">轻动效</option><option value="still">静态模式</option></select></label>
 <label>题目字号<select id="fontScale"><option value="100">标准</option><option value="115">大号</option><option value="130">特大</option></select></label></div>
 <label class="setting"><input type="checkbox" id="focusToggle" ${uiPrefs.focus?'checked':''}> 刷题时使用专注模式</label>
 <small>专注模式会收起多余装饰，保留答题、计时和交卷。设置只保存在此浏览器。</small>
 <nav>${btn('完成','closePanel()','gold')+btn('恢复默认','resetDisplay()','link')}</nav></div>`)
 const now=()=>$('trackTitle').textContent=score.name?'当前曲目　'+score.name:'本页安静 · 可自由选曲'
 now()
 $('musicRange').oninput=e=>{
  score.setVolume(+e.target.value)
  $('musicValue').textContent=score.volume+'%'
 }
 $('chooseTrack').onchange=e=>{
  uiPrefs.track=+e.target.value
  score.refresh();now();savePrefs()
 }
 $('fxRange').oninput=e=>{
  const value=+e.target.value
  sound.enabled=!!value
  if(value)uiPrefs.effects=value
  $('fxValue').textContent=value+'%'
  settings('sync')
 }
 $('fxRange').onchange=()=>{sound.unlock();sound.play('select')}
 $('fontScale').value=uiPrefs.font
 $('fontScale').onchange=e=>{uiPrefs.font=+e.target.value;applyReading();savePrefs()}
 $('setMotion').value=uiPrefs.still?'still':lowMotion?'light':'full'
 $('setMotion').onchange=e=>{
  uiPrefs.still=e.target.value==='still'
  lowMotion=e.target.value!=='full'
  settings('sync')
 }
 $('focusToggle').onchange=focusStudy
}
function resetDisplay(){
 Object.assign(uiPrefs,{track:-1,effects:100,still:false,font:100,focus:false})
 sound.enabled=true
 lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
 score.refresh();score.setVolume(26);settings('sync');displaySettings()
}
