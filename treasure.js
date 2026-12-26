import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The small engraving coordinates are in mm. Each object is returned at metre
// scale, with its base at y=0. Reconstructed details are interpretations.
export function treasure(M) {
  const {gold,wood,lip,dark,nephrite,bronze}=M
  const {PI,sin,cos,sqrt,abs}=Math, tau=2*PI, vec=(a)=>new T.Vector3(...a)
  const parts=new Map()
  function add(m,g) {
    if(!parts.has(m)) parts.set(m,[])
    parts.get(m).push(g.index?g.toNonIndexed():g)
  }
  function finish(name,w,h,d) {
    const group=new T.Group()
    group.name=name
    for(const [m,p] of parts) {
      const mesh=new T.Mesh(mergeGeometries(p),m)
      mesh.name=name+' · '+m.name
      mesh.castShadow=mesh.receiveShadow=true
      group.add(mesh)
    }
    parts.clear()
    const bounds=new T.Box3().setFromObject(group), size=bounds.getSize(new T.Vector3())
    const c=bounds.getCenter(new T.Vector3())
    for(const mesh of group.children) {
      mesh.geometry.translate(-c.x,-bounds.min.y,-c.z)
      mesh.geometry.scale(w/size.x,h/size.y,d/size.z)
    }
    return group
  }
  const ball=(m,p,a,b,c)=>add(m,new T.SphereGeometry(1,18,11).scale(a,b,c).translate(...p))
  function wire(m,p,r,n=p.length*2,loop=false) {
    const c=new T.CatmullRomCurve3(p.map(vec),loop)
    add(m,new T.TubeGeometry(c,n,r,5,loop))
  }
  function bar(m,a,b,w,h) {
    const axis=vec(b).sub(vec(a)), g=new T.BoxGeometry(w,h,axis.length())
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec([0,0,1]),axis.normalize()))
    add(m,g.translate(...a.map((v,i)=>(v+b[i])/2)))
  }
  const oval=(x,y,a,b,n=20)=>Array.from({length:n},(_,i)=>[x+cos(tau*i/n)*a,y+sin(tau*i/n)*b])
  // Gold sheet wrapped around a wooden mandrel, with a lap seam and the two
  // faces and paired fish / bird / shaft motifs on the upper 46 cm.
  add(wood,new T.CylinderGeometry(11,11,1420,36).translate(0,710,0))
  const sleeve=new T.CylinderGeometry(11.48,11.46,1418,56,95,true).translate(0,710,0)
  const pos=sleeve.attributes.position
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const crinkle=1+.0072*sin(.47*x+.07*y)*sin(.82*z-.12*y)
    pos.setXYZ(i,x*crinkle,y,z*crinkle)
  }
  sleeve.computeVertexNormals()
  add(gold,sleeve)
  bar(lip,[-.7,1,-11.46],[-.7,1419,-11.46],.73,.36)
  for(const h of [1.55,960,964,1144,1148,1328,1332,1415,1418]) {
    add(h%2===0?lip:dark,new T.TorusGeometry(11.48,.27,5,56).rotateX(PI/2).translate(0,h,0))
  }
  for(const a of [0,PI]) {
    function etch(y,xy,w=.28,loop=false) {
      const marks=[]
      for(let i=0;i<xy.length-(loop?0:1);i++) {
        const [l,b]=xy[i], [r,t]=xy[(i+1)%xy.length]
        const count=Math.ceil(Math.max(abs(r-l)/1.65,abs(t-b)/11,1))
        for(let k=0;k<count;k++) {
          const q=a+(l+(r-l)*k/count)/11.48
          marks.push([11.542*sin(q),y+b+(t-b)*k/count,11.542*cos(q)])
        }
      }
      if(!loop) {
        const [x,t]=xy.at(-1), q=a+x/11.48
        marks.push([11.542*sin(q),y+t,11.542*cos(q)])
      }
      // A recessed stroke has two values. Catch a narrow line of reflected
      // light along the lip of the cut, with a darker return on its other side.
      const n=Math.max(6,marks.length*2)
      wire(dark,marks,w*.795,n,loop)
      wire(gold,marks.map(([x,h,z])=>[x-.019*z,h+w*.49,z+.019*x]),w*.533,n,loop)
    }
    const brow=1335
    etch(brow,[[-14,50],[-14,30],[-11,17],[-5,10],[0,8],[5,10],[11,17],[14,30],[14,50]])
    etch(brow,[[-14,49],[0,51],[14,49],[14,55],[0,57],[-14,55]],.37,true)
    for(let i=-2;i<=2;i++) etch(brow,[[i*6-2.4,56],[i*6,74-2*abs(i)],[i*6+2.4,56]],.36)
    for(const sign of [-1,1]) {
      const path=xy=>xy.map(([x,y])=>[x*sign,y])
      etch(brow,path([[1,34],[4,38],[12,39],[9,34],[4,33]]),.36,true)
      etch(brow,oval(sign*6.45,35.72,1.46,1.91),.32,true)
      etch(brow,path([[1,38],[4,43],[12,44],[14,42]]),.32)
      etch(brow,path([[1,35],[1,29],[3.6,25],[0,24]]))
      etch(brow,path([[13,29],[16.6,33],[16.8,23],[13,21]]))
      etch(brow,path([[15,22],[12,6],[17,6],[15,22]]))
    }
    etch(brow,[[-7,20],[-2,18],[2,18],[7,20],[0,15]],.39,true)
    for(const y of [965,1149]) {
      etch(y,[[-3,96],[-9,112],[-11,139],[-6,160],[0,169],[6,160],[11,139],[9,112],[3,96],
        [11,82],[0,86],[-11,82]],.39,true)
      etch(y,[[-10,148],[-4,143],[4,143],[10,148]],.34)
      etch(y,oval(3.5,155,1.9,2.8),.37,true)
      etch(y,[[-7,125],[-15,144],[-8,139]])
      etch(y,[[7,125],[15,144],[8,139]])
      for(let i=0;i<6;i++) {
        const h=104+i*6
        etch(y,[[-5,h+6],[0,h],[5,h+6]],.235)
      }
      etch(y,[[-1,10],[-6,26],[-10,43],[-7,56],[-4,63],[-6,72],[-4,83],
        [1,85],[5,82],[15,76],[6,75],[3,70],[8,49],[7,37],[4,20]],.39,true)
      etch(y,oval(0,78.5,1.76,2),.31,true)
      etch(y,[[-3,60],[-16,44],[-9,45],[-17,26],[-5,34],[-1,48]],.31,true)
      etch(y,[[-5,26],[-15,7],[-4,13],[5,5],[3,21]])
      etch(y,[[-2,27],[1,57],[-4,112],[-1,164]],.44)
      etch(y,[[-1,174],[-6,161],[-1,164],[4,161],[-1,174]])
      for(let k=0;k<4;k++) etch(y,[[-6,11+k*5],[-2,19+k*5],[4,11+k*5]])
    }
  }
  const staff=finish('金杖',.023,1.42,.023)

  // K7 preliminary excavation report, Fig. 8. The paired bowed grids follow a
  // lenticular jade core. The interrupted retaining strips are completed here.
  const R=272, D=206, cy=83
  add(nephrite,new T.SphereGeometry(1,76,48).scale(259,61,187.5).translate(0,cy,0))
  const lattice=(x,z,sign)=>[x,cy+sign*(9+60*sqrt(Math.max(0,1-(x/R)**2-(z/D)**2))),z]
  function rib(m,pts,w,h) {
    // Rectangular cast bars bent over the arched core; small bevels catch light.
    const verts=[],uv=[],idx=[], section=[[-1,-.67],[-.82,-1],[.82,-1],[1,-.67],
      [1,.67],[.82,1],[-.82,1],[-1,.67]]
    for(let i=0;i<pts.length;i++) {
      const tangent=vec(pts[Math.min(i+1,pts.length-1)]).sub(vec(pts[Math.max(0,i-1)])).normalize()
      const side=vec([0,1,0]).cross(tangent).normalize()
      const up=tangent.clone().cross(side).normalize()
      for(const [x,y] of section) {
        const j=verts.length/3
        verts.push(...vec(pts[i]).addScaledVector(side,x*w/2).addScaledVector(up,y*h/2).toArray())
        uv.push(x,y)
        if(i>0) {
          const k=j%8===7?j-7:j+1
          idx.push(j-8,k-8,k,j-8,k,j)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx); g.computeVertexNormals()
    add(m,g)
  }
  for(const s of [-1,1]) {
    rib(bronze,Array.from({length:97},(_,i)=>lattice(R*sin(i*tau/96),D*cos(i*tau/96),s)),17,11)
    for(let i=-4;i<=4;i++) {
      const z=41*i, edge=R*sqrt(1-(z/D)**2)
      rib(bronze,Array.from({length:39},(_,k)=>lattice(edge*cos(PI*k/38),z,s)),9.7,7)
    }
    for(let i=-4;i<=4;i++) {
      const x=i*58
      const depth=D*sqrt(1-(x/R)**2)
      rib(bronze,Array.from({length:33},(_,k)=>{
        const z=depth*cos(PI*k/32), bend=(1-(z/depth)**2)*(z/11)
        return lattice(x+(i%2?bend:-bend),z,s)
      }),9.25,7)
    }
    for(const k of [-1,1]) {
      rib(bronze,Array.from({length:43},(_,i)=>{
        const z=197*cos(i*PI/42), x=k*(20+.28*z)
        const p=lattice(x,z,s)
        p[1]+=s*(k>0?7:11)
        return p
      }),18,6)
      bar(bronze,[-271,cy+s*7,k*D],[271,cy+s*7,k*D],14,11)
      bar(bronze,[k*R,cy+s*7,-D],[k*R,cy+s*7,D],14,11)
    }
    for(const f of [-1,1]) {
      const local=(x,y,z)=>[s*x,cy+y,f*z]
      wire(bronze,[local(266,0,D),local(305,1,D),local(325,4,D+7),local(341,6,229)],13,19)
      ball(bronze,local(349,5,234),25,15,20)
      ball(bronze,local(371,5,244),16,11,12)
      for(const e of [-1,1]) {
        ball(lip,local(353,18,235+8*e),6,4,5)
        ball(dark,local(353,21,235+8*e),2.7,2,2.9)
        wire(lip,[local(348,16,235+10*e),local(331,19,233+16*e),local(317,12,228+21*e)],2.6)
        wire(bronze,[local(373,9,244+8*e),local(352,0,246+14*e),local(324,0,232+29*e),
          local(308,1,240+25*e)],2.65)
      }
      wire(dark,[local(380,7,235),local(384,7,241),local(381,7,251)],2)
    }
    for(const x of [-177,0,177]) {
      add(bronze,new T.CylinderGeometry(10,10,39,12).rotateZ(PI/2).translate(x,cy,s*213))
      add(lip,new T.CylinderGeometry(4,4,53,10).rotateZ(PI/2).translate(x,cy,s*213))
    }
  }
  const box=finish('龟背形网格状器',.774,.166,.525)

  // Repoussé tiger, facing left. The eye and two attachment holes pierce
  // the foil. The elongated eye-shaped markings are raised individually.
  const silhouette=[[1,46],[2,53],[6,57],[16,58],[18,56],[25,57],[23,60],[20,57],
    [18,61],[20,65],[25,67],[31,66],[36,62],[37,56],[34,54],[39,46],[43,33],
    [48,22],[55,16],[64,16],[70,18],[77,26],[82,32],[88,34],[90,32],[96,35],
    [104,37],[109,42],[108,50],[105,44],[100,38],[93,36],[87,38],[84,43],[83,49],
    [84,54],[90,59],[96,60],[101,57],[101,53],[98,53],[95,55],[91,52],[90,46],
    [93,42],[98,43],[100,47],[97,49],[94,47],[93,50],[97,52],[102,50],[106,55],[107,59],
    [111,58],[115,53],[116,45],[113,36],[108,31],[101,28],[92,26],[89,23],
    [98,24],[100,22],[97,16],[91,11],[91,7],[88,4],[78,3],[79,7],[86,13],
    [86,16],[80,13],[73,7],[63,4],[54,4],[48,7],[44,3],[39,2],[31,5],[28,7],
    [26,5],[23,7],[22,13],[24,15],[22,18],[25,20],[29,17],[32,13],[27,9],
    [33,10],[30,20],[26,28],[20,22],[15,19],[11,22],[10,26],[13,30],[19,35],
    [21,40],[16,39],[9,40],[4,42]]
  const contour=silhouette.flatMap(([x,y],i)=>{
    const [q,r]=silhouette[(i+1)%silhouette.length]
    return [.16,.84].map(k=>new T.Vector2(x+(q-x)*k,y+(r-y)*k))
  })
  const outline=new T.Shape(contour)
  function cut(points) { outline.holes.push(new T.Path(points.map(p=>new T.Vector2(...p)))) }
  cut([[16,50],[17,53],[22,54],[27,52],[30,48],[28,45],[26,46],[22,44],[20,46],[17,45]])
  cut(oval(42,10,1.75,1.65))
  cut(oval(86,11,1.66,1.73))
  const foil=new T.ExtrudeGeometry(outline,{depth:.30,bevelSize:.16,bevelThickness:.12,bevelSegments:3})
  const warp=(x,y)=>.105*sin(.35*x+.23*y)+.094*cos(.63*y-.43*x)
  const pts=foil.attributes.position
  for(let i=0;i<pts.count;i++) pts.setZ(i,pts.getZ(i)+warp(pts.getX(i),pts.getY(i)))
  foil.computeVertexNormals()
  add(gold,foil)
  function press(x,y,a,b,angle) {
    for(const [s,m,r,h] of [[1,lip,.36,.46],[.66,gold,.32,.48],[.24,lip,.25,.53]]) {
      const p=oval(0,0,a*s,b*s).map(([u,v])=>{
        const q=x+cos(angle)*u-sin(angle)*v, t=y+sin(angle)*u+cos(angle)*v
        return [q,t,warp(q,t)+h]
      })
      wire(m,p,r,24,true)
    }
  }
  for(const args of [[9,50,5.47,4.39,.02],[32,39,6,2.47,.66],[36,31,6,2.72,.83],
    [40,23,6,2.76,1],[47,16,6.22,2.28,1.22],[55,10,4.28,1.95,1.69],
    [65,10,4.31,2.41,1.87],[74,16,5.36,2.57,2.23],[81,23,5.51,2.26,2.42],
    [87,29,5,1.89,2.44],[105,34,4.61,1.61,.41],[19,28,7.24,1.8,.85],
    [29,62,4.75,2.02,-.43]]) press(...args)
  const tiger=finish('金箔虎形饰',.116,.067,.00152)
  return {staff,box,tiger}
}
