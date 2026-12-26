import * as T from 'three'
import {casting} from './effigy.js'

// Pit 3: the frontal view of the conserved fragments and the lateral
// research reconstruction published by Xinhua 2026-07-10 were used together.
// Here the broken lip and the knees are completed for the ritual scene.
// The zoomorphic support from pit 8 is not part of this model.
export function kneeling(M){
  const {grid,loft,wire,egg,plate,finish,add}=casting()
  const {bronze:B,lip:L,dark:D,ivory:I}=M
  const {sin,cos,abs,max,min,PI,sqrt}=Math
  const tau=PI*2
  const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
  const point=(a,y,r)=>[sin(a)*r,y,cos(a)*r]
  function bead(m,y,r,t,n=56){
    add(m,new T.TorusGeometry(r,t,6,n),0,y,0,PI/2)
  }
  function polar(m,angle,profile,thickness,b=2) {
    const sh=new T.Shape(profile.map(([r,y])=>new T.Vector2(r,y)))
    const geometry=new T.ExtrudeGeometry(sh,{depth:thickness,bevelSize:b,bevelThickness:b,bevelSegments:2})
    geometry.translate(0,0,-thickness/2)
    add(m,geometry,0,0,0,0,angle-PI/2)
  }

  // Knees folded under the short tunic, exposed shins and insteps.
  loft(B,[[91,53,58,17],[98,87,76,22],[111,88,78,20],[161,72,68,9],
    [196,56,49],[213,49,45],[247,47,43],[296,55,48],[329,69,52],[354,77,51],
    [366,43,39],[394,38,39],[411,39,44],[442,41,52]],42,2.26)
  loft(L,[[197,55,51],[199,59,54],[205,58,54],[210,54,51]],36)
  loft(B,[[209,54,51],[213,56,53],[219,52,46]],36)
  for(const s of [-1,1]){
    const mirror=pts=>pts.map(([x,y,z])=>[x*s,y,z])
    const ridge=(p,r=2,m=L,n=p.length*2)=>wire(m,r,mirror(p),n)
    const knee=[[56,150,-24],[68,137,17],[84,84,77],[95,47,111],[101,37,82],
      [97,45,25],[84,55,-36],[71,67,-80],[67,82,-122]]
    ridge(knee,30,B,36)
    egg(B,[s*99,34,96],32,34,43,20)
    egg(B,[s*69,78,-107],28,30,44,16,-.4)
    ridge([[77,72,-92],[71,80,-119],[56,97,-138],[44,104,-153]],18,B)
    for(let i=0;i<4;i++)ridge([[38+7*i,106,-142],[35+7*i,107,-164],[29+8*i,102,-170]],4,L)
    egg(D,[s*96,39,137],7,8,1.8,14)
    // Raised spiral squares and a cross-wrapped sash.
    for(const back of [0,PI]){
      const stitch=(points,mat=L,width=1.8)=>wire(mat,width,points.map(([a,y])=>{
        const theta=back+a*s
        const scale=(abs(sin(theta))**2.26+abs(cos(theta))**2.26)**(-1/2.26)
        const q=(y-108)/53, v=(y-161)/35
        const w=y<161?88-16*q:72-16*v
        const d=y<161?78-10*q:68-19*v
        const z=y<161?20-11*q:9-9*v
        return [sin(theta)*(w+1)*scale,y,cos(theta)*(d+1)*scale+z]
      }),points.length*2,5)
      stitch([[.09,109],[.11,175],[.46,179],[.80,172],[.85,138],[.78,122],[.286,124],
        [.29,157],[.61,157],[.615,139],[.456,139]])
      stitch([[.19,176],[.84,184],[.94,127],[1.33,124],[1.34,165],[1.19,165],[1.19,143]],D,1.6)
    }
    // Arms held level. The two hands encircle a genuine opening.
    const arm=[[28,337,0],[97,343,2],[123,339,16],[125,331,47],[95,325,133],[55,326,195],[43,324,214]]
    ridge(arm,26,B,32)
    egg(B,[s*104,341,9],36,28,32,16)
    for(const q of [0,.12,.77]){
      const x=99-q*33,z=122+q*64
      add(q===.12?D:L,new T.TorusGeometry(26,2,6,22),x*s,326,z,0,-.49*s)
    }
    const jaw=[[43,337,189],[61,332,213],[56,327,235],[21,328,250],[-5,328,252]]
    ridge(jaw,12,B,20)
    for(let j=0;j<4;j++){
      const y=311+10*j
      const end=s===1?(-10+j*3):[9,6,3,0][j]
      ridge([[56,y,215],[55,y,233],[44,y,251],[23,y,258],[end,y,260]],5.7,B,18)
      if(j!==3)ridge([[50,y+5,248],[24,y+5,261],[end,y+5,263]],.95,D,9)
      egg(B,[end*s,y,260],5.45,5.62,5.54,10)
      ridge([[end+14,y-2,265],[end+8,y-3,265],[end+4,y,265.6],[end+8,y+3,265],[end+15,y+2,265]],.64,D,10)
    }
    ridge([[64,326,213],[59,342,222],[39,350,224],[23,345,222]],8,B,14)
    ridge([[63,328,193],[37,330,191],[0,329,188]],10,B)
    // Paired chest scrolls just above the raised cord girdle.
    const chest=[[7,244,43],[31,247,36],[34,273,38],[17,279,46],[16,260,43],[26,262,40]]
    ridge(chest,1.6,L)
  }
  // Rectangular jaw, hooked nose, triangular eyes and pierced paddle-shaped ears.
  loft(B,[[400,37,51,20],[404,47,54,19],[417,49,55,19],[428,51,53,18],
    [455,57,63,8],[481,67,69,4],[508,69,70,2],[532,67,67],[540,63,65]],48,2.45)
  loft(B,[[432,11,12,84],[435,18,18,86],[444,15,18,86],[455,11,14,84],
    [481,7,8,76],[499,7,5,71],[510,5,3,69]],22,2.5)
  for(const s of [-1,1]){
    const mirror=p=>p.map(([x,y,z])=>[s*x,y,z])
    const relief=(p,r,m=B,n=16)=>wire(m,r,mirror(p),n)
    const ear=[[52,509],[68,527],[89,531],[93,526],[78,467],[68,453],[54,452]]
    plate(B,ear.map(([x,y])=>[x*s,y]),9,5,1.9,[67*s,463,3.6,5])
    relief([[61,512,16],[72,522,16],[85,522,16],[80,497,16],[71,479,16],[61,478,16]],2.9,L)
    relief([[62,507,16],[74,510,16],[78,503,16],[73,494,16],[65,494,16],[68,486,16]],3.3)
    const eye=(t,u)=>{
      const h=466+13*t-4*sin(t*PI)
      return [s*(9+51*t),h+(2*u-1)*14*sin(t*PI)**.78,76-26*t**2.3+9*sin(t*PI)*sin(u*PI)]
    }
    grid(D,28,12,eye,s<0)
    for(const v of [0,1])wire(L,2.4,sample(18,t=>eye(t,v)),24)
    relief([[9,481,79],[22,489,77],[46,496,68],[62,497,48],[66,491,28]],4.8)
    relief([[7,487,77],[27,496,74],[48,502,67],[64,506,37]],2,D)
    relief([[9,460,81],[22,448,75],[42,447,67],[53,456,55],[60,470,35]],4.1)
    egg(B,[s*15,439,86],6.5,6,9)
    egg(D,[s*10,434,96],4.6,1.8,5)
    // Hair dressed against the back of the skull, below the vessel support.
    for(let i=0;i<7;i++){
      const a=s*(1.54+.183*i)
      const path=[[511,69],[490,70],[459,63],[430,51],[408,41],[394,39]].map(([y,r])=>point(a,y,r))
      wire(D,1.6,path,10)
    }
  }
  for(const [h,r,m] of [[3,2.8,B],[0,1.8,D],[-4,3,L]]){
    wire(m,r,[[-46,425,43],[-39,424,65],[-14,422,74],[0,422,75],[14,422,74],[39,424,65],[46,425,43]]
      .map(([x,y,z])=>[x,y+h,z+1]),23)
  }
  // Flared support under a hollow, three-part, angular-shouldered zun.
  loft(B,[[527,62],[532,72],[543,76],[552,85],[561,99],[570,126],[572,137],
    [579,139],[583,139],[586,129]],80)
  bead(L,578,139,2)
  bead(L,531,71,2)
  for(let i=0;i<12;i++){
    const a=tau*i/12
    wire(D,1.7,[[-.23,550,85],[-.11,562,105],[0,558,95],[.12,547,81],[.22,557,94]]
      .map(([u,h,r])=>point(a+u,h,r)),12)
  }
  const radius=y=>91+.242*(770-y)+.00031*(y-670)**2
  // Four narrow cross piercings through the bell, with dark reveal faces.
  for(let k=0;k<4;k++){
    const a=k*PI/2+PI/4
    const strips=[[584,704,0],[704,724,.048],[724,734,.097],[734,752,.048],[752,770,0]]
    for(const [lo,hi,cut] of strips){
      for(const offset of [0,-6]){
        grid(offset?D:B,23,3,(u,v)=>{
          const y=lo+v*(hi-lo)
          return point(a+cut+u*(PI/2-2*cut),y,radius(y)+offset)
        },offset<0)
      }
      if(cut)for(const s of [-1,1]){
        grid(D,1,1,(u,v)=>{
          const y=lo+v*(hi-lo)
          return point(a+s*cut,y,radius(y)-6*u)
        },s>0)
      }
    }
    polar(B,a,[[130,596],[121,651],[105,703],[120,704],[128,691],[124,686],
      [132,677],[128,670],[136,660],[131,655],[141,640],[139,633],[149,606]],8)
    for(const side of [-1,1]){
      const path=[[.08,607],[.08,675],[.27,682],[.64,671],[.626,622],[.217,621],
        [.214,660],[.461,660],[.462,639],[.343,639]]
      wire(L,2.65,path.map(([angle,h])=>point(a+side*angle,h,radius(h)+1)),29)
      wire(D,1.8,path.map(([angle,h])=>point(a+side*(angle+.034),h+4,radius(h)+1)),21)
    }
  }
  for(const h of [592,599,690,698,759,768])bead(h===698?D:L,h,radius(h),1.9)
  const bowl=[[767,86],[771,97],[778,109],[797,117],[864,132],[884,136],
    [890,136],[892,133],[898,104],[906,86],[914,83],[937,81],[951,80],
    [972,81],[998,87],[1020,94],[1045,105],[1070,121],[1092,142],
    [1112,169],[1128,204],[1133,222],[1133,230],[1139,232],[1148,232],[1150,229],
    [1150,216],[1148,213],[1143,210],[1139,197],[1121,165],[1098,135],
    [1076,114],[1050,97],[1024,85],[993,75],[973,71],[942,70],[915,70],
    [892,76],[873,115],[841,111],[803,100],[793,88],[791,.01]]
  loft(B,bowl,112)
  for(const [h,r,t,m] of [[779,110,2,L],[789,114,2,D],[879,136,3,L],[886,136,2,D],
    [916,83,1.9,D],[932,82,2,L],[941,81,1.8,L],[952,80,1.9,D],[1138,232,1.9,L],[1146,232,1.65,L]])bead(m,h,r,t,80)
  const wall=y=>116+.228*(y-790)
  for(let i=0;i<4;++i){
    const a=i*PI/2
    // Projecting notched flanges articulate the four registers of the bowl.
    const flange=[[109,777],[136,884],[153,888]]
    for(let j=5;j>=0;j--){
      const h=788+j*16,r=wall(h)
      flange.push([r+20,h+6],[r+11,h+3],[r+11,h-3],[r+18,h-4])
    }
    polar(B,a+PI/4,flange,8,1.4)
    for(const s of [-1,1]){
      function band(p,r=2.3,m=L){
        wire(m,r,p.map(([q,y])=>point(a+s*q,y,wall(y)+1.1)),p.length*3)
      }
      band([[.035,799],[.036,850],[.19,866],[.59,865],[.664,855],[.649,807],[.21,807],[.189,833],[.48,834],[.48,821],[.346,821]])
      band([[.071,800],[.075,845],[.186,858],[.547,858],[.61,846],[.6,814],[.259,814]],1.7,D)
      band([[.05,799],[.201,794],[.45,794],[.65,796]],1.6,D)
      band([[.15,846],[.29,853],[.431,846],[.298,839],[.15,846]],2.1,L)
      egg(B,point(a+s*.292,846,wall(846)+3),6,5,6,9)
      band([[.086,803],[.094,825],[.137,829],[.156,808],[.132,802]],1.3)
      for(let j=0;j<4;j++){
        const p=.226+j*.107
        band([[p,795],[p+.04,802],[p+.074,795]],1.14,L)
        band([[p,866],[p+.038,872],[p+.076,866]],1.14,D)
      }
    }
    // Hooked zoomorphic handles on the shoulder, backed by a curved strap.
    const zoomorph=a+PI/4
    const hook=[[83,905],[94,919],[106,940],[112,961],[123,967],[138,968],
      [157,987],[164,991],[163,978],[150,965],[138,956],[143,948],[158,956],
      [152,942],[137,927],[132,909],[145,891],[120,899],[102,904]]
    polar(B,zoomorph,hook,14,2.2)
    const polarWire=(m,w,pts,r=0)=>{
      wire(m,w,pts.map(([p,h])=>[sin(zoomorph)*p+r*cos(zoomorph),h,cos(zoomorph)*p-r*sin(zoomorph)]),pts.length*2)
    }
    polarWire(B,5,[[108,935],[111,972],[124,995],[148,1004],[159,1023]])
    egg(B,point(zoomorph,1023,159),5,5,5,10)
    for(const s of [-1,1]){
      polarWire(L,2.45,[[107,910],[119,918],[123,934],[118,947],[131,956],[138,947],[127,943]],10*s)
      polarWire(D,2,[[132,956],[137,949],[146,948],[157,954]],10*s)
    }
    if(i%2===0){
      polar(B,zoomorph,[[93,914],[91,959],[96,990],[115,1036],[143,1070],[174,1093],
        [210,1115],[231,1125],[236,1130],[235,1137],[213,1134],[168,1116],[129,1085],
        [97,1044],[82,993],[78,945],[81,924]],14,1.2)
      polarWire(L,2,[[91,929],[91,994],[110,1041],[149,1090],[183,1111],[227,1128]],8)
    }
  }
  // Small cowries resting inside the bowl.
  for(let i=0;i<18;i++){
    const a=2.4*i, r=19*sqrt(i),[x,y,z]=point(a,797+3*sin(i),r)
    egg(I,[x,y,z],7.4,6.5,13,10,0,a)
    wire(D,.83,[-8,0,8].map(h=>[x+sin(a)*h,y+6.5-.029*h*h,z+cos(a)*h]),5,4)
  }
  return finish('铜顶尊跪坐人像 · 三号坑')
}
