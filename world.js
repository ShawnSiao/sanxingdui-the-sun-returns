import {standards} from './standards.js'
import {castingCourt} from './kiln.js'
import {recesses} from './casting.js'
import * as T from 'three'
import {V,seeded,combine,makeWheel,bindTusk} from './metal.js'
import {makeTree} from './tree.js'
import {makeMask} from './mask.js'
import {makeStatue} from './statue.js'
import {landscape,put,instances,bend} from './land.js'
import {landing} from './landing.js'
import {braziers} from './brazier.js'
import {makeSanctuary} from './sanctuary.js'
import {settlement} from './settlement.js'
import {workshop} from './workshop.js'
import {neighbours} from './assembly.js'
import {gather} from './spectators.js'
import {makePeople} from './people.js'
import {treasure} from './treasure.js'
import {offerings,fallingCowrie} from './offerings.js'
import {effigy,woodenBody} from './effigy.js'
import {kneeling} from './altar.js'
import {smooth} from './light.js'
const pi=Math.PI,rand=seeded(9325)
function tusk(M){
  const curve=new T.CatmullRomCurve3([V(.42,1.98,.053),V(.185,2.25,.425),V(-.105,2.565,.49),V(-.258,2.948,.334),V(-.31,3.223,.037)])
  const g=new T.TubeGeometry(curve,40,1,18,false),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    let u=Math.floor(i/19)/40,c=curve.getPointAt(u),r=.062*Math.pow(1-u,.57)
    const v=V().fromBufferAttribute(p,i).lerp(c,1-r)
    p.setXYZ(i,v.x,v.y,v.z)
  }
  g.computeVertexNormals()
  return bindTusk(new T.Mesh(g,M.ivory),curve,M)
}
function procession(M,town,scene,temple,hall,shop,U){
  const {person,update}=makePeople(M)
  const r=seeded(6381),earth=-.014,deck=2.4
  let id=32
  const actor=(where,role,x,y,z,yaw=pi,s=.983)=>put(where,person(role,id++),x,y,z,yaw,s)
  for(const boat of town.sails)actor(boat,'paddler',0,.293,1.15,0,1)
  actor(scene,'watch',-128.088,-.47,-114.881,-2.43)
  actor(scene,'watch',-126.645,.09,-113.23,-2.37)
  actor(scene,'watch',-122.485,.09,-112.111,pi)
  actor(scene,'watch',-119.013,-.47,-113.876,-1.72)
  for(let [x,z,a] of [[0,0,0],[-3.15,-.48,.17],[3.12,-.72,-.35]])actor(shop,'artisan',x,.014,z,a)
  // A reed mat makes the ground plane clear even during a full prostration.
  const mats=[],guards=[]
  function kneel(x,y,z,a){
    mats.push([x+.177*Math.sin(a),y,z+.177*Math.cos(a),a])
    actor(temple,'bow',x,y+.019,z,a)
  }
  for(let s of [-1,1]){
    actor(hall,'bearer',s*3.72,3.215,15)
    actor(hall,'watch',s*1.57,3.29,5.15,0)
    for(let j=0;j<4;j++){
      guards.push(actor(temple,'bearer',s*(3.75+r()*.26),earth,19.1+j*5.24,-s*1.76).position)
      kneel(s*(2.81+r()*.12),earth,17.7+j*3.9,pi+s*.66)
    }
    for(let j=0;j<3;j++){
      kneel(s*(4.78+j*1.36),deck,6.38+r()*.24,pi+s*.69)
      actor(temple,'watch',s*(5.66+j*2.41),deck,.54+j*.19,s*-1.03)
    }
  }
  actor(temple,'priest',1.71,deck,6.24,-2.41)
  actor(temple,'pour',-2.7,deck,4.728,0,1)
  kneel(-1.04,deck,7.5,pi-.39)
  kneel(1.02,deck,7.62,pi+.45)
  const mat=new T.Group()
  const board=(m,x,y,z,w,h,d)=>put(mat,new T.Mesh(new T.BoxGeometry(w,h,d),m),x,y,z)
  board(M.rush,0,.009,0,.791,.018,1.185)
  for(let s of [-1,1]){
    board(M.rope,s*.378,.013,0,.029,.014,1.202)
    board(M.timber,0,.014,s*.575,.801,.014,.022)
    for(let i=0;i<3;i++)board(M.rope,0,.018,s*(.49+i*.022),.753,.003,.008)
  }
  instances(temple,combine(mat),mats)
  const march=put(temple,new T.Group(),0,earth,18.6)
  for(let k=0;k<7;k++)for(let s of [-1,1]){
    actor(march,'walk',s*(1.09+.107*Math.sin(2.3*k+s)+r()*.284),0,1.86*k+r()*.538+.121*s,pi,.94+.09*r())
  }
  const {cohorts,placed}=gather(town,earth,deck,guards)
  // Craftspeople work on the packed earth, with their hands over the mould.
  const founders=put(scene,new T.Group(),86,earth,-249)
  put(founders,person('founder',128),-1.12,0,0)
  put(founders,person('helper',125),2.43,0,-.48,-1.64)
  put(founders,person('watch',126),-3.61,0,-.301,.37)
  const crossings=put(scene,new T.Group(),-147,4.02,bend(-147))
  const walkers=[put(crossings,person('walk',136),-.68,0,0,Math.PI),put(crossings,person('walk',137),.41,0,0,0)]
  for(const s of [-1,1])put(crossings,person('watch',s===1?139:138),1.09,0,s*5.2,1.74)
  const audience=neighbours(scene,cohorts,U)
  return {count:placed.length+id-32+7,update(t,c,animate=true){
    if(c)audience.update(t,c.pos,c)
    if(!animate)return
    const run=Math.min(10.6,Math.max(-10.6,t-14))
    walkers[0].position.z=-run
    walkers[1].position.z=run+ .12
    crossings.visible=true;founders.visible=true
    march.position.z=18.6+Math.max(0,56-t)
    update(t)
  }}
}
function lamps(scene,U,spots){
  const v=[],a=[],g=new T.BufferGeometry()
  // Travel by relays rather than a circular wipe. Two lines run to the
  // south gate. The east and west lines meet the outer ramparts. The river
  // crossing and the far palace receive the signal from the northern line.
  const gates=[[0,8,106.5],[0,22,107.57],[0,58,109.22],[0,106,110.95],
    [0,190,113.4],[0,-51,110.1],[0,-114,112.6],[-68,-191,115.4],[-68,-257,117.84]]
  for(const s of [-1,1]){
    for(const x of [48,106,163,202]){
      gates.push([s*x,22,107.57+x*.031],[s*x,-116,112.63+x*.025])
    }
    gates.push([s*207,180,116.44],[s*168,-250,120.09],[s*158,-351,121.29])
  }
  for(let [x,y,z,r] of spots){
    v.push(x,y,z)
    let time=Infinity
    for(const [u,w,start] of gates)time=Math.min(time,start+.05*(Math.abs(x-u)+Math.abs(z-w)))
    if(Math.abs(x)===5.2&&z>=18)time=107.49+(z-18)*.034
    if(y<1.7&&Math.abs(x)>12)time+=.48
    a.push(r,time+rand()*(r===2.12?.09:.46),rand()*397)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('lamp',new T.Float32BufferAttribute(a,3))
  const glow=new T.Points(g,new T.ShaderMaterial({
    depthWrite:false,blending:T.AdditiveBlending,transparent:true,uniforms:U,
    vertexShader:`
      attribute vec3 lamp;uniform vec2 res;uniform float clock;varying float lit;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float flame=sin(lamp.z+clock*9.)*.158+.844+sin(lamp.z*2.+clock*23.)*.081;
        float fuel=.54+.81*fract(lamp.z*.6);
        float l=clock-lamp.y;
        lit=smoothstep(0.,.37+.47*fract(lamp.z*.34),l)*flame*fuel*(.93+.19*sin(1.17*clock+lamp.z));
        p.xy+=vec2(.021*sin(clock*5.+lamp.z),.069*flame)*min(lamp.x,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(res.y*lamp.x*1.94/max(.01,-p.z),4.5,231.);
      }`,
    fragmentShader:`
      varying float lit;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float r=length(q);
        float t=exp(-r*18.)+exp(-r*7.6)*.097; r=length(q*vec2(1.5,.69));
        gl_FragColor=vec4((vec3(7.5,1.93,.25)*t+vec3(10.,6.5,2.)*exp(-r*44.))*(1.-smoothstep(.26,.456,length(q)))*lit,1.);
      }`
  }))
  scene.add(glow);return glow
}
function haze(scene,U){
  let pos=[],params=[]
  for(let i=0;i<615;i++){
    let x=(rand()-.5)*382,z=rand()*513-326
    if(i%4===0){z=(rand()-.5)*24+5;x=(i%8?7:-7)+rand()*1.4}
    if(i%5===0){x=-174+rand()*110;z=bend(x)+rand()*24-12}
    if(i>519){x=85.9+rand()*1.34;z=-250.66+rand()*1.13}
    pos.push(x,Math.abs(x)<10?2.68:1.74,z)
    params.push(rand(),rand(),rand())
  }
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('part',new T.Float32BufferAttribute(params,3))
  scene.add(new T.Points(g,new T.ShaderMaterial({depthWrite:false,transparent:true,uniforms:U,
    vertexShader:`attribute vec3 part;uniform float clock;uniform vec2 res;varying float f; varying float seed;
      void main(){
        float j=fract(part.x+clock*.069);
        seed=part.z;f=.065*sin(j*3.14159);
        vec3 w=position+vec3(j*j*8.+.48*j*sin(clock*.69+seed*67.),j*(4.+part.y*9.),j*3.);
        if(distance(position.xz,vec2(86.82,-250.12))<1.3){
          w=position+vec3(j*j*4.54+.24*j*cos(clock*.81+seed*21.),j*9.,j*.7);
          f*=.45;
        }
        vec4 p=modelViewMatrix*vec4(w,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=min(570.,res.y*(2.1+j*8.)/max(.01,-p.z));
      }`,
    fragmentShader:`uniform float late,night,clock;uniform sampler2D tex;varying float f;varying float seed;
      void main(){
        vec2 q=gl_PointCoord-.5;
        vec2 off=q*.322+seed+vec2(.011,.021)*clock;
        float v=texture2D(tex,off).r*.66+texture2D(tex,off*2.7).a*.34;
        v=smoothstep(.266,.679,v);
        gl_FragColor=vec4(mix(vec3(.89,.77,.55),vec3(.9,.45,.21),late)*(1.-.92*night),f*(1.-smoothstep(.06,.5,length(q)))*v*2.);
      }`
  })))
}

import {emblems} from './birdritual.js'
export function world({scene,M,U}){
  const source=document.getElementById('shadows')
  const plates=JSON.parse(source.textContent)
  source.remove()
  const town=landscape(scene,M,U,settlement(M))
  standards(scene,M,U)
  const hall=put(scene,new T.Group(),-68,0,-267)
  const shop=put(scene,workshop(M),68,0,-249)
  const hearth=castingCourt(M,U)
  put(scene,hearth.root,86,-.014,-249)
  const temple=put(scene,new T.Group())
  put(scene,makeSanctuary(M))
  put(scene,landing(M))
  put(scene,braziers(M,U))
  const {staff,box,tiger}=treasure(M)
  const plank=(group,m,x,y,z,w,h,d)=>put(group,new T.Mesh(new T.BoxGeometry(w,h,d),m),x,y,z)
  plank(hall,M.red,0,4.07,5.87,2.24,.134,.91)
  plank(hall,M.black,0,4.15,5.87,2.29,.047,.96)
  for(let s of [-1,1])for(let j of [-1,1])plank(hall,M.timber,s*.89,3.68,5.87+j*.32,.114,.78,.12)
  put(hall,box,-.09,4.174,5.91,.12)
  put(hall,staff,-.82,4.174,5.68,.12)
  put(hall,tiger,.515,4.174,6.19,-.14)
  plank(hall,M.red,.52,4.221,6.168,.139,.096,.027).rotation.y=-.14
  put(temple,recesses(plates.mask,combine(makeMask(M))),0,5.55,-1.66,0,.345)
  const tree=put(temple,recesses(plates.tree,combine(makeTree(M))),0,2.4,4,0,.99)
  const statue=put(temple,recesses(plates.statue,combine(makeStatue(M))),3.1,2.4,5.6,-.35,2.62/3)
  const ivory=tusk(M)
  statue.add(ivory)
  put(temple,combine(makeWheel(M)),0,15.58,-7.82,0,.85/2.78)
  put(temple,offerings(M),-2.7,2.4,5.4)
  // Keep each individual shell from rest in the bowl to rest in the zun.
  // The local origin of the bowl is its pouring lip, not its centre.
  const shells=Array.from({length:13},(_,i)=>{
    const m=put(temple,new T.Group())
    m.add(fallingCowrie(M,i))
    const a=2.399963*i,d=.067*Math.sqrt((i+.5)/13)
    const end=V(-2.7+d*Math.sin(a),3.492+.009*Math.cos(a),5.4+d*Math.cos(a))
    const release=56.963+.196*i+.051*Math.sin(i*8.15)
    const radius=.018*Math.sqrt(i+.5)
    const X=Math.sin(a)*radius,Z=Math.cos(a)*radius+.023
    const roll=Math.atan2(X,Z)
    const start=V(-2.7+X*.29,3.951,5.353)
    const flight=Math.sqrt((start.y-end.y)/4.9)
    return t=>{
      const u=t-release
      if(u<0){
        const f=smooth((u+.41)/.41),angle=.293+.928*smooth((t-56.6)/3.15)
        const x=X*(1-.71*f),z=Z*(1-f)+.132*f
        const q=Math.hypot(x,z)/.128
        const h=-.061+.038*q*q+.035*q**6
        m.position.set(x,h,z-.129).applyAxisAngle(axisX,angle).add(lip)
        m.rotation.set(angle-Math.atan(1.2*q*q),roll*(1-f),x*7)
      }else{
        const landing=Math.min(1,u/flight),v=Math.max(0,u-flight),hop=Math.min(1,v/.087)
        m.position.lerpVectors(start,end,landing*(.84+.16*hop))
        m.position.y=start.y-4.9*(landing*flight)**2+4.9*.087**2*hop*(1-hop)
        m.rotation.set((1-hop)*(.4*Math.sin(i)+6.28*(landing-1)),i*4-Math.min(flight,u)*8+hop*.42,(1-hop)*.48*Math.cos(i+u*7))
      }
    }
  })
  const axisX=V(1,0,0),lip=V(-2.7,3.94,5.348)
  plank(temple,M.timber,0,5.55,-1.97,.48,.14,.31)
  plank(temple,M.timber,-1.98,2.566,1.42,1.12,.33,.94)
  put(temple,kneeling(M),-1.98,2.731,1.42,.52)
  const {head,bird,eye,pendant,phoenix}=emblems(M)
  // Three pairs stand on the main floor. The outer pair stands beyond
  // the rail on top of the side gallery boards, 617 + 51.5 mm higher.
  const faces=[]
  const tiers=[[1.49,0,.151,0],[2.49,0,.245,.11],[3.46,0,.31,-.052],[4.97,.6685,.438,.076]]
  for(const [i,[x,rise,yaw,turn]] of tiers.entries()){
    const pair=[],base=2.71+rise
    for(const s of [-1,1]){
      pair.push([s*x,base,-6.21,-s*yaw])
      faces.push([s*x,base,-6.21,-s*(yaw+turn)])
      put(temple,bird.clone(),s*x,base+1.77,-6.21,-s*(yaw+turn))
      put(temple,phoenix.clone(),s*x,base-.22,-5.77)
      if(i===0)plank(temple,M.red,s*2.395,2.555,-6.21,2.91,.31,.86)
      if(rise)plank(temple,M.red,s*x,2.555+rise,-6.21,1.09,.31,.86)
    }
    instances(temple,woodenBody(M,i),pair)
  }
  instances(temple,effigy(M),faces)
  for(let s of [-1,1]){
    let x=s*4.65
    plank(temple,M.timber,x,2.04,11.53,.155,4.06,.155)
    put(temple,head.clone(),x,4.05,11.53,.11*s)
    plank(temple,M.red,x,3.6,11.56,.67,.33,.16)
    put(temple,eye.clone(),x,3.475,11.65)
    put(temple,pendant.clone(),x,3.27,11.64)
    for(let k=0;k<6;k++){
      town.torches.push([s*(4.2+k*2.45),3.62,9.39,1.95])
      plank(temple,M.timber,s*(4.2+k*2.45),2.97,9.39,.09,1.14,.09)
    }
    for(let i=0;i<5;i++){
      town.torches.push([s*(2+i*3.2),7.25,-1.67,2.2])
      town.torches.push([-68+s*(2+i*6.1),6.1,-257,3.7])
    }
  }
  const pilgrims=procession(M,town,scene,temple,hall,shop,U)
  const beacon=new T.Group(),line=[]
  const turn=(m,profile)=>beacon.add(new T.Mesh(new T.LatheGeometry(
    profile.map(([r,y])=>new T.Vector2(r,y)),16),m))
  turn(M.timber,[[.089,-.026],[.082,.173],[.059,1.572],[.061,1.648]])
  turn(M.stone,[[.173,-.033],[.164,.076],[.134,.122],[.072,.134]])
  turn(M.bronze,[[.06,1.54],[.072,1.61],[.143,1.67],[.18,1.761],[.186,1.78],[.172,1.78],[.151,1.74],[0,1.705]])
  turn(M.black,[[.163,1.742],[.143,1.782],[.089,1.798],[0,1.812]])
  for(let i=0;i<5;i++)turn(i===2?M.lip:M.rope,[[.064,1.41+i*.025],[.069,1.42+i*.025],[.065,1.434+i*.025]])
  for(let s of [-1,1])for(let z=18;z<192;z+=4.6)line.push([s*5.2,0,z])
  for(const [x,y,z] of town.torches)if(y===1.842)line.push([x,0,z])
  instances(temple,combine(beacon),line)
  const wings=herons(scene,M)
  const glow=lamps(scene,U,town.torches.concat(town.windows))
  haze(scene,U);dust(scene,U)
  for(let root of [temple,hall,shop])root.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
  const markers=tree.userData.birds

  return {homes:town.homes,inhabitants:pilgrims.count,markers,update(t,c){
    ivory.visible=!c.emptyHands
    town.update(t);wings(t,c)
    hearth.root.visible=c.pos.distanceTo(hearth.root.position)<220
    if(hearth.root.visible)hearth.update(t)
    const {pos,aim}=c
    hall.visible=pos.distanceTo(hall.position)<67
    shop.visible=pos.distanceTo(shop.position)<225
    temple.visible=pos.distanceTo(temple.position)<238||aim.distanceTo(temple.position)<27
    glow.visible=t>106.48
    pilgrims.update(t,c,hall.visible||temple.visible||shop.visible||U.sea.value||c.pos.x< -105)
    for(const drop of shells)drop(t)
  }}
}
import {egret} from './flock.js'
function herons(scene,M){
  const flight=put(scene,new T.Group()),shoal=put(scene,new T.Group())
  const random=seeded(2134),y=-1.164
  const bank=new T.SphereGeometry(1,18,12)
  for(let i=0;i<62;i++){
    const x=-134.2+random()*14.3,z=bend(x)-8.46+random()*1.1
    const rock=put(shoal,new T.Mesh(bank,i%3?M.stone:M.earth),x,-1.35,z)
    rock.scale.set(.24+random()*.83,.071+random()*.23,.201+random()*.28)
  }
  const flock=Array.from({length:9},(_,i)=>{
    const {root,update}=egret(M)
    const x=-134.28+i*1.56,z=bend(x)-7.637-.51*Math.cos(i*4.3)
    const stone=put(shoal,new T.Mesh(bank,M.stone),x,y-.184,z)
    stone.scale.set(.47,.184,.246)
    for(const m of [root,stone]){m.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})}
    const scale=1.26+.17*random(),angle=.5+.37*random()
    root.scale.setScalar(scale)
    flight.add(root)
    // A standing egret springs up before the feet tuck back. The last bird
    // waits almost a second after the first, with no camera-relative spawn.
    const takeoff=15.17+i*.089+.088*random()
    return t=>{
      const d=t-takeoff,age=Math.max(0,d),tip=smooth((d+.22)/.49)
      const pace=age*(.43+.57*smooth(age/1.58))
      const height=age*(1.23+.92*smooth(age/1.14))
      const yaw=-Math.PI/2-angle+.115*Math.sin(age*2+i)
      root.position.set(x+pace*(4.53+.227*i),y+.36*scale+height-.067*Math.sin(Math.PI*smooth((d+.236)/.236)),z+pace*(3.82-.186*i))
      root.rotation.set(.246*tip,yaw+.16*Math.sin(t*2+i)*(1-tip),.153*tip*Math.sin(t*2.76+i),'YXZ')
      update(t*.93,i*2.135,tip,smooth((d-.03)/.55))
    }
  })
  return (t,c)=>{
    shoal.visible=c.pos.distanceToSquared(V(-127,0,-131))<460**2
    flight.visible=shoal.visible&&t<52
    if(flight.visible)for(const fly of flock)fly(t)
  }
}

