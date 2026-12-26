import * as T from 'three'
import { buildingTools } from './settlement.js'

// Individual castings in centimetres, returned as separate, metre-scale mounts.
// The placing of these mounts in the story is speculative.
export function emblems(M){
  const {builder}=buildingTools(M)
  const {bronze:B,lip:L,dark:D,red:R}=M
  const tau=Math.PI*2,V=(...a)=>new T.Vector3(...a)
  function finish(F,w,h,d,centerDepth=false){
    const out=F.finish(),box=new T.Box3().setFromObject(out,true)
    const size=box.getSize(V()),center=box.getCenter(V())
    for(const o of out.children){
      o.geometry.translate(-center.x,-box.min.y,centerDepth?-center.z:0)
      o.geometry.scale(w?w*.01/size.x:.01,h*.01/size.y,d?d*.01/size.z:.01)
    }
    return out
  }
  function orb(F,m,x,y,z,w,h,d,n=16){
    F.solid(m,new T.SphereGeometry(1,n,n/2),x,y,z,w,h,d)
  }
  function tube(F,m,pts,r,n=pts.length*3,sides=6){
    const path=new T.CatmullRomCurve3(pts.map(a=>V(...a)))
    F.solid(m,new T.TubeGeometry(path,n,r,sides),0,0,0)
  }
  function relief(F,m,shape,depth,bevel,map=(x,y,z)=>[x,y,z]){
    const g=new T.ExtrudeGeometry(shape,{depth,bevelSegments:2,bevelSize:bevel,bevelThickness:bevel,curveSegments:9})
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setXYZ(i,...map(p.getX(i),p.getY(i),p.getZ(i)-depth*.5))
    g.computeVertexNormals()
    F.solid(m,g,0,0,0)
  }
  function shell(F,m,rings){
    const points=[],uv=[],idx=[],n=rings[0].length
    for(const [i,ring] of rings.entries())for(const [j,v] of ring.entries()){
      points.push(...v)
      uv.push(j/n,i/(rings.length-1))
      if(i){
        const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n
        idx.push(a,a+n,b,b,a+n,b+n)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx)
    g.computeVertexNormals()
    F.solid(m,g,0,0,0)
  }
  const circle=(n,fn)=>Array.from({length:n},(_,i)=>fn(Math.cos(i*tau/n),Math.sin(i*tau/n)))

  // K2②:141. A hollow neck, separate mandible and long, deeply hooked maxilla.
  function largeHead(){
    const F=builder('铜鸟首')
    // Height, width radius, front and back contour of the casting.
    const levels=[[0,6.32,7,-7],[.37,6.44,7.1,-7],[3,6.39,7.22,-7.21],[7,6.62,7.8,-7.64],
      [10,7,8.6,-8.17],[14,7.53,9.76,-8.94],[17,8,11.18,-9.55],[21,8.57,13,-10.15],
      [25,8.91,13.87,-10.16],[29,9.16,14.27,-9.71],[32,8.64,14.69,-8.53],
      [35,7.91,14.74,-6.61],[37.6,6.94,14.24,-3.69],[39,5.33,13.8,.33],
      [39.91,3.25,12.56,4.68],[40.21,1.65,11.79,7.15],[40.3,.05,9.51,9.38]]
    function band([y,r,f,b],inset){
      return circle(36,(c,s)=>[(r-inset)*c,y,(f+b)/2+((f-b)/2-inset)*s])
    }
    shell(F,B,[...levels.map(a=>band(a,0)),...levels.slice(0,-1).reverse().map(a=>band(a,.46)),band(levels[0],0)])
    function surface(z,y,offset=0){
      const i=Math.max(1,levels.findIndex(v=>v[0]>=y)),a=levels[i-1],b=levels[i]
      const [_,r,f,rear]=a.map((v,k)=>T.MathUtils.lerp(v,b[k],(y-a[0])/(b[0]-a[0])))
      return r*Math.sqrt(Math.max(.02,1-((2*z-f-rear)/(f-rear))**2))+offset
    }
    function jaw(profile){
      const side=x=>Math.sign(x)*Math.pow(Math.abs(x),.76)
      shell(F,B,profile.map(([y,r,f,b])=>circle(32,(c,s)=>[
        r*side(c)*(1-.19*s),y,(f+b)/2+(f-b)/2*side(s)
      ])))
    }
    jaw([[15.19,.03,19.7,19.6],[15.51,.48,20.13,19.54],[16.8,1.03,22.29,19.66],
      [18.91,1.82,24.46,19.47],[20.71,2.71,25.73,18.23],[21.86,3.09,26.41,15.51],
      [22.56,3.85,26.69,10.05],[24,4.49,27.22,8.35],[27.37,5.17,27.83,8.48],
      [32,5.41,27.95,8.61],[35,5.18,27.71,10.11],[36.24,4.78,27.48,14.31],
      [37.32,3.82,27.32,18.46],[38.13,2.4,27.12,21.9],[38.48,.67,26.95,25.43],
      [38.55,.03,26.72,26.67]])
    jaw([[11.46,.04,11.73,11.57],[12.36,.93,11.11,7.56],[13.74,2.31,10.69,6.23],
      [15.58,3.11,11.84,5.62],[17.53,3.83,14.3,5.31],[18.92,4.04,16.51,5.86],
      [19.91,4.06,18.72,6.35],[20.84,4.29,17.31,6.44],[21.43,4.34,15.39,7.31],
      [22.34,4.46,14.14,7.67],[24.61,.08,10.41,10.37]])
    for(const s of [-1,1]){
      const on=(z,y,h=.17)=>[s*surface(z,y,h),y,z]
      const detail=(m,points,r,h)=>tube(F,m,points.map(([z,y])=>on(z,y,h)),r)
      const outline=[[12,32.32],[8.16,33.26],[3.68,32.85],[-.73,30.59],[-3.55,26.64],[-4.51,21],
        [-3.76,18.23],[-3.24,21.61],[-1.39,23.44],[3.47,24.39],[8.13,26.51],[10.52,29.23],[12,32.32]]
      detail(L,outline,.38,.14)
      const iris=[ [10.11,31.03],[6.5,31.8],[3.69,31.44],[.54,29.81],[-.62,27.21],
        [.61,25.29],[4.21,25.62],[7.86,27.06],[9.72,29.46],[10.11,31.03] ]
      detail(R,iris,.29,.18)
      const pupil=new T.Shape()
      pupil.moveTo(9.73,30.94).bezierCurveTo(6.23,32.47,1.05,30.44,.13,27.8)
        .bezierCurveTo(-.74,25.63,1.87,25.09,5,26.13).quadraticCurveTo(8.89,27.51,9.73,30.94)
      relief(F,L,pupil,.44,.12,(z,y,t)=>on(z,y,t+.24))
      detail(D,[[11.59,34.04],[6.1,35.06],[.88,33.94],[-3.27,30.65],[-5.54,26.54]],.31,.09)
      tube(F,R,[[s*5.52,24.32,10.76],[s*4.11,22.91,13.45],[s*3.64,22.49,16.61],
        [s*3.17,21.76,19.76],[s*2.27,20.37,20.08],[s*1.41,18.97,19.99]],.27)
      const ear=new T.Shape()
      ear.moveTo(-6.36,19.45).quadraticCurveTo(-12.61,17.73,-12.76,11.96)
        .quadraticCurveTo(-10.47,13.69,-6.93,13.42).closePath()
      relief(F,B,ear,1.93,.22,(z,y,t)=>[s*3.11-t,y,z])
      const bore=on(.08,1.47,.03)
      orb(F,D,...bore,.16,.57,.57)
      const bevel=new T.TorusGeometry(.57,.105,5,16)
      F.solid(L,bevel,...bore,1,1,1,new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2))
    }
    return finish(F,19.6,40.3,38.8)
  }

  // K2②:124. A thin rhombus with four actual perforations, a recessed annulus
  // around the pupil and shallow ridges extending horizontally from the iris.
  function eyePlate(){
    const F=builder('菱形铜眼形器')
    const frame=new T.Shape()
    frame.moveTo(-29,0).lineTo(0,12.5).lineTo(29,0).lineTo(0,-12.5).closePath()
    const cut=new T.Path()
    cut.moveTo(-24,0).lineTo(0,-10.3).lineTo(24,0).lineTo(0,10.3).closePath()
    frame.holes.push(cut)
    for(const [x,y] of [[-26.1,0],[26.1,0],[0,11.28],[0,-11.28]]){
      const h=new T.Path()
      h.absarc(x,y,.43,0,tau,false)
      frame.holes.push(h)
    }
    relief(F,B,frame,.25,.033,(x,y,z)=>[x,y,z+.16])
    const profile=[[8.79,2.8],[8.4,2.61],[7.88,2],[7.14,1.86],[6.36,2.14],[5.43,3.29],
      [4.23,4.08],[3.11,4.61],[1.68,4.9],[.014,5]]
    const bands=[circle(64,(c,s)=>{
      const r=1/(Math.abs(c)/24+Math.abs(s)/10.3)
      return [r*c,r*s,.16]
    }),...profile.map(([r,h])=>circle(64,(c,s)=>[c*r,s*r,h]))]
    const skin=bands.map(a=>a.map(([x,y,z])=>[x,y,z+.125]))
    const back=bands.map(a=>a.map(([x,y,z])=>[x,y,z-.125])).reverse()
    // From the perimeter here the surface travels inward, so reverse its winding.
    shell(F,B,[...skin,...back].map(a=>a.reverse()))
    for(const s of [-1,1])tube(F,L,[[s*8.82,0,2.84],[s*11.72,0,2.39],[s*23.99,0,.29]],.186,7)
    return finish(F,58,25,5)
  }
  function smallBird(){
    const F=builder('三冠羽铜鸟')
    const foot=new T.Shape()
    foot.moveTo(-.49,0).lineTo(.41,0).lineTo(.66,.26).quadraticCurveTo(.38,.75,.69,1.17)
      .lineTo(-.56,1.48).quadraticCurveTo(-.22,.81,-.51,.65).lineTo(-.83,.44).closePath()
    relief(F,B,foot,.64,.05,(z,y,t)=>[-t,y,z])
    const silhouette=new T.Shape()
    silhouette.moveTo(-.12,.94).bezierCurveTo(-1.73,1.27,-1.81,2.21,-1.64,2.95)
      .lineTo(-.68,3.12).bezierCurveTo(.23,3.4,-.26,4.64,.18,5.54)
      .quadraticCurveTo(.69,6.51,1.89,6.17).quadraticCurveTo(3.56,5.79,3.31,4.68)
      .quadraticCurveTo(3.08,5.03,2.44,4.8).bezierCurveTo(1.19,4.3,1.88,3.37,1.58,2.22)
      .quadraticCurveTo(1.46,1.21,-.12,.94)
    const wing=new T.Path()
    wing.absarc(-.46,2.17,.45,0,tau,false)
    silhouette.holes.push(wing)
    relief(F,B,silhouette,1.4,.055,(z,y,t)=>[-t*(1.04-.035*z),y,z])
    const heart=new T.Shape()
    heart.moveTo(0,0).bezierCurveTo(-.41,.36,-.71,.81,-.38,.99)
      .quadraticCurveTo(-.17,1.11,0,.92).quadraticCurveTo(.28,1.16,.47,.98)
      .quadraticCurveTo(.75,.72,0,0)
    for(let k=-1;k<=1;k++){
      const a=k*.71,b=1.12-Math.abs(k)*.24
      tube(F,B,[[a*.38,5.92,1.18],[a*.83,6.5,.88],[a*1.12,6.93,.74]],.157,7)
      relief(F,L,heart,.17,.037,(x,y,t)=>[a*1.12+.68*x+k*.34*y,6.86+b*y,.77+t-y*.12])
      tube(F,B,[[k*.39,2.5,-.98],[k*.83,2.69,-1.76],[a*1.85,3.4,-2.88]],.22,7)
      relief(F,B,heart,.19,.041,(x,y,t)=>[a*1.81+x*.94+k*.27*y,3.34+.69*y+t,-2.78-.87*y+t])
    }
    for(const s of [-1,1]){
      orb(F,D,s*.752,5.37,1.38,.087,.49,.49,12)
      orb(F,L,s*.832,5.37,1.38,.081,.31,.31,12)
      const wing=new T.Shape()
      wing.moveTo(.33,2.63).quadraticCurveTo(-1.76,2.62,-3.11,3.62)
        .quadraticCurveTo(-2.35,1.27,-.08,1.57).lineTo(.38,1.81).closePath()
      relief(F,B,wing,.074,.038,(z,y,t)=>[s*.813-t,y,z])
      for(let j=0;j<2;j++)tube(F,L,[[s*.917,1.84+j*.41,-.14],[s*.942,2.08+j*.28,-1.51],
        [s*.893,2.75+j*.16,-2.44]],.063,7)
      tube(F,L,[[s*.748,4.11,1.62],[s*.83,3.73,1.18],[s*.826,3.91,.79]],.082,5)
    }
    for(const [z,y,r] of [[3.05,4.39,.54],[-2.57,2.62,.61]]){
      F.solid(B,new T.TorusGeometry(r,.055,6,18),0,y,z)
    }
    return finish(F,4.5,8,0)
  }

  // K2③:4附1 and K2②:70附9. Paths follow the silhouettes in the excavation
  // report, figs. 17–19. The openings are cut all the way through the casting.
  function birdPlate(){
    const F=builder('镂空铜鸟形饰')
    const s=new T.Shape()
    s.moveTo(-4.9,0).bezierCurveTo(-4.7,4.14,-4.18,6.18,-.88,7.76)
      .bezierCurveTo(-1.72,10.9,1.64,11.3,1.43,9.82).lineTo(1.08,9.06)
      .quadraticCurveTo(.17,9.92,.26,8.69).bezierCurveTo(1.48,7.91,2.13,9.64,2.23,11.94)
      .quadraticCurveTo(2.38,12.67,2.95,13.31).lineTo(3.12,15.88)
      .quadraticCurveTo(3.49,16.7,3.91,15.93).lineTo(3.86,13.63)
      .quadraticCurveTo(5.41,13.62,5.23,12.03).lineTo(4.49,12.51)
      .bezierCurveTo(3.34,12.31,3.78,9.59,2.65,7.83)
      .bezierCurveTo(1.77,6.65,.43,6.91,-.22,6.46)
      .quadraticCurveTo(-4.24,4.35,-4.9,0)
    const hole=new T.Path()
    hole.absarc(3.51,15.42,.175,0,tau,false)
    s.holes.push(hole)
    relief(F,B,s,.289,.029)
    tube(F,L,[[-4.34,2.86,.144],[-3.35,4.98,.144],[-.83,6.75,.144],[1.62,7.7,.144],
      [2.62,9.88,.144],[3.23,12.31,.144],[4.48,13.07,.144]],.083,21)
    return finish(F,0,16.6,.35,true)
  }
  function phoenix(){
    const F=builder('小型铜凤鸟饰')
    const s=new T.Shape()
    s.moveTo(-3.12,13.2).bezierCurveTo(.44,11.71,2.84,9.67,2.84,5.17)
      .quadraticCurveTo(3.06,.03,.51,.03).quadraticCurveTo(-.62,.16,.18,.8)
      .quadraticCurveTo(.89,1.59,.32,2.53).quadraticCurveTo(-.64,2.7,-1.13,1.29)
      .quadraticCurveTo(-2.44,3.16,-1.97,5.42).bezierCurveTo(-1.93,8.45,-1.58,11.28,-3.12,13.2)
    const opening=new T.Path()
    opening.moveTo(.85,.94).quadraticCurveTo(2.56,2.17,2.04,5.59)
      .bezierCurveTo(1.44,6.81,1.04,5.08,1.47,4.62)
      .quadraticCurveTo(.77,4.79,.38,3.89).lineTo(1.13,3.37).closePath()
    const eyeHole=new T.Path()
    eyeHole.absarc(-1.14,3.69,.213,0,tau,false)
    s.holes.push(opening,eyeHole)
    relief(F,B,s,.244,.026)
    for(let j=0;j<2;j++)tube(F,L,[[-1.95+j*.41,11.81,.121],[-1.27+j*.96,10.19,.121],
      [-.81+j*1.36,7.08,.121],[-.96+j*1.15,5.29,.121],[-.59+j*.88,4.97,.121]],.068,12)
    return finish(F,0,13.2,.3,true)
  }

  return {head:largeHead(),bird:smallBird(),eye:eyePlate(),pendant:birdPlate(),phoenix:phoenix()}
}
