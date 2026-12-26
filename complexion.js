import * as T from 'three'

// A 48 mm skin patch in rest coordinates, about 0.09 mm per texel.
// The channels encode pore relief, pigment, fine folds and hair follicles.
// All strokes wrap at the edges. One atlas is shared by the entire cast.
function microAtlas(){
  let state=309176
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const N=512,buf=new Uint8ClampedArray(N*N*4)
  const {sin,cos,exp,floor,PI}=Math
  for(let i=0;i<buf.length;i+=4){
    buf[i]=133+31*(rand()-.5)
    buf[i+1]=136+21*(rand()-.5)
    buf[i+2]=123+27*(rand()-.5)
    buf[i+3]=0
  }
  const address=(x,y)=>((floor(y)&511)*N+(floor(x)&511))*4
  for(let i=0;i<7130;i++){
    const x=rand()*N,y=rand()*N,rotation=rand()*PI
    const c=cos(rotation),s=sin(rotation)
    const w=.59+rand()**2*1.08,h=w*(.6+.73*rand())
    const strength=44+98*rand(),follicle=rand()>.89
    for(let v=-4;v<=4;v++)for(let u=-4;u<=4;u++){
      const a=(u*c+v*s)/w,b=(v*c-u*s)/h,r=a*a+b*b
      const hollow=exp(-r),rim=exp(-.37*r)
      const k=address(x+u,y+v)
      buf[k]+=strength*(.71*rim-1.61*hollow)
      buf[k+1]-=strength*(.34*rim+.084*hollow)
      if(follicle)buf[k+3]+=241*rim
    }
  }
  for(let i=0;i<360;i++){
    let x=rand()*N,y=rand()*N,angle=(rand()>.39?.36:2.73)+.63*(rand()-.5)
    const length=11+56*rand(),a=15+48*rand()
    for(let j=0;j<length;j++){
      const k=address(x,y)
      buf[k+2]-=a*sin(PI*j/length)
      buf[address(x,y+1)+2]+=.52*a*sin(PI*j/length)
      x+=cos(angle);y+=sin(angle);angle+=.23*(rand()-.5)
    }
  }
  const tex=new T.DataTexture(new Uint8Array(buf.buffer),N,N)
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}

