import * as T from 'three'
import {seeded} from './metal.js'

// Recesses in the sand-cast skin and fine, discontinuous abrasion under
// raking light. Packed in RG (slope), B (pit), A (rubbed high spot).
export function copperGrain(){
  const n=1024,rand=seeded(7903)
  const height=new Float32Array(n*n),rub=new Float32Array(n*n)
  const idx=(x,y)=>(x&1023)+((y&1023)<<10)
  for(let k=0;k<height.length;k++)height[k]=(rand()+rand()-1)*.031
  // Small overlapping planishing marks move the reflections before the
  // grain resolves. Keep the centre shallow, with a compressed perimeter.
  for(let k=0;k<1880;k++){
    const x=rand()*n,y=rand()*n,r=4+rand()**2*24,d=rand()*.105
    const sy=.48+rand()*.77
    for(let i=Math.floor(x-r);i<=x+r;i++)for(let j=Math.floor(y-r*sy);j<=y+r*sy;j++){
      const u=((x-i)**2+((y-j)/sy)**2)/(r*r)
      if(u<1)height[idx(i,j)]+=d*(1-u)*(1-u)*(1.54*u-.84)
    }
  }
  for(let k=0;k<19700;k++){
    const x=rand()*n,y=rand()*n,r=.74+rand()**5*3.54,depth=(.019+.165*rand())*Math.sqrt(r)
    const sy=.81+rand()*.48
    for(let i=Math.floor(x-r);i<=x+r;i++)for(let j=Math.floor(y-r*sy);j<=y+r*sy;j++){
      const u=((x-i)**2+((y-j)/sy)**2)/(r*r)
      if(u<1)height[idx(i,j)]+=depth*(u<.56?-1.6*(.56-u):.067*Math.sin((u-.56)*7))
    }
  }
  // A scraper leaves a few parallel interrupted lines in each pass.
  for(let k=0;k<263;k++){
    const ox=rand()*n,oy=rand()*n,dir=rand()<.55?rand()*.58:rand()*Math.PI
    const width=.036*(.48+rand()),curl=rand()*.013-.006
    const span=17+rand()**2*121
    const strokes=1+Math.floor(rand()*5)
    for(let j=0;j<strokes;j++){
    const a=dir+rand()*.024,w=width*(.61+rand()*.54),shift=j*(1+rand()*2.3)
    const x=ox-Math.sin(a)*shift,y=oy+Math.cos(a)*shift,length=span*(.72+rand()*.35)
    for(let i=0;i<length;i++){
      const px=(x+Math.cos(a+i*curl)*i)|0,py=(y+Math.sin(a+i*curl)*i)|0
      const m=Math.sin(Math.PI*i/length)*w
      if(rand()<.16)continue
      height[idx(px,py)]-=m
      rub[idx(px,py)]+=m*7
    }
    }
  }
  const data=new Uint8ClampedArray(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const o=idx(i,j),k=4*o
    data[k]=128+(height[idx(i+1,j)]-height[idx(i-1,j)])*258
    data[k+1]=128+(height[idx(i,j+1)]-height[idx(i,j-1)])*258
    data[k+2]=Math.max(0,-height[o]-.048)*995
    data[k+3]=rub[o]*403
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),n,n)
  map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true;map.needsUpdate=true
  return map
}

// Apply the build-time visibility integral after welding into material batches.
export function recesses(asset,group){
  const values=Uint8Array.from(atob(asset),ch=>ch.charCodeAt(0))
  let offset=0
  for(const mesh of group.children){
    const g=mesh.geometry,n=g.attributes.position.count
    g.setAttribute('shelter',new T.BufferAttribute(values.subarray(offset,offset+n),1,true))
    offset+=n
  }
  if(offset!==values.length)throw new Error('青铜器模型与阴影数据不匹配')
  return group
}
