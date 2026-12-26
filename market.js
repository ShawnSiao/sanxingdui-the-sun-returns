// Open-sided sheds and pole lashings lining the approach to the terrace.
// Floorboards, storage vessels and awning share the same frame dimensions.
import {buildingTools} from './settlement.js'
import {shelter} from './shelter.js'
import {weatherRoof} from './sheaves.js'
import {drape} from './carpentry.js'
const sides=[-1,1]

export function workShed(M,store){
  const {builder,roof,pot,rnd}=buildingTools(M)
  const B=builder('祭台前储棚',store?7683:3572)
  const {box,beam,post}=B
  const {timber,wood,rope,thatch,terra,rush,stone}=M
  roof(B,0,2.745,0,5.34,3.91,store?1.386:1.083,store?.598:1.041,2,store?rush:thatch)
  for(const s of sides){
    for(const k of sides){
      const X=2.207*s,Z=1.299*k
      post(stone,X,-.106,Z,.242,.179,8)
      post(timber,X,.104,Z,2.478,.101,9)
      beam(timber,[X,1.932,Z],[X-s*.612,2.369,Z],.122,.122,6)
      beam(wood,[X,1.964,Z],[X,2.355,Z-.445*k],.11,.102,7)
      for(const v of [1.88,2.274])post(rope,X,v,Z,.061,.107,9)
      box(wood,X,2.412,Z,.488,.163,.218)
    }
    box(timber,0,2.407,s*1.299,5.026,.182,.158)
    box(timber,0,.183,s*1.134,4.748,.153,.167)
    for(const x of [-2.03,0,2.03])post(wood,x,-.137,s*1.134,.358,.104)
    for(let j=0;j<5;j++)box(wood,2.201*s,.54+.189*j,0,.088,.091,2.609)
    for(let j=0;j<3;j++)post(timber,2.201*s,.313,-1+j,.978,.052,6)
    for(let j=-3;j<=3;j++){
      if(s>0)beam(wood,[j*.667,2.328,-1.59],[j*.667,2.328,1.59],.113,.138)
      beam(timber,[j*.667,2.381,s*1.461],[j*.667,store?3.662:3.401,0],.126)
    }
  }
  for(let i=0;i<20;i++)box(i%4?wood:timber,-2.167+i*.228,.292,0,.223,.095,2.534)
  for(let i=0;i<5;i++)box(wood,0,.55+i*.186,-1.316,4.484,.11,.097)
  if(store){
    for(let i=0;i<6;i++){
      const x=-1.786+i*.711
      pot(B,i%2?M.clay:terra,x,.335,-.696,.278+rnd()*.07,12)
      if(i%3!==1)pot(B,i%3?M.clay:terra,x-.034,.335,.181,.321+rnd()*.09,12)
    }
    for(let j=0;j<4;j++)pot(B,terra,-1.571+j*.366,.335,.829,.147+rnd()*.021,9)
  }else{
    for(const x of [-1.204,.429]){
      for(const v of [-.751,.167])box(wood,x,.532,v,1.447,.395,.123)
      box(timber,x,.769,-.299,1.495,.091,1.191)
      for(let i=0;i<6;i++){
        const u=x+(i%3-1)*.421,v=i>2?-.607:-.017
        pot(B,i%2?terra:M.clay,u,.814,v,.181+rnd()*.022,9)
      }
    }
    for(let k=0;k<6;k++){
      const z=k<3?-.686+.279*k:k===5?-.41:-.546+.278*(k-3)
      const y=k<3?.475:k===5?.945:.708
      beam(k%2?rope:thatch,[1.21,y,z],[2.071,y,z],.266,.269,9)
      for(const x of [1.369,1.927])beam(timber,[x,y,z],[x+.042,y,z],.277,.28,9)
    }
  }
  return shelter(weatherRoof(B.finish(),M),.104)
}

export function approachStandard(M,cloth){
  const {builder}=buildingTools(M)
  const B=builder('束帛木杆')
  const {post,beam}=B
  post(M.stone,0,-.063,0,.173,.174,7)
  post(M.timber,0,.093,0,3.814,.058,8)
  post(M.red,0,3.79,0,.138,.071,9)
  for(const v of [.161,.231,3.605,3.676])post(M.rope,0,v,0,.05,.068)
  if(cloth){
    const red=cloth===M.red
    beam(M.wood,[0,3.702,-.059],[0,3.702,.242],.076,.082)
    for(const s of sides){
      beam(M.rope,[0,3.838,0],[s*.442,3.714,.218],.016,.016,5)
      beam(M.rope,[0,3.576,0],[s*.071,3.705,.211],.018)
    }
    drape(B,M,0,3.69,.209,.812,red?1.83:1.492,cloth,red?.349:.233,red?3.316:.63,true)
  }
  return shelter(weatherRoof(B.finish(),M),.071)
}
