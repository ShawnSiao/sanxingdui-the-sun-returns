import * as T from 'three'
import {drape} from './carpentry.js'

// Conjectural joinery and furnishings using the existing measured footprint.
// The central aisle, sightline into the hall and the raised floor stay clear.
export function hallFittings(B,M){
  const {box,beam,post,solid}=B
  const {timber,black,red,wood,rope,bronze,lip,linen,terra}=M
  const sides=[-1,1]
  porticoes(B,M)
  const lathe=(m,x,y,z,profile,n=32)=>solid(m,
    new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),n),x,y,z)
  const tie=(x,z,y,r,n=4)=>{
    for(let i=0;i<n;i++)post(rope,x,y+i*.024,z,.021,r+.004*Math.sin(i*2.3),17)
    beam(rope,[x-r*.34,y-.041,z+r*.98],[x+r*.22,y+n*.024+.026,z+r*.989],.024,.029,6)
  }
  // Bearing blocks under the lintel and wraparound copper straps at the feet.
  for(let i=-8;i<=8;i++)if(i){
    const x=i*4.0375,z=7.85,main=Math.abs(i)===1
    post(black,x,3.471,z,.095,.378,20)
    post(bronze,x,3.566,z,.039,.374,20)
    post(bronze,x,3.968,z,.048,.344,18)
    box(timber,x,7.582,z,.924,.18,.707)
    box(red,x,7.688,z,1.214,.051,.698)
    for(const s of sides){
      const u=x+s*.524
      beam(wood,[u,7.731,z],[u,7.731,z+.501],.092,.094,10)
      beam(bronze,[u,7.731,z+.497],[u,7.731,z+.52],.071,.071,10)
    }
    if(main){
      tie(x,z,4.025,.331,6)
      tie(x,z,6.753,.335)
      tie(x,4.66,4.052,.277)
      lathe(bronze,x,3.467,z,[[.343,0],[.414,.007],[.424,.029],
        [.422,.078],[.391,.103],[.368,.133],[.347,.133]])
      for(const d of sides){
        beam(timber,[x,6.968,z+d*.19],[x-1.68*Math.sign(i),7.932,z+d*.19],.155,.147)
      }
      const cx=x*.694
      drape(B,M,cx,7.609,7.547,1.249,3.653,M.flag,.236*i,i*1.913)
      for(const d of sides)beam(rope,[cx+d*.552,7.647,7.541],[cx+d*.58,7.946,7.875],.027,.027,6)
    }
  }
  // A shadowed wooden fascia, with pegs and local repairs, just below the eaves.
  box(timber,0,7.768,7.884,65.87,.164,.381)
  box(red,0,7.821,8.092,65.865,.064,.05)
  for(let j=-12;j<=12;j++){
    const x=j*.296
    box(j%7===0?wood:timber,x,7.88,8.112,.289,.277,.034)
    for(const v of [7.799,7.967]){
      beam(j%3===0?bronze:wood,[x,v,8.121],[x,v,8.162],.045,.045,8)
    }
  }
  // Bundles of rolled fibre and sealed jars on low trestles, against the
  // rear wall. They break up the repeated shutter grid behind the jade core.
  for(const s of sides){
    const x=s*2.63,z=-4.338
    for(const d of sides){
      box(timber,x+d*1.31,3.646,z,.119,.712,.823)
      box(wood,x,3.889,z+d*.372,3.09,.137,.087)
      box(black,x,3.831,z+d*.372,3.07,.037,.093)
    }
    for(let j=-1;j<=1;j++)box(j?wood:timber,x,3.992,z+j*.303,3.19,.095,.296)
    for(let j=0;j<3;j++){
      const cx=x+s*(j*.579-.078),h=.497+.063*Math.sin(4*j+3.149*s)
      lathe(j===1?M.clay:terra,cx,4.039,z,[[.083,0],[.115,.013],[.187,h*.29],
        [.216,h*.57],[.2,h*.742],[.162,h*.825],[.112,h*.88],[.113,h*.958],
        [.124,h*.974],[.123,h],[.101,h],[.103,h-.034],[0,h-.064]],20)
      tie(cx,z,4.039+h*.86,.134,2)
      post(wood,cx,4.039+h,z,.029,.128,16)
    }
    for(let j=0;j<3;j++){
      const y=4.127+(j===2?.151:0),v=z+(j===0?-.113:j===1?.074:-.018),u=x-s*.864
      beam(j===1?M.rush:linen,[u-.422,y,v],[u+.422,y,v],.178,.178,12)
      for(const d of sides)beam(rope,[u+d*.3,y,v],[u+d*.263,y,v],.192,.192,10)
    }
  }
  // The staff in the film is 23 mm across. Give it a socket with a continuous
  // 24 mm bore and a heavy foot instead of balancing it on its end.
  const a=-.82,z=5.68,H=4.174
  lathe(timber,a,H,z,[[.012,0],[.111,0],[.118,.009],[.118,.031],[.109,.038],
    [.082,.045],[.061,.059],[.041,.092],[.033,.168],[.037,.187],[.031,.194],
    [.012,.194],[.012,0]],40)
  for(const [y,r,h] of [[.011,.119,.013],[.04,.1,.003],[.081,.052,.008],[.176,.037,.011]]){
    lathe(bronze,a,H+y,z,[[.018,0],[r,0],[r+.002,h*.4],[r,h],[.018,h]])
  }
  // Lacquered table edge, reinforcing straps and a pegged lower stretcher.
  for(const s of sides){
    box(timber,0,3.508,5.87+s*.32,1.886,.089,.064)
    box(wood,s*.89,3.526,5.87,.086,.111,.825)
    box(wood,0,4.112,5.87+s*.457,2.217,.027,.016)
    box(bronze,0,4.139,5.87+s*.474,2.253,.008,.018)
    for(const d of sides){
      const cx=s*.923,cz=5.87+d*.46
      box(bronze,cx,4.082,cz,.059,.13,.015)
      for(const y of [4.054,4.103]){
        beam(lip,[cx,y,cz],[cx,y,cz+d*.013],.016,.016,9)
      }
    }
  }
}

