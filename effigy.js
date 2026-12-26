import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Both ritual figures are sculpted in mm. Batch adjacent cast parts by metal,
// while retaining all contour cuts in the normals. Local Y points upwards.
export function casting(){
  const parts=new Map()
  const vec=p=>new T.Vector3(...p)
  const {sin,cos,PI}=Math
  function add(m,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    if(rx||ry||rz)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)))
    g.translate(x,y,z)
    if(!parts.has(m))parts.set(m,[])
    parts.get(m).push(g.index?g.toNonIndexed():g)
  }
  function grid(m,n,h,f,flip=false){
    const g=new T.BufferGeometry(),p=[],i=[],uv=[]
    for(let row=0;row<=h;++row)for(let k=0;k<=n;++k){
      p.push(...f(k/n,row/h,row,k))
      uv.push(k/n,row/h)
      if(k&&row){
        const d=row*(n+1)+k,a=d-n-2
        if(flip)i.push(a,d,a+1,a,d-1,d)
        else i.push(a,a+1,d,a,d,d-1)
      }
    }
    g.setIndex(i)
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.computeVertexNormals()
    add(m,g)
  }
  function loft(m,profile,n=40,exp=2){
    grid(m,n,profile.length-1,(u,v,j)=>{
      const [y,a,b=a,z=0,x=0]=profile[j],r=2*PI*u,s=sin(r),c=cos(r)
      const scale=(Math.abs(s)**exp+Math.abs(c)**exp)**(-1/exp)
      return [x+a*s*scale,y,z+b*c*scale]
    })
  }
  function wire(m,r,p,n=p.length*2,sides=6,loop=false){
    add(m,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(vec),loop),n,r,sides,loop))
  }
  function egg(m,p,a,b,d,n=14,rx=0,ry=0,rz=0){
    add(m,new T.SphereGeometry(1,n,Math.round(n*.62)).scale(a,b,d),...p,rx,ry,rz)
  }
  function plate(m,p,depth,z,bevel=1,hole){
    const sh=new T.Shape(p.map(q=>new T.Vector2(...q)))
    if(hole){
      const h=new T.Path()
      h.absellipse(...hole,0,Math.PI*2,true,0)
      sh.holes.push(h)
    }
    add(m,new T.ExtrudeGeometry(sh,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:12}),0,0,z)
  }
  function finish(name){
    const g=new T.Group()
    g.name=name
    for(const [m,array] of parts){
      const geo=mergeGeometries(array).scale(.001,.001,.001)
      const mesh=new T.Mesh(geo,m)
      mesh.castShadow=mesh.receiveShadow=true
      g.add(mesh)
    }
    return g
  }
  return {add,grid,loft,wire,egg,plate,finish}
}

