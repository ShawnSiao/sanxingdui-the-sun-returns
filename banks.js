import * as T from 'three'
import {instances,bend,width,gateX,access} from './land.js'
import {seeded} from './metal.js'
import {buildingTools} from './settlement.js'

function tuft(r,num,color){
  const p=[],rgb=[],idx=[]
  for(let i=0;i<num;i++){
    const a=r()*6.28,x=Math.cos(a),z=Math.sin(a),b=.018+r()*.23
    const tall=(.29+r()*.56)*(1.4-b*2.31)
    const reach=.17+r()*.35,w=.011+r()*.014,seed=p.length/3
    const tone=new T.Color(color).multiplyScalar(.56+r()*.55)
    for(let j=0;j<=4;j++){
      let t=j/4,s=b+t*t*reach
      const c=tone.clone().multiplyScalar(.28+t*.95)
      for(let side of [-1,1]){
        const q=side*w*(1-t*t)
        p.push(x*s-z*q,tall*(t*1.51-t*t*.51)-.063,z*s+x*q)
        rgb.push(c.r,c.g,c.b)
      }
      if(j){
        let k=seed+j*2
        idx.push(k-2,k,k-1,k-1,k,k+1)
      }
    }
  }
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx);g.computeVertexNormals()
  return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide}))
}
function panicles(r){
  // A seed spray emerges from the same bent stem as the alternate leaves.
  const p=[],c=[],idx=[]
  function ribbon(path,width,azimuth,tint){
    const start=p.length/3
    for(let k=0;k<path.length;k++){
      const [x,y,z]=path[k],d=width[k],tone=tint.clone().multiplyScalar(.61+.49*k/path.length)
      for(const sign of [-1,1]){
        p.push(x+sign*d*Math.cos(azimuth),y,z+sign*d*Math.sin(azimuth))
        c.push(tone.r,tone.g,tone.b)
      }
      const v=start+2*k
      if(k)idx.push(v-2,v,v-1,v-1,v,v+1)
    }
  }
  for(let k=0;k<6;k++){
    const a=r()*6.28,height=.84+.58*r(),x=Math.cos(a),z=Math.sin(a)
    const at=t=>[x*(.102+.17*t*t)+.116*t*t,t*height-.1,z*(.074+.17*t*t)]
    const leaf=new T.Color(k%2?0x889749:0x797836)
    ribbon([at(0),at(.49),at(.78),at(1)],[.013,.009,.006,.005],a+.7,leaf)
    for(let m=0;m<4;m++){
      const b=a+m*2.394,dx=Math.cos(b),dz=Math.sin(b),base=at(.28+.14*m)
      const pts=[[0,0],[.12,.19],[.28,.23],[.39,.17]].map(([t,v])=>[
        base[0]+dx*t,base[1]+v,base[2]+dz*t])
      ribbon(pts,[.009,.02,.015,.001],b+1.57,leaf)
    }
    const seed=new T.Color(k%3?0xc3a36a:0xe0c991)
    for(const axis of [a,a+1.57])ribbon([at(.91),at(.98),at(1.07),at(1.12)],[.006,.027,.022,.001],axis,seed)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setIndex(idx);g.computeVertexNormals()
  return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
}
export function bankPlanting(root,M,ground){
  const r=seeded(818),rocks=[],reeds=[],meadow=[],cobbles=[],spikes=[],banks=[],gravel=[]
  for(let i=0;i<4990;i++){
    let x=gateX+(r()-.5)*158,z=bend(x)+(i%2?1:-1)*(width(x)+r()*5.76-.64)
    if(Math.abs(x-gateX)<4.49||z>bend(x)&&x> -132&&x< -118)continue
    const y=ground(x,z)
    if(y< -1.77)continue
    if(i%4===0){
      const s=.07+r()**3*.73
      rocks.push([x,y-.21*s,z,r()*6.28,s,s*(.38+r()*.51),s*.76,new T.Color().setScalar(.49+r()*.71)])
    }else if(y> -1.42){
      let s=(.29+r()*.96)*(.8+.32*Math.sin(x*.96+z*.37))
      const tint=new T.Color().setRGB(.71+r()*.6,.72+r()*.44,.62+r()*.37)
      reeds.push([x,y-.02,z,r()*6.28,s,s*(.58+r()*.73),s,tint])
      if(i%7===0)spikes.push([x,y-.021,z,r()*6.28,s,s*(.93+r()*.29),s,tint])
    }
  }
  for(let i=0;i<13050;i++){
    const z=r()*81-13,x=(i%2?-1:1)*(5+r()**1.5*38)
    if((z<16&&Math.abs(x)<25)||Math.abs(z-25)<5.1||Math.abs(z-40)<3.3)continue
    let s=.41+Math.pow(r(),3)*.79
    if(Math.abs(x)<6.45||r()<.15){
      if(i%3===0)cobbles.push([x,-.022,z,r()*6.28,.069*s,.054*s,.043*s])
    }else meadow.push([x,-.04,z,r()*6.28,.6*s,s*(.14+.32*r()),.62*s])
  }
  for(let i=0;i<2850;i++){
    const x=(r()-.5)*670,s=i%2?1:-1
    const z=bend(x)+s*(width(x)+.71+3.71*r())
    if(access(x,z,1.36)||s===1&&x> -133&&x< -116)continue
    const y=ground(x,z),size=(r()**2+.27)*(.79+.29*Math.sin(x+z*.57))
    if(y< -1.56)continue
    const c=new T.Color().setScalar(.49+r()*.75)
    if(i%4===0)banks.push([x,y-.072,z,6*r(),size,size*.72,size*.84,c])
    else if(y> -1.37&&Math.abs(x-gateX)>78)meadow.push([x,y-.046,z,r()*6.28,size*1.9,size*1.4,size*2.1,c])
  }
  // Deposited pebbles and patches of short sedge, away from the footing.
  for(let i=0;i<4100;i++){
    const x=gateX+(r()-.5)*86,s=i%2?1:-1,z=bend(x)+s*(width(x)+1.21+3.4*r()**2)
    if(access(x,z,.72)||x> -132&&x< -116&&s===1)continue
    const y=ground(x,z),size=.033+.156*r()**3
    gravel.push([x,y-.012,z,r()*6.28,size*1.29,size*.78,size,new T.Color().setScalar(.36+r()*.95)])
  }
  // Debris comes to rest on the inside of a bend. Follow the slope at
  // every fork, so that the thicker wood sits half embedded in the silt.
  const {builder}=buildingTools(M),snags=builder('岸滩枯枝')
  for(let i=0;i<57;i++){
    const x=gateX+(r()-.5)*132,s=i%2?1:-1
    if(Math.abs(x-gateX)<6||s>0&&x> -134&&x< -115)continue
    const z=bend(x)+s*(width(x)+1.32+r()*1.87)
    const along=(t,offset=0)=>{
      const X=x+t,Z=z+bend(X)-bend(x)+offset
      return [X,ground(X,Z)+.011,Z]
    }
    const a=along(0),b=along(.24,.067),c=along(.51+r()*.31,.083)
    const stem=.041+r()*.089
    snags.beam(M.timber,a,b,stem,stem,6)
    snags.beam(M.timber,b,c,stem*.81,stem*.67,6)
    snags.beam(M.wood,b,along(.46,-.18),stem*.34,stem*.42,5)
  }
  root.add(snags.finish())
  for(let i=0;i<71;i++){
    const s=i%2?1:-1,x=gateX+(r()-.5)*137
    if(Math.abs(x-gateX)<6||s>0&&x> -134&&x< -115)continue
    const damp=r()<.66,z=bend(x)+s*(width(x)+(damp?1.74:3.44)+r()*.93)
    for(let j=0;j<29;j++){
      const X=x+(r()-.5)*2.84,Z=z+s*(r()-.5)*1.18,Y=ground(X,Z)
      if(Y< -1.65)continue
      const f=(.37+r()*.49)*(1.06-.71*Math.abs(x-X)/1.44)
      const tint=new T.Color().setRGB(.72+r()*.31,damp?.79+r()*.49:.71+r()*.33,.51+r()*.42)
      if(j<18){
        const size=f*(.082+r()**3*.49)
        rocks.push([X,Y-.169*size,Z,r()*6.28,size,size*(.48+r()*.39),size*.78,tint])
      }else{
        const stand=[X,Y-.061,Z,r()*6.28,f,f*(.57+r()*.74),f,tint]
        ;(damp&&j%3===0?spikes:reeds).push(stand)
      }
    }
  }
  // Water-darkened rock with a thin tidemark and patches of moss above it.
  const stone=M.stone.clone()
  stone.customProgramCacheKey=()=>'riparian-stone'
  stone.onBeforeCompile=shader=>{
    M.stone.onBeforeCompile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 film=texture2D(patina,wpos.xz*.59+vec2(.22,.33)*wpos.y).ra;
      float line=wpos.y+1.18+.063*(film.r-.5);
      float moss=smoothstep(.49,.79,film.g)*smoothstep(.12,.51,line);
      diffuseColor.rgb*=mix(vec3(.87,.81,.74),vec3(.34,.54,.23),moss);
      diffuseColor.rgb*=.43+.61*smoothstep(.046,.34,line)+.17*exp(-abs(line-.19)*44.);
    `)
  }
  const rg=new T.IcosahedronGeometry(1,2),at=rg.attributes.position
  for(let i=0;i<at.count;i++){
    let x=at.getX(i),y=at.getY(i),z=at.getZ(i)
    const d=1.+.13*Math.sin(5*x+3*z+5*y)+.11*Math.cos(4*z-3*y)
    at.setXYZ(i,x*d,y*d,z*d)
  }
  rg.computeVertexNormals()
  const n=rg.attributes.normal
  for(let i=0;i<at.count;i++)n.setXYZ(i,.35*n.getX(i)+.65*at.getX(i),.35*n.getY(i)+.65*at.getY(i),.35*n.getZ(i)+.65*at.getZ(i))
  instances(root,new T.Mesh(rg,stone),rocks)
  instances(root,new T.Mesh(new T.IcosahedronGeometry(1,1),stone),banks,false)
  instances(root,new T.Mesh(new T.IcosahedronGeometry(1,0),stone),gravel,false)
  instances(root,panicles(r),spikes)
  instances(root,new T.Mesh(new T.IcosahedronGeometry(1,0),M.stone),cobbles)
  instances(root,tuft(r,18,0x777333),reeds)
  instances(root,tuft(r,10,0x6a713b),meadow,false)
}
