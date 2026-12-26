import * as T from 'three'

// The same wrapped sandals are visible from below when a pilgrim kneels.
// v is the ankle frame, with the toes pointing along local +Z.
export function footwear({s,hero,skin,loft,cord,egg,paddler,rope}){
  const n=hero?24:12
  loft(skin,[[-.053,.038,.081,.024],[-.049,.044,.091,.03],[-.041,.048,.096,.034],
    [-.032,.05,.09,.032],[-.023,.046,.077,.027],[-.014,.041,.067,.023],
    [-.006,.039,.051,.009],[.008,.034,.041,.002],[.026,.031,.038]],n)
  // Short metatarsal fan, longer and wider on the medial side.
  for(let i=0;i<5;i++){
    const x=[-.035,-.014,.004,.021,.036][i]*s
    const r=[.01235,.0092,.0088,.0081,.0071][i]
    const z=[.136,.135,.132,.127,.119][i],length=.0246-.00175*i
    egg(skin,x,-.0523+r,z,r,r,length,.03,.02,hero?13:6)
    if(hero)egg(0xa7765a,x,-.0528+2*r,z+.37*length,.65*r,.00186,.63*r,.16,0,9,1)
  }
  if(paddler)return
  // Palm-fibre sole, toe bed, counter and crossed thongs. The lower
  // surface lies exactly 62 mm below the ankle, including the heel seam.
  const dark=0x4e331e
  loft(dark,[[-.0605,.051,.112,.053],[-.059,.054,.115,.053],
    [-.053,.054,.115,.053],[-.051,.052,.113,.053]],n)
  // This lip remains in contact with the ground in both LODs.
  loft(dark,[[-.062,.05,.111,.053],[-.060,.052,.113,.053]],n,0,0,false)
  if(hero){
    // The underside is normally hidden. Its plaited layers become visible
    // when a kneeling figure leans forward, or when the heel rolls up.
    for(let j=0;j<25;j++){
      const v=(j-12)/12.7,u=Math.sqrt(1-v*v)
      const w=.0487*u,z=.053+.111*v
      const rib=Array.from({length:9},(_,i)=>[(i-4)*.25*w,
        -.0603+.00049*Math.cos((i+j)*Math.PI),z+.003*(1-Math.abs(i-4)*.25)])
      cord([0x704629,0x603b21,0x684225][j%3],.0011,rib,8,4)
    }
    for(const [y,c] of [[-.0546,rope],[-.0576,0x986e40]]){
      const edge=Array.from({length:33},(_,i)=>{
        const a=i*Math.PI/16
        return [.0534*Math.sin(a),y+.00035*Math.sin(15*a),.053+.1144*Math.cos(a)]
      })
      cord(c,.00164,edge,54,4)
    }
  }
  loft(rope,[[.001,.037,.044,.002],[.012,.038,.044,.002]],hero?22:12,0,0,false)
  loft(dark,[[.005,.038,.045,.002],[.008,.038,.045,.002]],hero?22:12,0,0,false)
  for(const k of [-1,1]){
    const x=k*s
    cord(rope,.0048,[[x*.047,-.055,.089],[x*.047,-.034,.072],
      [x*.029,-.012,.056],[0,-.006,.055],[-x*.026,.002,.037],[-x*.036,.007,.01]],hero?17:8,hero?7:4)
    cord(dark,.0042,[[x*.031,-.055,-.034],[x*.036,-.031,-.026],[x*.031,.006,-.018]],hero?8:4)
  }
  if(hero)egg(dark,0,-.0058,.055,.0078,.0053,.007,-.15,.12,10)
}

