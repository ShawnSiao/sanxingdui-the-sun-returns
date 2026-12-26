import * as T from 'three'
import {seeded} from './metal.js'
import {bend,width} from './land.js'

// Each entry is a different body, hairstyle, sleeve cut and gesture. The
// colours of individual garments, stride and gaze are per-person attributes.
export const roles=['listen','lean','rest','carry','link','mantle','fold','offer',
  'turn','pouch','raise','elbows','jug','young','elder','point','salute','pray',
  'kneel','kneelCup','drum','kneelFold','reed','look']
const street=[0,1,2,3,4,5,6,8,9,10,11,12,13,14,15,22,23]
const attending=[0,1,4,5,6,7,8,9,10,11,14,16,17,23]
const river=[0,1,2,3,5,8,9,10,12,13,14,15,22,23]
const prayer=[18,19,21]
const {PI,abs,sin,cos,atan2}=Math

// Strike times in the score. A pair marks either an accented double strike
// or the hand answering from the opposite side of the avenue.
export const accents=[[43.02,0],[43.79,-1],[44.24,1],[45.40,0],[46.16,1],[47.74,0],[48.46,-1]]
const bearing=a=>Math.max(-1.14,Math.min(1.14,atan2(sin(a),cos(a))))

// A family notices the drummers, looks for the approaching procession,
// then makes room. Time the rows from the actual beat map. This is a
// reaction to the neighbours in front, not a sound travelling at walking speed.
export function streetCue(x,z,a,seed,stride){
  const side=Math.sign(x),row=Math.abs(x)
  const shift=.48*sin(z*1.41+side)+.39*side
  const edge=z+shift
  const beat=edge>45?0:edge>38?1:edge>33?2:edge>27?3:4
  const later=Math.max(0,row-5)
  const listen=accents[beat][0]+.091+.257*seed+.037*later
  const pause=.317+.174*seed+.089*cos(z*2.314)
  const start=listen+pause
  const duration=1.077+.266*seed+.118*abs(sin(x*2.53))
  const drummer=bearing(atan2(-side*8.76-x,15.3-z)-a)
  const waiting=bearing(atan2(-x,Math.max(z+1.5,78.11-listen)-z)-a)
  const attention=stride?1:row<9?.78+.19*seed:.44+.41*seed
  return {listen,start,duration,drummer,waiting,attention,
    hand:seed<.5?-1:1,offset:.62+4.29*seed,
    answer:accents[beat+2][0]+.135+seed*.221+.009*later}
}

