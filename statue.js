import * as T from 'three'

// Hand-built interpretation. Profile and dress layout after figure 1 of
// 《三星堆服饰文化探讨》, 四川文物 2001(2), checked against museum photographs.
// Horizontal sections are in thousandths of a world unit, +Z is the front.
export function makeStatue(M) {
  const figure = new T.Group()
  figure.name = '青铜大立人像'
  const shell = new T.Group()
  shell.scale.setScalar(0.001)
  figure.add(shell)
  const { bronze: B, lip: L, dark: D, jade: J } = M
  const { sin, cos, PI, abs, max, min } = Math
  const tau = 2 * PI
  const v = a => new T.Vector3(...a)
  const mix = (a, b, t) => a + (b - a) * t
  const span = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i))
  function part(g, mat = B, parent = shell) {
    const mesh = new T.Mesh(g, mat)
    parent.add(mesh)
    return mesh
  }
  function bundle(x = 0, y = 0, z = 0, a = 0, parent = shell) {
    const g = new T.Group()
    g.position.set(x, y, z)
    g.rotation.y = a
    parent.add(g)
    return g
  }
  function relief(points, radius = 2, mat = L, parent = shell, segments, closed = false, sides = 5) {
    const curve = new T.CatmullRomCurve3(points.map(v), closed)
    const steps = segments ?? max(points.length, 6)
    return part(new T.TubeGeometry(curve, steps, radius, sides, closed), mat, parent)
  }
  function oval(point, x, y, z, mat = B, parent = shell, segments = 14) {
    const m = part(new T.SphereGeometry(1, segments, Math.round(segments * 0.65)), mat, parent)
    m.position.set(...point)
    m.scale.set(x, y, z)
    return m
  }
  // Continuous closed rings keep normals independent of the UV cut.
  function skin(rows, n, at, mat = B, parent = shell, caps = false, loop = false) {
    const pos = [], uv = [], faces = []
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < n; i++) {
        pos.push(...at(i / n * tau, j))
        uv.push(i / n, j / (rows - 1))
        if (j === rows - 1 && !loop) continue
        const a = j * n + i, b = j * n + (i + 1) % n
        const d = (j + 1) % rows * n
        faces.push(a, b, d + i, b, d + (i + 1) % n, d + i)
      }
    }
    if (caps) {
      for (const top of [false, true]) {
        const offset = top ? (rows - 1) * n : 0
        const ix = pos.length / 3
        const center = new T.Vector3()
        for (let i = 0; i < n; i++) {
          const p = new T.Vector3().fromArray(pos, 3 * (offset + i))
          center.add(p)
          pos.push(...p.toArray())
          uv.push(i / n, 0.5)
          const a = ix + i, b = ix + (i + 1) % n
          faces.push(ix + n, top ? a : b, top ? b : a)
        }
        pos.push(...center.divideScalar(n).toArray())
        uv.push(0.5, 0.5)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(faces)
    g.computeVertexNormals()
    return part(g, mat, parent)
  }
  const section = (a, [y, w, d = w, x = 0, z = 0], p = 2) => {
    const q = (abs(sin(a)) ** p + abs(cos(a)) ** p) ** (-1 / p)
    return [x + sin(a) * q * w, y, z + cos(a) * q * d]
  }
  function loft(profile, mat = B, p = 2, parent = shell, n = 32) {
    return skin(profile.length, n, (a, j) => section(a, profile[j], p), mat, parent, true)
  }
  function plate(path, depth, mat = B, parent = shell, bevel = 2) {
    const s = new T.Shape(path.map(([x, y]) => new T.Vector2(x, y)))
    return part(new T.ExtrudeGeometry(s, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }), mat, parent)
  }

  function sheet(n,m,at,mat=B,reverse=false,parent=shell){
    const pos=[],uv=[],index=[]
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      pos.push(...at(i/n,j/m,i,j));uv.push(i/n,j/m)
      if(i<n&&j<m){
        const a=j*(n+1)+i,b=a+n+1
        if(reverse)index.push(a,b,a+1,a+1,b,b+1)
        else index.push(a,a+1,b,a+1,b+1,b)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(index);g.computeVertexNormals()
    return part(g,mat,parent)
  }
  function interpolate(keys,x){
    let j=1
    while(j<keys.length-1&&keys[j][0]<x)j++
    const a=keys[j-1],b=keys[j]
    const t=max(0,min(1,(x-a[0])/(b[0]-a[0])))
    return b.slice(1).map((y,k)=>mix(a[k+1],y,t))
  }

  // Each side of the pedestal reads as one face. Adjacent views share
  // the same four swept corner supports. The arch remains open below.
  loft([[0,247,250],[4,249,252.59],[18,248,251],[340,211],[363,208],[370,206]],B,42,shell,48)
  loft([[361,208],[365,210],[371,208]],B,40)
  loft([[860,167],[866,173],[876,173]],B,36)
  loft([[918,173],[924,174],[946,174],[951,170]],B,36)
  for(const s of [-1,1]){
    part(new T.BoxGeometry(345,45,94),B).position.set(0,897,s*125.5)
    part(new T.BoxGeometry(297,41,2),D).position.set(0,896,s*78)
  }
  const leg=[
    [368,91,206],[376,80,208],[396,70,199],[434,61,184],
    [472,55,173],[519,49,162],[562,42,155],[595,34,151],
    [616,24,151],[626,14,151],[630,0,151],[658,0,151]]
  const legShape=([y,a,b])=>[y,(b-a)/2,(b-a)/2,(a+b)/2,(a+b)/2]
  const curl=[[370,137,207],[389,151,209],[418,167,208],[455,168,207],
    [491,163,204],[509,161,199],[514,161,192]]
  for(let k=0;k<4;k++){
    const side=bundle(0,0,0,k*PI/2)
    loft(leg.map(legShape),B,14,side,24)
    loft(curl.map(legShape),B,12,side,20)
    const shoulderHalf=[[0,777],[33,748],[72,789],[66,808],[45,791],[45,809],
      [62,845],[87,867],[139,867],[146,844],[146,779],[144,732],[146,645],
      [147,596],[142,578],[94,584],[55,597],[32,618],[16,630],[0,630]]
    const bridge=plate(shoulderHalf.concat(shoulderHalf.slice(1,-1).reverse().map(([x,y])=>[-x,y])),54,B,side,2)
    bridge.position.z=94
    for(const s of [-1,1]){
      const pts=(p,z=151)=>p.map(([x,y])=>[s*x,y,z])
      const carve=(p,r,mat=B,z=151,n=20,close=false)=>relief(pts(p,z),r,mat,side,Math.ceil(n*.75),close,5)
      // Upper inward-facing C spirals form the animal's ears.
      carve([[31,739],[75,785],[79,802],[68,817],[55,812]],4.3,B,152,17)
      carve([[54,812],[84,839],[122,839],[142,824],[138,762],[120,699]],4.3,B,152,20)
      carve([[65,719],[96,750],[110,793],[105,807],[93,814]],3.1,J,151,14)
      carve([[93,814],[113,817],[125,810],[127,787],[121,759],[109,739]],3.1,J,151,16)
      carve([[68,724],[81,751],[97,746],[106,733],[101,716],[87,717],[87,727]],4.4,B,153)
      carve([[0,764],[35,735],[68,706],[109,685],[130,679],[143,706],[145,765]],6.2,B,153)
      // Tapered brow, hollow orbital border and round raised pupil.
      const eye=[[13,737],[33,719],[70,697],[97,681],[116,667],[120,624],[96,635],
        [68,652],[28,685],[14,707]]
      carve(eye,3.4,J,152,27,true)
      const orbit=plate(eye.map(([x,y])=>[s*x,y]),3,J,side,1)
      orbit.position.z=151
      oval([s*79,663,155],23,23,6,B,side,12)
      oval([s*80,664,160],13,14,3,D,side,10)
      oval([s*80,664,162],9,10,3,B,side,9)
      carve([[11,739],[42,712],[83,692],[112,673],[126,643],[125,620]],4.5,B,155)
      carve([[0,642],[27,641],[46,627],[51,610]],3.8,B,153)
      // Narrow recessed track follows the trunk as it bends out and up.
      function line(points,r,m){
        const path=points.map(([x,y])=>{
          const [,z]=interpolate(leg,y)
          return [s*x,y,z+1]
        })
        relief(path,r,m,side,17,false,5)
      }
      line([[51,610],[59,574],[71,523],[84,468],[108,426],[141,403],[165,406]],4.8,B)
      line([[90,567],[97,544],[111,488],[129,453],[147,444],[159,453]],3.7,J)
      line([[82,568],[75,586],[84,598],[111,595],[128,555],[144,492],[155,480]],4.5,B)
      line([[138,489],[154,476],[168,490]],2.8,B)
      for(let j=0;j<7;j++){
        const y=410+j*28
        const [x,z]=interpolate(leg,y)
        const g=part(new T.BoxGeometry(11,3,8),J,side)
        g.position.set(s*(x+6),y,z-1)
      }
    }
  }

  // Anklets, instep and individual squared-off toes.
  for (const s of [-1,1]) {
    const foot = bundle(68*s,0,-25,s*0.045)
    loft([[950,52,102,0,47],[957,57,107,0,48],[981,56,101,0,43],[1002,50,76,0,21],
      [1022,41,53],[1045,37,42],[1090,40,47],[1180,51,57],[1280,53,61]], B, 2.8, foot, 24)
    loft([[1035,38,46],[1040,44,48],[1048,44,48],[1053,40,44]],L,2,foot,20)
    for (let i=0;i<5;i++) {
      const toe = bundle(s*(-41+i*21),0,123-i*5,0,foot)
      const w = i === 0 ? 14 : 11
      loft([[950,w-1,37],[954,w,43],[971-i,w,41],[980-i,w-1,34],[988-i,8,20,0,-11]], B, 3.7, toe, 12)
      oval([0,976-i,26],w*0.72,2.5,10, L, toe, 8)
    }
  }

  // The three hems overlap. The back hem sweeps down to two pointed corners.
  const dress = [[1190,169,150],[1202,169,150],[1519,136,124],[1570,132,122],
    [1580,132,122],[1583,137,127],[1610,133,124],[1830,110,109],[2030,94,91],
    [2217,91,88],[2257,93,91],[2280,102,96],[2348,119,104],[2403,120,99],
    [2443,107,81],[2455,82,73],[2460,63,62]]
  const clothAt = (a, y, offset = 0) => {
    const j = max(1,dress.findIndex(d => d[0]>= y))
    const [y1,w1,d1] = dress[j-1], [y2,w2,d2] = dress[j]
    const t = (y-y1)/(y2-y1)
    return section(a,[y,mix(w1,w2,t)+offset,mix(d1,d2,t)+offset],2.35)
  }
  // The long rear panel, with its two pointed corners, hangs free of
  // the shorter front panel. Preserve the opening visible in profile.
  loft(dress,B,2.35,shell,64)
  function backHem(u,v,offset=0){
    const a=PI/2+.04+(PI-.08)*u
    const drop=94+88*abs(sin(a))**4
    const y=1190-drop*(1-v)+17*v
    return section(a,[y,166+drop*.117*(1-v)+offset,147+drop*.139*(1-v)+offset],2.35)
  }
  sheet(48,5,(u,v)=>backHem(u,v),B)
  sheet(48,5,(u,v)=>backHem(u,v,-5),B,true)
  sheet(48,1,(u,v)=>backHem(u,0,-5+v*5),B)
  for(const stop of [0,1])sheet(1,6,(u,v)=>backHem(stop,v,-5*u),B,stop===0)
  for(const v of [.164,.211])relief(span(47,t=>backHem(t,v,.22)),1.66,J,shell,48)
  const gownBand = (y,h=6,m=B) => skin(4,64,(a,i) =>
    clothAt(a,y+h*[0,.23,.79,1][i],[0,2.1,2.1,0][i]),m)
  for(const y of [1191,1235,1246,1396,1415,1533,1551,1586])gownBand(y,y===1586?9:4,y===1551?J:B)
  for(const turn of [0,PI]){
    const angle=a=>turn===0?a:PI-a
    // Draw incisions and adjacent raised edges on the surface itself.
    // Sampling the curve in unwrapped coordinates prevents the ends of a
    // long horizontal incision from cutting through the body of the casting.
    const embroidery=(points,r=1.53,mat=J,steps,closed=false)=>{
      const n=steps??max(points.length*2,7)
      const curve=new T.CatmullRomCurve3(points.map(([a,y])=>v([a*115,y,0])),closed)
      const at=t=>{
        const p=curve.getPoint(t)
        return clothAt(angle(p.x/115),p.y,.42)
      }
      relief(span(n,t=>at(t*(closed?(n+.09)/(n+1):1))),r,mat,shell,n+(closed?1:0),closed,4)
    }
    for(const a of [-1.45,-.88,-.81,-.29,-.22,1.48]){
      const to=a<-.8?2291:2210
      embroidery([[a,1602],[a,1830],[a,2010],[a,to]],1.55,J,18)
    }
    // Pairs of eyes and the saw-tooth crest alternate with plain panels.
    for(let i=0;i<6;i++){
      const y=1604+i*116
      for(const h of [0,72])embroidery([[-1.44,y+h],[-1.21,y+h],[-.88,y+h]],1.4)
      for(const h of [18,54]){
        embroidery(span(8,u=>[-1.051+.118*cos(5.62*u),y+h+13*sin(5.62*u)]),1.65,J,10,true)
        embroidery([[-1.11,y+h-1],[-1.055,y+h+2],[-1.02,y+h]],2,D,4)
      }
      embroidery([[-1.44,y],[-1.25,y+16],[-1.44,y+32],[-1.25,y+54],[-1.44,y+72]],1.6,J,11)
      embroidery([[-1.4,y+36],[-1.2,y+36],[-.93,y+36]],1.4)
    }
    for(let i=0;i<14;i++){
      const y=1626+i*45
      if(i%2===0){
        embroidery([[-.59,y-12],[-.665,y-7],[-.656,y+9],[-.57,y+14],[-.426,y+11],
          [-.405,y-6],[-.465,y-12],[-.59,y-12],[-.59,y+5],[-.485,y+4],[-.496,y-3]],1.58,J,16)
      }else{
        embroidery([[-.628,y+12],[-.52,y+16],[-.416,y+8],[-.443,y-9],[-.55,y-11],
          [-.587,y+2],[-.53,y+7],[-.514,y+1]],1.55,J,14)
        embroidery([[-.626,y+12],[-.717,y+5],[-.692,y-12],[-.57,y-17],[-.412,y-15]],1.45)
      }
    }
    for(const y of [1607,1899]){
      const motif=(points,steps,mat=J)=>embroidery(points.map(([x,h])=>[-.18+x/102,y+h]),1.83,mat,steps)
      const spine = [[8,136],[10,182],[28,202],[51,205],[66,198],[70,176],[68,96],[79,83],[110,79],[129,94],[119,118],[100,116],[99,101],[111,103]]
      motif(spine,30)
      motif([[18,136],[24,169],[49,163],[51,102],[61,69],[90,59],[123,65],[141,99],[158,254]],22)
      motif([[21,221],[38,245],[80,248],[129,243],[153,259]],12)
      motif([[29,214],[73,235],[119,227],[142,238],[110,190],[84,189],[82,140],[105,152],[103,169]],18)
      motif([[7,186],[18,207],[39,214],[65,209],[84,196]],12)
      motif([[15,148],[22,130],[36,138],[39,107],[50,71],[47,48],[16,39],[10,18],[31,8],[57,17],[55,42]],17)
      motif([[69,61],[76,45],[70,14],[94,10],[88,32],[106,46],[139,36],[152,11]],14)
      motif([[16,20],[45,21],[58,28]],6)
      motif([[21,34],[30,25],[30,12]],6)
      motif([[38,39],[44,29],[44,13]],6)
      motif([[31,202],[57,212],[81,204],[92,211],[83,222]],9)
      motif([[86,159],[117,171],[131,177],[135,165],[132,147],[122,140]],15)
      motif([[42,101],[28,111],[12,101],[10,86],[15,85]],9)
      motif([[78,171],[92,176],[116,186],[127,204]],10)
      motif([[17,190],[30,197],[47,189],[28,183],[17,190]],10,D)
      for (const [x,h] of [[60,179],[60,153],[60,127],[60,102],[67,81],[85,72],[105,71]]) {
        oval(clothAt(angle(-.18+x/102),y+h,.52),2.9,2.9,2.9,J,shell,6)
      }
    }
    // Lower panel. The paired scrolls and pendant shapes are separated
    // by two plain horizontal borders on the original.
    for(const s of [-1,1]){
      const detail=(a,p,r=1.55,n)=>embroidery(p.map(([x,y])=>[s*(a+x),y]),r,J,n)
      for(const x of [.237,1.082]){
        detail(x,[[-.151,1342],[-.143,1387],[0,1391],[.143,1387],[.151,1342],[-.151,1342]])
        for(const q of [-1,1]){
          detail(x,span(7,u=>[q*.071+.054*cos(5.5*u),1365+13*sin(5.5*u)]),1.8,10)
          detail(x,[[q*.092,1341],[q*.134,1255],[q*.067,1252],[q*.025,1334]])
          detail(x,[[q*.027,1390],[q*.029,1411]],1.43,4)
        }
      }
      for(const x of [.434,1.377]){
        detail(x,[[-.37,1520],[-.105,1516],[.131,1514],[.225,1497],[.227,1449],[.115,1436],[-.148,1436],
          [-.251,1459],[-.201,1491],[-.066,1492],[.042,1473],[-.045,1454],[-.105,1468]],1.8,29)
        detail(x,[[.351,1519],[.361,1474],[.273,1442],[.06,1424],[-.255,1424],[-.322,1441],
          [-.302,1494],[-.136,1507],[.073,1505],[.17,1492],[.115,1454]],1.5,27)
      }
    }
    embroidery([[-.085,1513],[0,1519],[.085,1513],[0,1435],[-.085,1513]],1.55,J,15)
    for(const y of [1457,1481,1505])embroidery([[-.024,y],[.021,y]],2,J,4)
  }
  // Diagonal square-grid sash crosses the folded facings and runs under
  // the arm. It follows the shoulder volume without a protruding knot.
  for(const side of [0,PI]){
    const garment=(a,y,d=1)=>{
      const [x,,z]=clothAt(side===0?a:PI-a,y,d)
      const sx=abs(x)
      const under=Math.sqrt(max(0,(92-abs(sx-93)*.085)**2-(y-2370-.072*sx)**2))
      return [x,y,cos(side)*max(abs(z),under+d)]
    }
    const seam=(p,r=1.6,mat=J)=>{
      const curve=new T.CatmullRomCurve3(p.map(([a,y])=>v([a*115,y,0])))
      relief(span(27,t=>{const q=curve.getPoint(t);return garment(q.x/115,q.y,.58)}),r,mat,shell,28)
    }
    seam([[-1.3,2454],[-.947,2436],[-.62,2404],[-.32,2360],[0,2318],[.32,2360],
      [.62,2404],[.947,2436],[1.3,2454]],2.34,B)
    seam([[-1.3,2450],[-.96,2430],[-.641,2399],[-.32,2353],[0,2311],[.32,2353],
      [.641,2399],[.96,2430],[1.3,2450]],1.54,J)
    seam([[-1.22,2430],[-.68,2378],[-.23,2314],[.19,2286],[.762,2258],[1.37,2246]],1.8)
    const course=new T.CatmullRomCurve3([[-1.48,2437],[-1.19,2416],[-.827,2371],[-.58,2331],
      [-.318,2302],[.094,2266],[.689,2237],[1.19,2226],[1.571,2224]].map(([a,y])=>v([a*110,y,0])))
    const mark=(t,b,h=1.15)=>{
      const q=course.getPoint(t),d=course.getTangent(t)
      return garment((q.x-d.y*b)/110,q.y+d.x*b,h)
    }
    sheet(8,45,(u,t)=>mark(t,22*(u-.5),.5+1.64*sin(u*PI)),B,side===0)
    for(const q of [-10,-3.5,3.5,10])relief(span(38,t=>mark(t,q,2.1)),1.17,J,shell,42)
    for(let i=0;i<41;i++){
      const t=(i+.4)/41
      relief([mark(t,-10,2.1),mark(t,0,2.8),mark(t,10,2.1)],.9,J,shell,3,false,4)
    }
  }

  const grips = [[-105,2565,490],[185,2250,425]]
  figure.userData.grips = grips.map(a => a.map(x=>x/1000))
  for (const [k,s] of [[0,-1],[1,1]]) {
    const origin = v(grips[k])
    const axis = v(k===0 ? [-.47,.83,-.28] : [-.51,.64,.57]).normalize()
    const wristDirection = v(k===0 ? [-96,-58,-95] : [80,113,-65])
    wristDirection.addScaledVector(axis,-wristDirection.dot(axis)).normalize()
    const tangent = axis.clone().cross(wristDirection)
    const reach = (a,h,r) => origin.clone().addScaledVector(axis,h)
      .addScaledVector(wristDirection,r*cos(a)).addScaledVector(tangent,r*sin(a)).toArray()
    const end = reach(0,k===0?11:-2,88)
    // Each section is perpendicular to the sleeve path, including the rounded elbow.
    const path = [[s*23,2371,0,88],[s*93,2376,0,92],[s*154,2383,1,86],[s*172,2385,2.8,81],
      [s*178,2385.7,3.4,82],[s*184,2386.4,4,76],[s*208,2390,6.4,72],[s*243,2396,15,73],
      [s*273,2401,36,74],[s*291,2405,67,76],[s*296.35,2404,106,76]]
    const target = v(end), start = v(path.at(-1))
    const curve=new T.CubicBezierCurve3(start,start.clone().add(v([s*2,0,103])),
      target.clone().addScaledVector(wristDirection,88),target)
    for(const [t,r] of [[.13,72],[.24,70],[.38,68],[.49,67],[.525,66],[.531,69],[.558,69],[.571,66],
      [.603,65],[.615,68],[.643,68],[.65,64],[.68,63],[.716,60],[.76,57],[.83,56],[.9,57],[.95,57],[1,55]]) {
      const p=curve.getPointAt(t)
      path.push([...p.toArray(),r])
    }
    const frame = path.map((p,i)=>{
      const dir = v(path[min(i+1,path.length-1)]).sub(v(path[max(i-1,0)])).normalize()
      const x = dir.clone().cross(new T.Vector3(0,1,0)).normalize()
      const z = x.clone().cross(dir)
      return a=>v(p).addScaledVector(x,sin(a)*p[3]).addScaledVector(z,cos(a)*p[3]).toArray()
    })
    skin(path.length,44,(a,j)=>frame[j](a), B,shell,true)
    for(const j of [3,16,20]){
      relief(span(25,t=>frame[j](6.045*t)),j===3?2:1.6,B,shell,31,true)
    }
    const sleeveMark=(ps,w=1.45,m=J)=>{
      const curve=new T.CatmullRomCurve3(ps.map(([t,a])=>v([t,2*a,0])))
      const pts=span(ps.length*2,u=>{
        const q=curve.getPoint(u),t=q.x,a=q.y*.5
        const i=Math.floor(t),theta=-s*a
        const p=v(frame[i](theta)).lerp(v(frame[i+1](theta)),t-i)
        const center=v(path[i]).lerp(v(path[i+1]),t-i)
        return p.lerp(center,-.009).toArray()
      })
      relief(pts,w,m,shell,pts.length)
    }
    sleeveMark([[5,.52],[5,.88],[5,1.28],[5,1.66],[6,1.95],[7,2.02],[8.7,1.96],
      [9.6,1.85],[10,1.52],[9.7,1.19],[9,1.03],[8,1.09],[7,1.18],[6.6,1.49],
      [7,1.68],[7.8,1.73],[8.25,1.53],[8,1.39],[7.5,1.39]],1.66)
    sleeveMark([[5.6,.5],[6,.76],[7,.91],[8,.91],[9,.8],[10,.71],[11,.56],[12,.55],[12.8,.69],[13,1.14]])
    sleeveMark([[9.75,2.07],[10.7,1.94],[10.87,1.6],[11.1,1.24],[11.53,1.12],[12,1.45],[12,1.77],[11.7,1.94]])

    // One continuous hollow cast. The scalloped outer surface separates the four
    // fingers, becoming smooth on the heel of the palm and the inner grip.
    const profile = [[-62,79],[-62,94],[-60,101]]
    for(let i=0;i<4;i++) {
      const y=-59+i*30
      profile.push([y,101],[y+4,110],[y+9,113],[y+22,113],[y+26,110],[y+29,101])
    }
    profile.push([63,98],[63,81],[60,76],[53,74],[-55,74],[-61,76])
    const ramp = t => T.MathUtils.smoothstep(t,0,1)
    const fingerEnd = h => 3.72 - ((h-8)/107)**2
    const bell=x=>Math.exp(-x*x)
    function handSurface(a,h,r) {
      const arc = (-s*a + tau) % tau
      const finger = ramp((arc-.74)/.64)*ramp((fingerEnd(h)-arc)/.31)
      const arch = bell((arc-2.29)/.81)
      const heel = max(0,cos(a))**3
      const joint=3*bell((arc-1.43+h*.0012)/.175)+3.7*bell((arc-2.23-h*.0016)/.149)
        +2.5*bell((arc-2.87-h*.00064)/.148)
      const y = h*(.92+.09*heel+.16*arch) + 7*sin(2*a+.42) - s*heel*7 + 2.8*finger*sin(arc*4)
      const back = 91 + 17*heel + 5*sin(a+.42)**2
      const skinRadius = mix(back,r+3*arch-3.8*(h/55)**2+joint,finger) + 11*heel
      const radius = mix(r+3*(1-heel),skinRadius,ramp((r-81)/18))
      return reach(a,y,radius)
    }
    const hand = (a,i) => handSurface(a,...profile[i])
    skin(profile.length,96,hand,B,shell,false,true)
    for(let i=1;i<=3;i++) {
      relief(span(26,t=>hand((1.12+2.31*t)*(-s),3+6*i)),1.11,D,shell,27)
    }
    for(let i=0;i<4;i++) {
      const h=-44+30*i
      const nail = (da,dh) => handSurface(-s*(fingerEnd(h+dh)-.267+da),h+dh,113)
      relief([nail(.053,-7),nail(-.12,-9),nail(-.213,-7),nail(-.234,0),
        nail(-.206,7),nail(-.125,9),nail(.058,7)],.99,J,shell,15)
      for(const a of [2.23,2.89]){
        relief(span(6,u=>handSurface(-s*(a+.042*sin(u*PI)+h*.001),h+13*(u-.5),113)),.86,J,shell,8)
      }
    }
    // The tapering thumb folds behind the opposite face of the first finger.
    const thumb = [[.06,26,107,36],[.24,34,105,35],[.49,39,104,32],[.82,43,100,29],
      [1.19,48,99,26],[1.55,49,97,24],[1.92,47,98,22],[2.24,45,99,20],[2.36,44,101,17],
      [2.45,43,102,12],[2.51,42,103,5]]
    const thumbFrames = thumb.map(([a,y,r,w]) => {
      const normal = v(reach(a*s,0,1)).sub(origin)
      const center = v(reach(a*s,y,r))
      return t => center.clone().addScaledVector(axis,-sin(t)*w*s).addScaledVector(normal,cos(t)*w).toArray()
    })
    skin(thumb.length,16,(a,j)=>thumbFrames[j](a),B,shell,true)
    relief([thumbFrames[8](.6),thumbFrames[7](.66),thumbFrames[6](.45),thumbFrames[6](-.17),thumbFrames[7](-.42),thumbFrames[8](-.36)],1.05,J)
  }

  // The sides of the neck rise behind the lower jaw. The chin is cut back
  // below the mouth to leave the two ledges visible in profile.
  loft([[2418,78,76],[2451,73,71],[2500,67,68,0,-4],[2560,64,65,0,-8],
    [2620,64,70,0,-12],[2692,72,75,0,-14]],B,2.35,shell,36)
  const skull=[
    [2574,60,100,-86],[2583,65,103,-89],[2593,66,103,-90],
    [2602,67,101,-91],[2608,68,100,-91],[2611,68,95,-91],
    [2618,68,93,-91],[2623,69,96,-91],[2636,70,96,-91],
    [2655,74,96,-91],[2676,80,94,-92],[2703,84,93,-94],
    [2728,85,94,-96],[2758,85,96,-96],[2770,84,95,-95],[2782,80,91,-91]]
  const cheekP=3.04
  const front=(x,y,h=0)=>{
    const [w,f,b]=interpolate(skull,y)
    const side=(1-min(1,abs(x)/w)**cheekP)**(1/cheekP)
    return (b+f)*.5+(f-b)*.5*side+h
  }
  skin(skull.length,64,(a,j)=>{
    const [y,w,f,b]=skull[j]
    const [x,,z]=section(a,[y,w,(f-b)*.5,0,(b+f)*.5],cheekP)
    const slope=max(0,-cos(a))*max(0,1-(y-2574)/103)
    return [x,y+18*slope,z]
  },B,shell,true)
  // Nose planes continue into the flat inner ends of the brows.
  const nasal=[[2638,16,3],[2641,27,9],[2644,29,38],[2649,30,45],[2654,29,46],
    [2663,24,42],[2679,17,34],[2704,13,23],[2723,10,11],[2748,14,3],[2756,18,.8]]
  sheet(26,nasal.length-1,(u,_,i,j)=>{
    const [y,w,h]=nasal[j],q=2*u-1,x=q*w
    const edge=abs(q)
    const z=front(x,y)+(1-edge**2.25)*h+.38
    return [x,y-2.3*(1-edge)*max(0,1-(y-2638)/24),z]
  })
  for(const s of [-1,1]){
    const trace=(p,r,mat=B,n=20,loop=false)=>relief(
      p.map(([x,y,h])=>[s*x,y,front(x,y,h)]),r,mat,shell,n,loop,6)
    // The eye is cast in two flat sloping facets meeting at a sharp ridge.
    // Its lower plane catches less light. The narrow line outlines the lid.
    const eye=(u,v)=>{
      const x=12+68*u, f=max(.00065,sin(u*PI))**.74
      const bottom=2705+6*u-29*f,top=2705+6*u+13*f
      const ridge=2705+6*u+.4*f
      const y=v<.6?mix(bottom,ridge,v/.6):mix(ridge,top,(v-.6)/.4)
      const h=2.3+f*(v<.6?mix(3,17,v/.6):mix(17,5,(v-.6)/.4))
      return [x*s,y,front(x,y,h)]
    }
    const lines=[0,.07,.53,.591,.607,.65,.941,1]
    sheet(24,lines.length-1,(u,_,i,j)=>eye(u,lines[j]),B,s<0)
    for(const v of [0,1]){
      const rim=span(21,u=>eye(u,v))
      relief(rim,v===0?2.05:2.55,B,shell,22)
      relief(rim.map(([x,y,z])=>[x,y+(v===0?-1.9:1.75),z+.35]),1.08,D,shell,22)
    }
    const brow=(u,v)=>{
      const x=8+73*u
      const base=2713+15*sin(2.46*u)+6*u
      const y=base+(14+6*sin(PI*u)-5*u)*v
      const h=.8+(2.7+7*(1-u)+5*sin(PI*u))*min(1,v*7,(1-v)*6)
      return [s*x,y,front(x,y,h)]
    }
    sheet(22,7,brow,B,s<0)
    relief(span(18,u=>brow(u,.12)),1.32,D,shell,22)
    // Side of the nose fans out across the cheek and tucks under the eye.
    const ridge=[[0,13,2683,8,16],[.16,23,2669,10,13],[.39,40,2656,10,14],
      [.66,55,2650,7,13],[.84,70,2657,4,11],[1,79,2672,.5,3]]
    sheet(22,9,(u,v)=>{
      const [x,y,h,w]=interpolate(ridge,u)
      const Y=y+(v-.5)*w, X=x
      return [s*X,Y,front(X,Y,.52+h*max(0,sin(v*PI))**.4)]
    },B,s<0)
    trace([[8,2663,31],[17,2666,24],[25,2661,16],[32,2650,8],[33,2644,1]],2.7)
    trace([[13,2641,24],[20,2643,22],[24,2645,20]],1.85,D,10)
    // Open piercing below the scroll. No separate dangling earrings.
    const ear=bundle(s*77,0,5,s*.265)
    const outer=[[-6,2745],[5,2755],[22,2762],[44,2765],[52,2764],[56,2760],
      [54,2745],[48,2729],[36,2700],[29,2676],[22,2655],[15,2647],[0,2644],[-6,2647]]
    const shape=new T.Shape(outer.map(([x,y])=>new T.Vector2(s*x,y)))
    const pierce=new T.Path()
    pierce.absellipse(10*s,2661,6.2,6.8,0,tau,true);shape.holes.push(pierce)
    part(new T.ExtrudeGeometry(shape,{depth:18,bevelSize:2.1,bevelThickness:2.2,bevelSegments:2,curveSegments:10}),B,ear)
    const edge=(q,r,m=B,n=20)=>relief(q.map(([x,y,z])=>[s*x,y,z]),r,m,ear,n)
    edge([[1,2745,20],[14,2752,21],[39,2758,21],[47,2755,21],[43,2739,21],
      [31,2707,21],[22,2676,21],[19,2656,20],[13,2649,20],[1,2649,20]],3.6,B,29)
    edge([[2,2738,20],[16,2745,21],[35,2748,21],[28,2723,21],[17,2716,21],[2,2720,21]],1.7,D)
    edge([[1,2735,21],[15,2740,22],[26,2739,23],[27,2732,23],[20,2726,24],[10,2730,23]],2.85)
    edge([[1,2711,21],[14,2706,22],[23,2698,22],[18,2684,22],[9,2682,22],[1,2686,21]],3.25)
    edge([[0,2674,21],[8,2674,21],[21,2679,21]],2.9)
  }
  const mouth=(u,v)=>{
    const q=2*u-1,x=62*q
    const y=2614+3.6*(1-q*q)+v*(4.4-1.25*q*q)
    return [x,y,front(x,y,4.5)]
  }
  sheet(36,2,mouth,D)
  for(const side of [-1,1]){
    sheet(36,7,(u,v)=>{
      const [x,y,z]=mouth(u,side<0?0:1)
      const h=(side<0?10:5)*(1-.43*(2*u-1)**2)
      const Y=y+side*v*h
      return [x,Y,mix(z+2+2*sin(v*PI),front(x,Y,.45),v)]
    },B,side<0)
  }
  // The cylindrical cap has a flat top. Only the front and the two
  // lateral wings rise above it, leaving a shelf at the back.
  loft([[2771,84,95],[2775,88,98],[2780,89,99],[2858,91,101],
    [2865,90,101],[2869,87,98]],B,2.42,shell,64)
  const band=(a,y,off=0)=>section(a,[y,89+(y-2780)*.025+off,99+(y-2780)*.025+off],2.42)
  for(const y of [2778,2861])relief(span(60,u=>band(tau*u*.984,y)),1.78,B,shell,65,true)
  for(let j=0;j<8;j++)for(const h of [2802,2840]){
    const glyph=(p,r,mat)=>{
      const curve=new T.CatmullRomCurve3(p.map(([x,y])=>v([100*x,y,0])))
      relief(span(40,t=>{
        const q=curve.getPoint(t)
        return band((j+.5)*tau/8+q.x*.01,h+q.y,.38)
      }),r,mat,shell,43)
    }
    const key=[[-.195,2],[-.185,6],[.15,6],[.196,2],[.176,-4],[-.196,-4],
      [-.28,-6],[-.295,-12],[.21,-12],[.301,-8],[.307,7],[.25,13],[-.213,13],
      [-.3,9],[-.309,-1],[-.282,-5]]
    glyph(key,1.29,J)
    glyph(key.map(([x,y])=>[x,y+1.8]),1.3,B)
  }
  const contour=[[0,2988],[.19,2993],[.31,2990],[.51,2982],[.73,2976],
    [.94,2980],[1.115,3000],[1.27,2986],[1.54,2969],[1.88,2962],[2.23,2967]]
  const crest=(a,t,off=0)=>{
    const [peak]=interpolate(contour,abs(a))
    const r=86.7+35*t-1.7*sin(PI*t)
    return section(a,[2865+(peak-2865)*t,r+off,99+26*t+off],2.76)
  }
  for(const off of [0,-9.4]){
    sheet(112,5,(u,v)=>crest((u-.5)*4.46,v,off),B,off<0)
  }
  sheet(112,2,(u,v)=>crest((u-.5)*4.46,1,-9.4*v))
  for(const s of [-1,1]){
    sheet(3,6,(u,v)=>crest(2.23*s,v,-9.4*u),B,s>0)
    const path=(p,r,d=1,mat=B,n=22,closed=false)=>relief(
      p.map(([a,t])=>crest(s*a,t,d)),r,mat,shell,n,closed,6)
    const raise=(p,q,n=19)=>{
      const a=new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v,0)))
      const b=new T.CatmullRomCurve3(q.map(v=>new T.Vector3(...v,0)))
      sheet(n,5,(u,t)=>{
        const point=a.getPoint(u).lerp(b.getPoint(u),t)
        return crest(s*point.x,point.y,1+6*sin(PI*t)**.53)
      },B,s<0)
    }
    raise([[.01,.025],[.08,.17],[.37,.279],[.71,.27],[.926,.225]],
      [[.036,.105],[.152,.25],[.411,.35],[.71,.369],[.965,.3]])
    raise([[.097,.672],[.24,.79],[.55,.84],[.843,.81],[1.06,.886]],
      [[.174,.784],[.29,.88],[.57,.937],[.85,.91],[1.098,.955]])
    path([[0,.021],[.085,.346],[.136,.592],[.28,.736],[.512,.77],[.819,.76],
      [1.035,.791],[1.071,.721],[1.004,.519],[.968,.269],[.919,.056]],3.24,1.8,B,41)
    path([[.044,.09],[.227,.154],[.55,.183],[.789,.137],[.813,.079],[.668,.06],[.639,.114]],2.8)
    const eye=[[.273,.36],[.366,.51],[.489,.599],[.649,.591],[.776,.564],
      [.707,.458],[.648,.391],[.491,.39],[.373,.38]]
    path(eye,2.5,1,B,26,true)
    path(eye.map(([a,h])=>[.52+(a-.52)*.87,.47+(h-.47)*.73]),1.5,.5,D,23,true)
    const side=[[1.201,.27],[1.221,.576],[1.33,.765],[1.632,.778],[1.85,.744],
      [1.824,.483],[1.747,.32],[1.522,.262],[1.334,.219]]
    path(side,3.7,1.3,B,29,true)
    path(side.map(([a,h])=>[1.51+(a-1.51)*.836,.5+(h-.5)*.832]),1.7,.5,D,24,true)
    path([[1.048,.07],[1.261,.056],[1.62,.135],[1.898,.235],[2.092,.44],[2.125,.72]],3.05)
  }
  relief(span(32,u=>crest(.117*cos(6.115*u),.762+.119*sin(6.115*u),2)),3.1,B,shell,34,true,7)
  relief(span(23,u=>crest(.091*cos(6.09*u),.762+.091*sin(6.09*u),.25)),1.4,D,shell,26,true)
  return figure
}
