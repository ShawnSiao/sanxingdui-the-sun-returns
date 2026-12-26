import * as T from 'three'
import {seeded,combine} from './metal.js'
import {instances,bend,width,access} from './land.js'
import {workShed,approachStandard} from './market.js'

const {sin,cos,abs,PI,exp,hypot}=Math

// The atlas is in ground metres, X to the right and Z down the sheet.
// Red stores foot traffic, green contact shadows, blue garden soil.
// Derive the marks from the same transforms used for the houses and walls.
function groundPlan(){
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=3072
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.fillStyle='black';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.setTransform(4,0,0,4,1024,1792)
  ctx.globalCompositeOperation='lighter'
  function patch(x,z,w,d,a,c){
    ctx.save()
    ctx.translate(x,z);ctx.rotate(-a);ctx.scale(w,d)
    const grad=ctx.createRadialGradient(0,0,0,0,0,1)
    grad.addColorStop(0,c);grad.addColorStop(.43,c);grad.addColorStop(1,'#0000')
    ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  function strip(x,z,w,d,a,c){
    ctx.save()
    ctx.translate(x,z);ctx.rotate(-a);ctx.fillStyle=c
    ctx.fillRect(-w/2,-d/2,w,d);ctx.restore()
  }
  function route(x,z,w,d,huts){
    const cross=w>d,L=Math.max(w,d),r=Math.min(w,d)
    const n=Math.max(2,Math.round(L/1.84)),vertical=cross?0:PI/2
    const axis=cross?z:x
    const centre=axis===0||axis===-68||axis===-147||axis===-106
    const lots=centre?[]:huts.filter(([u,v])=>abs((cross?v:u)-axis)<13)
    let previous=0
    for(let i=0;i<=n;i++){
      const s=L*(i/n-.5),phase=x*.085+z*.13
      let sway=centre?0:(1.4*sin(s*.078+phase)+.9*cos(phase-s*.14))
      let span=r*(.69+.096*sin(s*.43+phase))+.6
      // Blend around the actual displaced plots. Narrow lanes run along
      // the wall of a dwelling and fan out again in a shared courtyard.
      if(lots.length){
        let drift=0
        const along=(cross?x:z)+s
        for(const [u,v,R] of lots){
          const reach=abs((cross?u:v)-along)
          if(reach>R+5)continue
          const offset=axis+sway-(cross?v:u)
          if(abs(offset)>R+4)continue
          const fade=Math.min(1,(R+5-reach)/5)
          drift+=Math.sign(offset)*Math.max(0,R+1.33-abs(offset))*fade
          span=Math.min(span,2.45+.18*Math.max(0,hypot(offset,reach)-R))
        }
        previous+=Math.max(-1.18,Math.min(1.18,Math.max(-4.21,Math.min(4.21,drift))-previous))
        sway+=previous
      }
      patch(x+(cross?s:sway),z+(cross?sway:s),centre?3.97:3.28,span,vertical,'#850000')
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.flipY=false;map.anisotropy=4
  return {patch,route,map,strip}
}
export function district(root,M,U,homes,roads,walls,windows,trees){
  const plan=groundPlan(),rand=seeded(27183)
  const fence=[],hay=[],pots=[],gates=[],pole=[],garden=[]
  const put=(g,m,x,y,z,a=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=a;return o}
  const box=new T.BoxGeometry()
  const tint=(s)=>new T.Color().setRGB(s*1.04,s,s*.86)
  const huts=[]
  for(let x=-246;x<246;x+=1.49)for(const s of [-1,1]){
    const z=bend(x)+s*(width(x)+1.47)
    plan.patch(x,z,2.76,1.16+.45*sin(x*.69),0,'#5f2c00')
    plan.patch(x,z-s*.89,4.71,2.93+.49*sin(x*.79),0,'#192b00')
  }
  for(const [x,,z,a,w,,d] of walls){
    plan.strip(x,z,w+.33,d,a,'#003400')
    for(let j=0;j<d;j+=4){
      let u=j-d/2
      plan.patch(x+u*sin(a),z+u*cos(a),w*.78+1,4.8,a,'#152000')
    }
  }
  for(const [x,z,w,d] of [[0,0,40,25],[-68,-267,75,26],[68,-249,32,17],[86,-249,12,12]]){
    plan.strip(x,z,w,d,0,'#6c4700')
    for(let i=-w/2;i<w/2;i+=3)plan.patch(x+i,z,3.7,d*.92,0,'#601902')
  }
  for(let j=0;j<12;j++){
    let z=16+3*j
    plan.patch(0,z,23+3*sin(j*.5),4.8,0,'#aa1500')
  }
  for(let i=0;i<68;i++)plan.patch((rand()-.5)*80,rand()*67-24,2+8*rand(),2.4+3*rand(),.2,'#380800')
  // Packed-earth approaches to the three stairways and the strip directly
  // below each roof drip. Follow the ground paths into the colonnade.
  for(let i=-14;i<=14;i++){
    const x=-68+i*1.19
    plan.patch(x,-239.68,3.65,3.63+cos(i*1.267),0,'#6d1700')
    if(abs(i)>6)plan.patch(x,-244.64,3.73,2.44,0,'#554800')
  }
  for(const s of [-1,1]){
    for(let j=0;j<16;j++){
      const x=-68+s*(5.53+1.72*j),z=-229.51-.038*j*j
      plan.patch(x,z,3.667,2.61+.49*sin(j*1.79),s*.729,'#790900')
      plan.patch(-68+s*(16.9+j*1.968),-230.978,3.21,2.133,0,'#4a3500')
    }
    for(let j=0;j<7;j++){
      plan.patch(-68+s*31.27,-231+j*1.53,2.728,3.712,0,'#8a1900')
    }
  }

  // Keep river-front houses at the existing landing. Further inland use
  // shallow bends, varied plot widths and a shared orientation per cluster.
  windows.length=0
  const sizes=[3.63,3.38,2.89,3.89,2.95,2.4,3.91,3.04]
  const depth=[2,2.29,2.415,1.88,2.065,1.885,1.69,2.195]
  const floor=[.99,.12,.7,.28,.28,1.31,1.48,.21]
  const pitch=seeded(1939)
  const doorway=[-.65,.44,0,-1.31,.31,0,.97,-.28]
  const edges=walls.map(([x,,z,a,w,,d])=>[x,z,cos(a),sin(a),w*.5,d*.5])
  const nearWall=(x,z,pad)=>edges.some(([u,v,c,s,w,d])=>
      abs((x-u)*c-(z-v)*s)<w+pad&&abs((x-u)*s+(z-v)*c)<d+pad)
  for(let i=0;i<homes.length;i++){
    const type=i%8
    const lots=[]
    for(const p of homes[i]){
      const [X,,Z,A,S]=p
      let a=A,x=X,z=Z
      const farm=p[8]
      if(i<8&&!farm){
        const moveX=3.32*sin(Z*.045+X*.026)+1.83*cos(Z*.069)+.7*(rand()-.5)
        const moveZ=3.75*cos(X*.054-Z*.028)+1.48*sin(X*.13)+1.4*(rand()-.5)
        x+=moveX;z+=moveZ
        a+=.34*sin(Z*.043-X*.057)+.18*(rand()-.5)
        if(abs(x)<14&&z>-120||abs(z-bend(x))<width(x)+9||abs(z+218)<5||abs(z+52)<5||abs(z-25)<4.7||abs(x-68)<23&&abs(z+249)<23){
          x=X;z=Z
        }
      }
      let sx=S*(.87+.26*rand()),sy=S*(.86+.32*rand()),sz=S*(.85+.29*rand())
      if(i>=8)sx=sy=sz=S
      const radius=sizes[type]*Math.max(sx,sz)
      const encroaches=()=>huts.some(([bx,bz,br])=>(bx-x)**2+(bz-z)**2<(radius+br+.52)**2)
      if(encroaches()){x=X;z=Z;if(encroaches())continue}
      if(access(x,z,radius+1.16)||nearWall(x,z,radius+.88))continue
      lots.push(p)
      huts.push([x,z,radius])
      p.splice(0,7,x,-.023,z,a,sx,sy,sz)
      const warmth=pitch()-.5
      p[7].multiplyScalar(.83+.22*rand())
      p[7].r*=1+.212*warmth
      p[7].b*=1-.271*warmth
      const dx=sin(a),dz=cos(a),r=sizes[type]
      const at=(u,v)=>[x+u*dz+v*dx,z-u*dx+v*dz]
      const door=doorway[type]*sx
      const [fx,fz]=at(door+.206*sx,sz*(depth[type]+.192))
      windows.push([fx,(floor[type]+.826)*sy,fz,1.13+rand()*1.96])
      plan.patch(x,z,sx*r+2.44,sz*r+2.15,a,'#269500')
      plan.patch(fx,fz,3.04*sx,3.77*sz,a,'#931000')
      plan.patch(...at(door,5.1*sz),1.29,4,a+.38*rand(),'#750000')
      if(farm){
        plan.patch(...at(door*.5,7.571),1.27,4.72,a,'#8f1400')
        plan.patch(...at(0,11.51),5.14,4.89,a,'#621000')
      }
      const wall=rand()
      if(wall<.58){
        const [u,v]=at((rand()<.5?-1:1)*(r*sx+.67),.3)
        const l=4.9+rand()*2.11
        fence.push([u,0,v,a,1,.63+.58*rand(),l/6,tint(.74+rand()*.28)])
        plan.patch(u,v,1.42,l*.84,a,'#163b00')
      }
      if(rand()<.49){
        const [u,v]=at((door<0?1:-1)*(1.81+.51*rand()),3.45*sz)
        const s=.61+rand()*.6
        hay.push([u,0,v,a,s,s*(.8+.48*rand()),s,tint(.73+rand()*.4)])
        plan.patch(u,v,s*1.73,s*1.52,a,'#254800')
      }
      if(rand()<.48){
        for(let j=0;j<3;j++){
          const [u,v]=at(door+(door<0?1:-1)*(1.04+j*.61),sz*2.98+.4*rand()),s=.42+.57*rand()
          pots.push([u,0,v,a,s,s,s,tint(.6+rand()*.53)])
        }
      }
      if(rand()<.33){
        const [u,v]=at(.4,-3.77*sz)
        plan.patch(u,v,4.45,2.11,a,'#231dca')
        for(let q=0;q<4;q++){
          const [xx,zz]=at(.4,-3.12*sz-.45*q)
          garden.push([xx,.057,zz,a,3.41+rand()*.47,.116,.24,new T.Color().setRGB(.28+rand()*.34,.42+rand()*.37,.18)])
        }
      }
    }
    homes[i]=lots
  }
  for(const [x,,z,,w,,d] of roads)plan.route(x,z,w,d,huts)
  for(const [list,pad] of [[fence,3.37],[hay,1.21],[pots,.58],[garden,2.27]]){
    for(let i=list.length-1;i>=0;i--){
      const [x,,z]=list[i]
      if(access(x,z,pad)||nearWall(x,z,pad)||abs(z-bend(x))<width(x)+4.6+pad)list.splice(i,1)
    }
  }
  // The major ritual court has open sightlines down the centre. The margins
  // hold rows of poles, covered shelters and small trees along the rampart.
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(39.63+.41*rand()),z=-19+14.1*i
      const sz=1.05+.41*rand()
      trees.push([x,-.27,z,rand()*PI,sz,sz,sz,tint(.86)])
      plan.patch(x,z,6,6,0,'#003e00')
    }
    for(let i=0;i<6;i++){
      const x=s*(24.6+rand()*.81),z=15.5+i*5.72
      gates.push([x,0,z,-s*PI/2,1,.93+rand()*.15,1])
      plan.patch(x,z,3.15,4.85,0,'#ad5300')
    }
    for(let i=0;i<14;i++){
      const z=17.3+4.2*i-(i===8?.918:0),x=s*(14.4+rand()*.59)
      if(z>51&&z<57)continue
      pole.push([x,0,z,-s*1.41,1,.987+.034*sin(z*1.367),1,tint(.967),i%3===0?0:i%2?1:2])
      plan.patch(x,z,3.4,3.2,0,'#4f2200')
    }
  }
  for(const [x,,z,,s] of trees)if(abs(x)<241&&abs(z)<420)plan.patch(x,z,s*3.7,s*3.81,0,'#003e00')
  const basket=new T.Group()
  for(let j=0;j<6;j++)basket.add(put(new T.BoxGeometry(.103,1.22,.112),M.timber,0,.52,-3+j*1.2))
  for(let j=0;j<4;j++)basket.add(put(new T.BoxGeometry(.079,.157,6.09),j%2?M.wood:M.rope,.013,.18+j*.25,0))
  instances(root,combine(basket),fence)
  const pile=new T.Group()
  pile.add(put(new T.CylinderGeometry(.59,.75,.91,9),M.thatch,0,.39,0))
  pile.add(put(new T.ConeGeometry(.79,1.01,9),M.rush,0,1.3,0))
  pile.add(put(new T.CylinderGeometry(.674,.693,.073,9),M.wood,0,.54,0))
  instances(root,combine(pile),hay)
  instances(root,new T.Mesh(new T.LatheGeometry([[0,0],[.195,0],[.381,.43],[.33,.58],[.17,.66],[.17,.76],[.204,.78]].map(p=>new T.Vector2(...p)),8),M.terra),pots)
  instances(root,new T.Mesh(box,M.grass),garden,false)
  for(const [i,cloth] of [null,M.linen,M.red].entries()){
    instances(root,approachStandard(M,cloth),pole.filter(p=>p[8]===i))
  }
  for(const [i,store] of [false,true].entries()){
    instances(root,workShed(M,store),gates.filter((p,j)=>(j+Math.floor(j/6))%2===i))
  }
  U.district.value=plan.map
  const occupied=(x,z)=>nearWall(x,z,1)||access(x,z,1)||huts.some(([u,v,r])=>(x-u)**2+(z-v)**2<(r+.86)**2)
  // Use the final, displaced lot and fence transforms. A clear-looking road
  // in the original grid can now pass straight through a courtyard.
  const obstacles=[]
  for(const [list,w,d] of [[fence,.12,3.18],[garden,1.91,.17],[hay,.83,.83],[pots,.42,.42],
      [pole,.55,.55],[gates,2.63,1.98]]){
    for(const [x,,z,a,s,,sz] of list)obstacles.push([x,z,cos(a),sin(a),w*s,d*sz])
  }
  obstacles.push(...edges)
  occupied.walkable=(x,z)=>{
    if(huts.some(([u,v,r])=>(x-u)**2+(z-v)**2<(r+1.82)**2))return false
    for(const [u,v,c,s,w,d] of obstacles){
      const X=x-u,Z=z-v
      if(abs(X*c-Z*s)<w+.53&&abs(X*s+Z*c)<d+.53)return false
    }
    return true
  }
  return occupied
}