// Seats and standing room are measured in world space. A family turns
// towards its neighbour, a visitor at the front keeps the route in sight.
// Reserve the *whole* swept path of a spectator taking a step back.
export function gather(town,earth,deck,guards){
  const cohorts=roles.map(()=>[]),placed=[],cells=new Map(),r=seeded(641947)
  const choose=a=>a[Math.floor(r()*a.length)],between=(a,b)=>a+(b-a)*r()
  const key=(x,z)=>Math.floor(x/2)*2048+Math.floor(z/2)
  const mark=(x,z,radius,kind)=>{
    const k=key(x,z)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push([x,z,radius,kind])
  }
  for(const s of [-1,1]){
    for(let z=18;z<192;z+=4.6)mark(5.2*s,z,.286)
    for(let j=0;j<10;j++)mark(s*5.394,20.3+9.2*j,.371)
    for(let j=0;j<4;j++)mark(-68+s*15.556,-239.1+j*4.86,.438)
    for(let j=0;j<4;j++)mark(s*2.72,17.7+j*3.9,.864)
    for(let j=0;j<3;j++)mark(s*(5.66+j*2.41),.54+j*.19,.513)
  }
  for(const g of guards)mark(g.x,g.z,.547)
  for(const [x,y,z] of town.torches)if(y===1.2||y===1.842)mark(x,z,.327)
  function place(x,z,a,options,pitch=0,y=earth,drum=false){
    let candidates=options
    const close=[]
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const p=cells.get(key(x+2*i,z+2*j))
      if(p)close.push(...p)
    }
    const path=[[x,z]]
    if(pitch)for(const d of [.5,1])path.push([x+d*pitch*sin(a),z+d*pitch*cos(a)])
    for(const [u,v] of path){
      for(const [l,w,d,k] of close){
        const q=(l-u)**2+(w-v)**2
        if(q<(d+.407)**2)return false
        if(k!==undefined&&q<3.25**2&&candidates.length>1)candidates=candidates.filter(i=>i!==k)
      }
      if(y===earth&&!town.walkable(u,v))return false
    }
    const k=choose(candidates),young=k===13,h=drum?1:young?between(.741,.85):
      k===14?between(.911,.978):between(.893,1.074)
    const bulk=drum?1:between(.892,1.105)*(h*.69+.31)
    const warmth=between(-.089,.091),shade=between(.79,1.138)
    const color=new T.Color().setRGB(shade+warmth,shade,shade-warmth)
    const person=[x,y,z,a,bulk,h,drum?1:between(.932,1.066)*bulk,color,pitch,r()]
    for(const [u,v] of path)mark(u,v,.408,k)
    cohorts[k].push(person)
    placed.push(person)
    return true
  }
  for(const s of [-1,1]){
    // The forward tips land on the *near* skin of the existing drums.
    for(const [d,z,size] of [[8.76,15.3,.963],[12.74,15.31,.74],[16.74,15.37,1.03]]){
      place(s*d,z+.435*size+.772,PI,[20],0,earth,true)
    }
    // Leave the two central lanes clear. Move in pairs through the openings
    // between standard bearers. A call travels from the drums down the street.
    for(let z=18.16+r();z<61.7;z+=between(.96,1.95)){
      if(z>50.1&&z<58.03)continue
      const x=s*between(3.815,4.478),a=-s*between(1.525,1.874)
      const stride=between(.652,.916)
      place(x,z,a,[0,1,2,4,6,8,9,10,11,15,23],stride)
    }
    // Ripple the crowd edge, leave gaps for access at cross streets, then
    // group friends round a shared focus instead of marching them on a grid.
    for(let j=0;j<146;j++){
      const Z=between(17.4,63.9),W=6.04+.53*sin(Z*.505+s),X=W+5.31*r()**1.39
      for(let i=0,n=2+Math.floor(4*r());i<n;i++){
        const t=between(0,2*PI),x=X+cos(t)*.982,z=Z+sin(t)*1.157
        if(x<5.91||z<17.61||z>64.28||z>50.17&&z<58.1)continue
        const engage=i===0&&x>7&&r()<.58
        const a=engage?atan2(s*(X-x),Z-z):-s*between(1.56,2.53)
        place(x*s,z,a,x<7?attending:street)
      }
    }
    for(let j=0;j<107;j++){
      const lane=between(2.81,4.19),Z=between(67.83,177.6)
      for(let i=0,n=1+Math.floor(5*r());i<n;i++){
        const x=lane+between(-.784,.837),z=Z+between(-1.386,1.818)
        if(x<2.309||x>4.64)continue
        place(s*x,z,-s*between(1.61,2.795),street)
      }
    }
    // The higher side halls end 16 m from the axis. The front edge bends
    // towards the stairs. Low postures in front preserve the view behind.
    for(let j=0;j<156;j++){
      const x=between(2.86,14.22),z=between(-238.09,-224.81)+.0078*(x-8)**2
      if(r()<.54&&abs(z+230.6)<.84)continue
      const a=atan2(-x*s,-250.71-z)+between(-.39,.34)
      const group=z< -235.17&&r()<.68?prayer:r()<.81?attending:street
      place(-68+s*x,z,a,group)
    }
    for(let j=0;j<139;j++){
      const x=between(9.26,16.36),z=between(1.16,7.39)
      if(x<10.27&&z<2.21)continue
      const k=x<11.89&&r()<.6?prayer:[0,4,6,7,11,14,16,17]
      place(s*x,z,atan2(-x*s,3.18-z)+between(-.32,.32),k,0,deck)
    }
    // Inlets and gaps in the riparian thicket. Stay on the dry, flat shelf
    // behind the reeds. Avoid the poles, boat landing and bridge approaches.
    for(let j=0;j<113;j++){
      const X=between(-164.4,79)
      if(abs(X+147)<6||s>0&&abs(X+124)<10)continue
      for(let i=0,n=1+Math.floor(r()*4);i<n;i++){
        const x=X+between(-1.5,1.5),z=bend(x)+s*(width(x)+between(6.42,9.56))
        place(x,z,(s>0?PI:0)+between(-.86,.86),river)
      }
    }
  }
  // Pairs talking in the lanes, porters and customers at the edge of a lot.
  for(let j=0;j<654;j++){
    const X=between(-158,158),Z=choose([-52,73,106,-218,-181])+between(-1.31,1.31)
    if(abs(X)<20.25)continue
    const s=r()<.5?-1:1
    for(let k=0,n=1+Math.floor(3.38*r());k<n;k++){
      place(X+k*s*between(.908,1.254),Z+between(-.647,.654),
        (k===0?s:-s)*between(.58,2.69),street)
    }
  }
  // Visitors at the stalls form a looser second ring behind the procession.
  // Keep the cross street, the drum frames and the side access routes open.
  for(const s of [-1,1]){
    for(let j=0;j<71;j++){
      const X=between(11.3,20.83),Z=between(18.78,49.08)
      for(let k=0,n=1+Math.floor(3*r());k<n;k++){
        const x=s*(X+between(-1.17,1.13)),z=Z+between(-.924,1.375)
        const angle=k===0&&X>16?s*between(.91,1.83):-s*between(1.71,2.794)
        place(x,z,angle,street)
      }
    }
    for(let j=0;j<73;j++){
      const x=between(6.28,10.62),z=between(62.36,153.5)
      place(s*x,z,-s*between(1.52,2.74),street)
      if(r()<.54)place(s*(x+.48),z+1.142,-s*between(1.66,2.73),street)
    }
    for(let j=0;j<127;j++){
      const x=between(2.663,14.12),z=between(-238.68,-224.58)
      place(-68+s*x,z,atan2(-x*s,-250.71-z)+between(-.25,.26),z< -236?prayer:attending)
    }
    for(let j=0;j<93;j++){
      const x=between(8.84,16.13),z=between(1.87,7.62)
      if(x<10.38&&z<2.34)continue
      place(s*x,z,atan2(-s*x,3.155-z),x<10.672?prayer:attending,0,deck)
    }
  }
  return {cohorts,placed}
}
