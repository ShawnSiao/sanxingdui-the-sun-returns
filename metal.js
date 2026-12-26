import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const V=(...a)=>new T.Vector3(...a)
export function seeded(s=123){
  return () => ((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}
export function texture(){
  // Tileable octave noise in red, random grains in GB, a second field in alpha.
  const N=1024,r=seeded(),data=new Uint8Array(N*N*4)

  for(let layer of [0,3]){
    let sum=new Float32Array(N*N)
    for(let k=0;k<=7;k++){
      let n=8<<k,d=new Float32Array(n*n)
      for(let i=0;i<d.length;i++)d[i]=r()-.5
      for(let y=0;y<N;y++){
        let a=y*n/N,iy=a|0,b=(iy+1)%n*n; a-=iy;a=a*a*(3-2*a)
        for(let x=0;x<N;x++){
          let u=x*n/N,j=u|0,j2=(j+1)%n;u-=j;u=u*u*(3-2*u)
          sum[y*N+x]+=((1-a)*((1-u)*d[iy*n+j]+u*d[iy*n+j2])+a*((1-u)*d[b+j]+u*d[b+j2]))*Math.pow(layer===0?.68:.81,k)
        }
      }
    }
    for(let i=0;i<sum.length;i++)data[4*i+layer]=Math.max(0,Math.min(255,128+sum[i]*112))
  }
  for(let i=0;i<N*N;i++){data[i*4+1]=r()*256;data[i*4+2]=r()*256}
  const t=new T.DataTexture(data,N,N,T.RGBAFormat)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
export function combine(group){
  let byMat=new Map()
  group.updateMatrixWorld(true)
  group.traverse(m=>{
    if(!m.isMesh)return
    const g=m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    for(let k of Object.keys(g.attributes))if(!['position','normal'].includes(k))g.deleteAttribute(k)
    if(!g.attributes.normal)g.computeVertexNormals()
    g.clearGroups()
    g.applyMatrix4(m.matrixWorld)
    if(!byMat.has(m.material))byMat.set(m.material,[])
    byMat.get(m.material).push(g)
  })
  let out=new T.Group()
  out.userData=group.userData
  for(let [m,a] of byMat){const mesh=new T.Mesh(mergeGeometries(a),m);mesh.name=m.name;out.add(mesh)}
  return out
}
// Bindings form part of the removable tusk, not of the bronze. Both toggles
// (including the view of the bare hands) therefore use the same geometry.
export function bindTusk(mesh,curve,M){
  const wraps=new T.Group()
  function mount(g,m,p,dir){
    const item=new T.Mesh(g,m)
    item.position.copy(p)
    item.quaternion.setFromUnitVectors(V(0,1,0),dir)
    wraps.add(item)
  }
  const lathe=p=>new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),40)
  mount(lathe([[0,-.0008],[.019,-.0017],[.033,-.003],[.05,-.0035],[.058,-.0027],[.062,0],[.061,.002]]),
    M.ivory,curve.getPoint(0),curve.getTangent(0))
  for(const [t,dir,inner] of [[.5,[-.47,.83,-.28],.039],[.25,[-.51,.64,.57],.05]]){
    const center=curve.getPoint(t),axis=V(...dir).normalize()
    mount(lathe([[inner,-.084],[.059,-.083],[.066,-.081],[.069,-.073],[.073,-.055],
      [.073,.054],[.069,.073],[.065,.081],[inner-.005,.083]]),M.rope,center,axis)
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const g=new T.TorusGeometry(.07-.0015*i,.0036,7,36).rotateX(Math.PI/2)
        mount(g,i===2?M.red:M.rope,center.clone().addScaledVector(axis,s*(.061+.0063*i)),axis)
      }
    }
  }
  mesh.add(combine(wraps))
  return mesh
}
export function makeWheel(M){
  let root=new T.Group()
  function part(g,m,x=0,y=0,z=0){
    let o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o);return o
  }
  function turned(points,m){
    const g=new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),144)
    g.rotateX(Math.PI/2)
    const pos=g.attributes.position
    // Core pin angled through the boss along the rising-sun sightline.
    // Blend it back into the dome so that its outer flange stays concentric.
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),d=.75*pos.getZ(i)*(1-T.MathUtils.smoothstep(Math.hypot(x,y),.08,.35))
      pos.setXY(i,x-.152*d,y-.098*d)
    }
    g.computeVertexNormals()
    part(g,m)
  }
  const rim=new T.Shape()
  rim.absarc(0,0,1.38,0,Math.PI*2,false)
  const hole=(x,y,r)=>{let h=new T.Path();h.absarc(x,y,r,0,Math.PI*2,true);rim.holes.push(h)}
  hole(0,0,1.173)
  // A cast boss with a hollow back and a true central aperture. The raised
  // face looks out over the rear slope, towards the camera at alignment.
  turned([[.044,.242],[.111,.224],[.18,.199],[.263,.148],[.308,.086],[.351,-.056],
    [.369,-.069],[.474,-.069],[.489,-.056],[.489,.053],[.483,.065],[.457,.073],
    [.44,.096],[.408,.097],[.395,.12],[.379,.156],[.342,.206],[.298,.253],
    [.239,.293],[.177,.321],[.098,.339],[.057,.342],[.044,.329],[.04,.299],[.044,.242]],M.bronze)
  const band=(m,r,d,z)=>part(new T.TorusGeometry(r,d,9,144),m,0,0,z)
  for(const side of [-1,1]){
    for(const [r,d,z,m] of [[1.195,.018,.072,M.lip],[1.22,.009,.069,M.dark],
      [1.335,.008,.07,M.jade],[1.363,.019,.069,M.bronze],[.479,.015,.064,M.lip]]){
      band(m,r,d,z*side)
    }
  }
  band(M.lip,.422,.017,.096)
  band(M.jade,.39,.011,.132)
  part(new T.TorusGeometry(.088,.009,9,88),M.lip,-.0385,-.0249,.338)
  // Slightly cambered ribs. A narrow sunken field separates the high midrib
  // from two arrises. The foot and the tie at the rim spread into the casting.
  const sections=[[.435,.135,.053],[.503,.128,.056],[.564,.102,.042],
    [.821,.084,.032],[1.079,.076,.031],[1.136,.088,.042],[1.205,.122,.064]]
  const section=[[-1,-.03],[-1,.008],[-.91,.018],[-.77,.007],[-.25,.007],
    [-.12,.021],[0,.032],[.12,.021],[.25,.007],[.77,.007],[.91,.018],[1,.008],[1,-.03],[.88,-.053],[0,-.064],[-.88,-.053]]
  const pos=[],ix=[]
  for(let j=0;j<sections.length;j++){
    const [y,width,rise]=sections[j]
    for(let k=0;k<section.length;k++){
      const [u,z]=section[k],i=pos.length/3,n=section.length,l=i+1-(k===n-1?n:0)
      pos.push(u*width,y,z+(z>0?rise:0))
      if(j)ix.push(i-n,l-n,l,i-n,l,i)
    }
  }
  const blade=new T.BufferGeometry()
  blade.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  blade.setIndex(ix);blade.computeVertexNormals()
  for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5
    part(blade,M.bronze).rotation.z=a
    const x=-1.279*Math.sin(a),y=1.279*Math.cos(a)
    hole(x,y,.035)
    for(const s of [-1,1]){
      part(new T.TorusGeometry(.043,.009,8,28),M.lip,x,y,s*.072)
      part(new T.TorusGeometry(.054,.005,6,28),M.jade,x,y,s*.067)
      const pts=sections.slice(1).map(([y,w,d])=>V(w*.905*s,y,d+.017))
      part(new T.TubeGeometry(new T.CatmullRomCurve3(pts),18,.006,6),M.lip).rotation.z=a
    }
  }
  part(new T.ExtrudeGeometry(rim,{curveSegments:80,depth:.106,bevelSize:.01,bevelThickness:.014,bevelSegments:3}),M.bronze,0,0,-.053)
  root.rotation.y=Math.PI
  root.scale.z=.75
  return root
}
