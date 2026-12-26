import * as T from 'three'
import objects from './bronzes.json'

// One plate per shot. Compose only on a cut or language change. Live playback
// and the encoder share the same lettering, but have separate visibility.
export const catalogue = point => objects.find(item => item.point===point)

export function objectTitles(gl,sheet){
  const ctx=sheet.getContext('2d')
  const map=new T.CanvasTexture(sheet)
  const stage=new T.Scene(),cam=new T.Camera()
  const ink=new T.ShaderMaterial({
    uniforms:{label:{value:map},amount:{value:0}},depthTest:false,depthWrite:false,transparent:true,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;uniform float amount;uniform sampler2D label;void main(){vec4 c=texture2D(label,v);gl_FragColor=vec4(c.rgb,c.a*amount);}'
  })
  const plane=new T.Mesh(new T.PlaneGeometry(1,4/9),ink)
  plane.frustumCulled=false;stage.add(plane)
  let last=''
  function typeset(item,en){
    const {corner}=item, right=corner.endsWith('r'),sky=item.id==='wheel'
    const title=en?item.title:item.zh, body=en?item.role:item.meaning
    const c=ctx,x=right?850:110,d=right?-1:1
    c.setTransform(2,0,0,2,0,0)
    c.clearRect(0,0,960,240)
    c.save()
    c.translate(x,122)
    c.scale(1,.131)
    const shade=c.createRadialGradient(0,0,0,0,0,880)
    shade.addColorStop(0,'rgba(8,9,8,.68)')
    shade.addColorStop(.58,'rgba(9,10,9,.48)')
    shade.addColorStop(1,'rgba(12,11,9,0)')
    if(!sky){c.fillStyle=shade;c.fillRect(-960,-940,1920,1880)}
    c.restore()
    c.shadowColor=sky?'#fff1cc':'#080703';c.shadowBlur=9;c.shadowOffsetY=3
    c.textAlign=right?'right':'left';c.textBaseline='alphabetic'
    c.lineJoin='round';c.lineWidth=2.4;c.strokeStyle=sky?'rgba(255,248,221,.6)':'rgba(16,12,6,.63)'
    c.fillStyle=sky?'#925822':'#eac181'
    c.fillRect(x,68,d*58,3.2)
    c.font='45px Georgia,"Songti SC",SimSun,serif'
    c.fillStyle=sky?'#3c2719':'#ffebc2'
    c.strokeText(title,x,122,794);c.fillText(title,x,122,794)
    c.font='500 33px "Segoe UI","Microsoft YaHei",sans-serif'
    c.fillStyle=sky?'#322519':'#fffaf2'
    c.strokeText(body,x,169,805);c.fillText(body,x,169,805)
    map.needsUpdate=true
    plane.position.set(right?.5:-.5,corner[0]==='t'?.717:-.593,0)
    sheet.dataset.corner=corner
    sheet.dataset.ink=sky?'dark':'light'
    sheet.setAttribute('aria-label',title+'. '+body)
  }
  return (time,en,visible,bake=false)=>{
    const item=visible&&objects.find(o=>o.start<=time&&time<o.end)
    if(!bake)sheet.hidden=!item
    if(!item)return
    const key=item.id+en
    if(key!==last){typeset(item,en);last=key}
    const t=Math.min(1,(time-item.start)/.24,(item.end-time)/.21),opacity=t*t*(3-2*t)
    if(!bake){sheet.style.opacity=opacity;return}
    ink.uniforms.amount.value=opacity
    gl.autoClear=false;gl.render(stage,cam);gl.autoClear=true
  }
}