// Short cantilevers project out of the front tie beam. A diagonal strut
// takes their load back to each post, leaving the procession axis clear.
function porticoes(B,M){
  const {box,post,beam,face}=B
  const {timber,red,wood,black,rope,pale}=M
  const sides=[-1,1]
  const peg=(x,y,z,len=.165)=>beam(pale,[x,y,z],[x,y,z+len],.066,.066,8)
  for(const s of sides){
    const sign=s>0?1:-1
    for(const [h,z,w,g,d,m] of [[7.681,9.545,67.44,.221,.243,timber],[7.828,9.548,67.33,.104,.364,wood],
      [7.696,9.675,67.29,.063,.035,red],[11.193,5.692,65.8,.237,.238,timber],[11.256,5.848,65.7,.077,.098,wood]]){
      box(m,0,h,z*sign,w,g,d)
    }
    for(let i=-8;i<=8;i++){
      const x=4.0375*i
      // Upper truss knees. The narrow red slips are recessed below the plate.
      if(i){
        beam(wood,[x,10.214,s*4.67],[x*.994,11.173,s*5.678],.185,.211)
        box(timber,x*.994,11.088,s*5.612,.742,.147,.388)
      }
      const cx=i?x:0
      box(timber,cx,7.591,s*8.741,.252,.261,2.389)
      box(wood,cx,7.529,s*9.562,.784,.151,.388)
      box(red,cx,7.604,s*9.884,.259,.063,.188)
      if(i){
        beam(wood,[x,6.626,s*7.868],[x,7.528,s*9.483],.209,.213)
        box(wood,x,7.508,s*8.091,.631,.239,.673)
        box(timber,x,7.445,s*8.171,.588,.134,.519)
        for(const d of sides) {
          beam(timber,[x+.039*d,7.374,s*8.095],[x+.739*d,7.704,s*8.044],.106,.114)
          if(s>0)peg(x+.178*d,7.481,8.332)
        }
        for(let q=0;q<3;q++)post(rope,x,6.491+.038*q,s*7.85,.029,.332,15)
      }
      if(s<0)continue
      for(const q of sides){
        const a=x+.289*q
        peg(a,7.529,9.678,.121)
        beam(rope,[a,7.452,9.698],[a,7.879,9.692],.024)
      }
      // Split timbers show a short, stepped, wedged tenon at the exposed end.
      box(black,x,7.575,9.948,.198,.154,.077)
      box(wood,x,7.584,9.997,.136,.098,.087)
      peg(x,7.588,10.028,.035)
    }
  }
  // Patched rain mats just outside the timber lattice. Slats are rolled up
  // to different heights and lashed to the head rail by a pair of cords.
  for(const i of [-8,-5,-2,1,4,6]){
    const x=(i+.5)*4.0375
    if((i+8)%3===2)continue
    const drop=.263+.698*(.5+.5*Math.sin(i*7.29))
    const n=Math.ceil(drop/.051)
    for(let j=0;j<n;j++){
      const h=6.617-.051*j
      const z=6.094+.013*Math.cos(j*3.47)
      face(j%4?M.rush:rope,[x-1.21,h-.048,z],[x+1.21,h-.048,z],[x+1.21,h,z+.015],[x-1.21,h,z+.012])
    }
    const h=6.612-.051*n
    beam(M.thatch,[x-1.27,h,6.116],[x+1.27,h,6.116],.156,.162,10)
    for(const d of sides){
      const u=x+.852*d
      beam(rope,[u,6.763,5.975],[u,h,6.204],.024,.026,5)
      beam(rope,[u-.054,h,6.116],[u+.054,h,6.116],.171,.171,10)
      beam(rope,[u+.019,h,6.144],[u-.059,h-.267,6.193],.021)
    }
  }
  // Uprights and ridge pole meet in crossed pairs above the weathered cap.
  for(let i=-6;i<=6;i++){
    const x=i*4.737
    for(const s of sides){
      const end=[x+.057*s,18.461,s*.572]
      beam(timber,[x-.061*s,16.923,-s*1.026],end,.161,.134)
      beam(rope,[x+.052*s,18.308,s*.416],[x+.055*s,18.391,s*.507],.199,.199,7)
    }
    for(let j=0;j<3;j++)beam(rope,[x-.144,18.013+j*.034,.107],[x+.141,18.161-j*.034,.101],.033)
  }
}
