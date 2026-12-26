import {copperGrain} from './casting.js'
import {jadeMaterial} from './jade.js'
import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'

export async function readMaps(){
  const element=document.getElementById('maps')
  const raw=JSON.parse(element.textContent),assets={}
  element.remove()
  await Promise.all(Object.entries(raw).map(async([name,bytes])=>{
    let map
    if(name.endsWith('k')){
      const data=await (await fetch('data:application/octet-stream;base64,'+bytes)).arrayBuffer()
      const src=new HDRLoader().parse(data)
      map=new T.DataTexture(src.data,src.width,src.height,T.RGBAFormat,src.type)
      map.flipY=true;map.minFilter=map.magFilter=T.LinearFilter
      map.colorSpace=T.LinearSRGBColorSpace
      map.mapping=T.EquirectangularReflectionMapping
      map.wrapS=T.RepeatWrapping
    }else{
      const img=new Image()
      img.src='data:image/webp;base64,'+bytes
      await img.decode()
      map=new T.Texture(img)
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=4
      if(name.endsWith('_diff'))map.colorSpace=T.SRGBColorSpace
    }
    map.needsUpdate=true
    assets[name]=map
  }))
  return assets
}

// Class, tint, real sample set, repeat span, bump scale, metalness, roughness.
// Bronze gets a separate thin atmospheric oxide and polished ridges. Exposed gold stays warm.
const wood='rough_wood',reed='reed_roof_03',coat='clay_plaster',soil='excavated_soil_wall'
const stone='rock_face',loom='rough_linen',ore='rust_coarse_01'
const specs={
  timber:[1,0x613c28,wood,.79,.7],wood:[1,0x875638,wood,.81,.62],pale:[1,0xaa8155,wood,.68,.53],
  black:[1,0x241f19,wood,.62,.38],red:[1,0x823016,wood,.77,.51],rope:[1,0x917044,loom,.11,1],
  bamboo:[1,0x6d7147,wood,.58,.39],ivory:[5,0xe5d4a8,wood,.61,.12,.06,.43],skin:[5,0x995336,coat,.42,.13],
  gold:[7,0xe2ad57,ore,.346,.295,.984,.308],bronze:[2,0xb18b64,ore,.423,.71,.968,.428],
  lip:[2,0xc7a370,ore,.423,.497,.974,.342,.58],dark:[2,0x483526,ore,.423,.733,.806,.593,1.31],
  alloy:[2,0xe6b574,ore,.414,.46,.97,.347,.09],
  jade:[2,0x71573b,ore,.44,.79,.85,.483,1.16],
  rush:[3,0xad936f,reed,2.74,1.24],thatch:[3,0x918063,'thatch_roof_angled',1.16,1.08],
  clay:[4,0xb19473,soil,2.42,.8],plaster:[4,0xdfc6a0,coat,1.93,.73],terra:[4,0x88442e,coat,.52,.64],
  stone:[4,0x776e62,stone,1.75,.88],linen:[5,0xd4c2a3,loom,.53,.66],flag:[5,0x8b301e,loom,.54,.47],
  sand:[4,0x96724f,'dirt_floor',3.35,.97],earth:[4,0x7a5638,soil,2.63,1.32],grass:[6,0x777351,'sparse_grass',3.79,.99],
  rock:[6,0x495147,'aerial_grass_rock',39,1.68],path:[4,0x9a805d,'dirt_floor',2.27,1.36]
}
const worldVertex=`
  vec4 local=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    local=instanceMatrix*local;
  #endif
  cavity=shelter;
  wpos=(modelMatrix*local).xyz;
  wn=inverseTransformDirection(transformedNormal,viewMatrix);
  #include <project_vertex>
`
const weather=`
  #include <map_fragment>
  vec3 w=wpos;
  vec3 weights=abs(normalize(wn));
  vec3 gx=dFdx(w),gy=dFdy(w);
  vec3 face=abs(normalize(cross(gx,gy)));
  // Keep the grain on long timbers and thatch along the physical slope.
  vec2 st;
  #if CRAFT == 3
    float dir=face.x>face.z?1.:0.;
    st=mix(vec2(w.x,.81*w.z+sign(wn.z)*w.y*.57),vec2(w.z,.81*w.x+sign(wn.x)*w.y*.57),dir);
    if(max(face.x,face.z)>.89)st=vec2(mix(w.x,w.z,dir),w.y);
    st.y*=.74;
  #elif CRAFT == 1
    st=face.y>.71?w.zx:vec2(w.x+w.z,.56*w.y);
    if(face.y>.71)st.y*=.61;
  #else
    st=face.y>=max(face.x,face.z)?w.xz:vec2(face.z>face.x?w.x:w.z,w.y);
  #endif
  st/=meters;
  vec2 brushed=w.xz+vec2(.459,.733)*w.y;
  vec4 mid=texture2D(patina,brushed*.117);
  vec4 worn=texture2D(patina,brushed*.67);
  float wear=.59*(mid.r-.5)+.57*(worn.a-.5);
  #if CRAFT == 2 || CRAFT == 7
    // A continuous metal skin across curved mould walls, including the return
    // of the flared vessel lip. Resolve grain in metres, not in screen pixels.
    vec3 tri=weights*weights;
    tri*=tri;tri/=max(.0001,tri.x+tri.y+tri.z);
    vec3 sheet=w/meters;
    vec2 tx=sheet.zy,ty=sheet.xz,tz=sheet.xy;
    vec3 rawTone=texture2D(surface,tx).rgb*tri.x+texture2D(surface,ty).rgb*tri.y+texture2D(surface,tz).rgb*tri.z;
    vec3 arm=texture2D(occlusionMap,tx).rgb*tri.x+texture2D(occlusionMap,ty).rgb*tri.y+texture2D(occlusionMap,tz).rgb*tri.z;
    vec2 mx=texture2D(reliefMap,tx).rg-.5,my=texture2D(reliefMap,ty).rg-.5,mz=texture2D(reliefMap,tz).rg-.5;
    vec4 fx=texture2D(grainMap,tx*1.27),fy=texture2D(grainMap,ty*1.27),fz=texture2D(grainMap,tz*1.27);
    vec4 grain=tri.x*fx+tri.y*fy+tri.z*fz;
    mx+=.84*(fx.rg-.5);my+=.84*(fy.rg-.5);mz+=.84*(fz.rg-.5);
    vec3 peb=2.*(vec3(0.,mx.yx)*tri.x+vec3(my.x,0.,my.y)*tri.y+vec3(mz,0.)*tri.z);
  #else
    vec3 rawTone=texture2D(surface,st).rgb;
    vec3 peb=texture2D(reliefMap,st).xyz*2.-1.;
    vec3 arm=texture2D(occlusionMap,st).rgb;
  #endif
  float lum=dot(rawTone,vec3(.265,.657,.078));
  float roughChange=(arm.g-.62)*.31+wear*.25;
  float density=1.;
  float verdigris=0.;
  float metalShift=0.;
  float imperfection=1.;
  #if CRAFT == 2 || CRAFT == 7
    vec3 p=wpos;
    vec4 a=texture2D(patina,brushed*.84);
    vec4 b=texture2D(patina,(p.xy+p.z*vec2(.48,.32))*4.37);
    vec4 c=texture2D(patina,(p.zy+p.x*vec2(.64,-.21))*8.2);
    // Keep corrosion and the marks of the mould in object space. Filter the
    // fine flakes at a distance so they don't flicker on the bird silhouettes.
    vec4 bloomPatch=texture2D(patina,p.xz*vec2(.82,1.27)+p.y*vec2(.273,-.43)+.08*(a.ra-.5));
    vec4 fleck=texture2D(patina,(p.xy+vec2(-.21,.85)*p.z)*12.37);
    float closeup=1.-smoothstep(.00065,.0043,max(length(gx),length(gy)));
    float spots=(a.a-.5)*.267+(b.r-.5)*.332+(c.r-.5)*.243+(bloomPatch.a-.5)*.321+.084*(fleck.a-.5);
    float pits=smoothstep(.47,.71,(1.-arm.r)*.65+.47*b.a+.29*a.r);
    float alloy=clamp(.92+1.97*spots+(arm.r-.87)*.6+.33*(c.g-.5),.24,1.47);
    #if CRAFT == 2
      float shade=clamp(cavity*.988+.179*(1.-arm.r),0.,1.);
      float scuff=grain.a*(1.-shade);
      float grainPit=grain.b;
      float coarse=clamp(dot(rawTone,vec3(4.63,2.39,1.26)),0.,1.);
      float ridge=1.-smoothstep(.5,.945,oxide);
      float rub=clamp(.36*ridge+.67*scuff-.29*shade+.075*max(wn.y,0.),0.,1.);
      // Dark cuprite under green mineral deposits. Small pores and occluded
      // areas retain oxide while vertical ridges are selectively rubbed down.
      float stain=spots*.84+.122*(coarse-.42)+.214*grainPit+.093*(arm.g-.75)+.075*(1.-weights.y);
      float oxideFront=(weathering-.81)*.77+.197*(oxide-.83)+.116*shade-.19*rub;
      float castAge=weathering*smoothstep(.09,.53,oxide);
      verdigris=smoothstep(-.077,.093,stain+oxideFront)*smoothstep(.06,.49,castAge);
      vec3 patinated=mix(vec3(.011,.031,.03),vec3(.049,.119,.092),
         smoothstep(.211,.756,b.a+.19*a.r+.24*(coarse-.5)));
      float salt=smoothstep(.127,.306,stain+.064*shade+.126*(fleck.r-.5))*smoothstep(.44,.888,castAge);
      patinated=mix(patinated,vec3(.108,.25,.201),salt*.87);
      vec3 copper=diffuseColor.rgb*vec3(.975,.914,.839);
      vec3 bright=copper*mix(.81,1.17,alloy);
      float crust=smoothstep(.063,.65,castAge);
      float bloomOxide=smoothstep(-.215,.048,stain+oxideFront);
      vec3 cuprite=mix(vec3(.038,.028,.021),vec3(.119,.045,.022),smoothstep(.13,.8,bloomPatch.r));
      vec3 oxideBase=mix(copper*vec3(.8,.742,.686),cuprite,bloomOxide*.86);
      vec3 aged=mix(oxideBase,patinated,verdigris);
      float seam=4.*verdigris*(1.-verdigris);
      aged*=mix(.63,1.19,coarse)*(.974-.32*seam);
      diffuseColor.rgb=mix(bright,aged,crust*(1.-rub*.72))*mix(.74,1.17,alloy)*(.995-.43*grainPit+.11*scuff);
      metalShift=verdigris*.735+.082*seam+.09*grainPit+.08*bloomOxide*crust;
      roughChange=clamp(roughChange*.67+.081*(1.-coarse)+verdigris*.186+.13*grainPit+.11*shade-.129*rub-.029+.136*(fleck.r-.5),-.118,.389);
      imperfection=.736+.51*verdigris;
      peb+=vec3(b.a-c.a,c.r-b.r,a.a-b.a)*.127;
      peb+=vec3(fleck.ar-.5,fleck.a-fleck.r)*(.046+.159*seam);
    #else
      // A thin hammered facing, warmer on the folds and dark at the pinholes.
      float fold=smoothstep(.01,.53,length(peb))+.34*(c.a-.5);
      diffuseColor.rgb*=vec3(.974,.903,.813)+vec3(.32,.37,.48)*spots-.154*pits+.36*(arm.r-.88)-.32*grain.b;
      roughChange=roughChange*.42+.073*pits+.102*grain.b-.082*grain.a+.046*(fold-.39);
      peb+=vec3(fleck.ra-.5,b.r-.5)*.196;
    #endif
    peb.xy+=vec2(c.g-.5,b.b-.5)*.171*imperfection*closeup;
    roughChange+=.028*(1.-closeup);
  #else
    float reference=.161;
    #if CRAFT == 1
      reference=.144;
    #elif CRAFT == 3
      reference=.115;
    #elif CRAFT == 6
      reference=.087;
    #endif
    density=clamp(pow(lum/reference,.64),.27,2.);
    vec3 tint=rawTone/max(.017,lum);
    #if CRAFT == 1
      density=clamp(.62*density+.49,.26,1.44);
    #elif CRAFT == 3
      density=clamp(pow(density,1.39),.12,1.59);
      density*=.7+.45*arm.r;
    #elif CRAFT == 4
      density=clamp(.78*density+.253,.29,1.4);
    #elif CRAFT == 5
      density=clamp(.67*density+.41,.31,1.27);
      tint=vec3(1.);
    #elif CRAFT == 6
      vec3 grass2=texture2D(floodplain,w.xz*.056).rgb;
      density=mix(density,.53+dot(grass2,vec3(1.,2.7,.37)),.41);
      float green=texture2D(patina,w.xz*.0094).a;
      tint=vec3(.63+green*.38,.73+green*.61,.66+green*.49);
    #endif
    diffuseColor.rgb*=density*mix(vec3(1.),tint,.22)*(.54+.46*arm.r)*clamp(1.+wear*.71,.55,1.38);
    #if CRAFT == 6
      vec2 uvPlan=(w.xz+vec2(256.,448.))/vec2(512.,768.);
      if(min(uvPlan.x,uvPlan.y)>.0&&max(uvPlan.x,uvPlan.y)<1.&&w.y<.01){
        vec2 os=(texture2D(patina,w.xz*.13).ga-.5)*.76+(texture2D(patina,w.xz*.41).ag-.5)*.39;
        vec3 useMap=texture2D(district,uvPlan+os/vec2(512.,768.)).rgb;
        vec3 earth=texture2D(forDust,w.xz*.267).rgb;
        float soilTone=.82+wear*.61+.32*(texture2D(patina,w.xz*.072).a-.5);
        float paths=smoothstep(.063,.86,useMap.r+wear*.21);
        float coarse=texture2D(patina,w.xz*.0138).r;
        vec3 green=diffuseColor.rgb*mix(vec3(.51,.58,.53),vec3(1.19,1.32,.98),coarse);
        green*=mix(vec3(1.),vec3(.42,.78,.33),useMap.b);
        diffuseColor.rgb=mix(green,mix(vec3(.255,.164,.089),earth*1.54,.58)*soilTone,paths);
        diffuseColor.rgb*=1.-.77*useMap.g;
        peb=mix(peb,texture2D(dustNorm,w.xz*.267).rgb*2.-1.,paths);
      }
    #endif
    float soil=1.-smoothstep(-.08,.41,abs(w.y));
    #if CRAFT == 4
      if(weights.y>.73){
        vec3 dust=texture2D(forDust,w.xz*.49).rgb;
        float track=smoothstep(.061,.32,dust.r)*.58+.42;
        diffuseColor.rgb*=clamp(.91*track+.44*dust.r+.22,.48,1.18);
        peb=mix(peb,texture2D(dustNorm,w.xz*.49).rgb*2.-1.,.58);
      }
    #endif
    // Short-range floor occlusion, including the narrow contacts that
    // are smaller than one shadow texel in a full view of the courtyard.
    #if CRAFT == 1 || CRAFT == 4 || CRAFT == 5
      if(weights.y>.78&&w.y>2.385&&w.y<4.19){
        float contact=0.;
        if(abs(w.y-2.4)<.031){
          vec2 stepBase=abs(w.xz-vec2(3.1,5.6));
          float foot=max(stepBase.x,stepBase.y)*.79+.21*length(stepBase);
          float treeFoot=length(w.xz-vec2(0.,4.));
          contact=.83*(1.-smoothstep(.24,.55,foot))+.7*(1.-smoothstep(.32,.71,treeFoot));
        }else if(abs(w.y-3.021)<.01){
          vec2 q=w.xz-vec2(-2.7,5.4);
          float dst=min(length(q)/.178,min(length(q-vec2(.53,.076))/.141,length(q+vec2(.588,-.063))/.135));
          contact=.89*(1.-smoothstep(.69,1.59,dst));
        }else if(abs(w.y-4.174)<.017){
          contact=.94*(1.-smoothstep(.59,1.28,length((w.xz-vec2(-68.09,-261.09))*vec2(3.41,5.88))));
        }else if(abs(w.y-2.731)<.012){
          contact=.84*(1.-smoothstep(.07,.214,length(w.xz-vec2(-1.98,1.42))));
        }
        diffuseColor.rgb*=max(.11,1.-contact);
      }
    #endif
    #if CRAFT != 6
      if(weights.y<.7)diffuseColor.rgb*=1.-soil*.43;
    #endif
  #endif
`
const relief=`
  #include <normal_fragment_maps>
  #if CRAFT == 2 || CRAFT == 7
  vec3 micro=(viewMatrix*vec4(peb,0.)).xyz;
  normal=normalize(normal+(micro-dot(normal,micro)*normal)*bumpGain*imperfection);
  #else
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec2 sx=dFdx(st),sy=dFdy(st);
  vec3 r1=cross(dy,normal),r2=cross(normal,dx);
  vec3 bt=sx.s*r1+sy.s*r2,bb=sx.t*r1+sy.t*r2;
  float len=inversesqrt(max(1.e-17,max(dot(bt,bt),dot(bb,bb))));
  normal=normalize(normal+(bt*peb.x+bb*peb.y)*len*bumpGain*imperfection*sign(dot(r1,dx)));
  #endif
`
const luster=`
  #include <opaque_fragment>
  #if CRAFT == 2 || CRAFT == 7
    vec3 v=normalize(vViewPosition),N=normal,R=reflect(-v,N);
    float F=pow(1.-clamp(dot(N,v),0.,1.),3.);
      // The highlight is anchored to openings in the hall. As the camera
      // circles the tree the same shape crosses each branch in succession.
      vec3 reflected=inverseTransformDirection(R,viewMatrix);
      float polish=clamp((.73-roughnessFactor)*2.5,.02,1.);
      float lightBar=1.-smoothstep(.012,.216+.161*(1.-polish),abs(reflected.y-.212));
      float cut=pow(max(0.,dot(reflected,normalize(vec3(-.59,.67,.57)))),14.);
      float skyEdge=pow(max(0.,dot(reflected,normalize(vec3(.74,.51,-.45)))),11.);
      float facing=smoothstep(-.26,.89,reflected.z);
      float skylight=smoothstep(-.12,.59,reflected.y);
      vec3 room=vec3(.528,.362,.163)*cut+vec3(.158,.193,.205)*skyEdge;
      float bay=.56+.44*smoothstep(-.77,.17,cos(reflected.x*13.3+reflected.z*4.1));
      room+=lightBar*(vec3(.244,.158,.083)*facing+vec3(.043,.062,.073))*bay;
      room+=vec3(.144,.167,.173)*F*(.49+.68*skylight);
      room*=(1.-.92*night)*(.24+.76*polish);
    #if CRAFT == 2
      vec3 plated=gl_FragColor.rgb*vec3(.922,.864,.827);
      plated+=room*(1.-.92*verdigris)*(.53+.56*coarse)*(.58+.47*metalnessFactor);
      gl_FragColor.rgb=plated*max(.108,1.-.706*shade-.34*grainPit);
    #elif CRAFT == 7
      gl_FragColor.rgb=gl_FragColor.rgb*vec3(.968,.901,.821)+room*vec3(.92,.709,.384)*(.9+.32*wear);
    #endif
  #endif
`

