import * as T from 'three'

// A rest pose for each kind of contact. Lengths in metres; the wrist is
// the IK effector and both the thumb and the four knuckles are articulated
// around the *same* prop frame. Fingers retain their curve as the prop turns.
// A short sleeve exposes the entire transition from forearm to palm.
export const continuousWrist=role=>role!=='bearer'
// Wider at the shoulders than at the foot. The four curled fingers can
// therefore press down and in, opposed by the thumb rather than slipping.
export const grindingStone=[[-.006,.032],[-.005,.036],[.001,.037],[.009,.038],
  [.017,.0395],[.025,.043],[.033,.046],[.04,.045],[.047,.041],[.053,.033],
  [.057,.022],[.059,.009],[.0592,.0005]]
export const bowlWrist=s=>new T.Vector3(s*.109,-.099,-.195)

export function hand({s,role,add,hero,skin}){
  const {sin,cos,PI,exp,max,min}=Math,parts=[]
  const V=(...xyz)=>new T.Vector3(...xyz)
  const flesh=new T.Color(skin),pink=flesh.clone().lerp(new T.Color(0xc0856d),.38)
  const nail=flesh.clone().lerp(new T.Color(0xb98271),.65)
  const venous=flesh.clone().lerp(new T.Color(0x554941),.38)
  const chapped=flesh.clone().lerp(new T.Color(0x843f29),.31)
  const artisan=role==='artisan'||role==='founder'
  const swell=(x,width)=>exp(-(x*x)/(width*width))

  // A moving dorsal frame avoids tangential twists through tightly bent
  // fingers. Non-circular sections give each pad a flattened contact face.
  function sweep(n,k,section,armAxis){
    const pos=[],col=[],idx=[]
    for(let i=0;i<=n;i++){
      const cross=section(i/n)
      for(let j=0;j<k;j++){
        const a=j*PI*2/k
        const [p,c,light]=cross(cos(a),sin(a))
        pos.push(p.x,p.y,p.z)
        col.push(c.r*light,c.g*light,c.b*light)
        if(!i)continue
        const l=(i-1)*k+j,r=(i-1)*k+(j+1)%k
        idx.push(l,r,l+k,l+k,r,r+k)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.setIndex(idx)
    g.computeVertexNormals()
    if(armAxis)g.userData.armAxis=armAxis
    parts.push({g,k,n})
  }
  // Grade the normals and pigmentation across the webs and the thenar
  // pad. The ring centres set the skeleton; only adjacent skin is softened.
  function finish(){
    if(hero&&(artisan||role==='pour'||role==='priest')){
      const {g:palm,k,n}=parts[0],base=palm.attributes
      const pts=base.position.array,norm=base.normal.array
      const smooth=new Float32Array(norm.length),weights=new Float32Array(pts.length/3)
      for(const finger of parts.slice(1)){
        const {position,normal,color}=finger.g.attributes
        const src=position.array,col=color.array
        const end=finger.k*Math.floor(finger.n*.44)
        for(let i=0;i<end;i++){
          const l=i*3,x=src[l],y=src[l+1],z=src[l+2]
          let best=.0078**2,m=-1
          for(let b=(n-28)*k*3;b<pts.length;b+=3){
            const dx=pts[b]-x,dy=pts[b+1]-y,dz=pts[b+2]-z,d=dx*dx+dy*dy+dz*dz
            if(d<best){m=b;best=d}
          }
          if(m<0)continue
          const v=normal.array
          const dot=v[l]*norm[m]+v[l+1]*norm[m+1]+v[l+2]*norm[m+2]
          if(dot<-.4)continue
          const f=.67*(1-T.MathUtils.smoothstep(Math.sqrt(best),.0019,.0078))
          const k0=m/3
          for(let ax=0;ax<3;ax++){
            smooth[m+ax]+=v[l+ax]*f
            v[l+ax]+=f*(norm[m+ax]-v[l+ax])
            col[l+ax]+=f*(base.color.array[m+ax]-col[l+ax])
          }
          weights[k0]+=f
        }
      }
      for(let i=0;i<weights.length;i++)if(weights[i]>.02){
        const w=.43*Math.min(1,weights[i]*2)
        for(let j=3*i;j<3*i+3;j++)norm[j]+=w*(smooth[j]/weights[i]-norm[j])
      }
      for(const {g} of parts)g.normalizeNormals()
    }
    // Conform soft pads to the turned surface. Work in the same local
    // frame as the held object so rotation cannot break the contact.
    if(role==='pour'||(role==='artisan'&&s>0)){
      const bowl=role==='pour',w=bowl?bowlWrist(s).add(V(0,0,.129)):V(0,.09,-.077)
      const profile=bowl?[[-.086,.047],[-.073,.07],[-.056,.095],[-.034,.115],[-.015,.125],[-.009,.128],[0,.13]]:
        grindingStone
      const v=V()
      for(let piece=0;piece<parts.length;piece++){
        const {g}=parts[piece],p=g.attributes.position
        for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).add(w)
          const rad=Math.hypot(v.x,v.z)
          for(let k=1;k<profile.length;k++){
            const [h1,r1]=profile[k-1],[h2,r2]=profile[k]
            if(v.y<h1||v.y>h2)continue
            const slope=(r2-r1)/(h2-h1),gap=r1+(v.y-h1)*slope-rad
            if(gap<=-.00062)break
            const lift=.5*(gap+Math.sqrt(gap*gap+.00042**2))
            const shift=lift/(1+slope*slope)
            v.y-=slope*shift
            v.x*=1+shift/rad;v.z*=1+shift/rad
            v.sub(w)
            p.setXYZ(j,v.x,v.y,v.z)
            break
          }
        }
      }
    }
    if(role==='priest'){
      // A narrow, drily polished tang. The pad flattens against either
      // face, with a little extra clearance over the raised eyelet.
      for(const {g} of parts){
        const p=g.attributes.position
        for(let j=0;j<p.count;j++){
          const x=Math.abs(p.getX(j)+s*.098)
          if(x>.0481)continue
          const y=p.getY(j)+.061+s*.006,z=p.getZ(j)-.035
          const rim=swell(Math.hypot(x,y-.083)-.0138,.0024)
          const d=.00813+.00088*rim-Math.abs(z)
          if(d>-.0003)p.setZ(j,.035+z+Math.sign(z)*.5*(d+Math.hypot(d,.00035)))
        }
      }
    }
    for(const {g} of parts)add(g,skin,0,0,0,0,0,0,7)
  }
  function frames(nodes,dorsal){
    const line=new T.CatmullRomCurve3(nodes)
    const axis=V(),normal=V(),side=V()
    return t=>{
      const p=line.getPointAt(t)
      line.getTangentAt(t,axis)
      if(typeof dorsal==='function')normal.copy(dorsal(t,p))
      else normal.copy(dorsal)
      normal.addScaledVector(axis,-normal.dot(axis)).normalize()
      side.crossVectors(axis,normal).normalize()
      return {p,axis,normal,side}
    }
  }
  function digit(nodes,r,dorsal,thumb=false,ordinal=0){
    const frame=frames(nodes,dorsal)
    sweep(hero?(artisan?62:48):13,hero?(artisan?26:20):8,u=>{
      const t=u>.89?.89+.11*sin(PI*.5*(u-.89)/.11):u
      const {p,normal,side}=frame(t)
      const j1=thumb?.452:.451+.025*sin(ordinal*1.33),j2=thumb?.681:.707+.016*cos(ordinal*1.45)
      const knuckle=1.11*swell(t-.211,.105)+swell(t-j1,.076)+.76*swell(t-j2,.052)
      const fold=swell(t-j1-.014,.023)+.75*swell(t-j2-.014,.018)
      const pad=.112*swell(t-.858,.102)+.091*swell(t-.603,.072)
      const end=t<=.906?1:Math.sqrt(max(.00003,1-((t-.906)/.094)**2))
      const rootScale=role==='founder'||role==='helper'||role==='priest'?(.012+.988*T.MathUtils.smoothstep(t,0,.154)):1
      const w=rootScale*r*(1.142-.416*t+.079*knuckle+.096*swell(t-.873,.087))*end
      const tint=flesh.clone().lerp(pink,min(1,.71*t+.31*knuckle))
      const cuticle=(thumb?.811:.793)+.008*sin(ordinal+s)
      return (a,b)=>{
        const back=a>0
        const edge=.964-.048*b*b+.006*sin(3*b+ordinal)
        const root=cuticle+.051*b*b+.006*sin(4*b+ordinal)
        const plate=back&&t>root&&t<edge&&Math.abs(b)<.671
        const margin=back?(Math.abs(b)<.68?swell(t-root,.019):.58*swell(Math.abs(b)-.703,.079)*swell(t-.879,.087)):0
        const ridge=t-.043*b*b-.008*sin(6*b+ordinal)
        // Tension gathers at either side of the extensor tendon,
        // leaving a smooth plane over the distal phalanx.
        const lateral=swell(Math.abs(b)-.55,.21)
        const lines=back?a**1.61*(swell(ridge-j1,.011)+.69*swell(ridge-j1-.041,.013)
          +.64*swell(ridge-j2+.027*b,.011)+.39*swell(t-j1+.038-.021*b*b,.013)):0
        const joint=swell(t-j1,.056)+.64*swell(t-j2,.039)
        const tendon=back?swell(b+.048*sin(13*t+ordinal),.27)*swell(t-.384,.261):0
        const h=back?.844+.182*knuckle-.029*fold-.053*pad-.056*lines
          +.133*joint*lateral+.073*tendon:.942+pad-.091*fold
        const flatten=a*(1+.234*b*b)
        const bone=back?.088*joint-.065*swell(t-.58,.076):0
        const q=p.clone().addScaledVector(normal,flatten*w*h).addScaledVector(side,b*w*(1+.094*a*a+bone))
        const light=.756+.074*t+(back?.033:-.168)*knuckle-.04*fold-.134*b*b-.237*lines-.28*margin+.074*tendon
        // Keep the nail in the fingertip's own topology. A shallow,
        // squared crescent catches the rim light without a white cap.
        if(plate)q.addScaledVector(normal,r*(.021+.045*b*b-.049*swell(t-root,.021)))
        if(back&&t>.805)q.addScaledVector(normal,-.108*r*swell(t-.889,.076)*max(0,1-2*b*b))
        const tone=back&&joint>.04?tint.clone().lerp(chapped,.62*joint):tint
        return [q,plate?nail:tone,light+(plate?.154+.18*swell(t-edge+.013,.011)+.068*swell(t-root-.023,.018):0)]
      }
    })
  }
  function palm(points,dorsal,dimensions){
    const shaft=points[1].clone().sub(points[0]).normalize()
    const frame=frames(points,dorsal)
    const len=hero?36:11,fore=continuousWrist(role)?(hero?(artisan?31:21):8):0
    const shape=(p,normal,side,h,w,t)=>{
      return (a,b)=>{
        const knuckles=swell(t-.81,.149)
        const ridges=knuckles*(.5+.5*cos(PI*(b*4+1)))**1.32
        const tendons=swell(t-.578,.308)*(.5+.5*cos(PI*(b*4.31+1+.132*sin(t*5))))**2
        const trail=.18*sin(7*t+s)+.128*sin(13*t)-.08
        const vein=a>0?a*a*(swell(b-trail,.072)*swell(t-.14,.481)
          +.73*swell(b-trail-.21+.81*t,.069)*swell(t+.064,.196)
          +.58*swell(b-trail+.462+.62*t,.058)*swell(t+.127,.231)):0
        const ulnar=.138*swell(t-.234,.078)*swell(b+.79,.18)
        const depth=h*(a>0?.991+.182*ridges+.153*tendons+.256*b*b+.042*vein:1.04+.202*b*b)
        const q=p.clone().addScaledVector(normal,a*depth).addScaledVector(side,b*w*(1+ulnar))
        const creases=(.11*swell(t-.328,.024)+.077*swell(t-.394,.018))*max(0,-a)
        const tint=vein>.02?flesh.clone().lerp(venous,.58*vein):ridges>.25?flesh.clone().lerp(chapped,.34*ridges):flesh
        return [q,tint,.83+.148*ridges+.073*tendons-.084*b*b-.172*knuckles*(1-ridges)-creases]
      }
    }
    sweep(len+fore,hero?40:12,v=>{
      const t=(v*(len+fore)-fore)/len
      if(t<0){
        // Continue the palm's first ring all the way under the sleeve.
        // The proximal rows follow the forearm bone. Distal rows remain
        // rigidly attached to the wrist and its contact with the tool.
        const d=-t*len/fore
        const {p,normal,side}=frame(0)
        p.addScaledVector(shaft,-.152*d)
        const u=T.MathUtils.smoothstep(d,.016,.97)
        const width=.025+.017*u+.0013*Math.sin(d*PI)
        const depth=.021+.0197*u+.0013*Math.sin(d*PI)
        return shape(p,normal,side,depth,width,t)
      }
      const k=min(1,t)*(dimensions.length-1),i=min(dimensions.length-2,Math.floor(k)),u=k-i
      const [h,w]=dimensions[i].map((a,k)=>a+(dimensions[i+1][k]-a)*u)
      const {p,normal,side}=frame(min(1,t))
      return shape(p,normal,side,h,w,t)
    },fore?{shaft,fore,len,cols:hero?40:12}:null)
  }
  const dims=[[.021,.025],[.022,.029],[.021,.035],[.018,.039],[.016,.039],[.013,.036],[.003,.024]]
  if(role==='pour'){
    // The thenar eminence rises up towards the lip. Spread digits follow
    // separate arcs under the vessel, with the little finger by the foot.
    const wrist=bowlWrist(s)
    const at=(x,y,z)=>V(s*x,y,z-.129).sub(wrist)
    const wall=[[-.015,.125],[-.034,.115],[-.056,.095],[-.073,.07],[-.086,.047]]
    function contact(y,z,r){
      let i=0
      while(i<wall.length-2&&y<wall[i+1][0])i++
      const [h,r0]=wall[i],[h1,r1]=wall[i+1],slope=(r1-r0)/(h1-h)
      const d=r/Math.hypot(slope,1),radius=r0+slope*(y-h)+d
      return at(Math.sqrt(max(0,radius*radius-z*z)),y-d*slope,z)
    }
    palm([at(.108,-.107,-.079),at(.109,-.099,-.066),at(.111,-.077,-.046),
      at(.109,-.067,-.023),at(.102,-.063,-.001)],V(s*.699,-.681,-.06),
      [[.021,.025],[.023,.026],[.022,.035],[.018,.041],[.015,.041],[.011,.038],[.002,.026]])
    for(let i=0;i<4;i++){
      const y=[-.024,-.0415,-.056,-.0677][i],r=[.0093,.0096,.0089,.0079][i]
      const end=(s===1?[.058,.072,.058,.029]:[.065,.069,.052,.036])[i]
      const nodes=[at(.121-.011*i,-.044-.013*i,-.039),contact(y-.005,-.019,r*1.39),
        contact(y-.003,.004,r*1.224),contact(y+.0005-.00055*i,end*.51,r*.96),
        contact(y+.002,end*.821,r*.84),contact(y-.002,end,r*.77)]
      digit(nodes,r,(t,p)=>V(p.x+wrist.x,-.084-.019*i,p.z+wrist.z+.129),false,i)
    }
    digit([at(.112,-.087,-.056),at(.122,-.064,-.061),at(.124,-.044,-.048),
      at(.13,-.027,-.043),at(.134,-.009,-.029),at(.134,.007,-.019),at(.122,.011,-.013)],.0126,V(s,.6,0),true)
    return finish()
  }
  if(role==='priest'){
    const at=(x,y,z)=>V(s*(x-.098),y-.061-s*.006,z+.035)
    palm([at(.108,.06+s*.006,-.045),at(.098,.061+s*.006,-.035),
      at(.077,.061+s*.006,-.013),at(.066,.059+s*.006,.003),
      at(.054,.058+s*.006,.013)],V(.78*s,.115,.83),
      [[.021,.025],[.02,.029],[.018,.033],[.016,.039],[.015,.04],[.012,.037],[.002,.024]])
    for(let i=0;i<4;i++){
      const y=.09-.0195*i+.006*s,r=[.0092,.00945,.0087,.00781][i]
      const edge=(s>0?[.022,.0087,.014,.023]:[.014,.004,.008,.025])[i]
      const incline=(s>0?[.003,.002,-.002,-.004]:[.009,.004,-.001,-.002])[i]
      const path=[at(.075,y+.001,-.013),at(.067,y,.002),at(.056,y-.001,.015),
        at(.044,y+incline*.38,.0195),at(edge+.009,y+incline*.78,.008+r*.859),
        at(edge,y+incline,.008+r*.662)]
      digit(path,r,(t,p)=>V(s*(1.28-1.23*t),.032*i,.63+.6*t),false,i)
    }
    digit([at(.092,.065,-.031),at(.069,.083,-.027),at(.052,.091,-.023),
      at(.033,.097,-.0201),at(.019,.099,-.0178)],.0126,V(0,.24,-1),true)
    return finish()
  }
  if(s>0&&role==='artisan'){
    // A low, palm-sized rubbing stone. The thumb opposes the fingers
    // across its flanks. The wrist leads each pass, leaving the arm free.
    const at=(x,y,z)=>V(.001*x,.001*(y-91),.001*(z+77))
    palm([at(0,95,-91),at(0,88,-77),at(2,80,-54),
      at(.4,74,-27),at(0,71,-12),at(-1,67,4)],V(0,1,.19),
      [[.020,.024],[.019,.029],[.016,.033],[.015,.039],[.0138,.041],
        [.012,.041],[.008,.037],[.002,.024]])
    // Fan the metacarpals over the shoulder of the stone. The first
    // joints follow a staggered arc. The distal pads turn in beneath it.
    const paths=[
      [[-23,74,-23],[-30,71,1],[-37,62,14],[-43,48,26],[-44,34,32],[-41,24,31],[-36,18,29]],
      [[-7,75,-19],[-11,70,7],[-15,63,30],[-17,52,46],[-16,33,53],[-15,17,48],[-11,10,44]],
      [[11,74,-20],[11,68,6],[11,60,27],[11,50,45],[12,36,54],[12,23,51],[9,15,46]],
      [[28,71,-29],[31,65,-6],[35,59,12],[39,50,24],[41,41,32],[39,33,35],[35,27,36]]]
    paths.forEach((path,i)=>digit(path.map(v=>at(...v)),[.00916,.00954,.00872,.00765][i],
      (t,p)=>V(p.x,.05-.069*t,p.z-.077),false,i))
    digit([at(-16,80,-61),at(-29,69,-48),at(-39,55,-36),at(-46,46,-27),
      at(-53,34,-18),at(-50,24,-16),at(-45,20,-13)],.01245,V(-1,.29,-.34),true)
    return finish()
  }
  if(role==='bow'||(artisan&&s<0)){
    const at=(x,y,z)=>V(s*x,y,z)
    palm([at(0,.005,-.016),at(0,0,0),at(-.001,-.006,.026),at(0,-.014,.055),
      at(.001,-.018,.079)],V(0,1,.18),dims)
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.0187,z=artisan?[.147,.162,.152,.123][i]:[.158,.164,.148,.131][i]
      const r=[.00928,.00962,.00877,.00792][i]
      const d=artisan?[.006,.002,.0004,.009][i]:0
      const spread=artisan?[-.036,-.011,.014,.033][i]:x*1.23
      const distal=artisan?[.72,.77,.79,.748][i]:.75
      const pad=artisan?[-.00045,-.00087,-.00053,.00019][i]:.000035
      digit([at(x*.88,-.013,.05),at(x,-.0145,.073-i*.001),at(x*1.105,-.019+d,z*distal),
        at(spread*.989,-.026+d*.42,z*.878),at(spread,-.04067+.882*r+pad,z-.009),
        at(spread+(artisan?.0014:0),-.04067+.675*r+pad,z)],r,V(0,1,.17),false,i)
    }
    digit([at(-.017,-.01,.018),at(-.029,-.014,.036),at(-.046,-.022,.052),
      at(-.054,role==='artisan'?-.036:-.028,.072),
      at(role==='founder'?-.0685:-.061,role==='artisan'?-.04772:role==='founder'?-.03081:-.031,.087)],.01191,V(-s*.62,.81,0),true)
    return finish()
  }
  const grip=role==='bearer'||role==='paddler'||role==='founder'||(role==='helper'&&s>0)
  const at=(x,y,z)=>V(s*x,y,z)
  if(role==='founder'||role==='helper'&&s>0){
    palm([at(0,.02,0),at(0,0,0),at(.003,-.038,.002),at(.0005,-.057,.001),
      at(-.005,-.071,.001),at(-.011,-.082,0)],V(s,0,0),
      [[.021,.025],[.022,.029],[.021,.035],[.018,.039],[.014,.039],[.009,.036],[.002,.022]])
  }else{
    palm([at(0,.02,0),at(0,0,0),at(.002,-.039,.002),at(.002,-.065,.001),
      at(-.002,-.084,0)],V(s,0,0),dims)
  }
  for(let i=0;i<4;i++){
    const z=(1.5-i)*.0191,r=[.0094,.0096,.0089,.008][i]
    if(grip){
      const nodes=[at(.003,-.043,z*.89)]
      for(const angle of [-.22,.212,.705,1.134,1.778,2.39,2.86,[3.27,3.66,3.41,3.06][i]]){
        const baseRadius=role==='founder'?.0168:role==='bearer'||role==='helper'?.019:.021
        const relief=.0034*swell(angle-.705,.26)+.0027*swell(angle-1.778,.21)
        const d=baseRadius+r*(angle<.5?1.24:.934)+relief
        const pitch=(.0063+.0007*i)*sin(angle-.65)+.002*cos(1.9*angle+i)+.0032*sin(i*.74)
        nodes.push(at(-.032+d*cos(angle),-.067-d*sin(angle),z+pitch))
      }
      digit(nodes,r,(t,p)=>V(p.x+s*.032,p.y+.067,.003))
    }else{
      const l=[.155,.167,.156,.132][i],curl=(role==='walk'?.025:.007)+.004*i
      digit([at(.002,-.055,z*.9),at(0,-.08,z),at(-.005,-.104,z*1.07),
        at(-.014-curl*.4,-l*.84,z*1.10),at(-.028-curl,-l+curl*.56,z*1.11)],r,V(s,-.46,0))
    }
  }
  const thumb=grip?[at(.007,-.019,.017),at(.003,-.036,.034),at(.001,-.066,.043),
    at(-.011,-.094,.046),at(-.027,-.109,.037),at(-.045,role==='founder'?-.108:-.115,.017)]:
    [at(0,-.014,.019),at(-.017,-.033,.031),at(-.024,-.057,.044),
      at(-.034,-.079,.048),at(-.043,-.093,.044)]
  digit(thumb,.0124,grip?(t,p)=>V(p.x+s*.032,p.y+.067,.02):V(-s*.24,.12,1),true)
  finish()
}

