import * as T from 'three'
import {seeded} from './metal.js'

const tau=Math.PI*2, V=(...a)=>new T.Vector3(...a)
const yAxis=V(0,1,0), cos=Math.cos, sin=Math.sin
const sat=x=>Math.max(0,Math.min(1,x))
const polar=(a,r,y=0)=>V(cos(a)*r,y,sin(a)*r)
function along(path,t){
  const s=t*(path.length-1),i=Math.min(path.length-2,Math.floor(s))
  return path[i].clone().lerp(path[i+1],s-i)
}

// A scaffold is grown once per variety. Slender waterside trees send long
// pendulous shoots under their crowns. Broad specimens subdivide into fans.
function growTree(id,fine){
  const r=seeded(35207+id*897)
  const family=id%4, weep=family===1, narrow=family===2
  const old=family===3
  const H=(narrow?8.36:weep?6.06:old?6.52:7.36)*(.91+r()*.17)
  const spread=(narrow?1.74:weep?2.71:old?3.15:2.52)*(.9+r()*.22)
  const crown=id<4?1:-1
  const bark=new T.Color([0x65503c,0x58493c,0x796746,0x554e42][family])
  const dark=new T.Color([0x314633,0x3b4a30,0x263f36,0x233a2d][family])
  const tip=new T.Color([0x94a364,0x9da456,0x688451,0x738a57][family])
  const grass=new T.Color(0x6c8236), understory=new T.Color(0x36582e)
  const pos=[],norm=[],color=[],uv=[],indices=[]
  function add(p,n,c,kind=0,flex=0){
    pos.push(p.x,p.y,p.z)
    norm.push(n.x,n.y,n.z)
    color.push(c.r,c.g,c.b)
    uv.push(kind,flex)
  }
  // Sweep tapering stems along their actual centre lines. The fluting at the
  // foot continues up the bole, tapering away before the first scaffold.
  function stem(path,start,end,sides,root=false){
    const N=path.length-1, ribs=Array.from({length:sides},()=>r()-.5)
    let t=path[1].clone().sub(path[0]).normalize()
    let a=V(.73,.02,.41).cross(t).normalize()
    const offset=pos.length/3
    for(let j=0;j<=N;j++){
      const p=path[j],u=j/N,s=path[Math.min(N,j+1)].clone().sub(path[Math.max(0,j-1)]).normalize()
      a.applyQuaternion(new T.Quaternion().setFromUnitVectors(t,s)).normalize()
      const b=s.clone().cross(a)
      t=s
      const radius=(start+(end-start)*u)*(root?1+.51*Math.exp(-u*14):1)
      for(let i=0;i<sides;i++){
        const angle=i*tau/sides
        const n=a.clone().multiplyScalar(cos(angle)).addScaledVector(b,sin(angle))
        const flute=n.clone().multiplyScalar(radius*(1+ribs[i]*(root?.41:.16)))
        const tint=bark.clone().multiplyScalar((.8+ribs[i]*.53+.19*r())*(.62+.38*sat(p.y*.62)))
        add(p.clone().add(flute),n,tint)
        if(j<N){
          const from=offset+j*sides+i,to=offset+j*sides+(i+1)%sides
          indices.push(from,to,to+sides,to+sides,from+sides,from)
        }
      }
    }
  }
  // Each leaf has its own direction, tip, camber, tint and lighting normal.
  // At the medium distance one broader blade stands in for a pair of leaves.
  function blade(start,dir,width,tint,shade,fold,kind=1){
    const a=dir.clone().normalize()
    const side=a.clone().cross(V(.024,1,.016)).normalize()
      .applyAxisAngle(a,(r()-.5)*1.23)
    const n=side.clone().cross(a)
    const end=start.clone().add(dir)
    const mid=start.clone().lerp(end,.47)
    const v=pos.length/3
    const normal=n.clone().multiplyScalar(.54).addScaledVector(shade,.45).normalize()
    const light=tint.clone().multiplyScalar(1.1), dim=tint.clone().multiplyScalar(.74)
    if(fold&&width>.2*dir.length()){
      // Bowed, six-point blades around the outer broadleaf fans.
      const heel=start.clone().lerp(end,.31).addScaledVector(n,width*.19)
      const front=start.clone().lerp(end,.62).addScaledVector(n,width*.27)
      const r=normal.clone().addScaledVector(side,.28).normalize()
      const l=normal.clone().addScaledVector(side,-.27).normalize()
      add(start,normal,dim,kind,.08)
      add(heel.clone().addScaledVector(side,width*.92),r,tint,kind,.38)
      add(front.clone().addScaledVector(side,width*.84),r,light,kind,.71)
      add(end,normal,light,kind,1)
      add(front.addScaledVector(side,-width*.83),l,tint,kind,.72)
      add(heel.addScaledVector(side,-width*.95),l,dim,kind,.36)
      indices.push(v,v+1,v+5,v+1,v+2,v+5,v+2,v+4,v+5,v+2,v+3,v+4)
    }else if(fold){
      add(start,normal,dim,kind,.16)
      add(mid.clone().addScaledVector(side,width),normal.clone().addScaledVector(side,.27).normalize(),tint,kind,.61)
      add(end,normal,light,kind,1)
      add(mid.clone().addScaledVector(side,-width),normal.clone().addScaledVector(side,-.32).normalize(),dim,kind,.61)
      add(mid.addScaledVector(n,width*.39),normal,light,kind,.59)
      indices.push(v,v+1,v+4,v+1,v+2,v+4,v+2,v+3,v+4,v+3,v,v+4)
    }else{
      add(start,normal,dim,kind,0)
      add(mid.clone().addScaledVector(side,width),normal,tint,kind,.6)
      add(end,normal,light,kind,1)
      add(mid.addScaledVector(side,-width),normal,dim,kind,.6)
      indices.push(v,v+1,v+2,v,v+2,v+3)
    }
  }
  function spray(p,q,az,low=false,path=null){
    const ray=q.clone().sub(p)
    const shade=V(q.x,low?.78:q.y-H*.45,q.z).normalize()
    const edge=sat(Math.hypot(q.x,q.z)/spread)
    const light=low?.26+.26*r():.021+.28*edge+.43*sat((q.y-H*.24)/(H*.64))+.24*r()
    const base=(low?understory:dark).clone().lerp(low?grass:tip,light)
    const count=low?10:fine?(weep?19:17):9
    const bias=r()-.52
    const drop=weep&&!low
    for(let j=0;j<count;j++){
      const u=(j+r()*.7)/count
      const start=path?along(path,u):p.clone().addScaledVector(ray,u)
      const angle=az+(j%2?1:-1)*(r()*.94+.57)+sin(j*.92)*.44
      const len=(low?.168:drop?.245:.211)*(.58+.81*r())*(fine?1:1.73)
      const dir=drop?polar(angle,len*(.87-.57*u),len*(.46-1.52*Math.sqrt(u)+bias*.3)):
        polar(angle,len,(r()-.45+bias*.73)*len)
      const width=(low?.29:drop?.121:narrow?.204:.269)*len
      const tint=base.clone().multiplyScalar((.61+r()*.84)*(.71+.39*u)*(drop?1.24-.4*u:1))
      if(j%7===1&&edge>.7)tint.lerp(tip,.19)
      blade(start,dir,width,tint,shade,fine&&j%4===1)
    }
  }

  const lean=polar(r()*tau,.19+r()*.65)
  const drift=r()*tau
  const atHeight=t=>lean.clone().multiplyScalar(t).add(polar(drift+t*5,.206*sin(t*6.42),t*H))
    .add(polar(drift+t*13,.044*sin(t*25)))
  const trunk=Array.from({length:12},(_,j)=>atHeight(.868*j/11))
  const thick=(old?.291:weep?.215:.181)*(.81+.48*r())
  stem(trunk,thick,.035,fine?11:6,true)
  if(fine)for(let j=0;j<7;j++){
    const a=j*2.3999+r()*.7
    stem([polar(a,thick*.44,.72),polar(a,thick*1.09,.399),polar(a,.47,.21),
      polar(a,.66+r()*.39,-.064)],thick*.58,.026,5)
  }

  const limbCount=fine?(old?13:12):10
  for(let i=0;i<limbCount;i++){
    const u=i/(limbCount-1),az=drift+i*2.39996+r()*.67
    const baseY=(old?.152:.213)+.566*u+r()*.043
    const start=along(trunk,baseY/.868)
    const exposed=cos(az-drift)
    const reach=spread*(.64+r()*.51)*(1-(narrow?.59:.41)*u*u)*
      (1+.23*crown*exposed+.095*sin(2.7*az))
    const height=H*(.55+u*.42+.15*(r()-.5)+crown*.07*exposed*(1-u))
    const end=polar(az,reach*.87,height).addScaledVector(lean,.7)
    const p=start.clone().lerp(end,.36).add(polar(az+1.46,.34*(r()-.55),weep?.49:.36*r()))
    const q=start.clone().lerp(end,.724).add(polar(az-.77,.44*(r()-.38),weep?.51:.27*(r()-.5)))
    const limb=fine?new T.CatmullRomCurve3([start,p,q,end]).getPoints(6):[start,p,q,end]
    stem(limb,thick*(.51-u*.3),.015,fine?6:4)
    // Irregular fans of secondary and tertiary growth, never intersecting planes.
    const branches=fine?7:5
    for(let k=0;k<branches;k++){
      const t=(k+.23+r()*.67)/branches
      const a=az+(k%2?1:-1)*(.59+.94*r())
      const origin=along(limb,((k<2?1:2)+t)/3)
      const span=(.56+.57*r())*(narrow?.66:1)
      const top=origin.clone().add(polar(a,span,.09+.53*r()))
      const mid=origin.clone().lerp(top,.54).add(polar(a+.91,.048+r()*.125,.08+r()*.12))
      const twig=fine?new T.CatmullRomCurve3([origin,mid,top]).getPoints(4):[origin,mid,top]
      stem(twig,.036-u*.017,.006,fine?4:3)
      const sprays=fine?5:3
      for(let j=0;j<sprays;j++){
        const s=j/(sprays-1)
        const anchor=along(twig,s<.5?.23+.5*s:.5+(s-.49)*.95)
        const direction=a+j*2.339+r()*.63
        const dest=anchor.clone().add(weep
          ? polar(direction,.19+r()*.5,-.49-r()*1.53)
          : polar(direction,.28+.41*r(),-.24+.83*r()))
        let shoot
        if(weep){
          const bend=polar(direction,.081+r()*.15,.24+r()*.37)
          const at=t=>anchor.clone().lerp(dest,t).addScaledVector(bend,4*t*(1-t))
          shoot=[anchor,at(.25),at(.54),dest]
          if(fine)stem(shoot,.009,.002,3)
        }else if(fine)stem([anchor,dest],.012,.003,3)
        spray(anchor,dest,direction,false,shoot)
      }
    }
  }
  // Fine detail on the forest floor is restricted to foreground specimens.
  if(fine){
    for(let k=0;k<4;k++){
      const a=drift+k*2.4, base=polar(a,.68+r()*.83,.093)
      const y=.48+r()*.82
      for(let i=0;i<7;i++){
        const A=i*2.39+a
        const end=base.clone().add(polar(A,.25+r()*.35,y*(.57+.42*r())))
        stem([base,end],.022,.005,3)
        spray(base.clone().lerp(end,.37),end,A,true)
        spray(end,end.clone().add(polar(A,.29+r()*.13,.19)),A+.34,true)
      }
    }
    for(let j=0;j<28;j++){
      const b=polar(r()*tau,.4+r()*1.72,.117),size=.34+.41*r()
      for(let k=0;k<10;k++){
        const a=k*2.39+r()
        blade(b,polar(a,.08+r()*.27,size*(.43+.66*r())),.018+r()*.018,
          grass.clone().multiplyScalar(.39+r()*.59),yAxis,false)
      }
    }
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  mesh.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  mesh.setAttribute('color',new T.Float32BufferAttribute(color,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mesh.setIndex(indices)
  return mesh
}

// Three elevations and three aspects per species. The exterior silhouette
// changes with the plant's orientation, never with the animation clock.
const tile=192, originY=4.47, frame=11.64
function bake(trees){
  const size=tile*8,height=tile*9,buf=new Uint8Array(size*height*4)
  const depth=new Float32Array(tile*tile)
  function stamp(tree,index,view,bearing){
    const {position:P,color:C,normal:N}=tree.attributes
    const faces=tree.index.array,x0=index*tile,y0=(bearing+3*view)*tile
    const s=sin(view*tau/8),c=cos(view*tau/8)
    const ca=cos(2.02*bearing),sa=sin(2.02*bearing)
    const tx=new Float32Array(P.count),ty=new Float32Array(P.count),tz=new Float32Array(P.count)
    depth.fill(-100)
    for(let i=0;i<P.count;i++){
      const x=P.getX(i)*ca+P.getZ(i)*sa,y=P.getY(i)-originY,z=P.getZ(i)*ca-P.getX(i)*sa
      tx[i]=tile*(.5+x/frame)
      ty[i]=tile*(.5+(y*c-z*s)/frame)
      tz[i]=y*s+z*c
    }
    for(let j=0;j<faces.length;j+=3){
      const a=faces[j],b=faces[j+1],c=faces[j+2]
      const x=tx[a],y=ty[a],u=tx[b]-x,v=ty[b]-y,s=tx[c]-x,t=ty[c]-y
      const area=u*t-v*s
      if(Math.abs(area)<.003)continue
      const left=Math.max(1,Math.floor(Math.min(x,tx[b],tx[c])))
      const right=Math.min(tile-2,Math.ceil(Math.max(x,tx[b],tx[c])))
      const low=Math.max(1,Math.floor(Math.min(y,ty[b],ty[c])))
      const high=Math.min(tile-2,Math.ceil(Math.max(y,ty[b],ty[c])))
      const light=(.61+.25*N.getY(a)-.13*N.getX(a)+.22*sat(.5+tz[a]*.2))*
        (.64+.41*sat(P.getY(a)/7))
      const R=Math.min(255,255*Math.pow(C.getX(a)*light*.67,.454))
      const G=Math.min(255,255*Math.pow(C.getY(a)*light*.85,.454))
      const B=Math.min(255,255*Math.pow(C.getZ(a)*light*1.12,.454))
      for(let py=low;py<=high;py++)for(let px=left;px<=right;px++){
        const p=((px-x)*t-(py-y)*s)/area
        const q=((py-y)*u-(px-x)*v)/area
        if(p<-.026||q<-.026||p+q>1.026)continue
        const id=py*tile+px,z=tz[a]*(1-p-q)+tz[b]*p+tz[c]*q
        if(depth[id]>z)continue
        depth[id]=z
        const k=((py+y0)*size+px+x0)*4
        buf[k]=R;buf[k+1]=G;buf[k+2]=B;buf[k+3]=255
      }
    }
  }
  trees.forEach((g,i)=>{for(let j=0;j<3;j++)for(let k=0;k<3;k++)stamp(g,i,j,k)})
  const texture=new T.DataTexture(buf,size,height)
  texture.generateMipmaps=true
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.colorSpace=T.SRGBColorSpace
  texture.needsUpdate=true
  return texture
}

// The same deformation is used by the camera, reflection and depth passes.
// It is sampled from the shot clock so a frame is independent of playback order.
function wind(shader,clock){
  if(!clock)return
  shader.uniforms.groveTime=clock
  shader.vertexShader='uniform float groveTime;\n'+shader.vertexShader
    .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 source=(instanceMatrix*vec4(position,1.)).xyz;
      float wave=1.47*groveTime+dot(source.xz,vec2(.235,.131));
      float rustle=4.17*groveTime+dot(source,vec3(1.68,2.48,1.17));
      float flex=smoothstep(.3,8.8,position.y);
      vec2 base=instanceMatrix[3].xz;
      vec2 asym=fract(base*vec2(.1357,.7531)+base.yx*.241)-.5;
      // All points in a fork share the deformation, including the twig ends.
      transformed.xz+=flex*(asym*.92+position.xz*asym*.43);
      transformed.y+=flex*dot(asym,position.xz)*.31;
      float gust=.74+.39*sin(.74*groveTime+dot(base,vec2(.064,.026)));
      float sway=flex*(.086*sin(wave)+.017*sin(rustle))*gust;
      vec2 windAxis=normalize(vec2(instanceMatrix[0].x,instanceMatrix[2].x));
      transformed.xz+=windAxis*(sway+.014*uv.y*sin(1.47*rustle));
      transformed.y+=uv.y*.012*cos(1.28*rustle);
    `)
}

function canopyMaterial(clock){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.customProgramCacheKey=()=> clock?'riverCanopyWind':'riverCanopy'
  m.onBeforeCompile=shader=>{
    wind(shader,clock)
    shader.vertexShader='varying float lamina,petal; varying vec3 barkPoint;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        lamina=uv.x;
        petal=uv.y;
        barkPoint=position;`)
    const transmission=T.ShaderChunk.lights_lambert_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;',`
      float back=clamp(-dot( geometryNormal, directLight.direction ),0.,1.);
      float sunward=max(0.,dot(-geometryViewDir,directLight.direction));
      vec3 leaf=vec3(.164+.86*dotNL) + vec3(.66,.58,.29)*back
        + vec3(.74,.71,.35)*pow(sunward,4.);
      float flatLight=smoothstep(19.,76.,length(geometryPosition));
      leaf=mix(leaf,vec3(.54,.53,.51),.67*flatLight);
      vec3 irradiance = mix(vec3(dotNL),leaf,lamina)*directLight.color;`)
      .replace('reflectedLight.indirectDiffuse += irradiance',
        'reflectedLight.indirectDiffuse += (1.45+.37*lamina)*irradiance')
    shader.fragmentShader='varying float lamina,petal; varying vec3 barkPoint;\n'+shader.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>',transmission)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        if(lamina>.5){
          float Y=dot(diffuseColor.rgb,vec3(.25,.65,.1));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(Y),.159)*vec3(1.,.96,.99);
          float petiole=smoothstep(.28,.83,petal);
          float canopy=smoothstep(1.16,8.02,barkPoint.y);
          diffuseColor.rgb*=mix(vec3(.67,.73,.64),vec3(1.2,1.12,.89),petiole)*(.73+.39*canopy);
        }else{
          vec3 p=barkPoint;
          float f=(p.x+p.z*.79)*190.+sin(p.y*4.7)+.4*sin(p.y*13.);
          float coarse=.58*sin(f)+.26*cos(f*1.46)+.16*sin(f*2.53);
          float groove=sin(p.z*49.-p.x*78.+1.44*sin(p.y*4.39));
          float moss=smoothstep(.18,.86,groove)*(1.-smoothstep(.41,2.78,p.y));
          diffuseColor.rgb*=mix(vec3(.97),vec3(.56,.81,.49),moss)*
              (.96+.26*coarse+.19*groove-.23*smoothstep(.4,.79,coarse));
        }`)
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        if(lamina>.5&&!gl_FrontFacing)normal=-normal;`)
  }
  return m
}

function skyline(atlas,count,r){
  const geo=new T.PlaneGeometry(frame,frame).translate(0,originY,0)
  const pick=new Float32Array(count)
  for(let i=0;i<count;i++)pick[i]=Math.floor(24*r())
  geo.setAttribute('treeShape',new T.InstancedBufferAttribute(pick,1))
  const m=new T.MeshLambertMaterial({map:atlas,alphaTest:.24,alphaToCoverage:true,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'plainCanopy'
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float treeShape; varying vec3 atlasCoord;\n'+shader.vertexShader
      .replace('#include <project_vertex>',`
        mat4 plant=modelMatrix*instanceMatrix;
        vec3 pivot=(plant*vec4(0.,4.47,0.,1.)).xyz;
        vec3 facing=normalize(cameraPosition-pivot);
        vec3 side=normalize(cross(vec3(0.,1.,0.),facing)+vec3(.00001,0.,0.));
        vec3 axis=cross(facing,side);
        float overhead=clamp(abs(facing.y),0.,1.);
        float elevation=asin(overhead)*1.27323954;
        float row=min(floor(elevation),1.);
        float sx=length(plant[0].xyz);
        float sy=mix(length(plant[1].xyz),sx,overhead*overhead);
        float lean=fract(dot(pivot.xz,vec2(.313,.109)))-.5;
        vec3 world=pivot+side*(position.x+lean*position.y*.249)*sx+axis*(position.y-4.47)*sy;
        vec4 mvPosition=viewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*mvPosition;
        vec2 coords=vec2(plant[0].x<0.?1.-uv.x:uv.x,uv.y);
        coords+=vec2(mod(treeShape,8.),floor(treeShape/8.)+row*3.);
        atlasCoord=vec3(coords/vec2(8.,9.),smoothstep(0.,1.,elevation-row));`)
    shader.fragmentShader='varying vec3 atlasCoord;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec4 sideTree=texture2D(map,atlasCoord.xy);
        vec4 topTree=texture2D(map,atlasCoord.xy+vec2(0.,1./3.));
        vec4 stamp=mix(sideTree,topTree,atlasCoord.z);
        diffuseColor*=vec4(stamp.rgb/max(stamp.a,.59),stamp.a);`)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float Y=dot(diffuseColor.rgb,vec3(.25,.65,.1));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(Y),.17);`)
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        vec2 p=(vMapUv-.5)*2.;
        normal=normalize(mat3(viewMatrix)*vec3(.62*p.x,1.,.46*p.y));`)
  }
  return {geo,material:m}
}