// A planted foot follows its fixed world-space contact while the actor's
// parent travels at 1 m/s. Smoothly interpolate *between* contact points in
// flight. Clamp future contacts to the destination, including the last step.
const stride=1.12,stop=56
export function footstep(t,cycle,s,scale,out){
  const p=(cycle+(s===1?.5:0))%1
  const start=t-stride*p,u=Math.max(0,p*2-1)
  const a=Math.min(start+stride*.25,stop),b=Math.min(start+stride*1.25,stop)
  const rise=Math.sin(Math.PI*u)*Math.min(1,(b-a)*1.45)
  out.set(s*.099,.062+rise*(.083+.018*Math.sin(2*Math.PI*u)),
    s*.012+(a+(b-a)*u*u*(3-2*u)-Math.min(t,stop))/scale)
  return rise*(.112+.278*Math.sin(Math.PI*2*u))
}

export function plantedLegs(){
  return [-1,1].map(s=>({s,target:new T.Vector3(),rotation:0}))
}

// Continuous trousers from hip to cuff. A half-angle corrective ring
// keeps volume over the patella when a rower or a walker flexes the knee.
export function trouser({hero,paddler,s,hue,skirt,top,trim}){
  const {sin,cos,exp,PI,min}=Math
  const n=hero?28:12,rows=hero?49:18
  const p=[],col=[],idx=[],bones=[],weights=[]
  const base=new T.Color(skirt),cloth=new T.Color(top),edge=new T.Color(trim)
  const cuff=paddler?-.348:-.557
  const smooth=T.MathUtils.smoothstep
  for(let j=0;j<=rows;j++){
    const t=j/rows,y=cuff+t*(.041-cuff)
    const thigh=smooth(y,-.42,-.08),below=1-smooth(y,-.55,-.412)
    const knee=exp(-((y+.404)**2)/.0032)
    const restraint=1-smooth(y,cuff+.018,cuff+.052)
    const inset=.004*restraint
    const w=.063+.012*thigh+.005*below-inset
    const d=.071+.009*thigh+.002*below-inset
    const above=smooth(y,-.404,-.297),lower=1-smooth(y,-.519,-.404)
    const k=y-cuff
    for(let i=0;i<n;i++){
      const a=i*2*PI/n,b=cos(a),side=sin(a)
      const crease=sin(a*5+y*8+hue)+.49*cos(11*a+6*y+hue*.4)
      const cross=sin(y*105+side*3+b)+.48*cos(153*y-side*5)
      const inner=knee*(.54-.46*b)
      const fold=(.0023*crease+.0048*cross*inner)*(1-.91*restraint)
      const cap=knee*.007*Math.max(0,b)
      const paper=.0043*sin(2*a+hue)*restraint
      p.push((w+fold)*side+.002*s*thigh,y+paper,(d+fold+cap)*b-.011*below)
      const c=j===1?edge:k<.041?cloth:base
      const ao=(.79+.2*Math.max(-.7,min(1,fold*192))-.1*inner)*(.95-.32*smooth(y,-.323,-.039))
      col.push(c.r*ao,c.g*ao,c.b*ao)
      bones.push(0,1,2,0);weights.push(above,1-above-lower,lower,0)
      if(j){
        const l=(j-1)*n+i,r=(j-1)*n+(i+1)%n
        idx.push(l,r,l+n,l+n,r,r+n)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setAttribute('surface',new T.Float32BufferAttribute(new Float32Array(p.length/3),1))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}

export function fitTrouser(skeleton,m,s,cloth,full,low){
  const thigh=m['thigh'+s]=new T.Bone(),shin=m['leg'+s],knee=m['knee'+s]=new T.Bone()
  thigh.name='thigh'+s;knee.name='knee'+s
  skeleton.add(thigh,knee)
  const bind=new T.Matrix4().makeTranslation(0,.404,0)
  const rig=new T.Skeleton([thigh,knee,shin],[new T.Matrix4(),bind,bind])
  const lod=new T.LOD()
  for(const geom of [full,low]){
    const skin=new T.SkinnedMesh(geom,cloth)
    skin.bind(rig,new T.Matrix4())
    skin.castShadow=skin.receiveShadow=true
    skin.boundingSphere=new T.Sphere(new T.Vector3(0,.47,0),.87)
    skin.visible=geom===full
    lod.addLevel(skin,geom===full?0:7,.12)
  }
  lod.name='trouser'+s
  skeleton.add(lod)
}
