import * as T from 'three'
import { bend, width } from './land.js'
import { buildingTools } from './settlement.js'
import {sheaves,weatherRoof} from './sheaves.js'

// Axes run along the south bank. The two levels of decking lie at -0.47 and
// +0.09 m. The lower edge remains outside the six-metre navigation corridor.
export function landing(M){
  const {builder,roof,pot,rnd}=buildingTools(M)
  const B=builder('南岸船埠',15841)
  const {beam,post,box,face,solid}=B
  const {wood,timber,pale,rope,thatch,bamboo,rush,terra,clay,linen,flag}=M
  const tau=Math.PI*2, bank=x=>bend(x)+width(x), x0=-124
  const yaw=-Math.atan((bank(x0+1)-bank(x0-1))/2)
  const floor=.09, ledge=-.47,water=-1.23
  const horizontal=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2)

  function hoop(m,x,y,z,r,gauge,n=16){
    solid(m,new T.TorusGeometry(r,gauge,5,n),x,y,z,1,1,1,horizontal)
  }
  function cord(points,r=.024,n=12,m=rope){
    const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
    solid(m,new T.TubeGeometry(path,n,r,5),0,0,0)
  }
  function pile(x,z,h,d,wrap=false){
    const bottom=-3.64, wet=water+.17+rnd()*.1
    const tilt=(rnd()-.5)*.076
    beam(timber,[x-tilt,bottom,z],[x,wet,z],d,d,9)
    beam(wood,[x,wet-.03,z],[x+tilt*.29,h,z],d*.94,d*.94,9)
    post(timber,x,wet-.041,z,.089,d*.513,9)
    post(pale,x+tilt*.29,h-.016,z,.022,d*.382,9)
    if(wrap)for(let i=0;i<4;i++)hoop(rope,x,h-.145-i*.033,z,d*.49,.019,11)
  }

  // Closely spaced supports with bracing, split planks and exposed beam ends.
  for(const z of [-.93,.76,2.59]){
    beam(timber,[-6.94,-.17,z],[6.94,-.17,z],.258,.249,8)
    for(let i=-3;i<=3;i++)pile(i*2.13,z,-.194,.254)
  }
  for(let i=0;i<61;i++){
    const x=(i-30)*.221
    box(i%7===2?pale:wood,x,floor-.066,.913+(rnd()-.5)*.062,.211,.132,3.88+rnd()*.085)
    if(i%3===0)for(const z of [-.91,2.54])post(timber,x,floor-.006,z,.014,.026,6)
  }
  for(let i=0;i<6;i++){
    const X=(i-3)*2.13
    beam(wood,[X,-1.57,-1.072],[X+2.14,-.2,-1.072],.122)
  }
  for(const z of [-1.27,-2.227])box(timber,0,-.677,z,13.63,.206,.19)
  for(let i=0;i<55;i++){
    const x=(i-27)*.242
    box(i%4===0?timber:wood,x,ledge-.059,-1.717,.234,.118,1.371+rnd()*.04)
  }
  const moorings=[-6.41,-4.83,-2.135,0,2.135,4.27,6.405]
  for(const [i,x] of moorings.entries()){
    const z=-2.303+(rnd()-.5)*.054
    pile(x,z,ledge+.49+rnd()*.36,.264,true)
    if(i+1<moorings.length)beam(wood,[x,-1.45,-2.33],[moorings[i+1],-.644,-2.33],.121)
  }
  // Two steps to the loading apron.
  for(const x of [-2.15,3.64]){
    for(let i=0;i<2;i++)box(i?wood:pale,x,ledge+.102+.19*i,-1.44+.261*i,1.28,.151,.298)
    for(const s of [-1,1])beam(timber,[x+.55*s,ledge,-1.56],[x+.55*s,.001,-1],.118)
  }
  cord([[-6.4,.008,-2.325],[-5.62,-.204,-2.389],[-4.83,-.034,-2.302]],.029)
  cord([[2.12,-.046,-2.282],[2.94,-.29,-2.334],[4.27,-.014,-2.301]],.027)
  cord([[-6.4,-.126,-2.311],[-6.62,-.496,-2.433],[-6.66,-1.45,-2.508]],.024)
  for(const [x,y,z] of [[-5.29,ledge,-1.72],[-1.04,ledge,-1.58],[.64,floor,-.31],[5.86,ledge,-1.72]]){
    for(let i=0;i<5;i++)hoop(rope,x+.03*rnd(),y+.024+.032*i,z,.186+.047*rnd(),.021)
    cord([[x,y+.16,z+.21],[x-.21,y+.152,z+.05],[x-.3,y+.021,z-.115],[x-.441,y+.024,z-.086]],.018)
  }

  // The timber gangway meets the dry bank between the old trees.
  for(let i=0;i<7;i++){
    const x=-2.87+i*.252
    const board=new T.BoxGeometry(.24,.107,3.46+rnd()*.06)
    solid(i%3?wood:pale,board,x,-.014,4.44,1,1,1,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.03))
  }
  for(let i=0;i<8;i++)box(timber,-2.11,.073-i*.011,3+i*.412,1.73,.052,.069)
  for(const s of [-1,1]){
    const x=-2.11+.874*s
    for(const z of [2.84,4.43,6.06])post(wood,x,-.43,z,1.38,.069)
    cord([[x,.88,2.84],[x,.711,3.59],[x,.87,4.43],[x,.726,5.19],[x,.861,6.06]])
  }
  // Reed awning. Its open west end faces the boat passing the camera.
  for(const x of [2.08,4.14,6.34]){
    for(const z of [-.52,2.44]){
      post(wood,x,floor,z,2.43,.092,8)
      post(timber,x,floor,z,.311,.12)
      for(let i=0;i<4;i++)hoop(rope,x,2.15+i*.037,z,.104,.021,10)
    }
    beam(timber,[x,2.43,-.94],[x,2.43,2.91],.168,.168,7)
    beam(wood,[x,1.88,2.44],[x,2.37,1.85],.108)
    beam(wood,[x,1.88,-.52],[x,2.37,.066],.108)
  }
  for(const z of [-.52,2.44])beam(timber,[1.71,2.316,z],[6.83,2.316,z],.148)
  roof(B,4.21,2.714,.96,5.49,4.04,1.46,.51,2)
  sheaves(B,M,4.21,2.714,.96,5.49,4.04,1.46,.51,true)
  for(let j=0;j<34;j++){
    const x=3.22+j*.094
    const base=.25+.16*rnd()
    post(j%4===0?rush:pale,x,base,2.43,2.35-base,.038,5)
  }
  for(let j=0;j<4;j++)box(rope,4.76,.63+j*.42,2.367,3.18,.052,.071)
  for(let j=0;j<4;j++){
    const x=4.31+j*.473,h=1.16+.23*rnd()
    face(j===3?flag:linen,[x,2.28,-.584],[x,h,-.689],[x+.46,h-.034,-.633],[x+.46,2.28,-.57],true)
  }

  const grain=new T.SphereGeometry(1,7,5)
  function basket(x,y,z,r){
    const h=r*1.51
    solid(thatch,new T.CylinderGeometry(r*.93,r*.62,h*.93,14,1,true),x,y+h*.47,z)
    post(clay,x,y+.013,z,h*.55,r*.68,12)
    for(let j=0;j<7;j++){
      const t=(j+.46)/7
      hoop(j%2?rush:rope,x,y+t*h,z,r*(.66+.302*t),.019,12)
    }
    for(let j=0;j<12;j++){
      const u=Math.cos(tau*j/12)*r,v=Math.sin(tau*j/12)*r
      beam(pale,[x+u*.65,y,z+v*.65],[x+u,y+h,z+v],.024)
    }
    hoop(wood,x,y+h,z,r,.026,12)
    for(const s of [-1,1])cord([[x+s*r*.86,y+h,z-.108],[x+s*r*1.02,y+h+.092,z],[x+s*r*.86,y+h,z+.108]],.015,6,pale)
    if(x< -5||x>1){
      // The bulk below the rim carries an irregular heap of loose produce.
      post(rush,x,y+h*.54,z,h*.39,r*.81,12)
      for(let j=0;j<61;j++){
        const d=Math.sqrt(j/61),a=j*2.39994,f=r*(.086+.044*rnd())
        const Y=y+h*.943+r*(.32-.39*d*d)+rnd()*.025
        solid(j%3?pale:j%5?clay:bamboo,grain,x+Math.cos(a)*d*r*.81,Y,z+Math.sin(a)*d*r*.81,f,f*.87,f*.92)
      }
      for(let i=0;i<8;i++){
        const a=i*Math.PI*.25,s=Math.sin(a)*r,c=Math.cos(a)*r
        beam(rope,[x+s*.91,y+.76*h,z+c*.91],[x,y+h*1.236,z],.018,.017,5)
      }
    }else{
      // Split bundles are held beneath the hoop by transverse lashings.
      for(let i=0;i<9;i++){
        const k=i%3-1,l=Math.floor(i/3)-1
        const X=x+k*r*.43,Z=z+l*r*.43,H=h*(1.42+.21*rnd())
        post(i%2?rush:bamboo,X,y+.57*h,Z,H-.57*h,r*.157,8)
        post(pale,X,y+H,Z,.008,r*.131,7)
        post(timber,X,y+H+.005,Z,.006,r*.086,7)
      }
      for(let j=0;j<3;j++)hoop(rope,x,y+1.19*h+j*.024,z,r*.724,.016,10)
    }
  }
  for(const [x,y,z,r] of [[-5.83,floor,-.59,.31],[-5.07,floor,-.56,.3],[-4.96,floor,.24,.363],
    [-.62,floor,.35,.37],[2.63,floor,.55,.29],[5.86,floor,1.57,.42],[.35,ledge,-1.76,.261]])basket(x,y,z,r)
  for(const [x,y,z,r]of [[-5.9,floor,.64,.533],[-5.18,floor,1.12,.257],[-4.52,floor,.98,.34],
    [-.16,floor,-.45,.34],[.33,floor,.32,.381],[1.07,ledge,-1.68,.299],[2.81,floor,1.43,.57],
    [3.84,floor,1.5,.402],[4.91,floor,.78,.313],[5.87,floor,-.04,.373]]){
    pot(B,x< -5||rnd()<.67?terra:clay,x,y,z,r,26)
    for(const f of [.24,.36,.92])hoop(rope,x,y+f*r,z,r*(f<.3?.695:f<.6?.793:.991),.009,23)
    hoop(rope,x,y+1.56*r,z,r*.61,.026,16)
    if(r>.36){
      post(wood,x,y+r*1.707,z,.05,.611*r,14)
      post(timber,x,y+r*1.707+.05,z,.047,.163*r,9)
      for(let j=0;j<6;j++){
        const a=j*tau/6,s=Math.sin(a)*r,c=Math.cos(a)*r
        cord([[x+.62*s,y+1.52*r,z+.62*c],[x+.73*s,y+1.55*r,z+.73*c],
          [x+.55*s,y+1.84*r,z+.55*c],[x,y+1.91*r,z]],.011,7)
      }
    }
  }
  // Split bamboo poles tied for transport.
  for(let j=0;j<3;j++)for(let i=0;i<5-j;i++){
    const z=1.935+(i+j*.5)*.128
    beam((i+j)%3?bamboo:rush,[-6.45,floor+.064+.114*j,z],[-3.88+.26*rnd(),floor+.064+.114*j,z],.12,.12,7)
  }
  for(const x of [-6.17,-4.21])cord([[x,floor,1.862],[x,floor+.289,1.98],[x,floor+.411,2.21],
    [x,floor+.264,2.47],[x,floor,2.53]],.026)
  // Net hanging slack from two weathered poles.
  for(const x of [-6.37,-3.63])post(timber,x,floor,1.59,2.34,.064)
  const net=(u,v)=>[-6.37+2.74*u,2.24-.308*Math.sin(Math.PI*u)-v*1.44,1.59-.164*Math.sin(Math.PI*v)+u*.09]
  cord([net(0,0),net(.25,0),net(.5,0),net(.75,0),net(1,0)],.031)
  for(let i=0;i<=14;i++)cord([net(i/14,0),net(i/14,.5),net(i/14,1)],.009,5,thatch)
  for(let i=0;i<=8;i++)cord([net(0,i/8),net(.25,i/8),net(.5,i/8),net(.75,i/8),net(1,i/8)],.009,7,thatch)
  for(let i=0;i<11;i++){
    const [x,y,z]=net(i/10,1)
    solid(M.stone,grain,x,y-.037,z,.047,.079,.047)
    hoop(rope,x,y,z,.044,.012,7)
    const [X,Y,Z]=net(i/10,.017)
    solid(pale,grain,X,Y,Z,.073,.041,.038)
  }
  // Dark weighted selvage and alternating diagonal threads in the mesh.
  cord([net(0,1),net(.25,1),net(.5,1),net(.75,1),net(1,1)],.018)
  for(let i=0;i<14;i++){
    const knots=Array.from({length:9},(_,j)=>net((i+(j%2?.98:.02))/14,j/8))
    cord(knots,.007,19,rope)
  }
  const root=weatherRoof(B.finish(),M)
  for(const mesh of root.children){
    mesh.geometry.rotateY(yaw).translate(x0,0,bank(x0))
    mesh.castShadow=mesh.receiveShadow=true
  }
  return root
}
