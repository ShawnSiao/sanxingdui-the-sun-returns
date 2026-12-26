import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The paired braziers and their ignition are part of the imagined ceremony.
// Every moving part is sampled from film time so scrubbing and export agree.
export function braziers(M,U) {
  const group=new T.Group(), parts=new Map()
  group.name='南台双火'
  const {terra,timber,rope,bronze,lip,dark}=M
  const {PI,sin,cos,sqrt}=Math, tau=PI*2
  let seed=8921
  const rnd=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const pos=(r,y,a)=>[r*sin(a),y,r*cos(a)]
  const uniforms={clock:U.clock,grain:U.tex,res:U.res}
  const surface=`
    varying vec3 p;
    void main(){
      p=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `
  const coals=new T.ShaderMaterial({uniforms,vertexShader:surface,fragmentShader:heat+`
    varying vec3 p;
    void main(){
      vec2 uv=p.xz+vec2(.38,-.53)*p.y;
      vec4 n=texture2D(grain,uv*1.09);
      float v=texture2D(grain,uv*3.6).a;
      float ridge=1.-smoothstep(.007,.047,abs(v-.49));
      float t=clock+p.x*1.3;
      float ember=ignition()*smoothstep(.29,.64,n.r+.045*sin(t*7.+n.a*19.));
      vec3 c=vec3(.021,.014,.012)*(.55+n.a);
      c+=ember*(.21+ridge*.67+blaze()*.42)*vec3(4.8,.59,.025)*flicker(t);
      gl_FragColor=vec4(c,1.);
    }
  `})
  function add(m,g) {
    if(!parts.has(m)) parts.set(m,[])
    parts.get(m).push(g.index?g.toNonIndexed():g)
  }
  const vec=p=>new T.Vector3(...p)
  function pole(m,a,b,r,rt=r,n=8) {
    const axis=vec(b).sub(vec(a))
    const g=new T.CylinderGeometry(rt,r,axis.length(),n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec([0,1,0]),axis.normalize()))
    add(m,g.translate(...a.map((v,i)=>(v+b[i])/2)))
  }
  const ring=(m,r,y,t)=>add(m,new T.TorusGeometry(r,t,6,56).rotateX(PI/2).translate(0,y,0))
  // A thick thrown rim, clay body and incised chevrons above three bound legs.
  const profile=[[.01,.558],[.341,.552],[.392,.583],[.393,.65],[.489,.719],[.557,.794],
    [.587,.855],[.62,.961],[.631,1.044],[.666,1.083],[.662,1.117],[.618,1.126],
    [.584,1.061],[.552,.913],[.498,.81],[.342,.671],[.01,.661]]
  add(terra,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),66))
  for(const [y,r,w,m] of [[.61,.392,.018,bronze],[.797,.558,.011,dark],[.832,.578,.008,lip],
    [1.005,.627,.011,dark],[1.035,.631,.012,bronze],[1.099,.663,.017,bronze],[1.121,.635,.009,lip]]) ring(m,r,y,w)
  for(let i=0;i<24;i++) {
    const a=tau*i/24
    for(const s of [-1,1]) {
      pole(dark,pos(.586,.86,a),pos(.628,.986,a+s*PI/24),.01,.01,5)
      pole(lip,pos(.603,.912,a),pos(.624,.979,a+s*.067),.006,.006,5)
    }
  }
  for(let i=0;i<3;i++) {
    const a=tau*i/3, foot=pos(.512,0,a), shoulder=pos(.366,.636,a)
    pole(timber,[foot[0],.026,foot[2]],shoulder,.083,.074,12)
    pole(bronze,[foot[0],0,foot[2]],pos(.487,.113,a),.092,.087,12)
    pole(timber,pos(.39,.481,a),pos(.39,.481,a+tau/3),.056)
    for(let j=0;j<5;j++) {
      const y=.412+j*.024
      pole(rope,pos(.51-.227*y,y,a),pos(.505-.227*y,y+.02,a),.087,.087,10)
    }
  }
  add(coals,new T.CylinderGeometry(.601,.549,.119,48).translate(0,1.004,0))
  for(let i=0;i<67;i++) {
    const r=.52*sqrt(i/67), a=i*2.39996
    const g=new T.IcosahedronGeometry(1,0).scale(.08+rnd()*.067,.055+rnd()*.046,.071+rnd()*.027)
    add(coals,g.rotateY(rnd()*PI).rotateX(rnd()*.52).translate(...pos(r,1.045+.077*(1-r)+.031*rnd(),a)))
  }
  for(let i=0;i<7;i++) {
    const a=i*tau/7
    pole(coals,pos(.495,1.112,a),pos(.097,1.249+.087*rnd(),a+.72),.063,.049,7)
  }
  const body=new T.Group()
  for(const [m,g] of parts) {
    const mesh=new T.Mesh(mergeGeometries(g),m)
    mesh.castShadow=mesh.receiveShadow=true
    body.add(mesh)
  }
  const additive={uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}
  const flame=fireVolume(U)
  flame.position.y=1.114
  // A local pool of light over the packed earth without extra shadow maps.
  const pool=new T.Mesh(new T.PlaneGeometry(3.28,3.28).rotateX(-PI/2),new T.ShaderMaterial({
    ...additive,vertexShader:surface,fragmentShader:heat+`
      varying vec3 p;
      void main(){
        float r=length(p.xz);
        float glow=(1.-smoothstep(.22,1.61,r))*ignition()*(.21+.71*blaze());
        gl_FragColor=vec4(vec3(1.42,.23,.021)*glow*flicker(clock),1.);
      }
    `
  }))
  pool.position.y=.012
  const sparks=new T.BufferGeometry(), seeds=[]
  for(let i=0;i<94;i++)seeds.push(rnd(),rnd(),rnd())
  sparks.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
  sparks.boundingSphere=new T.Sphere(vec([0,2.9,0]),3.78)
  const embers=new T.Points(sparks,new T.ShaderMaterial({
    ...additive,
    vertexShader:heat+`
      uniform vec2 res;
      varying float intensity;
      void main(){
        float t=clock-105.48;
        float dt=1.32+1.6*position.x;
        float life=fract(t/dt+position.y+modelMatrix[3].x);
        float a=position.z*39.2;
        float h=(.62+blaze()*3.6)*life*(.61+.39*position.z);
        vec2 shift=vec2(sin(a),cos(a))*(.081+.466*position.x);
        shift+=life*vec2(.6+.31*sin(7.9*life+a),.28*cos(11.*life+a));
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(shift.x,1.22+h,shift.y,1.);
        gl_Position=clip;
        gl_PointSize=clamp(res.y*.028*projectionMatrix[1][1]/max(.1,clip.w),1.5,10.);
        intensity=ignition()*(1.-life)*step(life*dt,t)*(.64+.42*sin(t*18.4+a));
      }
    `,
    fragmentShader:`
      varying float intensity;
      void main(){
        vec2 d=gl_PointCoord-.5;
        gl_FragColor=vec4(vec3(9.2,2.57,.26)*exp(-17.*dot(d,d))*intensity,1.);
      }
    `
  }))
  body.add(flame,pool,embers)
  for(const s of [-1,1]) {
    const item=body.clone()
    item.position.set(4.3*s,2.4,8.3)
    group.add(item)
  }
  return group
}

