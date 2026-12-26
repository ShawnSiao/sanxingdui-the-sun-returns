import * as T from 'three'
import {buildingTools} from './settlement.js'
import {V,seeded} from './metal.js'

// Woven eye and wing motifs. The textile design and ceremonial layout are
// imagined, not presented as excavated fabric or a known liturgy.
function brocade(kind,seed){
  const reverse=kind%2, wing=kind>=2
  const w=256,h=768,p=new Uint8Array(w*h*4),random=seeded(seed)
  const crimson=wing?[97,38,25]:[135,47,27],hemp=[207,158,96],char=[48,34,24],pale=wing?[132,101,73]:[205,189,152]
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h,x=Math.abs(2*u-1),y=(v-.322)*3.18
    let ink=reverse?pale:crimson,light=reverse?crimson:hemp,dark=char
    const edge=Math.max(x,Math.abs(2*v-1)**3)
    const a=Math.abs(y-.22*x*x),ring=Math.hypot(x,y)
    // An upswept eye inside the paired hooked feathers.
    if(x<.78&&a<.069+.32*(1-x*x/.64))ink=light
    if(x<.73&&a<.262*(1-x*x/.55))ink=dark
    if(x<.61&&a<.201*(1-x*x/.375))ink=light
    if(ring<.208)ink=dark
    if(ring<.137)ink=reverse?hemp:crimson
    if(ring<.088)ink=char
    if(x<.7&&Math.abs(y+.48-.538*x*x)<.041)ink=light
    if(v>.491&&v<.83){
      const k=3.4*v+.317*x
      if(x<.77&&((k*5)%1<.47))ink=dark
      if(x<.72&&((k*5)%1<.195))ink=light
      if(x<.064)ink=light
    }
    if(wing){
      // Interleaved wing and lozenge bands at the windward part of the route.
      const q=.96*x+1.31*Math.abs(y-.15)
      ink=reverse?char:crimson
      if(q<.78)ink=light
      if(q<.672)ink=char
      if(q<.515)ink=hemp
      if(q<.422)ink=crimson
      if(q<.30)ink=dark
      if(q<.161)ink=hemp
      if(x<.741&&v>.49&&v<.849){
        const f=(4.56*v+.399*x*x+.663*x)%1.
        if(f<.139||f>.238&&f<.31||x<.042)ink=hemp
        if(x>.256&&Math.abs(f-.604)<.23*(x-.217))ink=reverse?crimson:char
      }
      if(v<.28&&q>.823&&x<.65&&Math.abs(q-.87)<.04)ink=hemp
    }
    if(edge>.791)ink=dark
    if(edge>.82&&edge<.852||edge>.938&&edge<.969)ink=light
    if(x>.851&&x<.94&&Math.sin((v*31+x*2)*Math.PI)>.24)ink=light
    if(v>.837&&v<.891&&Math.abs((x*4)%1-.5)<(v-.835)*8)ink=light
    const streak=.049*Math.sin(94*u+12*Math.sin(u*24))+.023*Math.cos(218*v+u)+.047*Math.sin(v*17+u*33)
    const dye=1-.14*v**6-.097*(Math.sin(i*951.64)+1)*.5
    const g=dye*(.939+.17*random()+streak)+.064*Math.cos(i*Math.PI)+.072*Math.cos(j*Math.PI)+.065*Math.sin(31*u+Math.cos(v*8))
    const k=4*(j*w+i)
    for(let c=0;c<3;c++)p[k+c]=Math.min(255,Math.round(g*ink[c]))
    p[k+3]=255
  }
  const map=new T.DataTexture(p,w,h)
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true
  map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true
  return map
}
export function standards(scene,M,U){
  const {builder,rnd}=buildingTools(M)
  const B=builder('Standards and drums',74551),{post,beam,solid,box}=B
  const cloth=[0,1,2,3].map(k=>new T.MeshStandardMaterial({map:brocade(k,7877+k),roughness:.935,side:T.DoubleSide}))
  const groups=cloth.map(()=>({xyz:[],uv:[],idx:[],wind:[]}))
  const {timber,stone,wood,rope,bronze,lip,linen,black,red}=M
  const aroundX=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2)
  const ring=(m,x,y,z,r,b)=>solid(m,new T.TorusGeometry(r,b,5,25),x,y,z,1,1,1,aroundX)
  function fan(x,y,z,w,h,angle,light,phase){
    const {xyz,uv,idx,wind}=groups[+light],cs=Math.cos(angle),sn=Math.sin(angle)
    const at=(u,v,f=0)=>{
      const dx=(u-.5)*w
      const fold=.039*Math.sin(u*18+v*1.67+phase)+.014*Math.sin(u*46-v*3.2)
      const dz=w*(fold*(.17+.83*Math.min(1,v*7))+.123*v*v+.119)+f
      return [x+cs*dx+sn*dz,y-h*v-.041*Math.sin(Math.PI*u),z+cs*dz-sn*dx]
    }
    const rail=(u,dy=0,dz=0)=>[x+cs*(u-.5)*w+sn*dz,y+dy,z-sn*(u-.5)*w+cs*dz]
    beam(wood,rail(-.073),rail(1.073),.085,.085,9)
    for(const s of [-1,1]){
      const crown=z===-249.38?[x+s*.084,y+.183,z-.69]:rail(.5+s*.044,.183)
      beam(rope,crown,rail(.5+s*.388),.027,.027,6)
      beam(rope,rail(.5+s*.482),rail(.5+s*.541),.101,.101,8)
    }
    for(let i=0;i<=6;i++){
      const u=i/6
      for(const s of [-1,1])beam(rope,rail(u+.012*s,.017,.021),at(u,0),.022,.022,6)
    }
    const base=xyz.length/3,n=30,m=41
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const u=i/n,v=j/m
      const tail=v**10*(.094*(Math.sin(u*9.425)**2)+.013*Math.cos(i*2+phase)-.041)
      const q=base+i*(m+1)+j
      xyz.push(...at(u,v+tail));uv.push(u,v);wind.push(v,phase,u,angle)
      if(i<n&&j<m)idx.push(q,q+1,q+m+1,q+m+1,q+1,q+m+2)

    }
    for(let j=0;j<60;j++){
      const k=xyz.length/3,i=j%2?Math.min(n,(j+1)/2):j/2
      const u=i/n,point=base+i*(m+1)+m
      const a=V().fromArray(xyz,point*3),b=a.clone().add(V(.013,0,0)),c=a.clone().add(V(.04,-.052-.19*rnd(),.021))
      xyz.push(...a.toArray(),...b.toArray(),...c.toArray())
      for(let l=0;l<3;l++){wind.push(1,phase,u,angle);uv.push(.977,.21)}
      idx.push(k,k+1,k+2)
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<10;i++){
      const x=s*5.394,z=20.3+9.2*i,h=7.14+1.28*(i%3===0)-.081*i
      post(stone,x,-.05,z,.216,.235,9)
      post(timber,x,.127,z,h+.278,.101,10)
      for(const y of [.447,1.618,h-1.27,h+.082]){
        post(bronze,x,y,z,.21,.115,12)
        for(let j=0;j<3;j++)ring(j===2?lip:rope,x,y+.032*j,z,.118,.017)
      }
      post(bronze,x,h+.36,z,.519,.062,9)
      const ringShape=new T.TorusGeometry(.236,.044,7,28)
      solid(lip,ringShape,x,h+.572,z)
      solid(bronze,new T.OctahedronGeometry(1),x,h+.63,z,.108,.356,.116)
      fan(x,h,z,1.484+.155*(i%2),h*(.619+.052*Math.sin(i*5.4)),-s*(.37+.126*Math.sin(i*1.8)), [0,1,2,0,3,1,0,2,1,0][i],i*.98+s)
    }
    for(const distance of [7.05,15.54,36.46]){
      const x=-68+s*distance
      fan(x,10.86,-249.38,2.091,5.69,.0,distance===15.54?1:distance>19?2:0,distance*.31)
      solid(lip,new T.TorusGeometry(.364,.047,8,30),x,12.09,-250.07)
      post(bronze,x,11.77,-250.07,.91,.061,11)
    }
    // Two lines of standards run up the open edges of the palace forecourt.
    for(let j=0;j<4;j++){
      const x=-68+s*15.556,z=-239.1+j*4.86,h=8.12-j*.559
      post(stone,x,-.08,z,.45,.3,10);post(timber,x,.1,z,h+.54,.128,11)
      post(lip,x,h+.47,z,.355,.131,10)
      fan(x,h,z,1.85,h*.658,-s*.61,[1,2,0,3][j],1.17*j+s)
    }
    for(const [d,z,r] of [[8.76,15.3,.963],[12.74,15.31,.74],[16.74,15.37,1.03]]){
      const x=(z<0?-68:0)+s*d,y=1.58*r
      for(const u of [-1,1]){
        post(wood,x+u*r*1.13,0,z,2.94*r,.109)
        beam(timber,[x+u*r*1.13,0,z+.889],[x+u*r*1.13,y,z],.12,.12,8)
        beam(timber,[x+u*r*1.13,0,z-.889],[x+u*r*1.13,y,z],.12,.12,8)
        for(const h of [.28,y,2.72*r])ring(rope,x+u*r*1.13,h,z,.112,.026)
      }
      box(red,x,2.78*r,z,2.77*r,.15,.23)
      beam(bronze,[x-r*1.251,y,z],[x+r*1.251,y,z],.113,.113,9)
      // Rawhide lacing crosses the shell between pegged hoops.
      for(let k=0;k<26;k++){
        const a=k*Math.PI/13,b=(k+1)*Math.PI/13
        const lug=(t,u)=>[x+1.016*r*Math.cos(t),y+1.016*r*Math.sin(t),z+u*.403*r]
        beam(rope,lug(a,-1),lug((a+b)/2,1),.022,.022,6)
        beam(rope,lug(b,-1),lug((a+b)/2,1),.022,.022,6)
      }
      const drum=(a,b)=>new T.CylinderGeometry(a,a,b,48)
      solid(red,drum(r,.808*r),x,y,z,1,1,1,aroundX)
      for(const u of [-1,1]){
        solid(linen,drum(.955*r,.024),x,y,z+u*.423*r,1,1,1,aroundX)
        solid(black,new T.TorusGeometry(r*.954,.052,8,48),x,y,z+u*.421*r)
        for(let k=0;k<38;k++){
          const a=k*Math.PI/19
          solid(lip,new T.OctahedronGeometry(.039),x+.906*r*Math.cos(a),y+.906*r*Math.sin(a),z+u*.447*r)
        }
      }
    }
  }
  scene.add(B.finish())
  for(const [i,{xyz,idx,uv,wind}] of groups.entries()){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('flutter',new T.Float32BufferAttribute(wind,4))
    g.setIndex(idx);g.computeVertexNormals()
    const mesh=new T.Mesh(g,cloth[i])
    mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
    for(const m of [mesh.material,mesh.customDepthMaterial]){
      m.onBeforeCompile=shader=>{
        shader.uniforms.processionTime=U.clock
        if(m===mesh.material){
          shader.vertexShader='varying vec3 fabric;\n'+shader.vertexShader.replace('#include <project_vertex>','fabric=transformed;\n#include <project_vertex>')
          shader.fragmentShader='varying vec3 fabric;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
            #include <normal_fragment_maps>
            vec3 folds=normalize(cross(dFdx(fabric),dFdy(fabric)));
            normal=normalize(mix(normal,mat3(viewMatrix)*folds,.61));`)
        }
        shader.vertexShader='uniform float processionTime;attribute vec4 flutter;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          // A common gust sweeps from the south gate towards the drums.
          // Delay the lower edge relative to the tied header. Use the same
          // displacement for the shadow pass and the loose fringe.
          float p=flutter.x,u=flutter.z;
          float gustTime=processionTime+position.z*.081-position.x*.032-.53*p;
          float gust=.49+.31*sin(gustTime*2.05)+.2*sin(gustTime*3.56+.67);
          float t=gustTime*3.03+flutter.y*.61;
          float tail=p*p;
          float wave=sin(t-3.27*p+.67*sin(8.*u+t*.63));
          float curl=sin(13.1*u+3.27*p-t*1.31);
          float billow=sin(3.14159*u)*(.38+.62*gust);
          vec2 normalAxis=vec2(sin(flutter.w),cos(flutter.w));
          vec2 wind=vec2(1.,.41)*tail*(.17+.32*gust);
          wind.x+=p*(.087*wave+.038*curl);
          wind.y+=p*(.214*wave+.057*curl+.144*billow);
          // Keep the cloth on the windward side of the timber.
          float pole=1.-smoothstep(.087,.311,abs(u-.5));
          wind+=normalAxis*pole*max(0.,-dot(normalAxis,wind)-.07*tail);
          transformed.xz+=wind;
          transformed.y+=.16*dot(wind,wind)+tail*(.065*gust+.059*curl)+.027*p*wave;`)
      }
    }
    g.computeBoundingSphere();g.boundingSphere.radius+=.94
    mesh.castShadow=mesh.receiveShadow=true;mesh.name='Cloth standards';scene.add(mesh)
  }
}
