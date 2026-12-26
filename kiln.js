import {fireVolume} from './brazier.js'
import {castpieces} from './castpieces.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {buildingTools} from './settlement.js'
import {put} from './land.js'
import {V} from './metal.js'

// Speculative casting court. The mould bench sits under a pitched shelter.
// The hearth stands in the open, two metres clear of the reed roof.
export function castingCourt(M,U){
  const {builder,roof,rnd,pot}=buildingTools(M)
  const B=builder('Casting court',39428),{box,post,beam,solid,face}=B
  const {stone,clay,terra,earth,black,wood,timber,rope,linen,bronze,lip}=M
  const {cos,sin,PI}=Math,turn=PI*2
  const yAxis=V(0,1,0),xAxis=V(1,0,0),grain=new T.DodecahedronGeometry(1,0)
  function spin(m,x,y,z,profile,n=36,lobe=0){
    const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const a=Math.atan2(p.getZ(i),p.getX(i)),h=p.getY(i)
      const f=1+lobe*(sin(a*3+.5)+sin(7*a+h*4)*.53+sin(11*a-h*9)*.34)
      p.setXYZ(i,p.getX(i)*f,h,p.getZ(i)*f)
    }
    g.computeVertexNormals();solid(m,g,x,y,z)
  }
  const ring=(m,x,y,z,r,h)=>solid(m,new T.TorusGeometry(r,h,6,40),x,y,z,1,1,1,new T.Quaternion().setFromAxisAngle(xAxis,PI/2))
  const slab=(m,x,y,z,w,h,d,r=.014)=>solid(m,new RoundedBoxGeometry(w,h,d,2,r),x,y,z)
  const chip=(m,x,y,z,w,h,d)=>solid(m,grain,x,y,z,w,h,d,new T.Quaternion().setFromEuler(new T.Euler(.24*rnd(),rnd()*6,.13*rnd())))
  for(const x of [-5.12,-3.14,-1.49]){
    for(const z of [-3.33,1.48]){
      post(stone,x,-.05,z,.27,.229,9);post(timber,x,.2,z,3.01,.112,13)
      for(let j=0;j<7;j++)ring(rope,x,2.79+.022*j,z,.116,.012)
      beam(wood,[x,2.31,z],[x,3.15,z+(z>0?-.91:.91)],.121)
    }
    beam(timber,[x,3.06,-3.87],[x,3.06,1.99],.18,.18,9)
  }
  for(const z of [-3.33,1.48])beam(wood,[-5.49,2.977,z],[-1.21,2.977,z],.19,.19,8)
  roof(B,-3.32,3.592,-.93,4.89,6.39,1.38,1.27,2)
  for(let j=0;j<69;j++)post(j%6?wood:timber,-5.09,0,-3.35+j*.071,2.7+rnd()*.18,.034)
  for(const y of [.6,1.37,2.43])box(timber,-5.04,y,-.89,.09,.097,4.9)
  for(let i=0;i<39;i++){
    const x=-5.15+i*.274
    post(i%4?wood:timber,x,-.03,-4.52,1.75+rnd()*.31,.136,9)
    if(i%6===0)post(black,x,-.03,-4.33,2.22,.143)
  }
  for(const y of [.31,1.56])box(wood,.12,y,-4.364,10.77,.154,.134)
  // Drying racks, clay valves, charcoal, mallets and sacrificial casting runners.
  for(const y of [.45,.98,1.55]){
    box(timber,-3.24,y,-2.89,3.38,.062,.72)
    for(let j=0;j<9;j++){
      const x=-4.68+.356*j,z=-2.94+rnd()*.14
      if(j%4===1)pot(B,terra,x,y+.031,z,.153)
      else {
        slab(j%3?clay:terra,x,y+.215,z,.306,.367,.22,.046)
        spin(earth,x,y+.372,z,[[.06,0],[.07,.081],[.034,.081],[.03,.005]],14)
      }
    }
  }
  for(const x of [-4.88,-1.61])for(const z of [-3.18,-2.58])post(wood,x,0,z,1.83,.052)
  // The parting surface under the rammer is exactly 750 mm above grade.
  const mx=-1.12,mz=.54
  for(let j=0;j<2;j++)slab(stone,mx,-.01+.115+j*.23,mz,.638,.23,.505,.048)
  for(let i=0;i<3;i++)slab(i===1?earth:clay,mx+(i-1)*.169,.60,mz,.168,.3,.34,.009)
  for(let i=0;i<6;i++){
    const y=.483+.011*i+.118*(i>2)
    for(const s of [-1,1]){
      beam(rope,[mx-.26,y,mz+s*.172],[mx+.26,y,mz+s*.172],.011,.011,6)
      beam(rope,[mx+s*.256,y,mz-.175],[mx+s*.256,y,mz+.175],.011,.011,6)
    }
  }
  // New bronze components rest on the heavy bench.
  slab(timber,-3.37,.767,.46,2.72,.138,.884,.016)
  for(const x of [-4.534,-2.224])for(const z of [.164,.756])post(wood,x,0,z,.702,.104)
  for(let j=0;j<12;j++)pot(B,j%3?terra:earth,2.69+j%4*.596,0,-3.53+Math.floor(j/4)*.55,.183+rnd()*.088)
  for(let j=0;j<62;j++) {
    const x=3.74+rnd()*.55,z=-.82+Math.floor(j/10)*.483,y=.051+(j%10)*.098
    beam(j%5?timber:wood,[x-.73,y,z],[x+.76,y,z+.08],.091,.091,8)
  }
  for(let j=0;j<260;j++){
    const a=rnd()*turn,r=Math.sqrt(rnd()),k=.04+.069*rnd()
    chip(black,2.68+cos(a)*r,.032+.58*(1-r)**1.4,1.81+sin(a)*r*.83,k,k*.69,k*.91)
  }
  const x=.82,z=-1.12
  for(let j=0;j<560;j++){
    const a=rnd()*turn,r=.71+rnd()**1.5*2.31,dx=x+cos(a)*r,dz=z+sin(a)*r
    if((dx<-.39&&dz>-.71)||Math.abs(dx-x)<.42&&dz>-.5)continue
    const k=.013+rnd()**3*.076
    chip(j%4?black:terra,dx,.004,dz,k,k*.49,k*.72)
  }
  for(let j=0;j<17;j++){
    const a=j*turn/17
    chip(stone,x+.71*cos(a),.119,z+.71*sin(a),.215,.207,.169)
  }
  // Fire-reddened shaft with an open fire mouth, vitrified rim, paired tuyeres.
  spin(earth,x,0,z,[[.78,-.023],[.816,.2],[.689,.6],[.621,1.24],[.561,1.79],[.51,1.84],[.428,1.81],[.453,1.187],[.02,1.17]],64,.019)
  spin(terra,x,0,z,[[.7,.597],[.622,1.31],[.617,1.357],[.582,1.424],[.526,1.43]],53,.015)
  spin(black,x,0,z,[[.579,1.69],[.59,1.748],[.552,1.862],[.409,1.86],[.417,1.48]],48,.025)
  for(let j=0;j<35;j++){
    const a=j*turn/35,u=.688+.038*rnd()
    chip(j%3?earth:terra,x+cos(a)*u,.451,z+sin(a)*u,.111,.241,.115)
  }
  for(const s of [-1,1]){
    beam(terra,[x+s*.39,.78,z-.34],[x+s*1.36,.469,z-.9],.211,.211,15)
    beam(black,[x+s*1.36,.469,z-.9],[x+s*1.81,.491,z-1.22],.153,.153,11)
    slab(wood,x+s*1.826,.241,z-1.49,.518,.47,.94,.04)
    for(let j=0;j<5;j++)slab(j%2?black:timber,x+s*1.826,.521+j*.06,z-1.49,.56-.028*j,.073,.92-.06*j,.033)
  }
  // Ceramic chute on a masonry buttress ends over a vented clay pouring cup.
  slab(stone,x,.455,-.315,.321,.921,.51,.067)
  // Rectangular sections keep the trough open along its entire length.
  function rail(m,s,y,w,h){
    solid(m,new RoundedBoxGeometry(w,h,.786,2,.011),x+s,y,-.271,1,1,1,new T.Quaternion().setFromAxisAngle(xAxis,.208))
  }
  rail(terra,0,.99,.26,.109)
  for(const s of [-1,1])rail(earth,s*.101,1.054,.057,.136)
  const rz=.219
  slab(stone,x,.091,rz,.836,.194,.63,.043)
  for(let i=-1;i<=1;i++){
    slab(i?terra:earth,x+.198*i,.391,rz,.196,.411,.436,.035)
    if(i)spin(clay,x+.198*i,.568,rz+.068,[[.059,0],[.047,.15],[.029,.15],[.031,.01]],20,.057)
  }
  for(let j=0;j<2;j++){
    const y=.246+j*.239
    for(const s of [-1,1]){
      beam(earth,[x-.309,y,rz+s*.222],[x+.309,y,rz+s*.222],.054,.064)
      beam(earth,[x+s*.304,y,rz-.223],[x+s*.304,y,rz+.223],.03,.06)
    }
  }
  spin(terra,x,.562,rz,[[.119,0],[.114,.048],[.185,.159],[.181,.176],[.147,.178],[.076,.071],[.068,.004]],44,.023)
  // Heat-spalled clay at the lip, charcoal, vitrified drips and binding.
  for(let j=0;j<184;j++){
    const a=rnd()*turn,r=.455+.085*rnd(),k=.009+.027*rnd()**2
    chip(j%8===1?terra:black,x+r*cos(a),1.846+rnd()*.017,z+r*sin(a),k*1.3,k*.79,k)
  }
  for(let j=0;j<46;j++){
    const a=rnd()*turn,k=rnd()*.053+.018
    chip(j%3===1?terra:black,x+.162*cos(a),.728+rnd()*.006,rz+.162*sin(a),k*.324,k*.264,k*.387)
  }
  for(let j=0;j<60;j++){
    const sign=j%2?1:-1,u=rnd(),r=.006+.013*rnd()
    chip(j%5?black:terra,x+sign*(.081+rnd()*.03),1.044+.151*u,.121-.736*u,r,r*.66,r*1.62)
  }
  for(let j=0;j<63;j++){
    const u=rnd(),sign=j%2?1:-1
    const w=.002+.005*rnd(),a=V(x+sign*.129,1.028+.153*u,.112-.731*u)
    const b=a.clone().add(V(sign*.004,-rnd()*.053,rnd()*.009))
    beam(j%7===0?bronze:black,a.toArray(),b.toArray(),w,w*.6,6)
  }
  for(let j=0;j<51;j++){
    const v=.06+.144*rnd(),a=rnd()*turn
    let r=.013+.033*rnd()**2
    chip(j%6?terra:earth,mx+.29*Math.sign(cos(a))+cos(a)*v,.008,mz+sin(a)*(.23+v),r,r*.47,r)
  }
  const root=B.finish()
  put(root,castpieces(M),-3.37,.836,.46)
  const liquid=new T.ShaderMaterial({uniforms:{clock:U.clock,grain:U.tex},side:T.DoubleSide,
    vertexShader:`varying vec3 p;varying vec3 N;varying vec3 ray;uniform float clock;
    void main(){
      p=position;
      float fall=smoothstep(.053,.18,p.z)*smoothstep(.54,.73,p.y);
      float wobble=sin(clock*18.+p.y*34.)+.44*sin(clock*44.+p.y*19.);
      p.x*=1.+.062*fall*wobble;
      p.x+=.0027*fall*sin(clock*12.+p.y*9.);
      N=normalMatrix*normal;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      ray=mv.xyz;gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`varying vec3 p;varying vec3 N;varying vec3 ray;uniform float clock;uniform sampler2D grain;
    void main(){
      float u=clock*1.72+p.y*2.19-p.z*1.89;
      vec2 f=vec2(p.x*6.+.041*sin(7.*u),u*.43);
      vec2 sparks=texture2D(grain,f).ra;
      float stria=texture2D(grain,f*vec2(2.7,1.84)+sparks*.18).r;
      float edge=1.-abs(dot(normalize(ray),normalize(N)));
      float oxide=smoothstep(.53,.77,sparks.x*.71+stria*.44+.108*edge);
      float freeSurface=1.-smoothstep(.12,.51,p.y);
      float boiling=.5+.5*sin(164.*length(p.xz)-clock*30.);
      float heat=clamp(.74+.37*stria-.18*edge-.6*oxide+freeSurface*(.12*boiling-.165),.0,1.);
      vec3 light=vec3(2.36+heat*7.1,.107+pow(heat,2.6)*2.5,.013+pow(heat,5.)*.59);
      gl_FragColor=vec4(mix(light,vec3(.659,.077,.012),.73*oxide*oxide),1.);
    }`})
  const melt=put(root,new T.Group())
  const glowing=(g,x,y,z,m=liquid)=>{const obj=put(melt,new T.Mesh(g,m),x,y,z);obj.castShadow=false;return obj}
  const stream=new T.CatmullRomCurve3([V(0,1.167,-.62),V(0,1.08,-.154),V(0,1.023,.111),V(0,.959,.172),V(0,.819,.207),V(0,.644,rz)])
  const g=new T.TubeGeometry(stream,56,.025,12,false)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const u=Math.floor(i/13)/56,pt=stream.getPointAt(u),k=T.MathUtils.smoothstep(u,.56,.79)
    pos.setX(i,pos.getX(i)*(2.09-1.29*k))
    pos.setY(i,pt.y+(pos.getY(i)-pt.y)*(.525+.475*k))
  }
  g.computeVertexNormals()
  glowing(g,x,0,0)
  glowing(new T.CylinderGeometry(.119,.067,.054,39),x,.668,rz)
  const spray=[]
  for(let i=0;i<17;i++){
    const a=turn*rnd(),speed=.21+.36*rnd()
    const bead=glowing(new T.IcosahedronGeometry(.0016+rnd()*.0021,1),x,.699,rz)
    spray.push({bead,a,speed,d:rnd()*.441,vy:.42+.65*rnd()})
  }
  const hot=put(root,new T.Mesh(new T.CylinderGeometry(.437,.419,.097,51),liquid),x,1.719,z)
  const furnaceTime={value:109}
  const fire=put(root,fireVolume({clock:furnaceTime,tex:U.tex}),x,1.745,z)
  fire.scale.setScalar(.49)
  fire.castShadow=false
  const plume=new T.BufferGeometry(),pts=[],attr=[]
  for(let i=0;i<388;i++){
    const a=turn*rnd(),r=Math.sqrt(rnd())*.37
    pts.push(x+cos(a)*r,1.766,z+sin(a)*r);attr.push(rnd(),rnd(),rnd())
  }
  plume.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  plume.setAttribute('ember',new T.Float32BufferAttribute(attr,3))
  const sparks=new T.ShaderMaterial({uniforms:{clock:U.clock,res:U.res},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 ember;uniform float clock;uniform vec2 res;varying float alpha;varying float ash;
    void main(){
      float t=fract(clock*(.39+ember.x*.64)+ember.y);
      vec3 p=position;ash=step(.79,ember.z);
      p.y+=t*(.65+3.46*ember.x);p.x+=.116*sin(11.*t+ember.x*73.)*t+.49*t*t;p.z+=.239*sin(t*8.+ember.y*54.)*t;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(mix(.011+.016*ember.z,.53+t*.74,ash)*res.y/-mv.z,1.,res.y*.4);
      alpha=pow(1.-t,2.)*(.5+ember.z);
    }`,
    fragmentShader:`varying float alpha; varying float ash;
      void main(){vec2 v=gl_PointCoord*2.-1.;float d=dot(v,v);
      gl_FragColor=vec4(mix(vec3(9.,2.1,.06),vec3(.24,.158,.104),ash),max(0.,1.-d)*max(0.,1.-d)*alpha*mix(.92,.105,ash));}`})
  const flecks=new T.Points(plume,sparks);flecks.frustumCulled=false;root.add(flecks)
  return {root,update(t){
    furnaceTime.value=109+t*1.26
    const tap=T.MathUtils.smoothstep(t,39.48,40.12)
    g.setDrawRange(0,Math.floor(tap*56)*72)
    melt.children[1].visible=tap>.98
    for(const {bead,a,speed,d,vy} of spray){
      const age=(t-40.132+d)%.441
      bead.visible=t>40.132&&age<2*vy/9.81
      if(!bead.visible)continue
      bead.position.set(x+cos(a)*speed*age,.699+vy*age-4.905*age*age,rz+sin(a)*speed*age)
      bead.scale.y=1.+.88*Math.abs(vy-9.81*age)
    }
    hot.position.y=1.714+.013*sin(t*8)
  }}
}
