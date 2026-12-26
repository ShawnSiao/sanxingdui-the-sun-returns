import * as T from 'three'

// Seamless, deterministic pigment and pore masks. The large patches break
// up smooth forms at medium range, the smaller ones survive a hand close-up.
function epidermis(n,random){
  const field=d=>{
    const grid=Float32Array.from({length:d*d},()=>random()-.5)
    const ease=t=>t*t*(3-2*t)
    return (x,y)=>{
      const a=x*d/n,b=y*d/n,i=Math.floor(a),j=Math.floor(b)
      const u=ease(a-i),v=ease(b-j),k=(i+1)%d
      const row=l=>grid[l*d+i]*(1-u)+grid[l*d+k]*u
      return row(j)*(1-v)+v*row((j+1)%d)
    }
  }
  const patches=field(5),tone=field(16),mottle=field(39),spots=field(74),fine=field(164)
  const data=new Uint8ClampedArray(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=4*(y*n+x),a=patches(x,y),b=tone(x,y),c=mottle(x,y),d=spots(x,y),e=fine(x,y)
    const grain=random()-.5
    data[k]=128+99*a+80*b+56*c+39*d+31*e
    data[k+1]=128+104*b-84*c+66*d+47*e+49*grain
    data[k+2]=128+106*grain+74*e+24*c
    data[k+3]=Math.max(0,d+.34*e+.31*b+.24*a+.085*grain-.25)*581
  }
  return new Uint8Array(data.buffer)
}