const rig=`
  uniform vec4 faceCue;
  varying vec3 portraitRay;
`
const moveFace=`
  vec3 faceLocal=position*1000.;
  vec2 faceD=vec2(abs(faceLocal.x),faceLocal.y);
  vec3 eyeRay=-(modelViewMatrix*vec4(position,1.)).xyz;
  portraitRay=normalize(eyeRay*mat3(modelViewMatrix));
  if(fibre>0.5&&fibre<4.5&&faceLocal.z>28.){
    // Use the same deformation for the brow, its hair, and the skin
    // immediately below it. Keep the corners of the lips welded.
    vec2 browP=(faceD-vec2(21.,113.))/vec2(19.,9.);
    vec2 cheekP=(faceD-vec2(36.,83.))/vec2(16.,14.);
    float glabella=exp(-dot(browP,browP))*faceCue.z;
    float cheekLift=exp(-dot(cheekP,cheekP))*faceCue.z;
    float mouth=exp(-pow(faceD.x/21.,2.))*smoothstep(29.,37.,faceD.y)*(1.-smoothstep(46.,55.,faceD.y));
    float lids=exp(-pow(abs(faceD.x-30.)/12.,2.))*(1.-smoothstep(4.,11.,abs(faceD.y-101.)));
    transformed.y+=.001*faceCue.y*lids*(.17+.39*smoothstep(97.,103.,faceD.y));
    float chin=(1.-smoothstep(32.,47.,faceD.y))*(1.-smoothstep(26.,49.,faceD.x));
    transformed.y+=.001*(-.93*glabella+.51*cheekLift+.84*chin*faceCue.w);
    transformed.x-=(.00042*glabella+.0005*faceCue.w*mouth)*sign(position.x);
    transformed.z+=.00048*(cheekLift+glabella+mouth*faceCue.w);
  }
`
const functions=`
  uniform sampler2D complexion;
  uniform vec2 pigmentOffset;
  float faceSpot(vec2 xy, vec2 at, vec2 radii){
    vec2 d=(xy-at)/radii;
    return exp(-dot(d,d));
  }
  float softDisc(float distanceMM,float radius,float width){
    return 1.-smoothstep(radius-width,radius+width,distanceMM);
  }
`
const surface=`
  vec3 mm=garmentP*1000.;
  vec2 sideP=vec2(abs(mm.x),mm.y);
  float anterior=smoothstep(28.,70.,mm.z);
  float skinFace=dermis*anterior;
  float noseZone=faceSpot(sideP,vec2(4.,78.),vec2(13.,23.));
  float upperCheek=faceSpot(sideP,vec2(32.,78.),vec2(25.,17.));
  float underEye=faceSpot(sideP,vec2(32.,94.),vec2(20.,6.));
  float lipsArea=faceSpot(sideP,vec2(1.,40.),vec2(21.,5.));
  float whiskers=faceSpot(sideP,vec2(22.,21.),vec2(37.,17.));
  float oilZone=skinFace*(.86*noseZone+.49*upperCheek+.61*lipsArea+.27*underEye);
  vec2 poreUV=(mm.xy+vec2(.36,-.29)*mm.z)*.02083;
  vec4 micro=texture2D(complexion,poreUV+marks.rg*.046);
  vec4 mottling=texture2D(complexion,mat2(.61,.27,-.27,.61)*poreUV+marks.rg*.018);
  float relief=.83*micro.r+.3*mottling.r+.28*micro.b-.707;
  float poresDark=(.67*micro.g+.43*mottling.g-.574);
  float follicles=micro.a*(.71*whiskers+.14*upperCheek);
  // Sun-exposed pigment follows the zygomatic arch across the nose.
  // A larger, offset copy breaks up the finer follicle field.
  vec4 melanin=texture2D(complexion,.17*poreUV-.019*marks.gr+pigmentOffset);
  float exposureZone=upperCheek+.51*noseZone+.56*faceSpot(sideP,vec2(58.,99.),vec2(19.,28.));
  float lentigo=smoothstep(.27,.79,melanin.a)*exposureZone;
  float warmth=skinFace*(.39*marks.r+.22*marks.g+.16*(melanin.g-.5));
  diffuseColor.rgb*=1.+warmth*vec3(.46,1.03,1.36)
    -skinFace*vec3(.21,.27,.29)*lentigo;
  hbump-=.000054*skinFace*lentigo;
  hbump+=dermis*(.000123*relief-.000051*follicles);
  vec3 pigment=vec3(1.)+vec3(.32,.42,.53)*poresDark+vec3(.12,.17,.21)*(micro.b-.5)
      -vec3(.48,.51,.53)*follicles-.13*marks.a;
  // Gouges and irregular stamping on the beaten-metal ornament.
  float tarnish=brass*(.22*marks.r+.21*marks.g+.23*marks.a+.13*mottling.a);
  diffuseColor.rgb*=1.-vec3(1.31,1.08,.72)*tarnish;
  hbump+=brass*(.00019*marks.r+.00013*mottling.r-.000054*micro.a);
  // The folds are evaluated in rest space, in the same frame as the
  // sculpted creases. Raised edges and the trough both affect normals.
  vec2 p=sideP+vec2(marks.r,mottling.g-.51)*.68;
  float forehead=faceSpot(p,vec2(14.,130.7-1.67*sin(.121*mm.x)),vec2(28.,.48))
    +.72*faceSpot(p,vec2(16.,136.6-1.71*sin(.126*mm.x)),vec2(24.,.43));
  float browFold=faceSpot(p,vec2(5.2+.15*(p.y-115.),118.),vec2(.61,8.2));
  float orbitFold=faceSpot(p,vec2(36.,91.18-.026*(p.x-32.)*(32.-p.x)),vec2(13.,.57));
  float smileFold=faceSpot(p,vec2(19.9+.51*(65.-p.y),50.),vec2(.77,13.));
  float feather=faceSpot(p,vec2(50.,99.-.34*(p.x-46.)),vec2(8.,.41))
    +.84*faceSpot(p,vec2(52.,100.5-.1*(p.x-46.)),vec2(8.,.52));
  float folds=skinFace*(.79*forehead+.84*orbitFold+.52*feather+
    .75*smileFold+(.73+.28*faceCue.z)*browFold);
  hbump-=.000112*folds;
  diffuseColor.rgb*=1.-vec3(.13,.161,.18)*folds;
  float sweat=pow(max(0.,mottling.a*.9+micro.a*.3),3.)*oilZone;
  diffuseColor.rgb*=1.+(pigment-1.)*dermis;
  diffuseColor.rgb*=1.+skinFace*(upperCheek*vec3(.019,-.003,-.013)
    -underEye*vec3(.12,.16,.11)+noseZone*vec3(.041,-.013,-.022));
  // On the corneal patch, vertex colour carries the two lid coordinates
  // and the vertical distance to the resting pupil, not a painted iris.
  float glint=0.;
  if(eyeWet>.5){
    vec2 lid=vColor.rg;
    float signX=sign(mm.x);
    vec2 pos=vec2((lid.x-.487)*27.9*signX,(vColor.b-.5)*18.);
    vec2 centre=faceCue.xy;
    // The upper lid follows the iris down; the lower rim moves less.
    centre.y*=.72;
    vec2 eyeP=pos-centre+vec2(.72,.62)*portraitRay.xy;
    float ecc=length(eyeP);
    float border=clamp(.53*fwidth(ecc),.036,.41);
    float angle=atan(eyeP.y,eyeP.x+.0001);
    float rays=sin(angle*54.+.81*ecc+.5*sin(9.*angle));
    rays+=.64*sin(91.*angle-.77*ecc)+.49*sin(129.*angle+.54*ecc);
    float lamella=1.-smoothstep(.22,.81,fwidth(ecc));
    vec3 iris=mix(vec3(.016,.009,.005),vec3(.061,.031,.014),.48+.27*rays*lamella);
    iris*=.83+.32*(1.-smoothstep(-3.,3.,eyeP.y));
    iris*=1.-.71*smoothstep(4.7,5.54,ecc);
    iris=mix(iris,vec3(.003,.0018,.0013),softDisc(ecc,2.22+.076*sin(6.*angle),border));
    float red=faceSpot(lid,vec2(.051,.41),vec2(.098,.46));
    float corners=sin(3.14159*lid.x);
    float edge=(.31+.69*corners)*(.59+.41*smoothstep(0.,.18,lid.y))
      *(1.-.58*smoothstep(.5,1.,lid.y));
    vec3 sclera=mix(vec3(.191,.174,.149),vec3(.27,.084,.054),red);
    sclera*=1.-.098*pow(abs(sin(34.*lid.y+1.61*sin(11.*lid.x)+2.*lid.x)),14.)*(1.-corners);
    diffuseColor.rgb=mix(sclera,iris,softDisc(ecc,5.89,border+.12))*edge;
    // A small soft window reflection follows the observer across both
    // corneas together. The lower meniscus catches a narrow line of light.
    vec2 spec=eyeP-portraitRay.xy*3.8-vec2(-1.28,1.69);
    float reflection=faceSpot(spec,vec2(0.),vec2(.56,.47))+.24*faceSpot(spec,vec2(.71,-.26),vec2(.33,.21));
    float wet=faceSpot(lid,vec2(.43,.045),vec2(.24,.036));
    glint=reflection*.64+wet*.061;
  }
`
const scatter=`
  float ear=dermis*(1.-anterior)*smoothstep(65.,76.,abs(mm.x));
  vec3 transmitted=vec3(.32,.24,.19)*ear+vec3(.13,.119,.092)*skinFace;
  reflectedLight.indirectDiffuse*=1.+transmitted*(wrapLight+.62*contour);
  reflectedLight.directDiffuse*=1.+skinFace*wrapLight*vec3(.019,-.012,-.018);
  reflectedLight.indirectSpecular*=1.+.21*oilZone+1.44*sweat;
  reflectedLight.directSpecular*=1.+.13*oilZone+1.74*sweat;
  reflectedLight.directSpecular*=1.-.91*eyeWet-.62*ear;
  reflectedLight.indirectSpecular*=1.-.83*eyeWet-.69*ear;
  if(eyeWet>.5){
    float illumination=length(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse);
    reflectedLight.indirectSpecular+=glint*vec3(.94,.92,.87)*min(1.,.29+illumination*21.);
  }
`