const illumination=`
        #include <emissivemap_fragment>
        if(clock>106.){
          // Large fire bowls, then successive hand-lit beacons along the roads.
          float d=length(vec2(abs(w.x)-4.3,w.z-8.3))+abs(w.y-3.46)*.49;
          float bed=2.82*exp(-d*.57)*smoothstep(106.,108.8,clock);
          vec2 torch=vec2(abs(w.x)-5.2,mod(w.z-18.+2.3,4.6)-2.3);
          float lane=step(16.,w.z)*step(w.z,193.)*exp(-length(torch)*.71);
          float plaza=step(abs(w.x),18.1)*exp(-abs(w.z-9.27)*.61)*exp(-abs(w.y-3.2)*.35);
          float sky=step(4.,w.y)*exp(-abs(w.z+1.52)*.52-abs(w.y-7.25)*.48)*step(abs(w.x),17.);
          float laneTime=107.49+max(0.,w.z-18.)*.034;
          float relayTime=min(106.55+.05*(abs(w.x)+abs(w.z-8.)),107.57+.031*abs(w.x)+.05*abs(w.z-22.));
          relayTime=min(relayTime,112.63+.025*abs(w.x)+.05*abs(w.z+116.));
          relayTime=min(relayTime,117.84+.05*(abs(w.x+68.)+abs(w.z+257.)));
          float blaze=smoothstep(.0,.76,clock-mix(relayTime,laneTime,step(16.,w.z)*step(abs(w.x),11.)));
          float city=night*(.13*exp(-abs(w.z-22.)*.6)+.12*exp(-abs(w.z+257.)*.35))*step(abs(w.x),186.);
          float windowGlow=blaze*step(0.,w.y)*step(w.y,5.)*max(0.,.91-.17*w.y)*mid.a*.158*night;
          totalEmissiveRadiance+=vec3(1.,.28,.034)*diffuseColor.rgb*(windowGlow+city+bed+(lane*.49+plaza*.53+.66*sky)*blaze)*(.98+.082*sin(9.*clock+w.x+8.*mid.a));
        }
`
export function surfaces(U,assets){
  const result={nephrite:jadeMaterial({color:0x759780,roughness:.31,name:'nephrite'})},grain=copperGrain()
  for(const [name,[craft,color,material,meters,gain,metalness=0,roughness=.86,oxide=1]] of Object.entries(specs)){
    const surface=new T.MeshStandardMaterial({name,color,side:T.DoubleSide,roughness,metalness})
    surface.customProgramCacheKey=()=>'shu-finish-'+craft
    surface.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{
        grainMap:{value:grain},district:U.district,patina:U.tex,weathering:U.weathering,clock:U.clock,night:U.night,
        meters:{value:meters},oxide:{value:oxide},bumpGain:{value:gain},
        surface:{value:assets[material+'_diff']},reliefMap:{value:assets[material+'_nor_gl']},
        occlusionMap:{value:assets[material+'_arm']},floodplain:{value:assets.aerial_grass_rock_diff},forDust:{value:assets.dirt_floor_diff},dustNorm:{value:assets.dirt_floor_nor_gl}
      })
      const shared='varying vec3 wpos,wn;varying float cavity;\n'
      shader.vertexShader=shared+'attribute float shelter;\n'+shader.vertexShader.replace('#include <project_vertex>',worldVertex)
      shader.fragmentShader=shared+'#define CRAFT '+craft+'\nuniform float meters,clock,night,bumpGain,oxide,weathering; uniform sampler2D surface,reliefMap,occlusionMap,floodplain,patina,forDust,dustNorm,district,grainMap;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',weather)
        .replace('#include <normal_fragment_maps>',relief)
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=clamp(metalnessFactor-metalShift,0.,1.);')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+roughChange,.159,.985);')
        .replace('#include <emissivemap_fragment>',illumination)
        .replace('#include <opaque_fragment>',luster)
    }
    result[name]=surface
  }
  return result
}