function batch(root,geometry,material,places,shadow){
  if(!places.length)return
  const mesh=new T.InstancedMesh(geometry,material,places.length)
  const dummy=new T.Object3D()
  for(let i=0;i<places.length;i++){
    const [x,y,z,yaw,w,h,d,tint]=places[i]
    dummy.position.set(x,y,z)
    dummy.rotation.set(0,yaw,0)
    dummy.scale.set(w,h,d)
    dummy.updateMatrix()
    mesh.setMatrixAt(i,dummy.matrix)
    if(tint){
      const aspect=sin(x*.57+z*.38),soil=cos(z*.069-x*.092)
      const variation=new T.Color().setRGB(.97+.19*aspect+.22*soil,.94+.09*aspect+.04*soil,.89-.14*soil)
      mesh.setColorAt(i,variation.multiply(tint))
    }
  }
  mesh.castShadow=mesh.receiveShadow=shadow
  root.add(mesh)
  return mesh
}

export function grove(root,M,rand,clock=null){
  return (near,far)=>{
    const r=seeded((rand()*4294967296)>>>0)
    const full=Array.from({length:8},(_,i)=>growTree(i,true))
    const small=Array.from({length:8},(_,i)=>growTree(i,false))
    const mat=canopyMaterial(clock),sky=[]
    const depth=clock&&new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
    if(depth)depth.onBeforeCompile=shader=>wind(shader,clock)
    const groups=new Map()
    for(const p of near.concat(far)){
      const [x,,z]=p
      // Distance to the closest filmed corridor, not to the moving eye. This
      // keeps the level fixed during a shot, scrubbing and the reflection pass.
      const river=Math.hypot(Math.max(0,Math.abs(x+149)-29),z+123)
      const close=Math.min(river,Math.hypot(x-68,z+247),
        Math.hypot(x+68,z+254),Math.hypot(x,Math.max(0,Math.abs(z-29)-39)))
      if(close>84){sky.push(p);continue}
      const fine=close<34
      let i=Math.floor(r()*8)
      if(river<33&&r()<.11)i=r()<.5?1:5
      if(river>42&&i%4===1)i--
      const region=x< -70&&z< -70?0:z< -182?1:z>22?2:3
      const key=i+8*region+32*(fine?1:0)
      if(!groups.has(key))groups.set(key,{geometry:(fine?full:small)[i],places:[]})
      groups.get(key).places.push(p)
    }
    for(const g of groups.values()){
      const mesh=batch(root,g.geometry,mat,g.places,true)
      if(depth)mesh.customDepthMaterial=depth
    }
    const {geo,material}=skyline(bake(full),sky.length,r)
    batch(root,geo,material,sky,false)
  }
}
