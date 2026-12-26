import * as T from 'three'
import {V,seeded} from './metal.js'
import {roles} from './spectators.js'

// A single indexed shell per costume. All lengths in metres. Both levels
// use the same landmarks for gaze, wrists, feet, belts and the drum heads.
export function resident(index,near,distant=false){
  const role=roles[index],rng=seeded(763+1543*index)
  const {abs,min,max,PI,sin,cos,sqrt}=Math,tau=PI*2,sides=[-1,1]
  const young=role==='young',old=role==='elder',knees=role.startsWith('kneel')
  const drummer=role==='drum',basket=role==='reed'||role==='carry'
  const feminine=[2,3,5,7,9,12,13,17,18,23].includes(index)
  const dy=knees?-.559:0,hip=.848+dy
  const girth=(feminine?.929:old?.908:drummer?1.057:1)*(.982+.082*rng())
  const shoulder=(feminine?.162:.177)*girth,pelvis=(feminine?.174:.162)*girth
  const hem=young?.431:old?.276:drummer?.346:feminine?.071+rng()*.148:.164+rng()*.267
  const footPhase=drummer?.092:(rng()-.49)*.179
  const centre=(rng()-.5)*.021,wave=4.12*index+.419
  const palette=[
    [0x66392b,0x44302a,0x9e7241],[0x917558,0x41342c,0x603924],
    [0x384347,0x343332,0x997654],[0x776750,0x56362e,0x9d795c],
    [0x4b3429,0x544734,0x9f7752],[0x773e31,0x473934,0x895f42],
    [0x534f3e,0x383632,0x9a845f],[0x8f775c,0x75382a,0x8e6042],
    [0x755139,0x40372d,0x453229],[0x523129,0x574335,0xa47648],
    [0x354748,0x2e3334,0x966d46],[0x9c8569,0x514234,0x624232],
    [0x706453,0x453931,0x7f5b3b],[0x704330,0x4d4030,0xa78456],
    [0x877760,0x443e34,0x614532],[0x564432,0x46372e,0x82613f],
    [0x623327,0x312b2b,0x9e7443],[0x59392f,0x38302a,0xba915d],
    [0x5d4f41,0x43392a,0x927456],[0x6f402c,0x382b2c,0xac8054],
    [0x6c2920,0x352c26,0xb98a4d],[0x394143,0x333330,0x937251],
    [0x4a4d3f,0x4c352a,0xb08a5a],[0x755542,0x482e25,0xad7245]
  ]
  const [cloth,lower,trim]=palette[index],sash=0x382721,braid=0x8b663c,straw=0x986d3b
  const hair=old?0x554e43:[0x191715,0x231b16,0x241b17][index%3]
  const skin=[0xa06c51,0x86563d,0xad7855,0x96654b,0x966249][index%5]
  const lip=0x754130
  const detail=(a,b)=>near?a:b
  const pos=[],col=[],idx=[],motion=[],joint=[],swatches=new Map()
  // part, surface, pivot, angle. The skin has a separate specular response.
  let section=0,surface=0,pivot=V(),arc=0
  const set=(part,material=0,pt=V(),angle=0)=>{section=part;surface=material;pivot=pt;arc=angle}
  function vertex(x,y,z,c,k=1){
    if(!swatches.has(c))swatches.set(c,new T.Color(c))
    const tint=swatches.get(c)
    pos.push(x,y,z)
    col.push(k*tint.r,k*tint.g,k*tint.b)
    motion.push(hip,section,surface,drummer?1:old?.7:young?.25:0)
    joint.push(pivot.x,pivot.y,pivot.z,arc)
  }
  // Sections run counterclockwise around +Y when viewed from above.
  function strip(rows,sides,fn,caps=false){
    const base=pos.length/3
    for(let j=0;j<rows;j++)for(let i=0;i<sides;i++){
      fn(j,tau*i/sides,i)
      const a=base+j*sides+i,b=base+j*sides+(i+1)%sides
      if(j)idx.push(a-sides,b-sides,a,b-sides,b,a)
    }
    if(caps){
      const top=base+(rows-1)*sides
      for(let i=1;i<sides-1;i++)idx.push(base,base+i+1,base+i,top,top+i,top+i+1)
    }
  }
  function loft(c,rows,n=detail(17,8),fold=0,offset=0,tilt=0,caps=true){
    if(distant){
      if(!caps&&rows[1][0]-rows[0][0]<.029)return
      n=min(6,n)
      if(rows.length>4)rows=rows.filter((_,i)=>i===0||i===rows.length-1||i%2)
    }
    strip(rows.length,n,(i,a)=>{
      const [y,w,d,z=0,x=0,tint=1]=rows[i],s=sin(a),v=cos(a)
      const f=fold*(.71*sin(6*a+y*2.32+wave)+.67*cos(9*a-y*3.31+wave)+.39*cos(17*a+y*3.7))
      vertex(x+w*s*(1+f),y+offset+s*tilt,z+d*v*(1+f),c,tint*(1+f*2.38))
    },caps)
  }
  function oval(c,p,w,h,d,n=detail(10,6),roll=0){
    if(distant){
      if(w<.026)return
      // Retain an equator vertex on the padded mallet at every distance.
      n=drummer&&section===9?7:5
    }
    const m=Math.ceil(n*.57)
    strip(m+1,n,(j,a)=>{
      const t=PI*(j/m-.5),x=w*cos(t)*sin(a),y=h*sin(t)
      vertex(p.x+x*cos(roll)-y*sin(roll),p.y+y*cos(roll)+x*sin(roll),p.z+d*cos(t)*cos(a),c,.94+.127*sin(t))
    })
  }
  // Elliptic sleeve, hand, reed, braid or twist of cord along a bent axis.
  function tube(c,points,r,n=detail(10,6),fold=0){
    if(distant){
      if(r<.02&&!drummer)return
      n=4
    }
    let side
    strip(points.length,n,(j,a,i)=>{
      const p=points[j],prior=points[max(0,j-1)],next=points[min(points.length-1,j+1)]
      if(!i){
        const tangent=next.clone().sub(prior).normalize()
        if(!side)side=abs(tangent.y)<.85?V(0,1,0):V(0,0,1)
        const u=tangent.clone().cross(side).normalize()
        side.copy(u).cross(tangent)
        side.u=u
      }
      const rad=Array.isArray(r)?r[j]:r,k=1+fold*(cos(5*a+j*.35)+.45*cos(8*a-j))
      const t=(Array.isArray(rad)?rad[0]:rad)*sin(a)*k,b=(Array.isArray(rad)?rad[1]:rad)*cos(a)*k
      const p0=p.clone().addScaledVector(side.u,t).addScaledVector(side,b)
      vertex(p0.x,p0.y,p0.z,c,(.932+.079*cos(a))*(1+2.17*(k-1)))
    },true)
  }
  const rod=(c,a,b,w,n=detail(7,4))=>tube(c,[a,b],w,n)
  const band=(c,y,w,d,h,z=0,x=0,t=0,n=detail(24,9))=>loft(c,[[y,w,d,z,x,.86],[y+h,w,d,z,x]],n,.012,dy,t,false)
  const v=(x,y,z)=>V(x,y+dy,z)
  const weighted=fn=>{for(const s of sides)fn(s)}
  // Ground contact is modelled at sole height zero, including low kneeling poses.
  weighted(s=>{
    const x=s*(knees?.114:.097+.007*(index%3)),z=footPhase*s
    set(s<0?1:2)
    if(knees){
      loft(lower,[[.001,.057,.128,-.157,x,.61],[.065,.063,.142,-.157,x],[.174,.059,.136,-.115,x]],7)
      return
    }
    const calf=index%3?lower:skin
    loft(calf,[[.041,.039,.044,z,x],[.118,.037,.043,z,x,.62],[.251,.054,.063,z*.87-.014,x],
      [.404,.055,.06,z*.59+.017,x,.78],[.553,.076,.072,z*.44,x]],detail(10,6),.032)
    loft(0x30251c,[[0,.046,.111,z+.046,x,.49],[.02,.049,.117,z+.049,x,.83],[.047,.05,.099,z+.035,x],
      [.08,.041,.056,z-.004,x,.95]],detail(13,6))
    if(near){
      loft(0x4a3628,[[.002,.047,.113,z+.047,x],[.013,.052,.118,z+.049,x]],13,.01,0,0,false)
      for(let j=0;j<3;j++)loft(j===1?trim:sash,[[.081+j*.026,.045,.049,z,x],[.106+j*.026,.044,.048,z,x]],10)
    }
  })
  set(3)
  if(knees){
    loft(lower,[[.004,.186,.27,.099,0,.6],[.037,.23,.326,.099],[.147,.241,.317,.117],[.201,.208,.268,.104],
      [.242,pelvis+.013,.179,.038],[.273,pelvis+.004,.136,.003],[.36,pelvis,.121]],detail(26,10),.063)
    loft(trim,[[.034,.229,.329,.099],[.046,.236,.334,.099]],detail(26,10),.069,0,.006,false)
  }else{
    const width=pelvis+(feminine?.068:.041),dr=hem<.22?.188:.168,slant=.011*sin(wave)
    loft(lower,[[hem,width,dr,.002,0,.68],[hem+.035,width+.006,dr+.005,.002,0,.936],
      [hem+.108,width,.952*dr,.009],[.632,.194*girth,.15,.009,centre],[.744,pelvis+.008,.133,.002],
      [.837,pelvis-.006,.119,0,0,.65],[.907,pelvis-.009,.111]],detail(28,9),.064,0,slant)
    loft(index%3?trim:sash,[[hem+.014,width+.005,dr+.004,.002],[hem+.032,width+.009,dr+.008,.002]],detail(28,9),.064,0,slant,false)
    if(near){
      loft(sash,[[hem+.048,width+.01,dr+.008,.002],[hem+.055,width+.01,dr+.008,.002]],28,.064,0,slant,false)
      const lap=[V(width*.46,hem+.033,dr*.93),V(width*.37,.609,.156),V(.053,.736,.151),V(.062,.872,.12)]
      tube(sash,lap,.007,6)
      if(hem>.24&&index%2)tube(trim,lap.map(p=>p.add(V(.01,0,0))),.0035,5)
    }
  }
  set(4)
  const waist=.146*girth,chest=.176*girth
  const hemEdge=knees?.823:.747+.033*sin(wave)
  loft(cloth,[[hemEdge,pelvis+.038,.166,.002,0,.67],[hemEdge+.029,pelvis+.033,.161,.002,0,.89],
    [.891,waist+.011,.121,.005,0,.63],[.958,waist+.012,.123],[1.047,waist+.021,.134,.002],
    [1.166,chest,.135,.012],[1.244,chest+.017,.119,.006],[1.296,shoulder+.011,.096,-.002],
    [1.341,shoulder-.036,.082],[1.372,.069,.071]],detail(29,10),.054,dy,.011)
  if(near){
    loft(lower,[[hemEdge-.009,pelvis+.04,.166,.002],[hemEdge+.004,pelvis+.04,.168,.002]],29,.054,dy,.011,false)
    const shoulders=[[-.173,1.302,.076],[-.111,1.324,.096],[-.073,1.348,.084],[0,1.353,.079],[.074,1.341,.083],[.124,1.322,.078],[.169,1.295,.074]]
    tube(lower,shoulders.map(([x,y,z])=>v(x,y,-z)),.008,6)
  }
  band(sash,.862,waist+.035,.152,.09,0,0,.016)
  band(trim,.895,waist+.039,.154,.015,0,0,.016)
  const lapel=(s,h)=>[v(s*.064,1.372,.036),v(s*.097,1.315,.083),v(s*.077,1.256,.127),v(.008,1.178,.153),
    v(-s*.064,1.092,.134),v(-s*.116,1.011,.092),v(-s*.147,.937,.053)].slice(0,h)
  if(!distant)for(const s of sides){
    const line=lapel(s,s===1?7:4)
    tube(index%3?lower:trim,line,.024,detail(8,4))
    if(near)tube(index%3?trim:sash,line.map(p=>p.add(V(.002,0,.021))),.0045,5)
  }
  if(near){
    band(0x1f1b19,.933,waist+.038,.156,.008,0,0,.016)
    for(const s of sides){
      const p=[v(.078,.928,.135),v(.088+s*.031,.895,.163),v(.081+s*.026,.826,.167),v(.099+s*.039,.739,.173)]
      tube(index%2?lower:trim,p,[.015,.016,.012,.007],6)
      oval(trim,v(.076,.904,.154),.023,.018,.014,8)
    }
  }
  if(role==='mantle'||old||role==='pouch'){
    loft(role==='mantle'?lower:cloth,[[1.166,chest+.043,.169,.002,0,.73],[1.228,chest+.057,.158],
      [1.306,shoulder+.029,.113],[1.366,.092,.095]],detail(25,10),.052,dy,.029)
    band(trim,1.168,chest+.058,.181,.017,0,0,.029)
  }
  // Smooth throat, mandibular angle and separate hairline. The face points
  // down the local +Z axis. Eye and cheek colour follows the orbital hollows.
  set(5,1)
  loft(skin,[[1.322,.063,.059],[1.399,.056,.054,.008,0,.72],[1.468,.055,.053,.024,0,.65]],detail(14,6),0,dy)
  set(6,1)
  const cheeks=(feminine?.075:.079)+.004*sin(index),chin=feminine?.034:.046
  const skull=[[1.398,.013,.021,.075,0,.56],[1.413,chin,.048,.054,0,.76],
    [1.445,cheeks*.809,.079,.03],[1.474,cheeks*.946,.091,.018],
    [1.499,cheeks,.096,.015],[1.519,cheeks,.092,.014,0,.744],
    [1.532,cheeks,.099,.014],[1.569,cheeks,.092,.011],
    [1.606,.071,.083,.006,0,.863],[1.636,.045,.05,.001]]
  if(near){
    // Build the orbit into the cheek, with a shaded bridge and receding
    // temple. A three-quarter glance needs visible lids, not painted dots.
    const G=(u,y,w,h)=>Math.exp(-((u/w)**2+(y/h)**2))
    const age=old?1:young?.11:.42+.19*cos(wave)
    const eye=.031+.002*sin(1.8*index)
    const levels=[[1.4,.013,.029,.062],[1.409,chin*.82,.043,.059],[1.423,chin+.013,.057,.045],
      [1.438,cheeks*.806,.074,.031],[1.446,cheeks*.85,.079,.029],[1.455,cheeks*.896,.083,.025],
      [1.467,cheeks*.924,.086,.021],[1.477,cheeks*.969,.089,.019],[1.489,cheeks,.093,.014],
      [1.496,cheeks,.095,.011],[1.504,cheeks,.096,.01],[1.512,cheeks,.096,.01],
      [1.521,cheeks,.095,.014],[1.532,cheeks,.096,.014],[1.545,cheeks,.094,.015],
      [1.561,cheeks,.091,.014],[1.58,cheeks,.09,.01],[1.616,.064,.073,.004],[1.638,.031,.038,.003]]
    strip(levels.length,42,(i,a)=>{
      const [y,w,d,z]=levels[i],x=sin(a)*w,u=abs(x),side=max(0,cos(a))
      const dark=G(u-eye,y-1.504,.019,.012)
      const cheek=G(u-.041,y-1.482,.026,.015)
      const jaw=G(u-.04,y-1.439,.021,.023)
      const brow=G(u-eye,y-1.521,.022,.009)
      const nostril=G(u-.013,y-1.469,.007,.006)
      const nose=G(x,y-1.479,.011,.018)+.52*G(x,y-1.502,.008,.027)
      const f=(.011*cheek-.005*dark+.007*brow-.006*jaw*age+.015*nostril+.023*nose+
        .004*G(x,y-1.446,.024,.008)+.006*G(x,y-1.417,.018,.011))*side
      const shade=.81+.19*side+(.094*cheek-.33*dark-.12*age*jaw+.11*brow-.24*nostril)*side
      vertex(x,y+dy,z+cos(a)*d+f,skin,shade)
    },true)
    weighted(s=>{
      const x=s*eye
      const eyeLid=(edge,d)=>[v(.015*s,1.503,.103),v(.023*s,1.503+.0032*edge,.104+d),
        v(x,1.503+.0044*edge,.102+d),v(.041*s,1.505+.003*edge,.098+d),v(.047*s,1.506,.094)]
      tube(0x9e8069,eyeLid(0,.001),[.001,.0034,.004,.0035,.001],7)
      tube(0x4b2d23,eyeLid(1,.002),[.001,.0016,.0017,.0016,.001],5)
      tube(skin,eyeLid(-1,.002),[.001,.0018,.002,.002,.001],5)
      oval(0x231c18,v(x,1.504,.104),.005,.0043,.0034,9)
      tube(hair,[v(.013*s,1.518,.109),v(.025*s,1.522,.112),v(.04*s,1.525,.103),v(.053*s,1.523,.091),v(.061*s,1.518,.078)],
        [.002,.004,.004,.003,.001],7)
      oval(skin,v(.077*s,1.49,.003),.014,.026,.017,11,s*.128)
      oval(0x71402d,v(.089*s,1.491,.005),.004,.017,.011,8)
      oval(0x4f3529,v(.011*s,1.468,.121),.0053,.0024,.004,7)
      if(feminine||drummer)oval(trim,v(.079*s,1.46,.009),.006,.01,.006,7)
    })
    const mouth=[v(-.022,1.444,.104),v(-.009,1.445,.111),v(0,1.444,.112),v(.008,1.445,.111),v(.022,1.444,.104)]
    tube(lip,mouth,[.001,.003,.0045,.003,.001],7)
    tube(0x5b3325,mouth.map(p=>p.add(V(0,.0005,.003))),[.001,.0012,.0014,.0012,.001],6)
  }else{
    loft(skin,skull.filter((_,i)=>[0,1,3,5,7,9].includes(i)),8,0,dy)
    loft(skin,[[1.461,.011,.011,.109,0,.53],[1.472,.015,.016,.116],[1.491,.01,.015,.115],[1.531,.007,.007,.107]],5,0,dy)
    oval(lip,v(0,1.447,.108),.023,.0048,.005,5)
    weighted(s=>{
      oval(skin,v(.078*s,1.485,.003),.013,.026,.019,5,s*.177)
      oval(0x44251d,v(s*.034,1.503,.104),.0168,.0049,.005,5,s*.095)
    })
  }
  set(6,2)
  if([0,6,11,14,20].includes(index)){
    loft(hair,[[old?1.322:1.381,.012,.014,.091],[1.402,chin+.008,.049,.066],
      [1.427,.057,.065,.043],[1.459,.061,.045,.028]],detail(16,7),.037,dy)
    if(near)weighted(s=>tube(hair,[v(0,1.458,.114),v(.027*s,1.453,.11),v(.041*s,1.443,.092)],[.004,.006,.002],6))
  }
  const wrap=[1,4,9,13,15,17,19,20].includes(index)
  const loose=[2,7,12,21,23].includes(index)
  const knots=[3,8,10,18].includes(index)
  const n=distant?6:detail(36,8)
  const line=a=>1.564-.005*cos(6*a+index)-.065*(1-cos(a))**1.09+.029*sin(a)**6
  strip(6,n,(j,a)=>{
    const edge=line(a)
    const h=[edge,edge*.54+1.594*.46,1.606,1.632,1.647,1.65][j]
    const size=[.951,1.008,.962,.715,.399,.012][j]
    const combed=.921+.135*cos(a*13+j*.38)+.091*sin(5*a-j*.839)
    vertex(size*.087*sin(a),h+dy,.004+size*.111*cos(a),hair,combed)
  },true)
  if(near)for(let j=-9;j<=9;j++){
    const a=j*.309
    const start=line(a)
    tube(index%2?hair:0x3b2c20,[v(.082*sin(a),start+.004,.106*cos(a)),
      v(.087*sin(a),1.585,.114*cos(a)),v(.068*sin(a),1.627,.086*cos(a)),
      v(.035*sin(a),1.648,.033*cos(a)-.008)],[.001,.0025,.002,.001],4)
  }
  if(wrap){
    set(6)
    const hue=drummer?0x7c3523:index%3?lower:trim
    loft(hue,[[1.535,.094,.119],[1.56,.103,.123],[1.591,.099,.115],[1.614,.086,.108]],
      detail(21,9),.027,dy,.021)
    band(trim,1.547,.104,.126,.012,0,0,.023)
    if(near)band(sash,1.573,.105,.125,.007,0,0,.019)
    tube(hue,[v(-.083,1.581,-.077),v(-.081,1.496,-.112),v(-.099,1.39,-.098)],[[.034,.022],[.022,.019],[.017,.009]],detail(7,4))
  }
  if(![1,2,8,13,14,15,22].includes(index)){
    const z=loose?-.106:-.032,h=loose?1.565:1.663
    set(6,2)
    oval(hair,v(0,h,z),.055,.065,.057,detail(13,7))
    set(6)
    band(index%3?braid:trim,h-.014,.056,.059,.013,z,0,.014,detail(15,6))
    if(near&&feminine)rod(braid,v(-.089,h-.019,z),v(.088,h+.017,z),.004,7)
  }
  if(knots||loose){
    set(6,2)
    const end=loose?1.258:1.349
    for(let j=0;j<(knots?2:1);j++){
      const s=knots?j*2-1:0
      const p=[v(.035*s,1.566,-.087),v(.041*s,1.477,-.093),v(.038*s,1.385,-.083),v(.058*s,end,-.123)]
      tube(hair,p,[.023,.022,.02,.014],detail(8,5))
      if(near)for(let i=0;i<9;i++){
        const q=p[0].clone().lerp(p[3],(i+1)/10)
        oval(i===8?trim:hair,q,.023,.02,.019,7,i%2?.68:-.71)
      }
    }
  }
  // Pose the two elbows from the intended wrist contact. The pole is below
  // and outside the shoulder so the silk clears the ribcage even on a salute.
  const cup=role==='offer'||role==='kneelCup',jug=role==='jug'
  const joined=cup||jug||['salute','pray','link','fold','kneelFold'].includes(role)
  const lift=role==='pray'?1.302:role==='salute'?1.176:role==='link'?1.088:1.008
  const both=v(0,1.024,.093)
  weighted(s=>{
    const deltoid=v((shoulder-.004)*s,1.285,-.004)
    let wrist=v(.235*s,.793,.087),hand=v(.228*s,.722,.098),amplitude=.087
    if(joined){
      if(cup){
        wrist=v(.134*s,1.109,.294)
        hand=v(.091*s,1.127,.323)
      }else if(jug){
        wrist=v(.129*s,.984,.223)
        hand=v(.094*s,1.009,.277)
      }else{
        wrist=v(.092*s,lift+s*.014,.23)
        hand=v(.024*s,lift+s*.018,.241)
      }
      amplitude=cup?.19:.085
    }else if(drummer){
      wrist=v(.217*s,1.103,.348)
      hand=v(.204*s,1.146,.414)
    }else if(role==='kneel'){
      wrist=v(.147*s,.812,.265)
      hand=v(.135*s,.769,.326)
    }else if(basket||role==='rest'&&s>0||role==='lean'&&s<0||role==='pouch'){
      wrist=v(.184*s,.975,.119)
      hand=v(.129*s,.973,.152)
      amplitude=.056
    }else if((role==='point'&&s===1)||(role==='turn'&&s===-1)){
      wrist=v(.241*s,1.195,.425)
      hand=v(.249*s,1.209,.494)
      amplitude=.278
    }else if((role==='raise'||role==='listen')&&s===1){
      wrist=v(.127*s,role==='listen'?1.269:1.455,.184)
      hand=v(.087*s,role==='listen'?1.309:1.51,.153)
      amplitude=.073
    }else if(role==='look'&&s===-1||role==='elbows'||role==='mantle'&&s===1){
      wrist=v(.128*s,1.105,.162)
      hand=v(.091*s,1.163,.156)
      amplitude=.125
    }
    const path=wrist.clone().sub(deltoid),length=path.length(),direction=path.normalize()
    const forward=(.278**2-.246**2+length*length)/(2*length)
    const pole=V((.165+.031*cos(index))*s,-1,.025)
    pole.addScaledVector(direction,-direction.dot(pole)).normalize()
    const elbow=drummer?v(.208*s,1.052,.134):deltoid.clone().addScaledVector(direction,forward)
      .addScaledVector(pole,sqrt(max(0,.278**2-forward**2)))
    const ab=t=>deltoid.clone().lerp(elbow,t)
    const bc=t=>elbow.clone().lerp(wrist,t)
    const radius=(index%4===0?.088:.079)*girth
    const cut=drummer||role==='point'||role==='reed'||role==='turn'||young
    set(4)
    if(near){
      tube(cloth,[ab(-.121),ab(-.034),ab(.216),ab(.463),ab(.679),ab(.743),ab(.854),ab(1.091)],
        [.041,radius*.84,radius,radius*.913,radius*.888,radius*.984,radius*.923,radius*.847],16,.047)
      oval(cloth,elbow,radius*.86,radius*.856,radius*.87,12)
    }else tube(cloth,[ab(-.089),ab(.328),ab(1.106)],[.049,radius,radius*.872],6,.056)
    const pivot=joined?both:elbow
    const arm=m=>set(drummer?9:7,m,pivot,drummer?s:amplitude)
    arm(0)
    const end=cut?.295:.893
    if(near){
      tube(cloth,[bc(-.16),bc(.024),bc(.22),bc((end+.22)*.5),bc(end-.032),bc(end)],
        [radius*.74,radius*.853,radius*.837,radius*.769,.065,.063],14,.043)
    }else tube(cloth,[bc(-.145),bc(.136),bc(end)],[radius*.682,radius*.853,.063],6)
    tube(index%3?trim:lower,[bc(end-.086),bc(end+.025)],[.068,.067],detail(14,6),.028)
    if(near)tube(sash,[bc(end-.104),bc(end-.076)],.068,14,.026)
    arm(1)
    tube(skin,[bc(end-.03),bc((1+end)*.5),wrist,hand],[.043,.036,.03,.031],detail(12,6))
    if(near){
      const axis=hand.clone().sub(wrist).normalize(),outer=V(.62*s,.09,.241)
      if(abs(axis.x)>.77)outer.set(.053,.36,.681)
      outer.addScaledVector(axis,-axis.dot(outer)).normalize()
      const palm=t=>hand.clone().addScaledVector(axis,t)
      tube(skin,[palm(-.041),palm(-.012),palm(.018),palm(.033)],[.029,.039,.034,.024],10)
      const thumb=outer.clone().cross(axis)
      for(let j=-1;j<=2;j++){
        const width=(j-.41)*.015
        const tip=palm(role==='point'&&s===1&&j===-1?.126:drummer?.044:.075-.009*abs(j))
          .addScaledVector(outer,width).addScaledVector(thumb,-.019*s)
        tube(skin,[palm(.014).addScaledVector(outer,width),
          palm(.044).addScaledVector(outer,width).addScaledVector(thumb,.003*s),tip],[.0095,.008,.0066],6)
      }
      tube(skin,[palm(-.029).addScaledVector(outer,-.018),palm(-.003).addScaledVector(outer,-.045),
        palm(.027).addScaledVector(outer,-.032).addScaledVector(thumb,-.013*s)],[.013,.012,.009],6)
    }else oval(skin,hand,.032,.044,.035,5)
    if(drummer){
      // At full extension 0.716 + 0.056 m reaches the hide. Use the same
      // shoulder pivot for the hand, thong, handle and padded head.
      arm(3)
      const tip=v(.175*s,1.373,.716),grip=hand.clone().lerp(tip,-.393)
      rod(0x573723,grip,tip,.012,detail(10,5))
      rod(braid,grip,grip.clone().lerp(hand,.34),.015,detail(10,5))
      oval(0x884f30,tip,.056,.056,.056,detail(16,7))
      if(near)rod(sash,tip.clone().lerp(hand,.143),tip.clone().lerp(hand,.208),.017,9)
    }
  })
  if(cup||jug){
    set(7,3,both,cup?.19:.085)
    loft(jug?0x754332:0x733c29,jug?[
      [.905,.044,.044,.226],[.927,.078,.078,.226],[1.016,.102,.102,.226],[1.058,.099,.099,.226],
      [1.117,.054,.054,.226],[1.156,.045,.045,.226],[1.166,.056,.056,.226]
    ]:[[1.089,.048,.048,.323],[1.103,.071,.071,.323],[1.16,.111,.111,.323],[1.184,.113,.113,.323]],
    detail(22,9),.01,dy)
    if(!jug)band(trim,1.179,.115,.115,.011,.323)
    else band(braid,1.119,.056,.056,.016,.226)
  }
  if(basket){
    set(4)
    const w=role==='carry'?.209:.164
    loft(straw,[[.762,.132,.121,-.247],[.836,.144,.132,-.256],[1.132,w,.15,-.252],
      [1.179,w+.009,.156,-.244],[1.186,w-.011,.144,-.244],[1.124,w-.02,.132,-.242]],detail(19,8),.02,dy)
    band(braid,1.149,w+.013,.162,.036,-.247)
    if(near)for(let j=0;j<11;j++){
      const f=j/11
      band(j%4?0x846138:0x62462c,.805+.352*f,.145+(w-.135)*f,.135+.025*f,.009,-.254)
    }
    weighted(s=>tube(0x58432d,[v(s*.149,1.07,-.271),v(s*.114,1.326,-.134),v(s*.134,1.348,.017),
      v(s*.16,1.226,.105),v(s*.174,.98,.102),v(s*.168,.907,-.174)],.017,detail(8,4)))
    if(role==='reed')for(let i=-3;i<4;i++){
      const h=1.383+.131*cos(i*2.5)
      rod(i%2?0x9d8d5f:0x938051,v(i*.027,1.119,-.266),v(i*.041,h,-.346),.012,5)
    }
  }
  if(role==='pouch'||role==='rest'||role==='listen'){
    set(4)
    oval(0x74462b,v(.139,.779,.131),.064,.092,.042,detail(12,6),-.17)
    tube(braid,[v(.113,.921,.115),v(.121,.851,.167),v(.161,.838,.16),v(.157,.921,.097)],.009,5)
  }
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  for(const [name,a,size] of [['position',pos,3],['color',col,3],['motion',motion,4],['joint',joint,4]])
    g.setAttribute(name,new T.Float32BufferAttribute(a,size))
  g.computeVertexNormals()
  return g
}
