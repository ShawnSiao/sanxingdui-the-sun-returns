import * as T from 'three'

// Dimensions in millimetres, relative to the bottom of the chin.
// Keep an analytic surface for fitting the lids, lips and hair roots.
export function portrait({add,skin,hue,hero,priest,pour=false,bearer,founder,helper,top,trim,egg,cord,band}){
  const {sin,cos,PI,abs,sqrt,min,max,pow,exp}=Math,tau=PI*2
  const mix=(a,b,t)=>a+(b-a)*t
  const sat=x=>max(0,min(x,1)),bell=x=>exp(-x*x)
  const noise=i=>{const t=sin((i+17.7)*473.38)*18876.9;return t-Math.floor(t)}
  const skinTone=new T.Color(skin),hair=0x231c18
  const [skinId,hairId,metalId,eyeId]=[1,2,3,4]
  const count=(h,l)=>hero?h:l
  // Shared head meshes are keyed by role and complexion. The two officials
  // and both groups of standard bearers keep separate, repeatable proportions.
  const senior=priest&&!pour,variant=hue%2
  const worker=founder||!priest&&!bearer&&!helper&&hue===1
  const focused=worker||pour
  const age=senior?.96:worker?.81:pour?.68:bearer?.25+.3*variant:[.74,.21,.47,.14,.55,.32][hue]
  const build=senior?.68:worker?.84:pour?.77:bearer?.84-.5*variant:[.3,.45,1,.18,.69,.01][hue]
  const broad=(build-.5)*8.6+(worker?3.8:pour?.15:.83)
  const brow=senior?-1.05:worker?-.4:pour?-.21:bearer?1-variant*2:(noise(hue)-.5)*2.9
  const eyeGap=16.7+.82*build+.38*brow
  const eyeWidth=25.96+.62*brow+1.71*build
  const noseW=11.62+1.56*build+.42*brow+(worker?1.13:senior?.81:0)
  const lips=21.75+3.15*build+1.69*age+(pour?1.23:worker?-1.41:0)
  const smile=senior?-.31:pour?-.52:worker?-.61:bearer?-.64:(noise(hue+36)-.43)*3.27
  const beard=senior?.96:worker?.85:pour?.71:bearer?.41*variant:hue===0?.74:hue===2?.32:0
  const stubble=new T.Color(0x392b23)
  const profile=[
    [-1,8,71,61,47],[1,18,81,59,34],[5,29,87,52,23],
    [11,38+broad*.5,90,41,13],[19,47+broad*.8,91,28,1],[26,53+broad*.85,92,18,-12],
    [33,58+broad*.8,93,10,-23],[47,61+broad*.92,94,6,-52],[59,63+broad*.8,95,4,-72],
    [75,68+broad*.6,96,3,-81],[87,70+broad*.46,95,2,-85],[100,70+broad*.28,93,1,-88],
    [112,69+broad*.21,94,0,-91],[121,69,96,-1,-93],[138,70,95,-3,-95],
    [154,71,91,-4,-94],[171,69,85,-6,-89],[188,61,72,-8,-79],
    [200,49,55,-10,-64],[210,30,28,-11,-42],[215,14,5,-12,-26],[216,1,-11,-12,-13]
  ]
  function section(y){
    let j=1
    while(j<profile.length-1&&profile[j][0]<y)j++
    const a=profile[max(0,j-2)],b=profile[j-1],c=profile[j],d=profile[min(j+1,profile.length-1)]
    const span=c[0]-b[0],t=sat((y-b[0])/span)
    const smooth=k=>mix(b[k],c[k],t*t*(3-2*t))+span*t*(1-t)*
      ((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0]))
    return [smooth(1),smooth(2),smooth(3),smooth(4)]
  }
  function mouthLine(x){
    const u=abs(x)
    return 40.38+.51*brow-.39*bell(x/5.3)+.45*bell((u-8)/5)+(smile-.89)*(u/lips)**2+.41*bell((u-17.6)/3.95)+.61*x/lips+.16*sin(.26*x+.7)+.068*sin(.93*x)
  }
  function sculpt(x,y){
    // Blend the cheek and orbicularis planes into the jaw. A narrower ridge over
    // the alar cartilage and the philtrum prevent a continuous nose/lip bulge.
    const u=abs(x),g=(a,b,w,h)=>bell((u-a)/w)*bell((y-b)/h)
    const fold=noseW+5.71+max(0,65-y)*(.61-.0047*(65-y))
    const eye=eyeGap+.51*eyeWidth
    const malar=(3.43+age*1.21)*g(45,81+x*.027,21,17)-(.56+age*2.1)*g(50,57,16,22)
      -1.82*g(63,112,12,19)+2.2*g(53,35,16,18)+.92*g(29,68,13,17)+.82*g(35,51,13,14)
      -.77*g(21,74,4.5,7)+1.21*g(58,87,9.7,10.2)
    const orbit=(2.3+age*1.44)*g(26,115+brow+.096*u,19,9)
      -5.76*g(eye,104+brow,20,12)+(.64+age*1.65)*g(eye,94+brow,15,4.7)
      -.92*age*g(eye,89+brow+.16*(u-eye),14,2.93)-.91*g(13.6,101+brow,4.52,7.6)
      +.74*g(22,107+brow,9,3.41)-.8*g(15.3,97+brow,3.57,6.3)
    const mouth=(3.79+1.34*age)*g(7,43,15,17)+1.2*g(8,35,12,6.5)-2.08*g(lips-1,40,4,5)
      -(age*1.39+.22)*g(fold,52,4.2,14)+1.1*g(fold+5,55,6,14)
      -1.29*g(0,52,2.68,7)+.9*g(4.2,54,2.5,7)
      +(1.61+age*.45)*g(0,14,21,10)-1.43*g(0,28,14,4.63)-.53*g(0,14,3.91,6.73)
    // The nose turns under at the columella. A flared alar wing
    // folds back on each side into the crease above the upper lip.
    const bridge=(6.47+2.31*age+.39*brow)*g(0,92,noseW*.81,26)+3.68*g(0,82,13,20)
    const alae=(10.55+1.23*build)*g(noseW-.3,68.14,7.15,6.77)
      -2.24*g(noseW+6.54,68,2.59,6.17)+6.98*g(0,63.32,4.86,4.34)
      -2.95*g(noseW*.716,63.86+.154*(u-9),4.51,2.14)+.74*g(17.37,64,3.11,3.67)
    const bulb=(11.05+age*1.61)*g(0,72.28,noseW*.816,9.13)
      +1.68*g(3.78,70.29,3.93,4.75)-2.04*g(9.11,70.32,2.51,4.18)
      +.36*sin(x*.22)*g(6,75,12,17)
    const lines=-age*age*(.85*g(3.9,119,1.74,7.6)
      +.38*g(18,132-.044*u+sin(u*.16),28,1.37)+.24*g(18,139-.07*u,25,1.61))
    const asymmetric=.43*(x/44)*g(31,86,22,47)+.36*sin(x*.16+y*.09)*g(44,67,33,34)
    const nasolabial=-age*(.57*g(fold+1.4,49,1.99,11.4)+.31*g(fold-1.8,47,1.35,10.8)+.72*g(lips+.14*(40-y),36,2.34,10.3))
    return malar+orbit+mouth+bridge+alae+bulb+lines+asymmetric+nasolabial
  }
  function depth(x,y,p=section(y)){
    const [w,f,c]=p,xn=min(.9999,abs(x)/w)
    return c+(f-c)*sqrt(1-pow(xn,2.48))+sculpt(x,y)*sat((1-xn)*5)
  }

  function patch(n,m,fn,tone,id=skinId,flip=false){
    const g=new T.BufferGeometry(),pos=[],cols=[],idx=[],close=[]
    const base=new T.Color(tone)
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [x,y,z,f=1,c=base,blink]=fn(i/n,j/m,i,j)
      pos.push(.001*x,.001*y,.001*z)
      cols.push(c.r*f,c.g*f,c.b*f)
      if(blink)close.push(0,.001*blink[0],.001*blink[1])
      if(i<n&&j<m){
        const k=j*(n+1)+i,a=k+1,b=k+n+1
        if(flip)idx.push(k,b,a,a,b,b+1)
        else idx.push(k,a,b,a,b+1,b)
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
    if(close.length)g.userData.close=close
    g.setIndex(idx);g.computeVertexNormals()
    add(g,tone,0,0,0,0,0,0,id)
  }
  const cheek=new T.Color(0x994b39),temple=new T.Color(0x714a39)
  const beardAt=(x,y)=>{
    const u=abs(x)
    const moustache=bell((y-(50.6-.47*max(0,u-6)))/4.53)*sat((27-u)/9)*(.37+.63*sat(u/7))
    const jaw=sat((35+.82*max(0,u-16)-y+1.38*sin(.46*x+.16*y))/17)*sat((u+abs(y-29)*.96)/24+.18)
    const goatee=sat((26-y)/6)*sat((23-u)/9)
    return beard*max(1.13*moustache,.86*jaw,1.02*goatee,.63*bell(u/8.3)*bell((y-27)/4.76))
  }
  // Asymmetric recession, temples, a narrow sideburn, then the rise
  // above the ear. Both the skin pigment and hair mesh follow this line.
  function hairline(a){
    const c=cos(a),s=sin(a)
    return 57+102*T.MathUtils.smoothstep(c,-.365,.914)+8*bell((c-.47)/.17)
      -5*bell(s/.23)*max(0,c)+2.6*sin(6*a+.81*hue)+1.21*sin(16*a)+.73*sin(35*a)
      +41*bell((c+.061)/.201)+age*8.5*max(c,0)-15*bell((c-.266)/.098)
      +.73*sin(71*a+.54*hue)+.38*cos(115*a)
  }
  function facial(u,v){
    const t=2*u-1,a=PI*(.37*t+.63*t*t*t),b=cos(a)
    const y=-1+217*(.825*v+.175*v*v*v),p=section(y)
    const x=p[0]*sin(a),u0=abs(x),front=sat(b*2.7)
    const z=b>=0?depth(x,y,p):p[2]+(p[2]-p[3])*b
    const raised=y-9*T.MathUtils.smoothstep(y,163,216)+max(0,1-b)*
      (4.6*bell((y-11)/17)+4.3*bell((y-31)/19))*(1-T.MathUtils.smoothstep(.014,.86,b))
    const D=(x0,y0,w,h)=>bell((u0-x0)/w)*bell((y-y0)/h)
    const sun=D(38,78,20,15)*.292+D(6,69,12,8)*.39+D(16,58,14,7)*.18
    const hairRoot=hairline(a)
    const wisp=1-T.MathUtils.smoothstep(hairRoot-y-1.48*sin(87*a),-2.5,7.33)
    const sideburn=bell((b-.27)/.128)*T.MathUtils.smoothstep(y,66,103)
    const c=skinTone.clone().lerp(cheek,sun).lerp(temple,.22*D(54,111,14,22))
      .lerp(stubble,Math.min(.94,beardAt(x,y)*.81+wisp*.92+sideburn*.39))
    const eye=eyeGap+.53*eyeWidth
    const shadow=.38*D(eye,103,19,14)+.39*D(8,61,13,5)+.12*D(45,55,12,24)
      +.18*D(lips,40,7,8)+.12*D(0,28,19,4)+.12*D(56,127,14,22)
      +age*.12*D(13,95,7,9)+.13*D(noseW+6,66,3.6,8)
      +.135*age*D(eye,89+brow+.14*(u0-eye),13,2.76)+.14*age*D(48,98,11,2.14)
      +.22*age*age*D(4,119,1.81,7.9)
      +.22*age*D(noseW+6+max(0,65-y)*.39,52,3,13)
    const variation=(noise(v*724+u*23)-.5)*(.08+.13*age+beardAt(x,y)*.34) - age*(.21*D(45+x*.21,67,2.9,2.7)+.27*D(25,76+x*.21,1.49,1.98))
    const central=age*(.17*D(11,130-1.72*sin(x*.125),28,.82)+.19*D(18,136-1.7*sin(x*.13),28,.88)
      +.148*D(6.1,118+sin(x*.34),1.07,5))
    const crow=age*D(51,101,9,8)*(.069+.12*bell((y-97+.19*u0-9)/.72)+.089*bell((y-94+.39*u0-17)/.81))
    // Reserve a real hollow behind the concha; the skull no longer
    // pokes through the recessed canal when seen in profile.
    const earWell=bell((y-88)/18.8)*bell((z-3)/10.1)
    const masseter=2.75*bell((y-44)/13)*bell((z-17)/30)-1.14*bell((y-63)/9.4)*bell((z-32)/19)
    const skull=x+Math.sign(x)*(masseter-7.1*earWell)
    return [skull,raised,z,(1-(shadow+central+crow)*front+variation*.25)*(.63+.37*sat((y+4)/11))*(.89+.11*front),c]
  }
  patch(count(194,32),count(159,28),facial,skin)
  patch(count(174,32),1,(u,v)=>{
    const [x,y,z]=facial(u,0)
    return [x*v,mix(3,y,v),mix(57,z,v),.53]
  },skin)
  const canthus=new T.Color(0x9e5544)

  for(const s of [-1,1]){
    // Shared boundaries keep upper lid, limbus, lash line and inner corner
    // together throughout the blink. The lower lid travels the shorter arc.
    function eye(u,t){
      const x=s*(eyeGap+eyeWidth*u),q=pow(max(0,sin(PI*u)),.46)
      const incline=.31+.24*brow+.25*s-(focused?.43:0)
      const inner=bell((u-.055)/.117)
      const rim=101.42+brow+incline*u+.24*s-.84*inner+.33*bell((u-.98)/.21)
      const top=4.33-.58*age+.19*s-.53*u-.29*inner-(focused?.91:0)+.28*bell((u-.39)/.28)
      const base=-2.9+.43*u-.74*bell((u-.62)/.29)
      const y=rim+q*mix(base,top,t)
      const cornea=1.41*bell((u-.49)/.236)*bell((y-101-brow)/6.45)
      const height=q*(3.88+.54*(u-.5)+cornea-.031*(y-rim)**2)
      return [x,y,depth(x,y)+height+.16,q]
    }
    const [,iy]=eye(.487,focused?.401:senior?.537:.483)
    // Store lid coordinates in the eye mesh. The orbital shader locates
    // the pupil independently, without sliding the whites over the lids.
    patch(count(61,14),count(19,5),(u,v)=>{
      const [x,y,z]=eye(u,v)
      const [,by,bz]=eye(u,.253)
      const param=new T.Color().setRGB(u,v,.5+(y-iy)/18)
      return [x,y,z,1,param,[by-y,bz-z-.28]]
    },skin,eyeId,s<0)
    for(const side of [-1,1]){
      const up=side===1
      const offsets=up?[0,.36,.77,1.31,2.31,3.39,4.14,4.92,6.21,8.4,11.6]:[0,.48,1.13,2.16,3.62,5.23,6.8,9.7]
      const heights=up?[0,.18,.29,.21,.01,-.37,-.32,-.08,.16,.18,.01]:[0,.08,.23,.22,.01,-.07,.07,.01]
      const shade=up?[.16,.24,.47,.69,.78,.51,.59,.75,.84,.86,.84]:[.44,.64,.84,.86,.79,.77,.82,.84]
      patch(count(44,11),offsets.length-1,(u,v,i,j)=>{
        const [x0,y0,z,w]=eye(u,up?1:0)
        const fold=up?bell((u-.238)/.218):0
        const x=x0+s*(u-.45)*v*6.42,y=y0+side*offsets[j]*(.35+.65*w-.22*fold)
        const d=(1-v)**1.72
        const margin=1-T.MathUtils.smoothstep(w,.02,.32)
        const lidBase=z-depth(x0,y0)-.16
        const h=depth(x,y)+.16+max(.01,d*lidBase+heights[j]*w+.67*fold*bell((v-.4)/.36))
          -.27*v**3-.66*margin*v
        const [,by,bz]=eye(u,.253)
        const pigment=mix(.63,shade[j],w)*(1-.083*fold)
        const flush=skinTone.clone().lerp(canthus,.57*bell((u-.057)/.11)*bell(v/.28)
          +.15*bell(v/.24)+.23*bell((u-.944)/.1)*bell(v/.21))
        return [x,y,h,pigment,flush,[(by-y0)*d,(bz-z+.21)*d]]
      },skin,skinId,s*side<0)
    }
    if(hero)for(let i=0;i<43;i++){
      const a=.13+i*.019
      patch(1,2,(u,v)=>{
        const [x,y,z,w]=eye(a+.01*u,1),[,by,bz]=eye(a+.01*u,.253)
        return [x+s*(v*.96+u*(1-v)*.17),y+v*(v-.36)*1.6*w,z+v*(1.74+1.4*noise(i))*w,
          .9+.4*v,undefined,[by-y-1.5*v,bz-z+.17]]
      },hair,hairId,s<0)
    }
    function browAt(u,v){
      const x=s*(11.4+43*u),w=pow(max(0,sin(PI*u)),.37)
      const y=113.8+brow+(4.38+1.06*age)*sin(PI*u*.965)-4.17*u+(v-.5)*w*(8.71-3.2*u)+s*.58
        +age*(.68*u-.36)+.58*sin(u*5+s)+.35*sin(u*29+s)
      const shade=skinTone.clone().lerp(stubble,.64*sat(.2+sin(v*PI))*(.95-.53*u))
      return [x,y,depth(x,y)+.24+w*.39,.61+.12*v+.22*u,shade]
    }
    patch(count(25,9),4,browAt,0x674738,hairId,s<0)
    if(hero)for(let i=0;i<212;i++){
      const a=i/243,b=.043+.089*noise(i),f=noise(i+42+3*s)
      patch(3,1,(u,v)=>{
        const lift=(.48+.52*noise(i+42))*(1.21-1.18*a)
        const [x,y,z]=browAt(a+b*u,(f*.96-.21)+u*lift+.094*sin(u*3.79))
        return [x,y+v*.197*(1-u*.91),z+.26,1.01+f*1.46]
      },hair,hairId,s<0)
    }
    if(hero&&age>.64)for(let j=0;j<2;j++){
      patch(17,2,(u,v)=>{
        const x=s*(18.7+31*u),y=94.3-3.6*j+.71*s-1.94*sin(4*u)+4.7*u*u+v*.78+.42*sin(17*u+.4*s+j)
        return [x,y,depth(x,y)+.18,.83-(.19-.06*j)*sin(PI*u)*(.46+.54*sin(PI*v))]
      },skin,skinId,s<0)
    }
    patch(count(36,9),count(12,4),(u,v)=>{
      const w=pow(sin(PI*u),.63),x=s*(4.26+(noseW-.58)*u+.31*s)
      const y=62.93+2.21*u+.94*w+(.38-v)*w*4.14+.29*s
      const wall=pow(sin(v*PI)*w,.68)
      const c=skinTone.clone().lerp(new T.Color(0x4a1d16),sat(.32+wall))
      return [x,y,depth(x,y)+.2+.67*w*bell((v-.08)/.12)-.28*(1-w)**3,.18+1.05*(1-wall)**2,c]
    },skin,skinId,s>0)

    // The auricle is a continuous folded sheet. Its antihelix branches
    // into two crura above the bowl; a recess separates tragus and lobe.
    const earShift=max(0,broad*.28)
    function shell(a,r){
      const t=cos(a),h=sin(a),v=r*t,u=r*h
      const y=88.1+v*(29.4+1.41*s)+1.93*u-.91*u*u
      const z=.1+u*(15.7+1.34*v+1.63*sin(PI*v))-(6.64+.8*brow)*v-.95*bell((v+.93)/.12)
      const d=(x,k,w,b)=>bell((u-x)/w)*bell((v-k)/b)
      const helix=4.05*bell((r-.813+.038*h)/.114)*sat((v+.92)*2.53)
      const concha=3.97*d(.031,-.13,.446,.292)+3.88*d(.253,-.184,.186,.122)
      const arc=4.29*bell((u+.516-.68*(v+.053)**2)/.136)*bell((v+.002)/.484)
      const ridge=arc+3.17*d(-.24+.56*(v-.42),.46,.14,.263)+2.58*d(-.147, .288-.228*u,.28,.092)
      const rim=2.85*d(.211,.082-.49*u,.283,.111)+1.98*d(.52,.18,.111,.276)
      const tragus=4.78*d(.473,-.244,.153,.148)+2.7*d(-.08,-.42,.159,.123)
      const lobe=4.21*d(.134,-.716,.492,.253)
      const recess=2.08*bell((r-.661)/.09)*sat(.87+.5*v)
      const x=70.63+earShift+2.38*r+helix+ridge+rim+tragus+lobe-recess*.49
        +1.54*v-5.23*u-concha-9.71*bell((r-1.022)/.133)
      const tone=.72+.053*(helix+ridge+rim+tragus+lobe)-.069*concha-.087*recess-.13*max(0,u)
      return [x*s,y,z,tone*(1-.14*d(.26,-.51,.51,.38))]
    }
    patch(count(68,17),count(38,8),(u,v)=>shell(tau*u,v),
      skinTone.clone().lerp(cheek,.36),skinId,s>0)
    if(priest||bearer){
      add(new T.TorusGeometry(pour?.0096:.0121,.00166,count(8,5),count(24,16)),0xbd8b4b,s*(.0725+earShift*.001),pour?.053:.0505,.005,0,s*.71,0,metalId)
      egg(0xc09d5a,s*(.0725+earShift*.001),.062,.005,.003,.0038,.003,0,0,8,metalId)
    }
  }
  for(const side of [-1,1]){
    const up=side>0
    // A soft roll of vermilion, a shallow philtral notch and an
    // uneven contact line, with fine vertical folds that taper out.
    patch(count(89,14),count(16,6),(u,v)=>{
      const x=(u*2-1)*lips,w=pow(max(0,sin(PI*u)),.72)
      const seam=mouthLine(x)
      const bow=bell((abs(x)-5.74)/4.4)
      const width=up?6.44+.94*bow:7.32-.29*age+.77*bell(x/11)
      const y=seam+side*v*w*width+.17*sin(x*.84)*v*w+.19*sin(x*.48)*w
      const ripple=.45*sin(x*4.11+v)+.42*sin(x*2.97-.87*v)+.19*sin(x*7.8)
      const roll=(1-v)**1.46*(.57+(up?1.54:2.18)*sin(v*PI))+.23*bell((v-.68)/.18)
      const z=depth(x,y)+.084+w*(roll+.097*ripple*sin(v*PI))-.24*v**5-.22*(1-w)**4
      const c=new T.Color(up?0x78503e:0x905b4b).lerp(skinTone,T.MathUtils.smoothstep(v,.33,.9))
      const shade=.49+.47*T.MathUtils.smoothstep(v,0,.24)+.075*bell((v-.58)/.13)
      return [x,y,z,(shade+.083*ripple*w)*(.84+.16*sqrt(w)),c.lerp(skinTone,(1-w)**2*.53)]
    },skin,skinId,!up)
  }

  // Stubble leans into the jaw, whereas the longer chin hairs drop
  // under their own weight. Faded root pigment remains at distance.
  if(beard>.49){
    fibres(senior?1456:1104,2,j=>{
      const s=j%2?-1:1,k=noise(13+j),u=noise(j+231)
      const x=9+39*u,extent=32+max(0,x-19)*.84
      const y=9+.24*x+(extent-9-.24*x)*noise(77+j)
      if(beardAt(x,y)<.29||x>section(y-2)[0]-3)return
      const length=(.66+2.27*k)*(senior?1.41:1)
      const drift=-u*.67+.57*noise(j+321)
      return (side,v)=>{
        const a=s*(x+drift*v*length+.17*side*(1-v*.82))
        const b=y-v*length
        return [a,b,depth(a,b)+.21+v*(.34+.62*k),.82+.73*k]
      }
    })
    fibres(senior?698:506,4,j=>{
      const s=j%2?-1:1,k=noise(j+953),u=noise(j+255)
      const x=1.55+u*22.6
      const y=49.17+.92*sin(7*u+s)+6.24*noise(j+158)-.029*(x-5.1)**2
      const length=1.68+3.64*k+2.73*u
      const sweep=.34+.41*u+.33*noise(j+42)
      const angle=.21+.32*noise(j+95)
      return (side,v)=>{
        const a=s*(x+sweep*v*length+.182*side*(1-v*.93)+angle*sin(v*3+j))
        const b=y-length*(.82-.15*u)*v
        return [a,b,depth(a,b)+.21+v*(.49+1.68*k),.79+.31*v]
      }
    })
    fibres(senior?1156:861,5,j=>{
      const s=j%2?-1:1,k=noise(j+95),u=noise(j+39),x=.11+u*23.4
      const y=4.7+18.7*noise(419+j)+4.41*(1-u)**2
      const length=(senior?13.31:worker?5.75:8.72)*(.31+.89*k)*(1-.32*u)
      const curl=.33+.69*noise(j+41)
      const slant=-.41*u+.59*(noise(j+123)-.31)
      return (side,v)=>{
        const a=s*(x+length*v*slant+.184*side*(1-v*.93)+curl*v*sin(v*5+j))
        const b=y-v*length
        const front=depth(a,max(6.6,b))+min(0,b-6.6)*.36
        return [a,b,front+.27+.91*v*(.33+k)+curl*sin(PI*v),.76+.41*v]
      }
    })
  }

  // Hair roots sweep around, not through, each ear. Keep the silhouette
  // broken with wisps at the hairline and finer strands over the mass.
  // Move the gathering point beneath the back knot. The scalp changes
  // pitch towards the nape and the temple wisps start below the hairline.
  const plait=hue%3===0&&!bearer
  function lock(a,t){
    const c=cos(a),s=sin(a)
    const line=hairline(a)
    const v=sin(t*PI*.5),y=mix(line,216,v)
    const [w,f,cy,b]=section(y)
    const angle=a+.22*sin(PI*t)+.088*v+.022*sin(11*a+t*3)*sin(PI*t)
    const x=w*sin(angle),d=cos(angle)
    const z=d>0?depth(x,y,[w,f,cy,b]):cy+(cy-b)*d
    const twist=angle+.072*sin(2.9*t+6*a)+.047*sin(a*4+2.3*t)
    const ridge=.72*sin(22*twist)+.41*sin(a*58+v*3)+.26*cos(a*107+.67*sin(12*t+8*a))
    const puff=(5.23+ridge)*T.MathUtils.smoothstep(t,-.008,.123)+.33
    const gather=T.MathUtils.smoothstep(t,.69,1)
    const cx=mix(x+puff*sin(angle)*(1-v),plait?-6:4,gather)
    const cz=mix(z+puff*d*(1-v),plait?-21:-53,gather)
    const cy1=y+puff*v+(plait?.3:1.7)*gather
    return [cx,cy1,cz,(.83+.21*ridge+.13*sin(21*a+5*t))*(1+.67*bell(t/.03))]
  }
  patch(count(221,47),count(23,8),(u,v)=>lock(tau*u,.54*v+.46*v*v),hair,hairId)
  // One indexed strip batch for all the individual fibres. Each has its
  // own radius, pigment and length. The tips thin towards the fastening.
  function fibres(total,steps,curve){
    if(!hero)return
    const g=new T.BufferGeometry(),pts=[],cols=[],idx=[]
    for(let j=0;j<total;j++){
      const c=new T.Color(noise(103+j)<(senior?.095:worker?.037:.012)?0x6a6159:0x3c332c)
      c.multiplyScalar(.42+1.13*noise(j*2.3))
      const path=curve(j,total)
      if(!path)continue
      for(let i=0;i<=steps;i++){
        const v=i/steps,k=pts.length/3
        for(let side=0;side<=1;side++){
          const [x,y,z,col]=path(side,v)
          pts.push(x*.001,y*.001,z*.001)
          cols.push(c.r*col,c.g*col,c.b*col)
        }
        if(i)idx.push(k-2,k-1,k,k,k-1,k+1)
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
    g.setIndex(idx);g.computeVertexNormals()
    add(g,hair,0,0,0,0,0,0,hairId)
  }
  fibres(priest?318:512,priest?9:15,(j,n)=>{
    const a=tau*(j+noise(j)*.74)/n
    const silver=noise(j+57)
    const start=-.002-.039*noise(j)**4
    const raised=.24+noise(j+4)**4*2.64
    const end=priest?.32+.55*noise(j+7):.77+.21*noise(j+7)
    return (u,v)=>{
      const d=a+u*(.0032+.0018*cos(v*5+j))+.018*sin(v*8+j)+.029*v*silver
      const [x,y,z]=lock(d,end*v+start*(1-v))
      const lift=raised*sin(PI*v)+.43
      return [x+lift*sin(a)*(1-v),y+lift*v,z+lift*cos(a)*(1-v),.78+.24*sin(6*v+j)]
    }
  })
  // Finer, shorter growth breaks up the edge at the temples.
  fibres(492,6,(j,n)=>{
    const a=(j/n-.5)*4.19,k=noise(182+j),d=.006+noise(j)**2*.055
    return (u,v)=>{
      const [x,y,z]=lock(a+u*.0022*(.47+.72*v)-.039*(1-v)*sin(j*.81),v*.138-d*(1-v))
      const r=.23+sin(v*PI)*(.51+1.39*k)
      return [x+r*sin(a),y+.77*v,z+r*cos(a),1.11-.31*v]
    }
  })
  fibres(386,4,(j,n)=>{
    const s=j%2?-1:1,a=s*(1.114+.348*noise(j+45))
    const base=hairline(a)+5.4*noise(j+86),length=(8+18*noise(19+j))*bell((cos(a)-.242)/.25)
    return (u,v)=>{
      const theta=a+s*(.0029*u*(1-v*.93)+.039*v+.013*sin(6*v+j))
      const y=base-v*length,[w,f,c,b]=section(y),x=w*sin(theta)
      const z=depth(x,y,[w,f,c,b])
      return [x+s*(.74+.77*sin(PI*v)),y,z+.49*cos(a),.75+.47*noise(j+11)]
    }
  })
  if(!priest){
    const braid=plait
    const h=braid?110:202,back=braid?-87:-66
    function knot(u,v){
      const a=tau*u+.64*v,b=PI*(v-.5)
      const ripple=.031*sin(13*a+5*b)+.022*sin(9*a-2*b)+.014*sin(41*a+7*b)
      const r=cos(b)*(1+ripple)
      return [45*r*sin(a)+5*sin(b),h+34*sin(b)-8*r*cos(a),
        back+40*r*cos(a)+2.9*sin(b),.82+.19*sin(15*a+7*b)+3*ripple]
    }
    patch(count(71,13),count(20,7),knot,hair,hairId)
    fibres(193,14,(j,n)=>{
      const a=(j+noise(j)*.79)/n,slant=.186+.153*noise(j+123)
      const lift=.75+noise(j+32)*1.47
      return (u,v)=>{
        const b=.045+v*.898,d=a+u*.0013+slant*b+.006*sin(7*b+3*j)
        const [x,y,z]=knot(d,b)
        return [x+lift*sin(tau*d),y+lift*(2*v-1),z+lift*cos(tau*d),.77+.31*cos(13*v+j)]
      }
    })
    if(braid){
      for(let j=0;j<3;j++){
        patch(count(10,6),count(60,25),(u,v)=>{
          const a=tau*u,t=tau*(v*3+j/3),r=16-v*5.6
          const z=-105-6.4*sin(v*4)+8*cos(t*2)
          return [r*(sin(t)+cos(a)),111-v*205,z+r*sin(a),.79+.22*cos(a*5+t)]
        },j===0?0x29201e:hair,hairId,true)
      }
      band(0x603120,-.096,.017,.024,.024,-.101)
    }else{
      for(let j=0;j<4;j++)cord(j===2?trim:top,.0025,Array.from({length:17},(_,i)=>
        [.042*sin(i*tau/16),.188+j*.003-.025*cos(i*tau/16),-.062+.038*cos(i*tau/16)]),16,4)
      cord(0x936238,.0023,[[-.069,.192,-.063],[.057,.212,-.062],[.066,.214,-.062]],5,6)
      egg(0xad804b,.06,.213,-.062,.006,.004,.004,0,.16,count(10,7),metalId)
    }
    if(bearer||hue%3===2){
      // Bias-cut head wrap, overlapping the knot on the back of the head.
      const wrap=(u,v,over=0)=>{
        const a=tau*u,c=cos(a),w=sin(a)
        const ripple=1.48*sin(12*v+2.9*w)+.67*sin(21*v+3*c)
        const y=123+v*28+7.8*c+4.33*w+1.3*sin(4*a)
        const r=1.004+.013*cos(6*v)-.018*cos(tau*v)
        return [(80*r+ripple+over)*w,y,(107*r+ripple+over)*c,.83+ripple*.072]
      }
      patch(count(52,20),count(11,4),(u,v)=>wrap(u,v),top,0)
      const steps=count(44,18)
      for(const v of [.04,.96]){
        cord(trim,.00124,Array.from({length:steps+1},(_,j)=>
          wrap(j/steps,v,1.2).slice(0,3).map(n=>n*.001)),steps,count(5,3))
      }
      egg(top,0,.115,-.102,.021,.018,.015,0,.18,count(13,6),0)
      patch(count(8,4),count(22,8),(u,v)=>{
        const x=56*v+13*sin(4*v)+28*(u-.5)
        return [x,118-v*113+7*u,-109-7*sin(v*6)+3*sin(u*7),.85+.18*sin(u*7)]
      },top,0,true)
    }
  }
}


// Sternomastoid ridges running from below the ear to the sternum.
// The underside remains inside the cloth collar during the deepest bow.
export function throat({skin,add,hero}){
  const n=hero?48:16,m=hero?22:6
  const pos=[],col=[],idx=[],c=new T.Color(skin)
  const bell=t=>Math.exp(-t*t)
  for(let i=0;i<=m;i++){
    const t=i/m,y=.471+t*.16
    // The neck ends inside the skull even when the chin is raised.
    const bevel=T.MathUtils.smoothstep(t,.73,1)
    const w=.049+.019*bell(t/.282)+.012*bell((1.08-t)/.26)-.018*bevel
    for(let j=0;j<n;j++){
      const a=j/n*Math.PI*2,x=Math.sin(a),z=Math.cos(a)
      const tendon=bell((Math.abs(x)-.145-.975*t)/.162)*Math.max(z,0)
      const fold=bell((t-.49+.065*z-.021*x)/.019)+.57*bell((t-.57+.061*z)/.019)
      const throat=bell(x/.27)*bell((t-.54)/.101)*Math.max(z,0)
      const r=w+.0042*tendon+.0035*throat-.00067*fold
      const shade=.82+.102*tendon-.11*fold-.37*bell((t-.88)/.219)-.19*bell((t-.396)/.052)
      pos.push(x*r,y,z*(r+.0047)+.029*t*t-.012*bevel)
      col.push(c.r*shade,c.g*shade,c.b*shade)
      if(i){
        const k=(i-1)*n+j,b=(i-1)*n+(j+1)%n
        idx.push(k,b,k+n,k+n,b,b+n)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(idx);g.computeVertexNormals()
  add(g,skin)
}
