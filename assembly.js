import * as T from 'three'
import {resident} from './resident.js'
import {roles,accents,streetCue} from './spectators.js'

const {PI,min,max,sin,cos,atan2,hypot}=Math
const rise=(x,a,b)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
// The front skins face south. The score calls for three accented strikes,
// with four single responses. Left and right lead on alternate beats.
function beat(t,side,lead){
  let arc=-.53
  for(const [time,hand] of accents){
    if(hand&&hand!==lead*side)continue
    const d=t-time
    if(d<-.396||d>.27)continue
    const wind=hand?-.774:-1.054
    arc=d<-.132?-.53+(wind+.53)*rise(d,-.396,-.132):
      d<0?wind*(1-((d+.132)/.132)**1.84):-.53*rise(d,0,.27)
  }
  return arc
}

// Four successive weight transfers. Each foot has an interval of fixed
// contact while its partner moves, even on the longest retreat.
export function backstep(u,stride,out){
  const a=rise(u,0,.25),b=rise(u,.25,.5),c=rise(u,.5,.75),d=rise(u,.75,1)
  out[0]=stride*(1-(a+2*c)/3)
  out[1]=stride*(1-(2*b+d)/3)
  out[2]=.293*(a-a*a+c-c*c)
  out[3]=.297*(b-b*b+d-d*d)
}

// Vertex skinning is deliberately small. The CPU evaluates the choreography
// once per neighbour, shared by the film, the shadow pass and river reflections.
const rig=`
attribute vec4 motion, joint, gaze, feet, action;
mat2 swing(float a){
  float s=sin(a),c=cos(a);
  return mat2(c,s,-s,c);
}
void character(inout vec3 p,inout vec3 n){
  float waist=motion.x,part=motion.y,h=p.y-waist;
  float drift=(feet.x+feet.y)*.5;
  if(part<2.5){
    float l=step(1.5,part),lift=mix(feet.z,feet.w,l);
    p.z+=mix(mix(feet.x,feet.y,l),drift,smoothstep(.158,.581,p.y));
    p.y+=lift*(1.-smoothstep(.142,.52,p.y));
    return;
  }
  if(part<3.5){
    float hem=(1.-smoothstep(.089,.724,p.y))*step(.6,waist);
    p.z+=drift+hem*(feet.y-feet.x)*p.x*1.91;
    p.x+=action.w+hem*action.z;
    p.y-=smoothstep(.34,.828,p.y)*(.31*(feet.z+feet.w));
    return;
  }
  if(part>6.5){
    float a=part>8.5?(joint.w<0.?action.x:action.y):action.x*joint.w;
    mat2 hand=swing(a);
    p.yz=joint.yz+hand*(p.yz-joint.yz);
    n.yz=hand*n.yz;
  }else if(part>5.5){
    mat2 glance=swing(-gaze.x),tilt=swing(gaze.y);
    vec3 base=vec3(0.,waist+.562,.014);
    p-=base;
    p.yz=tilt*p.yz;n.yz=tilt*n.yz;
    p.xz=glance*p.xz;n.xz=glance*n.xz;
    p+=base;
  }
  float blend=smoothstep(-.036,.185,h);
  mat2 turn=swing(-gaze.w*blend),bow=swing(gaze.z*blend);
  p.y-=waist;
  p.xz=turn*p.xz;
  p.yz=bow*p.yz;
  n.xz=turn*n.xz;n.yz=bow*n.yz;
  p.y+=waist-.31*(feet.z+feet.w)+action.y*blend*step(motion.w,.9);
  p.x+=action.w*(1.+h*.54);
  p.z+=drift;
}
`
function wardrobe(U){
  const cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.883})
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  for(const material of [cloth,depth])material.onBeforeCompile=shader=>{
    shader.vertexShader=rig+shader.vertexShader
      .replace('void main() {',`void main() {
        vec3 p=position,n=normal;
        character(p,n);`)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=n;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=p;')
    if(material===depth)return
    shader.uniforms.yarn=U.tex
    const shared='varying vec4 fabric;\n'
    shader.vertexShader=shared+shader.vertexShader.replace('#include <project_vertex>',`
      fabric=vec4(position,motion.z);
      #include <project_vertex>`)
    shader.fragmentShader=shared+'uniform sampler2D yarn;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Dye pools below the sash, darkens in folds and abrades at the hem.
        vec2 l=fabric.xy+fabric.z*vec2(.63,.31);
        vec3 detail=texture2D(yarn,l*1.72).rgb;
        float skinMark=1.-step(.5,abs(fabric.w-1.));
        float hairMark=1.-step(.5,abs(fabric.w-2.));
        float fibre=1.-step(.5,fabric.w);
        vec2 pitch=vec2(810.,2270.)*l;
        vec2 focus=1.-smoothstep(vec2(.431),vec2(2.76),fwidth(pitch));
        float grain=dot(.073*focus,cos(pitch+detail.r*3.6));
        diffuseColor.rgb*=1.+(.53*fibre+.117*skinMark)*(detail.r-.51)+
           (.093+.22*fibre)*(detail.g-.5)+fibre*grain;
        diffuseColor.rgb*=.727+.273*smoothstep(.02,.393,fabric.y);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor-=.287*skinMark+.209*hairMark+.12*step(2.5,fabric.w);`)
      .replace('#include <opaque_fragment>',`
        float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=diffuseColor.rgb*rim*vec3(.139,.081,.052)*(skinMark+fibre*.57);
        #include <opaque_fragment>`)
  }
  return {cloth,depth}
}

