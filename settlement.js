import * as T from 'three'
import {thatchSlope,ridgeCap,drape,rammedEarth} from './carpentry.js'
import {hallFittings} from './qingguanshan.js'
import {sheaves,weatherRoof} from './sheaves.js'
import {shelter} from './shelter.js'
import {homestead} from './homestead.js'

// Dimensions in metres. The remains at Qingguanshan define the footprint and
// longitudinal aisle. The superstructure, boats and bridge are artistic hypotheses.
export function buildingTools(M) {
  const {timber,wood,pale,red,black,gold,bronze,rush,thatch,clay,plaster,stone,linen,flag,rope}=M
  const V=(...p)=>new T.Vector3(...p), Y=V(0,1,0), pi=Math.PI, tau=2*pi
  const cube=new T.BoxGeometry(), cylinders=new Map()
  let seed
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}

  // Assemble local triangles directly into one buffer per material. Every shape
  // carries UVs and normals so it can also be used by an instanced neighbourhood.
  function builder(name, initialSeed=612) {
    seed=initialSeed
    const batches=new Map()
    function data(m){
      if(!batches.has(m))batches.set(m,{p:[],n:[],uv:[],index:[]})
      return batches.get(m)
    }
    function solid(m,g,x,y,z,sx=1,sy=1,sz=1,q=new T.Quaternion()){
      const dest=data(m), matrix=new T.Matrix4().compose(V(x,y,z),q,V(sx,sy,sz))
      const normals=new T.Matrix3().getNormalMatrix(matrix), pt=V()
      const {position,normal,uv}=g.attributes
      const start=dest.p.length/3
      const lumber=m===wood||m===timber||m===pale
      const upright=sy>=sx&&sy>=sz
      const offset=lumber?Math.sin(x*35+y*11+z*7)*1.45:0
      for(let k=0;k<position.count;k++){
        pt.fromBufferAttribute(position,k).applyMatrix4(matrix)
        dest.p.push(pt.x,pt.y,pt.z)
        pt.fromBufferAttribute(normal,k).applyMatrix3(normals).normalize()
        dest.n.push(pt.x,pt.y,pt.z)
        // Long grain follows the member even where it runs diagonally.
        // Use a separate cross section for the exposed end grain.
        if(lumber){
          const u=position.getX(k)*sx,v=position.getY(k)*sy,t=position.getZ(k)*sz
          if(g!==cube){
            if(Math.abs(normal.getY(k))>.97)dest.uv.push(offset+u,t)
            else dest.uv.push(offset+uv.getX(k)*pi*sx,v*.66)
          }else if(upright)dest.uv.push(offset+u+t,v*.66)
          else if(sx>sz)dest.uv.push(offset+v+t,u*.66)
          else dest.uv.push(offset+v+u,t*.66)
        }else dest.uv.push(uv.getX(k),uv.getY(k))
      }
      const indices=g.index?.array
      if(indices)for(let j=0;j<indices.length;j++)dest.index.push(start+indices[j])
      else for(let j=0;j<position.count;j++)dest.index.push(start+j)
    }
    function box(m,x,y,z,w,h,d,yaw=0){
      solid(m,cube,x,y,z,w,h,d,new T.Quaternion().setFromAxisAngle(Y,yaw))
    }
    function beam(m,p1,p2,w,d=w,round=0){
      const a=V(...p1), b=V(...p2),mid=a.clone().lerp(b,.5)
      if(round&&!cylinders.has(round))cylinders.set(round,new T.CylinderGeometry(.5,.5,1,round))
      const q=new T.Quaternion().setFromUnitVectors(Y,b.clone().sub(a).normalize())
      solid(m,round?cylinders.get(round):cube,mid.x,mid.y,mid.z,w,a.distanceTo(b),d,q)
    }
    function post(m,x,y,z,h,r,n=8){beam(m,[x,y,z],[x,y+h,z],2*r,2*r,n)}
    function face(m,a,b,c,d,both=false){
      const buf=data(m),norm=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize()
      const start=buf.p.length/3
      buf.p.push(...a,...b,...c)
      buf.uv.push(0,0,0,1,1,1)
      buf.index.push(start,start+1,start+2)
      if(d){
        buf.p.push(...d)
        buf.uv.push(1,0)
        buf.index.push(start,start+2,start+3)
      }
      for(let i=0;i<(d?4:3);i++)buf.n.push(norm.x,norm.y,norm.z)
      if(both)face(m,c,b,a,d)
    }
    function finish(){
      const out=new T.Group();out.name=name
      for(const [material,{p,n,uv,index}] of batches){
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute(p,3))
        g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        g.setIndex(index)
        const mesh=new T.Mesh(g,material)
        mesh.castShadow=mesh.receiveShadow=true
        out.add(mesh)
      }
      return out
    }
    return {solid,box,beam,post,face,finish}
  }

  // A splayed earth embankment or a thick hipped roof with a short ridge.
  function slope(B,m,x,y,z,w,d,h,topW,topD,cap=true){
    const corners=(a,b,H)=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>[x+i*a*.5,H,z+j*b*.5])
    const bottom=corners(w,d,y),top=corners(topW,topD,y+h)
    for(let k=0;k<4;k++){
      const j=(k+1)%4
      if(k%2&&topD===0)B.face(m,bottom[k],bottom[j],top[j])
      else B.face(m,bottom[k],bottom[j],top[j],top[k])
    }
    if(cap&&topD>0)B.face(m,...top)
  }
  // Four thick slopes with short overhanging ridge, and a darker underside.
  function roof(B,x,y,z,w,d,h,hip,detail=0,mat=rush){
    const half=d*.5,rw=w-2*hip,th=Math.min(.51,d*.071)
    for(const s of [-1,1]){
      thatchSlope(B,M,rnd,x,w,rw,z+s*half,z,y,y+h,th,detail,mat)
      const x0=x+s*w/2,x1=x+s*rw/2
      const peak=[x1,y+h,z]
      const front=[x0,y,z+half],back=[x0,y,z-half]
      B.face(mat,front,back,peak)
      B.face(thatch,front,[x0,y-th,z+half],[x0,y-th,z-half],back)
      if(detail){
        B.face(thatch,[x0,y-th,z+half],[x0,y-th,z-half],[x1,y+h-th,z])
        const strands=detail>1?d*18:d*3
        for(let k=0;k<strands;k++) {
          const q=k/strands,S=z-half+q*d
          const far=detail>1?(rnd()*.55+.08):.38
          B.face(k%3===0?thatch:mat,[x0,y,S],[x0+s*(.04+rnd()*.083),y-th*(1+rnd()*.4),S],[x0,y,S+.07])
          if(detail>1)B.face(rnd()<.62?mat:rope,[x0,y,S],[x0,y,S+.021],[x0-s*hip*far,y+h*far+.056,S+(z-S)*far])
        }
        B.beam(wood,[x0,y-th,z-half],[x0,y-th,z+half],.113,.13)
        if(detail>1){
          // Hip frames usually face the moving boat. Pack the visible end
          // in overlapping tapering courses, tied around two cane rails.
          const rungs=Math.max(3,Math.ceil(h/.51))
          const a0=(u,t,offset=0)=>[x0-s*hip*t+s*offset,y+h*t,z+u*half*(1-t)]
          const panel=(m,a,b,c,d)=>s>0?B.face(m,b,a,d,c):B.face(m,a,b,c,d)
          for(let j=0;j<rungs;j++){
            const v=j/rungs,t=(j+1)/rungs
            const count=Math.ceil(d*(1-v)/.349)
            for(let i=0;i<count;i++){
              const l=i*2/count-1,r=(i+1)*2/count-1
              const lip=.043+.036*rnd()
              const a=a0(l,v,lip),b=a0(r,v,lip),c=a0(r,t,.019),D=a0(l,t,.019)
              if(j===rungs-1)B.face(mat,s>0?b:a,s>0?a:b,c)
              else panel(mat,a,b,c,D)
              panel(thatch,a0(l,v,-.013),a0(r,v,-.013),b,a)
              const u=l+rnd()*(r-l)
              B.face(i%3?M.thatch:M.rope,a0(u,v-.037,lip+.024),a0(u+.019,v,lip+.019),a0(u,t,.019))
            }
            if(j%2===0)B.beam(rope,a0(-1,v,.096),a0(1,v,.096),.031)
          }
          for(let j=-3;j<=3;j++){
            const u=j*.264
            B.beam(wood,a0(u,0,.089),a0(u,1,.082),.053,.043,5)
          }
          for(const dir of [-1,1]){
            B.beam(timber,[x0,y-th*.43,z+dir*half],[x1,y+h+.012,z],.147,.147,8)
            B.beam(wood,[x1,y+h-.76,z+dir*.86],[x1,y+h+.507,z-dir*.54],.131,.131,9)
          }
        }
      }
    }
    ridgeCap(B,M,rnd,x,y+h,z,rw+.31,Math.min(.241,h*.07),detail)
  }
  function pot(B,m,x,y,z,r,n=20) {
    const profile=[[.44,0],[.54,.02],[.57,.102],[.78,.33],[.948,.731],[1,1.01],[.97,1.23],[.876,1.38],[.59,1.57],[.54,1.648],[.622,1.683],[.6,1.742],[.515,1.747],[.468,1.687],[.461,1.56],[.67,1.4],[.822,1.22],[.854,1.06],[.76,.53],[.4,.22],[0,.18]]
    const shape=new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),n)
    const stride=profile.length,indices=[]
    const p=shape.attributes.position
    for(let j=0;j<=n;j++){
      const a=j*Math.PI*2/n
      const irregular=.009*Math.sin(a*3+x)+.004*Math.sin(a*5+z)
      for(let i=0;i<stride;i++){
        const k=j*stride+i
        p.setXYZ(k,p.getX(k)*(1+irregular),p.getY(k)+(i>8&&i<16?irregular*.93:0),p.getZ(k)*(1+irregular))
        if(j===n||i===stride-1)continue
        indices.push(k,k+stride,k+1)
        if(i<stride-2)indices.push(k+stride+1,k+1,k+stride)
      }
    }
    shape.setIndex(indices)
    B.solid(m,shape,x,y,z,r,r,r)
  }
  function banner(B,x,y,z,s=1){
    const tone=Math.abs(x)>20?linen:red
    drape(B,M,x,y,z,1.14*s,3.26*s,tone,s*(.36+rnd()*.24),rnd()*7,s<1)
  }
  return {builder,roof,slope,pot,banner,rnd}
}

