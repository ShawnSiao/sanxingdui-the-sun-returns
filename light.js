import {objectTitles} from './insights.js'
import {subtitlePass} from './subtitles.js'
import {inscription} from './signature.js'
import * as T from 'three'
import {V,texture} from './metal.js'
export const sat=x=>Math.min(1,Math.max(0,x))
export const smooth=x=>sat(x)**2*(3-2*sat(x))
import {surfaces} from './finish.js'
export function studio(canvas,assets){
  const gl=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap
  const hdr=gl.extensions.has('EXT_color_buffer_float')
  const rt=new T.WebGLRenderTarget(2,2,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType),samples:Math.min(2,gl.capabilities.maxSamples)})
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.12,4800)
  const U={credits:{value:inscription()},creditFade:{value:0},district:{value:null},weathering:{value:.592},samplePhase:{value:0},portrait:{value:0}}
  for(let [k,value] of Object.entries({tex:texture(),clock:0,sun:V(),night:0,late:0,far:4800,near:.12,sunUV:new T.Vector2(),res:new T.Vector2(),inv:cam.projectionMatrixInverse,world:cam.matrixWorld,fade:1,exposure:1,focus:900,dof:0,bloom:.15,sea:0})){U[k]={value}}
  const M=surfaces(U,assets)
  const light=new T.DirectionalLight(0xffdeb2,3.2),amb=new T.HemisphereLight(0xc8ddff,0xdca974,1.1)
  light.castShadow=true;light.shadow.mapSize.set(3072,3072);light.shadow.normalBias=.024;light.shadow.bias=-.00025
  const bounce=new T.PointLight(0xffdeb0,4.7,8.5,2)
  const edgeLight=new T.PointLight(0xc2ebfc,4.2,9,2)
  scene.add(light,light.target,amb,bounce,edgeLight)
  const probe=assets.kloofendal_misty_morning_1k
  scene.environment=probe
  U.clear={value:assets.qwantani_morning_puresky_2k}
  U.evening={value:assets.qwantani_dusk_2_puresky_2k}
  const sphere=new T.Mesh(new T.SphereGeometry(3580,48,28),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 dir;uniform vec3 sun;uniform float clock,late,night;uniform sampler2D tex,clear,evening;
      void main(){
        vec3 rd=normalize(dir);
        float y=max(rd.y,0.),d=max(0.,dot(sun,rd));
        float ang=atan(rd.z,rd.x)-atan(sun.z,sun.x);
        float v=asin(clamp(rd.y,-1.,1.))*.31831+.5;
        vec3 noon=texture2D(clear,vec2(.6001+ang*.15915,clamp(v*.97+.021,.503,.99))).rgb;
        vec3 low=texture2D(evening,vec2(.61+ang*.15915,clamp(.515+(v-.5)*.88,.502,.985))).rgb;
        vec3 col=mix(min(noon,vec3(3.4))*vec3(.71,.8,.84),low*vec3(.83,.735,.54),late);
        col*=.77+pow(d,4.)*.47;
        vec3 horizon=mix(vec3(1.02,1.066,.998),vec3(.85,.474,.241),late);
        col=mix(col,horizon,.81*exp(-y*4.9));
        float clouds=texture2D(tex,rd.xz*.29/(y+.28)).r;
        col*=.82+.37*clouds;
        col=mix(col,vec3(.024,.057,.137)+vec3(.253,.096,.043)*exp(-abs(y)*14.),night*.98);
        col+=(1.-night)*vec3(1.,.61,.23)*(pow(d,9.)*.63+pow(d,81.)*.85+pow(d,580.)*1.68+18.*smoothstep(.99956,.99973,d));
        gl_FragColor=vec4(col,1.);
      }`}))
  sphere.renderOrder=-99;sphere.frustumCulled=false;scene.add(sphere)
  U.occluders={value:null}
  U.beamMatrix={value:light.shadow.matrix}
  const post=new T.Scene(),flat=new T.Camera()
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{...U,diff:{value:rt.texture},dep:{value:rt.depthTexture}},
    depthTest:false,depthWrite:false,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`
    varying vec2 u;
    uniform sampler2D diff,dep,tex,occluders,credits;
    uniform float creditFade,samplePhase,portrait;
    uniform mat4 beamMatrix;
    uniform float far,near,clock,late,night,fade,exposure,focus,dof,bloom;
    uniform mat4 inv,world;
    uniform vec2 res,sunUV;
    uniform vec3 sun;
    float zAt(vec2 p){return (near*far)/(far-texture2D(dep,p).r*(far-near));}
    float sat(float x){return clamp(x,0.,1.);}
    vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){
      vec2 px=1./res;
      float v=fract(52.982*fract(dot(floor(u*res),vec2(.06711,.005838))+floor(clock*24.)*.1327+samplePhase));
      float z=zAt(u);
      vec4 a=inv*vec4(u*2.-1.,.1,1.);
      vec3 ray=(world*vec4(a.xyz/-a.z,0.)).xyz;
      vec3 pos=world[3].xyz+ray*z;
      float dist=length(ray)*z;
      // A trace of refraction in the column of hot air above the crucible.
      vec2 sampleUV=u;
      if(length(world[3].xz-vec2(86.,-249.))<10.){
        vec3 flame=vec3(86.82,1.2,-250.12);
        float w=dot(flame-world[3].xyz,ray)/dot(ray,ray);
        vec3 hot=world[3].xyz+w*ray-flame;
        float phase=smoothstep(.2,1.1,hot.y)*(1.-smoothstep(1.5,4.2,hot.y));
        float bend=phase*(1.-smoothstep(.22,.86,length(hot.xz)))*smoothstep(.0,.25,z-w);
        sampleUV+=bend*.0027*(texture2D(tex,u*vec2(.32,.19)+vec2(0.,-clock*.32)).ra-.5);
      }
      vec3 col=texture2D(diff,sampleUV).rgb;
      float coc=sat(abs(z-focus)/max(.03,z)*dof*1.47);
      // Derive a receiver tangent plane in metres. Unlike a depth-only
      // edge filter a broad, tilted roof does not shadow itself.
      vec3 dx=world[0].xyz*2.*inv[0].x;
      vec3 dy=world[1].xyz*2.*inv[1].y;
      vec3 grad=cross(dFdx(pos),dFdy(pos));
      vec3 n=grad*inversesqrt(max(1.e-24,dot(grad,grad)));
      float ao=0.,skyLoss=0.;
      vec3 indirect=vec3(0.);
      float radius=min(2.85,z*.085)*mix(1.,.45,portrait);
      vec3 accum=vec3(0.),blur=col;float hits=1.;
      vec2 dv=vec2(cos(v*6.283),sin(v*6.283));
      for(int k=0;k<14;k++){
        dv=mat2(-.7374,.6755,-.6755,-.7374)*dv;
        float j=float(k)/14.,r=.84+j*j*19.;
        vec2 offset=dv*r*res.y*px/900.;
        float zm=zAt(u+offset);
        float f=(z-zm)/z, b=(z-zAt(u-offset))/z;
        float tol=r*.00065;
        ao+=max(0.,smoothstep(.0,tol,f)+smoothstep(.0,tol,b)-1.)*.6;
        ao+=smoothstep(tol,tol*2.2,max(f,b))*.54*(1.-smoothstep(.046,.11,max(f,b)));
        vec3 sampleColor=texture2D(diff,u+offset*1.23).rgb;
        accum+=max(vec3(0.),sampleColor-vec3(.95))/(1.+j*1.4);
        // Nearby geometry occludes sky and returns a little of its colour.
        vec3 sep=ray*(zm-z)+(dx*offset.x+dy*offset.y)*zm;
        float r2=max(1.e-13,dot(sep,sep));
        float form=max(0.,dot(n,sep)*inversesqrt(r2)-.115);
        form*=max(0.,1.-r2/(radius*radius));
        skyLoss+=form;
        indirect+=min(sampleColor,vec3(.75))*form;
        if(coc>.025){
          vec2 q=sampleUV+dv*sqrt(j)*res.y*px*.0106*coc;
          float mixIn=smoothstep(.27,.92,zAt(q)/z);
          blur+=mixIn*texture2D(diff,q).rgb;hits+=mixIn;
        }
      }
      // Densify the aperture on a tight lens. Reject nearer silhouettes
      // before gathering out-of-focus eaves or distant procession lights.
      if(coc>.13&&portrait>.5){
        for(int i=0;i<24;i++){
          dv=mat2(-.7374,.6755,-.6755,-.7374)*dv;
          vec2 q=sampleUV+dv*sqrt((float(i)+v)/24.)*res.y*px*.0127*coc;
          float weight=smoothstep(.47,.94,zAt(q)/z);
          blur+=weight*texture2D(diff,q).rgb;
          hits+=weight;
        }
      }
      col=mix(col,blur/hits,smoothstep(0.,.25,coc));
      float contact=(1.-smoothstep(.04,.51,coc))*(1.-smoothstep(270.,860.,z));
      vec3 local=1.-exp(-7.1*col);
      col*=exp(-min(5.,skyLoss)*vec3(.094,.106,.116)*contact);
      col+=local*indirect*.031*contact;
      // Keep contact creases warm. Prevent the charcoal outline that appears
      // when a convex form touches the edge of a blurred background.
      col*=exp(-ao*vec3(.074,.092,.104)*(1.-.86*smoothstep(.04,.46,coc)));
      col+=accum*(bloom/14.);
      // Integrate sun penetration through the posts, eaves, people and trees.
      vec3 dir=normalize(ray);
      float d=max(0.,dot(dir,sun));
      float travel=min(dist,52.);
      vec3 fromSun=(beamMatrix*vec4(world[3].xyz,1.)).xyz;
      vec3 stepSun=(beamMatrix*vec4(dir*travel/13.,0.)).xyz;
      vec3 pt=fromSun+stepSun*v;
      float beam=0.;
      if(world[3].y<32.&&night<.93)for(int i=0;i<13;i++){
        vec4 shadow=texture2D(occluders,pt.xy);
        float blocker=dot(shadow,vec4(.99609375,.00389099121,.0000151992,.0000000596));
        vec3 delta=abs(pt-.5);
        beam+=step(pt.z-.0002,blocker)*(1.-smoothstep(.41,.501,max(delta.x,delta.y)));
        pt+=stepSun;
      }
      vec3 shaft=mix(vec3(1.,.745,.452),vec3(1.,.548,.211),late);
      col+=beam*shaft*travel*.000121*(.44+pow(d,4.)*1.82)*(1.-night);
      float h=texture2D(tex,pos.xz*.00071+clock*.00018).r;
      float fil=texture2D(tex,pos.xz*vec2(.003,.0014)+clock*.00041).a;
      float fog=1.-exp(-pow(dist*.000696,1.5));
      float banks=exp(-abs(pos.y-7.)*.047)*smoothstep(42.,280.,dist);
      float low=clamp((h-.325)*.34+(fil-.5)*.24,0.,.505)*banks;
      fog+=low+.092*(1.-exp(-dist*.029));
      vec3 haze=mix(vec3(.251,.343,.38),vec3(.542,.293,.148),late);
      float highlight=pow(d,6.)*(1.-night);
      haze=mix(haze,vec3(.015,.041,.074),night)+vec3(.89,.517,.22)*highlight;
      if(dist<3275.){
        float ridge=exp(-max(0.,pos.y-28.)*.0014);
        float air=clamp(fog,0.,.976)*mix(1.,.53+.47*ridge,smoothstep(710.,1710.,dist));
        float deep=smoothstep(840.,2550.,dist);
        vec3 farTint=mix(vec3(.659,.734,.736),vec3(.92,.493,.21),late);
        farTint=mix(farTint,vec3(.027,.061,.094),night);
        col=mix(col,mix(haze,farTint,deep*.76),air);
        col+=haze*.346*low;
        // Backlit pockets of humid air over the Mamu valley. Integrate at
        // world-space positions so nearby trees pass in front of the mist.
        if(dist>32.&&night<.94){
          float mass=0., reach=min(dist,990.);
          for(int j=0;j<7;j++){
            float along=reach*(float(j)+.5)/7.;
            vec3 p=world[3].xyz+along*dir;
            vec2 uv=p.xz*vec2(.00134,.00214)-clock*vec2(.00068,.00014);
            float density=smoothstep(.31,.72,texture2D(tex,uv).r*.71+texture2D(tex,uv*3.5).a*.29);
            float depth=abs(p.y-6.9-4.1*density);
            mass+=density*exp(-.071*depth);
          }
          float vapour=1.-exp(-mass*reach*.000239);
          col=mix(col,mix(haze,shaft,.18+.47*highlight),vapour*(1.-night)*(.32+.68*(1.-smoothstep(6.,34.,clock))));
        }
      }
      vec2 sunDistance=(sunUV-u)*vec2(res.x/res.y,1.);
      float halo=exp(-length(sunDistance)*4.);
      float fireball=smoothstep(101.99,102.,clock)*(1.-smoothstep(105.,107.,clock));
      float alignment=1.-smoothstep(.0,.39,abs(clock-103.82));
      col+=vec3(1.,.73,.31)*alignment*fireball*(pow(halo,12.)*1.36+exp(-abs(sunDistance.y)*221.)*halo*.72);
      col+=vec3(1.,.56,.18)*(halo*.155+fireball*(pow(halo,3.)*.86+exp(-abs(sunDistance.y)*144.)*halo*.41))*(1.-night);
      // Highlight rolloff at the furnace, water and burnished metal.
      float high=max(max(col.r,col.g),col.b);
      float shoulder=smoothstep(.89,5.7,high);
      col=mix(col,vec3(dot(col,vec3(.31,.58,.11))),.085*shoulder);
      float edge=dot(u-.5,u-.5);
      col*=1.-edge*.534;
      col=film(max(vec3(0.),col*exposure-.0035));
      col=pow(col,vec3(.473,.479,.49));
      col=vec3(.016,.024,.032)+col*.957;
      // Silver shadows, warmer sun, a restrained response to reds in linen and skin.
      float luminance=dot(col,vec3(.2126,.7152,.0722));
      col=mix(vec3(luminance),col,.75+.064*late);
      col+=vec3(.023,.008,-.011)*smoothstep(.46,.96,luminance)*(1.-night);
      col+=vec3(-.011,.001,.009)*(1.-smoothstep(.13,.52,luminance))*(1.-night);
      col+=vec3(.006,.019,.026)*(1.-smoothstep(.1,.55,col.r));
      col=clamp((col-.4)*1.055+.4,0.,1.);
      col+=.016*(v-.5);
      if(creditFade>0.){
        vec2 coord=(u-vec2(.5,.574))*vec2(res.x/res.y,2.6666667)/(.764+.018*creditFade)+.5;
        col*=1.-creditFade*.35;
        if(min(coord.x,coord.y)>0.&&max(coord.x,coord.y)<1.){
          vec4 ink=texture2D(credits,coord);
          col=mix(col,ink.rgb,ink.a*creditFade);
        }
      }
      gl_FragColor=vec4(col*fade,1.);
    }`
  }))
  plane.frustumCulled=false;post.add(plane)
  function resize(w,h){gl.setSize(w,h,false);rt.setSize(w,h);cam.aspect=w/h;U.res.value.set(w,h)}
  // Three shutter samples share the same timeline, with subpixel projection offsets.
  // Reprojecting the entire 3D scene preserves parallax and moving silhouettes.
  const scratch=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false}))
  const mixStage=new T.Scene()
  const mixMat=new T.ShaderMaterial({
    uniforms:{sampleA:{value:scratch[0].texture},sampleB:{value:scratch[1].texture},sampleC:{value:null}},
    vertexShader:'varying vec2 pixels; void main(){pixels=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 pixels;uniform sampler2D sampleA,sampleB,sampleC;
      void main(){
        vec3 a=texture2D(sampleA,pixels).rgb,b=texture2D(sampleB,pixels).rgb,c=texture2D(sampleC,pixels).rgb;
        gl_FragColor=vec4(sqrt((a*a+b*b+c*c)/3.),1.);
      }`
  })
  const sampleC=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  mixMat.uniforms.sampleC.value=sampleC.texture
  scratch.push(sampleC)
  const mixPlane=new T.Mesh(plane.geometry,mixMat)
  mixPlane.frustumCulled=false;mixStage.add(mixPlane)
  const jitter=[[.314,.12],[-.21,.246],[-.104,-.366]]
  function paint(t,c,step=-1){
    let {pos,aim,fov,roll=0,span=42,center=aim,focus=pos.distanceTo(aim),dof=0,ev=1}=c
    U.samplePhase.value=step<0?0:step*.416
    const close=focus<1.54&&((t>=35&&t<37)||(t>=63.5&&t<66))
    U.portrait.value=close?1:0
    U.creditFade.value=c.visiting?0:smooth((t-123.48)/1.49)
    U.weathering.value=c.weathering??.592
    cam.position.copy(pos);cam.up.set(0,1,0);cam.lookAt(aim);cam.rotateZ(roll)
    cam.fov=fov;cam.near=Math.max(.028,Math.min(2,focus*.005));cam.updateProjectionMatrix();cam.updateMatrixWorld()
    if(step>=0){
      const sz=U.res.value
      scratch[step].setSize(sz.x,sz.y)
      // Sample three physical pupil positions for foreground silhouettes.
      // An off-axis frustum at each sample keeps the plane of focus fixed.
      // The wider defocused disk is integrated in the depth-aware pass.
      if(dof>0&&focus<14){
        const m=cam.projectionMatrix.elements
        const aperture=Math.min(.0038,.0049*dof*focus/m[5])
        const x=aperture*jitter[step][0],y=aperture*jitter[step][1]
        cam.translateX(x);cam.translateY(y);cam.updateMatrixWorld()
        m[8]-=m[0]*x/focus;m[9]-=m[5]*y/focus
      }
      cam.projectionMatrix.elements[8]+=2*jitter[step][0]/sz.x
      cam.projectionMatrix.elements[9]+=2*jitter[step][1]/sz.y
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    }
    const late=smooth((t-48)/56),night=smooth((t-106.64)/14.3)
    const dawn=1-smooth((t-4)/14)
    let solar=smooth((t-96)/6)
    let sun=U.sun.value.set(-.81+.66*solar,.415+.144*Math.sin((t-8)*.046)-.181*late+.22*night-.173*dawn,.18-.62*dawn+.81*solar).normalize()
    const s=sun.clone().multiplyScalar(2000).add(pos).project(cam)
    U.sunUV.value.set(.5+s.x*.5,.5+s.y*.5);if(s.z>1)U.sunUV.value.set(8,8)
    U.clock.value=t;U.near.value=cam.near;U.night.value=night;U.late.value=late;U.dof.value=dof;U.focus.value=focus
    U.exposure.value=ev*(.846+.064*late+.64*night);U.fade.value=1-smooth((t-126.4)/1.6);U.bloom.value=.31+night*.53
    // Pools of warm bounce from outside the eaves, with cool open sky at the rear.
    const indoor=t>=25&&t<32,atelier=t>=32&&t<37
    if(indoor){
      bounce.position.set(-69.54,5.71,-259.86)
      edgeLight.position.set(-66.3,5.39,-262.4)
    }else if(atelier){
      bounce.position.set(67.21,1.76,-247.12)
      edgeLight.position.set(65,2.96,-250)
    }else{
      bounce.position.set(-2.8,5.65,6.91)
      edgeLight.position.set(1.7,5.51,1.47)
    }
    bounce.intensity=indoor?3.2:atelier?3.04:4.58+night*3.
    edgeLight.intensity=indoor?2.39:atelier?3.7:3.95
    sphere.position.copy(pos)
    light.position.copy(center).addScaledVector(sun,span*1.7+40);light.target.position.copy(center)
    light.color.set(0xffe5c5).lerp(new T.Color(0xffbf7e),late).lerp(new T.Color(0x9fb8ed),night)
    light.intensity=(4.25+.23*late)*(1-.87*night)
    amb.color.set(0xbfddff).lerp(new T.Color(0xb9b6df),late).lerp(new T.Color(0x6992d9),night)
    amb.groundColor.set(0xe4b495).lerp(new T.Color(0x735446),night)
    const human=(t>=32&&t<37)||(t>=56&&t<61)
    amb.intensity=.519-.047*late-.13*night-(human?.083:0)
    scene.environmentIntensity=.295-.24*night
    if(human){
      bounce.intensity=atelier?4.94:3.71
      edgeLight.intensity=atelier?7.9:6.27
    }
    // In the shelter, bounced sunlight grazes the gaze rather than
    // washing both cheeks. Keep the rim from the open side of the shed.
    if(close){
      light.intensity*=atelier?.61:.37
      amb.intensity=.334
      if(atelier){
        bounce.position.set(67.3,1.22,-247.23)
        edgeLight.position.set(68.76,1.52,-249.05)
        bounce.intensity=4.42;edgeLight.intensity=5.21
      }else{
        bounce.position.set(.54,4.73,5.35)
        edgeLight.position.set(2.37,4.42,7.15)
        bounce.intensity=6.31;edgeLight.intensity=4.77
      }
      U.bloom.value=.225
    }
    const court=Math.hypot(pos.x-86,pos.z+249)<14
    bounce.color.setHex(court?0xff8c42:0xffdeb0)
    edgeLight.color.setHex(court?0xffb560:0xc2ebfc)
    if(court){
      bounce.position.set(86.88,1.24,-249.04)
      edgeLight.position.set(85.49,2.34,-247.82)
      bounce.intensity=.79+smooth((t-39.52)/.56)*2.3+.16*Math.sin(28*t)
      edgeLight.intensity=9.3+.78*Math.sin(t*23)+.74*Math.sin(t*10)
      U.bloom.value=.49
    }
    let sh=light.shadow.camera
    sh.left=sh.bottom=-span;sh.top=sh.right=span;sh.near=.7;sh.far=span*3.8+130;sh.updateProjectionMatrix()
    light.shadow.normalBias=Math.min(.29,.0012+span*.00038)
    light.shadow.bias=-.000046-.00015*smooth((span-9)/64)
    gl.setRenderTarget(rt);gl.render(scene,cam)
    U.occluders.value=light.shadow.map.texture
    gl.setRenderTarget(step<0?null:scratch[step]);gl.render(post,flat)
    if(step===2){gl.setRenderTarget(null);gl.render(mixStage,flat)}
  }
  return {scene,U,cam,M,paint,resize,writeText:subtitlePass(gl),titleAt:objectTitles(gl,document.getElementById('objectTitle'))}
}
