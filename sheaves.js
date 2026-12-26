import {seeded} from './metal.js'

const {sin,cos,PI}=Math
// Add the raised lower edge of each course, and separate the last torn
// lengths of straw from it. The continuous surface below keeps the roof dry.
export function sheaves(B,M,x,y,z,w,d,h,hip,detail){
  const r=seeded(Math.round(14831*w+1969*z+8017*x))
  const courses=detail?Math.ceil(Math.hypot(h,d*.5)/.63):3
  const {rush,thatch,rope,wood}=M
  function faceSlope(side,hipEnd){
    const length=hipEnd?d:w
    const phase=r()*6.28
    const at=(u,v,dy=0,out=0)=>{
      const a=(u-.5)*(length-v*(hipEnd?length:hip*2))
      const settle=hipEnd?0:-h*.04*sin(v*PI)
      const ripple=(.033*sin(4*a+phase)+.022*sin(8*a))*(1-v)
      const Y=y+h*v+settle+ripple+dy
      if(hipEnd)return [x+side*(.5*w-hip*v+out),Y,z+a]
      return [x+a,Y,z+side*(d*.5*(1-v)+out)]
    }
    for(let k=0;k<courses;k++){
      const v=k/courses,n=Math.max(2,Math.round(length*(1-(hipEnd?1:.48)*v)/(detail?.322:1.21)))
      const hi=v+1/courses
      const lap=u=>k?(.031*sin(14*u+phase+3.34*k)+.019*cos(26*u+k*3.67))/h:0
      let u=0
      for(let i=0;i<n;i++){
        const end=i===n-1?1:(i+1+.41*(r()-.5))/n
        const width=end-u,seam=(r()-.5)*.009
        const raised=detail?.056+.023*r():.049
        const edge=k?.029:.083
        const bottom=at(u,v+seam+lap(u),raised,edge),corner=at(end,v+seam+lap(end),raised-.006,edge)
        B.face(thatch,bottom,corner,at(end,hi,.004),at(u,hi,.006))
        const low=k?-.021:-.293
        B.face(thatch,at(u,v+lap(u),low,edge-.013),at(end,v+lap(end),low,edge-.015),corner,bottom)
        if(detail){
          for(let j=0;j<(k?6:14);j++){
            const a=u+width*r(),span=.015+r()*.048
            const cut=(k?-.034:-.337)-(k?.067:.132)*r()+.026*cos(52*a)
            const tip=at(a+width*.064*(r()-.5),v+lap(a),cut,edge+.032*r())
            const m=r()<.24?rope:j%4?thatch:rush
            B.face(m,at(a,v+lap(a),raised,edge+.01),tip,at(a+span/length,v+lap(a),raised,edge+.019))
            if(j%3===0)B.face(m,at(a,v,raised,edge+.017),at(a+span/length,v,raised,edge+.013),
              at(a,v+.68/courses,.069,.008))
          }
        }
        u=end
      }
    }
    if(detail&&hipEnd){
      for(const u of [.16,.51,.79]){
        for(let k=0;k<4;k++)B.beam(wood,at(u,k*.25,.136,.058),at(u,(k+1)*.25,.13,.062),.044,.048,6)
      }
    }
  }
  for(const s of [-1,1]){
    faceSlope(s,false)
    faceSlope(s,true)
  }
}

// Roof-specific material variant. Grain follows the projection perpendicular
// to the fall line. Filter at grazing angles so individual stalks do not flicker.
const skins=new WeakMap()
function material(base){
  if(skins.has(base))return skins.get(base)
  const m=base.clone()
  m.customProgramCacheKey=()=>base.customProgramCacheKey()+'-sheaf'
  m.onBeforeCompile=shader=>{
    base.onBeforeCompile(shader)
    shader.vertexShader='varying vec2 sheaf;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 basis=abs(normal);
      float ridge=basis.x>basis.z?position.z:position.x;
      float pitchAxis=basis.x>basis.z?position.x:position.z;
      sheaf=vec2(ridge,position.y*.87+(basis.y>.23?pitchAxis*.12:0.));
    `)
    shader.fragmentShader='varying vec2 sheaf;\n'+shader.fragmentShader.replace('st.y*=.74;','st=sheaf;').replace('#include <color_fragment>',`
      #include <color_fragment>
      float reed=sheaf.x+sheaf.y*.037;
      vec2 pitch=vec2(reed,sheaf.y);
      float close=1.-smoothstep(42.,145.,length(cameraPosition-wpos));
      float sampleWidth=max(.001,fwidth(reed));
      float bank=texture2D(patina,wpos.xz*.087).r;
      vec2 clump=texture2D(patina,pitch*vec2(.48,.055)).ra;
      float straw=sin(307.*reed+5.8*clump.r)*(1.-smoothstep(.003,.018,sampleWidth));
      float cut=sin(59.*reed+2.1*clump.g)*(1.-smoothstep(.025,.112,sampleWidth));
      float streak=.29+.45*bank+.48*clump.r+.43*clump.g+close*(.19*straw+.132*cut);
      vec3 dry=vec3(1.09,.99,.87),old=vec3(.48,.55,.46);
      float age=smoothstep(.29,.77,bank+.24*clump.g);
      diffuseColor.rgb*=mix(old,dry,age)*clamp(streak,.42,1.38);
    `)
  }
  skins.set(base,m)
  return m
}
const milled=new WeakMap()
export function weatherRoof(group,M){
  for(const mesh of group.children){
    const base=mesh.material
    if(base===M.thatch||base===M.rush)mesh.material=material(base)
    if(base===M.timber||base===M.wood||base===M.pale){
      const aligned=!!mesh.geometry.attributes.uv,beams=aligned?milled:skins
      if(!beams.has(base)){
        const beam=base.clone()
        beam.customProgramCacheKey=()=>base.customProgramCacheKey()+(aligned?'-hewn':'-beam')
        beam.onBeforeCompile=shader=>{
          base.onBeforeCompile(shader)
          if(aligned){
            shader.vertexShader='varying vec2 timberUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntimberUV=uv;')
            shader.fragmentShader='varying vec2 timberUV;\n'+shader.fragmentShader.replace('if(face.y>.71)st.y*=.61;','st=timberUV;')
          }
          shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            vec2 weatherUV=wpos.xz+wpos.y*vec2(.031,.085);
            vec2 weathered=texture2D(patina,weatherUV*.27).ar;
            float tide=1.-smoothstep(-1.21,-.73,wpos.y+.19*(weathered.x-.5));
            float moss=1.-smoothstep(-.4,.88,wpos.y+weathered.x*.23);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.72,.52),moss*smoothstep(.24,.84,weathered.y));
            diffuseColor.rgb*=(.64+.52*weathered.x+.24*weathered.y)*(1.-.61*tide);
          `)
        }
        beams.set(base,beam)
      }
      mesh.material=beams.get(base)
    }
  }
  return group
}