// Four paired silhouettes for the conjectural carved bodies. Keep the
// neck sockets level so one bronze head can be instanced on every pair.
export function woodenBody(M,variant){
  const {loft,wire,egg,finish}=casting()
  const {bronze:B,lip:L,dark:D,wood:C}=M
  const W=[M.timber,M.black,M.red,M.timber][variant]
  const R=[M.red,M.red,M.black,M.black][variant]
  // Carved beech-coloured wood, fitted feet, worked apron and crossed lapel.
  for(const s of [-1,1]){
    const x=72*s
    loft(C,[[0,54,111,53,x],[8,57,115,53,x],[25,56,114,53,x],[44,53,95,34,x],
      [79,41,51,0,x],[94,39,44,0,x],[203,52,60,0,x]],26,2.8)
    loft(B,[[69,43,53,0,x],[72,47,56,0,x],[89,47,54,0,x],[93,41,46,0,x]],24)
    for(let j=0;j<4;j++)wire(D,1.8,[[x-31+j*21,30,162],[x-31+j*21,39,142],[x-31+j*21,52,105]],7)
  }
  loft(W,[[135,182,158],[144,187,163],[237,176,154],[478,156,142],[804,132,118],
    [933,139,119],[1151,169,141],[1253,194,139],[1284,208,134],[1311,206,124],
    [1345,164,111],[1358,99,94],[1361,74,78],[1377,47,52],[1522,52,55]],46,2.4)
  for(const [y,w,d,m,h] of [[147,186,164,B,13],[173,185,163,R,23],[207,181,161,L,7],
    [855,139,124,R,54],[853,142,126,L,7],[904,142,126,B,9]]){
    loft(m,[[y,w,d],[y+h,w,d]],46,2.4)
  }
  for(const s of [-1,1]){
    const motif=(p,m=R,r=6)=>wire(m,r,p.map(([x,y,z])=>[x*s,y,z]),p.length*3)
    motif([[69,1368,63],[86,1308,119],[36,1222,142],[-41,1134,137],[-136,1051,72]],R,14)
    motif([[57,1368,79],[71,1307,135],[25,1224,154],[-49,1148,148],[-137,1063,89]],L,3)
    for(let l=0;l<4;l++){
      const y=260+149*l,d=158-l*9
      if(variant===1||variant===3){
        motif([[5,y+4,d],[69,y+62,d-11],[6,y+125,d-6]],R,10)
        motif([[6,y+26,d+2],[40,y+62,d-1],[6,y+104,d-4]],variant===1?B:L,5)
        continue
      }
      motif([[20,y,d],[29,y+83,d-2],[70,y+117,d-9],[99,y+92,d-24],[68,y+50,d-7],[46,y+64,d-3],[61,y+80,d-5]],R,6)
      motif([[28,y+14,d+1],[48,y+33,d],[72,y+25,d-8],[95,y+39,d-18]],L,3)
    }
    // Hands are cut from the same piece as their wrists. Raised, lowered,
    // or half extended, the fingertips remain inside the plinth footprint.
    const pose=variant===2?(s>0?1:3):variant
    if(pose){
      const up=pose===3
      const arm=up?
        [[105,1279,0],[202,1255,0],[263,1154,33],[264,1084,99],[204,1128,179],[147,1211,217]]:
        [[105,1279,0],[194,1246,0],[223,1140,13],[221,1033,38],[211,951,78],[195,869,115]]
      motif(arm,W,66)
      motif(arm.slice(4),R,69)
      const wrist=arm[5],palm=up?[109,1272,239]:[174,799,139]
      egg(R,[s*wrist[0],wrist[1],wrist[2]],69,69,69,14)
      const point=(x,y,z)=>[palm[0]+x,palm[1]+(up?y:-y),palm[2]+z]
      motif([wrist,point(12,-23,-6),palm],C,38)
      egg(C,[palm[0]*s,palm[1],palm[2]],44,60,29,14,up?.24:-.24,0,-s*.23)
      for(let j=0;j<4;j++){
        const x=18*j-26
        motif([point(x,14,8),point(x-4,54,14),point(x-9,82-4*(j-1)**2,7)],C,10)
      }
      motif([point(-23,-16,7),point(-46,14,16),point(-49,36,15)],C,14)
      continue
    }
    const arm=[[96,1271,0],[184,1249,0],[238,1192,32],[248,1120,66],[234,1040,145],[128,1033+37*s,204]]
    motif(arm,W,69)
    motif([[210,1034,170],[187,1034+14*s,184],[143,1033+36*s,204]],R,71)
    egg(R,[143*s,1033+36*s,204],34,70,69,24,0,.33*s,.39)
    motif([[153,1033+36*s,204],[104,1035+42*s,213],[69,1035+43*s,222]],C,45)
    egg(C,[50*s,1035+43*s,220],70,46,41,18)
    for(let j=0;j<4;j++){
      const y=1006+43*s+j*18
      motif([[64,y,251],[24,y,258],[-21,y,253],[-39,y,239]],C,10)
    }
    motif([[88,1061+43*s,235],[52,1079+43*s,244],[13,1078+43*s,251]],C,15)
  }
  return finish('木身推想')
}

