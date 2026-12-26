import * as T from 'three'

// WebCodecs sees only the WebGL framebuffer. Render the same text used by
// the interactive player after shutter integration, once per encoded frame.
export function subtitlePass(gl){
  const sheet=document.createElement('canvas')
  sheet.width=3072;sheet.height=288
  const context=sheet.getContext('2d')
  const map=new T.CanvasTexture(sheet)
  map.generateMipmaps=true
  const pass=new T.Scene(),cam=new T.Camera()
  const material=new T.ShaderMaterial({
    uniforms:{ink:{value:map}},transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;uniform sampler2D ink;void main(){gl_FragColor=texture2D(ink,v);}'
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,1/3).translate(0,-.8,0),material)
  quad.frustumCulled=false;pass.add(quad)
  let previous=''
  function compose(text){
    const c=context
    c.clearRect(0,0,3072,288)
    c.font='600 69px "Segoe UI", "Microsoft YaHei", sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    const rows=text.split('\n')
    c.lineJoin='round';c.lineWidth=7
    c.strokeStyle='rgba(8,8,7,.82)';c.fillStyle='#fffaf1'
    rows.forEach((row,i)=>{
      const y=177-(rows.length-1-i)*85
      c.shadowColor='#000';c.shadowBlur=13;c.shadowOffsetY=5
      c.strokeText(row,1536,y,2612)
      c.shadowColor='transparent';c.fillText(row,1536,y,2612)
    })
    map.needsUpdate=true
  }
  return (text,above)=>{
    if(!text)return
    if(text!==previous){compose(text);previous=text}
    quad.position.y=above?1.659:0
    gl.autoClear=false;gl.render(pass,cam);gl.autoClear=true
  }
}
