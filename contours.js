import * as T from 'three'
import {seeded} from './metal.js'
import {buildingTools} from './settlement.js'

// Use the same triplanar surfaces as the rest of the town. Additional colour
// records moisture, exposed soil and ambient occlusion specific to the relief.
function surface(root,base,positions,colors,indices,shadow=false){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const m=base.clone()
  m.onBeforeCompile=base.onBeforeCompile
  m.customProgramCacheKey=base.customProgramCacheKey
  m.vertexColors=true
  const mesh=new T.Mesh(g,m)
  mesh.receiveShadow=mesh.castShadow=shadow
  root.add(mesh)
  return mesh
}

// Annular strips around the plain. The coarse skyline and tributary gullies
// share a noise field. As a spur descends, finer gullies branch away from it.
export function foothills(root,M){
  const random=seeded(130)
  function noise(n,m=1){
    const table=Float32Array.from({length:n*m},()=>random()-.5)
    return (x,y=0)=>{
      const u=(x+2)*n,i=Math.floor(u),t=u-i,a=t*t*(3-2*t)
      const v=(y+2)*m,k=Math.floor(v),r=v-k,b=r*r*(3-2*r)
      const l=n*(k%m),h=n*((k+1)%m),p=i%n,q=(i+1)%n
      return ((1-a)*table[l+p]+a*table[l+q])*(1-b)+((1-a)*table[h+p]+a*table[h+q])*b
    }
  }
  for(let j=0;j<3;j++){
    const n=[1968,1664,1440][j],rows=41-8*j,R=1060+526*j
    const base=noise(8),spur=noise(19),ridge=noise(41),spur2=noise(76,4)
    const crag=noise(161,8),rill=noise(303,13),stone=noise(633,24),grain=noise(980,41)
    const v=[],c=[],idx=[],uplift=noise(5),knoll=noise(124,7)
    for(let k=0;k<=rows;k++){
      const b=k/rows,down=1-b,rise=b**.89
      for(let i=0;i<=n;i++){
        const u=i/n,a=u*2*Math.PI
        const s=u+.026*down*spur(u)+.0042*ridge(u+down*.023)
        const t=s+.004*down*spur2(s+down*.012,b*.62)+.00077*rill(s+down*.021,b*.61)
        const valley=Math.abs(spur2(s,b*.92))+.57*Math.abs(crag(t,b*.74))
        const folds=(.43-valley)*1.48,gullies=rill(t+.003*down,b)
        const scree=stone(t+.0061*down,b*.8)+.51*grain(t-.006*down,b*.81)
        const divide=knoll(t,b*.73),cut=Math.abs(divide+.22*folds)
        const crest=135+74*j+116*base(u)+84*uplift(u)+84*spur(u)+48*ridge(s)
        const height=rise*(crest+34*folds+14*gullies+9*scree+34*(.19-cut))+6*scree-35
        const radius=R-366+b*486+198*spur(u)+118*ridge(s)+75*folds+29*gullies+9*scree-72*cut
        v.push(Math.cos(a)*radius,height,Math.sin(a)*radius)
        const shade=Math.max(.13,.72+.89*folds+.63*gullies+.73*scree+.19*random())
        const bare=Math.max(0,Math.min(1,(height-87)/88+folds+gullies-1.1*cut))
        c.push((.38+2.25*bare)*shade,(.71+1.51*bare)*shade,(.56+1.58*bare)*shade)
        if(i&&k){
          const q=k*(n+1)+i
          idx.push(q,q-1,q-n-1,q-1,q-n-2,q-n-1)
        }
      }
    }
    const m=surface(root,M.rock,v,c,idx).material
    m.customProgramCacheKey=()=>'erosion-relief'
    m.onBeforeCompile=shader=>{
      M.rock.onBeforeCompile(shader)
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 ridge=wpos.xz+wpos.y*vec2(.41,.13);
        vec2 outcrop=texture2D(patina,ridge*.0163).ra;
        vec2 thicket=texture2D(patina,ridge*.0614).ra;
        float cover=smoothstep(.52,.92,wn.y+.46*(outcrop.x-.5));
        vec3 rock=mix(vec3(1.36,1.17,.96),vec3(.52,.81,.66),cover);
        diffuseColor.rgb*=rock*(.21+.82*outcrop.x+.31*outcrop.y+.43*thicket.g);
      `)
    }
  }
}

export function ramparts(root,M,walls,torches){
  const {builder,roof}=buildingTools(M),B=builder('夯土城垣与守望棚',9142)
  const random=seeded(6152),growth=seeded(771),{sin,cos,abs}=Math
  const v=[],c=[],idx=[],rock=new T.DodecahedronGeometry(1)
  const {timber,wood,rope}=M
  for(const [id,[x,,z,a,w,h,d]] of walls.entries()){
    const outer=id<8,palace=id>=8&&id<13,H=h-.18,N=Math.ceil(d/.96)
    const outward=Math.sign((x+(palace?68:0))*cos(a)-(z+(palace?260:outer?84:-14))*sin(a))
    const at=(u,y,l)=>[x+u*cos(a)+l*sin(a),y,z-u*sin(a)+l*cos(a)]
    const edge=l=>H+.055*sin(.62*l+x)+.031*sin(1.77*l+z)
    const layers=outer?16:10
    const sample=(s,k,l)=>{
      const f=k/layers
      const gully=Math.max(0,sin(.89*l+x)+.64*cos(.74*l+.92*f+z)-.86)
      const wash=.11*sin(.32*l+x)+.067*sin(2.26*l+z)-.17*gully*(1-f)
      const seam=.043*sin(l*.33+13.5*f)+.019*sin(l*1.11+f*19.)-.059*gully*f
      const h=(edge(l)+.2)*f-.2+seam
      const u=w*(.5-.28*f)+wash+seam+(k%2?.034:-.014)
      return at(s*u,h,l)
    }
    function vertex(p,shade,moss){
      v.push(...p)
      c.push((1-.71*moss)*shade,(.81-.31*moss)*shade,(.69-.53*moss)*shade)
    }
    // Continuous battered faces with worn edges and thin compacted lifts.
    for(let i=0;i<=N;i++){
      const l=d*(i/N-.5),row=2*(layers+1)
      for(let j=0;j<row;j++){
        const s=j<=layers?-1:1,k=s<0?j:row-1-j
        const tone=(k%2?.94:.78)*(.78+.25*random()+.13*sin(.92*l+k*.17))
        const damp=Math.min(1,Math.max(0,1-k*.31+.49*sin(.37*l)+.31*random()))
        const q=v.length/3
        vertex(sample(s,k,l),tone*(k===layers?.77:1),damp)
        if(i&&j)idx.push(q-row-1,q-1,q,q-row-1,q,q-row)
      }
    }
    for(const end of [-1,1]){
      const l=end*d*.5
      for(let j=0;j<=layers;j++){
        const q=v.length/3
        for(const side of [-end,end])vertex(sample(side,j,l),j%2?.67:.55,0)
        if(j)idx.push(q-2,q-1,q,q-1,q+1,q)
      }
    }
    const u=outward*w*.172,count=Math.floor((d-1.1)/(outer?2.12:2.64))
    for(let i=0;i<=count;i++){
      const l=(d-1.1)*(i/count-.5)
      const base=edge(l),h=(outer?1.12:.78)+random()*.14
      B.post(timber,...at(u,base-.28,l),h+.28,outer?.101:.083,6)
      if(outer)for(const dy of [.64,.99])B.post(rope,...at(u,base+dy-.07,l),.161,.113,7)
      if(i){
        const prev=l-(d-1.1)/count
        for(const y of (outer?[.28,.63,1.01]:[.21,.65]))
          B.beam(y>.65?wood:timber,at(u,edge(prev)+y,prev-.066),at(u,base+y,l+.065),.126,.14,5)
        if(outer&&i%3===0)B.beam(wood,at(u,edge(prev)+.14,prev),at(u,base+1.08,l),.11)
      }
      if(outer){
        for(let j=0;j<2;j++){
          const r=.21+random()*.46
          if(growth()>.21)B.solid(M.stone,rock,...at(outward*(w*.48+growth()*.49),.013,l+j*.91+growth()*.25),r,r*.72,r*1.34)
        }
        // Mounds of grass colonise moist sections along the outer toe.
        if(sin(l*.39+x)+growth()>.46){
          for(let j=0;j<19;j++){
            const a=outward*(w*.5+growth()*1.31),b=l+(growth()-.5)*2.32
            const tip=at(a+(growth()-.24)*.47*outward,.17+growth()*.58,b+(growth()-.5)*.53)
            B.face(j%4?M.bamboo:M.rush,at(a,-.061,b),tip,at(a+.048,.009,b+.094))
          }
        }
        if(!(i%2)){
          const p=at(u,base+1.41,l)
          B.post(wood,...at(u,base+1,l),.33,.077,6)
          B.post(M.black,...at(u,base+1.23,l),.14,.136,7)
          torches.push([...p,3.38])
        }
      }
    }
    // Small timber shelters sit on the crown. The ladders rise on the
    // inner batter, leaving the full route along the parapet unobstructed.
    if(outer||palace){
      const bays=Math.max(1,Math.round(d/89))
      for(let i=0;i<bays;i++){
        const l=d*((i+.42+random()*.17)/bays-.5),Y=edge(l),span=outer?1.68:1.05
        const watch=builder('守望棚',531+id*5+i)
        for(const sign of [-1,1]){
          for(const k of [-1,1]){
            watch.post(timber,span*sign,-.18,k*1.43,2.865,.131,7)
            watch.beam(wood,[span*sign,1.62,k*1.43],[span*sign,2.32,k*.69],.138)
            watch.post(rope,span*sign,2.16,k*1.43,.22,.143,7)
          }
          watch.box(timber,0,2.47,sign*1.43,span*2+.53,.215,.223)
          watch.box(wood,sign*span,2.32,0,.18,.182,3.66)
        }
        roof(watch,0,2.78,0,span*2+1.52,4.39,1.56,.81,0,M.thatch)
        const shell=watch.finish(),p=at(0,Y,l)
        shell.position.set(...p);shell.rotation.y=a;shell.updateMatrixWorld()
        const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a)
        for(const child of shell.children)B.solid(child.material,child.geometry,...p,1,1,1,q)
        const from=-outward*(w*.5+.89),to=-outward*(w*.22-.13),L=l+3.34
        const rung=(t,side)=>at(from+(to-from)*t,(edge(L)+.08)*t-.05,L+side)
        for(const side of [-.49,.49])B.beam(timber,rung(0,side),rung(1,side),.142,.142,6)
        const n=Math.ceil(H/.284)
        for(let j=1;j<=n;j++)B.beam(wood,rung(j/n,-.57),rung(j/n,.57),.112,.127,6)
      }
    }
  }
  const wall=surface(root,M.clay,v,c,idx,true).material
  wall.customProgramCacheKey=()=>'wall-earth'
  wall.onBeforeCompile=shader=>{
    M.clay.onBeforeCompile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 run=wpos.xz+wpos.y*vec2(.126,.042);
      vec2 mottled=texture2D(patina,run*.142).ar;
      float lift=fract(3.37*wpos.y+.29*mottled.r);
      float compact=1.-.26*(1.-smoothstep(.0,.17,lift));
      float lichen=(1.-smoothstep(.27,2.12,wpos.y))*smoothstep(.37,.71,mottled.y);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.73,.4),lichen);
      diffuseColor.rgb*=(.71+.37*mottled.x+.32*mottled.y)*mix(1.,compact,1.-abs(wn.y));
    `)
  }
  root.add(B.finish())
}
