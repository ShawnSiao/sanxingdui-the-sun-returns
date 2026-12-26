import * as T from 'three'
import fs from 'node:fs'
import esbuild from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
await esbuild.build({absWorkingDir:process.cwd(),entryPoints:['../people.js'],bundle:true,format:'esm',outfile:'audit-people.mjs'})
const {makePeople}=await import('./audit-people.mjs')
const {person,update}=makePeople({})
const V=(...v)=>new T.Vector3(...v)
const where=(o,name)=>o.getObjectByName(name)
const geo=o=>(o.isLOD?o.levels[0].object:o).geometry
const minY=(obj,mode='y')=>{
  const p=geo(obj).attributes.position,m=obj.matrixWorld.elements
  const mesh=obj.isLOD?obj.levels[0].object:obj,x=V()
  if(mesh.isSkinnedMesh)mesh.skeleton.update()
  let min=1e5
  for(let i=0;i<p.count;i++){
    if(mesh.isSkinnedMesh){
      x.fromBufferAttribute(p,i)
      mesh.applyBoneTransform(i,x).applyMatrix4(mesh.matrixWorld)
      // The artisan's thumb rests on the workstone beyond the jade
      // blank. Compare it to the stone in the finger check below.
      if(typeof mode==='number' && Math.abs(x.z/mode-.582)>.056)continue
      min=Math.min(min,x.y)
      continue
    }
    const h=m[1]*p.getX(i)+m[5]*p.getY(i)+m[9]*p.getZ(i)+m[13]
    if(mode==='y'){min=Math.min(h,min);continue}
    const z=m[2]*p.getX(i)+m[6]*p.getY(i)+m[10]*p.getZ(i)+m[14]
    const delta=h-.024-.242*(z/2.5)**4
    min=Math.min(min,delta)
  }
  return min
}
const feet=[-1,1],mStats={},at={}
const mm=(k,n,time,lower=false)=>{
 if(!Number.isFinite(n))throw Error(k+' nonfinite')
 if(mStats[k]==null||(lower?n<mStats[k]:n>mStats[k])){mStats[k]=n;at[k]=time}
}
const actors={}
for(const [role,id] of [['pour',78],['priest',77],['bearer',45],['artisan',42],['watch',40],['founder',128],['helper',125],['bow',79]])actors[role]=person(role,id)
const crew=Array.from({length:6},(_,i)=>{
 const row=person('paddler',32+i),boat=new T.Group()
 boat.add(row);row.position.set(0,.293,1.15)
 return {row,boat}
})
let state=6381
const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
for(let i=0;i<22;i++)rand()
const line=Array.from({length:14},(_,i)=>{
 const o=person('walk',81+i)
 rand();rand();o.scale.setScalar(.94+.09*rand())
 return {o,planted:[null,null]}
})
const loc=(object,name,...xyz)=>V(...xyz).applyMatrix4(where(object,name).matrixWorld)
const stats={frames:0,walkFrames:0}
for(let f=0;f<=128*24;f++){
  const t=f/24
  for(const [i,{boat}] of crew.entries()){
   const x=-147+[-17,4,15,28,43,55][i]+(t-10)*1.66
   const z=-123+19*Math.sin((x+125)*.013)+7*Math.sin((x-14)*.024)+[4,-4,4,-2,2,0][i]
   boat.position.set(x,-1.27+.047*Math.sin(t*2+i),z)
   boat.rotation.set(.027*Math.sin(t+i),-Math.PI/2+.22*Math.cos((x+125)*.013)+.156*Math.cos((x-14)*.024),.033*Math.sin(t*1.52+i))
  }
  update(t)
  for(const obj of Object.values(actors))obj.updateMatrixWorld()
  const {pour,priest,bearer,artisan,bow,founder,helper}=actors
  for(const s of feet){
   const dist=(name,actor,k,p,h)=>mm(name,loc(actor,k,...p).distanceTo(loc(actor,'hand'+s,...h)),t)
   dist('pour',pour,'bowl',[s*.109,-.099,-.195],[0,0,0])
   dist('priest',priest,'gift',[s*.098,.061+s*.006,-.035],[0,0,0])
   dist('bearer',bearer,'pole',[0,s===-1?1.253:1.018,0],[-s*.032,-.067,0])
   if(s>0){
      dist('artisan',artisan,'tool',[.077*Math.sin(.47),.09,-.077*Math.cos(.47)],[0,0,0])
      dist('founder',founder,'pestle',[0,.137,0],[-.032,-.067,0])
      dist('helper',helper,'rod',[0,1.17,0],[-.032,-.067,0])
   }
   if(f%14===0){
    mm('founder-hand-min',minY(where(founder,'hand-1'))-.75,t,true)
    mm('founder-tool-min',minY(where(founder,'pestle'))-.75,t,true)
    mm('bow-hand-min',minY(where(bow,'hand'+s)),t,true)
    mm('jade-clearance',minY(where(artisan,'tool'))-(.09945-.01)*artisan.children[0].scale.y,t,true)
    mm('palm-jade-clearance',minY(where(artisan,'hand-1'),artisan.children[0].scale.z)-(.09945-.01)*artisan.children[0].scale.y,t,true)
   }
  }
  for(const [i,{row,boat}] of crew.entries()){
   boat.updateMatrixWorld()
   for(const s of feet){
    const gp=loc(row,'oar'+s,0,-.32,0)
    mm('boat-hand',loc(row,'hand'+s,-s*.032,-.067,0).distanceTo(gp),t)
    if(t>113)mm('oar-clearance',loc(row,'oar'+s,0,1.684,0).y+1.23,t,true)
   }
   if(f===3072)console.log('pause',i,where(row,'head').rotation.y)
  }
  stats.frames++
  if(t>58)continue
  for(const [id,{o,planted}]of line.entries()){
    o.position.z=Math.min(t,56)
    o.updateMatrixWorld()
    let low=1e4
    for(const s of feet){
     const idx=s===1?1:0,foot=where(o,'foot'+s)
     const sole=minY(foot)
     low=Math.min(low,sole);mm('walk-floor-min',sole,t,true)
     const anchor=loc(o,'foot'+s,0,-.062,0)
     if(sole<.0000001){
      if(planted[idx])mm('walk-slide',anchor.distanceTo(planted[idx]),[t,id,s])
      planted[idx]=anchor
     }else planted[idx]=null
     if(t>=56.86)mm('walk-stop',Math.abs(sole),t)
    }
    mm('walk-floor-contact-gap',low,t)
  }
  stats.walkFrames++
}
for(const [k,o] of Object.entries(actors)){
 for(const s of feet){
   mm(k+'-foot-min',minY(where(o,'foot'+s)),0,true)
 }
}
for(const {boat,row} of crew){
 boat.rotation.set(0,0,0);boat.position.set(0,0,0);boat.updateMatrixWorld()
 for(const s of feet)mm('boat-foot-hull-gap',minY(where(row,'foot'+s),'hull'),0,true)
}
// At the forming bench the final points must land on one of the three
// pieces of the mould, including the bevel at a joint. At the jade bench
// digits 1-4 rest on the blank and the thumb leans on the base stone.
for(const actor of [actors.artisan,actors.founder]){
  const o=where(actor,'hand-1'),mesh=o.levels[0].object,grid=geo(o).userData.armAxis,n=grid.cols*(grid.fore+grid.len+1)
  mesh.skeleton.update()
  const jade=actor===actors.artisan
  const dst=jade?where(actor,'blank'):actor,matrix=dst.matrixWorld.clone().invert().multiply(mesh.matrixWorld),pos=mesh.geometry.attributes.position
  for(let k=0;k<5;k++){
    let closest=1,xyz
    for(let j=n+(pos.count-n)/5*k;j<n+(pos.count-n)/5*(k+1);j++){
      const x=V().fromBufferAttribute(pos,j);mesh.applyBoneTransform(j,x);x.applyMatrix4(matrix)
      const dx=Math.max(0,Math.min(...[-.169,0,.169].map(c=>Math.abs(x.x-c)))-.075)
      const dz=Math.max(0,Math.abs(x.z-.54)-.161)
      const gap=jade?x.y-(k===4?.088:.09945):Math.hypot(dx,dz,x.y-.741)-.009
      if(gap<closest){closest=gap;xyz=x.toArray().map(v=>Math.round(v*100000)/100)}
    }
    mm(actor.name+'-pad-'+k,closest,xyz)
    if(closest<-.0003||closest>.001)throw Error(actor.name+' fingertip '+k+' gap '+closest)
  }
}
for(const k of ['founder-hand-min','founder-tool-min','jade-clearance']){
 if(mStats[k]<-.0001||mStats[k]>.0004)throw Error(k+' gap '+mStats[k])
}
console.log(stats);console.log(mStats);console.log(at)
for(const k of ['walk-slide','walk-stop','walk-floor-contact-gap','boat-hand','pour','priest','bearer','artisan','founder','helper']){
 if(mStats[k]>1e-6)throw Error(k)
}
if(mStats['walk-floor-min']<-.00001||mStats['bow-hand-min']<-.001||mStats['palm-jade-clearance']<-.001)throw Error('adjust')
fs.writeFileSync('audit.json',JSON.stringify({stats,mStats,at},null,2))
