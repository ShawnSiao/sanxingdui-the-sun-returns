import {V} from './metal.js'
import {tr} from './language.js'

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
// Start just before the first brazier catches, then follow the avenue.
const firstFlame=105.42
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyQ','KeyE'])

// The aerial camera never crosses an interior ceiling. Launch from a point
// above the current subject and keep the ground camera untouched for return.
export function aerial({canvas,cam,draw}){
  const $=id=>document.getElementById(id)
  const time=$('skyTime'),fire=$('skyFire'),hint=$('flightHint')
  const keys=new Set(),touch=new Map()
  const dest=V(),pos=V(),aim=V(),forward=V(),heading=V()
  let active=false,azimuth=0,pitch=0,yawTarget=0,pitchTarget=0
  let raf=0,last=0,ignition=0
  const floor=43,ceiling=365
  function limit(p){
    p.x=clamp(p.x,-324,324)
    p.z=clamp(p.z,-485,521)
    p.y=clamp(p.y,floor,ceiling)
  }
  function render(){
    const reach=clamp(pos.y/Math.max(.26,-Math.sin(pitch)),70,472)
    forward.set(Math.sin(azimuth)*Math.cos(pitch),Math.sin(pitch),-Math.cos(azimuth)*Math.cos(pitch))
    aim.copy(pos).addScaledVector(forward,reach)
    draw(+time.value,{pos,aim,fov:innerHeight>innerWidth?69:52,span:Math.min(480,reach*1.37),
      visiting:true,flying:true,weathering:+$('metalTime').value/100})
  }
  function move(side,ahead,rise){
    dest.x+=Math.cos(yawTarget)*side+Math.sin(yawTarget)*ahead
    dest.z+=Math.sin(yawTarget)*side-Math.cos(yawTarget)*ahead
    dest.y+=rise
    limit(dest)
  }
  function queue(){
    if(!active||raf)return
    raf=requestAnimationFrame(update)
  }
  function update(now){
    raf=0
    const dt=clamp((now-last)*.001,.001,.12)
    last=now
    const down=(a,b)=>Number(keys.has(a)||keys.has(b))
    const ahead=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')
    const side=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
    const rise=down('KeyE')-down('KeyQ')
    const stride=dt*(32+.41*pos.y)/Math.max(1,Math.hypot(ahead,side,rise))
    move(side*stride,ahead*stride,rise*stride*.78)
    // A critically damped input feel without tying motion to frame rate.
    const follow=1-Math.exp(-12*dt)
    pos.lerp(dest,follow)
    azimuth+=(yawTarget-azimuth)*follow
    pitch+=(pitchTarget-pitch)*follow
    if(ignition){
      time.value=firstFlame+(now-ignition)*.001
      if(+time.value>=+time.max)stopFire()
    }
    render()
    if(keys.size||ignition||pos.distanceToSquared(dest)>.0004||
      Math.abs(yawTarget-azimuth)+Math.abs(pitchTarget-pitch)>.0002)queue()
  }
  function launch(target,t){
    active=true
    document.body.dataset.flying=''
    cam.getWorldDirection(heading)
    yawTarget=azimuth=Math.atan2(heading.x,-heading.z)
    pos.copy(cam.position)
    if(pos.y<floor){
      pos.copy(target)
      pos.x-=Math.sin(azimuth)*72
      pos.z+=Math.cos(azimuth)*72
      pos.y=60
    }
    limit(pos)
    dest.copy(pos)
    pitch=pitchTarget=clamp(Math.atan2(target.y-pos.y,Math.hypot(target.x-pos.x,target.z-pos.z)),-1.47,-.26)
    time.value=t
    labels()
    last=performance.now()
  }
  function labels(){
    $('flyLabel').textContent=tr(active?'返回原处':'自由飞行')
    $('fly').setAttribute('aria-pressed',active)
    fire.textContent=tr(ignition?'暂停':'点亮全城')
    fire.setAttribute('aria-pressed',!!ignition)
  }
  function stopFire(){ignition=0;labels()}
  function release(){keys.clear();touch.clear()}
  function land(){
    active=false
    delete document.body.dataset.flying
    release();stopFire();cancelAnimationFrame(raf);raf=0
  }
  $('flightHelp').onclick=()=>{
    hint.hidden=!hint.hidden
    $('flightHelp').setAttribute('aria-expanded',!hint.hidden)
  }
  fire.onclick=()=>{
    if(ignition){stopFire();return}
    const t=+time.value
    ignition=performance.now()-((t>firstFlame&&t<125.25?t:firstFlame)-firstFlame)*1000
    labels();queue()
  }
  time.oninput=()=>{stopFire();queue()}
  window.addEventListener('blur',release)
  window.addEventListener('keydown',e=>{
    if(!active||!movement.has(e.code)||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.target===time&&e.code.startsWith('Arrow'))return
    e.preventDefault()
    if(!keys.size&&!raf)last=performance.now()
    keys.add(e.code);queue()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  canvas.addEventListener('wheel',e=>{
    if(!active)return
    e.preventDefault()
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
    move(0,0,dest.y*(Math.exp(clamp(delta*.00165,-.5,.5))-1));queue()
  },{passive:false})
  const pinch=()=>{
    const [a,b]=touch.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!active)return
    canvas.setPointerCapture(e.pointerId)
    touch.set(e.pointerId,{x:e.clientX,y:e.clientY})
  })
  canvas.addEventListener('pointermove',e=>{
    const point=touch.get(e.pointerId)
    if(!active||!point)return
    const old=touch.size===2?pinch():0
    const dx=e.clientX-point.x,dy=e.clientY-point.y
    point.x=e.clientX;point.y=e.clientY
    if(touch.size===1){
      yawTarget+=dx*.0042
      pitchTarget=clamp(pitchTarget-dy*.0035,-1.51,-.11)
    }else if(old){
      const scale=dest.y/Math.min(innerWidth,innerHeight)
      move(-dx*scale,dy*scale,dest.y*(old/pinch()-1))
    }
    queue()
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(event,e=>touch.delete(e.pointerId))
  return {get active(){return active},launch,land,render,labels}
}
