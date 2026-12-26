import * as T from 'three'

// 一号树。枝干布局和尺度参考《四川文物》2004 年第 4 期图二、图三。
// 枝头立鸟、卷云纹花萼与树侧龙依馆陈照片和展板线图重绘，并非扫描测绘数据。
export function makeTree(M,unassembled=false) {
  const { bronze: B, lip: L, jade: J, dark: D } = M
  const root = new T.Group()
  root.name = '一号青铜神树'
  const cast = new T.Group()
  root.add(cast)
  const pi = Math.PI, tau = 2 * pi
  const vec = (x, y, z = 0) => new T.Vector3(x, y, z)
  const birds = []

  function put(parent, obj, x = 0, y = 0, z = 0, yaw = 0) {
    obj.position.set(x, y, z)
    obj.rotation.y = yaw
    parent.add(obj)
    return obj
  }
  function group(p, ...xyz) { return put(p, new T.Group(), ...xyz) }
  function mesh(p, m, geo, ...xyz) { return put(p, new T.Mesh(geo, m), ...xyz) }
  function oval(p, m, x, y, z, a, b, c, n = 10) {
    const o = mesh(p, m, new T.SphereGeometry(1, n, Math.ceil(n / 2)), x, y, z)
    o.scale.set(a, b, c)
    return o
  }
  function ring(p, m, x, y, z, radius, gauge, vertical = false, n = 16) {
    const o = mesh(p, m, new T.TorusGeometry(radius, gauge, 5, n), x, y, z)
    if (!vertical) o.rotation.x = pi / 2
    return o
  }
  function lathe(p, m, profile, n = 16) {
    return mesh(p, m, new T.LatheGeometry(profile.map(v => new T.Vector2(...v)), n))
  }
  function plate(p, m, shape, width, bevel, z = 0) {
    const g = new T.ExtrudeGeometry(shape, {
      depth: width, bevelEnabled: bevel>0, bevelSegments: 1, bevelSize: bevel, bevelThickness: bevel, curveSegments: 4
    })
    return mesh(p, m, g, 0, 0, z - width / 2)
  }
  function line(p, m, pts, r, n = pts.length * 2, sides = 5) {
    const curve = new T.CatmullRomCurve3(pts.map(v => vec(...v)))
    return mesh(p, m, new T.TubeGeometry(curve, n, r, sides))
  }

  // Tapered elliptical sections. Path nodes are [x, y, half-width, half-depth, z].
  function sweep(p, m, nodes, steps = (nodes.length - 1) * 3, sides = 10, turns = 0) {
    const path = new T.CatmullRomCurve3(nodes.map(([x,y,,,z]) => vec(x, y, z)))
    const width = new T.CatmullRomCurve3(nodes.map(([,,a,b], i) => vec(a, b ?? a, i)), false, 'catmullrom')
    const xyz = [], uv = [], index = []
    const seams = turns>3 ? [[],[]] : null
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const c = path.getPoint(u), t = path.getTangent(u), r = width.getPoint(u)
      const a = vec(-t.y, t.x).normalize()
      const b = t.clone().cross(a)
      for (let k = 0; k < sides; k++) {
        const theta = tau * (k / sides + turns*u)
        const groove = turns && k % (sides/2) === 0 ? .78 : 1
        const v = c.clone().addScaledVector(a, Math.cos(theta) * groove * Math.max(.025, r.x))
          .addScaledVector(b, Math.sin(theta) * groove * Math.max(.025, r.y))
        if(seams&&groove<1)seams[k===0?0:1].push(v.toArray())
        xyz.push(v.x, v.y, v.z)
        uv.push(k / sides, u)
        if (i === steps) continue
        const f = i * sides + k, g = i * sides + (k + 1) % sides
        index.push(f, g, g + sides, g + sides, f + sides, f)
      }
    }
    for (let k = 1, end = steps * sides; k < sides - 1; k++)
      index.push(0, k + 1, k, end, end + k, end + k + 1)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    if(seams)for(const edge of seams)line(p,J,edge,.185,steps+18,4)
    return mesh(p, m, geo)
  }

  // Centre line of the cast relief on both faces of a flat piece.
  function relief(o, xys, z, m=J, w=.1, n=xys.length*2) {
    for (const s of [-1,1]) line(o,m,xys.map(([x,y])=>[x,y,s*z]),w,n,5)
  }
  function outline(xys) {
    const path=new T.Shape()
    path.moveTo(...xys[0])
    for(const pt of xys.slice(1)){
      if(pt.length===2)path.lineTo(...pt)
      else if(pt.length===4)path.quadraticCurveTo(...pt)
      else path.bezierCurveTo(...pt)
    }
    path.closePath()
    return path
  }
  function pierced(o,m,border,holes,d,b,z=0) {
    const shape=outline(border)
    for(const hole of holes)shape.holes.push(outline(hole))
    return plate(o,m,shape,d,b,z)
  }

  // Three arching feet with a hollow underside, turned-up toes and solar roundels.
  lathe(cast, B, [[42,0],[46.3,0],[46.9,.6],[46.9,4.2],[46.3,4.7],[42,4.7],[41.6,4],[41.6,.6],[42,0]], 72)
  for (const y of [.55,4.25]) ring(cast, L, 0, y, 0, 46.8, .41, false, 96)
  for(let j=0;j<36;j++){
    const collar=group(cast,0,0,0,tau*j/36)
    oval(collar,J,0,2.38,46.9,1.55,1.41,.31)
    oval(collar,B,0,2.38,47.08,1.03,1.04,.76,12)
  }
  for (let a = 0; a < 3; a++) {
    const foot = group(cast, 0, 0, 0, pi / 2 + a * tau / 3)
    sweep(foot, B, [[-1,28.3,6.3,10],[9,26.8,5.7,9.4],[18,18,5.15,8],[27,10,4.7,7.6],
      [36,8.15,4.45,7.8],[40.5,10.4,3.05,8],[41.4,16.4,1,8.1]], 24, 16)
    for (const s of [-1,1]) {
      line(foot, L, [[2,31.7,s*7.3],[11,28.6,s*6.8],[21,17.6,s*6.25],[31,11.2,s*5.9],
        [36,11.3,s*5.9],[39,13.3,s*5.95],[40.9,16.5,s*6]], .48, 20)
      const side = group(foot, 0, 0, 0)
      line(side, J, [[7,26.4,s*9.5],[13,24.2,s*8.7],[19,17.8,s*8.1],[27,10,s*7.7],
        [35,8.1,s*7.8],[41,10,s*8.1],[41.3,14.5,s*8.1]], .52, 15)
    }
    const sun = group(foot, 20.5, 22.84, 0)
    sun.rotation.z = -.8
    ring(sun, D, 0, 0, 0, 4.14, .42)
    ring(sun, B, 0, .15, 0, 3.31, .48)
    oval(sun, B, 0, .32, 0, 1.53, .67, 1.53)
  }
  lathe(cast, B, [[0,24],[10.3,25],[10.6,31.1],[8.1,34.2],[6.4,35.8],[5.35,37],
    [4.81,124],[4.55,175],[4.03,298],[3.65,353],[3.75,355],[3.6,357],[2.85,357],[2.6,345],[0,345]], 32)
  for (const [h,r] of [[34.4,7.9],[36.1,6.3],[127,4.84],[130,4.8],[292,4.2],[354.1,3.7]])
    ring(cast, B, 0, h, 0, r, .55, false, 28)
  // Flared collars at each mortise where the branches meet the trunk.
  for(const [y,r] of [[40,5.32],[159,4.69],[277,4.19]]){
    const f=group(cast,0,y)
    lathe(f,B,[[r-.15,-3],[r+.85,-2],[r+1.55,-.9],[r+1.6,1.9],
      [r+.84,3.19],[r+.62,7.83],[r-.22,10]],28)
    for(const h of [-1.09,1.37])ring(f,L,0,h,0,r+1.54,.42,false,28)
    ring(f,J,0,6.9,0,r+.68,.41,false,28)
  }
  // Ragged edge of the hollow broken upper trunk.
  const wall = lathe(cast, B, [[3.64,356],[3.64,359],[2.89,359],[2.89,356]], 32)
  const rim=wall.geometry.attributes.position
  for(let i=0;i<rim.count;i++)if(rim.getY(i)>358){
    const a=Math.atan2(rim.getX(i),rim.getZ(i))
    rim.setY(i,358.25+.65*Math.sin(3*a)+.38*Math.cos(7*a)+.19*Math.sin(11*a))
  }
  wall.geometry.computeVertexNormals()
  // Open spiral frets of the horizontal bronze rings.
  function disk(p, r, y, count) {
    const o = group(p, 0, y)
    const b = r * .49
    lathe(o, B, [[0,-.74],[b,-.6],[b,.48],[0,.74]], count*2)
    ring(o, B, 0, 0, 0, r, r*.076, false, count*4)
    ring(o, L, 0, .047*r, 0, r, r*.032, false, count*4)
    for (let i = 0; i < count; i++) {
      const spoke = group(o, 0, 0, 0, tau * i / count)
      line(spoke, B, [[b*.96,0,-r*.09],[r*.8,0,-r*.17],[r*.97,0,-r*.05],
        [r*.84,0,r*.18],[r*.64,0,r*.15],[r*.68,0,-r*.008],[r*.77,0,r*.03]],r*.057,9,4)
    }
  }
  disk(cast, 17, 157, 13)
  disk(cast, 13.5, 275, 12)
  disk(cast, 13.5, 315, 12)
  for (let i = 0; i < 3; i++) {
    const leg = group(cast, 0, 0, 0, pi/2 + i*tau/3)
    sweep(leg, B, [[4,274,1.1],[8.7,280,1.3],[11.65,305,1.04],[12.15,315,1.1]], 11, 7)
  }

  function bloom(standing) {
    const o=new T.Group()
    disk(o,6.86,1.9,7)
    lathe(o,B,[[2,-1.73],[3.59,-.81],[4.17,.11],[4.32,2.95],[3.78,3.95],[3.87,5.21],[0,5.24]])
    ring(o,L,0,4.37,0,4.01,.52)
    ring(o,J,0,3.58,0,4.01,.33)
    if(standing) {
      // Three outward-turning, open scrolls cradle the bud.
      lathe(o,B,[[0,4.6],[1.68,5.37],[1.52,11.47],[2.19,12.34],
        [1.95,13.62],[1.57,14.57],[.12,15.03]],16)
      for(let i=0;i<3;i++){
        const petal=group(o,0,0,0,tau*i/3+.27)
        for(const s of [-1,1]){
          sweep(petal,B,[[2.45,4.37,1.07,1.67,1.54*s],[3.07,6.7,.81,.87,2.41*s],
            [3.92,9.83,.69,.74,2.67*s],[5.74,11.91,.63,.82,2.21*s],
            [7.57,12.4,.58,.93,1.19*s],[8.5,12.47,.45,.8,0]],11,7)
        }
        sweep(petal,B,[[7.91,12.46,.48,.95],[5.33,11.53,.57,.71],
          [3.83,9.51,.58,.62,-1.21],[3.42,7.64,.52,.57,-1.12],
          [3.06,6.42,.53,.53,.23],[3.28,7.19,.48,.42,1.19],[3.61,8.07,.39,.42,.37]],13,6)
      }
    } else {
      lathe(o,B,[[0,4.95],[3.48,6.11],[4.07,8.97],[3.42,11.75],[1.09,14.55],[.08,15.72]],16)
      // A long, barbed open leaf and the shorter recurved leaf flank one fruit.
      pierced(o,B,[
        [-2.38,5.06],[-5.1,7.8,-5.51,8.84,-6.5,8.81],[-12.04,8.87],
        [-13.94,8.73,-13.73,5.38,-13.36,4.04],[-16.45,5.56,-16.35,8.46],
        [-22.66,9.31,-23.7,12.1,-24.01,17.46],[-21.29,13.98,-18.23,13.54,-16.35,13.32],
        [-16.01,14.18],[-14.82,12.94],[-6.03,12.81],[-3.5,12.91,-1.63,9.63]
      ],[
        [[-4.02,8.36],[-6.02,10.04],[-13.36,10.05],[-14.76,9.4],[-15.04,7.23],[-15.63,11.57],[-6.34,11.63]],
        [[-16.71,10.02],[-19.84,10.37,-21.75,11.26,-22.5,14.15],[-20.71,12.05,-17.3,12.07],[-18.83,11.25]]
      ],1.46,.12)
      const short=pierced(o,B,[
        [2.83,4.84],[6.3,5.97,4.52,11.41,10.88,14.95],[5.38,14.94,3.43,13.94,1.83,11.6]
      ],[
        [[3.73,7.17],[5.27,7.81,3.53,10.56,8.04,13.99],[4.9,13.44,3.69,11.1,3.34,10.33],[4.41,10.98,4.42,9.17,3.73,7.17]]
      ],2.18,.19)
      short.rotation.x=.036
    }
    return o
  }
  // A bird is about 26 cm from hooked bill to fan. The recurved rim on
  // the breast and the three long feather slots are part of the casting.
  const bird=new T.Group()
  sweep(bird,B,[[-10.63,6.64,.38,.42],[-7.82,5.83,1.11,1.59],[-3.94,5.21,1.74,2.29],
    [-.42,5.76,2.16,2.83],[1.69,6.91,2.42,2.69],[2.18,8.38,2.28,2.19],
    [2.36,9.7,2.14,2.01]],18,14)

  // The neck is open between the shoulder and the lower edge of the head.
  const neck=group(bird,2.37,9.13)
  neck.rotation.z=-.115
  lathe(neck,B,[[1.41,.09],[2.28,.18],[2.18,.79],[1.45,.77],[1.41,.09]],16)
  lathe(neck,B,[[1.24,2.86],[1.86,2.86],[1.96,3.54],[1.82,4.12],[1.18,4.12],[1.24,2.86]],16)
  for(let k=0;k<10;k++){
    const strut=group(neck,0,0,0,k*tau/10)
    sweep(strut,B,[[1.84,.39,.37,.43],[1.77,1.56,.31,.36],[1.54,3.37,.33,.42]],4,6)
  }
  sweep(bird,B,[[2.71,12.47,1.81,1.72],[2.95,14.12,1.91,1.92],[3.57,16.53,2.24,2.04],
    [4.87,17.29,2.01,2.16],[6.38,17.51,1.47,1.85],[7.04,17.59,1.35,1.54]],16,14)
  // Thick arched upper mandible, tucked lower bill and a fine carved mouth.
  sweep(bird,B,[[5.76,17.511714,1.31,1.54],[7.5,18.221714,1.48,1.31],
    [10.01,18.841714,1.36,1.11],[11.55,18.411714,1.21,.97],[11.92,16.851714,.67,.63],
    [11.72,15.921714,.13,.19]],23,20)
  sweep(bird,B,[[5.69,16.43,.44,1.11],[7.86,17.03,.52,1.13],
    [9.97,17.44,.48,.91],[11.53,16.52,.18,.58]],7,8)
  const crest=outline([[2.24,15.12],[-.22,15.02],[.83,15.94,.98,16.76],
    [-.31,17.2,.26,17.7],[.91,17.69],[1.37,19.2,2.08,19.04],
    [2.69,18.3],[3.75,19.46,5.16,18.72],[3.33,17.28]])
  plate(bird,B,crest,.64,.13)
  // A flat, upturned fan and two narrow wing plates with true openwork.
  const tail=outline([[-4.28,4.39],[-9.2,4.72,-12.52,6.17,-13.74,7.73],
    [-14.49,9.68,-14.42,12.62,-13.51,13.89],[-11.26,9.64,-9.07,8.13,-6.06,7.78],[-3.35,6.51]])
  plate(bird,B,tail,1.87,.34)
  for(const s of [-1,1]){
    oval(bird,J,5.5,17.1,2.02*s,1.48,1.45,.55,12)
    ring(bird,L,5.5,17.1,s*2.42,1.12,.24,true,32)
    oval(bird,D,5.5,17.1,2.48*s,.98,.96,.14,10)
    oval(bird,B,5.5,17.1,2.51*s,.78,.78,.46,24)
    // A raised, worn eyelid. The chased edge dies into the folded cheek.
    line(bird,L,[[4.21,17.36,s*2.15],[4.91,18.26,s*2.17],[6.14,18.24,s*2.15],
      [6.82,17.46,s*2.09]],.116,12,7)
    line(bird,L,[[7.17,16.5,s*.997],[8.2,16.74,s*.959],[9.44,17.03,s*.81],
      [10.52,17.01,s*.66]],.095,13)
    line(bird,L,[[2.75,18.1,s*1.47],[4.78,18.91,s*1.46],[6.25,18.76,s*1.11],
      [8.78,19.63,s*.86],[10.07,19.84,s*.72],[11.07,19.38,s*.71]],.111,18)
    line(bird,J,[[6.64,16.61,s*1.46],[8.11,17.29,s*1.24],
      [10,17.62,s*1.04],[11.39,16.91,s*.85]],.117,9)
    line(bird,J,[[4.48,14.15,s*1.09],[3.21,13.72,s*1.91],
      [2.39,14.56,s*1.88],[3.12,15.1,s*1.96]],.124,10)
    const wing=pierced(bird,B,[
      [2.33,5.58],[-2.47,4.65,-7.62,5.86,-10.47,7.46],
      [-12.59,8.12,-13.31,9.24,-13.69,13.19],[-10.82,9.45,-9.8,9.04,-9.54,9.19],
      [-9.7,10.45],[-8.16,8.44,-4.98,8.33,-2.88,8.97],
      [-2.94,9.91],[-1.75,9.95],[-2,10.9],[-.97,10.71],[-1.04,11.61],
      [.79,10.23,4.14,8.74,3.59,7.08],[3.31,5.94,2.33,5.58]
    ],[
      [[-8.75,8.57],[-7.08,7.7,-4.85,7.66,-2.51,8.09],[-2.62,7.44],
        [-5.22,7.03,-7.33,7.46,-8.75,8.57]],
      [[-8.91,7.83],[-5.77,6.64,-3.92,6.53,-2.2,6.96],[-2.49,6.24],
        [-4.37,5.87,-6.69,6.17,-8.91,7.83]]
    ],.69,.068,s*2.57)
    const v=wing.geometry.attributes.position
    for(let j=0;j<v.count;j++){
      const x=v.getX(j), y=v.getY(j)
      v.setZ(j,v.getZ(j)+s*(.29-.128*Math.max(0,-x-3)-.085*Math.max(0,x-1)**2-.09*Math.max(0,y-8)))
    }
    wing.geometry.computeVertexNormals()
    line(bird,J,[[-12.74,10.89,s*1.96],[-11.63,9.57,s*2.11],[-10.57,9.28,s*2.27],
      [-10.53,8.81,s*2.29],[-11.48,8.85,s*2.19]],.13,8)
    // Short folded shanks. The toes grasp a low button on the fruit.
    sweep(bird,B,[[.56,4.43,.91,.72,s*.86],[.61,3.33,.79,.74,s*.92],
      [-.87,2.19,.62,.69,s*.91],[-.28,1.18,.74,.7,s*.86],
      [.99,.65,.54,.68,s*.82],[1.78,.07,.23,.3,s*.79]],10,8)
    line(bird,B,[[-.57,1.11,s*.74],[-1.64,.76,s*.82],[-1.81,.12,s*.73]],.37,5)
    line(bird,L,[[-.84,1.72,s*1.44],[-.23,1.08,s*1.54],[.87,.61,s*1.48],
      [1.61,.15,s*1.12]],.104,8)
    // Follow the camber of the feather shafts rather than a flat decal.
    for(const [x,y] of [[-2.67,8.53],[-2.86,7.16],[-2.83,5.94]]){
      const edge=[[x,y],[-5.22,y+.094],[-7.28,7.68+(y-7.19)*.566],[-8.72,8.18+(y-7.19)*.39]]
      line(bird,L,edge.map(([a,b])=>[a,b,s*(3.245-.128*Math.max(0,-a-3)-.09*Math.max(0,b-8))]),.067,10)
    }
  }
  relief(bird,[[.41,10.12],[2.6,9.25],[3.27,7.22],[2.61,5.94],
    [.64,5.91],[-.52,6.88],[-.1,8.26],[1.11,8.53],[1.71,7.63],[1.07,7.09]],
    3.18,L,.235,27)
  relief(bird,[[.45,9.82],[2.36,8.91],[2.82,7.15],[2.21,6.32],
    [.68,6.28],[-.13,6.99],[.17,7.86],[.98,8.12],[1.37,7.66]],3.226,J,.115,21)
  oval(bird,B,0,-.11,0,2.02,.62,1.92,12)

  const up = bloom(true), down = bloom(false)
  const tiers = [
    // root, arch rise, front arch radius, fork radius, back rise, back reach
    [40, 51.1, 40.4, 66, 57.2, 73],
    [159, 56.3, 39.5, 62, 63, 70],
    [277, 57.8, 40.2, 64, 83, 78]
  ]
  for (const [i, [y, h, r, end, back, backEnd]] of tiers.entries()) {
    for (const [j, a] of [-.386, pi+.386, pi/2].entries()) {
      const rear = j === 2
      const axis = group(cast, 0, y, 0, a)
      const rise = rear ? back : h + (j ? -.74 : .4)
      const outer = rear ? backEnd : end
      const dx = rear ? outer - 19 : r
      const arch = [[2,-.6,2.36,2.2],[6,rise*.28,2.28,2.14],[dx*.59,rise*.877,2.1,1.92],
        [dx,rise,1.97,2.12],[outer-7,rise*.845,1.73,1.86],[outer,rise*.55,1.57,1.75],
        [outer-.71,rise*.285,1.74,1.87]]
      if (rear) {
        arch[2] = [22,rise*.816,2.24,2.12]
        arch[3] = [dx,rise,2.15,2.05]
        arch[4] = [outer-5,rise*.843,1.93,1.76]
        arch[5] = [outer+2,rise*.528,1.79,1.68]
        arch[6] = [outer+2.9,rise*.302,1.74,1.76]
      }
      for(const q of arch){q[2]*=1.26;q[3]*=1.25}
      sweep(axis, B, arch, 36, 16)
      for(const s of [-1,1]){
        const seam=arch.map(([x,y,,d])=>[x,y,s*d*.995])
        line(axis,L,seam,.24,36)
      }
      const socket = group(axis, 1.91, 0)
      socket.rotation.z = -.272
      lathe(socket, B, [[1,.3],[3.81,2.26],[3.68,13],[3.94,15],[3.51,16.2],[2.45,16.35]], 18)
      ring(socket, L, 0, 15.48, 0, 3.81, .45)
      ring(socket, J, 0, 12.67, 0, 3.7, .37)
      const [fx, fy] = arch[6]
      put(axis, down.clone(), fx, fy+.33).rotation.x = pi
      if (rear) {
        const fork = [[dx-.4,rise,1.91,1.83],[dx+4,rise*.85,1.81,1.75,3],
          [dx+3,rise*.56,1.72,1.85,7],[dx-.93,rise*.316,1.74,1.77,10]]
        sweep(axis, B, fork, 15, 10)
        const drop = put(axis, down.clone(), dx-.93, rise*.316+.3, 10)
        drop.rotation.x = pi
        drop.rotation.y = -1.32
      }
      const perch = group(axis, dx+(rear?0:8), rise - (rear ? 0 : 1))
      const lean = rear ? -.145 : -.256
      perch.rotation.z = lean
      sweep(perch, B, [[0,-.68,2.1],[1.32,3.7,1.95],[.66,7.5,2.19]], 8, 10)
      put(perch, up.clone(), .66, 7)
      if(unassembled) {
        // The workshop uses the very same branch, hollow socket and finch,
        // but the finch has not yet been mounted on its bud.
        cast.remove(axis)
        axis.position.set(0,0,0)
        axis.rotation.y=0
        return {branch:axis,finch:bird}
      }
      const finch = put(perch, bird.clone(), .66, 21.92, (j-1)*.055 + i*.062)
      finch.scale.z=1.085
      finch.rotation.z = -lean * (rear ? .9 : .65)
      birds.push(finch)
    }
  }
  // Surviving dragon, in side elevation. The broad rope has two shallow
  // helical grooves. Its two tenons are 82 cm apart on the trunk.
  const dragon=group(cast,0,0,0,-pi/2)
  sweep(dragon,B,[
    [35.13,14.34,2.18,1.31],[27.97,15.84,2.69,2.29,-.82],
    [18.96,22.96,3.04,2.58,-1.83],[11.05,40.27,3.04,2.47,-.54],
    [13.78,50.82,3.03,2.51,.63],[24.72,59.29,2.92,2.54,2.13],
    [39.67,69.77,2.94,2.53,1.47],[41.92,83.13,2.79,2.61,.3],
    [37.74,94.28,2.71,2.42,-.87],[29.16,106.83,2.86,2.58,-1.52],
    [15.43,121.49,2.79,2.62,-1.28],[12.39,129.74,2.6,2.36,-.26],
    [15.29,139.33,2.49,2.13,.94],[27.16,154.53,2.48,2.04,1.26],
    [30.13,161.87,2.41,2.26,1.04],[28.47,172.19,2.12,1.81,.62],
    [24.88,181.31,1.57,1.45,.33]
  ],170,16,7.25)
  for (const h of [47,129])sweep(dragon,B,[[2.8,h,2.19,1.65],[8.12,h,2.17,1.71],[12.57,h,1.98,1.48]],5,8)
  // Cheek and curled jaw are a flat solid casting about 15 mm thick.
  const mask=outline([[34.27,44.92],[40.23,46.42],[56.71,49.28],
    [56.57,46.38],[57.86,44.14],[57.17,41.27],[58.01,39.58],[58.06,33.68],
    [47.71,33.96,43.54,32.41,43.83,30.26],[44.91,18.17,43,17.24,36.94,17.49],
    [26.44,17.85,23.13,24.39,25.13,30.12],[26.74,33.78,30.07,32.56,29.87,30.34],
    [28.29,27.81,30.37,26.19,35.31,26.27],[35.56,34.34,34.27,44.92]])
  plate(dragon,B,mask,1.39,.16)
  // The two flame-shaped horns have separate roots and narrow channelled sides.
  const horns=[
    [[43.58,46.06,2.33,1.08],[39.98,51.19,2.62,1.21],[40.7,57.99,2.4,1.07],
      [47.44,66.03,2.31,1.08],[53.26,76.11,1.89,.99],[53.27,84.17,1.54,.71],[49.91,92.42,.22,.31]],
    [[51.29,47.36,2.19,.92],[49.88,52.32,2.13,.89],[53.79,58.08,1.97,.88],
      [57.19,65.57,1.21,.82],[56.79,77.79,.22,.24]]
  ]
  for(const path of horns){
    sweep(dragon,B,path,24,10)
    for(const s of [-1,1])line(dragon,J,path.map(([x,y,,z])=>[x,y,z*s]),.184,24)
  }
  const ear=outline([[34.42,43.57],[31.52,49.91],[33.88,54.53],[36.31,53.63,39.58,46.19]])
  plate(dragon,B,ear,1.21,.14)
  relief(dragon,[[33.72,49.39],[34.55,51.86],[36.48,48.22],[36.27,46.93],[34.44,48.15],[35.21,48.55]],.79,J,.217)
  relief(dragon,[[35.48,44.27],[41.17,44.17],[44.75,45.14],[51.54,45.87],[56.45,46.87]],.91,B,.39,12)
  relief(dragon,[[44.35,45.38],[45.53,38.24],[44.9,36.31],[51.11,36.41],[57.39,36.69]],.95,B,.34,12)
  relief(dragon,[[56.44,46.61],[55.31,44.37],[56.05,42.79],[55.51,39.56],[56.78,36.78]],.91,J,.28,10)
  relief(dragon,[[26.43,30.39],[28.11,31.34],[27.12,28.09],[29.17,24.23],
    [34.94,22.07],[39.26,22.17],[39.27,25.04],[37.59,25.16],[37.38,23.61]],.95,B,.49,22)
  relief(dragon,[[34.99,18.79],[40.13,18.97],[42.21,21.42],[42.16,27.92],
    [40.57,30.16],[41.38,32.16],[42.77,31.51]],.91,J,.29,16)
  for(const s of [-1,1]){
    ring(dragon,B,39.67,40.19,.96*s,3.51,.47,true,22)
    oval(dragon,D,39.67,40.19,s*1.04,2.98,2.98,.48,14)
    oval(dragon,B,39.67,40.19,s*1.41,2.54,2.47,1.28,16)
    for(let row=0;row<2;row++)for(let j=0;j<3;j++){
      const x=47.42+j*3.32, y=39.28+row*3.23+j*.21
      ring(dragon,B,x,y,s*.925,.88,.17,true,10)
      oval(dragon,J,x,y,s*.93,.68,.68,.084,8)
    }
  }
  // A single scroll-foot rests on the circular plinth.
  const foot=outline([[34.52,19.14],[42.43,19.71],[39.71,13.39,38.67,10.65],
    [40.16,9.38,40.59,11.72,42.91,11.29],[44.17,10.41,44.42,4.76],
    [39.11,4.54],[32.44,8.2],[31.77,9.36,34.56,12.14]])
  plate(dragon,B,foot,3.06,.19)
  relief(dragon,[[36.47,17.34],[39.21,15.71],[35.2,13.33],[37.76,11.66],
    [37.92,13.71],[35.78,15.83],[35.15,12.71]],1.79,J,.31,14)
  relief(dragon,[[35.09,10.52],[38.66,8.68],[41.23,8.53],[42.28,10.7]],1.79,B,.37,11)

  // Knuckled rear limb with four long fingers and a hooked thumb.
  const arm=outline([[13.49,130.42],[20.56,130.63,30.58,131.67,29.94,137.22],
    [29.5,141.59,26.34,139.1,26.68,141.48],[27.19,145.37,31.96,143.33,32.2,139.19],
    [32.82,131.91,29.48,129.14,32.73,124.36],[35.42,122.11,35.44,117.33],
    [36.3,108.83,40.21,106.43,45.93,104.7],[39.76,102.63,32.92,106.69,30.4,116.96],
    [29.63,113.47,28.39,112.56,25.43,112.9],[28.77,114.62,28.09,119.3,29.66,124.15],
    [28.41,126.76,25.97,127.58,24.31,127.03],[19.3,124.08,15.61,122.87,13.49,126.41]])
  plate(dragon,B,arm,1.53,.25)
  relief(dragon,[[27.63,141.19],[30.66,141.58],[31.18,136.13],[30.1,132.7],
    [26.09,129.44],[19.76,129.35],[17.05,127.7],[18.72,125.46],[21.44,126.62],[20.59,128.2],[19.31,127.49]],1.06,J,.23,22)
  relief(dragon,[[30.59,118.77],[31.79,119.76],[33.19,117.56],[31.24,117.97]],1.03,J,.25,9)
  for(let i=0;i<3;i++){
    relief(dragon,[[31.26+i*1.42,116.25],[33.21+i*1.25,109.47+i*.81],
      [37.48+i*.68,105.18+i*.35],[41.83,104.08+i*.38]],1.06,J,.19,10)
  }
  // Short and long suspended blades have a lozenge and a hooked end.
  function ferrule(x,y,r){
    const f=group(dragon,x,y)
    f.scale.setScalar(r)
    lathe(f,B,[[0,-5.61],[1.11,-5.61],[1.4,-5.19],[1.19,-2.87],
      [1.43,-2.4],[1.24,-1.98],[1.16,-.12],[1.5,.42],[0,.59]],10)
    for(let i=0;i<8;i++){
      const rib=group(f,0,0,0,i*tau/8)
      for(const h of [-.94,-3.83])oval(rib,J,0,h,1.22,.21,.86,.139,6)
    }
    for(let s of [-1,1])ring(f,B,s*1.48,.17,0,.74,.32,true,10)
  }
  function blade(x,y,ratio){
    const blade=group(dragon,x,y)
    blade.scale.set(ratio,ratio,ratio)
    const shape=outline([[-1.41,1.13],[1.44,1.12],[1.59,-7.1],[2.93,-8.22],[1.76,-9.52],
      [2.74,-15.19],[1.91,-17.52],[2.09,-22.81,3.85,-27.49],
      [-3.71,-22.73,-2.63,-19.14],[-3.24,-15.44],[-1.1,-9.42],[-2.91,-8.21],[-1.65,-7.37]])
    plate(blade,B,shape,1.27,.18)
    relief(blade,[[-2.31,-8.27],[0,-8.66],[2.46,-8.18]],.86,B,.36,6)
    relief(blade,[[-.1,-11.31],[1.36,-15.69],[-.21,-19.26],[-1.56,-15.71],[-.1,-11.31]],.87,J,.22,10)
    for(let s of [-1,1]){
      ring(blade,B,s*1.32,.29,0,.99,.42,true,12)
      line(blade,J,[[0,-1.32,s*.92],[0,-4.32,s*.92],[.01,-6.34,s*.92]],.22,5)
    }
    return blade
  }
  sweep(dragon,B,[[28.8,160.17,1.62],[36.33,158.62,1.42],[46.75,155.54,1.46],
    [48.38,148.55,1.44],[47.78,139.41,1.19]],24,10,1.25)
  blade(47.75,139.12,1.5)
  sweep(dragon,B,[[30.03,159.45,1.34],[36.92,154.49,1.04],[36.77,146.48,1.02]],13,8,.77)
  ferrule(36.8,146.54,1.18)
  sweep(dragon,B,[[32.71,101.73,1.48],[25.07,103.54,1.28],[19.89,101.12,1.03],
    [18.68,95.74,1.03]],13,8,.76)
  ferrule(18.68,95.74,1.1)
  blade(18.68,95.42,.77).rotation.y=pi
  line(dragon,B,[[29.73,161.17],[26.11,162.84],[23.65,165.01],[22.12,162.26],
    [24.08,161.34],[24.32,163.01]],.91,16,8)
  line(dragon,B,[[40.72,85.01],[37.09,85.21],[33.38,86.48]],.62,7,7)
  line(dragon,B,[[37.04,85.29],[38.71,87.42],[38.09,89.74],[35.24,90.56]],.56,9,7)
  const extent = new T.Box3().setFromObject(cast, true)
  cast.scale.setScalar(4 / (extent.max.y - extent.min.y))
  cast.position.y = -extent.min.y * cast.scale.y
  root.updateMatrixWorld(true)
  root.userData.birds = birds.map(b => b.localToWorld(vec(5.5, 17.1, 0)).toArray())
  return root
}
