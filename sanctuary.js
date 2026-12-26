import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {thatchSlope,ridgeCap,drape,rammedEarth} from './carpentry.js'
import {shelter} from './shelter.js'
import {weatherRoof} from './sheaves.js'

// A hypothetical sanctuary inspired by the Qingguanshan F1 reconstruction.
// Dimensions in metres. The centre line is open from the steps to the rear door.
export function makeSanctuary(M) {
  const {timber,wood,pale,red,black,gold,bronze,rush,thatch,clay,plaster,stone,linen,flag,rope} = M
  const root = new T.Group(), sections = new Map(), bins = new Map()
  root.name = '南台 · 木骨泥墙与重檐草堂'
  const {PI,sin,cos,hypot,abs} = Math, F = 2.4
  let seed = 148
  const rng = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const rand = (a,b) => a+(b-a)*rng()
  const sides = [-1,1]
  function face(mat,a,b,c,d) {
    if (!bins.has(mat)) bins.set(mat,{points:[],index:[]})
    const {points,index} = bins.get(mat), i = points.length/3
    points.push(...a,...b,...c)
    index.push(i,i+1,i+2)
    if (d) { points.push(...d); index.push(i,i+2,i+3) }
  }
  function finish(x=0,z=0,angle=0) {
    for (const [mat,{points,index}] of bins) {
      const g = new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(points,3))
      g.setIndex(index)
      g.computeVertexNormals()
      if (angle) g.rotateY(angle)
      g.translate(x,0,z)
      if (!sections.has(mat)) sections.set(mat,[])
      sections.get(mat).push(g)
    }
    bins.clear()
  }
  function box(mat,x,y,z,w,h,d) {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2
    face(mat,[l,b,f],[r,b,f],[r,t,f],[l,t,f])
    face(mat,[r,b,k],[l,b,k],[l,t,k],[r,t,k])
    face(mat,[r,b,f],[r,b,k],[r,t,k],[r,t,f])
    face(mat,[l,b,k],[l,b,f],[l,t,f],[l,t,k])
    face(mat,[l,t,f],[r,t,f],[r,t,k],[l,t,k])
    face(mat,[l,b,k],[r,b,k],[r,b,f],[l,b,f])
  }
  // Tapered roundwood, split bamboo, lashings. Caps only on exposed ends.
  function rod(mat,a,b,r,n=8,top=r,cap=false) {
    const [x,y,z]=b.map((c,i)=>c-a[i]), L=hypot(x,y,z)
    const q=hypot(x,z), u=q?[z/q,0,-x/q]:[1,0,0]
    const v=[y*u[2]/L,(z*u[0]-x*u[2])/L,-y*u[0]/L]
    let p0,p1
    for (let i=0;i<=n;++i) {
      const t=i*2*PI/n, dx=cos(t),dy=sin(t)
      const dir=u.map((c,k)=>c*dx+v[k]*dy)
      const s=dir.map((c,k)=>a[k]+r*c), e=dir.map((c,k)=>b[k]+top*c)
      if (i) {
        face(mat,p0,s,e,p1)
        if (cap) {face(mat,a,s,p0);face(mat,b,p1,e)}
      }
      p0=s; p1=e
    }
  }
  const post = (m,x,z,b,t,r,n=10,rt=r,cap=false) => rod(m,[x,b,z],[x,t,z],r,n,rt,cap)
  const cross = (m,a,b,y,z,r,n=8) => rod(m,[a,y,z],[b,y,z],r,n,r,true)
  const B={face,beam:(m,a,b,w,d=w,n=0)=>rod(m,a,b,w*.5,n||4,w*.492,n>6)}
  function tie(x,y,z,r,wraps=5) {
    const n=r>.15?16:12
    for(let j=0;j<wraps;j++) {
      const b=y+j*.022, rad=r+.014+rand(0,.005)
      post(rope,x,z,b,b+.019,rad,n,rad-.001)
    }
    for(const s of sides){
      const pt=t=>[x+(r+.017)*sin((t-.5)*1.86*s),
        y-.023+t*(.022*wraps+.034),z+(r+.022)*cos((t-.5)*1.86)]
      for(let i=0;i<4;i++)rod(rope,pt(i*.25),pt(i*.25+.25),.014,5)
    }
    rod(rope,[x+.012,y+.011*wraps,z+r+.017],[x-.033,y-.061,z+r+.039],.016,6,.012,true)
  }
  function pillar(x,z,h,r,rich) {
    const n=rich?22:12
    const a=r*1.48
    post(stone,x,z,F-.036,F+.116,a,8,a*.98)
    post(stone,x,z,F+.116,F+.169,a*.98,8,a*.85,true)
    post(timber,x,z,F+.125,h,r,n,r*.871,true)
    // The bottom of the post is protected by a darkened wood skirt.
    post(black,x,z,F+.168,F+.521,r*1.012,n,r*1.005)
    post(timber,x,z,F+.515,F+.552,r*1.056,n,r*1.032,true)
    if(rich){
      // Bronze sleeves over the foot and tenon. A stepped shoulder makes the
      // transition from square crown block to round shaft legible from below.
      for(const [lo,hi,lower,upper,metal] of [[.173,.214,1.19,1.19,bronze],[.214,.259,1.19,1.07,M.dark],
        [.26,.287,1.08,1.06,M.lip],[.398,.431,1.044,1.044,bronze],[.457,.474,1.045,1.048,M.lip],
        [.718,.741,1.047,1.047,M.lip],[.741,.777,1.049,.997,bronze]]){
        post(metal,x,z,F+lo,F+hi,r*lower,n,r*upper,true)
      }
      for(const d of [-1,1]){
        box(timber,x,h-.214,z+d*r*.52,r*3.53,r*.46,r*1.65)
        box(red,x,h-.193,z+d*r*1.377,r*3.62,r*.27,r*.091)
        for(const a of [-1,1]){
          const u=x+a*r*1.39
          rod(bronze,[u,h-.195,z+d*r*1.33],[u,h-.195,z+d*r*1.54],r*.146,10,r*.114,true)
        }
      }
      for(const [y,s] of [[F+.57,1.019],[h-.94,.912]]){
        post(red,x,z,y,y+.145,r*s,n)
        for(const k of [0,.136])post(bronze,x,z,y+k,y+k+.018,r*s+.007,n)
      }
      tie(x,h-.551,z,.9*r)
      box(timber,x,h-.234,z,r*3.19,.237,r*2.18)
      box(wood,x,h-.229,z+r*1.12,r*.651,.136,r*.376)
      for(const s of sides)rod(timber,[x+s*r*.202,h-.22,z+r*1.23],[x+s*r*.202,h-.22,z+r*1.35],.022,7,.019,true)
    }
  }
  function hanging(x,y,z,w,h,paleCloth=false,fold=0) {
    drape(B,M,x,y,z,w*.917,h,paleCloth?linen:red,fold+rand(-.082,.061),rand(-2,5))
    for(const s of sides)rod(rope,[x+.51*s*w,y+.026,z],[x+s*w*.37,y+.379,z-.194],.014,6)
  }
  // Bronze bird finial. Two bevelled faces, cut-back bill, a crest and a ring eye.
  function bird(x,y,z,sign,k=1) {
    const shape=[[0,0],[.29,0],[.35,.48],[.52,.72],[.77,.78],[.86,.64],[.91,.82],
      [.85,.97],[.56,1.06],[.36,1.2],[-.36,1.45],[-.14,1.22],[.02,1.09],
      [-.27,.99],[.01,.93],[-.045,.64],[-.21,.34]]
    const pt=(p,d)=>[x+p[0]*sign*k,y+p[1]*k,z+d*k]
    const s=shape.map(a=>new T.Vector2(...a))
    for (const [a,b,c] of T.ShapeUtils.triangulateShape(s,[])) {
      for(const d of sides) {
        const i=sign*d===1?a:c, j=i===a?c:a
        face(bronze,pt(shape[i],d*.095),pt(shape[b],d*.095),pt(shape[j],d*.095))
      }
    }
    for (let i=0;i<shape.length;i++) {
      const a=shape[i],b=shape[(i+1)%shape.length]
      face(i>2&&i<7?gold:bronze,pt(a,sign*.095),pt(a,-sign*.095),pt(b,-sign*.095),pt(b,sign*.095))
    }
    const eye=[.309,.917]
    rod(M.dark,pt(eye,-.108),pt(eye,.108),.156*k,24,.156*k,true)
    rod(M.lip,pt(eye,-.126),pt(eye,.126),.124*k,24,.124*k,true)
    rod(M.dark,pt(eye,-.136),pt(eye,.136),.085*k,18,.085*k,true)
    rod(bronze,pt(eye,-.147),pt(eye,.147),.054*k,16,.054*k,true)
    for(const d of sides){
      for(const path of [
        [[-.17,1.34],[.134,1.14],[.317,1.132],[.526,1.039],[.716,.984],[.839,.91],[.869,.76]],
        [[.04,.939],[.104,.81],[.27,.71],[.42,.724],[.601,.82],[.724,.841]],
        [[.036,.758],[.11,.678],[.319,.596],[.301,.367],[.191,.268],[.079,.333],[.12,.478],[.227,.483],[.205,.378]],
        [[-.136,.357],[.064,.243],[.131,.14],[.232,.121]]
      ]){
        for(let j=1;j<path.length;j++){
          rod(M.lip,pt(path[j-1],d*.096),pt(path[j],d*.096),.016*k,6,.016*k,true)
        }
      }
    }
    post(bronze,x,z,y-.061*k,y+.063*k,.17*k,16,.16*k,true)
  }
  // Conjectural hammered eye plaques and painted stepped borders. Their almond
  // and hooked brow repeat the shape of the fittings on the bird standards.
  function eyePlaque(x,y,z,w,h) {
    const pt=(u,v,d)=>[x+u*w,y+v*h,z+d*h]
    const boss=(m,a,b,r,k)=>rod(m,pt(0,0,a),pt(0,0,b),r*h,18,k*h,true)
    for(const s of sides){
      for(const d of sides){
        const edge=[[0,.318],[.115,.294],[.188,.202],[.259,.078],[.365,.008]]
        for(let i=1;i<edge.length;i++){
          const p=edge[i-1],q=edge[i]
          const from=(u,v,t)=>pt(s*u,d*v,t)
          face(bronze,from(p[0],0,.029),from(q[0],0,.029),from(q[0],q[1],.051),from(p[0],p[1],.051))
          rod(M.lip,from(...p,.048),from(...q,.048),h*.027,6)
        }
      }
      const hook=[[.176,.257],[.247,.37],[.41,.37],[.41,.165],[.338,.165],[.338,.264]]
      for(let i=1;i<hook.length;i++){
        const [u,v]=hook[i-1],[a,b]=hook[i]
        box(bronze,x+s*(u+a)*.5*w,y+(v+b)*.5*h,z+.016*h,abs(u-a)*w+.039*h,abs(v-b)*h+.039*h,.068*h)
      }
    }
    boss(M.dark,.026,.071,.294,.272)
    boss(M.lip,.07,.106,.218,.203)
    boss(M.dark,.106,.128,.157,.157)
    boss(bronze,.127,.169,.109,.083)
  }
  // Rafters are supported below the thatch by binding purlins and tie beams.
  function roof(w,z0,z1,y0,y1,rows,detail){
    thatchSlope(B,M,rng,0,2*w,2*w,z1,z0,y1,y0,detail?.472:.347,detail?3:2)
    for(const x of [-w+.284,w-.284]){
      rod(timber,[x,y1-.596,z1],[x,y0-.549,z0],.121,10,.107,true)
      for(let j=1;j<rows;j+=2){
        const t=j/rows
        rod(rope,[x-.148,y1+(y0-y1)*t-.433,z1+(z0-z1)*t],[x+.128,y1+(y0-y1)*t-.716,z1+(z0-z1)*t],.025,6)
      }
    }
  }
  // Mud plaster between closely spaced staves, with a vent above the wall.
  function wall(x,z,w,h,detail) {
    box(plaster,x,F+h/2,z,w,h,.215)
    box(clay,x,F+.17,z,w,.34,.238)
    for(const y of [F+.35,F+h-.22,F+h]) box(timber,x,y,z,w+.035,.115,.264)
    for(let u=x-w/2+.12;u<x+w/2;u+=.425) {
      post(wood,u,z+.124,F+.05,F+h+.038,.036,5)
      post(wood,u,z-.124,F+.05,F+h+.038,.03,5)
    }
    if(detail) {
      // Clay erodes fastest near floor level. Uprights and a plank skirt
      // protect the plaster from splashback beneath the portico.
      for(let j=0;j<11;j++){
        const u=x-w*.5+w*(j+.5)/11
        const height=rand(.704,.927)
        box(j%5?wood:timber,u,F+height*.5,z+.134,w/11-.006,height,.082)
      }
      for(const y of [F+.192,F+.868,F+2.214])box(timber,x,y,z+.163,w+.071,.104,.12)
      const a=x+w*.216
      box(timber,a,F+1.682,z+.154,1.047,.917,.054)
      for(const s of sides) {
        box(wood,a+s*.529,F+1.681,z+.199,.079,1.042,.118)
        box(wood,a,F+1.677+s*.454,z+.199,1.173,.083,.127)
      }
      for(let i=0;i<9;i++)post(wood,a+(i-4)*.112,z+.198,F+1.252,F+2.087,.029,6)
      for(let i=0;i<7;i++)cross(rope,a-.496,a+.496,F+1.313+i*.12,z+.229,.019,5)
      for(let k=0;k<9;k++) {
        const yy=F+h-.99+k*.078
        const col=k%3===0?rope:pale
        for(let v=0;v<7;v++) {
          const a=x-w/2+w*v/7,b=a+w/7,z0=z+.16
          const dz=(k+v)%2?.033:-.033
          face(col,[a,yy,z0+dz],[b,yy,z0-dz],[b,yy+.052,z0-dz],[a,yy+.052,z0+dz])
        }
      }
    }
  }
  function lintel(x,y,z,w,h) {
    box(timber,x,y,z,w,h,.296)
    const f=z+.149
    for(const s of sides){
      box(wood,x,y+s*h*.437,z,w+.04,.046,.316)
      box(black,x,y+s*h*.354,z,w-.01,.026,.309)
      box(timber,x,y+s*h*.486,z,w+.118,.067,.361)
    }
    if(w>5){
      for(const u of [-15.6,-12.6,-9.6,-6.6,-3.6,-1.96,1.96,3.6,6.6,9.6,12.6,15.6]){
        box(timber,u,y,z+.088,.366,.288,.281)
        box(wood,u,y,z+.254,.124,.163,.099)
        for(const s of sides)rod(wood,[u+s*.119,y,z+.207],[u+s*.119,y,z+.279],.035,8,.027,true)
      }
      return
    }
    // Spirals in sunk wood, a raised bronze rim and a central fastener.
    for(const s of sides){
      const u=x+s*w*.261
      box(black,u,y,f+.002,w*.347,h*.554,.016)
      for(const d of sides){
        const px=u+d*w*.091
        const coil=t=>[px+(1-t*.8)*.112*cos(PI*t*3.87)*d,y+.092*(1-t*.8)*sin(PI*t*3.87),f+.014]
        for(let i=0;i<48;i++)rod(bronze,coil(i/48),coil((i+1)/48),.013,7,.013,true)
      }
      for(const k of [-1,1])box(bronze,u,y+k*h*.264,f+.014,w*.34,.017,.019)
    }
    for(const [dz,r,mat] of [[0,h*.293,timber],[.041,h*.212,bronze],[.063,h*.136,black],[.078,h*.075,bronze]]){
      rod(mat,[x,y,f+dz-.011],[x,y,f+dz+.021],r,24,r*.887,true)
    }
  }
  function screen(x,y,z,w,h){
    // Overlapping dark reed slats. Offset the seam from the backing to keep
    // narrow glints of light at the edges without a strobing white grille.
    const n=43
    for(let i=0;i<n;i++) {
      const u=i/n,v=(i+.973)/n,a=x-w*.5,b=x+w*.5
      const pt=(s,t,d)=>[s,y-h*t+.078*t*sin(x*.4+s),z+d+.071*t*sin(t*3.7+s*1.732)]
      const mat=i%11===3?M.rope:i%7===1?M.thatch:M.wood
      for(let j=0;j<6;j++){
        const q=a+w*j/6,r=a+w*(j+1)/6
        face(mat,pt(q,u,0),pt(q,v,.017),pt(r,v,.017),pt(r,u,0))
        if(i<n-1){
          const k=v+.29/n
          const lo=v-.254/n
          face(timber,pt(q,lo,-.017),pt(q,k,-.017),pt(r,k,-.017),pt(r,lo,-.017))
        }
      }
    }
    cross(timber,x-w*.514,x+w*.514,y,z,.074)
    for(let j=-2;j<=2;j++) {
      const u=x+w*.233*j
      for(let i=0;i<7;i++){
        const p=t=>[u,y-h*t+.078*t*sin(x*.4+u),z+.03+.071*t*sin(t*3.7+u*1.732)]
        rod(rope,p(i/7),p((i+1)/7),.014,5)
      }
    }
    for(const s of sides)post(wood,x+s*.498*w,z,y-h,y,.038,9,.04,true)
    cross(thatch,x-w*.514,x+w*.514,y-h,z,.119)
    for(const s of sides)cross(rope,x+s*w*.333,x+s*w*.333+.071,y-h,z,.133)
  }

  // High rammed-earth terrace with battered sides and a broad processional stair.
  box(clay,0,1.075,-3.8,49,2.65,27.6)
  rammedEarth(B,M,rng,25.154,24.497,5.421,2.388,10.731,10.064)
  for(let i=0;i<6;i++) {
    const b=i*.387,w=25.13-.113*i,z=10.56-.109*i
    box(i===0?stone:clay,0,b+.176,-3.8,w*2,.417,(z+3.8)*2)
  }
  for(const s of sides) {
    for(let i=0;i<18;i++) {
      const x=s*(5.6+i*1.09)
      rod(timber,[x,-.09,10.79],[x,2.398,10.065],.099,7,.081,true)
      for(let k=0;k<2;k++){
        const q=x+s*(.071+k*.49)
        post(stone,q,rand(10.94,11.09),-.086,rand(.153,.357),rand(.269,.402),6,rand(.193,.298),true)
      }
    }
    for(const y of [.55,1.41,2.17]) {
      cross(wood,s*5.43,s*24.65,y,10.91-y*.30,.088)
    }
    for(let k=0;k<6;k++) {
      const x=s*(8+k*2.92)
      post(timber,x,9.75,F,F+1.015,.089,8,.083,true)
      if (k) {
        cross(timber,x-2.92*s,x,F+.87,9.75,.068)
        cross(wood,x-2.92*s,x,F+.24,9.75,.052)
        for(let j=1;j<7;j++) {
          const u=x-2.92*s*j/7
          post(wood,u,9.75,F+.18,F+.862,.034,6)
        }
      }
      tie(x,F+.719,9.75,.087,3)
    }
  }
  for(let i=0;i<15;i++) {
    const h=(i+1)*.16,z=15.8-i*.4
    box(clay,0,h/2-.039,z,10.94,h+.078,.41)
    box(timber,0,h-.085,z+.174,10.9,.162,.071)
    cross(wood,-5.16,5.16,h-.026,z+.193,.031,9)
    for(const side of sides) {
      box(stone,side*5.18,h+rand(.032,.055),z,.55,.213,.394)
      for(const u of [.76,2.61,4.72]){
        const x=side*u
        rod(timber,[x,h-.081,z+.19],[x,h-.081,z+.24],.028,8,.022,true)
      }
    }
  }
  for(const s of sides) {
    const x=s*5.22
    for(let i=0;i<=5;i++) {
      const b=.48*i,z=16-1.2*i
      post(timber,x,z,b,b+1.27,.123,12,.104,true)
      post(bronze,x,z,b+1.18,b+1.26,.115,12,.106,true)
      post(timber,x,z,b+1.26,b+1.307,.106,12,.076,true)
      tie(x,b+.855,z,.109,3)
      tie(x,b+.508,z,.118,3)
      if(i)rod(wood,[x,b+.414,z+.58],[x,b-.167,z+.58],.04,8)
    }
    for(const d of [1.021,.492]) rod(wood,[x,d,16.11],[x,2.4+d,9.89],.075,8,.078,true)
  }
  finish()

  // The hollow bird heads sit on square timber tenons beside the stairs.
  for(const s of sides){
    const x=4.65*s,z=11.53
    post(bronze,x,z,3.976,4.033,.121,8,.118,true)
    post(M.lip,x,z,4.029,4.042,.123,24,.122,true)
    post(bronze,x,z,4.042,4.084,.116,24,.079,true)
    for(const d of sides){
      rod(wood,[x+d*.253,3.72,z+.018],[x+d*.053,3.916,z+.008],.039,8,.032,true)
      box(black,x+d*.283,3.6,z+.032,.024,.343,.171)
      box(bronze,x+d*.286,3.6,z+.032,.011,.346,.174)
    }
    const rim=[[-77,78],[75,78],[79,75],[79,-75],[75,-79],[-75,-79],[-79,-75],[-79,75]]
    let last
    for(let i=0;i<=40;i++){
      const [u,v]=rim[i%rim.length],P=[x+u*.00102,3.912+.00151*i+.0025*sin(i*1.26),z+.00102*v]
      if(last)rod(rope,last,P,.0064,8,.0064,true)
      last=P
    }
    rod(rope,[x-.072,3.907,z+.089],[x+.033,3.975,z+.089],.0063,7)
    rod(rope,[x-.047,3.974,z+.09],[x+.045,3.901,z+.09],.0063,7)
  }
  // The open main hall. A second lower slope shelters the galleries but
  // leaves a daylight gap between the two roof structures.
  const spans=[-15.6,-12.6,-9.6,-6.6,-3.6,3.6,6.6,9.6,12.6,15.6]
  for(const s of sides) {
    const z=-8+s*5.04
    roof(17.47,-8,-8+s*6.43,14.77,9.57,10,true)
    roof(17.9,z,-8+s*8.51,8.69,6.94,5,true)
    lintel(0,7.97,z,33.34,.46)
    cross(wood,-17.14,17.14,9.87,z,.185,10)
    for(const x of spans) {
      pillar(x,z,10.12,.284,true)
      rod(timber,[x,9.97,z],[x,14.29,-8],.174,9,.145,true)
      for(const side of sides) {
        rod(wood,[x,6.66,z],[x+side*1.041,7.91,z],.111,8)
      }
    }
    for(let x=-15.5;x<15.5;x+=.384) {
      post(wood,x,z,8.59,9.83,.047,6)
    }
    for(let i=0;i<spans.length;i++) {
      const x=spans[i]
      if (i===4 || i===5) continue
      const rim=-8+s*7.41
      pillar(x,rim,6.96,.158,false)
      // Join each lower-gallery support into both the main wall plate and
      // the eaves. Exposed pegs pin the transverse head to the short saddle.
      const nose=rim+s*.941
      rod(timber,[x,7.935,z],[x,6.363,nose],.117,9,.093,true)
      box(wood,x,6.172,rim,.683,.124,.375)
      box(timber,x,6.107,rim,.554,.083,.381)
      for(const k of sides){
        rod(wood,[x,5.557,rim],[x+k*.692,6.239,rim],.072,7)
        rod(pale,[x+k*.258,6.174,rim+.137],[x+k*.258,6.174,rim+.229],.028,8,.024,true)
        rod(timber,[x+.073*k,5.569,rim],[x+.073*k,6.342,nose],.072,8)
        rod(rope,[x+.073*k,6.198,nose-.143*s],[x+.073*k,6.239,nose-.101*s],.081,7)
      }
      for(let j=0;j<3;j++)post(rope,x,rim,5.466+.027*j,5.489+.027*j,.161,13)
      post(red,x,rim,2.982,3.123,.164,13)
      for(const yy of [3.017,3.086])post(black,x,rim,yy,yy+.019,.169,14)
      if (i<spans.length-1 && i!==3 && i!==4 && i!==5) {
        wall(x+1.5,z,3,3.45,s===1)
        if(s===1) hanging(x+1.125,7.62,z+.412,1.021,3.62,i%2===0,.139)
      }
    }
    cross(timber,-17.92,17.92,6.754,-8+s*7.41,.153,10)
    cross(wood,-17.796,17.796,6.395,-8+s*8.343,.112,10)
    // Double wall plates frame an open rectangular clerestory. Small
    // compression braces transfer wind load into the outer pair of posts.
    for(const x of spans){
      rod(timber,[x,8.814,z],[x,9.024,-8+s*6.244],.094,9)
      rod(wood,[x,8.216,z],[x,9.011,-8+s*6.154],.074,8)
      box(wood,x,8.964,-8+s*6.188,.721,.106,.319)
    }
    cross(timber,-17.368,17.368,9.095,-8+s*6.13,.103,10)
    if(s===-1) {
      for(let i=-2;i<=2;i++){
        const x=i*2.812
        screen(x,7.79,z+.19,2.759,i===0?4.94:rand(3.26,4.746))
      }
    }
    for(const x of [-15.6,15.6]) {
      rod(timber,[x,8.07,-8+s*5.13],[x,6.69,-8+s*7.74],.155,9)
    }
  }
  for(const x of spans) {
    rod(timber,[x,8.16,-13.36],[x,8.16,-2.64],.228,10,.228,true)
    post(timber,x,-8,8.025,14.21,.201,10,.142)
    for(const s of sides) {
      rod(wood,[x,8.17,-8],[x,10.94,-8+s*3.81],.116,7)
      post(wood,x,-8+s*2.47,8.186,12.18,.107,7)
    }
  }
  for(const s of sides) {
    const x=15.6*s
    for(let i=0;i<3;i++) {
      const z=-10.5+i*2.5
      pillar(x,z,8.22,.21,false)
    }
    box(plaster,x,3.851,-8,.241,2.902,10.09)
    box(wood,x,5.33,-8,.35,.14,10.54)
    for(let z=-12.82;z<-3.05;z+=.265) post(wood,x,z,5.33,8.12,.062,6)
    // Raised platforms along the two sides of the hall.
    for(let i=0;i<24;i++) {
      const z=-12.42+i*.38
      box(i%4?wood:timber,s*9.53,F+.617,z,11.26,.103,.368)
      if(i%4===0) for(const track of [4.11,9.63,14.8]) {
        post(timber,s*track,z,F,F+.59,.116,8)
      }
    }
    box(timber,3.983*s,F+.499,-8,.153,.214,9.31)
    for(const z of [-10.83,-8.126,-5.41]) {
      post(wood,s*4.119,z,F+.651,F+1.42,.076,8,.069,true)
    }
    rod(wood,[s*4.119,F+1.33,-11.34],[s*4.119,F+1.33,-4.68],.051,7)
    for (const d of [-1,1]) {
      rod(timber,[17.249*s,9.22,-8+6.64*d],[17.249*s,15.832,-8-.983*d],.179,10,.136,true)
      rod(gold,[17.249*s,15.414,-8-.497*d],[17.249*s,15.54,-8-.643*d],.168,10)
    }
    post(timber,17.249*s,-8,14.67,15.32,.137,9,.125,true)
    post(bronze,17.249*s,-8,15.14,15.31,.149,10,.159,true)
    bird(17.249*s,15.26,-8,s,1.37)
  }
  cross(timber,-17.83,17.83,14.13,-8,.268,12)
  ridgeCap(B,M,rng,0,14.724,-8,35.44,.247,3)
  // The cradle grips the bottom of the solar disc. Keep the post behind
  // the rim from the dawn camera on the north face of the roof.
  post(timber,0,-7.742,14.217,15.198,.086,22,.052,true)
  for(const d of sides){
    rod(timber,[d*.478,14.779,-8.014],[d*.037,15.158,-7.776],.047,14,.023,true)
    rod(rope,[d*.381,14.909,-8.062],[d*.036,15.108,-7.827],.012,9)
    rod(bronze,[d*.033,15.128,-7.79],[d*.101,15.177,-7.827],.019,12,.012,true)
    for(let i=0;i<15;i++){
      const x=d*rand(.095,1.831),h=rand(.013,.085)
      rod(i%3?thatch:rush,[x,14.842,-8.192],[x+d*rand(.091,.553),14.89+h,-8.189],.005,5,.001)
    }
  }
  post(bronze,0,-7.775,15.133,15.179,.069,22,.063,true)
  for(const d of sides){
    rod(bronze,[.024*d,15.132,-7.83],[.151*d,15.187,-7.824],.019,12,.009,true)
    rod(M.lip,[.119*d,15.171,-7.819],[.119*d,15.171,-7.852],.007,14,.006,true)
  }
  // Two strands twist around one another as they wind up the mount.
  for(const d of sides) {
    const helix=t=>{
      const a=t*2*PI,r=.064+.002*d*cos(a*12)
      return [r*sin(a),14.988+t*.018+.0025*d*sin(12*a),-7.759+r*cos(a)]
    }
    for(let j=0;j<440;j++)rod(rope,helix(j/55),helix((j+1)/55),.0066,6)
    rod(rope,[d*.058,15.013,-7.791],[-d*.044,15.087,-7.85],.008,8)
  }
  finish()

  // Front elevation. The wind gap stays open behind a dark fascia. Bronze
  // plaques are pinned to the timber rather than suspended through the reeds.
  function frieze(x,y,z,w,h,panels) {
    box(timber,x,y,z,w,h,.184)
    box(black,x,y,z+.099,w,h*.797,.024)
    for(const s of sides){
      box(red,x,y+s*h*.413,z+.114,w+.006,h*.139,.052)
      box(M.lip,x,y+s*h*.336,z+.127,w,h*.035,.031)
    }
    for(let j=0;j<panels;j++){
      const u=x+w*((j+.5)/panels-.5)
      eyePlaque(u,y,z+.113,w/panels*.91,h*.765)
      for(const s of sides){
        const a=u+s*w/panels*.456
        box(wood,a,y,z+.123,.068,h*.64,.05)
        rod(M.lip,[a,y,z+.146],[a,y,z+.192],h*.059,9,h*.042,true)
      }
    }
  }
  frieze(0,9.151,-2.715,32.6,.569,11)
  frieze(0,6.461,-.541,9.42,.511,3)
  for(const s of sides) {
    frieze(s*10.72,6.461,-.541,11.98,.511,4)
    // Each fire bowl is carried by two brackets between the eaves and lintel.
    for(let j=0;j<5;j++){
      const x=s*(2.003+j*3.2),z=-1.67
      rod(timber,[x,7.52,-2.918],[x,6.832,z],.068,9,.055,true)
      rod(wood,[x,6.58,-.55],[x,6.827,z],.055,8,.049,true)
      post(timber,x,z,6.724,7.108,.081,12,.069,true)
      post(bronze,x,z,7.045,7.195,.081,16,.173,true)
      post(M.lip,x,z,7.182,7.208,.177,16,.174,true)
      post(black,x,z,7.206,7.223,.151,16,.14,true)
    }
  }
  finish()

  // Forecourt. Keep the centre of the crosspiece unornamented for the mask.
  for(const s of sides) {
    pillar(1.964*s,-2.28,7.972,.187,true)
    tie(1.964*s,5.158,-2.28,.174,6)
    tie(1.964*s,5.84,-2.28,.174,4)
    hanging(s*2.79,7.288,-2.25,.906,3.872,false,s*.165)
    hanging(s*4.9,7.354,-2.58,1.404,3.401,true,s*.324)
    for (const k of [0,1]) {
      const x=s*(6.82+k*6.12), z=8.941, y=9.55-k*1.52
      post(stone,x,z,F,F+.221,.336,8,.292,true)
      post(timber,x,z,F+.21,y,.127,10,.076,true)
      tie(x,F+.457,z,.13,7)
      post(red,x,z,y-.521,y,.099,9,.099,true)
      bird(x,y,z,s,.603)
      hanging(x,y-.575,z+.195,1.368,4.602-k*1.021,k===1,s*.41)
      tie(x,y-.69,z,.111,5)
      for(const d of sides) {
        rod(rope,[x,y-.81,z],[x+s*.81,F+.1,z+d*.707-1.12],.014,5)
      }
    }
  }
  box(timber,0,5.55,-2.28,4.56,.441,.34)
  box(red,0,5.55,-2.465,4.55,.426,.041)
  for(const s of sides) {
    lintel(1.493*s,5.55,-2.207,1.57,.406)
    for(const y of [5.376,5.724])box(bronze,1.382*s,y,-2.49,1.543,.032,.031)
    // Broad carved knee-braces echo the lines of the cast brows.
    for(const d of sides){
      const f=-2.281+d*.104
      for(const [a,b] of [[[1.21,5.33],[1.844,4.503]],[[1.651,5.314],[1.871,5.017]]]){
        rod(red,[s*a[0],a[1],f],[s*b[0],b[1],f],.044,8,.039,true)
      }
      for(const [u,h,r] of [[1.746,5.121,.112],[1.531,5.264,.044]]){
        rod(bronze,[s*u,h,f-.048],[s*u,h,f+.048],r,24,r,true)
        rod(M.dark,[s*u,h,f-.052],[s*u,h,f+.052],r*.69,18,r*.69,true)
        rod(M.lip,[s*u,h,f-.056],[s*u,h,f+.056],r*.417,16,r*.417,true)
      }
    }
    rod(timber,[s*1.965,4.566,-2.307],[s*1.205,5.392,-2.307],.089,14,.073,true)
    tie(s*1.964,4.448,-2.28,.177,4)
    for(const h of [5.391,5.55,5.71]) {
      rod(bronze,[2.15*s,h,-2.117],[2.15*s,h,-2.045],.048,8,.029,true)
    }
  }
  finish()

  // The kneeling bronze meets the original top at 2.731 m. The skirt wraps
  // only the sides so that its knees and toes are never sunk into a second top.
  const ax=-1.98,az=1.42
  for(const [dy,w,d,h,m] of [[.037,1.312,1.124,.074,timber],[.084,1.266,1.078,.036,black],
    [.108,1.241,1.051,.014,M.lip],[.193,1.191,1.006,.165,red],[.281,1.234,1.043,.028,bronze],
    [.308,1.221,1.029,.025,timber],[.326,1.181,.991,.009,M.lip]]){
    box(m,ax,F+dy,az,w,h,d)
  }
  for(const s of sides){
    for(let j=-1;j<=1;j++){
      const x=ax+j*.362
      box(black,x,F+.193,az+s*.505,.331,.128,.011)
      if(s>0)eyePlaque(x,F+.193,az+.509,.351,.139)
      else{
        for(const u of [-1,0,1]){
          rod(bronze,[x+u*.101,F+.193,az-.501],[x+u*.101,F+.193,az-.519],.042,12,.033,true)
        }
      }
      for(const v of sides){
        rod(bronze,[x+v*.175,F+.193,az+s*.498],[x+v*.175,F+.193,az+s*.534],.022,12,.016,true)
      }
    }
    for(let i=-3;i<=3;i++){
      const z=az+i*.129
      rod(bronze,[ax+s*.59,F+.193,z],[ax+s*.617,F+.193,z],.051,14,.044,true)
      rod(M.dark,[ax+s*.614,F+.193,z],[ax+s*.62,F+.193,z],.031,12,.029,true)
      rod(M.lip,[ax+s*.619,F+.193,z],[ax+s*.633,F+.193,z],.018,12,.012,true)
    }
    for(const d of sides){
      box(bronze,ax+s*.583,F+.194,az+d*.482,.067,.177,.083)
      box(M.dark,ax+s*.583,F+.194,az+d*.482,.073,.093,.087)
    }
    // Each ancestral figure has its own bay in the long lacquered stand.
    for(const dy of [.056,.264])box(bronze,s*3.22,F+dy,-5.778,4.61,.028,.032)
    for(let j=0;j<4;j++){
      const u=s*(1.49+1.16*j)
      for(const d of sides){
        box(black,u+.314*d,F+.164,-5.773,.396,.164,.041)
        eyePlaque(u+.314*d,F+.164,-5.754,.386,.168)
      }
    }
  }
  // A painted, inlaid ring around the tree, with nine radial panels related to
  // its three tiers. The ground inside the base and the walking lanes stay level.
  function sunCourt(x,z,r,inner,n,panels){
    const pt=(d,t,h)=>[x+r*d*sin(t),F+h,z+r*d*cos(t)]
    const band=(a,b,h,m)=>{
      for(let i=0;i<n;i++){
        const u=2*PI*i/n,v=2*PI*(i+1)/n
        face(m,pt(a,u,h),pt(b,u,h),pt(b,v,h),pt(a,v,h))
      }
    }
    band(inner,.996,.005,timber)
    for(const [a,b,t,m] of [[inner,inner+.034,.008,bronze],[inner+.041,inner+.052,.008,M.lip],
      [inner+.067,.895,.008,black],[.897,.918,.008,bronze],[.954,.967,.008,M.lip],[.973,1,.008,black]]){
      if(b>a)band(a,b,t,m)
    }
    for(let j=0;j<panels;j++){
      const t=j*2*PI/panels,w=2*PI/panels
      const lower=inner+.063
      for(const s of sides){
        const a=t+s*.43*w,b=t+s*.254*w,c=t+s*.16*w
        face(M.terra,pt(lower,t,.011),pt(lower,a,.011),pt(.784,b,.011),pt(.873,t,.011))
        face(bronze,pt(lower,a,.012),pt(lower,t+s*.39*w,.012),pt(.771,t+s*.23*w,.012),pt(.784,b,.012))
        face(wood,pt(.786,b,.012),pt(.773,t+s*.23*w,.012),pt(.85,t,.012),pt(.875,t,.012))
        face(timber,pt(lower+.023,t,.012),pt(lower+.046,c,.012),pt(.783,t,.012))
        face(bronze,pt(lower+.047,c,.013),pt(lower+.05,c+s*w*.017,.013),pt(.783,t,.013))
        const [x0,,z0]=pt(.763,t+s*.372*w,.009)
        post(bronze,x0,z0,F+.005,F+.014,.022*r,12,.017*r,true)
      }
      const [u,,v]=pt((lower+.814)/2,t,0)
      post(bronze,u,v,F+.01,F+.018,.03*r,12,.027*r,true)
      post(M.lip,u,v,F+.018,F+.022,.015*r,12,.011*r,true)
      for(let k=0;k<3;k++){
        const [px,,pz]=pt(.937,t+w*k/3,.009)
        post(bronze,px,pz,F+.004,F+.012,.011*r,9,.009*r,true)
      }
    }
  }
  sunCourt(0,4,1.354,.362,108,9)
  sunCourt(3.1,5.6,.832,.531,80,8)
  finish()

  // Two lower open-fronted halls, each with its gable facing the approach.
  for(const s of sides) {
    for (const d of sides) {
      roof(11.86,0,d*3.62,8.536,5.93,6,false)
      cross(timber,-11.59,11.59,5.796,d*2.761,.135)
      for(let i=0;i<8;i++) {
        const x=-10.5+3*i
        pillar(x,d*2.761,5.961,.147,false)
        if(i<7 && d===-1) wall(x+1.5,d*2.761,3,2.572,false)
        if(d===1) {
          rod(wood,[x,5.724,-2.96],[x,5.724,2.96],.12,7,.12,true)
          post(timber,x,0,5.79,8.193,.113,7)
        }
      }
    }
    for(const q of sides) {
      const x=q*10.5
      box(plaster,x,F+1.379,0,.2,2.758,5.29)
      for(const z of [-2,-1,0,1,2]) post(wood,x,z,F,F+3.244,.094,8)
      for(const y of [F+.284,F+1.896,F+2.615]) box(timber,x,y,0,.293,.171,5.76)
      // Woven screens and raking braces below the end rafters.
      for(let i=-16;i<=16;i++) {
        const z=i*.146,h=7.96-abs(z)*.71
        post(wood,x,z,5.66,h,.037,5)
        post(rope,x+.12*q,z,F+.318,F+1.866,.021,5)
      }
      for(const e of sides) {
        rod(timber,[x,5.7,2.72*e],[x,8.12,0],.115,7)
        for(const d of sides) {
          rod(black,[x+q*.094,F+2.209,e*2.74],[x+q*.094,F+2.209+d*.371,0],.079,7)
          rod(wood,[x+q*.161,F+2.209,e*2.74],[x+q*.161,F+2.209+d*.371,0],.042,7)
        }
      }
      rod(bronze,[x,F+2.209,0],[x+q*.23,F+2.209,0],.317,16,.271,true)
      rod(black,[x+q*.23,F+2.209,0],[x+q*.259,F+2.209,0],.153,16,.143,true)
      rod(gold,[x+q*.259,F+2.209,0],[x+q*.281,F+2.209,0],.067,12,.067,true)
      for (const d of sides) rod(timber,[q*11.77,5.493,d*3.726],[q*11.77,9.17,-d*.823],.112,8,.097,true)
      post(wood,q*11.7,0,8.388,8.758,.107,8,.097,true)
      bird(q*11.7,8.72,0,q,.714)
    }
    ridgeCap(B,M,rng,0,8.493,0,23.82,.167,2)
    finish(s*20.676,-2.652,-s*PI/2)
  }
  for (const [material,parts] of sections) {
    const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts)
    const mesh = new T.Mesh(geometry,material)
    mesh.name = '祭台 · ' + (material.name || Object.keys(M).find(k=>M[k]===material))
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }
  return shelter(weatherRoof(root,M),.143)
}