export function settlement(M) {
  const {builder,roof,slope,pot,banner,rnd}=buildingTools(M)
  const {timber,wood,pale,red,black,gold,bronze,rush,thatch,clay,plaster,stone,linen,flag,rope}=M
  const V=(...p)=>new T.Vector3(...p), pi=Math.PI, tau=2*pi
  function house(type=0,detail=false){
    const B=builder('古蜀民居',127+type*1231)
    const {box,beam,post,face,solid}=B
    // Five rectangular frames, two round granaries and an elongated house
    // on river piles. Porch depth, plinth and eave heights follow the frame.
    const plans=[
      [5.86,4.01,.99,2.41,2.23,1.28,plaster,rush,-.65],
      [5.31,4.58,.12,2.56,1.84,.31,clay,thatch,.44],
      [4.83,4.83,.7,2.09,2.32,0,rope,rush,0],
      [6.47,3.76,.28,2.67,2.02,.68,plaster,thatch,-1.31],
      [4.27,4.13,.28,2.19,2.06,1.66,clay,rush,.31],
      [3.77,3.77,1.31,1.65,1.67,0,wood,thatch,0],
      [6.71,3.38,1.48,2.23,1.57,.87,timber,rush,.97],
      [4.97,4.39,.21,2.46,2.53,2.02,plaster,rush,-.28]
    ]
    const [w,d,floor,h,rise,hip,skin,cover,dx]=plans[type]
    const raised=floor>.54,round=hip===0,y=floor+h,half=w/2,z=d/2
    const sgn=[-1,1], shade=cover===rush?thatch:rush
    if(round){
      const n=detail?26:12, e=half+.47
      solid(timber,new T.CylinderGeometry(half+.07,half+.02,.22,n),0,floor-.11,0)
      solid(skin,new T.CylinderGeometry(half*.977,half,h-.17,n,1,true),0,floor+(h-.19)/2,0)
      const layers=detail?5:2
      for(let i=0;i<layers;i++){
        const r=e*(1-i/layers),top=e*(1-(i+1)/layers),H=y+rise*i/layers
        solid(cover,new T.CylinderGeometry(top,r,rise/layers,n,1,true),0,H+rise/layers/2,0)
        solid(thatch,new T.CylinderGeometry(r,r+.019,i?.083:.33,n,1,true),0,H-(i?.041:.165),0)
      }
      post(thatch,0,y+rise-.137,0,.34,.153,7)
      for(let i=0;i<(detail?7:4);i++){
        const a=(i+.5)*tau/(detail?7:4)
        const X=(half-.12)*Math.sin(a),Z=(half-.12)*Math.cos(a)
        if(detail) post(timber,X,-.12,Z,floor+.29,.128,6)
        else box(timber,X,floor*.41,Z,.25,floor+.15,.25)
      }
      if(detail){
        for(let i=0;i<36;i++){
          const a=i*tau/36,s=Math.sin(a),c=Math.cos(a)
          post(i%4?wood:timber,(half-.021)*s,floor,(half-.021)*c,h-.2,i%4?.049:.098,6)
          if(i%3===0)beam(wood,[0,y+rise+.1,0],[e*s,y+.03,e*c],.052)
          for(let j=0;j<4;j++){
            const t=a+.044*j
            face(i%5?cover:shade,[e*Math.sin(t),y,e*Math.cos(t)],[(e+.04)*Math.sin(t),y-.28-.28*rnd(),(e+.04)*Math.cos(t)],
              [e*Math.sin(t+.054),y,e*Math.cos(t+.054)])
          }
        }
        for(const v of [.23,.39,1.18,h-.42]){
          const hoop=new T.TorusGeometry(half+.013,.033,4,26)
          solid(rope,hoop,0,floor+v,0,1,1,1,new T.Quaternion().setFromAxisAngle(V(1,0,0),pi/2))
        }
      }
    } else {
      if(raised){
        box(timber,0,floor-.124,.197,w+.434,.247,d+.886)
        for(const x of [half-.26,.1,-half+.26])for(const s of sgn) {
          box(timber,x,floor*.435,s*(z-.172),.23,floor+.13,.23)
        }
      } else slope(B,clay,0,-.31,0,w+.68,d+.73,floor+.31,w+.16,d+.15)
      // Uneven mud panels on stakes. Recess the front door between jambs.
      if(!detail) {
        slope(B,skin,0,floor,0,w,d,h-.15,w-.087,d-.062)
      } else {
        box(skin,0,floor+h*.45,-.132,w,h*.903,d-.27)
        for(const s of sgn) {
          const jamb=dx+s*.54
          box(skin,(jamb+s*half)*.5,floor+h*.45,z-.104,Math.abs(jamb-s*half),h*.90,.208)
          for(const x of [-half+.033,dx-.61,dx+.61,half-.033]) {
            post(timber,x,floor-.057,z*s,h-.046,.104,7)
          }
          if(s<0)for(const v of [.176,h-.47])box(wood,0,floor+v,s*z,w+.29,.11,.137)
          for(let i=0;i<5;i++){
            const Z=-z+.18+i*(d-.36)/4
            post(wood,s*half,floor-.029,Z,h-.11,.074,6)
          }
          if(raised){
            beam(wood,[s*(half-.26),.08,z-.172],[s*1.04,floor-.17,z-.172],.129)
            box(wood,s*(half-.196),floor-.204,.177,.134,.145,d+1.12)
          }
        }
        for(let i=0;i<10;i++)box(rope,half,.31+floor+i*.101,-.048,.108,.034,d-.197)
      }
      roof(B,0,y,0,w+1.07,d+1.16,rise,hip,detail?1:0,cover)
      sheaves(B,M,0,y,0,w+1.07,d+1.16,rise,hip,detail)
      // Ridge weights and tied hip timbers remain legible from the heights.
      const eave=half+.535,eaveZ=z+.58
      for(const s of sgn){
        box(timber,0,y-.296,s*(z+.074),w+.346,.229,.182)
        for(const k of sgn){
          const toe=[s*eave,y+.024,k*eaveZ],peak=[s*(eave-hip),y+rise+.016,0]
          beam(wood,toe,peak,.091,.085,detail?6:0)
          if(!detail)box(timber,s*half,floor+h*.45,k*z,.118,h*.913,.118)
          if(detail){
            beam(timber,[s*(half-.063),floor+h-.802,k*z],[s*(half-.063),y-.34,k*(z+.49)],.099,.112)
            for(const t of [.23,.51,.78]){
              const X=s*(eave-hip*t),Y=y+t*rise+.085,Z=k*eaveZ*(1-t)
              beam(rope,[X-.09,Y,Z],[X+.093,Y,Z],.041,.044,5)
            }
          }
        }
        const ties=detail?8:3
        for(let i=1;i<=ties;i++){
          const u=2*i/(ties+1)-1
          beam(i%3?shade:rope,[u*eave,y+.018,s*eaveZ],[u*(eave-hip),y+rise+.032,0],detail?.058:.076)
        }
        if(detail){
          for(let i=0;i<5;i++){
            const X=s*(half-.21),Z=-z+i*d/4
            post(rope,X+s*.213,y-.61,Z,.133,.096,6)
          }
          for(let i=0;i<9;i++){
            const X=-eave+(i+.37)*2*eave/9
            beam(timber,[X*.96,y-.387,z*s],[X,y-.361,(z+.646)*s],.098,.095,6)
          }
        }
      }
      if(type===7||type===1){
        for(let i=0;i<3;i++)box(wood,-half*.79+i*.47,.47,-z-.49,.068,1.007,.071)
        box(timber,-half*.79+.469,.37,-z-.515,1.09,.071,.28)
      }
      for(const s of sgn){
        const x=s*(half-.79)
        if(Math.abs(x-dx)<1.192)continue
        face(timber,[x-.39,floor+.96,z+.015],[x+.39,floor+.96,z+.015],
          [x+.39,floor+1.64,z+.015],[x-.39,floor+1.64,z+.015])
        if(detail){
          for(let i=0;i<6;i++)box(wood,x-.33+.132*i,floor+1.29,z+.051,.043,.72,.081)
          box(timber,x,floor+.964,z+.053,.972,.082,.249)
        }
      }
    }
    const front=z+(round?.033:detail?-.226:.012),hi=Math.min(h-.317,1.79)
    face(black,[dx-.514,floor,front],[dx+.514,floor,front],[dx+.514,floor+hi,front],[dx-.514,floor+hi,front])
    if(raised){
      const steps=Math.ceil(floor/.194),start=z+(round?.153:.61),run=.233
      if(round)box(timber,dx,floor-.074,z+.05,1.17,.148,.48)
      const top=i=>floor-i*floor/steps
      for(let i=0;i<steps;i++)box(wood,dx,top(i)-.059,start+run*i,1.068,.118,run-.004)
      for(const s of sgn){
        const x=dx+s*.447
        beam(timber,[x,floor-.047,start-.159],[x,-.087,start+run*(steps-.49)],.139)
        if(detail&&steps>4){
          const X=x+.083*s
          for(const i of [0,steps-1]){
            post(wood,X,-.121,start+i*run,top(i)+.915,.053,7)
            post(rope,X,top(i)+.61,start+i*run,.095,.063,6)
          }
          beam(timber,[X,floor+.737,start],[X,top(steps-1)+.737,start+run*(steps-1)],.077,.083,6)
        }
      }
    }
    if(detail){
      for(const s of sgn)box(timber,dx+s*.51,floor+.5*hi,z+.07,.12,hi+.109,.178)
      box(wood,dx,floor+hi,z+.091,1.29,.144,.192)
      for(let i=0;i<(type%2?7:4);i++)box(i%3?timber:wood,dx-.439+i*.098,floor+.5*hi,z+.037,.095,hi-.037,.095)
      const margin=dx>0?-1:1
      pot(B,M.terra,margin*(half-.766),-.024,z+.562,.277,10)
      pot(B,thatch,margin*(half-.344),-.016,z+.393,.177,8)
    }
    homestead(B,M,type,detail,half,z,floor,h,dx)
    return shelter(weatherRoof(B.finish(),M),.107)
  }
  function palace(){
    const B=builder('青关山大屋')
    const {box,post,beam,face,solid}=B
    hallFittings(B,M)
    slope(B,clay,0,-.41,.6,95,40,3.52,87,35.6)
    box(clay,0,3.11,.61,87.43,.21,35.7)
    rammedEarth(B,M,rnd,47.021,43.48,6.138,3.138,20.38,18.441)
    // The rammed earth is held by sloping sleepers, with stones at the toe.
    for(const s of [-1,1]){
      for(let j=0;j<7;j++){
        const y=.14+j*.442
        const left=s*6.25,right=s*(46.44-y*1.08)
        beam(j%2?wood:timber,[left,y,20.41-y*.64],[right,y,20.41-y*.64],.148,.171,7)
      }
      for(let j=0;j<29;j++){
        const x=s*(6.35+j*1.317)
        beam(wood,[x,-.08,20.74],[x,3.243,18.574],.181,.21,7)
        solid(stone,new T.DodecahedronGeometry(1),x,.163,20.83,.739,.345+rnd()*.147,.564)
      }
      for(let i=0;i<=6;i++) {
        const z=18.69+i*1.398,y=3.207-i*.535
        post(timber,s*5.914,y-.24,z,1.42,.121,11)
        for(const v of [y+.418,y+.966])post(rope,s*5.914,v,z,.132,.131,9)
      }
      for(const v of [.51,1.05])beam(wood,[s*5.914,3.207+v,18.61],[s*5.914,v,27.24],.134,.134,9)
    }
    for(let j=0;j<18;j++){
      const y=3.21-j*.182, z=18.66+j*.471
      box(clay,0,y-.34,z,12.2,.68,.54)
      box(wood,0,y-.057,z+.244,12.26,.106,.13)
      for(const s of [-1,1])box(timber,s*6.15,y-.14,z,.28,.62,.54)
    }
    for(const s of [-1,1]){
      for(let i=0;i<16;i++){
        const x=s*(6.51+2.37*i)
        post(wood,x,3.18,18,1.1,.127)
        beam(wood,[x,3.97,18],[x+s*2.37,3.97,18],.118)
        beam(rope,[x,3.54,18],[x+s*2.37,3.54,18],.093)
      }
      for(const dist of [7.05,15.54,36.46]){
        const x=s*dist
        post(timber,x,3.2,16.93,8.38,.167)
        post(timber,x,10.86,16.93,.77,.191,12)
        post(bronze,x,11.63,16.93,.44,.091,10)
        beam(wood,[x,10.86,16.93],[x,10.86,17.62],.151)
        // The outer standards move with the wind in standards.js.
        for(const d of [-1,1])beam(rope,[x,10.47,16.89],[x+1.91*d,3.22,15.26],.047)
      }
    }
    // 64.6 × 15.7 m envelope, with an open central aisle and two transverse thresholds.
    box(timber,0,3.238,0,65.17,.056,16.02)
    for(let i=0;i<58;i++) {
      const z=-7.865+i*.276
      for(let j=0;j<9;j++){
        box(i%7===0?timber:wood,(j-4)*7.244,3.273,z,7.229,.032+rnd()*.004,.263)
      }
    }
    box(clay,0,3.297,0,68.46,.079,3.06)
    for(let col=0;col<=16;col++){
      const x=(col-8)*4.0375
      for(const s of [-1,1]){
        for(const outer of [true,false]){
          const z=outer?s*7.85:s*4.66
          if(col===8)continue
          post(stone,x,3.2,z,.27,outer?.56:.48,10)
          const R=outer?.324:.266
          post(timber,x,3.38,z,outer?5.24:8.27,R,15)
          post(wood,x,3.415,z,.47,R*1.104,14)
          for(const y of [3.836,7.681]){
            post(outer?red:timber,x,y,z,.158,R*1.063,14)
            post(y===7.681?bronze:rope,x,y+.036,z,.048,R*1.09,14)
          }
          box(timber,x,7.831,z,1.46,.24,.58)
          box(wood,x,7.951,z,.396,.384,1.198)
          beam(bronze,[x,7.86,z+s*.612],[x,7.86,z+s*.648],.092,.092,8)
          for(const dir of [-1,1]){
            if((!col&&dir===-1)||(col===16&&dir===1))continue
            beam(wood,[x,7.17,z],[x+1.33*dir,8.26,z],.204)
          }
        }
        if(col===8)continue
        beam(timber,[x,7.78,s*9.8],[x,10.28,s*4.02],.27)
        beam(wood,[x,10.94,s*5.19],[x*.888,17.62,0],.275)
        if(Math.abs(x)>4.1)beam(wood,[x,10.1,s*4.71],[x*.891,15.43,s*1.83],.198)
      }
      if(col===8)continue
      beam(timber,[x,8.04,-9.25],[x,8.04,9.25],.346)
      beam(wood,[x,11.29,-5.56],[x,11.29,5.56],.32)
      if(Math.abs(x)<29)post(wood,x,11.35,0,6.14,.193)
    }
    for(const s of [-1,1]){
      box(timber,0,8.04,s*7.84,66.6,.46,.43)
      box(wood,0,8.43,s*7.84,66.42,.34,.55)
      box(timber,0,10.02,s*4.7,65,.39,.35)
      box(timber,0,11.45,s*4.69,64.75,.42,.41)
      box(wood,0,11.29,s*4.69,65.03,.14,.54)
      box(wood,0,14.73,s*2.8,61.1,.23,.23)
      for(let i=0;i<16;i++){
        const x=(i-7.5)*4.0375
        const z=s*5.76
        if(s===-1||Math.abs(x)>4.05){
          box(plaster,x,5.14,z,4.042,3.76,.23)
          box(clay,x,3.85,z+.16*s,4.04,1.1,.13)
          if(s===-1&&Math.abs(x)<12.2){
            box(clay,x,3.88,z+.13,4.03,1.153,.143)
            for(let j=0;j<9;j++){
              box(j%3?wood:timber,x+(j-4)*.431,3.844,z+.202,.418,1.037,.111)
            }
            box(timber,x,4.409,z+.224,4.04,.167,.138)
            box(timber,x,5.68,z+.116,3.179,1.852,.18)
            for(let j=-10;j<=10;j++){
              post(j%4?wood:timber,x+.14*j,4.769,z+.223,1.823,.042,6)
            }
            for(let j=0;j<9;j++)box(rope,x,4.837+j*.205,z+.249,3.152,.042,.048)
            for(const d of [-1,1]){
              box(timber,x+1.55*d,5.69,z+.26,.145,2.1,.127)
              box(wood,x,5.69+d*.923,z+.274,3.414,.137,.153)
            }
          }
          for(const k of [-1,1])box(timber,x+k*1.95,5.64,z,.19,4.74,.33)
          box(wood,x,6.89,z,4.03,.22,.39)
          for(let j=-5;j<=5;j++)box(pale,x+.334*j,7.52,z,.094,1.18,.152)
          // Timber dado and a woven shutter recessed in the mud surround.
          for(let j=0;j<12;j++){
            const X=x+(j-5.5)*.32
            box(j%3?wood:timber,X,3.76,z+s*.22,.303,.982,.085)
          }
          box(timber,x,4.28,z+s*.23,4.028,.116,.154)
          if(i%3!==2){
            box(timber,x,5.735,z+s*.139,2.58,1.693,.09)
            for(const q of [-1,1]) {
              box(wood,x+q*1.32,5.738,z+s*.236,.134,1.822,.11)
              box(wood,x,5.736+q*.844,z+s*.245,2.89,.113,.151)
            }
            for(let j=-9;j<=9;j++){
              const X=x+j*.133
              post(j%3?wood:pale,X,4.943,z+s*.218,1.64,.035,5)
            }
            for(let j=0;j<7;j++){
              box(rope,x,5.108+j*.212,z+s*.242,2.57,.043,.025)
            }
          }else{
            for(let j=-3;j<4;j++)post(wood,x+j*.504,4.27,z+s*.12,2.58,.051,7)
          }
          for(const k of [-1,1])beam(timber,[x+k*1.881,6.119,z+s*.21],[x+k*1.114,6.846,z+s*.21],.119)
        }
        for(let j=0;j<6;j++){
          const X=x-1.66+j*.664,Z=4.69*s
          box(wood,X,10.64,Z,.093,1.28,.17)
          beam(pale,[X-.24,10.22,Z],[X+.24,11.08,Z],.069)
        }
      }
      for(let i=-3;i<=3;i++)if(i){
        const x=i*8.075+Math.sign(i)*1.384
        banner(B,x,7.617,s*8.374,.77+.117*rnd())
        for(const k of [-1,1]){
          beam(rope,[x+k*.382,7.64,s*8.374],[x+k*.416,7.919,s*7.994],.033,.033,6)
        }
      }
      for(const edge of [-1,1]){
        const x=edge*32.29
        box(plaster,x,5.56,s*3.74,.25,4.56,4.45)
        box(wood,x,5.67,s*1.55,.38,4.79,.22)
        box(red,x,7.9,s*3.64,.44,.41,4.88)
      }
      // Low raised banks framing the three-metre central corridor.
      for(const dx of [-1,1]){
        box(timber,dx*15.7,3.91,s*3.46,21.6,.18,3.27)
        for(let i=0;i<24;i++)for(let j=0;j<3;j++)post(wood,dx*(5.2+.9*i),3.25,s*(1.84+j*1.55),.68,.079,6)
        for(let i=0;i<11;i++){
          const x=dx*(6.6+i*1.84)
          pot(B,i%2?bronze:clay,x,4,s*3.63,.34+rnd()*.21)
          box(linen,x,4.02,s*2.34,.67,.049,.57)
        }
      }
    }
    // Lower roofs stop below the slatted clerestory so sunlight can leak in.
    for(const s of [-1,1]){
      thatchSlope(B,M,rnd,0,68.72,64.98,s*10.48,s*4.69,8.13,10.49,.45,2,rush)
      for(const e of [-1,1]){
        const a=[e*34.36,8.13,10.48*s],b=[e*32.49,10.49,4.69*s]
        face(rush,a,b,[e*32.49,10.49,0],[e*34.36,8.13,0])
        face(thatch,a,[e*34.36,8.13,0],[e*34.36,7.69,0],[e*34.36,7.69,10.48*s])
        for(let i=0;i<=12;i++){
          const t=i/12
          beam(wood,[e*34.26,7.67,s*10.48*t],[e*32.36,10.03,s*4.69*t],.116)
        }
      }
      for(let i=-16;i<=16;i++) {
        const x=i*1.984
        beam(timber,[x,7.62,10.626*s],[x,10.026,4.606*s],.18,.18,8)
        for(const h of [8.034,10.027]) {
          box(wood,x,h,s*(h<9?7.848:4.70),.164,.179,.92)
        }
      }
    }
    roof(B,0,11.91,0,67.86,12.23,5.96,4.65,2)
    // Long secondary halls along the sides of the forecourt.
    for(const s of [-1,1]){
      const x=s*31.27,z=28.31
      slope(B,clay,x,-.31,z,29.6,14.84,1.35,27,12)
      // Narrow steps connect each secondary hall to the courtyard.
      for(let k=0;k<6;k++){
        const y=1.04*(1-k/6),Z=z+6.139+k*.442
        box(clay,x,y*.5-.04,Z,3.296,y+.08,.469)
        box(timber,x,y-.085,Z+.198,3.349,.156,.088)
        for(const d of [-1,1])box(wood,x+d*1.602,y-.05,Z,.189,.238,.459)
      }
      for(const d of [-1,1]) {
        beam(timber,[x+d*1.592,.917,z+6],[x+d*1.592,-.1,z+8.661],.154,.154,8)
        for(let i=0;i<3;i++){
          const y=.119+.342*i
          beam(wood,[x+d*1.713,y,z+7.145-1.045*y],[x+d*(14.362-y),y,z+7.145-1.045*y],.124,.131,7)
        }
        for(let i=0;i<9;i++) {
          const u=x+d*(1.79+i*1.446)
          beam(timber,[u,-.063,z+7.192],[u,1.154,z+5.894],.156,.154,7)
        }
      }
      box(plaster,x,2.63,z-1,24.81,3.22,5.2)
      for(let i=-4;i<=4;i++){
        const X=x+i*3.14
        for(const k of [-1,1])post(wood,X,1.01,z+4.16*k,3.53,.18)
        post(timber,X,.914,z+1.61,3.39,.161,8)
        if(i%2===0){
          box(timber,X,2.25,z+1.63,1.55,2.46,.15)
          banner(B,X,4.1,z+4.42,.57)
        }
        if(i<4){
          const a=X+1.57
          box(timber,a,2.878,z+1.672,1.198,1.16,.133)
          for(let k=0;k<8;k++)post(wood,a-.487+k*.139,2.31,z+1.739,1.17,.037,6)
          for(const d of [-1,1])box(wood,a,2.865+d*.583,z+1.767,1.344,.097,.167)
          for(let k=0;k<6;k++)box(rope,a,2.432+k*.17,z+1.783,1.19,.038,.036)
        }
      }
      box(timber,x,4.32,z+4.17,26.5,.37,.37)
      box(clay,x,1.443,z+1.614,24.86,.806,.19)
      for(const y of [1.144,1.899,3.768])box(wood,x,y,z+1.721,25.47,.119,.16)
      for(const d of [-1,1]){
        for(let j=0;j<8;j++)post(timber,x+d*12.43,1.036,z+1.517-j*.714,3.218,.085)
        for(const y of [1.194,1.903,3.61])box(wood,x+d*12.469,y,z-1,.154,.103,5.53)
      }
      for(let i=-4;i<=4;i++) {
        const X=x+i*3.14
        beam(wood,[X,4.256,z-4.84],[X,4.256,z+4.84],.203,.227)
        for(const sign of [-1,1]){
          beam(wood,[X,3.546,z+sign*4.156],[X,4.286,z+sign*3.368],.147)
          if(i<4)beam(timber,[X,3.581,z+sign*4.16],[X+.734,4.27,z+sign*4.16],.13)
          post(rope,X,3.917,z+sign*4.16,.123,.195)
        }
      }
      roof(B,x,4.81,z,27.44,10.01,3.87,3.36,2,thatch)
    }
    return shelter(weatherRoof(B.finish(),M),.19)
  }
  function gate(){
    const B=builder('水门木桥')
    const {box,beam,post,solid}=B
    for(const s of [-1,1]){
      // Irregular stones span the wet/dry line; the piles darken at the base.
      const block=new T.DodecahedronGeometry(1)
      for(let i=0;i<44;i++) {
        const z=(rnd()-.5)*7.47,r=.35+rnd()*.661
        solid(stone,block,s*(9.124+rnd()*3.49),-.064+rnd()*.58,z,r,r*(.54+rnd()*.36),r*.73)
      }
      for(const z of [-2.47,-1.33,0,1.33,2.47]){
        if(s===1)box(timber,0,4.76,z,22.55,.71,.46)
        for(const x of [8.69,9.45,10.96]){
          post(timber,x*s,-3.61,z,8.68,.3,13)
          post(black,x*s,-.62,z,.93+.17*rnd(),.313,13)
          for(const h of [1.26,3.469,4.19])for(let j=0;j<4;j++){
            post(rope,s*x,h+j*.052,z,.044,.309+rnd()*.014,11)
          }
        }
        for(const h of [.42,1.58,3.76])box(timber,s*9.87,h,z,3.26,.23,.68)
      }
      for(const k of [-1,1]){
        beam(wood,[s*8.45,.03,k*2.74],[s*11.15,4.36,k*2.74],.33)
        beam(wood,[s*11.15,.03,k*2.74],[s*8.45,4.36,k*2.74],.27)
        post(timber,s*8.68,5.2,k*2.06,3.57,.17)
        post(wood,s*10.96,5.2,k*2.06,3.51,.131)
        banner(B,s*8.68,8.68,k*2.61,.71)
        beam(wood,[s*8.68,8.68,k*2.06],[s*8.68,8.68,k*2.61],.108)
      }
      box(timber,s*9.76,8.61,0,2.77,.32,4.91)
      for (const k of [-1,1]){
        box(wood,s*9.76,8.315,k*2.11,3.236,.251,.336)
        box(timber,s*9.76,5.88,k*2.162,2.52,.131,.155)
        for(let i=0;i<11;i++)post(wood,s*(8.81+i*.204),5.26,k*2.172,.54,.046,5)
        for(const p of [8.69,9.45,10.96]) {
          for(const y of [1.58,3.76]){
            beam(wood,[s*p,y,k*2.774],[s*p,y,k*2.98],.176,.19)
            for(const d of [-1,1])beam(rope,[s*p+.31*d,y+.33,k*2.887],[s*p-.31*d,y-.32,k*2.887],.064,.064,6)
          }
        }
      }
      for(const z of [-1.96,-1.132,-.357,.411,1.257,2.21]){
        beam(timber,[8.616*s,4.711,z],[5.07*s,4.211,z],.28,.253,8)
        beam(wood,[8.631*s,2.571,z],[5.539*s,4.323,z],.268,.248)
      }
      roof(B,s*9.76,9.04,0,4.23,6.14,2.32,.62,2)
      sheaves(B,M,s*9.76,9.04,0,4.23,6.14,2.32,.62,true)
      // Tied timber truss above the waterway, leaving the entire centre clear.
      const z=2.51*s
      for(let i=-8;i<=8;i++){
        const h=1.21+.366*(1-Math.abs(i)/8)
        post(wood,i,5.02,z,h,.103)
        if(i<8)for(let j=0;j<6;j++){
          const x=i+.09+j*.165
          beam(j%3?wood:pale,[x,5.224,z],[x+rnd()*.048,6.066,z],.058,.058,5)
        }
        for(const h0 of [5.19,5.88])post(rope,i,h0,z,.12,.126)
        for(let j=0;j<3;j++)post(rope,i,4.874+h+j*.047,z,.039,.11,9)
        if(i>-7&&i<7&&i%2===0){
          for(const d of [-1,1]) {
            const a=[i,5.991,z],b=[i+d,6.589-.048*Math.abs(i+d),z]
            beam(wood,a,b,.083,.083,7)
          }
        }
      }
      for(const e of [-1,1]){
        beam(timber,[e*8.68,6.17,z],[0,6.586,z],.194)
        beam(wood,[e*8.78,6.271,z],[0,6.697,z],.089,.087,7)
      }
      box(wood,0,6.11,z,17.45,.16,.16)
      // Exposed ends of the cross bearers and rope on the scarf joints.
      // Keep the top chord at chest height so people can see over it.
      for(const h of [4.53,4.93])box(wood,0,h,s*2.713,22.44,.113,.094)
      for(let i=-10;i<=10;i++){
        box(timber,i,4.746,s*2.76,.218,.243,.366)
        beam(wood,[i,4.745,s*2.93],[i,4.745,s*2.983],.127,.127,8)
        if(i%2)continue
        for(let j=-1;j<=1;j++){
          const x=i+.211+j*.046
          beam(rope,[x,4.374,s*2.804],[x,5.078,s*2.804],.042,.042,6)
          beam(rope,[x,4.374,s*2.804],[x,4.374,s*2.224],.042,.042,6)
        }
      }
    }
    box(timber,0,5.157,0,22.91,.166,5.35)
    for(let i=-39;i<=39;i++)box(rnd()>.34?wood:timber,i*.29,5.16,0,.278+rnd()*.009,.18,5.366+rnd()*.136)
    // The bridge is built in the river datum. The road is 1.216 m above
    // water. Each flight has twelve equal risers and a level resting bay.
    const edge=11.455, rise=(5.25-1.216)/24, run=.338, bay=1.516
    const stairX=i=>edge+i*run+(i>11?bay-run:0)
    const tread=i=>5.25-i*rise
    for(const s of [-1,1]){
      for(let i=1;i<24;i++){
        const a=stairX(i-1),b=stairX(i),top=tread(i)
        const n=i===12?5:1
        for(let j=0;j<n;j++){
          box(rnd()<.29?timber:wood,s*(a+(j+.5)*(b-a)/n),top-.091,0,
            (b-a)/n-.003,.182,3.93+rnd()*.08)
        }
        box(timber,s*(a+b)*.5,top-.114,0,b-a,.216,3.88)
        if(n===1)box(timber,s*(b-.048),top-.155,0,.09,.16,3.87)
        for(const k of [-1,1])for(const z of [1.33,1.59])
          post(timber,s*(a+.09),top-.006,k*z,.012,.025,6)
      }
      const blockFoot=new T.DodecahedronGeometry(1)
      const stops=[0,3,6,9,11,12,15,18,21,23]
      const y=i=>tread(i===11?12:i===23?24:i)
      for(const i of stops){
        const x=s*stairX(i),h=y(i)
        if(i!==23)box(timber,x,h-.475,0,.249,.236,4.19)
        for(const k of [-1,1]){
          const z=k*1.806
          const base=i<9?-1.72:.86
          post(timber,x,base,z,h+1.073-base,.101,9)
          for(const level of [h-.51,h+.346,h+.89])for(let j=0;j<3;j++){
            post(rope,x,level+j*.039,z,.032,.118,9)
          }
          if(i===0){
            for(const v of [.47,.98])beam(wood,[x,h+v,z],[s*10.96,h+v,k*2.06],.111,.114,7)
            continue
          }
          const prev=stops[stops.indexOf(i)-1],xp=s*stairX(prev),hp=y(prev)
          for(const v of [.47,.98])beam(wood,[x,h+v,z],[xp,hp+v,z],.105,.117,7)
          if(i<=15)beam(wood,[xp,.89,z],[x,h-.497,z],.132,.139)
        }
      }
      for(const z of [-1.59,-.56,.56,1.59]){
        for(const [a,b] of [[0,11],[11,12],[12,23]])
          beam(timber,[s*stairX(a),y(a)-.249,z],[s*stairX(b),y(b)-.249,z],.24,.261,7)
      }
      // Stone abutments only to the sides. The centre meets the packed path.
      for(const k of [-1,1])for(let i=0;i<13;i++){
        const d=i*.418
        solid(stone,blockFoot,s*(stairX(23)+.28-d),1.016+rnd()*.14,k*(2.1+rnd()*.11),
          .27+rnd()*.147,.26+rnd()*.18,.29+rnd()*.16)
      }
    }
    return shelter(weatherRoof(B.finish(),M),.154)
  }
  function boat(){
    const B=builder('独木货舟')
    const {box,face,beam}=B
    const steps=18
    function hull(i,k){
      const t=i/steps*2-1, f=Math.sqrt(1-t*t)*.94+.05
      const [a,h]=[[-.49,.42],[-.36,-.079],[-.22,-.183],[.22,-.183],[.36,-.079],[.49,.42],
        [.388,.42],[.284,.024],[-.284,.024],[-.388,.42]][k]
      return [a*f,h+.242*t**4,t*2.5]
    }
    for(let i=0;i<steps;i++){
      for(let k=0;k<10;k++){
        const j=(k+1)%10
        face(k===5||k===9?pale:k>5?wood:timber,hull(i,k),hull(i+1,k),hull(i+1,j),hull(i,j),true)
      }
      for(const side of [0,5])beam(wood,hull(i,side),hull(i+1,side),.064)
    }
    for(const i of [0,steps])beam(timber,hull(i,0),hull(i,5),.17)
    for(let i=3;i<steps-2;i+=2){
      const rib=[9,8,7,6].map(k=>hull(i,k))
      for(let j=0;j<3;j++)beam(timber,rib[j],rib[j+1],.042,.047,6)
      for(const j of [0,5]){
        const [x,y,z]=hull(i,j)
        for(const u of [-.042,0,.042])
          beam(rope,[x+.031*Math.sign(x),y+.043,z+u],[x-.118*Math.sign(x),y+.019,z+u],.022,.024,5)
      }
    }
    for(const z of [-1.52,0,1.15])box(pale,0,.248,z,.746*Math.sqrt(1-(z/2.5)**2),.09,.28)
    pot(B,clay,0,.038,-.53,.245)
    pot(B,bronze,.046,.046,-1.06,.192)
    for(let i=0;i<5;i++)beam(rush,[-.18+.088*i,.151,.15],[-.18+.088*i,.151,.84],.091,.091,7)

    return B.finish()
  }
  return {palace,house,gate,boat}
}