// A shared, tileable height field for linen fibres and skin. LOD is chosen
// by the hardware; sampling the rest pose keeps the weave on the garment.
export function garmentMaterial(){
  const n=256,data=new Uint8Array(n*n*4)
  const {sin,cos,PI}=Math
  let seed=4324
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const yarn=Array.from({length:n},random)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=4*(j*n+i),a=i*2*PI/n,b=j*2*PI/n
    const u=cos(a*32+.38*sin(2*b)+.26*sin(5*b+a))
    const v=cos(b*32+.45*sin(2*a)+.26*sin(6*a-b))
    const over=sin(a*16)*sin(b*16)
    const raw=random()
    const relief=.5+.15*(u+v)+.15*(u-v)*over+.16*(raw-.5)
    data[k]=255*raw
    data[k+1]=255*(.16+.42*relief+.12*yarn[i]+.14*yarn[j]+.16*random())
    data[k+2]=255*Math.min(1,Math.max(0,relief))
    data[k+3]=128+29*sin(3*b-4*a)+19*sin(8*a+b)+21*cos(a+5*b)+13*sin(7*a+9*b)+15*(raw-.5)
  }
  const tex=new T.DataTexture(data,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  const skinTex=new T.DataTexture(epidermis(n*2,random),n*2,n*2)
  skinTex.wrapS=skinTex.wrapT=T.RepeatWrapping
  skinTex.magFilter=T.LinearFilter;skinTex.minFilter=T.LinearMipMapLinearFilter
  skinTex.generateMipmaps=true;skinTex.needsUpdate=true
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide})
  m.name='织麻、肤色与发丝'
  m.onBeforeCompile=s=>{
    s.uniforms.threadAtlas={value:tex}
    s.uniforms.skinAtlas={value:skinTex}
    const attrs='varying vec3 garmentP; varying vec3 garmentN; varying float fibre;\n'
    s.vertexShader=attrs+'attribute float surface;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      garmentP=position;
      garmentN=normal;
      fibre=surface;
    `)
    s.fragmentShader=attrs+'uniform sampler2D threadAtlas,skinAtlas;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 pTailor=garmentP;
        vec3 tWeight=pow(abs(garmentN),vec3(4.));
        tWeight/=max(.0001,tWeight.x+tWeight.y+tWeight.z);
        float clothType=1.-step(.5,fibre);
        float weathered=step(6.5,fibre)*(1.-step(7.5,fibre));
        float dermis=step(.5,fibre)*(1.-step(1.5,fibre))+weathered;
        float hairType=step(1.5,fibre)*(1.-step(2.5,fibre));
        float brass=step(2.5,fibre)*(1.-step(3.5,fibre));
        float eyeWet=step(3.5,fibre)*(1.-step(4.5,fibre));
        float lacquer=step(4.5,fibre)*(1.-step(5.5,fibre));
        float jadeRock=step(5.5,fibre)*(1.-step(6.5,fibre));
        float handstone=step(7.5,fibre);
        vec2 stWear=pTailor.xy+vec2(.58,-.63)*pTailor.z;
        float ageDye=texture2D(threadAtlas,stWear*1.67).a-.5;
        vec3 tw=pTailor*16.+vec3(.079,.043,.067)*ageDye;
        vec4 warp=texture2D(threadAtlas,tw.zy)*tWeight.x+
          texture2D(threadAtlas,tw.xz)*tWeight.y+texture2D(threadAtlas,tw.xy)*tWeight.z;
        float fibreC=warp.g-.5;
        float pores=warp.r-.5;
        float fuzz=warp.b-.5;
        float ageing=texture2D(threadAtlas,stWear*.79).a-.5;
        // Slightly coarser slubs survive the transition from threads to a
        // medium shot. Both yarn scales are filtered in the bind pose.
        vec2 coarseUV=stWear*vec2(2.85,5.7)+vec2(.036,-.018)*ageDye;
        vec4 slub=texture2D(threadAtlas,coarseUV)-.5;
        float clothRelief=.00043*fuzz+.00071*slub.g+.00024*slub.b;
        vec3 tp=mat3(.96,.22,.17,-.19,.96,-.2,-.21,.16,.96)*pTailor*8.13;
        tp+=vec3(.21,-.16,.13)*ageDye;
        vec4 marks=texture2D(skinAtlas,tp.zy)*tWeight.x+texture2D(skinAtlas,tp.xz)*tWeight.y+
          texture2D(skinAtlas,tp.xy)*tWeight.z-vec4(.5,.5,.5,0.);
        float bowlRadius=length(vec2(pTailor.x,pTailor.z+.129));
        float brushed=texture2D(threadAtlas,vec2(bowlRadius*6.3,ageDye*.15)).g-.5;
        float hbump=clothType*clothRelief+pores*(.00011*hairType+.000032*brass)
          +.000073*marks.g*brass+lacquer*(.000096*brushed+.000049*marks.g)
          +dermis*(.000061*pores+.000145*marks.b-.000033*marks.a)
          +weathered*(.000064*marks.b+.000077*marks.g)+handstone*(.00032*marks.b+.00075*marks.g);
        diffuseColor.rgb*=clamp(1.+(1.11*fibreC+.45*ageDye+.21*ageing+.39*fuzz+.66*slub.g)*clothType+
          (.099*pores+.075*ageDye+.037*slub.a)*dermis+.31*hairType*pores+brass*(.21*pores+.44*ageDye),.47,1.54);
        diffuseColor.rgb*=1.+clothType*(vec3(.055)+vec3(.15,.09,.025)*ageing);
        vec3 skinWear=marks.r*vec3(.202,.245,.297)+marks.g*vec3(.102,.15,.194)
          +.106*marks.b-marks.a*vec3(.25,.302,.351);
        diffuseColor.rgb*=clamp(1.+dermis*skinWear+weathered*(.35*skinWear-.082)+
          handstone*(.67*marks.r+1.15*marks.g+.56*marks.b-.52*marks.a),.32,1.65);
        vec4 flakes=texture2D(skinAtlas,tp.xy*2.1+marks.r*.014);
        float patchTone=(flakes.g-.5)*.225+(flakes.r-.5)*.132;
        float oldSpot=smoothstep(.29,.71,flakes.a)*.28;
        diffuseColor.rgb*=1.+dermis*(vec3(.73,.95,1.17)*patchTone-vec3(.76,.93,1.07)*oldSpot);
        diffuseColor.rgb*=1.+lacquer*(.42*ageDye+.15*pores+.23*marks.r+.41*brushed-.22*marks.a)+jadeRock*(.42*ageDye+.5*ageing+.21*pores);
      `)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float skinLuma=dot(diffuseColor.rgb,vec3(.213,.715,.072));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(skinLuma), .082*dermis);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(.88*clothType+.523*dermis+.082*weathered+.624*hairType+.365*brass+.22*eyeWet
             +(.363+.17*brushed+.11*marks.g)*lacquer+.48*jadeRock+.764*handstone+.12*pores+.084*ageDye+
             dermis*(.21*marks.g+.1*marks.r+.17*marks.a),.19,.96);
      `)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor=.76*brass;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 pxSleeve=dFdx(-vViewPosition),pySleeve=dFdy(-vViewPosition);
        vec3 fX=cross(pySleeve,normal),fY=cross(normal,pxSleeve);
        float fDet=dot(pxSleeve,fX);
        normal=normalize(normal-sign(fDet)*(dFdx(hbump)*fX+dFdy(hbump)*fY)/max(abs(fDet),1.e-9));
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        // Modulate reflected irradiance, so faces pick up firelight and
        // twilight without glowing in shade. Preserve moist eye highlights.
        float contour=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),3.);
        float wrapLight=0.;
        #if NUM_DIR_LIGHTS > 0
          float falloff=dot(normal,directionalLights[0].direction);
          wrapLight=1.-smoothstep(.015,.53,abs(falloff+.08));
        #endif
        reflectedLight.indirectDiffuse*=1.+dermis*(
          vec3(.074,.059,.037)+vec3(.244,.146,.108)*wrapLight+vec3(.39,.236,.168)*contour);
        reflectedLight.indirectDiffuse*=1.-.113*dermis;
        // The warmer terminator and grazing sheen follow each light.
        // Neither is emissive. Both disappear where there is no light.
        reflectedLight.directDiffuse*=1.+dermis*(vec3(.091,.007,-.045)*wrapLight);
        reflectedLight.indirectDiffuse*=1.+dermis*(vec3(.31,.114,.062)*wrapLight);
        float gloss=1.-.49*clothType-.25*dermis-.56*hairType-.08*lacquer-.22*eyeWet;
        reflectedLight.indirectSpecular*=gloss;
        reflectedLight.directSpecular*=gloss;
        reflectedLight.indirectDiffuse*=1.+clothType*(.052+.39*contour);
      `)
  }
  return m
}
