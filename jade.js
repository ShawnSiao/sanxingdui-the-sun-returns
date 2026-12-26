import * as T from 'three'

// Cloudy nephrite, dark mineral seams and tiny polishing scratches. All
// coordinates are anchored to the object, including while the plaque moves.
const minerals=`
  uniform float nephriteScale;
  uniform vec2 rubPoint;
  uniform bool heldJade;
  varying vec3 stonePoint;
  float mineralHash(vec3 p){
    p=fract(p*vec3(.1031,.103,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float mineralNoise(vec3 p){
    vec3 k=floor(p),w=fract(p);
    w=w*w*(3.-2.*w);
    vec4 a=vec4(mineralHash(k),mineralHash(k+vec3(1,0,0)),
                mineralHash(k+vec3(0,1,0)),mineralHash(k+vec3(1,1,0)));
    k.z+=1.;
    vec4 b=vec4(mineralHash(k),mineralHash(k+vec3(1,0,0)),
                mineralHash(k+vec3(0,1,0)),mineralHash(k+vec3(1,1,0)));
    vec4 f=mix(a,b,w.z);
    return mix(mix(f.x,f.y,w.x),mix(f.z,f.w,w.x),w.y);
  }
  float fleck(vec3 p){
    float m=max(length(dFdx(p)),length(dFdy(p)));
    return (mineralNoise(p)-.5)*(1.-smoothstep(.34,1.21,m));
  }
`
const pattern=`
  vec3 rockP=stonePoint*nephriteScale;
  vec3 j=mat3(.89,-.32,.33,.4,.88,-.24,-.21,.35,.916)*rockP;
  float cloud= fleck(j*vec3(11.,18.,12.));
  vec3 q=j*vec3(28.,53.,39.)+vec3(1.51,2.13,-.91)*cloud;
  float mottled=fleck(q)+.44*fleck(q*2.62)+.26*fleck(q*7.79);
  float fracture=abs((j.y-.32*j.x+.17*j.z)*11.+.87*cloud+.32*mottled+.1);
  float seam=1.-smoothstep(.004,.028+fwidth(fracture),fracture);
  float fibre=fleck(j*vec3(135.,985.,426.));
  float spot=smoothstep(.306,.47,fleck(rockP*431.+mottled*.7))*(.74+cloud*.56);
  float burnish=fleck(rockP*vec3(1924.,91.,1620.));
  vec3 tone=vec3(1.)+vec3(.89,.83,.64)*cloud+vec3(.63,.57,.49)*mottled+.21*fibre;
  tone*=1.-vec3(.34,.39,.43)*spot;
  tone*=1.-seam*vec3(.12,.26,.31);
  diffuseColor.rgb*=clamp(tone,.27,1.85);
  diffuseColor.rgb+=vec3(.105,.08,.031)*smoothstep(.23,.51,cloud+.48*mottled);
  if(rubPoint.x<1.){
    vec2 mark=stonePoint.xz;
    float rest=0.;
    // Short-range occlusion below each pad. The broad shadows are
    // cast by the hands, this handles clearances below the shadow bias.
    for(int finger=0;finger<4;finger++){
      vec2 pad=finger==0?vec2(-.044,-.007):finger==1?vec2(-.066,.012):
               finger==2?vec2(-.092,.008):vec2(-.116,-.014);
      vec2 delta=(mark-pad+vec2(.0015,.002))*vec2(81.,62.);
      rest=max(rest,exp(-dot(delta,delta)));
    }
    float bed=1.-smoothstep(.032,.053,distance(mark,rubPoint));
    diffuseColor.rgb*=1.-.833*bed-.81*rest;
  }else if(heldJade&&stonePoint.y<.14){
    float x=abs(stonePoint.x),y=stonePoint.y;
    float s=sign(stonePoint.x);
    float rest=0.;
    for(int finger=0;finger<4;finger++){
      float i=float(finger);
      float height=.09-.0195*i+.006*s;
      float start=finger==0?.025+.004*s:finger==3?.032:.016+.003*s;
      float tilt=(.0041-.0023*i-.0018*s)*clamp((.05-x)*28.,0.,1.);
      vec2 delta=vec2(max(start-x,0.),y-height-tilt)*vec2(76.,85.);
      rest=max(rest,exp(-dot(delta,delta)));
    }
    float thumb=length(vec2(max(.025-x,0.),y-.098)*61.);
    diffuseColor.rgb*=1.-.61*(stonePoint.z<0.?exp(-thumb*thumb):rest);
  }
  float scratch=.000011*burnish+.000028*fibre-.000051*spot-.000028*seam;
`
export function jadeMaterial({color=0x74947d,roughness=.316,scale=1,vertexColors=false,contact=null,held=false,...options}={}){
  const m=new T.MeshStandardMaterial({name:'青玉 · 抛光与石理',color,roughness,metalness:0,side:T.DoubleSide,vertexColors,...options})
  m.customProgramCacheKey=()=>'shu-nephrite-5'
  m.onBeforeCompile=shader=>{
    shader.uniforms.nephriteScale={value:scale}
    shader.uniforms.heldJade={value:held}
    shader.uniforms.rubPoint={value:contact??new T.Vector2(5,5)}
    shader.vertexShader='varying vec3 stonePoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n stonePoint=position;')
    shader.fragmentShader=minerals+shader.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\n'+pattern)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.087*mottled+.175*spot+.124*burnish+.04*seam,.188,.663);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 jadeTx=dFdx(-vViewPosition),jadeTy=dFdy(-vViewPosition);
        vec3 jadeBx=cross(jadeTy,normal),jadeBy=cross(normal,jadeTx);
        float jadeDet=dot(jadeTx,jadeBx);
        normal=normalize(normal-sign(jadeDet)*(dFdx(scratch)*jadeBx+dFdy(scratch)*jadeBy)/max(1.e-9,abs(jadeDet)));
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        float wax=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),2.);
        reflectedLight.indirectDiffuse*=1.+vec3(.34,.52,.43)*(.27+wax+.27*cloud);
        reflectedLight.directDiffuse*=.88+.13*wax;
        reflectedLight.directSpecular*=.68;
      `)
  }
  return m
}
