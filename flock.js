import * as T from 'three'

// A single skinned mesh per egret. The wing bones bend the same continuous
// surface as the flight feathers, including the transition at the wrist.
const templates=new WeakMap()
const tau=Math.PI*2
const pivots=[[3.2,1.6,-5.3],[16.7,3.7,-1.7],[34,5,-9.6],[48,3.1,-8.5]]

function plumage(){
  const white=0xfffef9, cloud=0xe5e9e6, shadow=0xb8c2c3, slate=0x505d68
  const feet=0x343937, yellow=0xebaf48
  const xyz=[],colors=[],idx=[],joints=[],weights=[]
  const v=(...a)=>new T.Vector3(...a)
  let side=0,leg=false
  function point(p,c){
    xyz.push(p.x*.01,p.y*.01,p.z*.01)
    colors.push(c.r,c.g,c.b)
    if(leg){joints.push(9,0,0,0);weights.push(1,0,0,0);return}
    if(!side){
      joints.push(0,0,0,0)
      weights.push(1,0,0,0)
      return
    }
    const offset=side===1?1:5, x=Math.abs(p.x)
    const i=x<9?0:x<24?1:x<41?2:3
    const f=T.MathUtils.smoothstep(x,...[[0,5.7],[9,23.4],[25,40],[42,54]][i])
    joints.push(i===0?0:offset+i-1,offset+i,0,0)
    weights.push(1-f,f,0,0)
  }
  // Cross-sections are [x, y, z, breadth radius, depth radius] in cm.
  function shape(nodes,paint,n=8,k=8,tip=paint){
    const base=xyz.length/3
    const curve=new T.CatmullRomCurve3(nodes.map(([x,y,z])=>v(x,y,z)))
    const radius=new T.CatmullRomCurve3(nodes.map(([,,,r,h],i)=>v(r,h,i)),false,'catmullrom')
    const pigment=new T.Color(paint),end=new T.Color(tip)
    for(let j=0;j<=n;j++){
      const t=j/n,center=curve.getPoint(t),dir=curve.getTangent(t),r=radius.getPoint(t)
      const a=side?v(-dir.z,0,dir.x).normalize():v(1,0,0)
      const b=dir.clone().cross(a).normalize()
      a.crossVectors(b,dir)
      const tint=pigment.clone().lerp(end,T.MathUtils.smoothstep(t,.51,.78))
      for(let i=0;i<k;i++){
        const theta=i*tau/k
        const p=center.clone().addScaledVector(a,Math.cos(theta)*Math.max(.008,r.x))
          .addScaledVector(b,Math.sin(theta)*Math.max(.008,r.y))
        point(p,tint)
        if(j===n)continue
        const u=base+j*k+i,w=base+j*k+(i+1)%k
        idx.push(u,w,w+k,w+k,u+k,u)
      }
    }
    const last=base+n*k
    for(let i=1;i<k-1;i++)idx.push(base,base+i+1,base+i,last,last+i,last+i+1)
  }
  // Tucked neck with the folded lower curve visible beneath the breast.
  shape([[0,.6,16,.44,.52],[0,.16,9,3.97,3.26],[0,0,2,5.85,4.63],[0,0,-6,5.48,5.1],
    [0,-.42,-11.8,4.54,4.37],[0,-.36,-15.6,2.87,3.04],[0,.42,-17,.12,.19]],white,18,12)
  shape([[0,-1.43,-8,3.2,3.34],[0,-3.01,-14.63,3.16,2.51],[0,-1.89,-17.3,2.63,2.64],
    [0,1.78,-16.5,2.39,2.18],[0,4.53,-13.83,2.1,2.05],[0,6.44,-14.69,2.11,2.06],
    [0,6.34,-19.46,2.55,2.19],[0,6.08,-22.19,1.66,1.47],[0,5.71,-23,.86,.81]],white,19,10)
  shape([[0,6.08,-21.01,1.44,1.24],[0,5.64,-25.92,.71,.66],[0,4.76,-34.67,.046,.052]],yellow,6,8,feet)
  for(const s of [-1,1]){
    shape([[s*2.24,6.54,-19.32,.16,.12],[s*2.33,6.61,-19.74,.228,.349],
      [s*2.03,6.27,-21.12,.068,.08]],0x252833,5,6)
    shape([[s*.41,7.46,-16.52,.64,.43],[s*1.48,7.32,-12.15,.39,.22],[s*1.87,5.21,-7.8,.018,.018]],white,5,6)
    shape([[s*2,-2.41,5.2,1.4,1.37],[s*1.88,-2.83,12.4,.48,.55],[s*1.26,-3.12,15,.24,.24]],cloud,5,6)
    leg=true
    shape([[s*1.29,-3.1,13.2,.374,.38],[s*1.57,-3.87,23.12,.28,.28],[s*1.64,-4.05,23.9,.41,.39],
      [s*1.58,-4.12,24.8,.28,.3],[s*1.38,-5.35,40.88,.26,.23]],feet,10,6)
    for(const j of [-1,0,1]){
      shape([[s*1.38,-5.35,40.58,.18,.16],[s*1.5+j*.77,-5.65,43.49,.14,.14],
        [s*1.38+j*1.31,-5.89,47.03-Math.abs(j)*1.26,.03,.03]],0xcaa453,4,4)
    }
    leg=false
  }
  for(let i=-3;i<=3;i++){
    shape([[i*.72,1.08,8.83,1.51,.47],[i*1.56,1.27,15.44,1.66,.31],
      [i*1.89,.36,21.64-.38*Math.abs(i),.91,.04]],i%2?white:cloud,5,6)
  }
  for(side of [-1,1]){
    function flap(nodes,...args){
      shape(nodes.map(([x,...rest])=>[side*x,...rest]),...args)
    }
    // Leading edge with a slight rearward elbow and a forward carpal joint.
    flap([[1.33,1,-5,6,2.6],[9,2.77,-4.2,7.61,2.45],[18.12,3.85,-4.61,8.03,2.13],
      [32.38,5.01,-8.39,7.49,1.51],[43.16,4.21,-9.08,5.47,1.07],[53.65,2.66,-8.14,1.88,.41]],white,18,10)
    function plume(x,y,z,X,Y,Z,w,bend,base,tip=base){
      const a=(x+X)*.5,b=(z+Z)*.5
      flap([[x,y,z,w*.55,.55],[a+bend,(y+Y)*.5+1.23,b,w,.62],
        [X*.93+x*.07,Y+.47,Z*.93+z*.07,w*.62,.26],[X,Y,Z,.056,.046]],base,6,6,tip)
    }
    for(let i=0;i<11;i++){
      const x=3+i*2.64,y=1.44+x*.079
      plume(x,y,-x*.091,x*1.23+4.4,.32+i*.18,14.3+2.63*Math.sin(.3*i),2.41,-1.27,i%2?cloud:white)
    }
    const primaries=[[42.1,1.44,15.16],[46.78,.86,14.54],[51.4,.47,13.41],[55.97,.32,11.96],
      [60.15,.3,9.32],[63.3,.34,6.63],[66.07,.51,3.16],[67.62,.75,-.84],[67.46,1.4,-5.08],[65.44,2.01,-9.21]]
    for(const [i,[x,y,z]] of primaries.entries()){
      plume(28.35+2.16*i,3.17,-3.8-.72*i,x,y,z,2.76,1.07,cloud,i<4?shadow:slate)
    }
    for(let i=0;i<14;i++){
      const x=3.8+i*3.02
      plume(x,3.28+.055*x,-.183*x,x*1.136+5.14,2.08+.36*Math.sin(i*.24),
        9.43-i*.38,2.56,-.53,i%3?white:cloud)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.setIndex(idx)
  g.computeVertexNormals()
  return {geometry:g,material:new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide})}
}