let atlas
export function faceMaterial(base,seed=0){
  if(!atlas)atlas=microAtlas()
  const face=base.clone()
  face.name='面部、角膜与虹膜'
  const cues=face.userData.cues=new T.Vector4()
  face.customProgramCacheKey=()=>'shu-portrait-7'
  face.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer)
    shader.uniforms.complexion={value:atlas}
    shader.uniforms.pigmentOffset={value:new T.Vector2(Math.sin(seed*.541),Math.sin(seed*4.643))}
    shader.uniforms.faceCue={value:cues}
    shader.vertexShader=rig+shader.vertexShader.replace('#include <morphtarget_vertex>',
      '#include <morphtarget_vertex>\n'+moveFace)
    shader.fragmentShader=rig+functions+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',surface+'\n'+
        'roughnessFactor=clamp(roughnessFactor+.13*dermis*(1.-anterior)+.21*tarnish+.17*brass*marks.g-.084*oilZone-.164*sweat+.092*(micro.r-.5)*dermis,.18,.95);\n'+
        '#include <normal_fragment_maps>')
      .replace('#include <aomap_fragment>',scatter+'\n#include <aomap_fragment>')
  }
  return face
}

// Units of x and y are millimetres on the eye. The larger saccades land
// before the head turns; periodic breath and lip tension are asynchronous.
export function expression(cues,role,t,phase,effort,lift,blink){
  const {sin,tanh}=Math
  const micro=.11*sin(11.3*t+phase)+.064*sin(t*4.8+phase)
  const glance=tanh(13*sin(1.99*t+phase)+.19)
  const focus=tanh(11*sin(2.71*t+phase*.7))
  const inhale=sin(1.67*t+phase)
  let x=.81*glance,y=.24*focus,brow=.15*inhale,lip=.14*inhale
  switch(role){
    case 'artisan':
      x=.38*glance+.39*effort;y=-.47+.32*focus
      brow=.62+.26*inhale-.19*effort;lip=.46+.27*effort+.17*inhale
      break
    case 'pour':
      x=.39*glance-.12;y=-.36-.48*lift+.12*focus
      brow=.21+.63*lift+.22*inhale;lip=.23+.42*lift+.27*inhale
      break
    case 'priest': {
      const cue=T.MathUtils.smoothstep(t,64.13,64.36)-T.MathUtils.smoothstep(t,66.75,67.67)
      x=.27*glance-.42*cue;y=-.81+1.08*lift+.21*focus+1.24*cue
      brow=.33-.69*lift+.24*inhale-.62*cue;lip=.21-.25*lift+.14*inhale-.52*cue
      break
    }
    case 'founder':
      x=.59*glance;y=-.42+.39*effort;brow=.58-.31*effort
      break
  }
  cues.set(x+micro,y+.57*micro-.7*blink,brow+.41*blink,lip)
}
