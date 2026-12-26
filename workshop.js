import {jadeMaterial} from './jade.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { buildingTools } from './settlement.js'

// An imagined work day at the jade workshop. The arrangement of the benches,
// debris and implements serves the film, rather than mapping a specific trench.
export function workshop(M){
  const {builder,roof,pot,rnd}=buildingTools(M)
  const {wood,timber,pale,rope,thatch,clay,plaster,stone,terra,linen,rush}=M
  const nephrite=jadeMaterial({color:0x718c76,scale:1.65,roughness:.29})
  const B=builder('真武宫 · 玉石作坊',2231)
  const {box,post,solid,beam,face}=B
  const Y=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0),q=a=>new T.Quaternion().setFromAxisAngle(Y,a)
  const rock=new T.DodecahedronGeometry(1)
  const {cos,sin,PI}=Math
  const rounded=(m,x,y,z,w,h,d,r,a=0)=>solid(m,new RoundedBoxGeometry(w,h,d,1,r),x,y,z,1,1,1,q(a))
  const loop=(m,x,y,z,r,w)=>solid(m,new T.TorusGeometry(r,w,5,28),x,y,z,1,1,1,new T.Quaternion().setFromAxisAngle(X,Math.PI/2))
  // Sharp spalls with a single high ridge, a wide striking end and a paper-thin tip.
  function flakes(x,y,z,n,a,b,k) {
    for(let i=0;i<n;i++){
      const d=k*(.099+rnd()*.701),X=x+(rnd()-.5)*a,Z=z+(rnd()-.5)*b
      const angle=rnd()*6.283,r=.125+rnd()*.39,l=.211+rnd()*.54
      const p=(u,h,v)=>[X+d*(u*cos(angle)+v*sin(angle)),y+d*h,Z+d*(v*cos(angle)-u*sin(angle))]
      const t=p(.96,.01,.031),left=p(-.44,.015,r),right=p(-.31,.026,-r)
      const a0=p(-.19,.059+.115*rnd(),-.016),a1=p(l,.072,0),end=p(-.566,.082,.021)
      const mat=i%6===0?stone:nephrite
      face(mat,t,a1,left)
      face(mat,a1,a0,end,left)
      face(mat,t,right,a1)
      face(mat,a1,right,end,a0)
      face(mat,end,right,left)
    }
  }
  function stool(x,z,w,d,h){
    const fine=h<.5
    const board=(X,Y,Z,W,H,D,R,m)=>fine?rounded(m,X,Y,Z,W,H,D,R):box(m,X,Y,Z,W,H,D)
    for(const s of [-1,1]){
      const xt=x+s*w*.392
      for(const j of [-1,1]){
        const end=z+j*d*.319
        beam(timber,[xt+s*.03,-.017,end+j*.033],[xt,h-.058,end],.098,.094,11)
        beam(wood,[xt,h-.123,end],[xt+s*.094,h-.123,end],.028,.028,9)
        if(fine){
          for(let k=0;k<6;k++)loop(rope,xt+s*.006,h-.173-k*.007,end+j*.009,.049,.0039)
        }
      }
      board(xt,h-.124,z,.118,.073,d*.981,.009,timber)
      board(x,h-.108,z+s*d*.356,w*.943,.052,.062,.007,timber)
    }
    for(let i=-1;i<=1;i++) {
      const Z=z+i*d/3
      board(x,h-.04,Z,w+.019*rnd(),.079,d/3-.005,.008,i===1?wood:timber)
      for(const s of [-1,1]) post(timber,x+s*w*.392,h-.008,Z,.0089,.012,10)
      if(fine)for(let k=0;k<13;k++){
        const side=k%2?1:-1,q=x+side*(w*.5-rnd()*.136),v=Z+(rnd()-.5)*d*.29
        face(timber,[q,h,v],[q-side*(.01+rnd()*.071),h+.0009,v+.005],[q,h,v+.0024])
      }
    }
  }
  function cloth(){
    const cols=39, rows=26
    const p=(u,v)=>{
      const bulge=Math.pow(2*Math.abs(v-.5),6)
      const dy=bulge*(.003*cos(u*22+v)+.004*sin(u*38-v*6))
      return [1.433+(u-.5)*.945+.022*v+.008*sin(v*6.03+u),.364+dy+.0012*sin(16*u+3*v),1.636+(v-.5)*.423+.044*(u-.5)+.009*sin(7*u+3*v)]
    }
    for(let i=0;i<cols;i++){
      const u=i/cols,v=(i+1)/cols
      for(let j=0;j<rows;j++){
        const a=j/rows,b=(j+1)/rows
        face(j===1||j===24?rope:linen,p(u,a),p(u,b),p(v,b),p(v,a))
      }
    }
    for(const side of [0,1]){
      for(let j=0;j<109;j++){
        const u=j/109,a=p(side,u),d=p(side,(j+.463)/109)
        const b=[a[0]+(2*side-1)*(.007+rnd()*.018),.361,a[2]+(rnd()-.5)*.012]
        face(j%5?linen:rope,a,b,d)
      }
    }
  }
  function jadeRing(x,y,z,r) {
    // Thin polished disc with eased inner arris and fine concentric tooling cuts.
    const profile=[[.332,.007],[.317,.055],[.322,.134],[.36,.157],[.492,.151],[.503,.141],[.517,.15],
      [.827,.15],[.847,.136],[.858,.148],[.929,.147],[.978,.13],[1,.086],[.994,.041],[.96,.009],[.34,.007]]
    const g=new T.LatheGeometry(profile.reverse().map(([a,b])=>new T.Vector2(r*a,r*b)),56)
    solid(nephrite,g,x,y,z)
    loop(nephrite,x,y+.151*r,z,.73*r,.0017)
  }
  function mat(x,z){
    for(let j=0;j<38;j++) {
      const Z=z-.526+j*.0283
      const offset=.018*sin(j*3.37)
      for(let k=0;k<8;k++){
        const u=x-.673+k*.167
        const h=.012+.003*cos(k*1.672+j*.62)
        const y=.011+.003*sin(k*1.177+j*.929)
        face(j%6?rush:rope,[u+offset,h,Z],[u+offset,h,Z+.027],[u+.168+offset,y,Z+.027],[u+.168+offset,y,Z])
      }
    }
    for(let i=-4;i<=4;i++){
      const X=x+i*.158
      beam(rope,[X,.016,z-.538],[X,.016,z+.552],.009,.009,5)
    }
  }
  function grindstone(x,z){
    const n=21
    const contour=[]
    for(let i=0;i<n;i++){
      const a=i*2*PI/n
      contour.push([Math.sign(cos(a))*Math.abs(cos(a))**.71*(.46+.04*rnd()), Math.sign(sin(a))*Math.abs(sin(a))**.713*(.306+.031*rnd())])
    }
    const pt=(i,a,h)=>[x+contour[i%n][0]*a,h,z+contour[i%n][1]*a]
    const levels=[[-.043,.963],[.09,1],[.24,.962],[.309,.895],[.364,.862],[.352,.649]]
    for(let i=0;i<n;i++){
      for(let k=1;k<levels.length;k++){
        const [a,u]=levels[k-1],[b,v]=levels[k]
        face(stone,pt(i,u,a),pt(i,v,b),pt(i+1,v,b),pt(i+1,u,a))
      }
      face(stone,pt(i,.649,.352),[x,.346,z],pt(i+1,.649,.352))
    }
  }
  function basket(x,z,r){
    const count=26
    const pt=(j,t,ripple=0)=>{
      const a=2*PI*j/count,rad=r*(.754+t*.268)+ripple
      return [x+rad*sin(a),.011+r*.692*t,z+rad*cos(a)]
    }
    for(let i=0;i<count;i++) {
      face(thatch,pt(i,0),pt(i+1,0),[x,.014,z])
      beam(wood,pt(i,0),pt(i,1),.013,.014,5)
      for(let j=0;j<12;j++){
        const d=(i+j)%2===0?.007:-.007
        face(j%3?rope:rush,pt(i,j/12,d),pt(i+1,j/12,-d),pt(i+1,(j+.96)/12,-d),pt(i,(j+.96)/12,d))
      }
    }
    for(const t of [.018,.629,.692])loop(rope,x,.011+r*t,z,r*(.754+t*.387),.009)
    for(let j=0;j<9;j++) {
      const a=PI*2*j/9,b=j%2?.558:.363
      solid(j%3?stone:nephrite,rock,x+sin(a)*r*b,r*(.394+.22*rnd()),z+cos(a)*r*b,r*.313,r*.224,r*.299,q(rnd()*6))
    }
  }
  // Thin bifurcated blade, stepped teeth on both shoulders, open perforation.
  function zhang(x,y,z,a,scale){
    const s=new T.Shape()
    s.moveTo(-.395,-.037).lineTo(-.242,-.037).lineTo(-.236,-.07)
    for(let i=0;i<4;i++)s.lineTo(-.224+i*.019,-.065).lineTo(-.215+i*.019,-.085)
    s.lineTo(-.134,-.061).quadraticCurveTo(.086,-.054,.389,-.119)
      .quadraticCurveTo(.361,-.043,.318,.019).lineTo(.406,.081)
      .quadraticCurveTo(.167,.064,-.134,.059)
    for(let i=0;i<4;i++)s.lineTo(-.156-i*.019,.084).lineTo(-.166-i*.019,.062)
    s.lineTo(-.242,.071).lineTo(-.242,.037).lineTo(-.395,.037).closePath()
    const hole=new T.Path()
    hole.absarc(-.284,0,.0125,0,Math.PI*2,false)
    s.holes.push(hole)
    const blade=new T.ExtrudeGeometry(s,{depth:.015,bevelSize:.003,bevelThickness:.0023,bevelSegments:5,curveSegments:20})
    const rot=q(a).multiply(new T.Quaternion().setFromAxisAngle(X,-Math.PI/2))
    solid(nephrite,blade,x,y,z,scale,scale,scale,rot)
  }
  // The camera begins here, slightly above the plane of the polished stone.
  stool(1.43,1.60,1.13,.69,.36)
  cloth()
  zhang(1.4,.367,1.602,.194,1.07)
  jadeRing(1.722,.366,1.794,.083)
  for(let i=0;i<3;i++)loop(rope,1.036,.369+.008*i,1.35,.064+i*.003,.005)
  beam(wood,[1.012,.379,1.843],[1.492,.379,1.773],.028,.028,16)
  beam(M.bronze,[1.459,.379,1.777],[1.584,.379,1.759],.013,.013,13)
  for(const offset of [0,.278])for(let j=0;j<14;j++){
    const x=1.092+offset+j*.005
    const z=1.843-(x-1.012)*.146
    beam(rope,[x,.379,z],[x+.0044,.379,z-.0007],.031,.031,10)
  }
  for(let i=0;i<2;i++)rounded(nephrite,1.52,.368+i*.016,1.353,.29,.016,.046,.002,-.16+i*.23)
  for(let j=0;j<7;j++){
    const r=.008+rnd()*.006
    loop(j%3?nephrite:stone,1.216+.017*j,.366,1.367+.031*cos(j*1.13),r,.003)
  }
  for(let j=0;j<5;j++){
    const x=.99+.023*j
    const len=.074+rnd()*.052
    beam(j%3?wood:rope,[x,.385,1.414],[x-.012,.366,1.414+len],.009,.009,7)
  }
  flakes(1.899,.364,1.635,46,.137,.197,.043)
  flakes(1.053,.365,1.754,28,.14,.071,.023)
  flakes(1.517,.364,1.816,73,.171,.053,.007)
  flakes(1.637,.364,1.436,36,.156,.071,.013)
  pot(B,terra,1.99,0,1.05,.167)
  for(let i=0;i<4;i++)post(wood,1.982+rnd()*.092,.18,1.04+rnd()*.05,.31+rnd()*.12,.012,5)

  // A compacted work apron. Its perimeter drops into the surrounding turf.
  const apron=[]
  for(let j=0;j<37;j++){
    const a=j/37*PI*2
    apron.push([Math.sign(cos(a))*Math.abs(cos(a))**.812*(8.96+rnd()), .004,
      -1.763+Math.sign(sin(a))*Math.abs(sin(a))**.785*(4.82+rnd()*.66)])
  }
  for(let j=0;j<37;j++){
    const a=apron[j],b=apron[(j+1)%37]
    const heel=([x,y,z])=>[x*1.089,-.042,z*1.17]
    face(M.sand,a,[0,.004,-1.763],b)
    face(M.sand,a,b,heel(b),heel(a))
  }
  for(let j=0;j<180;j++){
    const x=(rnd()-.5)*11.9,z=(rnd()-.5)*3.98
    if(Math.abs(x-Math.round(x/3.12)*3.12)<.716)continue
    const d=.003+.028*rnd()
    solid(j%4?stone:clay,rock,x,.005,z,d,d*.461,d*.751,q(rnd()*6))
  }
  // Leave clear centres for the three moving figures and their working space.
  for(const [x,z] of [[-3.15,-.48],[0,0],[3.12,-.72]]){
    if(x!==0){
      // Each artisan carries a small working stone. Keep the rough blocks
      // beside the mat, clear of the hands and the travel of the abrader.
      const side=Math.sign(x),u=x+1.54*side,v=z+1.03
      grindstone(u,v)
      rounded(nephrite,u,.388,v,.42,.064,.136,.009,.07)
      box(wood,u-.083,.375,v+.147,.34,.038,.039)
    }
    mat(x,z-.07)
    flakes(x-.69,.005,z+.79,72,.37,.65,.093)
    flakes(x+.69,.005,z+.62,64,.46,.41,.081)
    if(x>0){
      basket(x+.938,z+.255,.261)
      pot(B,thatch,x+.793,.004,z-.219,.137)
    }else if(x<0) {
      basket(x+.925,z+.107,.309)
      pot(B,terra,x+1.358,.004,z-.231,.159)
      pot(B,thatch,x+1.551,.004,z+.022,.122)
    }else pot(B,terra,x+.85,.004,z+.12,.217)
    if(x>0)basket(x-.957,z+.247,.17)
    else for(let j=0;j<3;j++)loop(rope,x-.966,.016+.019*j,z+.24,.147+j*.008,.012)
    if(x<0)continue
    for(let j=0;j<5;j++)beam(j%2?timber:wood,[x-1,.037+j*.032,z+1.33+rnd()*.071],[x-.311,.036+j*.032,z+1.318+rnd()*.049],.042,.051,7)
    for(const d of [-.926,-.403]){
      const binding=new T.TorusGeometry(.094,.0038,5,18)
      for(let i=0;i<3;i++)solid(rope,binding,x+d+i*.008,.099,z+1.351,.713,1,1,q(Math.PI/2))
    }
  }

  // A rear weaving-and-daub wall, bamboo racks, an open canopy and two side sheds.
  box(clay,0,.024,-4.55,19.1,.12,5.1)
  beam(timber,[-9.6,.044,-1.993],[9.6,.043,-1.993],.096,.086,9)
  for(let j=-9;j<=9;j++)post(wood,j*.973,-.026,-1.938,.149,.042,7)
  for(const s of [-1,1]){
    box(plaster,s*5.19,1.63,-6.31,8.19,3.19,.22)
    box(clay,s*5.18,.47,-6.17,8.2,.89,.15)
    box(plaster,s*9.28,1.39,-4.42,.21,2.79,4.05)
    for(let j=0;j<12;j++)post(wood,s*(1.19+.72*j),.08,-6.08,3.22,.064,6)
    for(let i=0;i<3;i++)box(wood,s*5.1,.94+i*.79,-6.024,8.01,.087,.112)
    // Rolled bamboo screens, stakes and shallow shelves for finished jade.
    for(let j=0;j<22;j++){
      const X=s*(1.38+.158*j)
      box(j%5?wood:timber,X,.447,-6.064,.147,.679+rnd()*.112,.061)
    }
    for(let j=0;j<18;j++){
      const y=1.08+j*.072
      beam(j%4?rope:timber,[s*1.283,y,-5.89],[s*4.424,y+.034*sin(j*1.55),-5.881],.051,.047,6)
    }
    for(let j=0;j<4;j++){
      const X=s*(1.398+j*.955)
      post(timber,X,.952,-5.861,1.531,.039,7)
      beam(wood,[X,.982,-5.917],[X,1.222,-5.564],.067,.059,7)
    }
    box(timber,s*2.855,1.221,-5.706,3.252,.083,.414)
    for(let i=0;i<6;i++) {
      const x=s*(1.583+i*.453)
      if(i===(s<0?0:3)||i===5)pot(B,terra,x,1.257,-5.68,.083+.092*rnd())
      else if(i===1&&s>0){
        for(let j=0;j<5;j++)beam(wood,[x-.273,1.282+j*.054,-5.69],[x+.388,1.274+j*.058,-5.748],.058,.062,6)
      } else {
        for(let j=0;j<1+Math.floor(rnd()*3);j++){
          const r=.102+rnd()*.041
          solid(i%2?stone:nephrite,rock,x,1.274+r*.31+j*.085,-5.701,r*1.384,r*.447,r,q(rnd()*3))
        }
      }
    }
    for(let i=0;i<32;i++){
      const x=s*(4.88+i*.103)
      post(pale,x,.64,-5.889,1.84+rnd()*.32,.027,5)
    }
    for(let i=0;i<12;i++)box(rope,s*6.47,.84+i*.117,-5.858,3.29,.059,.041)
    for(const x of [1.11,5.01,9.25]){
      for(const z of [-6.3,-2.09])post(timber,s*x,.03,z,3.32,.119,9)
      beam(wood,[x*s,3.18,-6.89],[x*s,3.18,-1.51],.19)
      beam(wood,[x*s,2.47,-2.11],[x*s-s*.72,3.26,-2.11],.13)
      box(timber,s*x,3.086,-2.091,.517,.214,.499)
      box(wood,s*x,3.091,-1.836,.121,.131,.088)
      beam(timber,[s*x,2.483,-2.11],[s*x,3.23,-2.971],.168,.148,7)
      beam(wood,[s*x,.076,-2.09],[s*x,.167,-2.09],.331,.325,10)
      for(let j=0;j<3;j++)post(rope,x*s,2.86+j*.061,-2.09,.058,.139,8)
    }
    stool(s*3.1,-3.69,3.13,.85,.73)
    zhang(s*3.3,.733,-3.61,.12,1.21)
    for(let i=0;i<3;i++)pot(B,i%2?terra:stone,s*(1.98+i*.33+rnd()*.102),.724,-3.91+rnd()*.143,.097+.061*rnd())
    for(let j=0;j<6;j++)beam(wood,[s*4.338,.747+j*.042,-3.862],[s*3.782,.746+j*.043,-3.55+rnd()*.168],.047,.046,6)
    flakes(s*3.54,.732,-3.467,32,.413,.219,.09)
    for(let i=0;i<13;i++){
      const h=.21+rnd()*.48
      solid(i%3?stone:nephrite,rock,s*(5.6+rnd()*2.21),.22+rnd()*.19,-3.74+rnd()*.84,h,h*.75,h*.84,q(rnd()*6))
    }
    for(let i=0;i<7;i++)pot(B,i%2?terra:thatch,s*(5.56+rnd()*3.64),0,-.91+rnd()*1.17,.22+rnd()*.235)
    for(let i=0;i<11;i++)beam(i%2?wood:pale,[s*(5.64+i*.15),0,-1.53],[s*(5.82+i*.11),2.54+rnd()*.85,-2.29],.101,.101,7)
    for(const k of [0,1]){
      const z=-4.91+k*1.66
      beam(timber,[s*9.34,1.84,z],[s*5.1,1.84,z],.18)
      for(let j=0;j<6;j++)box(wood,s*(5.73+.6*j),1.95,z,.56,.11,1.22)
    }
  }
  for(const z of [-2.13,-6.27])box(timber,0,3.2,z,19.66,.22,.2)
  for(let i=-20;i<=20;i++)beam(wood,[i*.47,3.31,-1.35],[i*.47,3.31,-6.94],.103,.103,7)
  roof(B,0,3.71,-4.32,20.08,6.64,2.61,.9,2)
  for(let i=0;i<60;i++){
    const s=i%2?1:-1, r=.13+rnd()*.198
    solid(i%4?stone:nephrite,rock,s*(4.71+rnd()*3.71),.072+rnd()*.18,.24+rnd()*1.44,r,.75*r,r*.8,q(rnd()*Math.PI*2))
  }
  return B.finish()
}
