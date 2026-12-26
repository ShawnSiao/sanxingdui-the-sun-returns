import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {seeded} from './metal.js'
import {district} from './district.js'
import {foothills,ramparts} from './contours.js'
import {smooth} from './light.js'
export const bend=x=>-123+19*Math.sin((x+125)*.013)+7*Math.sin((x-14)*.024)
export const width=x=>13.2+4.3*Math.sin(x*.018+.9)
export const north=x=>-420+35*Math.cos(.009*x)-8*Math.cos(x*.028)
export const gateX=-147
// Reserve the same clearances for roofs, trees, loose goods and crowd slots.
export function access(x,z,pad=0){
  return Math.abs(x-gateX)<2.65+pad && z>-182-pad && z< -51+pad
      || x>gateX-pad && x< -121+pad && Math.abs(z+106)<2.2+pad
      || Math.abs(x-86)<6.3+pad && Math.abs(z+249)<6.3+pad
}
export function put(root,m,x=0,y=0,z=0,ang=0,s=1){
  root.add(m);m.position.set(x,y,z);m.rotation.y=ang;m.scale.setScalar(s);return m
}
export function instances(root,mesh,poses,shadow=true){
  if(!poses.length)return
  mesh.updateMatrixWorld(true)
  const dummy=new T.Object3D(),local=new T.Matrix4()
  mesh.traverse(o=>{
    if(!o.isMesh)return
    let inst=new T.InstancedMesh(o.geometry,o.material,poses.length)
    for(let i=0;i<poses.length;i++){
      const [x,y,z,a,s,sy,sz,color]=poses[i]
      dummy.position.set(x,y,z);dummy.rotation.set(0,a||0,0);dummy.scale.set(s??1,sy??s??1,sz??s??1)
      dummy.updateMatrix();inst.setMatrixAt(i,local.multiplyMatrices(dummy.matrix,o.matrixWorld))
      if(color)inst.setColorAt(i,color)
    }
    inst.castShadow=shadow;inst.receiveShadow=true;root.add(inst)
  })
}
const tau=Math.PI*2
const cell=(x,z)=>Math.sin(x*.049+Math.sin(.043*z))*.75+Math.cos(.019*z+.015*x)*.38
function ground(x,z){
  const shelf=.6*Math.sin(.29*x+.04*z)+.33*Math.sin(.74*x+.16*z)+.13*Math.sin(x*1.82+z*.51)
  const bank=Math.min(Math.abs(z-bend(x))-width(x),Math.abs(z-north(x))-34)+shelf
  const land=smooth((bank+3.3)/8)
  const edge=Math.max(Math.abs(x)-257,z-230,-z-398)
  const scarp=.178*Math.sin(.94*x+.83*z)+.113*Math.sin(3.47*z-.61*x)+.051*Math.sin(3.61*x+4.04*z)
  return -.014-3.4*(1-land)+land*(1-land)*3.2*scarp+smooth(edge/128)*cell(x,z)*3.4
}
function terrain(M,root){
  const geom=new T.PlaneGeometry(3400,3000,664,468).rotateX(-Math.PI/2)
  let p=geom.attributes.position
  // Spend terrain vertices along the changing waterline and under the quay.
  // A regular five-metre grid left reeds and shore rocks hovering midair.
  for(let i=0;i<p.count;i++){
    const col=i%665-332,row=Math.floor(i/665)-234
    // A 43 cm interval beside the jetty resolves the gullies below the steps.
    const x=col< -194?-184+(col+194)*1516/138:col< -8?-184+(col+194)*80/186:
      col<172?-104+(col+8)*1.8:220+(col-172)*1480/160
    const k=Math.abs(row),s=Math.sign(row),meander=bend(x),w=width(x)
    const d=k<14?k*w/14:k<32?w+(k-14)*.35:
      w+6.3+(k-32)*(1500-meander*s-w-6.3)/202
    const z=meander+s*d
    p.setXYZ(i,x,ground(x,z),z)
  }
  geom.computeVertexNormals()
  // Follow the undulations of the very same terrain. Separate flat quads
  // disappear into the slopes or hang above them when seen from the river.
  const fields=M.grass.clone()
  fields.customProgramCacheKey=()=>M.grass.customProgramCacheKey()+'-floodplain'
  fields.onBeforeCompile=shader=>{
    M.grass.onBeforeCompile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=wpos.xz;
      if(wpos.y<-.055){
        float wet=1.-smoothstep(-1.15,-.09,wpos.y+(texture2D(patina,q*.16).r-.5)*.36);
        vec3 silt=texture2D(forDust,q*.428).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,(silt+.017)*vec3(.92,.93,.91),wet*.93);
        diffuseColor.rgb*=1.-.42*wet;
      }
      float outside=max(abs(q.x)-222.,max(-380.-q.y,q.y-204.));
      if(outside>0.){
        vec2 warped=q+10.*sin(q.yx*vec2(.016,.009))+5.*sin(q.xy*.022);
        vec2 tiles=warped/vec2(23.,42.);
        vec2 edge=abs(fract(tiles)-.5)*2.;
        vec2 seed=fract(sin(floor(tiles)*vec2(16.37,3.11)+floor(tiles.yx)*7.12)*763.136);
        float parcel=1.-smoothstep(.87,.994,max(edge.x,edge.y));
        vec3 crop=mix(vec3(.57,.83,.43),vec3(1.52,1.08,.46),seed.x);
        float furrow=.97+.046*cos(warped.x*3.12);
        float meander=abs(q.y+123.-19.*sin((q.x+125.)*.013)-7.*sin((q.x-14.)*.024));
        float northBank=abs(q.y+420.-35.*cos(.009*q.x)+8.*cos(q.x*.028));
        float arable=smoothstep(7.,24.,min(meander-18.,northBank-34.));
        parcel*=arable*smoothstep(.08,.22,seed.y)*smoothstep(0.,20.,outside);
        diffuseColor.rgb*=mix(vec3(.86),crop*furrow,parcel);
      }
    `)
  }
  const land=new T.Mesh(geom,fields)
  root.add(land);land.receiveShadow=true
  foothills(root,M)
}
import {bankPlanting} from './banks.js'
import {grove} from './forest.js'
function riverbed(){
  // Reflection still uses a single mean plane. Only the small surface waves
  // around the navigation channel need the extra displacement vertices.
  const g=new T.PlaneGeometry(3580,2990,426,94),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const u=i%427,v=Math.floor(i/427)
    const x=u===0?-1790:u===426?1790:-207+(u-1)*.381
    const z=v===0?-1495:v===94?1495:bend(x)+(v-47)*.42
    p.setXYZ(i,x,-z,0)
  }
  return g
}
function river(root,U,sails){
  const wakes=Array.from({length:6},()=>new T.Vector3())
  const impacts=Array.from({length:12},()=>new T.Vector3())
  const blades=[]
  const water=new Reflector(riverbed(),{textureWidth:1440,textureHeight:810,multisample:0,shader:{
    uniforms:Reflector.ReflectorShader.uniforms,vertexShader:`
      varying vec4 coord;varying vec3 p;varying vec2 slope;uniform mat4 textureMatrix;
      uniform float clock,sea;
      void main(){
        vec3 pt=position;
        vec2 q=vec2(pt.x,-pt.y);
        float close=sea*(1.-smoothstep(49.,62.,abs(q.x+143.)))*(1.-smoothstep(13.,19.,abs(q.y+122.)));
        vec3 phase=vec3(dot(q,vec2(1.46,.74)),dot(q,vec2(.65,-2.44)),dot(q,vec2(2.71,1.38)))
          -clock*vec3(1.51,1.12,2.68);
        vec3 amp=vec3(.015,.008,.004)*close;
        pt.z+=dot(sin(phase),amp);
        vec3 d=amp*cos(phase);
        slope=vec2(dot(d,vec3(1.46,.65,2.71)),dot(d,vec3(.74,-2.44,1.38)));
        p=(modelMatrix*vec4(pt,1.)).xyz;coord=textureMatrix*vec4(pt,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec4 coord;varying vec3 p;varying vec2 slope;uniform sampler2D tDiffuse,tex,district;
      uniform vec3 hulls[6],tips[12];
      uniform vec3 sun;uniform float sea,night,clock,late;
      void main(){
        vec3 v=normalize(cameraPosition-p);
        float channel=p.z-(-123.+19.*sin((p.x+125.)*.013)+7.*sin((p.x-14.)*.024));
        float reach=(13.2+4.3*sin(p.x*.018+.9))-abs(channel);
        float stream=p.z-(-420.+35.*cos(p.x*.009)-8.*cos(p.x*.028));
        reach=max(reach,34.-abs(stream))+1.47-.6*sin(.29*p.x+.04*p.z)-.33*sin(.74*p.x+.16*p.z)-.13*sin(p.x*1.82+p.z*.51);
        float eddy=exp(-.25*abs(reach));
        vec2 u=vec2(p.x,channel)*vec2(.162,.369)+clock*vec2(-.046,.011);
        vec4 g=texture2D(tex,u),b=texture2D(tex,u*vec2(.31,1.41)+clock*.016);
        vec4 drift=texture2D(tex,vec2(p.x-.27*clock,channel)*vec2(.017,.061));
        vec2 ofs=vec2(g.r+b.a,g.a+b.r)-1.;
        ofs+=.67*(drift.ra-.5);
        float bank=smoothstep(-1.1,5.8,reach+ofs.x+1.05*(drift.a-.5));
        vec2 mapCoord=clamp((p.xz+vec2(256.,448.))/vec2(512.,768.),0.,1.);
        float shade=texture2D(district,mapCoord).g;
        float crosswave=dot(p.xz,vec2(9.42,-6.61))-clock*4.11+2.31*drift.a;
        float chop=sin(crosswave)*(.011+.032*g.a)*(1.-smoothstep(19.,54.,length(cameraPosition-p)));
        vec3 n=normalize(vec3(ofs.x*.102-slope.x+chop,1.,ofs.y*.142-slope.y-.53*chop));
        float foam=0.,shadow=1.;
        if(sea>.5){
          // Bow waves around the river piles and ripples reflected from shore.
          vec2 pile=vec2(p.x+147.,abs(channel)-8.64);
          float dist=length(pile);
          float ring=sin(dist*13.-clock*3.22+g.r)*exp(-dist*.7);
          float wave=cos(9.51*reach-clock*2.76+1.6*g.r)*eddy;
          n.xz+=.097*ring*pile/max(dist,.01)+vec2(-.014,.048)*wave;
          float lace=1.-smoothstep(.012,.14,abs(reach-.19+ofs.y*.6+.17*wave));
          foam+=lace*.39*b.a+.13*max(0.,ring)*g.r;
          for(int k=0;k<6;k++){
            vec2 d=hulls[k].xy-p.xz;
            if(dot(d,d)>91.)continue;
            vec2 axis=normalize(vec2(1.,hulls[k].z));
            float x=dot(axis,d),z=abs(dot(vec2(-axis.y,axis.x),d));
            shadow*=1.-.66*(1.-smoothstep(.26,.92,z))*(1.-smoothstep(.91,2.54,abs(x)));
            float wing=z-.46-.223*x+(drift.r-.5)*.129;
            float trail=exp(-abs(wing)*4.81)*smoothstep(-2.45,-.83,x)*(1.-smoothstep(.25,8.6,x));
            float crest=sin(wing*32.+g.r*2.6);
            vec3 tip=tips[2*k+(d.y>0.?0:1)];
            float stroke=length(tip.xz-p.xz);
            float dip=1.-smoothstep(-1.27,-1.11,tip.y);
            float ripple=sin(39.*stroke-clock*13.)*exp(-stroke*2.8)*dip;
            n.xz+=vec2(-.113,.194)*(ripple+trail*crest);
            foam+=.39*trail*pow(max(0.,crest),2.)*g.a+.38*abs(ripple)*drift.r;
          }
          n=normalize(n);
        }
        vec3 R=reflect(-v,n);
        vec3 refl=mix(vec3(.298,.48,.519),vec3(.638,.39,.162),late);
        if(sea<.5){
          float trees=texture2D(tex,p.xz*.009+ofs*.021).a;
          float canopy=1.-smoothstep(.07,.81,trees-.44*bank+.31*shade);
          refl*=mix(.086,.86,bank)*(.79+.33*g.a)*(.28+.72*canopy);
          refl=mix(refl,vec3(.107,.267,.493)*(.54+.68*bank),night);
          float streak=exp(-abs(mod(p.x+ofs.x*3.,3.91)-1.95)*2.7)*exp(-abs(reach)*.23);
          refl+=vec3(2.71,.93,.18)*streak*night*step(abs(p.x),211.);
        }
        if(sea>.5){
          vec2 uv=clamp(coord.xy/coord.w+.009*ofs+vec2(.049,.136)*n.xz,.002,.998);
          refl=texture2D(tDiffuse,uv).rgb;
          float pier=exp(-abs(p.x+147.)*.38)*smoothstep(4.6,9.,abs(channel));
          float dock=smoothstep(3.6,7.,channel)*(1.-smoothstep(6.,8.,abs(p.x+124.)));
          shadow*=1.-.63*max(pier,dock);
        }
        vec3 bed=mix(vec3(.152,.109,.057),vec3(.019,.068,.062),bank);
        bed*=.51+.68*drift.r+.25*b.a;
        float fresnel=.241+.69*pow(1.-max(dot(n,v),0.),3.);
        vec3 col=mix(bed,refl,fresnel)*(.61+.39*bank)*shadow*(1.-.48*shade);
        col+=foam*vec3(.71,.78,.67);col*=1.-night*.81;
        col+=vec3(.82,.71,.49)*.32*pow(max(0.,dot(sun,R)),47.)*(1.-night);
        col+=vec3(1.,.69,.31)*(1.-night)*9.*pow(max(0.,dot(sun,R)),374.);
        gl_FragColor=vec4(col,1.);
      }`}})
  water.material.uniforms.hulls={value:wakes}
  water.material.uniforms.tips={value:impacts}
  Object.assign(water.material.uniforms,U)
  const render=water.onBeforeRender
  water.onBeforeRender=function(...a){
    if(!U.sea.value)return
    // Use this frame's actual oar tips after the paddlers have animated.
    if(!blades.length)for(const boat of sails)for(const s of [-1,1])blades.push(boat.getObjectByName('oar'+s))
    for(let j=0;j<blades.length;j++)if(blades[j])impacts[j].set(0,1.62,0).applyMatrix4(blades[j].matrixWorld)
    render.apply(this,a)
  }
  water.rotation.x=-Math.PI/2;water.position.y=-1.23;root.add(water);return wakes
}
export function landscape(root,M,U,kit){
  const r=seeded(950),roads=[],walls=[],torches=[],trees=[],near=[],windows=[],sails=[]
  terrain(M,root);const wakes=river(root,U,sails)
  function road(x,z,w,d,a=0){roads.push([x,-.042+r()*.008,z,a,w,.042,d])}
  road(0,97,12,194);road(0,25,105,9);road(0,-52,398,6)
  road(-68,-245,8,155);road(-51,-218,277,7);road(77,-215,6,125)
  for(let i=-3;i<=3;i++){if(i)road(i*54,42,4.2,245);road(-1,73+i*33,414,4)}
  for(let z of [-344,-300,-264,-181])road(0,z,354,4.7)
  roads.push([gateX,0,-116.5,0,4.9,0,129],[-134,0,-106,0,26,0,3.91])
  // Sloping earth ramparts, the river continues through two breaches.
  function ramp(x,z,X,Z,h=5,w=12){
    const L=Math.hypot(X-x,Z-z),a=Math.atan2(X-x,Z-z)
    walls.push([(x+X)/2,0,(z+Z)/2,a,w,h,L+.16])
  }
  for(let s of [-1,1]){
    ramp(s*212,180,s*193,bend(s*193)+18)
    ramp(s*191,bend(s*191)-18,s*158,-365)
    ramp(s*212,180,s*6,194)
    ramp(s*158,-365,s*4,-349,3.8,8.4)
  }
  ramp(-154,-331,-154,-191,2.9,7.1);ramp(-154,-191,-74,-191,2.9,7.1)
  ramp(-62,-191,11,-191,2.9,7.1);ramp(11,-191,11,-330,2.9,7.1)
  ramp(11,-330,-154,-330,2.9,7.1)
  for(let s of [-1,1]){
    ramp(s*47,-33,s*47,54,2.4,5.4);ramp(s*47,54,s*5.9,54,2.4,5.4)
    ramp(s*47,-33,s*1,-33,2.4,5.4)
  }
  ramparts(root,M,walls,torches)
  const homes=Array.from({length:16},()=>[])
  for(let i=-20;i<=20;i++)for(let j=-32;j<=16;j++){
    let x=i*10+r()*1.9,z=j*10.8+r()*1.5
    if(Math.abs(x)>186+z*.12||Math.abs(z-bend(x))<width(x)+11||Math.abs(z+218)<6||Math.abs(z-25)<5.6||Math.abs(z+52)<6||Math.abs(z+181)<6)continue
    if(Math.abs(x)<56&&z>-38&&z<64||x<16&&x>-157&&z<-185||Math.abs(x-68)<27&&Math.abs(z+249)<26)continue
    if(Math.abs(x)<13&&z>-120||Math.abs(x+69)<8&&z<-130||Math.abs(x-78)<7&&z<-180||r()<.23)continue
    let type=Math.floor(r()*8),a=Math.round(4*r())*1.571+(r()-.5)*.22,s=.87+r()*.36
    let close=Math.abs(z-bend(x))<43&&Math.abs(x-gateX)<96||Math.abs(z-56)<36&&Math.abs(x)<73
    homes[type+(close?8:0)].push([x,0,z,a,s,s,s,new T.Color().setScalar(.63+r()*.56)])
    windows.push([x+Math.sin(a)*s*2.71,1.32*s,z+Math.cos(a)*s*2.71,1.46+r()*1.42])
  }
  put(root,kit.palace(),-68,0,-267)
  // Scatter small farmyards on the flat outer terrace. They face inwards
  // towards a shared work space, with a gap on one side into the fields.
  // Use a separate stream to keep the trees and the bridge approach stable.
  const farm=seeded(26975)
  for(const s of [-1,1]){
    for(const [X,Z] of [[227,-306],[211,-256],[228,-195],[231,-39],[237,17],[226,78],[232,143],
                          [167,209],[113,214],[57,212]]){
      const cx=s*(X+6*farm()),cz=Z+(farm()-.5)*11
      const turn=tau*farm(),count=3+Math.floor(3*farm())
      for(let k=0;k<count;k++){
        const a=turn+k*1.143+.157*farm(),span=10.89+2.41*farm()
        const x=cx-Math.sin(a)*span,z=cz-Math.cos(a)*span
        if(Math.abs(x)>250||z>224||Math.abs(z-bend(x))<width(x)+14||ground(x,z)<-.018)continue
        const type=k===0?3:k===1?(s<0?2:5):[0,1,4,6,7][Math.floor(farm()*5)]
        const scale=k===0?1.19:.79+.237*farm()
        homes[type].push([x,0,z,a,scale,scale,scale,new T.Color().setScalar(.61+.47*farm()),true])
      }
    }
  }
  // These larger houses aren't part of the instanced residential lots.
  // Keep people and planting clear of their own porches and approaches.
  const annexes=[]
  const nearAnnex=(x,z)=>annexes.some(({min,max})=>x>min.x-.24&&x<max.x+.24&&z>min.z-.24&&z<max.z+.24)
  const ranges=[[-133,-309,0,[3,1,2]],[-13,-312,0,[5,6,4]],
    [-134,-269,1.57,[4,3,1]],[-5,-271,-1.57,[1,7,0]],
    [-133,-224,.089,[2,1,3]],[-7,-225,-.069,[6,3,4]]]
  for(const [cx,cz,a,types] of ranges){
    for(let j=0;j<types.length;j++){
      const off=(j-1)*11.41,x=cx+off*Math.cos(a),z=cz-off*Math.sin(a)
      const s=1.17+farm()*.281
      const hall=put(root,kit.house(types[j],false),x,-.017,z,a+farm()*.15-.075,s)
      annexes.push(new T.Box3().setFromObject(hall))
    }
  }
  put(root,kit.gate(),gateX,-1.23,bend(gateX),Math.PI/2)

  // Interleaved woodland, garden trees and riparian belts.
  function tree(x,z,size,force=false){
    if(access(x,z,size*1.82))return
    if(z< -199&&z> -226&&x> -83&&x< -35||x> -133&&x< -116&&z> -118&&z< -105)return
    if(ground(x,z)<-.6||Math.abs(z-bend(x))<width(x)+3.26||Math.abs(x)<10&&z>-110&&z<198||Math.abs(x)<36&&Math.abs(z)<48)return
    if(Math.abs(x+68)<52&&Math.abs(z+267)<43||Math.abs(x-68)<19&&Math.abs(z+249)<17||Math.abs(x-gateX)<10&&Math.abs(z-bend(x))<19)return
    const front=force||Math.abs(x-gateX)<55&&Math.abs(z-bend(x))<28||Math.abs(x)<49&&Math.abs(z)<58
    let s=size*(r()*.62+.79)
    ;(front?near:trees).push([x,ground(x,z)-.28,z,tau*r(),s,s*(r()*.31+.89),s,new T.Color().setRGB(.49+r()*.51,.58+r()*.46,.59+r()*.29)])
  }
  for(let j=0;j<850;j++){
    let x=(r()-.5)*1830,z=r()*1500-800,s=r()*1.33+1.06
    if(Math.abs(x)<234&&z>-380&&z<238)continue
    for(let k=0;k<14;k++)tree(x+50*r(),z+36*r(),s)
  }
  for(let j=0;j<1470;j++){
    let x=(r()-.5)*920,z=(j%4?north(x):bend(x))+(j%2?1:-1)*((j%4?36:width(x))+r()*12+2)
    tree(x,z,1.14)
  }
  for(let i=0;i<1490;i++)tree((r()-.5)*519,r()*648-393,r()*.88+.72)
  for(let j=0;j<80;j++){
    let x=gateX+(r()-.5)*190
    tree(x,bend(x)+(j%2?1:-1)*(width(x)+4.5+r()*4.5),1.05,true)
    if(j<28)tree((j%2?1:-1)*(13+r()*26),64+r()*82,1.53,true)
  }
  // Reeds at the waterline give way to uneven belts of willow and alder.
  const bankRandom=seeded(2289)
  for(let j=0;j<96;j++){
    const x=-78+j*3.98+bankRandom()*3
    for(const s of [-1,1]){
      if(bankRandom()<.22)continue
      const z=bend(x)+s*(width(x)+4.5+bankRandom()*3.73)
      tree(x,z,.52+bankRandom()*.87)
    }
  }
  for(const s of [-1,1]){
    for(const [u,z,h] of [[19,-295,1.62],[28,-301,1.38],[7,-298,1.44],[37,-246,1.34],[39,-254,1.14],[25,-224,1.05]]){
      const x=-68+u*s+bankRandom()*1.9
      near.push([x,-.29,z+bankRandom()*1.4,bankRandom()*tau,h,h*(.96+bankRandom()*.22),h,new T.Color().setScalar(.92)])
    }
  }
  const occupied=district(root,M,U,homes,roads,walls,windows,trees)
  for(let i=0;i<16;i++)instances(root,kit.house(i%8,i>=8),homes[i])
  const clearPlot=([x,,z])=>Math.abs(x)>259||Math.abs(z)>385||!occupied(x,z)&&!nearAnnex(x,z)
  const thicket=[...near,...trees].filter(p=>Math.abs(p[0])<181&&Math.abs(p[2])<260&&clearPlot(p))
  const walkable=(x,z)=>ground(x,z)>-.018&&!access(x,z,.4)&&occupied.walkable(x,z)&&!nearAnnex(x,z)&&
    !thicket.some(([u,,v,,s])=>(x-u)**2+(z-v)**2<(.55+s*.36)**2)
  grove(root,M,r,U.clock)(near.filter(clearPlot),trees.filter(clearPlot))
  bankPlanting(root,M,ground)
  for(let j=0;j<6;j++)sails.push(put(root,kit.boat(),0,-1.23,0,-Math.PI/2))
  for(let s of [-1,1]){
    for(let z=18;z<192;z+=4.6)torches.push([5.2*s,1.83,z,2.12])
    for(let x=18;x<186;x+=6){
      if(!walkable(x*s,22))continue
      torches.push([x*s,1.842,22,2])
    }
    const bankPoles=[]
    for(let j=0;j<54;j++){
      const x=s*(7+j*3.91),z=bend(x)+s*(width(x)+6)
      if(!walkable(x,z)||Math.abs(x+124)<10)continue
      torches.push([x,1.2,z,2.78])
      bankPoles.push([x,.55,z,0,.069,1.23,.069])
    }
    instances(root,new T.Mesh(new T.CylinderGeometry(1,.91,1,6),M.timber),bankPoles)
  }
  return {windows,torches,walkable,homes:homes.flat().length,sails,update(t){
    U.sea.value=+(t>=9.98&&t<18)
    for(let j=0;j<sails.length;j++){
      const drift=Math.max(0,t-108-j*.31)
      const ease=Math.min(5,drift)
      const x=gateX+[-17,4,15,28,43,55][j]+(t-10)*1.66-1.34*(ease*ease/10+Math.max(0,drift-5))
      let boat=sails[j]
      const slope=.247*Math.cos((x+125)*.013)+.168*Math.cos((x-14)*.024)
      boat.position.set(x,-1.27+.047*Math.sin(t*2+j),bend(x)+[3.69,-4,3.69,-2,2,0][j])
      wakes[j].set(x,boat.position.z,slope)
      boat.rotation.y=-Math.PI/2-Math.atan(slope)
      boat.rotation.x=.027*Math.sin(t+j);boat.rotation.z=.033*Math.sin(t*1.52+j)
    }
  }}
}