// Contact shadows remain attached to the soles. They use the same foot
// offsets as the moving hems, so the start of a retreat leaves no ghost.
function contacts(root,list){
  const geo=new T.PlaneGeometry(1.01,.824).rotateX(-PI/2)
  const soles=new T.InstancedBufferAttribute(new Float32Array(list.length*4),4)
  soles.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('soles',soles)
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},
    vertexShader:`
      attribute vec4 soles;
      varying vec2 q;
      varying vec4 feet;
      void main(){
        q=position.xz;
        feet=soles;
        vec3 p=position;
        p.y=.003;
        p.z+=(soles.x+soles.y)*.5;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 q;
      varying vec4 feet;
      void main(){
        float d=(feet.x-feet.y)*.5;
        vec2 a=(q-vec2(-.1,d+.029))*vec2(8.4,5.26);
        vec2 b=(q-vec2(.1,.029-d))*vec2(8.4,5.26);
        float shadow=exp(-dot(q,q)*18.)*.164+
          exp(-dot(a,a)*1.43)*(.51-5.4*feet.z)+exp(-dot(b,b)*1.43)*(.51-5.4*feet.w);
        gl_FragColor=vec4(.013,.007,.003,shadow);
      }`})
  const m=new T.InstancedMesh(geo,mat,list.length)
  list.forEach((p,i)=>m.setMatrixAt(i,p.matrix))
  m.name='足下 · 接触影'
  root.add(m)
  return soles
}