// Face and flattened cap after photographs of a pit 2 gold-faced head.
export function effigy(M){
  const {grid,loft,wire,egg,plate,finish}=casting()
  const {gold:G,bronze:B,lip:L,black:K,dark:D,red:R}=M
  const {cos,sin,PI,sqrt,abs,max,min}=Math
  const tau=2*PI
  // Bronze neck has a short point in front and a deeper one at the back.
  grid(B,96,10,(u,v)=>{
    const a=u*tau,w=57+6*(1-v)+3*v*v
    return [w*sin(a),1536-(1-v)*(94+66*max(0,cos(2*a)) -19*cos(a)),(w+6)*cos(a)]
  })
  loft(B,[[1522,59,74,4],[1545,62,78,4],[1583,65,81,3],[1629,71,85],
    [1697,76,87],[1735,76,87],[1764,75,87],[1769,74,86],[1770,70,82],[1770,.1,.1]],80,2.33)
  // Model the thin gold as a continuous wrap with hammered ripples.
  function surface(a,y,offset=0) {
    const s=sin(a),c=cos(a),q=(abs(s)**2.42+abs(c)**2.42)**(-1/2.42)
    const w=min(78,61+(y-1520)*.096)
    const chin=12*max(0,1-(y-1520)/63)
    const cheek=9*Math.exp(-((y-1604)**2)/330-(abs(a)-.6)**2/.26)
    const edge=(1-Math.min(1,Math.min(y-1521,1741-y)/21))**2
    const p=81*a+1.1*sin(y*.057+a*14),v=y-1621+.78*sin(13*a-y*.077)
    // Subtle planishing in the middle, sharper compression at the folded rim.
    const bump=.149*sin(.081*p+.57*sin(.083*v))+.073*cos(.17*v+1.12*sin(.243*p))
      +(.031+edge*.22)*sin(.89*p+sin(.21*v+.44*p)+1.1*cos(.351*p-.081*v))
      +.029*cos(.74*v+sin(.43*p+.167*v)+.91*sin(.553*p-.421*v))
    return [(w+offset+cheek*.25)*s*q,y,(87+chin+cheek+offset+bump)*c*q+4]
  }
  grid(G,140,96,(u,v)=>surface((u-.5)*3.5,1522+218*v+.41*cos(u*74)+.68*sin(u*38+v*7)))
  for(const s of [-1,1]){
    const mirror=p=>p.map(([x,y,z])=>[s*x,y,z])
    const ridge=(p,m,r)=>wire(m,r,mirror(p),p.length*4,9)
    // Angular cast ears, full thickness with a pierced lobe.
    const ear=[[66,1665],[72,1707],[92,1717],[109,1718],[116,1714],[116,1707],
      [87,1615],[78,1602],[68,1602],[61,1615]]
    plate(G,ear.map(([x,y])=>[x*s,y]),12,10,1.7,[s*78,1620,4.3,6.1])
    ridge([[70,1697,23],[84,1710,24],[108,1712,24],[110,1706,24],[93,1651,24],[87,1635,24],[73,1632,24]],L,3.2)
    ridge([[73,1684,25],[89,1698,26],[100,1691,26],[94,1679,26],[78,1683,26],[74,1663,26],[91,1665,26],[85,1649,26],[70,1650,26]],G,4.3)
    // Painted brow recess, the edge of the foil and an angular lenticular eye.
    const point=(t,y,d)=>surface(s*(.102+t*1.105),y,d)
    const arch=t=>sqrt(max(0,sin(t*PI)))
    const eye=(t,v)=>{
      const h=1632+25*t-5*sin(PI*t),span=18*arch(t)
      return point(t,h+span*(2*v-1),4+16*arch(t)*sin(PI*v))
    }
    grid(K,62,16,(t,v)=>eye(t,v),s<0)
    for(const v of [0,1]){
      wire(G,v?3.8:2.65,Array.from({length:33},(_,j)=>eye(j/32,v)),42,9)
    }
    const brow=(t,v)=>point(t,1653+39*t+7*sin(t*PI)+v*(6+21*arch(t)),3.2)
    grid(K,62,12,brow,s<0)
    for(const v of [0,1])wire(G,1.6,Array.from({length:27},(_,j)=>brow(j/26,v)),33,7)
    wire(G,5.5,Array.from({length:29},(_,j)=>point(j/28,1617+28*j/28-20*sin(j/28*PI),3)),36,8)
    egg(G,[s*21,1587,110],13,10,16,20)
    egg(K,[s*16,1580,121],6.5,2.8,8,16)
  }
  loft(G,[[1576,13,17,109],[1580,22,24,109],[1589,23,26,108],[1596,19,23,107],
    [1609,14,19,104],[1632,10,14,99],[1657,8,10,96],[1675,6,7,93],[1693,6,4,87],[1701,3,3,85]],38,3)
  const mouth=[[-57,1568,42],[-54,1567,64],[-45,1565,82],[-26,1564,96],[0,1564,100],[26,1564,96],[45,1565,82],[54,1567,64],[57,1568,42]]
  for(const [delta,depth,r,m] of [[3,1,4.1,G],[-3,3,2.8,R],[-8,2,4,G],[-14,0,1.9,D]]){
    wire(m,r,mouth.map(([x,y,z])=>[x,y+delta,z+depth]),32,8)
  }
  return finish('戴金面罩青铜人头像 · 木身推想')
}