// No extra draw calls. The forearm and wrist share a single ring of
// vertices, with a short skin-weight transition through the carpal joint.
export function bindWrist(skeleton,m,s){
  const hand=m['hand'+s]
  const levels=hand.levels
  const anchor=m['carpus'+s]=new T.Bone()
  skeleton.add(anchor)
  const rig=new T.Skeleton([anchor,hand],[new T.Matrix4(),new T.Matrix4()])
  for(const level of levels){
    const src=level.object,g=src.geometry,n=g.attributes.position.count
    const {fore,len,cols,shaft}=g.userData.armAxis
    anchor.userData.axis=shaft
    if(!g.attributes.skinWeight){
      const ids=new Uint16Array(4*n),weights=new Float32Array(4*n)
      for(let i=0;i<n;i++){
        const row=Math.floor(i/cols)
        const d=row<fore?(fore-row)*.152/fore+.017:.017-(row-fore)*.096/len
        const smooth=T.MathUtils.smoothstep(d,-.029,.048)
        ids[4*i+1]=1;weights[4*i]=smooth;weights[4*i+1]=1-smooth
      }
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    }
    const mesh=new T.SkinnedMesh(g,src.material)
    mesh.bind(rig,new T.Matrix4());mesh.boundingSphere=new T.Sphere(new T.Vector3(),.24)
    mesh.castShadow=mesh.receiveShadow=true;mesh.name=src.name;mesh.visible=src.visible
    hand.remove(src);hand.add(mesh);level.object=mesh
  }
}

export function poseWrist(m,s,direction){
  const hand=m['hand'+s],anchor=m['carpus'+s]
  const axis=anchor.userData.axis.clone().applyQuaternion(hand.quaternion)
  anchor.position.copy(hand.position)
  anchor.quaternion.setFromUnitVectors(axis,direction).multiply(hand.quaternion)
}
