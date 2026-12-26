const esbuild=require("esbuild")
const result=esbuild.buildSync({stdin:{contents:`
import * as T from 'three'
import {settlement} from './settlement.js'
import {landing} from './landing.js'
import {bend,width} from './land.js'
const M=new Proxy({},{get(o,k){return o[k]??(o[k]=new T.MeshBasicMaterial({side:T.DoubleSide,name:k}))}})
const group=settlement(M).gate(),quay=landing(M)
function downward(group,start){
  group.updateMatrixWorld(true)
  const triangles=[]
  for(const mesh of group.children){
    const {geometry:g}=mesh,p=g.attributes.position
    for(let i=0;i<g.index.count;i+=3){
      const points=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,g.index.getX(i+j)))
      const [a,b,c]=points,dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z,D=dx*ez-ex*dz
      if(Math.abs(D)<.00000001)continue
      triangles.push([Math.min(...points.map(p=>p.x)),Math.max(...points.map(p=>p.x)),Math.min(...points.map(p=>p.z)),Math.max(...points.map(p=>p.z)),a,b,c,dx,dz,ex,ez,D,mesh.material.name])
    }
  }
  const cache=new Map()
  return (x,z,base=-50)=>{
    let h=base,mat="bare"
    const key=Math.floor(z*10)
    if(!cache.has(key))cache.set(key,triangles.filter(t=>t[2]<=(key+1)*.1&&t[3]>=key*.1))
    for(const [lo,hi,zlo,zhi,a,b,c,dx,dz,ex,ez,D,m] of cache.get(key)){
      if(x<lo||x>hi||z<zlo||z>zhi)continue
      const u=((x-a.x)*ez-(z-a.z)*ex)/D,v=((z-a.z)*dx-(x-a.x)*dz)/D
      if(u< -1e-7||v< -1e-7||u+v>1.0000001)continue
      const y=a.y+u*(b.y-a.y)+v*(c.y-a.y)
      if(y<=start&&y>h){h=y;mat=m}
    }
    return [h,mat]
  }
}
let deck=downward(group,7.5),dock=downward(quay,.66)
for(const z of [-1.28,0,1.28]){
  let steep=0,height=1.216,spots=[],bad=[]
  for(let i=0;i<=4200;i++){
    const x=i*.01-21,[h,mat]=deck(x,z,Math.abs(x)>15?1.216:-5)
    steep=Math.max(steep,Math.abs(h-height))
    if(Math.abs(h-height)>.185)bad.push([x,height,h,mat])
    if(Math.abs(h-height)>.15)spots.push(x)
    height=h
  }
  if(bad.length||spots.length!==48)throw Error("Bridge step count or rise")
  console.log("lane",z,"max step",steep,"drops",spots.length,"fails",bad.length,bad.slice(0,4))
}
for(const [x,y,z] of [[-128.088,-.47,-114.881],[-126.645,.09,-113.23],[-122.485,.09,-112.111],[-119.013,-.47,-113.876]]){
  for(const delta of [-.1,0,.1])if(Math.abs(dock(x+delta,z)[0]-y)>.005)throw Error('Dock support')
  console.log(x,y,z,dock(x,z),dock(x-.1,z),dock(x+.1,z))
}
const b=x=>bend(x)+width(x),angle=Math.atan((b(-123)-b(-125))/2),C=Math.cos(angle),S=Math.sin(angle)
console.log('gangway end',-124-2.11*C-6.17*S,b(-124)-2.11*S+6.17*C)
let clear=99,abutment=99,ground=99,quayside=99
for(let n=0;n<=128*24;n++)for(let j=0;j<6;j++){
  const t=n/24,drift=Math.max(0,t-108-j*.31),ease=Math.min(5,drift)
  const x=-147+[-17,4,15,28,43,55][j]+(t-10)*1.66-1.34*(ease*ease/10+Math.max(0,drift-5))
  const z=bend(x)+[3.69,-4,3.69,-2,2,0][j]
  for(const dz of [-2.1,2.1])for(const dx of [0,-1.5,-2.85]){
    const a=Math.atan(.247*Math.cos((x+125)*.013)+.168*Math.cos((x-14)*.024))
    const X=x+Math.cos(a)*dx-Math.sin(a)*dz,Z=z+Math.cos(a)*dz+Math.sin(a)*dx
    if(Math.abs(X+147)<3)abutment=Math.min(abutment,8.69-.31-Math.abs(Z-bend(-147)))
    const pierX=(X+124)*C+(Z-b(-124))*S,pierZ=-(X+124)*S+(Z-b(-124))*C
    if(Math.abs(pierX)<6.97)quayside=Math.min(quayside,-2.52-pierZ)
    ground=Math.min(ground,width(X)-Math.abs(Z-bend(X)))
  }
}
if(Math.min(ground,quayside,abutment)<=0)throw Error("Boat clearance")
console.log('Oar sweep minimum clearance (metres):', {abutment,quayside,ground})
`,resolveDir:require('path').resolve(__dirname,'..')},bundle:true,write:false,platform:'node',format:'cjs',nodePaths:[require("path").resolve(__dirname,"../node_modules")]})
require("fs").writeFileSync(require("path").join(__dirname,"check.out.cjs"),result.outputFiles[0].contents)
require("./check.out.cjs")