export function egret(M){
  if(!templates.has(M))templates.set(M,plumage())
  const {geometry,material}=templates.get(M)
  const root=new T.Group()
  root.name='过水白鹭'
  const mesh=new T.SkinnedMesh(geometry,material)
  root.add(mesh)
  const chest=new T.Bone(),bones=[chest],wings=[]
  mesh.add(chest)
  for(const s of [1,-1]){
    let parent=chest,last=new T.Vector3()
    const arm=[]
    for(const [x,y,z] of pivots){
      const pos=new T.Vector3(s*x,y,z).multiplyScalar(.01)
      const bone=new T.Bone()
      bone.position.copy(pos).sub(last)
      parent.add(bone)
      bones.push(bone)
      arm.push(bone)
      parent=bone
      last=pos
    }
    wings.push({s,arm})
  }
  const legs=new T.Bone()
  legs.position.set(0,-.031,.132);chest.add(legs);bones.push(legs)
  mesh.bind(new T.Skeleton(bones))
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),.93)
  // Phase is in radians. Everything is computed from the supplied time, including
  // the slower gliding interval, so frame-accurate export needs no warm-up.
  function update(t,phase=0,open=1,trail=1){
    legs.rotation.x=1.455*(1-trail)
    const cycle=tau*t*(.186+.004*Math.cos(phase))+phase*.39
    const beat=tau*t*(2.24+.058*Math.sin(phase))+phase+.26*Math.sin(cycle)
    const drive=T.MathUtils.smoothstep(Math.cos(cycle),-.73,.1)
    chest.position.y=open*(-drive*.023*Math.sin(beat-.44)+.008*Math.sin(cycle))
    chest.rotation.set(.021*drive*Math.cos(beat-.32),0,.037*Math.sin(cycle*1.6+phase))
    for(const {s,arm:[shoulder,elbow,wrist,tip]} of wings){
      shoulder.rotation.z=s*(.066+.024*Math.sin(cycle)+drive*(.06+.664*Math.sin(beat)))
      shoulder.rotation.x=.035+.095*drive*Math.cos(beat-.22)
      elbow.rotation.z=s*(-.036+.177*drive*Math.sin(beat-.7))
      elbow.rotation.y=s*drive*(.086+.145*Math.cos(beat-.39))
      wrist.rotation.z=s*(-.048+drive*(.319*Math.sin(beat-1.46)-.112))
      wrist.rotation.y=-s*drive*(.114+.163*Math.cos(beat-.6))
      wrist.rotation.x=drive*.181*Math.cos(beat-.71)
      shoulder.rotation.y=-s*1.25*(1-open)
      shoulder.rotation.z=shoulder.rotation.z*open-.186*s*(1-open)
      elbow.rotation.y=elbow.rotation.y*open-s*.418*(1-open)
      elbow.rotation.z*=open;wrist.rotation.z*=open;wrist.rotation.y*=open
      shoulder.scale.x=.341+.659*open
      tip.rotation.z=s*(-.07+drive*.17*Math.sin(beat-1.88))
      tip.rotation.x=drive*.15*Math.cos(beat-1.22)
    }
  }
  update(0,0)
  return {root,update}
}
