import * as T from 'three'

// Typeset the final inscription once. Only the film camera sees this layer.
export function inscription(){
  const canvas=document.createElement('canvas')
  canvas.width=1536;canvas.height=576
  const ctx=canvas.getContext('2d')
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.shadowColor='rgba(0,0,0,.72)';ctx.shadowBlur=23
  const title=ctx.createLinearGradient(0,108,0,351)
  title.addColorStop(0,'#fffae9')
  title.addColorStop(1,'#e8cca3')
  ctx.fillStyle='#e0be89';ctx.font='46px Georgia,serif'
  ctx.fillText('S A N X I N G D U I     /     A N C I E N T   S H U',768,106)
  ctx.fillStyle=title;ctx.font='142px Georgia,serif'
  ctx.fillText('The Sun Returns',768,285)
  ctx.font='77px Shu,serif'
  Array.from('太阳归城').forEach((c,i)=>ctx.fillText(c,768+105*(i-1.5),403))
  ctx.fillStyle='#cfaa73';ctx.fillRect(406,378,106,2);ctx.fillRect(1024,378,106,2)
  ctx.font='italic 39px Georgia,serif';ctx.fillStyle='#efe5d2'
  ctx.fillText('An imagined day in Bronze Age China',768,510)
  const tex=new T.CanvasTexture(canvas)
  tex.generateMipmaps=true
  return tex
}