// Floating fibres and hearth dust. Density falls off at the nearest focal plane.
function dust(scene,U){
  let g=new T.BufferGeometry(),vertices=[],seeds=[],r=seeded(9157)
  for(let i=0;i<4200;i++){
    const [x,y,z,w,h,d]=i<2800?[0,5.1,1.9,17,6.11,22]:i<3400?[-68,4.98,-260,8.4,4.35,7.1]:[0,1.4,31,12,3.62,31]
    vertices.push(x+(r()-.5)*w,y+(r()-.5)*h,z+(r()-.5)*d)
    seeds.push(r(),r()*135)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('seed',new T.Float32BufferAttribute(seeds,2))
  const mat=new T.ShaderMaterial({
    uniforms:U,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
    uniform float clock,focus,dof;
    uniform vec2 res;
    attribute vec2 seed;
    varying float visibility;
    void main(){
      float k=seed.y;
      vec3 v=position+vec3(.41*cos(k+clock*.41)+.263*sin(k+clock*.71),.65*cos(clock*.343+4.*k),.49*sin(k+clock*.54));
      vec4 p=modelViewMatrix*vec4(v,1.);
      float z=max(.01,-p.z);
      gl_Position=projectionMatrix*p;
      float blur=clamp(dof*abs(focus-z)/z,0.,.94);
      gl_PointSize=clamp(res.y*(.0012+.002*seed.x)/z,1.,3.)+res.y*.014*blur;
      visibility=(.014+.37*pow(max(0.,sin(clock*1.71+k)),4.))*(1.-smoothstep(6.,18.,z))*smoothstep(.19,.61,z)/(1.+blur*7.);
    }`,
    fragmentShader:`
    varying float visibility;
    void main(){
      float t=length(gl_PointCoord-.5);
      gl_FragColor=vec4(vec3(1.,.73,.39)*visibility*(1.-smoothstep(.06,.48,t)),1.);
    }`
  })
  scene.add(new T.Points(g,mat))
}
