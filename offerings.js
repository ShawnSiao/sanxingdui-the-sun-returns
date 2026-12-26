import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Rounded back and two scalloped lips meeting at a sinuous aperture.
// One tinted mesh supplies shell, teeth and inset shadow, even at grazing angles.
function nacreSurface(ivory){
  const nacre=ivory.clone()
  nacre.name='海贝'
  nacre.onBeforeCompile=ivory.onBeforeCompile
  nacre.customProgramCacheKey=ivory.customProgramCacheKey
  nacre.vertexColors=true
  return nacre
}

export function fallingCowrie(M,i) {
  const body=new T.Mesh(cowrie(1,true,i*2.31).scale(1.049,1.0617,1.0126),nacreSurface(M.ivory))
  body.name='海贝'
  return body
}

function cowrie(k,slot,phase){
  const {sin,cos,sqrt}=Math,tau=2*Math.PI
  const body=[],tint=[],index=[]
  const shade=.849+.15*cos(phase),cream=.942+.058*sin(phase)
  const steps=slot?16:8
  for(let i=0;i<=steps;i++){
    const t=-1+2*i/steps,f=sqrt(1-.987*t*t),b=.995-.133*t
    const tooth=cos(i*2.93+.81*sin(phase)),u=.082*sin(4*t+1.01)
    const gap=.117+.034*tooth+.026*t
    const path=slot?[
      [u-gap,.947+.037*tooth,.89],[u-gap*.68,.767,.065],
      [u+gap*.62,.76,.048],[u+gap,.942+.037*tooth,.93]
    ]:[]
    for(let j=slot?1:0;j<(slot?11:10);j++){
      const a=tau*j/(slot?12:10)
      path.push([sin(a),cos(a),1-.174*Math.abs(sin(2*a+t*2+phase))])
    }
    if(slot)path.push([-.5,.866,.95])
    const n=path.length
    for(const [x,y,c] of path){
      body.push(.0102*k*f*b*x,.0081*k*f*y,.0159*k*t)
      const light=c*shade*(.862+.124*y)
      tint.push(light,light*cream,light*cream**2)
    }
    if(i)for(let j=0;j<n;j++){
      const a=i*n+j,b=i*n+(j+1)%n
      index.push(a,b,b-n,a,b-n,a-n)
    }
    if(i===0||i===steps)for(let j=1;j<n-1;j++){
      const a=i*n
      index.push(a,a+j+(i?1:0),a+j+(i?0:1))
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(body,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function offerings(M) {
  const root=new T.Group(), bins=new Map(), V=(...p)=>new T.Vector3(...p)
  const {timber,rope,wood,bronze,lip,dark,nephrite,ivory,terra,flag,black}=M
  const {PI,sin,cos,sqrt}=Math, tau=2*PI, H=.62
  let seed=283, spread=1,anchorX=0,anchorZ=0
  const rnd=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296
  function add(m,g,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
    if (!bins.has(m)) bins.set(m,[])
    g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z)
    // The mouth and foot grow around the vessel axis. The height of the
    // receiving rim and all world-space shell contacts stay unchanged.
    if(spread!==1){
      // The same shallow out-of-round displacement follows each cast rib and
      // its wall. Keep both the seating plane and the receiving rim level.
      const p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const u=p.getX(i)-anchorX,v=p.getZ(i)-anchorZ,h=p.getY(i)-H,a=Math.atan2(v,u)
        const d=spread*(1+.0064*cos(2*a+.32)+.0053*sin(3*a+4*h)+.0036*cos(5*a-3*h)
          +.0019*sin(11*a+7*h)+.0014*cos(17*a-4*h))
        p.setXYZ(i,anchorX+d*u,p.getY(i),anchorZ+d*v)
      }
    }
    bins.get(m).push(g.index ? g.toNonIndexed() : g)
  }
  const box=(m,x,y,z,w,h,d)=>add(m,new T.BoxGeometry(w,h,d),x,y,z)
  const ring=(m,x,y,z,r,a,n=44)=>add(m,new T.TorusGeometry(r,a,5,n),x,y,z,PI/2)
  const clay=(m,x,z,p)=>add(m,new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),96),x,H,z)
  function line(m,p,r,n=8) {
    const path=new T.CatmullRomCurve3(p.map(a=>V(...a)))
    add(m,new T.TubeGeometry(path,n,r,5))
  }
  for(const s of [-1,1]) {
    box(timber,s*.861,.288,0,.126,.576,.848)
    box(wood,0,.516,s*.409,2.087,.124,.103)
    box(M.red,0,.539,s*.466,2.076,.038,.015)
    box(black,0,.473,s*.466,2.072,.024,.015)
    for(const e of [-1,1]) {
      for(let k=0;k<7;k++) {
        const x=s*(.833+k*.012),z=.467*e
        line(rope,[[x,.482,z],[x,.481,z+e*.021],[x,.566,z+e*.023],
          [x,.62,z+e*.028],[x,.626,z-e*.052],[x,.603,z-e*.061]],.0058,10)
      }
      const z=.398*e,x=s*.888
      for(let k=0;k<3;k++) add(rope,new T.TorusGeometry(.025+k*.006,.0036,5,14),x,H+.015,z,PI/2,.2,k*.13)
    }
  }
  for(let j=-2;j<=2;j++) box(j%2?wood:timber,0,H-.036,.216*j,2.18,.072,.213)
  box(flag,0,H+.001,0,.673,.002,1.077)
  for(const s of [-1,1]) {
    box(black,s*.31,H+.003,0,.024,.002,1.074)
    box(M.linen,s*.291,H+.003,0,.007,.002,1.074)
    for(let j=-6;j<=6;j++){
      const x=j*.122,z=s*.468
      add(bronze,new T.CylinderGeometry(.029,.032,.022,16),x,.516,z,PI/2)
      add(lip,new T.SphereGeometry(1,12,8).scale(.014,.014,.008),x,.516,z+s*.011)
    }
    for(const y of [.049,.094,.388])box(bronze,s*.861,y,0,.151,.019,.854)
  }
  // Trumpet-mouth zun, high ring foot, flanged belly and projecting animal heads.
  spread=1.46
  clay(bronze,0,0,[[.103,0],[.118,.004],[.118,.017],[.107,.026],[.089,.09],[.09,.101],
    [.085,.108],[.099,.121],[.129,.153],[.146,.225],[.151,.253],[.153,.273],[.145,.292],
    [.119,.314],[.099,.319],[.084,.337],[.084,.357],[.096,.396],[.123,.451],
    [.158,.479],[.169,.485],[.177,.486],[.182,.491],[.183,.498],[.181,.5],[.169,.5],[.166,.496],
    [.116,.458],[.089,.398],[.078,.356],[.079,.329],[.132,.285],[.128,.186],[.004,.166]])
  for(const [r,h,w] of [[.117,.014,.004],[.092,.089,.004],[.093,.102,.004],[.126,.148,.004],
    [.146,.226,.004],[.15,.244,.003],[.15,.271,.004],[.14,.296,.003],
    [.085,.347,.004],[.086,.366,.002],[.17,.485,.003],[.182,.496,.002]]) ring(lip,0,H+h,0,r,w,88)
  for(const [r,h] of [[.113,.022],[.107,.033],[.089,.081],[.146,.222],[.151,.249],[.153,.265],
    [.085,.34],[.085,.353],[.13,.455],[.174,.486]])ring(dark,0,H+h,0,r,.0025,80)
  for(let j=0;j<6;j++) {
    const a=tau*j/6, p=(x,y,z)=>[x*cos(a)+z*sin(a),H+y,z*cos(a)-x*sin(a)]
    const ball=(m,x,y,z,rx,ry,rz)=>add(m,new T.SphereGeometry(1,12,8).scale(rx,ry,rz),...p(x,y,z),0,a)
    const thread=(q,r,m=lip)=>line(m,q.map(x=>p(...x)),r,q.length*2)
    for(const e of [-1,1]) {
      const ss=q=>q.map(([x,y,z])=>[x*e,y,z])
      ball(dark,.032*e,.193,.136,.021,.017,.005)
      ball(lip,.032*e,.193,.14,.013,.011,.007)
      ball(dark,.032*e,.193,.146,.006,.006,.003)
      thread(ss([[0,.189,.143],[.034,.219,.144],[.061,.212,.131],[.049,.201,.133]]),.004)
      thread(ss([[0,.178,.145],[.022,.166,.135],[.054,.177,.128],[.061,.194,.124]]),.003)
      thread(ss([[.065,.176,.128],[.05,.161,.126],[.031,.157,.128],[.029,.166,.129]]),.002)
      if(j%2===0) {
        ball(dark,.019*e,.276,.181,.009,.009,.006)
        ball(lip,.019*e,.276,.185,.005,.005,.006)
        thread(ss([[.011,.282,.185],[.026,.287,.176],[.04,.28,.162]]),.0039,lip)
        thread(ss([[.013,.29,.166],[.045,.318,.165],[.059,.287,.15],[.032,.282,.165],
          [.042,.299,.172]]),.0078,bronze)
        thread(ss([[.02,.298,.173],[.044,.324,.166],[.058,.301,.16]]),.0024,lip)
      }
    }
    if(j%2===0) {
      ball(bronze,0,.274,.164,.026,.03,.027)
      ball(bronze,0,.254,.186,.018,.013,.019)
      for(const x of [-.007,.007]) ball(dark,x,.255,.202,.003,.004,.004)
    }
    for(let k=0;k<7;k++) add(bronze,new T.BoxGeometry(.011,.011,.028),
      ...p(0,.15+.013*k,.133+.0026*k),0,a)
    for(const e of [-1,1]){
      thread([[.006*e,.157,.144],[.008*e,.19,.154],[.008*e,.228,.16]],.0019)
      // Scrolled borders follow the flare of the foot and the rounded shoulder.
      thread([[.022*e,.237,.147],[.03*e,.229,.146],[.046*e,.237,.143],
        [.06*e,.259,.14],[.04*e,.265,.147],[.029*e,.251,.151],[.04*e,.246,.148]],.0027,bronze)
    }
    for(let k=0;k<5;k++) {
      const t=a+k*tau/30
      const v=(r,h,d)=>[r*sin(t+d),H+h,r*cos(t+d)]
      line(lip,[v(.089,.371,-.076),v(.103,.409,-.045),v(.126,.453,0),
        v(.103,.409,.045),v(.089,.371,.076)],.0024,10)
      line(dark,[v(.091,.375,0),v(.097,.395,0),v(.114,.428,0)],.0024,4)
      line(bronze,[v(.133,.457,-.08),v(.144,.467,-.064),v(.153,.474,0),
        v(.144,.467,.064),v(.133,.457,.08)],.0031,7)
      line(lip,[v(.111,.027,-.088),v(.096,.073,0),v(.111,.027,.088)],.0023,4)
    }
  }
  // The slotted cowries face up in the bowl and in the half-loaded reed basket.
  spread=1
  const bx=.53,bz=.076
  clay(rope,bx,bz,[[.11,.004],[.124,.015],[.165,.154],[.159,.162],[.15,.152],[.113,.021]])
  for(let i=0;i<17;i++) ring(rope,bx,H+.019+.0085*i,bz,.124+.00255*i,.0046)
  ring(wood,bx,H+.162,bz,.163,.009)
  for(let j=0;j<28;j++) {
    const a=tau*j/28
    line(M.pale,[.015,.065,.108,.161].map(h=>[bx+(.124+h*.29)*sin(a),H+h,bz+(.124+h*.29)*cos(a)]),.0038,5)
  }
  const nacre=nacreSurface(ivory)
  function shells(x,y,z,r,count) {
    add(M.pale,new T.CylinderGeometry(r,r*.93,.019,40),x,y-.019,z)
    for(let j=0;j<count;j++) {
      const a=j*2.39996+2.13, d=.96*r*sqrt(j/count)
      add(ivory,new T.SphereGeometry(1,7,5).scale(.011,.008,.015),
        x+d*sin(a),y-.008,z+d*cos(a),.209,a-.16)
    }
    for(let j=0;j<count;j++) {
      const a=j*2.39996, d=r*sqrt(j/count), k=.8+.32*rnd()
      const t=rnd()*tau, cx=x+d*sin(a),cz=z+d*cos(a),cy=y+.001+.005*rnd()-.005*d/r
      const slot=rnd()<.77
      add(nacre,cowrie(k,slot,a+t),cx,cy,cz,.093*sin(a),t,.31*cos(3*t))
    }
  }
  shells(0,H+.451,0,.142,151)
  shells(bx,H+.073,bz,.131,93)
  // Shoulder-handled lei with a domed cover.
  const x=-.588,z=.063
  anchorX=x;anchorZ=z;spread=1.29
  clay(dark,x,z,[[.091,0],[.098,.011],[.086,.054],[.139,.123],[.155,.199],
    [.158,.24],[.152,.266],[.119,.283],[.076,.293],[.068,.312],[.083,.347],
    [.091,.35],[.083,.365],[.026,.388],[.019,.397],[.036,.404],[.036,.416],[0,.416]])
  for(const [h,r] of [[.014,.096],[.056,.087],[.124,.14],[.208,.156],[.243,.157],[.266,.151],[.314,.071],[.351,.09]]) {
    ring(h===.243||h===.124?lip:bronze,x,H+h,z,r,.005)
  }
  for(let i=0;i<24;i++) {
    const t=tau*i/24
    line(bronze,[[.093,.061,0],[.144,.136,.081],[.153,.188,0],[.158,.221,-.072],
      [.153,.264,0]].map(([r,h,a])=>[x+r*sin(t+a),H+h,z+r*cos(t+a)]),.0028)
    line(lip,[[.078,.292,-.083],[.119,.284,0],[.151,.268,-.079]].map(
      ([r,h,a])=>[x+r*sin(t+a),H+h,z+r*cos(t+a)]),.0021,6)
    add(bronze,new T.SphereGeometry(.009,9,6),x+.157*sin(t+.041),H+.225,z+.157*cos(t+.041))
  }
  for(const s of [-1,1]) {
    add(bronze,new T.TorusGeometry(.037,.009,7,24),x+s*.158,H+.229,z)
    add(lip,new T.TorusGeometry(.042,.005,6,24),x+s*.185,H+.165,z,0,PI/2)
  }
  spread=1
  // Serrated flanges, haft perforation and forked edge of a jade zhang.
  const edge=[[-.38,.028],[-.25,.032],[-.238,.076],[-.222,.042],[-.206,.067],
    [-.188,.042],[-.152,.043],[.286,.063],[.406,.097],[.334,.008],[.379,-.087],
    [.259,-.069],[-.183,-.041],[-.202,-.066],[-.222,-.043],[-.235,-.069],[-.25,-.032],[-.38,-.028]]
  const outline=new T.Shape(edge.map(p=>new T.Vector2(...p)))
  const hole=new T.Path()
  hole.absarc(-.289,0,.012,0,tau,false)
  outline.holes.push(hole)
  for (const i of [-1,1]) box(timber,-.106+i*.213,H+.008,.333+i*.027,.036,.015,.163)
  add(nephrite,new T.ExtrudeGeometry(outline,{depth:.012,bevelThickness:.002,bevelSize:.002,bevelSegments:2}),
    -.106,H+.017,.333,-PI/2,-.129)
  for(const n of [-.19,-.182,-.171,-.14,-.132]) {
    add(nephrite,new T.BoxGeometry(.003,.002,.081),-.106+n*cos(.129),H+.031,.333+n*sin(.129),0,-.129)
  }
  for(const side of [-1,1]) {
    const x=side*.838,z=-.228
    clay(terra,x,z,[[.061,0],[.073,.011],[.06,.046],[.139,.089],[.133,.101],[.124,.087],[.01,.062]])
    for(let i=0;i<17;i++) {
      const t=i*2.4, d=.027*sqrt(i)
      add(side>0 ? M.bamboo:terra,new T.SphereGeometry(.027+rnd()*.01,9,7),x+d*sin(t),H+.157-.065*d/.11,z+d*cos(t))
    }
  }
  for(const [mat,parts] of bins) {
    const mesh=new T.Mesh(mergeGeometries(parts),mat)
    mesh.name='祭案 · '+mat.name
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
  return root
}
