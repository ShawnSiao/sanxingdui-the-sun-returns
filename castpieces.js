import * as T from 'three'
import {combine,V} from './metal.js'
import {makeMask} from './mask.js'
import {makeTree} from './tree.js'

// Bench, seen from +Z. The clay core, wooden cradles and runner stubs
// illustrate a possible assembly sequence. All coordinates here are metres.
export function castpieces(M){
  const root=new T.Group()
  const fresh={bronze:M.alloy,lip:M.gold,dark:M.dark,jade:M.lip}
  function part(m,g,x,y,z){
    const obj=new T.Mesh(g,m)
    obj.position.set(x,y,z)
    root.add(obj)
    return obj
  }
  const board=(m,x,y,z,w,h,d)=>part(m,new T.BoxGeometry(w,h,d),x,y,z)
  const lathe=(m,x,y,z,p)=>part(m,new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),40),x,y,z)
  const fillet=(m,p,r)=>part(m,new T.TubeGeometry(new T.CatmullRomCurve3(p),p.length*2,r,7),0,0,0)
  const ferrule=(m,x,y,z,r,w)=>part(m,new T.TorusGeometry(r,w,8,38),x,y,z).rotation.x=Math.PI/2

  // Leave a thin raised mould line following each cheek. Sample the actual
  // surface grid, including its casting irregularities, to keep the seam seated.
  const mask=makeMask(fresh)
  mask.scale.setScalar(.302)
  mask.position.set(-.664,0,.004)
  const stock=new T.Box3().setFromObject(mask,true)
  mask.position.y=.033-stock.min.y
  root.add(mask)
  mask.updateMatrixWorld(true)
  const skin=mask.getObjectByName('面壳').geometry
  const uv=skin.attributes.uv,positions=skin.attributes.position
  const stride=Math.round(1/uv.getX(1))+1
  for(const s of [-1,1]){
    const k=Math.round((.5+.348*s)*(stride-1)),seam=[]
    for(let i=k;i<positions.count;i+=stride){
      seam.push(mask.localToWorld(V().fromBufferAttribute(positions,i)))
    }
    fillet(M.lip,seam,.0023)
    const from=seam.at(-1)
    fillet(M.alloy,[from.clone().add(V(0,-.011,0)),from,from.clone().add(V(.012*s,.019,-.005))],.006)
    const x=mask.position.x+s*.193
    board(M.timber,x,.017,0,.102,.034,.772)
    board(M.wood,x,.052,.329,.096,.038,.055)
    board(M.wood,x,.082,-.352,.091,.129,.059)
  }
  board(M.timber,-.664,.017,0,.509,.034,.603)
  // Two open saddles carry the detached arch. A spigot protrudes below its
  // socket. The matching bird and collar stand separately in front of it.
  const {branch,finch}=makeTree(fresh,true)
  branch.scale.setScalar(.01)
  branch.position.set(.193,.137,-.114)
  root.add(branch)
  for(const [x,y] of [[.212,.124],[.846,.13]]){
    board(M.wood,x,.02,-.114,.213,.04,.351)
    board(M.timber,x,(.039+y)/2,-.114,.114,y-.039,.148)
    for(const s of [-1,1]){
      board(M.wood,x,y+.021,-.114+s*.058,.112,.048,.032)
    }
    board(M.rope,x,y-.027,-.114,.132,.016,.153)
  }
  board(M.timber,.534,.018,-.114,.514,.036,.118)
  for(let i=0;i<2;i++){
    const x=1.06+i*.175,z=-.127+i*.091
    lathe(i?M.lip:M.alloy,x,0,z,[[.046,0],[.059,0],[.062,.016],[.055,.031],[.05,.116],
      [.052,.14],[.047,.148],[.034,.148],[.037,.022],[.046,0]])
    for(const h of [.019,.11,.135])ferrule(M.lip,x,h,z,h<.04?.06:.051,.003)
    fillet(M.dark,[V(x,.015,z+.062),V(x,.065,z+.052),V(x,.145,z+.05)],.0017)
  }
  const birdX=.515,birdZ=.234
  finch.rotation.y=Math.PI
  finch.scale.setScalar(.0102)
  finch.position.set(birdX,.096,birdZ)
  root.add(finch)
  board(M.timber,birdX,.016,birdZ,.241,.032,.157)
  lathe(M.terra,birdX,.032,birdZ,[[0,0],[.057,0],[.054,.019],[.039,.035],[.035,.042],[0,.042]])
  lathe(M.alloy,birdX,.067,birdZ,[[.016,0],[.016,.028],[.013,.031],[0,.031]])
  ferrule(M.lip,birdX,.089,birdZ,.017,.0026)
  for(let j=0;j<3;j++){
    const x=.841+j*.162,z=.204+.069*Math.sin(j*4.22)
    ferrule(j===0?M.lip:M.alloy,x,.01,z,.054,.0097)
    ferrule(M.lip,x,.017,z,.052,.0032)
  }
  for(let j=0;j<3;j++){
    const x=.144+j*.044,z=.226
    board(j===1?M.terra:M.alloy,x,.011,z,.021,.022,.178-j*.019).rotation.y=.138+.114*Math.sin(j*3.83)
  }
  const result=combine(root)
  result.name='铸坊 · 脱范与合铸'
  for(const m of result.children)m.castShadow=m.receiveShadow=true
  return result
}
