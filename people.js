import * as T from 'three'
import {jadeMaterial} from './jade.js'
import {portrait,throat} from './portrait.js'
import {bowlWrist,grindingStone,hand as makeHand,bindWrist,poseWrist,continuousWrist} from './hands.js'
import {fitTrouser,footstep,footwear,plantedLegs,trouser} from './footing.js'
import {garmentMaterial} from './weave.js'
import {faceMaterial,expression} from './complexion.js'
import {tunic,sleeve,dressArms,lowerRobe} from './tailor.js'

// Costume references: 四川文物 2001(2)《三星堆服饰文化探讨》.
// The division of roles, colours and choreography are artistic inferences.
export function makePeople(M) {
  const cloth=garmentMaterial(),tablet=jadeMaterial({color:0x567462,roughness:.269,held:true})
  const cache=new Map(), heads=new Map(), poses=[]
  const sharedFace=faceMaterial(cloth)
  const {sin,cos,PI,sqrt,max,min}=Math
  const tau=2*PI, V=(...p)=>new T.Vector3(...p)
  const dark=0x221b18,gold=0xbf9053,rope=0x785036
  const palettes=[
    [0x6d6255,0x38332d,0xa48f6f,0x996d54],[0x40484a,0x25292e,0x856e54,0x98735f],
    [0x673e31,0x47312a,0x9c7c54,0x9e7359],[0x93856f,0x4a433b,0x643f31,0xaa8066],
    [0x443e36,0x563628,0x9b805e,0x96694e],[0x7e6a55,0x322b29,0x9e805d,0xa7795d]
  ]
  function cast(role,hue,hero) {
    const pour=role==='pour',paddler=role==='paddler'
    const founder=role==='founder',helper=role==='helper'
    const priest=role==='priest'||pour, bearer=role==='bearer', rite=priest||bearer
    const knees=role==='bow'||role==='artisan', walk=role==='walk'||founder
    const [top,skirt,trim,skin]=priest?[0x59261e,0x332522,0xb28d5c,0x9b7056]:
      founder?[0x544136,0x39251e,0xa17548,0x906148]:helper?[0x42423b,0x4b3830,0x977944,0x9b674e]:
      bearer?[0x553028,0x2a2728,0xa68660,0x996b51]:palettes[hue]
    const pieces=[]
    let armAxis=null,dermis=1
    let pos=[],idx=[],color=[],norm=[],channel=[],blinkParts=[]
    function add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,id=c===skin?dermis:c===gold?3:c===0x76604b||c===0x4d4a42?8:0){
      if(rx||ry||rz)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)))
      g.translate(x,y,z)
      const start=pos.length/3,tint=new T.Color(c)
      if(g.userData.armAxis)armAxis=g.userData.armAxis
      if(g.userData.close)blinkParts.push([pos.length,g.userData.close])
      for(let i=0;i<g.attributes.position.count;i++){
        if(g.attributes.color)tint.fromBufferAttribute(g.attributes.color,i)
        color.push(tint.r,tint.g,tint.b);channel.push(id)
      }
      for(const q of g.attributes.position.array)pos.push(q)
      for(const q of g.attributes.normal.array)norm.push(q)
      if(g.index)for(const j of g.index.array)idx.push(j+start)
      else for(let j=0;j<g.attributes.position.count;j++)idx.push(j+start)
    }
    function finish(name){
      const g=new T.BufferGeometry()
      for(const [key,data] of Object.entries({position:pos,normal:norm,color}))
        g.setAttribute(key,new T.Float32BufferAttribute(data,3))
      g.setAttribute('surface',new T.Float32BufferAttribute(channel,1))
      if(armAxis){g.userData.armAxis=armAxis;armAxis=null}
      if(blinkParts.length){
        const delta=new Float32Array(pos.length)
        for(const [offset,part] of blinkParts)delta.set(part,offset)
        g.morphTargetsRelative=true
        g.morphAttributes.position=[new T.BufferAttribute(delta,3)]
        blinkParts=[]
      }
      g.setIndex(idx)
      pieces.push([name,g])
      pos=[];idx=[];color=[];norm=[];channel=[]
    }
    function loft(c,profile,n=12,fold=0,phase=0,cap=true) {
      const p=[],i=[]
      for(let j=0;j<profile.length;j++){
        const [y,w,d=w,z=0,x=0]=profile[j]
        for(let k=0;k<n;k++) {
          const a=tau*k/n, f=1+fold*(cos(7*a+phase+.68*y)+.43*cos(a*4+phase))
          p.push(x+w*f*sin(a),y,z+d*f*cos(a))
          if(j>0){
            const r=n*(j-1)+k, s=n*(j-1)+(k+1)%n
            i.push(r,s,r+n,s,s+n,r+n)
          }
        }
      }
      const b=n*(profile.length-1)
      if(cap)for(let k=1;k<n-1;k++)i.push(0,k+1,k,b,b+k,b+k+1)
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3)); geo.setIndex(i)
      geo.computeVertexNormals()
      add(geo,c)
    }
    const egg=(c,x,y,z,w,h,d,rx=0,rz=0,n=9,id)=>add(
      new T.SphereGeometry(1,n,Math.ceil(n*.62)).scale(w,h,d),c,x,y,z,rx,0,rz,id)
    function cord(c,r,p,n=p.length+1,sides=5,id){
      add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>V(...q))),n,r,sides),c,0,0,0,0,0,0,id)
    }
    function band(c,y,h,w,d,z=0,n=14){
      loft(c,[[y,w,d,z],[y+h,w,d,z]],n,0,0,false)
    }

    // Neck, belted tunic, crossed lapels and knotted braid.
    throat({skin,add,hero})
    tunic({add,top,skirt,trim,hue,rite,hero,cord,egg,smith:founder||helper})
    finish('torso')

    if(paddler){
      loft(skirt,[[-.095,.158,.105],[-.066,.174,.151,.026],
        [-.019,.178,.161,.031],[.044,.169,.143,.02],[.082,.142,.117]],18,.037)
    }else{
      lowerRobe({add,top,skirt,trim,hue,rite,hero,cord,priest,walk,knees,smith:founder||helper})
      // Calves folded under the thighs. The ankles and sandals are posed
      // separately, outside the robe, so the kneeling silhouette reads.
      if(knees)for(const s of [-1,1]){
        egg(skirt,s*.106,-.182,.038,.052,.047,.138,-.025,0,hero?21:11)
        egg(skin,s*.109,-.181,-.041,.044,.044,.087,-.12,0,hero?16:9)
      }
    }
    finish('lower')

    const headKey=(founder?'founder':helper?'helper':pour?'pour':priest?'priest':bearer?'bearer'+(hue%2):hue)+'-'+hero
    if(heads.has(headKey))pieces.push(heads.get(headKey))
    else{
      portrait({add,skin,hue,hero,priest,pour,bearer,founder,helper,top,trim,egg,cord,band})
      if(priest){
        const res=hero?80:32
        loft(dark,[[.145,.085,.104],[.152,.087,.105],[.188,.087,.103],[.223,.089,.101]],res)
        for(const h of [.148,.18,.21])band(gold,h,.0038,.0895,.107,0,res)
        if(hero){
          for(const y of [.151,.177,.183,.208,.218]){
            const points=Array.from({length:81},(_,i)=>{
              const a=i*tau/80
              return [.0893*sin(a),y+.00055*sin(27*a),.107*cos(a)]
            })
            cord(y===.218?rope:gold,.00083,points,110,4)
          }
          for(let j=0;j<24;j++){
            const a=tau*j/24
            egg(j%2===0?0xad8550:0x977542,.0883*sin(a),.195,.1034*cos(a),.0023,.0024,.0023,0,0,6,3)
          }
        }
        loft(0x4a211a,[[.215,.09,.104],[.221,.092,.106],[.259,.103,.115],[.301,.117,.13],[.307,.121,.134]],res)
        if(hero){
          for(const h of [.227,.23,.289,.292]){
            const f=(h-.215)/.087
            band(h<.23?0x8e6441:gold,h,.00126,.0907+.0275*f,.1054+.026*f,0,res)
          }
        }
        band(gold,.304,.004,.122,.135,0,res)
        band(0x412720,.294,.009,.119,.133,0,res)
        for(let j=0;j<12;j++) {
          const a=j*PI/6
          const plume=[[0,.216,.106],[.019,.242,.112],[.024,.284,.123],[0,.319,.137],[-.024,.284,.123],[-.019,.242,.112],[0,.216,.106]]
          const fit=([x,y,z])=>[x*cos(a)+.923*z*sin(a),y,z*cos(a)-x*sin(a)]
          cord(gold,.0027,plume.map(fit),hero?24:8,hero?7:4)
          if(hero){
            cord(gold,.0016,[[0,.242,.116],[.008,.265,.124],[0,.286,.132],[-.008,.265,.124],[0,.242,.116]].map(fit),12)
            egg(gold,.087*sin(a),.165,.104*cos(a),.0036,.004,.0036,0,0,10,3)
            egg(0x97652f,...fit([0,.265,.121]),.0037,.0061,.0037,0,0,11,3)
          }
        }
      }
      finish('head')
      heads.set(headKey,pieces.at(-1))
    }

    dermis=7
    for(const s of [-1,1]){
      pieces.push(['sleeve'+s,sleeve({s,rite,top,trim,skirt,hue,hero})])
      if(!continuousWrist(role))loft(skin,[[-.254,.017,.019],[-.246,.022,.025],
        [-.224,.025,.029],[-.193,.03,.032]],hero?23:11)
      const cuff=rite?-.209:-.102
      const radius=rite?.047:.055
      loft(skirt,[[cuff-.002,.032,.033],[cuff+.002,radius,radius+.002],[cuff+.014,radius-.002,radius]],hero?26:14,.006)
      if(rite){
        loft(gold,[[-.234,.032,.034],[-.233,.0334,.0354],[-.231,.034,.036],[-.225,.0338,.0357],[-.222,.033,.035]],hero?42:16,.0036,0,false)
        band(skirt,-.224,.01,.034,.035,0,hero?42:16)
        band(gold,-.217,.005,.035,.036,0,hero?42:16)
        if(hero)for(const y of [-.233,-.223,-.22])
          band(y===-.223?0x765332:gold,y,.00082,.0344,.03628,0,42)
      }
      finish('fore'+s)
      makeHand({s,role,add,hero,skin})
      finish('hand'+s)
      if(!knees) {
        if(walk||paddler||founder){
          pieces.push(['trouser'+s,trouser({hero,paddler,s,hue,skirt,top,trim})])
        }else{
          loft(skirt,[[-.437,.052,.061],[-.418,.061,.07],[-.404,.064,.072],[-.392,.063,.071],[-.377,.067,.075],
            [-.355,.066,.074],[-.31,.069,.072],[-.24,.069,.076],[-.126,.077,.084],[.021,.071,.068]],hero?24:12,.038)
          finish('thigh'+s)
        }
        loft(skin,[[-.407,.032,.034],[-.389,.034,.035],[-.371,.032,.035],[-.336,.031,.034],
          [-.3,.033,.039,-.004],[-.256,.041,.046,-.008],[-.216,.047,.051,-.012],
          [-.158,.055,.059,-.014,s*.002],[-.121,.056,.06,-.014],
          [-.087,.051,.052,-.006],[-.044,.05,.053,.001],[-.015,.052,.056,.008],[.017,.05,.051,.003]],hero?21:11)
        if(rite)band(trim,-.366,.017,.041,.042)
        finish('leg'+s)
      }
      footwear({s,hero,skin,loft,cord,egg,paddler,rope})
      finish('foot'+s)
    }
    if(pour){
      // Rotate around the forward lip. A raised foot and a turned inside
      // wall remain visible when the bowl tips toward the viewer.
      const ring=(color,profile)=>add(new T.LatheGeometry(
        profile.map(([r,h])=>new T.Vector2(r,h)),hero?96:30),color,0,0,-.129,0,0,0,color===gold?3:5)
      ring(0x5b2c21,[[0,-.086],[.047,-.086],[.07,-.073],[.095,-.056],
        [.115,-.034],[.125,-.015],[.128,-.0013],[.122,-.0013],[.116,-.015],
        [.108,-.031],[.089,-.05],[.064,-.066],[.039,-.073],[0,-.073]])
      ring(0x34251f,[[.034,-.084],[.037,-.105],[.051,-.105],[.046,-.084]])
      ring(gold,[[.128,-.009],[.13,-.002],[.1298,-.0007],[.129,0],[.122,0],[.1212,-.0005],[.121,-.006]])
      ring(0x302321,[[.105,-.046],[.117,-.033],[.121,-.025]])
      ring(gold,[[.109,-.042],[.112,-.039]])
      ring(0x302321,[[.061,-.081],[.066,-.076],[.076,-.069]])
      ring(gold,[[.071,-.074],[.074,-.072]])
      finish('bowl')
    }else if(paddler){
      // Local Y runs along each oar. Its origin is the point just
      // above the gunwale, with the grip 32 cm inboard of it.
      for(const s of [-1,1]){
        loft(0x895330,[[-.412,.016],[-.405,.022],[-.25,.021],
          [-.19,.028],[.15,.029],[.98,.025],[1.26,.021],[1.53,.014]],10)
        for(const end of [-.398,-.263,-.055,.063,1.061,1.104])
          band(end<-.1?dark:0xbf945f,end,.016,end<-.1?.024:.031,end<-.1?.024:.031,0,9)
        loft(0xbe8750,[[1.089,.026,.016],[1.164,.064,.018],[1.25,.082,.019],
          [1.51,.097,.014],[1.628,.092,.012],[1.67,.057,.009],[1.684,.02,.007]],10)
        for(const side of [-1,1])
          cord(0x96613c,.006,[[0,1.21,side*.019],[0,1.42,side*.016],[0,1.63,side*.012]],5)
        finish('oar'+s)
      }
    }else if(priest){
      const jade=0x809984, outline=new T.Shape()
      outline.moveTo(-.046,0)
      for(const [x,y] of [[.046,0],[.046,.115],[.087,.132],[.076,.141],[.092,.15],[.078,.16],
        [.084,.171],[.056,.181],[.064,.358],[.084,.445],[.029,.426],[-.077,.415],[-.058,.194],
        [-.086,.172],[-.078,.16],[-.092,.15],[-.078,.14],[-.085,.132],[-.046,.115]])outline.lineTo(x,y)
      outline.closePath()
      const hole=new T.Path()
      hole.absarc(0,.083,.011,0,tau,true)
      outline.holes.push(hole)
      add(new T.ExtrudeGeometry(outline,{depth:.012,bevelSize:.0021,bevelThickness:.0021,bevelSegments:hero?7:3,curveSegments:hero?32:12}),jade,0,0,-.006,0,0,0,6)
      for(const sense of [-1,1]){
        const z=sense*.00802
        // Fine incised ribs and the burnished rim of a drilled hole.
        for(const h of [.109,.114,.132,.136,.164,.168,.186,.191]){
          const w=h<.13?.045:h<.18?.074:.056
          cord(jade,.00093,[[-w,h,z],[0,h+.00048,z],[w,h,z]],hero?14:4,hero?10:5,6)
        }
        add(new T.TorusGeometry(.0138,.00091,hero?9:5,hero?57:20),jade,0,.083,z,0,0,0,6)
      }
      finish('gift')
    }
    if(bearer){
      band(0x5b3220,0,2.87,.019,.019,0,9)
      for(const y of [.036,.94,1.03,1.26,1.36,1.94,2.77])band(gold,y,.021,.022,.022,0,8)
      loft(gold,[[2.855,.029],[2.881,.044],[2.963,.002]],8)
      cord(0x6b4628,.011,[[0,2.812,0],[.32,2.823,0],[.585,2.81,0]],6)
      finish('pole')
      const flag=0x902f1e
      const surface=(u,h)=>[.02+u*.53,h,.042*sin(u*6.2+h*3)*u]
      const field=[]
      for(let i=0;i<=12;i++){
        const u=i/12, bottom=1.84-.092*(1+cos(u*PI*6))
        for(const h of [bottom,bottom+.044,1.967,2.045,2.67,2.73,2.805]){
          field.push(...surface(u,h))
        }
      }
      const triangles=[]
      for(let i=0;i<12;i++)for(let j=0;j<6;j++){
        const a=i*7+j
        triangles.push(a,a+7,a+8,a,a+8,a+1)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(field,3));g.setIndex(triangles);g.computeVertexNormals()
      add(g,flag)
      for(const y of [2.045,2.67]){
        cord(gold,.009,Array.from({length:13},(_,i)=>surface(i/12,y)),14,4)
      }
      for(const s of [-1,1]){
        const eye=[[.064,2.35],[.45,2.35+.143*s],[.94,2.35],[.45,2.35-.143*s],[.064,2.35]]
        cord(gold,.014,eye.map(([u,h])=>[.02+u*.53,h,s*.034]),16)
        add(new T.TorusGeometry(.065,.011,5,16),gold,.27,2.35,s*.035)
      }
      finish('flag')
    }
    if(founder){
      // Tamping mallet with a bound haft. The striking plane is y = 0.
      loft(0x76604b,[[0,.032],[.004,.036],[.014,.037],[.057,.036],[.068,.032],[.074,.022],
        [.082,.017],[.09,.016],[.182,.016],[.196,.02],[.203,.012],[.206,.001]],hero?36:14,.015)
      for(let i=0;i<5;i++)band(rope,.076+i*.0032,.0029,.02-i*.0004,.02-i*.0004)
      finish('pestle')
    }
    if(helper){
      loft(0x533625,[[0,.013],[.035,.02],[.94,.018],[1.42,.02],[1.58,.018],[1.605,.013]],hero?18:9,.008)
      for(let k=0;k<3;k++)band(rope,1.44+k*.018,.013,.022,.021)
      finish('rod')
    }
    if(role==='artisan'){
      loft(0x4d4a42,[[0,.169,.128],[.025,.173,.133],[.06,.169,.126],[.077,.165,.121],
        [.086,.156,.111],[.088,.142,.102]],hero?49:12,.039)
      finish('stone')
      const blank=new T.Shape()
      blank.moveTo(-.122,-.038)
      blank.lineTo(.081,-.052);blank.lineTo(.116,-.045)
      blank.quadraticCurveTo(.132,0,.118,.053)
      blank.lineTo(-.121,.041);blank.closePath()
      const hole=new T.Path()
      hole.absarc(-.084,.002,.009,0,tau,true);blank.holes.push(hole)
      add(new T.ExtrudeGeometry(blank,{depth:.008,bevelSize:.002,bevelThickness:.00145,
        bevelSegments:hero?5:2,curveSegments:hero?28:11}),0x81977e,0,.09,0,-PI/2,0,0,6)
      finish('blank')
      // A compact, worn rubbing stone with a saddle for the palm.
      loft(0x76604b,grindingStone,hero?52:14,.0058)
      finish('tool')
    }
    return pieces
  }

  // Two-link inverse kinematics, using a pole vector to keep the elbows and
  // knees on the anatomical side of their respective bend planes.
  const down=V(0,-1,0)
  function solve(a,b,p,q,pole,l,r){
    const axis=q.clone().sub(p),d=min(l+r-.00001,max(Math.abs(l-r)+.001,axis.length()))
    axis.normalize()
    pole.addScaledVector(axis,-axis.dot(pole)).normalize()
    const x=(d*d+l*l-r*r)/(2*d)
    const mid=p.clone().addScaledVector(axis,x).addScaledVector(pole,sqrt(max(0,l*l-x*x)))
    const end=p.clone().addScaledVector(axis,d)
    a.position.copy(p);b.position.copy(mid)
    a.quaternion.setFromUnitVectors(down,mid.clone().sub(p).normalize())
    b.quaternion.setFromUnitVectors(down,end.clone().sub(mid).normalize())
    return end
  }
  function person(role,seed=0){
    const root=new T.Group(),skeleton=new T.Group(),m={}
    root.name=role
    root.add(skeleton)
    const rand=a=>{const n=sin(seed*201.57+a*17.43)*43312;return n-Math.floor(n)}
    const priest=role==='priest',bearer=role==='bearer',knees=role==='bow'||role==='artisan',walk=role==='walk'
    const pour=role==='pour',paddler=role==='paddler',founder=role==='founder',helper=role==='helper'
    const hue=priest||pour?0:Math.floor(rand(3)*palettes.length)
    const contact=role==='artisan'?new T.Vector2():null
    const rawJade=contact?jadeMaterial({color:0x5c7e68,roughness:.32,scale:1.38,contact}):null
    const key=role+hue
    const individual=priest||pour||role==='artisan'||founder||helper
    const complexion=individual?faceMaterial(cloth,seed):sharedFace
    if(!cache.has(key)){
      const low=new Map(cast(role,hue,false))
      cache.set(key,cast(role,hue,true).map(([name,g])=>[name,g,low.get(name)]))
    }
    for(const [name,g,low] of cache.get(key)){
      if(name.startsWith('sleeve')||name.startsWith('trouser'))continue
      const material=name==='gift'?tablet:name==='blank'?rawJade:name==='head'?complexion:cloth
      const mesh=new T.Mesh(g,material)
      mesh.name=name
      mesh.castShadow=mesh.receiveShadow=true
      if(g.index.count>low.index.count*1.3){
        const far=new T.Mesh(low,material)
        far.castShadow=far.receiveShadow=true;far.visible=false
        const lod=new T.LOD()
        lod.addLevel(mesh,0).addLevel(far,6.8,.12)
        lod.name=name;skeleton.add(lod);m[name]=lod
      }else{
        skeleton.add(mesh);m[name]=mesh
      }
    }
    for(const [name,g,low] of cache.get(key)){
      if(continuousWrist(role)&&name.startsWith('hand'))bindWrist(skeleton,m,Number(name.slice(4)))
      if(name.startsWith('trouser'))fitTrouser(skeleton,m,Number(name.slice(7)),cloth,g,low)
    }
    // dressArms also binds the hem to both thigh transforms.
    for(const [name,g,low] of cache.get(key)){
      if(name.startsWith('sleeve'))dressArms(skeleton,m,Number(name.slice(6)),cloth,g,low)
    }
    const phase=rand(1)*tau,bodyScale=priest?1.034:.94+.107*rand(2)
    if(!pour&&!paddler&&!founder&&!helper)skeleton.scale.set(bodyScale*(.936+.13*rand(4)),bodyScale,bodyScale)
    const rate=1.29+.49*rand(5),baseYaw=(rand(6)-.5)*.44
    // Observers have no props. Choose their resting hand position, weight
    // bearing side and timing once so a camera cut cannot change the pose.
    const observer=role==='watch'
    const stance=Math.floor(rand(13)*5),lead=rand(14)<.5?-1:1
    const pause=76.1+rand(15)*6.28,hold=1.61+rand(16)*3.21
    const gazeHeight=-.047-.156*rand(17)
    const spread=.104+.037*rand(18),stagger=(.014+.054*rand(19))*lead
    const headsForPose=m.head.isLOD?m.head.children:[m.head]
    const interval=3.3+rand(8)*1.7
    const legs=plantedLegs()
    if(knees)for(const {s} of legs){
      const foot=m['foot'+s]
      foot.rotation.set(PI-.426,s*.115,0,'YXZ')
      foot.position.set(s*.109,0,-.086)
      // Place the dorsum of the toes on the mat, even on the small feet.
      const mesh=foot.isLOD?foot.levels[0].object:foot
      const points=mesh.geometry.attributes.position
      let low=0
      const pt=V()
      for(let i=0;i<points.count;i++)
        low=min(low,pt.fromBufferAttribute(points,i).applyQuaternion(foot.quaternion).y)
      foot.position.y=-low
    }
    function pose(t){
      const breath=sin(t*rate+phase), turn=sin(t*.73+phase)
      const regard=observer?T.MathUtils.smoothstep(t,pause,pause+.79)
        -T.MathUtils.smoothstep(t,pause+hold,pause+hold+1.29):0
      const eyePhase=(t/interval+phase/tau+.17)%1
      const reflex=T.MathUtils.smoothstep(eyePhase,.31,.331)-T.MathUtils.smoothstep(eyePhase,.338,.366)
      const blink=priest?max(reflex,T.MathUtils.smoothstep(t,63.948,64.017)-T.MathUtils.smoothstep(t,64.056,64.144)):reflex
      for(const head of headsForPose)head.morphTargetInfluences[0]=blink
      const cycle=(t/1.12+phase/tau)%1,phaseWalk=tau*cycle
      const march=walk?1-T.MathUtils.smoothstep(t,55.73,56.48):0
      const step=sin(phaseWalk)*march,rock=(.5-.5*cos(phaseWalk*2))*march
      const swing=cos(phaseWalk)*march
      const bend=role==='bow' ? T.MathUtils.smoothstep(sin(t*(.751+.039*rand(11))+phase*.38),-.68,.59):0
      // The wedge pulls a little faster on the return. The working
      // shoulder follows a few frames after pressure reaches the stone.
      // A controlled finishing stroke through the close shot. Dampen
      // shoulder travel independently of the hand's contact path.
      const shoulder=role==='artisan'?1-.67*(T.MathUtils.smoothstep(t,34.57,35)
        -T.MathUtils.smoothstep(t,37,37.43)):1
      const action=8.13*t+phase+.37*sin(2.65*t+phase)+.15*sin(1.37*t)
      const scrub=sin(action+.17*cos(action))*(.89+.108*sin(t*1.45+phase))
      // Boat poses use world-to-local once the brazier signal reaches
      // the waterfront. Blades clear the surface before the gaze settles.
      const rest=paddler?T.MathUtils.smoothstep(t,108+rand(9)*.67,112.3+rand(9)*.7):0
      const glance=rest?root.worldToLocal(V(0,2,0)):null
      const bearing=glance?T.MathUtils.clamp(Math.atan2(glance.x,glance.z),-1.22,1.22):0
      const stroke=(2.8+.22*rand(7))*t+phase
      const tip=pour?T.MathUtils.smoothstep(t,56.6,59.75)-T.MathUtils.smoothstep(t,60.13,61.8):0
      const beat=(.5-.5*cos(t*5.36+phase))**1.42
      const tilt=founder?.58-.063*beat+.008*breath:helper?.069+.022*breath:paddler?.156-.19*sin(stroke)*(1-rest)-.114*rest:pour?.237+.122*tip+.009*breath:
        knees ? role==='bow'?.129+1.119*bend:.858+.029*shoulder*sin(action-.53)+.012*breath:
        walk?.024+.05*march+.02*rock:priest?-.053+.014*breath:.022+.011*breath
      const H=V(walk?.021*step:knees?0:.006*turn,knees?.24545:.845,0)
      if(paddler)H.set(0,.095,0)
      if(founder)H.set(0,.807+.012*beat,0)
      if(walk){
        H.y=.845-.012*march
        for(const leg of legs){
          leg.rotation=footstep(t,cycle,leg.s,bodyScale*root.scale.z,leg.target)
          const reach=leg.target.z+.013*leg.s*swing
          H.y=min(H.y,leg.target.y+sqrt(max(0,.784**2-reach*reach)))
        }
      }
      m.lower.position.copy(H);m.lower.rotation.y=.136*swing
      m.torso.position.copy(H)
      const press=role==='artisan'?shoulder*sin(action-.51):0
      m.torso.rotation.set(tilt,walk?-.14*swing:.024*turn+.182*rest*bearing-.018*press,
        walk?.021*step:.009*breath-.016*press)
      m.torso.scale.y=1+.005*breath
      if(observer){
        m.torso.rotation.y+=lead*(.036*stance+.127*regard)
        m.torso.rotation.z+=lead*(.018+.013*turn)
        m.torso.rotation.x+=.018*(stance-2)-.027*regard
      }
      const fromBody=(x,y,z)=>V(x,y*m.torso.scale.y,z).applyQuaternion(m.torso.quaternion).add(H)
      m.head.position.copy(fromBody(0,.558,.011))
      const lift=.5+.5*sin(t*.61+phase)
      if(individual)expression(complexion.userData.cues,role,t,phase,founder?beat:scrub,pour?tip:lift,blink)
      m.head.rotation.set(priest?-.15-.246*lift:knees?tilt+.23:-.045+.058*breath,
        priest?.048*turn:knees?.032*turn:baseYaw+.128*turn,.019*breath)
      if(role==='artisan'){
        const glance=T.MathUtils.smoothstep(sin(action*.115+phase),.28,.92)
        m.head.rotation.set(1.147-.088*glance+.02*breath+.009*press,
          .13+.044*shoulder*sin(action-.74)-.09*glance,-.036+.037*turn)
      }
      if(founder)m.head.rotation.set(.936+.037*breath-.045*beat,.164+.09*turn,.04)
      if(helper)m.head.rotation.set(.29+.04*turn,-.18+.23*turn,-.011)
      if(observer){
        m.head.rotation.x+=.046*(stance-2)+gazeHeight*regard
        m.head.rotation.y+=lead*(.053*stance+.32*regard)
        m.head.rotation.z+=lead*(.026*turn-.024*regard)
      }
      if(glance){
        const look=T.MathUtils.smoothstep(rest,.05,.94)
        m.head.rotation.y+=(bearing-m.head.rotation.y)*look
        m.head.rotation.x-=(.04+.29*Math.atan2(glance.y,Math.hypot(glance.x,glance.z)))*look
      }
      if(pour){
        const lower=T.MathUtils.smoothstep(t,56.74,58.73)-T.MathUtils.smoothstep(t,60.5,61.91)
        m.head.rotation.set(.144+.153*lower+.029*breath,.043*turn-.021*tip,.032*breath-.014*tip)
        m.bowl.position.set(0,1.54,.62)
        m.bowl.rotation.x=.293+.928*tip
      }else if(priest){
        // The eyes settle on the distance first. The head follows a few frames later.
        const respond=T.MathUtils.smoothstep(t,64.49,65.29)-T.MathUtils.smoothstep(t,66.89,68.18)
        m.head.rotation.x-=.069*respond
        m.head.rotation.y-=.038*respond
        m.head.rotation.z-=.01*respond
        m.gift.position.set(.012*turn,1.303+.332*lift,.374-.071*lift)
        m.gift.rotation.set(-.06+.014*breath,.014*turn,-.011*turn)
      }
      if(bearer){
        m.pole.position.set(.154,0,.317)
        m.pole.rotation.z=.018*turn
        m.flag.position.copy(m.pole.position)
        m.flag.rotation.set(0,.156*sin(t*2.1+phase)+.062*sin(t*4.4+phase),.018*turn,'ZYX')
      }
      if(role==='artisan'){
        // The mat lies 10 mm above the compacted clay. Pivot on the
        // leading lip of the rubbing stone, just touching the jade blank.
        m.stone.position.set(0,-.01,.582)
        m.blank.position.copy(m.stone.position)
        const tilt=-.014+.009*scrub
        m.tool.rotation.x=tilt
        const height=.09945+.006*cos(tilt)-.032*sin(tilt)
        m.tool.position.set(.049+.019*scrub,height-.01,.583+.006*sin(action*.5))
        contact.set(m.tool.position.x,m.tool.position.z-.582)
        // Track the cutting edge, which travels with the wrist. Account for
        // head tilt in actor space; saccades use the remaining eye excursion.
        const aim=V(m.tool.position.x,.089,m.tool.position.z+.053)
          .sub(m.head.position).applyQuaternion(m.head.quaternion.clone().invert())
          .sub(V(0,.101,.082)).normalize().multiplyScalar(11.4)
        const cues=complexion.userData.cues
        cues.x=.82*aim.x+.42*cues.x
        cues.y=max(-3.82,aim.y*.87)+.29*cues.y
      }else if(founder){
        m.pestle.position.set(.102+.007*beat,.75+.137*beat,.47-.024*beat)
        m.pestle.rotation.x=-.16*beat
      }else if(helper){
        m.rod.position.set(.313,0,.238)
        m.rod.rotation.z=.026*turn
      }
      for(const {s,target:q,rotation} of legs){
        if(!knees){
          const foot=m['foot'+s]
          if(!walk)q.set(s*(founder?.167:.129),.062,s*(founder?.076:.015))
          if(observer)q.set(s*spread,.062,s*stagger)
          if(paddler)q.set(s*.121,-.1608,.566)
          const hip=H.clone().add(V(s*.088,0,-.013*s*swing))
          foot.position.copy(solve(m['thigh'+s],m['leg'+s],hip,q,V(s*.035,0,1),.404,.392))
          if(walk||paddler||founder){
            const thigh=m['thigh'+s],shin=m['leg'+s],knee=m['knee'+s]
            knee.position.copy(shin.position)
            knee.quaternion.copy(thigh.quaternion).slerp(shin.quaternion,.5)
          }else m['thigh'+s].scale.set(.74,1,.84)
          foot.rotation.set(paddler?-.13:rotation,s*.106,0)
        }
        const shoulder=fromBody(s*.171,.447,0)
        const hand=m['hand'+s]
        const target=V(), pole=V(s*.24,-.35,-1)
        hand.rotation.set(0,0,0)
        if(paddler){
          const yaw=.32+.428*sin(stroke)*(1-rest),dip=.342+.108*cos(stroke)*(1-rest)-.211*rest
          const axis=V(s*cos(yaw)*cos(dip),-sin(dip),sin(yaw)*cos(dip))
          const edge=V(0,1,0).addScaledVector(axis,-axis.y).normalize()
          const face=edge.clone().cross(axis)
          const oar=m['oar'+s]
          oar.position.set(.393*s,.224,.464)
          oar.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(edge,axis,face))
          hand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
            edge.clone().multiplyScalar(s),face.multiplyScalar(s),axis.clone().negate()))
          target.copy(oar.position).addScaledVector(axis,-.32)
            .sub(V(-s*.032,-.067,0).applyQuaternion(hand.quaternion))
          pole.set(s*.78,-1,-.23)
        }else if(pour){
          hand.quaternion.copy(m.bowl.quaternion)
          target.copy(m.bowl.position).add(bowlWrist(s).applyQuaternion(hand.quaternion))
          pole.set(s*.81,-1,-.14)
        }else if(priest){
          hand.quaternion.copy(m.gift.quaternion)
          target.copy(m.gift.position).add(V(s*.098,.061+s*.006,-.035).applyQuaternion(hand.quaternion))
          pole.set(s*.67,-1,-.21)
        }else if(bearer){
          const y=s===-1?1.253:1.018
          hand.quaternion.copy(m.pole.quaternion)
          hand.rotateX(-PI/2)
          target.copy(m.pole.position).add(V(0,y,0).applyQuaternion(m.pole.quaternion))
            .sub(V(-s*.032,-.067,0).applyQuaternion(hand.quaternion))
          pole.set(s*.52,-1,-.25)
        }else if(founder){
          if(s>0){
            hand.rotation.x=-PI/2+m.pestle.rotation.x
            target.copy(m.pestle.position).add(V(0,.137,0).applyQuaternion(m.pestle.quaternion))
              .sub(V(-.032,-.067,0).applyQuaternion(hand.quaternion))
          }else{
            hand.rotation.y=.113
            target.set(-.147,.79085,.349)
          }
          pole.set(s*.83,-.4,-.87)
        }else if(helper){
          if(s>0){
            hand.quaternion.copy(m.rod.quaternion)
            hand.rotateX(-PI/2)
            target.copy(m.rod.position).add(V(0,1.17,0).applyQuaternion(m.rod.quaternion))
              .sub(V(-.032,-.067,0).applyQuaternion(hand.quaternion))
          }else{
            hand.rotation.set(-.44,.04,.47)
            target.set(-.22,.983,.113)
          }
          pole.set(s*.76,-.72,-.66)
        }else if(role==='artisan'){
          if(s>0){
            hand.quaternion.copy(m.tool.quaternion)
            hand.rotateY(-.47)
            target.copy(m.tool.position).add(V(0,.09,-.077).applyQuaternion(hand.quaternion))
          }else{
            hand.rotation.y=.21
            target.set(-.108,.13031,.447)
          }
          pole.set(s*.63,.04,-1)
        }else if(knees){
          const fold=T.MathUtils.smoothstep(bend,.23,.946)
          target.set(s*(.118+.014*fold),.208-.16713*fold,.162+.39*fold)
          hand.rotation.set(.133*(1-fold),-s*.095,0)
          pole.set(s*.94,.06,-.61)
        }else if(walk){
          target.set(s*.217,H.y+.008+.048*swing*swing,.052+.201*s*swing)
          hand.rotation.x=-.17-.34*s*swing
        }else if(observer){
          // Keep both wrists in the torso frame. The low arm hangs
          // beside the sash, the bent one rests in front of the robe.
          const active=s===lead
          const together=stance===2||stance===4
          const inhale=.006*breath+.012*regard
          if(together){
            const h=stance===2?.176:.296
            target.copy(fromBody(.061*s,h+inhale+.009*s,.209))
            hand.rotation.set(stance===2?-1.75:-2.14,.04*s,-.07*s)
            pole.set(s*.64,-.86,-.38)
          }else if(stance&&active){
            const high=stance===3
            target.copy(fromBody(s*(high?.107:.134),(high?.304:.121)+inhale,.193))
            hand.rotation.set(high?-2.61:-1.38,-.61*s,-.14*s)
            pole.set(s*.87,-.57,-.55)
          }else{
            target.copy(fromBody(s*.235,-.052+.008*turn*s,.045+.026*turn*s))
            hand.rotation.set(-.16-.074*turn*s,.14*s,.059*s)
          }
          hand.quaternion.premultiply(m.torso.quaternion)
        }else{
          target.set(s*.214,.798,.056+.021*turn*s)
          hand.rotation.x=-.12
        }
        hand.position.copy(solve(m['upper'+s],m['fore'+s],shoulder,target,pole,.29,.245))
        const upper=m['upper'+s],fore=m['fore'+s],middle=m['bend'+s]
        const a=down.clone().applyQuaternion(upper.quaternion)
        const b=down.clone().applyQuaternion(fore.quaternion)
        if(m['carpus'+s])poseWrist(m,s,b)
        fore.quaternion.setFromUnitVectors(a,b).multiply(upper.quaternion)
        middle.quaternion.copy(upper.quaternion).slerp(fore.quaternion,.5)
        middle.position.copy(fore.position)
      }
    }
    pose(0)
    poses.push(pose)
    return root
  }
  function update(t){for(const pose of poses)pose(t)}
  return {person,update}
}
