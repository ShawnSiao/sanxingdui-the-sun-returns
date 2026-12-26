import {catalogue} from './insights.js'
import {readMaps} from './finish.js'
import {studio} from './light.js'
import {world} from './world.js'
import {flight,eyeIn,eyeOut,gripIn,gripCut} from './flight.js'
import {encodeFilm} from './export.js'
import {places,finds} from './places.js'
import {en,entry,language,tr} from './language.js'
import {aerial} from './sky.js'
import {Spherical} from 'three'
import {V} from './metal.js'

async function boot(){
const $=id=>document.getElementById(id),canvas=$('scene'),body=document.body
const icon=i=>'<svg><use href="#'+i+'"/></svg>'
language(en)
const [assets]=await Promise.all([readMaps(),document.fonts.load('96px Shu','太阳归城')])
const lens=studio(canvas,assets),city=world(lens)
const air=aerial({canvas,cam:lens.cam,draw})
air.labels()
const nav=document.querySelector('nav'),seek=$('seek'),dialog=$('dialog'),save=$('save')
let mode='home',t=0,playing=false,muted=false,ctx,track,start=0,raf=0,hide,controller,result
let site=0,point=0,orbit,initial,radius,base,tourTime=0
let action=null,performing=false
const visits=[
  [['晨雾',4.2],['城南',8.6],['暮色',120.8],['入夜',125.3],['民居',20.4]],
  [['桥头',10.12],['桥下',14.06],['河埠',17.77],['白鹭',14.93]],
  [['正殿',20.05],['庭院',23.83],['玉芯网格',26.36],['金杖',29.4],['廊下',21.2]],
  [['工棚',36.72],['磨玉',34.66],['牙璋',32.24],['玉工',36.13]],
  [['人群',44.51],['铜鸟首',49.46],['登台',54.04]],
  [['祭场',62.29],['海贝',58.67],['顶尊人像',67.7],['铜罍',62.34],['执玉人',64.83]],
  [['殿前',55.94],['金面铜首',72.3],['立人',82.54],['纵目',99.45]],
  [['龙',86.35],['树身',89.86],['枝头',94.24]],
  [['日轮',102.49],['南望',108.76],['传火',113.67],['全城',123.28]],
  [['铸场',37.17],['铜液',41.42],['合范',39.14]]
]
// Exact cuts for stepping off the moving camera into a free orbit.
const route=[0,1,2,3,9,4,5,6,7,8]
const cuts=[
  [0,0,0],[eyeIn,6,3],[eyeOut,0,0],[6.4,0,1],[10,1,0],[12.5,1,1],[14.32,1,3],[16.4,1,2],[18,2,0],[22,2,1],[25,2,2],[29,2,3],
  [32,3,2],[33.25,3,1],[35,3,3],[37,9,0],[38.5,9,2],[40.25,9,1],[43,4,0],[49,4,1],[53,4,2],[55,6,0],
  [56,5,1],[61,5,3],[63.5,5,4],[66,5,2],[70,6,1],[75,6,0],[79,6,2],[86,7,0],[88.75,7,1],
  [93.625,7,2],[96,6,3],[102,8,0],[105,8,1],[109,8,2],[116,8,3]
]
function draw(time,c=flight(time),step=-1){
  city.update(time,c)
  lens.paint(time,c,step)
}
function resize(){
  let w=innerWidth,h=innerHeight
  if(mode==='film'){
    w=Math.min(w,h*16/9);h=w*9/16
  }
  const s=Math.min(devicePixelRatio,(air.active?1440:mode==='film'?1536:1920)/w,1152/h)
  lens.resize(Math.round(s*w),Math.round(s*h))
}
function front(){
  const c=flight(3.45,true)
  c.aim.x-=innerWidth>innerHeight?55:10
  if(innerWidth<innerHeight)c.fov=61
  draw(3.45,c)
}
function show(){
  if(air.active)air.render()
  else if(mode==='tour')orbitView()
  else if(mode==='film')draw(t)
  else front()
}
function title(){
  pause();setMode('home');front()
}
function setMode(v){
  if(air.active)air.land()
  delete body.dataset.quiet
  clearTimeout(hide)
  body.dataset.mode=mode=v
  resize()
}
function awake(){
  delete body.dataset.quiet
  clearTimeout(hide)
  if(mode==='film'&&playing)hide=setTimeout(()=>{if(playing)body.dataset.quiet=''},1800)
}
const soundtracks={}
function music(id='music'){
  if(!soundtracks[id]){
    const bytes=Uint8Array.from(atob($(id).textContent),c=>c.charCodeAt(0))
    soundtracks[id]=new OfflineAudioContext(2,1,48000).decodeAudioData(bytes.buffer)
  }
  return soundtracks[id]
}
function stopSound(){if(track){track.stop();track.disconnect();track=null}}
function sync(){
  stopSound()
  start=ctx.currentTime-t
  if(!muted){
    track=ctx.createBufferSource();track.buffer=decoded;track.connect(ctx.destination);track.start(0,t)
  }
}
const lines=JSON.parse($('cues').textContent)
const chinese=[
  '从前，我想到三星堆，只会想起玻璃柜后的一张脸。',
  '后来我试着想象，曾仰望它的那座城。',
  '在河边，我数到了九只白鸟。',
  '三千年前，就在今天中国的四川。',
  '我循着石头的摩擦声走去，',
  '感到一股熔铜的热浪。',
  '接着，我听见了鼓声。人们纷纷退到两旁。',
  '我听见海贝落下，',
  '一枚接一枚，落进碗里。',
  '我一直在想，',
  '那双大手曾握过什么？',
  '后来，在高高的枝头，我又看到了它们。',
  '河边那九只鸟，',
  '如今铸成了青铜。',
  '我看着太阳滑下山去。',
  '火光一处处亮起，',
  '这座城把光还给了天。'
]
const aboveAction=time=>time>=56&&time<61.5
function captionAt(time){
  const i=lines.findIndex(([a,b])=>time>=a&&time<b)
  return i<0?'':(en?lines[i][2]:chinese[i])
}
function caption(){
  lens.titleAt(t,en,$('cc').getAttribute('aria-pressed')==='true')
  const sub=$('subtitle'),text=$('cc').getAttribute('aria-pressed')==='true'?captionAt(t):''
  sub.classList.toggle('above',aboveAction(t))
  if(sub.textContent!==text){sub.textContent=text;sub.hidden=!text}
}
$('cc').onclick=()=>{
  $('cc').setAttribute('aria-pressed',$('cc').getAttribute('aria-pressed')!=='true')
  caption()
}
function stamp(){
  caption()
  seek.value=t
  $('now').textContent=[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
}
function controls(){
  $('toggle').innerHTML=icon(playing?'pause':'play')
  $('toggle').setAttribute('aria-label',tr(playing?'暂停':'播放'))
  awake()
}
function pause(){
  if(performing){performing=false;replayButton()}
  playing=false;cancelAnimationFrame(raf);stopSound();controls()
}
let decoded
function loop(){
  if(!playing)return
  t=Math.min(128,ctx.currentTime-start);stamp()
  if(t>=128){pause();draw(125.92);return}
  draw(t);raf=requestAnimationFrame(loop)
}
async function play(from=t){
  if(!ctx)ctx=new AudioContext({sampleRate:48000})
  if(playing||performing)pause()
  if(mode!=='film')setMode('film')
  t=from>=127.96?0:from
  playing=true;controls()
  await ctx.resume()
  decoded=await music()
  if(!playing||mode!=='film')return
  sync();loop()
}
function toggle(){if(playing)pause();else play()}
$('home').onclick=title
$('playFilm').onclick=()=>play(0)
$('film').onclick=()=>play(mode==='tour'?tourTime:0)
$('toggle').onclick=toggle
$('sound').onclick=()=>{
  muted=!muted
  if(playing&&decoded)sync()
  $('sound').innerHTML=icon(muted?'mute':'vol')
  $('sound').setAttribute('aria-label',tr(muted?'打开声音':'静音'))
}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
seek.oninput=()=>{
  t=+seek.value;stamp()
  if(playing&&decoded)sync()
  if(!playing)draw(t)
}
canvas.onclick=()=>{if(mode==='film')toggle()}
body.onpointermove=awake
body.onfocusin=awake
function revealVisit(){
  if(mode!=='tour')return
  const nearest={block:'nearest',inline:'nearest'}
  nav.children[route.indexOf(site)].scrollIntoView(nearest)
  if(!air.active)$('angles').children[point].scrollIntoView(nearest)
}
window.onresize=()=>{if(!controller){resize();show();revealVisit()}}
function orbitView(){
  const pos=V().setFromSpherical(orbit).add(base.aim)
  const deck=site===1?-1.03:site===2&&point>=2?3.34:(site===5||site===6||site===7)?2.52:.15
  pos.y=Math.max(deck,pos.y)
  const view={...base,pos,dof:0,roll:0,visiting:true,weathering:+$('metalTime').value/100,emptyHands:isStanding()&&emptyHands}
  if(innerWidth<innerHeight)view.fov=Math.min(83,base.fov*1.55)
  else if(base.study&&(innerHeight<=550||innerWidth<1100))view.fov=inspecting?56:84
  draw(site===0?sunClock():tourTime,view)
  mapPins()
}
// Project the positions of the destinations into the moving aerial view.
const pins=[
  [1,-147,4,-128],
  [2,-68,16,-267],
  [3,68,7,-249],
  [9,86,5,-249],
  [4,0,1.8,89],
  [5,0,15,-8]
].map(([id,x,y,z])=>{
  const pin=document.createElement('button')
  const label=document.createElement('span')
  label.textContent=entry(places[id]).name
  pin.append(label)
  pin.onclick=()=>visit(id)
  $('pins').append(pin)
  return {anchor:V(x,y,z),pin,id,label}
})
function mapPins(){
  const active=[]
  const pad=en?66:49
  $('pins').hidden=site!==0||point===4||!$('notes').hidden
  if($('pins').hidden)return
  for(const {pin,anchor} of pins){
    const p=anchor.clone().project(lens.cam)
    const x=(p.x+1)*.5*innerWidth,y=(1-p.y)*.5*innerHeight
    pin.hidden=p.z>=1||p.z<=0||x<pad||x>innerWidth-pad||y<115||y>innerHeight*.749||
      active.some(([a,b])=>Math.abs(x-a)<pad*2&&Math.abs(y-b)<61)
    if(pin.hidden)continue
    active.push([x,y])
    pin.style.left=x+'px'
    pin.style.top=y+'px'
  }
}
// Scrub the whole city's light while the camera stays at the chosen angle.
// Allocate the last half of the travel to the brief transfer of fire.
const moments=[[0,0],[4,4.2],[24,40],[52,102],[72,113],[86,120.8],[100,125.3]]
function sunClock(){
  const slider=+$('sunTime').value
  const i=Math.max(1,moments.findIndex(m=>m[0]>=slider))
  const [a,m]=moments[i-1],[b,n]=moments[i]
  return m+(slider-a)/(b-a)*(n-m)
}
// Let the visitor hold a camera angle while the action plays out around it.
const episodes={
  '1.0':['行舟',10,13.9],'1.1':['过桥',11.74,15.6],'1.2':['划桨',14.1,17.96],'1.3':['惊飞',14.28,17.94],
  '9.0':['观铸',37,42.97],'9.1':['观铸',38.66,42.97],'9.2':['夯范',37,40.21],
  '3.3':['琢玉',32,36.96],'3.0':['琢玉',32,36.96],'3.1':['琢玉',32,36.96],
  '4.0':['入场',43,48.98],'4.2':['行礼',104,108.65],
  '5.1':['献贝',56,60.97],'5.0':['献贝',56,60.97],
  '8.1':['行礼',103,108.93],'8.2':['点火',105.42,119.85],'8.3':['点亮全城',105.42,125.3]
}
let inspecting=false
function isStanding(){return site===6&&point===2}
function replayButton(){
  const btn=$('reenact')
  if(isStanding()){
    btn.hidden=false
    btn.innerHTML=icon('compass')+tr(inspecting?'查看全身':'观察握孔')
    return
  }
  btn.hidden=!action
  if(!action)return
  btn.innerHTML=icon(performing?'pause':'play')+tr(performing?'暂停':action[0])
}
$('reenact').onclick=async()=>{
  if(isStanding()){
    inspecting=!inspecting
    base=standingView(inspecting)
    frameOrbit()
    replayButton()
    orbitView()
    return
  }
  if(performing){pause();return}
  if(!ctx)ctx=new AudioContext({sampleRate:48000})
  performing=true;replayButton()
  const clip=action
  await ctx.resume()
  decoded=await music('fieldmusic')
  if(mode!=='tour'||!performing||action!==clip)return
  t=tourTime>clip[1]&&tourTime<clip[2]&&actionPaused?tourTime:clip[1]
  actionPaused=true
  sync()
  function perform(){
    if(!performing)return
    tourTime=t=Math.min(clip[2],ctx.currentTime-start)
    orbitView()
    if(t>=clip[2]){pause();actionPaused=false;return}
    raf=requestAnimationFrame(perform)
  }
  perform()
}
let emptyHands=false,actionPaused=false
function gesture(v,redraw=true){
  emptyHands=v
  $('holds').setAttribute('aria-pressed',!v)
  $('empty').setAttribute('aria-pressed',v)
  if(redraw)orbitView()
}
$('holds').onclick=()=>gesture(false)
$('empty').onclick=()=>gesture(true)
$('sunTime').oninput=()=>{tourTime=sunClock();orbitView()}
$('metalTime').oninput=()=>orbitView()
function setStudy(){
  const metal=(site===2&&point===2)||(site===4&&point>0)||(site===5&&point!==4)||(site>=6&&site<=7)||(site===8&&point===0)
  $('experiment').hidden=site!==0&&!metal
  $('sunStudy').hidden=site!==0
  if(site===0){
    const i=Math.max(1,moments.findIndex(m=>m[1]>=tourTime))
    const [a,m]=moments[i-1],[b,n]=moments[i]
    $('sunTime').value=a+(tourTime-m)/(n-m)*(b-a)
  }
  action=episodes[site+'.'+point]
  actionPaused=false
  replayButton()
  $('metalStudy').hidden=!metal
  $('gesture').hidden=!isStanding()
  fieldNotes()
}
function fieldNotes(){
  const record=finds[site+'.'+point]||places[site]
  const info=entry(record)
  const label=catalogue(site+'.'+point)
  $('objectRole').hidden=!label
  if(label)$('objectRole').textContent=en?label.title+' · '+label.role:label.zh+'　'+label.meaning
  const metal=!$('metalStudy').hidden
  $('noteTitle').textContent=info.name
  $('fact').textContent=info.fact;$('story').textContent=info.story
  $('source').href=record.href;$('source').textContent=info.source+' ↗'
  $('evidence').hidden=!metal
  $('evidence').textContent=metal?tr('初铸与锈色用来比较不同表面在光下的变化。两种颜色均为艺术推演。'):''
  $('notes').scrollTop=0
}
// Allow room for the material and gesture controls above the crown.
function standingView(close=false){
  if(close)return {...flight(gripCut),study:true,fov:44}
  return {pos:V(3.64,4.22,8.18),aim:V(3.08,3.69,5.7),fov:74,span:13,ev:1.18,study:true}
}
function frameOrbit(){
  orbit=new Spherical().setFromVector3(base.pos.clone().sub(base.aim))
  initial=orbit.clone();radius=orbit.radius
}
function select(i,stopAt){
  if(performing)pause()
  point=i;tourTime=stopAt??visits[site][i][1]
  const standing=isStanding()
  inspecting=standing&&stopAt!==undefined&&stopAt>=gripIn
  setStudy()
  base=standing&&stopAt===undefined?standingView():flight(tourTime,stopAt===undefined&&point===0)
  if(standing)gesture(stopAt===undefined?false:!!base.emptyHands,false)
  if(stopAt===undefined&&point===4){
    if(site===0)base={pos:V(59,1.52,-21),aim:V(61,2.3,-31),fov:45,span:24,ev:1.12}
    if(site===2)base={pos:V(-49,5.2,-253),aim:V(-60,7.54,-261.3),fov:53,span:29,ev:1.17}
  }
  if(stopAt===undefined&&site===1&&point===3){base.pos.set(-137,.09,-126.3);base.aim.set(-124,.35,-128.18);base.fov=47}
  frameOrbit()
  Array.from($('angles').children).forEach((b,j)=>b.setAttribute('aria-current',i===j))
  revealVisit()
  orbitView()
}
function notes(open){
  $('notes').hidden=!open
  if(mode==='tour')mapPins()
  $('noteToggle').setAttribute('aria-expanded',open)
  $('noteToggle').textContent=tr('考古与想象')+' '+(open?'−':en?'+':'＋')
}
function visit(index,angle=0,stopAt){
  if(air.active){air.land();resize()}
  site=index
  const info=entry(places[index])
  Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-current',index===route[j]))
  $('label').textContent=info.name
  $('num').textContent=String(route.indexOf(index)+1).padStart(2,'0')
  $('angles').replaceChildren();$('angles').scrollLeft=0
  visits[site].forEach(([name],i)=>{
    const b=document.createElement('button')
    b.textContent=tr(name);b.onclick=()=>select(i)
    $('angles').append(b)
  })
  select(angle,stopAt)
}
route.forEach(i=>{
  const place=places[i]
  const b=document.createElement('button')
  b.textContent=entry(place).name;b.onclick=()=>visit(i)
  nav.append(b)
})
$('language').onclick=()=>{
  language(!en)
  caption()
  air.labels()
  controls()
  $('sound').setAttribute('aria-label',tr(muted?'打开声音':'静音'))
  for(const {id,label} of pins)label.textContent=entry(places[id]).name
  places.forEach((item,i)=>nav.children[route.indexOf(i)].textContent=entry(item).name)
  if(mode!=='tour')return
  $('label').textContent=entry(places[site]).name
  visits[site].forEach(([name],i)=>$('angles').children[i].textContent=tr(name))
  fieldNotes()
  notes(!$('notes').hidden)
  replayButton()
  revealVisit()
}
$('fly').onclick=()=>{
  if(air.active)air.land()
  else{
    pause()
    notes(false)
    air.launch(base.aim,site===0?sunClock():tourTime)
  }
  resize();show();revealVisit()
}
$('noteToggle').onclick=()=>notes($('notes').hidden)
$('closeNote').onclick=()=>notes(false)
$('explore').onclick=()=>{
  const stopAt=mode==='home'?undefined:Math.min(125.3,t)
  const [,index,angle]=cuts.findLast(([start])=>start<=(stopAt??0))
  pause();setMode('tour');notes(false);visit(index,angle,stopAt)
}
const drag=new Map()
const gap=()=>{let [a,b]=[...drag.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
function zoom(r){orbit.radius=clamp(r,radius*.51,radius*(radius<10?1.75:1.39))}
canvas.onpointerdown=e=>{
  if(mode!=='tour'||air.active)return
  canvas.setPointerCapture(e.pointerId);drag.set(e.pointerId,[e.clientX,e.clientY])
}
canvas.onpointermove=e=>{
  if(mode!=='tour'||air.active||!drag.has(e.pointerId))return
  const [x,y]=drag.get(e.pointerId),d=drag.size===2?gap():0
  drag.set(e.pointerId,[e.clientX,e.clientY])
  if(d)zoom(orbit.radius*d/Math.max(1,gap()))
  else{
    orbit.theta-=.0058*(e.clientX-x)
    orbit.phi=clamp(orbit.phi-.0048*(e.clientY-y),Math.max(.065,initial.phi-.69),Math.max(1.49,initial.phi+.09))
  }
  orbitView()
}
canvas.onlostpointercapture=e=>drag.delete(e.pointerId)
canvas.onwheel=e=>{if(mode==='tour'&&!air.active){e.preventDefault();zoom(orbit.radius*Math.exp(e.deltaY*.001));orbitView()}}
document.onkeydown=e=>{
  if(dialog.open||controller)return
  if(air.active){
    if(e.key==='Escape')$('fly').click()
    return
  }
  if(e.key==='Escape'){if(mode==='tour'&&!$('notes').hidden)notes(false);else title();return}
  if(e.code==='Space'&&!e.target.matches('button')){
    e.preventDefault();if(mode==='film')toggle();else play(0)
  }
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    let dir=e.key==='ArrowRight'?1:-1
    if(mode==='tour'&&e.target?.matches?.('input[type=range]'))return
    if(mode==='tour'){e.preventDefault();visit(route[(route.indexOf(site)+route.length+dir)%route.length])}
    if(mode==='film'){e.preventDefault();seek.value=clamp(t+5*dir,0,128);seek.oninput()}
  }
}

const progress=document.querySelector('progress'),status=$('status')
function reset(){
  result=null;progress.hidden=true
  status.textContent=tr($('quality').elements.res.value==='3840'?'4K 逐帧渲染需较多显存。请使用电脑，预留约 1 GB 空间，并保持页面打开。':'将整部影片与配乐保存到本机，导出时请保持页面打开。')
  save.textContent=tr('开始导出')
}
function download(){
  const a=document.createElement('a')
  a.download=(en?'Sanxingdui-The-Sun-Returns-':'三星堆·太阳归城-')+result.height+'p.'+result.ext
  a.href=URL.createObjectURL(result.blob);a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),90000)
}
$('export').onclick=()=>{if(air.active)$('fly').click();pause();reset();dialog.showModal()}
$('quality').onchange=reset
dialog.oncancel=e=>{if(controller){e.preventDefault();controller.abort()}}
$('dismiss').onclick=()=>controller?controller.abort():dialog.close()
save.onclick=async()=>{
  if(controller){controller.abort();return}
  if(result){download();return}
  const width=Number($('quality').elements.res.value),height=width*9/16
  controller=new AbortController()
  const {signal}=controller
  const started=performance.now()
  progress.hidden=false;save.textContent=tr('停止导出')
  document.querySelectorAll('#quality input').forEach(el=>el.disabled=true)
  const onProgress=n=>{
    progress.value=n
    const remaining=Math.ceil((performance.now()-started)*(1-n)/Math.max(n,.001)/60000)
    const eta=en?'About '+remaining+' min left':'约余 '+remaining+' 分钟'
    status.textContent=tr('正在渲染影片')+'　'+(n*100).toFixed(1)+'%　'+(n>.06&&remaining>1?eta:tr('请保持页面打开'))
  }
  try{
    onProgress(0)
    const audio=await music()
    lens.resize(width,height)
    function frame(time){
      if(width<1920)draw(time)
      else {
        // A shorter shutter on the two portraits keeps eyelids and
        // hair roots sharp when the wearer turns or draws breath.
        const shutter=(time>=35&&time<37)||(time>=63.5&&time<66)?264:144
        for(let i=0;i<3;i++)draw(time+i/shutter,undefined,i)
      }
      if($('annotate').checked)lens.titleAt(time,en,true,true)
      if($('burn').checked)lens.writeText(captionAt(time),aboveAction(time))
    }
    result=await encodeFilm({canvas,draw:frame,audio,onProgress,signal})
    result.height=height
    status.textContent=height+'p　'+result.ext.toUpperCase()+'　'+(result.blob.size/1048576).toFixed(1)+' MB　'+tr('已生成')
    save.textContent=tr('再次下载');download()
  }catch(e){
    reset()
    status.textContent=tr(signal.aborted?'已停止导出。':e.message)
  }finally{
    controller=null
    document.querySelectorAll('#quality input').forEach(el=>el.disabled=false)
    resize();show()
  }
}
// Shared links open a study in the same scene as the film.
const studies=new Map([
  ['hands',[6,2]],['mask',[6,3]],['birds',[7,2]],['fire',[8,3]]
])
const sharedView=studies.get(new URLSearchParams(location.search).get('view'))
if(sharedView){
  setMode('tour')
  notes(false)
  visit(...sharedView)
}else{
  resize();front()
}
body.removeAttribute('data-loading')
}
boot().catch(e=>{console.error(e);window.onerror(e.message)})