export function neighbours(root,cohorts,U){
  const {cloth,depth}=wardrobe(U)
  const all=[],groups=[],dummy=new T.Object3D()
  function layer(index,n,near,distant=false){
    const g=resident(index,near,distant)
    const mesh=new T.InstancedMesh(g,cloth,n)
    mesh.name=(near?'近景 · ':distant?'远景 · ':'中景 · ')+roles[index]
    mesh.castShadow=mesh.receiveShadow=true
    mesh.customDepthMaterial=depth
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3)
    for(const key of ['gaze','feet','action'])g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(n*4),4))
    const data=[mesh.instanceMatrix,mesh.instanceColor,g.attributes.gaze,g.attributes.feet,g.attributes.action]
    for(const attr of data)attr.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    return {mesh,data,gaze:data[2],feet:data[3],action:data[4]}
  }
  for(const [index,rows] of cohorts.entries()){
    if(!rows.length)continue
    const low=layer(index,rows.length,false),high=layer(index,rows.length,true)
    const distant=layer(index,rows.length,false,true)
    const people=rows.map(([x,y,z,a,s,h,d,color,stride,phase])=>{
      dummy.position.set(x,y,z)
      dummy.rotation.y=a
      dummy.scale.set(s,h,d)
      dummy.updateMatrix()
      const p={x,y,z,a,index,matrix:dummy.matrix.clone(),color,n:all.length,
        seed:phase,tone:PI*2*phase,flat:hypot(x,z),stride:stride/d}
      all.push(p)
      return p
    })
    groups.push({people,high,low,distant})
  }
  const walk=[0,0,0,0],soles=contacts(root,all)
  const forward=new T.Vector3()
  function update(t,position,camera){
    // Circumscribe the whole frame (including rotated, wide and tall
    // viewports). Expand it for shadows, near-camera motion and step length.
    const aspect=U.res.value.x/U.res.value.y
    const diagonal=hypot(1,aspect)*Math.tan(camera.fov*PI/360)
    const cone=1/Math.sqrt(1+diagonal*diagonal)
    forward.subVectors(camera.aim,position).normalize()
    const padding=t>=10&&t<18?31:13
    for(const {people,high,low,distant} of groups){
      distant.mesh.count=low.mesh.count=high.mesh.count=0
      for(const p of people){
        const {x,y,z,a,index,matrix,color,seed,tone,flat,stride}=p
        const dx=x-position.x,dy=y+1-position.y,dz=z-position.z
        const dist2=dx*dx+dy*dy+dz*dz
        if(dx*forward.x+dy*forward.y+dz*forward.z+padding<cone*Math.sqrt(dist2))continue
        const group=dist2<14.9**2?high:dist2<54**2?low:distant
        const {mesh,gaze,feet,action}=group,i=mesh.count++
        mesh.setMatrixAt(i,matrix)
        mesh.setColorAt(i,color)
        const drum=index===20
        if(drum){
          const lead=x>0?1:-1
          action.setXYZW(i,beat(t,-1,lead),beat(t,1,lead),.009*sin(t*2.5+tone),0)
          gaze.setXYZW(i,.091*sin(t*.94+tone),.141+.036*sin(t*5+tone),0,0)
          feet.setXYZW(i,0,0,0,0)
          continue
        }
        const route=z>13&&z<68&&Math.abs(x)<21
        const cue=route?(p.cue??=streetCue(x,z,a,seed,stride)):null
        if(stride){
          const u=(t-cue.start)/cue.duration
          backstep(u,stride,walk)
          if(seed<.5){
            soles.setXYZW(p.n,walk[1],walk[0],walk[3],walk[2])
            feet.setXYZW(i,walk[1],walk[0],walk[3],walk[2])
          }else{
            soles.setXYZW(p.n,...walk)
            feet.setXYZW(i,...walk)
          }
        }else feet.setXYZW(i,0,0,0,0)
        const kneel=index===18||index===19||index===21
        const quay=z< -81&&z> -155
        const breath=sin(t*(1.39+seed*.69)+tone*2.19)
        const sway=sin(t*(.58+.29*seed)+tone),blink=sin(.84*t+tone*1.965)
        const delay=flat*.023+seed*1.53
        const response=rise(t,104.5+delay,106.36+delay)*(1-rise(t,112.42+delay,116.08+delay))
        const bow=response*(quay?.193:kneel?.794:flat<69?.428+.286*seed:.223+.152*seed)
        const street=route&&t>41&&t<56
        const march=street?rise(t,41,42.86)*(1-rise(t,52,56)):0
        const retreat=stride?cue.hand*(walk[2]-walk[3]):0
        const wake=quay?rise(t,12+seed,15+seed)*(1-rise(t,18.7,20)):0
        const glance=march?atan2(-x,74.6-t+cue.offset-z)-a:wake?atan2(-130-x,-129-z)-a:0
        let follow=max(-.93,min(.93,atan2(sin(glance),cos(glance))))*(march+wake)
        let turn=follow,dip=0,brace=0,inhale=0
        if(street){
          // The head leads the shoulders. Hold the look briefly, then
          // pick out one marcher. A second accent catches the rear rows.
          const ago=t-cue.listen,step=t-cue.start,echo=t-cue.answer
          const head=rise(ago,0,.28),chest=rise(ago,.129,.547)
          const release=rise(step,-.061,.582),settle=rise(step,.112,.826)
          const second=rise(echo,0,.18)*(1-rise(echo,.22,.694))
          const level=march*cue.attention
          const wait=cue.waiting*.72,change=cue.drummer-wait
          turn=level*(wait+change*chest)*(1-settle)+follow*settle*cue.attention
          follow=level*((wait+change*head)*(1-release)+second*.197*cue.drummer)+follow*release*cue.attention
          const ready=head*(1-release)
          dip=level*(.098*ready+.046*second)
          brace=level*(stride?.091:.032)*chest*(1-rise(step,.108,.56))
          inhale=level*(.006*ready-.004*second)
        }
        const pause=rise(sin(t*(.59+seed*.161)+tone*.79),-.416,.73)
        const look=(.326*(pause-.5)+.154*sway+.083*sin(t*1.54+tone))*(1-.61*march)+follow*.709
        const nod=.049+.082*blink-.027*march-.12*wake+.128*response+.041*sway-dip
        const back=index===14?.202:index===1?.094:kneel?.119:index===8?-.037:.024
        gaze.setXYZW(i,look,nod,back+.025*breath+.016*sway+bow+brace,
          turn*.31+retreat*1.17+.071*sway+.128*(pause-.5))
        const gesture=.42*breath+.33*blink+.82*(pause-.5)+.22*march+dip*3.14
        action.setXYZW(i,gesture,.005*breath+inhale,.013*sin(1.97*t-z*.049+tone),.015*sway+retreat*.31)
      }
      for(const {mesh,data} of [distant,low,high]){
        mesh.visible=mesh.count>0
        if(!mesh.visible)continue
        // A batch can switch from palace to precinct on a hard camera cut.
        // Refit the bounds so the old location cannot cull the next shot.
        mesh.computeBoundingSphere()
        mesh.boundingSphere.radius+=1.33
        for(const a of data)a.needsUpdate=true
      }
    }
    soles.needsUpdate=true
  }
  return {update}
}