const heat=`
    uniform float clock;
    uniform sampler2D grain;
    float ignition(){return smoothstep(105.48,106.39,clock);}
    float blaze(){return smoothstep(105.57,108.6,clock);}
    float flicker(float t){return .96+.08*sin(12.8*t)+.076*sin(17.2*t+.6)+.04*sin(t*27.7);}
  `

export function fireVolume(U){
  const additive={uniforms:{clock:U.clock,grain:U.tex},transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}
  // A bounded, emissive volume. Advect two scales of turbulence upwards in
  // the flame. Integrating in object space keeps the shape from every angle.
  const flame=new T.Mesh(new T.BoxGeometry(2.62,3.37,2.62).translate(0,1.685,0),new T.ShaderMaterial({
    ...additive,
    vertexShader:`
      varying vec3 entry,ray;
      varying float phase;
      uniform float clock;
      void main(){
        entry=position;
        phase=modelMatrix[3].x*.19;
        vec4 w=modelMatrix*vec4(position,1.);
        ray=w.xyz-cameraPosition;
        gl_Position=clock<105.48?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w;
      }
    `,
    fragmentShader:heat+`
      varying vec3 entry,ray;
      varying float phase;
      void main(){
        vec3 rd=normalize(ray);
        vec3 corner=vec3(1.31)*sign(rd);
        corner.y=rd.y>0.?3.37:0.;
        vec3 travel=(corner-entry)/(rd+vec3(1.e-6));
        float stepSize=min(min(travel.x,travel.y),travel.z)/26.;
        float t=clock+phase;
        float rise=blaze(), lit=ignition();
        float height=(.342+rise*2.34)*(.97+.077*sin(t*6.9)+.05*sin(t*9.41));
        vec3 emission=vec3(0.);
        for(int i=0;i<26;i++){
          vec3 q=entry+rd*(float(i)+.5)*stepSize;
          float h=q.y/height;
          if(h>1.27)continue;
          q.x-=h*(.29+.124*sin(9.*h-4.2*t));
          q.z-=h*.131*sin(5.*h-3.77*t);
          vec2 curl=texture2D(grain,vec2(q.z+q.x*.63,q.y-t*1.48)*.153).ra-.5;
          q.xz+=curl*(.19+.78*h);
          vec2 uv=vec2(q.x-.53*q.z,q.y+.23*q.z-t*1.79);
          vec2 turbulence=texture2D(grain,uv*.28+curl*.12).ra-.5;
          float tips=texture2D(grain,(q.zx+vec2(q.y,-.68*q.y)+vec2(-1.,.72)*t*1.87)*.41).r-.5;
          float radius=length(q.xz);
          float field=.52-.45*h-.096*h*h-radius+.64*turbulence.x+.26*tips+.22*curl.y;
          float fire=smoothstep(-.08,.115,field);
          float core=smoothstep(.02,.38,field)*(.99-.63*h);
          float edge=exp(-3.85*radius-2.64*h);
          vec3 c=vec3(5.3,.36,.012)*fire+vec3(7.13,4.35,.57)*core;
          c+=vec3(1.28,.184,.016)*edge;
          emission+=max(c,vec3(0.))*stepSize;
        }
        gl_FragColor=vec4(emission*lit*flicker(t)*1.52,1.);
      }
    `
  }))
  return flame
}
