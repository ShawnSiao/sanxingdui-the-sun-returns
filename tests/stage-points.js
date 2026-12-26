import {standards} from './standards.js'
import {castingCourt} from './kiln.js'
import {landscape,put} from './land.js'
import {landing} from './landing.js'
import {settlement} from './settlement.js'
import {makeSanctuary} from './sanctuary.js'
import {workshop} from './workshop.js'
import {procession} from './world.js'
import {braziers} from './brazier.js'
import {flight} from './flight.js'

import * as T from 'three'
const v=(...p)=>new T.Vector3(...p)
const ctx=new Proxy({},{get:()=>()=>ctx})
globalThis.document={createElement(){return {getContext(){return ctx}}}}
const M=new Proxy({},{get(m,k){return m[k]??=new T.MeshBasicMaterial({name:k,side:T.DoubleSide})}})
const U=new Proxy({},{get(m,k){return m[k]??={value:0}}})
const root=new T.Scene(),town=landscape(root,M,U,settlement(M))
const temple=put(root,new T.Group()),shop=put(root,workshop(M),68,0,-249),hall=put(root,new T.Group(),-68,0,-267)
standards(root,M,U);put(root,castingCourt(M,U).root,86,-.014,-249)
root.add(makeSanctuary(M),landing(M),braziers(M,U))
root.updateMatrixWorld(true)
const boxes=[]
root.traverse(o=>{
 if(!o.isMesh||o.isReflector||o.material.isShaderMaterial||o.geometry.type==='PlaneGeometry'&&o.geometry.attributes.position.count<500)return
 const geo=o.geometry
 geo.computeBoundingBox()
 for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
  let m=new T.Matrix4()
  if(o.isInstancedMesh)o.getMatrixAt(i,m)
  m.premultiply(o.matrixWorld)
  const b=geo.boundingBox.clone().applyMatrix4(m)
  if(b.max.x< -175||b.min.x>175||b.max.z< -270||b.min.z>190||b.min.y>7)continue
  boxes.push([o,m,b])
 }
})
const cast=procession(M,town,root,temple,hall,shop,U);town.update(56);cast.update(56);root.updateMatrixWorld(true)
console.log('crowds',crowds.length,'retreating',crowds.filter(([,,,,,,,,p])=>p>0).length)
const points=crowds.map(([x,y,z,a,s,h,d])=>({x,y,z,a,s,h,d,role:'crowd'})),actors=[]
root.traverse(o=>{
 if(o.isGroup&&['founder','helper','watch','walk','priest','bow','pour','artisan','bearer','paddler'].includes(o.name)){
  const {x,y,z}=o.getWorldPosition(v())
  const p={x,y,z,a:o.rotation.y,s:o.scale.x,role:o.name,id:actors.length}
  actors.push({...p,mesh:o})
  if(o.name!=='paddler')points.push(p)
 }
})
// Trace every row for the whole march with a stride of 0.125 metres.
// Keep moving samples out of the pair test against the same actor.
for(const [x,y,z,a,s,h,d,c,p] of crowds)if(p)for(const e of [.25,.5,.75,1])points.push({x:x+e*p*Math.sin(a),y,z:z+e*p*Math.cos(a),role:'step',parent:[x,z]})
const trace=[],fixed=points.filter(p=>p.role!=='walk')
for(let f=0;f<56*8;f++){
 const t=f/8
 cast.update(t)
 root.updateMatrixWorld(true)
 for(const a of actors){
  if(a.role!=='walk')continue
  const {x,y,z}=a.mesh.getWorldPosition(v())
  trace.push({x,y,z,t,role:'walking'})
 }
}
const grid=new Map()
function bucket(x,z){return Math.floor(x/2)*2000+Math.floor(z/2)}
for(const p of [...points,...trace]){
 const key=bucket(p.x,p.z)
 if(!grid.has(key))grid.set(key,[])
 grid.get(key).push(p)
 p.min=Infinity;p.hit=-Infinity;p.obstacle='';p.samples=[]
 for(let j=0;j<=8;j++){
  const r=j?.165:0, a=j*Math.PI/4
  p.samples.push([p.x+r*Math.cos(a),p.z+r*Math.sin(a),-Infinity,''])
 }
}
let n=0,tri=0
const a=v(),b=v(),c=v()
for(const [o,m,bb] of boxes){
 const near=[]
 for(const [k,list] of grid){
  const p=list[0]
  if(p.x>=bb.min.x-2.3&&p.x<=bb.max.x+2.3&&p.z>=bb.min.z-2.3&&p.z<=bb.max.z+2.3)near.push(...list)
 }
 if(!near.length)continue
 const g=o.geometry,idx=g.index?.array,pos=g.attributes.position
 const end=idx?idx.length:pos.count
 const name=o.material.name||o.name||o.parent.name||o.geometry.type
 for(let i=0;i<end;i+=3){
  a.fromBufferAttribute(pos,idx?idx[i]:i).applyMatrix4(m)
  b.fromBufferAttribute(pos,idx?idx[i+1]:i+1).applyMatrix4(m)
  c.fromBufferAttribute(pos,idx?idx[i+2]:i+2).applyMatrix4(m)
  const xmin=Math.min(a.x,b.x,c.x)-.18,xmax=Math.max(a.x,b.x,c.x)+.18
  const zmin=Math.min(a.z,b.z,c.z)-.18,zmax=Math.max(a.z,b.z,c.z)+.18
  if(xmin>172||xmax< -172||zmin>190||zmax< -270||Math.min(a.y,b.y,c.y)>5.2)continue
  const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z,det=dx*ez-dz*ex
  if(Math.abs(det)<1e-11)continue
  tri++
  for(let X=Math.floor(xmin/2);X<=Math.floor(xmax/2);X++)for(let Z=Math.floor(zmin/2);Z<=Math.floor(zmax/2);Z++){
   const list=grid.get(X*2000+Z)
   if(!list)continue
   for(const p of list){
    if(p.x<xmin||p.x>xmax||p.z<zmin||p.z>zmax)continue
    for(const s of p.samples){
     const x=s[0]-a.x,z=s[1]-a.z, u=(x*ez-z*ex)/det,v=(dx*z-dz*x)/det
     if(u< -1e-5||v< -1e-5||u+v>1.00001)continue
     const y=a.y+(b.y-a.y)*u+(c.y-a.y)*v
     if(y<=p.y+1.82&&y>s[2]){s[2]=y;s[3]=name}
    }
   }
  }
 }
}
const contacts=[],sticks=[],overlaps=[]
for(const p of [...points,...trace]){
 const high=p.samples.reduce((a,b)=>a[2]>b[2]?a:b),y=p.y
 p.hit=high[2]-y;p.obstacle=high[3];p.min=Math.min(...p.samples.map(k=>k[2]))-y
 p.depth=p.samples[0][2]-y
 const tree=treeRoots.find(([x,,z,,s])=>(p.x-x)**2+(p.z-z)**2<(.39+s*.21)**2)
 if(tree)sticks.push({x:p.x,z:p.z})
 if(p.hit>.06||p.depth<-.042)contacts.push(p)
 for(const q of p.role==="walking"?fixed:points){
  if(q===p)break
  if(p.parent&&(p.parent[0]===(q.parent?.[0]??q.x)&&p.parent[1]===(q.parent?.[1]??q.z)))continue
  if(Math.hypot(q.x-p.x,q.z-p.z)<.59&&Math.abs(p.y-q.y)<1.5)overlaps.push([q.x,q.z,p.x,p.z])
 }
}
const stats={actors:actors.length,standingPositions:points.length,trace:trace.length,obstructions:contacts.length,overlaps:overlaps.length,trees:sticks.length}
console.log(stats)
if(contacts.length||overlaps.length||sticks.length||actors.length!==70||points.length<2000||trace.length!==7168){
 console.log(contacts.slice(0,15).map(p=>[p.x,p.y,p.z,p.role,p.hit,p.depth,p.obstacle]),overlaps.slice(0,4),sticks.slice(0,4))
 throw Error('Check the placements')
}
