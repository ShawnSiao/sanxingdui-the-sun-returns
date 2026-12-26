import * as T from 'three'

// K2②:148, Sanxingdui Museum. The measured envelope is 138 × 66 × 85 cm.
// Sculptural reconstruction from the published frontal and three-quarter
// views, not a survey mesh. https://museum.shu.edu.cn/info/1030/3736.htm
export function makeMask(M) {
  const mask = new T.Group()
  mask.name = '青铜纵目面具'
  const { sin, cos, exp, abs, PI, pow } = Math
  const { bronze, dark, lip, jade } = M
  const mix = (a, b, t) => a + (b - a) * t
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)
  const bell = x => exp(-x * x)
  const spline = p => {
    const curve = new T.CatmullRomCurve3(p.map(([x,y,z]) => new T.Vector3(x,y,z)))
    return t => curve.getPointAt(t).toArray()
  }
  // Grid strips use the same local coordinates for outside, lining and cut edges.
  function patch(name, mat, nx, ny, fn, flip = false, cut) {
    const points = [], uv = [], idx = []
    // The eyelid tips and pupil caps collapse a strip to a triangle fan.
    const same = (a,b) => points[3*a]===points[3*b] &&
      points[3*a+1]===points[3*b+1] && points[3*a+2]===points[3*b+2]
    for (let j = 0; j <= ny; ++j) {
      for (let i = 0; i <= nx; ++i) {
        const u = i / nx, v = j / ny
        const [x,y,z] = fn(u, v, i, j)
        // A small amount of common casting distortion across joined surfaces.
        const warp=.0042*sin(5.7*x-3*y+5*z)*cos(y*8.11-z*7.3)
        points.push(Math.fround(x+.0045*sin(y*6+z*2+x*6.44)+.0022*cos(x*11-y*3-z*9)),
          Math.fround(y+.0062*sin(3.29*x+z)+.0021*sin(16*x+4*y)*cos(7*z-2*y)),
          Math.fround(z+warp+.0018*sin(18*x+11*y+6*z)+.0013*cos(26*y-16*z-6*x)))
        uv.push(u,v)
        if (!i || !j || cut?.(i,j)) continue
        const d = i + (nx+1)*j, c = d-1, b = d-nx-1, a = b-1
        if (!same(b,d)) idx.push(a, flip ? d : b, flip ? b : d)
        if (!same(a,c) && !same(c,d)) idx.push(a, flip ? c : d, flip ? d : c)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    if(name==='柱目'){
      const normal=geo.attributes.normal,n=new T.Vector3(),p=new T.Vector3()
      // Join shading across the split perimeter and the pole of each cap.
      for(let j=0;j<=ny;j++){
        const left=(nx+1)*j,right=left+nx
        const stride=same(left,left+1)?1:nx
        n.set(0,0,0)
        for(let i=left;i<=right;i+=stride)n.add(p.fromBufferAttribute(normal,i))
        n.normalize()
        for(let i=left;i<=right;i+=stride)normal.setXYZ(i,n.x,n.y,n.z)
      }
    }
    const m = new T.Mesh(geo,mat)
    m.name = name
    mask.add(m)
  }
  // u runs along the curved face, y is the height. The last third of the
  // circumference wraps back into two almost parallel temporal plates.
  const U = 1.57, H = .953
  // The edge of each high cheek plate is a shallow crescent with a sharp
  // return. Align two mesh rows to it so the highlight follows the casting.
  function malar(a) {
    const width=ease((a-.21)/.154)*ease((1.55-a)/.214)
    return mix(-.21,Math.min(.239,1.327*(a-.692)**2-.238),width)
  }
  function shell(u,y,relief=0,soft=.012) {
    const a = abs(u), s = sin(u), c = cos(u), k = 1-c
    const jaw=ease((-y-.179)/.532), heel=ease((-y-.704)/.235)
    const cheekDist=y-malar(a)
    const cheek=.112*ease((cheekDist+soft)/(soft*2))*ease((a-.304)/.232)*
      ease((1.333-a)/.214)*(.36*bell(cheekDist/.243)+.64*bell(cheekDist/.617))
    const edge=ease((a-1.43)/.14)*(.017+.042*bell((y+.67)/.127))
    const nose=.095*bell(u/.191)*bell((y-.157)/.223)
    const r=relief+nose+cheek+edge
    const chin=.12*ease((-y-.239)/.364)+.181*heel-.023*bell((y+.691)/.038)
    return [
      (.944-.047*jaw+.052*heel+.049*y+r)*s,
      y-k*(.171*ease((y-.24)/.69)-.056*jaw),
      .598-1.026*k-.843*k**3+(chin+r)*c-.068*y
    ]
  }
  const shellX=80,shellY=60,du=U/shellX,dy=H*2/shellY
  // These are actual openings through both skins, including their return faces.
  const openings=[[-5,5,44,54],[68,74,42,51],[67,74,5,11],
    [-74,-68,42,51],[-74,-67,5,11]]
  const holes = (i,j) => openings.some(([l,r,b,t]) =>
    i-shellX>l && i-shellX<=r && j>b && j<=t)
  const shellPt=(i,j,d)=>{
    const u=i*du, crest=malar(abs(u))
    const y=j<=12?j*dy-H:j<=21?mix(12*dy-H,crest-.012,(j-12)/9):j<22?crest-.012+(j-21)*.024:
      j<41?mix(crest+.012,41*dy-H,(j-22)/19):j*dy-H
    return shell(u,y,-.036*d)
  }
  for (let d = 0; d <= 1; ++d) {
    patch(d ? '面具内壁' : '面壳',d ? jade : bronze,2*shellX,shellY,
      (u,v,i,j) => shellPt(i-shellX,j,d),!!d,holes)
  }
  for (const [l,r,b,t] of [[-shellX,shellX,0,shellY], ...openings]) {
    const outer = l === -shellX
    for (const [a,z,height] of [[l,r,b],[r,l,t]]) {
      patch(outer ? '上下沿' : '方孔横壁',outer ? lip : dark,r-l,1,
        (u,v) => shellPt(mix(a,z,u),height,v),outer)
    }
    for (const [a,z,side] of [[b,t,r],[t,b,l]]) {
      patch(outer ? '侧沿' : '方孔侧壁',outer ? lip : dark,t-b,1,
        (u,v) => shellPt(side,mix(a,z,u),v),outer)
    }
  }

  // The underside of the nose steps back very sharply. Its central ridge
  // hooks forward and the two windswept nostrils are scooped out of the wings.
  const bridge=spline([
    [-.25,.281,.555],[-.301,.34,.665],[-.319,.367,.797],
    [-.317,.383,.936],[-.314,.39,1.037],[-.304,.398,1.045],
    [-.241,.409,1.037],[-.154,.411,.995],[-.067,.364,.923],
    [.041,.266,.826],[.103,.216,.78],[.179,.175,.729],
    [.274,.141,.67],[.36,.113,.582]
  ])
  const nostril=spline([
    [.403,-.148,.002],[.327,-.078,.027],[.259,-.026,.043],
    [.181,-.033,.051],[.153,-.099,.045],[.171,-.177,.041],
    [.221,-.214,.034],[.272,-.205,.03],[.284,-.164,.024],
    [.251,-.145,.019],[.215,-.172,.003]
  ])
  const cuts=Array.from({length:52},(_,i)=>{
    const [x,y,r]=nostril(i/52),[u,v,d]=nostril((i+1)/52)
    return [x,y,r,u-x,v-y,d-r,1/((u-x)**2+(v-y)**2)]
  })
  // Recover the depth of the cast plate at each nasal cross-section. This
  // lets the bridge flow into the forehead and the wings meet the cheeks.
  function facialDepth(x,y){
    let l=0,r=.532
    for(let i=0;i<10;i++){
      const a=(l+r)*.5
      if(shell(a,y,0,.074)[0]<x)l=a
      else r=a
    }
    return shell((l+r)*.5,y,0,.074)[2]
  }
  patch('钩鼻与内卷鼻翼',bronze,132,81,(t,v)=>{
    const [y,w,z]=bridge(v),x=w*(2*t-1),q=abs(x)/w
    const yy=y+.058*(1-q**.873)*ease((z-.67)/.331)*ease((-.143-y)/.139)
    let cut=1,depth=0
    if(abs(x)>.095&&yy<.057&&yy>-.266){
      for(const [a,b,r,dx,dy,dr,inv] of cuts){
        const px=abs(x)-a,py=yy-b
        const k=Math.max(0,Math.min(1,(px*dx+py*dy)*inv))
        const width=r+k*dr,dist=((px-k*dx)**2+(py-k*dy)**2)/(width*width)
        if(dist<cut){
          cut=dist
          depth=.12*ease(width/.032)
        }
      }
    }
    const carve=depth*(1-ease(cut**.94))*ease((abs(x)-.098)/.078)
    const sharp=.402*q+.411*q*q+.187*q**8
    const slope=mix(sharp,ease(q),ease((yy+.126)/.231))
    const wing=.041*bell((abs(x)-.279)/.108)*bell((yy+.174)/.129)
    const ridge=.011*bell(x/.05)*bell((yy+.131)/.189)
    const rise=(z-shell(0,yy)[2])*ease((.34-yy)/.182)
    const swell=(1-slope)*rise+wing+ridge
    const edge=.018*q**7+.009*ease((yy-.263)/.062)
    return [x,yy,facialDepth(abs(x),yy)+swell-Math.min(carve,Math.max(0,swell*.93))-edge]
  })

  for (const side of [-1,1]) {
    const mirror = side < 0
    const sculpt = (name,mat,nx,ny,fn,reverse=false) =>
      patch(name,mat,nx,ny,(...args) => {
        const [x,y,z] = fn(...args)
        return [side*x,y,z]
      },mirror !== reverse)

    // Tapering bands cast into each ear, with bevelled faces.
    function ribbon(name, path, frame, mat = bronze) {
      const follow = spline(path)
      const bevel=[[-1,-.012],[-.97,.004],[-.946,.031],[-.871,.034],
        [0,.036],[.823,.035],[.922,.032],[.958,.007],[1,-.012]]
      sculpt(name,mat,52,bevel.length-1,(t,v,i,j) => {
        const [x,y,w] = follow(t)
        const a=follow(Math.max(0,t-.002)), b=follow(Math.min(1,t+.002))
        const dx=b[0]-a[0], dy=b[1]-a[1], [q,h]=bevel[j]
        const f=q*w/Math.hypot(dx,dy)
        return frame(x-dy*f,y+dx*f,h*ease(w/.025))
      })
    }

    // Broad, almost flat blade brows. The inner corners are steep and
    // triangular, while the outer ends turn up towards the temple opening.
    const brow=[[0,-.008],[.004,.038],[.019,.071],[.037,.079],[.079,.08],
      [.26,.077],[.56,.066],[.848,.047],[.941,.039],[.986,.032],[1,-.007]]
    sculpt('刀眉',bronze,64,brow.length-1,(t,v,i,j)=>{
      const [q,r]=brow[j],a=.124+1.162*t
      const bottom=.43+.176*(1-exp(-t*8.44))-.036*t+.042*ease((t-.884)/.116)
      const thick=(.202-.071*t+.037*sin(PI*t))*Math.sqrt(1-(1-t)**23)
      const taper=ease((1-t)/.05)*ease(t/.042)
      return shell(a,bottom+q*(.004+thick*ease((1-t)/.047)),r*taper)
    })
    const upper=spline([[.154,.132],[.178,.317],[.242,.446],[.377,.492],
      [.538,.499],[.718,.49],[.942,.454],[1.078,.441],[1.166,.471],[1.212,.51]])
    const lower=spline([[.154,.132],[.241,.16],[.32,.168],[.398,.139],
      [.48,.061],[.592,.037],[.682,.077],[.812,.153],[1.04,.179],
      [1.136,.232],[1.192,.357],[1.212,.51]])
    // A narrow upper arris, deep sloped cut and broad lid bulge cast in
    // one section. Both patches share the same centre line and end points.
    const lid=[[0,-.009],[.009,.026],[.029,.032],[.047,.03],[.057,.021],
      [.079,.007],[.147,.008],[.175,.016],[.2,.052],[.228,.082],
      [.271,.108],[.372,.127],[.5,.13]]
    for(const [edge,sign] of [[lower,1],[upper,-1]]){
      sculpt('上挑目眶',bronze,66,lid.length-1,(t,v,i,j)=>{
        const [q,r]=lid[j],[x,y]=edge(t),[ox,oy]=(sign>0?upper:lower)(t)
        const taper=(.662+.338*pow(Math.max(0,sin(PI*t)),.45))*ease(t/.093)*ease((1-t)/.089)
        return shell(mix(x,ox,q),mix(y,oy,q),r*taper)
      },sign<0)
    }
    // The two drum-shaped pupils project about 16 cm. Each has a raised
    // collar with two turned seams and a gently crowned, unpierced face.
    const angle=.497,cx=.49,cy=.262,cz=.638
    const barrel=[[-.204,.199],[-.118,.202],[-.061,.218],[-.04,.224],
      [-.02,.224],[-.009,.211],[0,.207],[.006,.20],[.018,.186],[.071,.181],
      [.173,.178],[.221,.178],[.227,.181],[.23,.187],[.239,.188],
      [.279,.186],[.29,.185],[.294,.179],[.297,.177],[.372,.177],
      [.421,.179],[.44,.178],[.448,.175],[.454,.168],[.457,.144],
      [.46,.101],[.462,.058],[.464,0]]
    const point = (theta,r,h) => {
      r*=.973
      h*=.987
      const x = cos(theta)*r
      return [cx + x*cos(angle)+h*sin(angle), cy + sin(theta)*r+.009*h,
        cz + h*cos(angle)-x*sin(angle)]
    }
    for(const [first,last,mat] of [[0,7,bronze],[7,12,bronze],
      [12,17,bronze],[17,22,bronze],[22,27,bronze]]) {
      sculpt('柱目',mat,72,last-first,(t,v,i,j) => {
        const [h,r] = barrel[j+first]
        return point(t*2*PI,r,h)
      })
    }

    // Two cut lines leave a distinct central ridge. Most of the sweep
    // takes place around the far corners; from the front it is almost level.
    const mouth=[
      [-.119,-.008],[-.091,.001],[-.079,.021],[-.073,.049],[-.068,.061],
      [-.058,.073],[-.048,.072],[-.043,.059],[-.036,.032],[-.029,.029],
      [-.024,.033],[-.019,.073],[-.013,.078],[.013,.078],[.018,.075],
      [.022,.054],[.026,.031],[.039,.03],[.045,.061],[.052,.078],
      [.059,.081],[.066,.078],[.073,.061],[.084,.031],[.11,.012],[.161,-.012]
    ]
    for(const [a,b,mat] of [[0,8,bronze],[8,10,dark],[10,16,bronze],
      [16,17,dark],[17,25,bronze]]){
      sculpt('口棱',mat,62,b-a,(t,v,i,j)=>{
        const [d,r]=mouth[j+a],q=t*1.294
        const y=-.626+.035*t*t+.361*pow(t,5.62)
        const f=1-.989*pow(t,4.06)
        return shell(q,y+f*d,r*ease((1-t)/.155)*(1-.266*t)+.023*bell(q/.176))
      })
    }

    // The two flaring ears are doubly curved shells. Matched profiles permit
    // the hollow below the rim to turn in sharply at the root of each wing.
    const contours=[
      [[.859,-.399],[1.116,-.358],[1.225,-.323],[1.27,-.211],
        [1.315,-.016],[1.391,.117],[1.519,.204],[1.723,.252],[1.846,.321],
        [1.913,.44],[1.952,.687],[1.969,.747],[2,.791],[1.958,.788],
        [1.906,.812],[1.789,.898],[1.715,.925],[1.595,.893],
        [1.342,.761],[1.111,.594],[.926,.39]],
      [[.874,-.338],[1.09,-.303],[1.174,-.271],[1.218,-.179],
        [1.268,.015],[1.349,.158],[1.472,.246],[1.695,.301],[1.815,.362],
        [1.869,.472],[1.903,.683],[1.923,.745],[1.932,.754],[1.904,.76],
        [1.866,.777],[1.765,.848],[1.71,.862],[1.621,.842],
        [1.349,.703],[1.143,.552],[.924,.332]],
      [[.914,-.019],[1.064,.026],[1.143,.111],[1.211,.219],
        [1.352,.339],[1.596,.454],[1.684,.513],[1.744,.596],
        [1.728,.657],[1.674,.671],[1.537,.632],[1.294,.52],[.928,.227]]
    ].map(spline)
    const earZ=(x,y)=>-1.103+.106*(x-1.19)+.472*(x-1.28)**2+.234*(y-.16)**2
    const earX=(x,y)=>Math.max(x,.858+.072*(y+.364))
    const earRows = [
      [0,0,-.068],[0,0,-.022],[0,.041,-.006],[0,.139,.001],
      [0,.919,.005],[0,.972,-.001],[1,0,-.009],[1,.068,-.058],
      [1,.227,-.101],[1,.507,-.118],[1,.77,-.12],[1,1,-.124]
    ]
    const earPoint = (t,j,d=0) => {
      const [k,q,h] = earRows[j], a = contours[k](t), b = contours[k+1](t)
      const x=mix(a[0],b[0],q), y=mix(a[1],b[1],q)
      return [earX(x,y),y,earZ(x,y)+h-d]
    }
    for(const [a,b,mat] of [[0,2,bronze],[2,6,bronze],[6,11,bronze]]) {
      sculpt('展耳',mat,124,b-a,(t,v,i,j)=>earPoint(t,a+j))
    }
    // Connect the two long edges of the curved well. This filling is
    // subdivided to preserve the fold on the concave side.
    for (const back of [false,true]) {
      if(back)sculpt('耳背',jade,124,10,(t,v,i,j)=>earPoint(t,j+1,.046),true)
      sculpt('耳心',back?jade:bronze,62,3,(t,v)=>{
        const a=earPoint(.5*t,11), b=earPoint(1-.5*t,11)
        const x=mix(a[0],b[0],v), y=mix(a[1],b[1],v)
        return [x,y,earZ(x,y)-.124-(back?.046:0)]
      },back)
    }
    const earFrame=(x,y,h)=>[earX(x,y),y,earZ(x,y)-.108+h*2.179]
    ribbon('上卷云纹',[[.887,.154,.05],[1.071,.164,.055],[1.166,.186,.054],
      [1.21,.262,.05],[1.221,.342,.041],[1.162,.356,.035],
      [1.105,.331,.027],[1.088,.279,.011],[1.143,.259,.003]],earFrame)
    ribbon('耳梁',[[.892,.023,.048],[1.068,.036,.061],[1.166,.049,.054]],earFrame)
    ribbon('下卷云纹',[[.886,-.104,.048],[1.036,-.091,.05],[1.1,-.091,.05],
      [1.111,-.148,.049],[1.081,-.207,.042],[1.013,-.229,.023],[1.003,-.192,.006]],earFrame)
  }
  // Preserve the mounting origin and the known outer envelope. The scale
  // used by world.js is 0.345 m per model unit.
  const box = new T.Box3().setFromObject(mask)
  const size = box.getSize(new T.Vector3())
  const center = box.getCenter(new T.Vector3())
  for (const m of mask.children) {
    m.geometry.translate(-center.x,-center.y,-center.z)
    m.geometry.scale(4/size.x,4*66/138/size.y,4*85/138/size.z)
  }
  return mask
}
