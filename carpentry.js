// All coordinates in metres. The same reedwork is laid onto very different
// frames at the river gate, in the houses and over the sanctuary.
const {sin,cos,PI,abs,hypot}=Math
const sides=[-1,1]
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(1,t))

// Each tamping lift runs the full width of a battered foundation. Eroded
// ledges and inclusions interrupt the seams made by the shuttering boards.
export function rammedEarth(B,M,rnd,half,upper,opening,rise,foot,crest) {
  const {face}=B
  const count=Math.round(rise/.203), cols=Math.ceil((half-opening)/.798)
  for (const side of sides){
    const panel=(m,a,b,c,d)=>side===1?face(m,a,b,c,d):face(m,c,b,a,d)
    const p=(u,v,d=0)=>{
      const x=mix(opening,mix(half,upper,v),u)
      const wobble=Math.min(1,Math.sin(v*PI)*5)
      const v0=v+wobble*(.008*sin(2.13*x+v*5.3)+.006*cos(x*.81-v*2.31))
      return [x*side,rise*v0,mix(foot,crest,v0)+d+.015*sin(x*6.46+v*7.3)]
    }
    for(let j=0;j<count;j++){
      const v=j/count
      const lip=u=>.025+.013*sin(u*half*2.428+j*1.4)+.006*cos(u*half*12.17+j*2.131)
      for(let i=0;i<cols;i++){
        const u=i/cols,r=(i+1)/cols
        const a=p(u,v),b=p(r,v),c=p(r,v+.872/count,lip(r)),d=p(u,v+.872/count,lip(u))
        panel(M.clay,a,b,c,d)
        panel(j===0?M.stone:rnd()<.081?M.terra:M.clay,d,c,p(r,v+1/count),p(u,v+1/count))
        if(rnd()<.5){
          const x=u+rnd()*.3/cols,y=v+rnd()*.59/count
          const len=(.04+rnd()*.418)/cols
          panel(rnd()<.677?M.clay:M.stone,p(x,y,.042),p(x+len,y+.052/count,.048),p(x+.35*len,y+.16/count,.064))
        }
      }
    }
  }
}

// u runs along the eave and v up the pitch. Each layer starts beneath the
// preceding one; only the irregular cut ends and the raised courses are visible.
export function thatchSlope(B,M,rnd,center,w,ridge,z,topZ,y,topY,thick,level=2,skin=M.rush){
  const {face,beam}=B
  const dz=topZ-z, h=topY-y, length=hypot(dz,h), sign=Math.sign(-dz)
  const fine=level>1, hero=level===3, sag=Math.min(.164,h*.046)
  const wave=rnd()*12
  function at(u,v,dy=0,out=0){
    const x=u*mix(w,ridge,v)*.5
    const settle=-sag*sin(v*PI)+Math.min(.058,w*.011)*sin(x*1.7+wave)*(.14+.86*(1-v)**2)
    return [center+x,y+h*v+settle+dy,z+dz*v+sign*out]
  }
  function sheet(m,a,b,c,d){
    if(sign>0)face(m,a,b,c,d)
    else face(m,c,b,a,d)
  }
  // The exposed soffit is the underside of a sloping roof, not a flat ceiling.
  sheet(M.thatch,at(-1,0,-thick),at(-1,1,-thick),at(1,1,-thick),at(1,0,-thick))
  if(!level){
    const cols=3
    for(let i=0;i<cols;i++){
      const u=2*i/cols-1,r=u+2/cols
      sheet(skin,at(u,0),at(r,0),at(r,1),at(u,1))
      sheet(M.thatch,at(u,0,-thick),at(r,0,-thick),at(r,0),at(u,0))
    }
    return
  }
  for(const s of sides){
    sheet(M.thatch,at(s,0),at(s,1),at(s,1,-thick),at(s,0,-thick))
    beam(M.timber,at(s,-.022,-thick*.74),at(s,1,-thick*.73),fine?.182:.101,.123,fine?8:0)
  }
  const rows=fine?Math.ceil(length/.78):2
  const cols=Math.ceil(w/(hero?.19:fine?.36:1.14))
  const lift=fine?.046:.021
  // A dark inner mat spans gaps between neighbouring bundles. The outer
  // courses bend across a run of several sheaves as they settle and dry.
  if(fine)for(let j=0;j<rows;j++){
    const span=Math.ceil(w/.94),v=j/rows,b=(j+1)/rows
    for(let i=0;i<span;i++){
      const u=-1+2*i/span,r=-1+2*(i+1)/span
      sheet(M.thatch,at(u,v,-.123),at(r,v,-.123),at(r,b,-.123),at(u,b,-.123))
    }
  }
  const course=(u,t)=>t===0||t===1?t:t+.056/length*
    (sin(w*u*.86+wave+t*13)+.61*cos(w*u*1.493+wave+t*9))
  for(let j=0;j<rows;j++){
    const v=j/rows,b=(j+1)/rows
    let l=-1
    const low=u=>-lift*.45+lift*(.53*sin(15*u+j+.47*wave)+.31*cos(22*u+j+w))
    for(let i=0;i<cols;i++){
      const r=i===cols-1?1:-1+(i+1.028+(rnd()-.5)*.56)*2/cols
      const a=at(l,course(l,v),low(l)),c=at(r,course(r,v),low(r))
      const D=at(l,course(l,b),j===rows-1?0:low(l)-lift*.75)
      const C=at(r,course(r,b),j===rows-1?0:low(r)-lift*.75)
      sheet(skin,a,c,C,D)
      const edge=j===0?thick:lift*2.05
      sheet(M.thatch,at(l,course(l,v),-edge),at(r,course(r,v),-edge),c,a)
      if(fine){
        const stalks=hero?7:4
        for(let n=0;n<stalks;n++){
          const u=mix(l,r,rnd()),dv=(.21+.79*rnd())/rows
          const tip=(.02+.1*rnd())/length,space=(.006+rnd()*.034)/w
          const warp=low(u)
          const m=rnd()<.27?M.rope:rnd()<.76?skin:M.thatch
          const start=course(u,v)
          sheet(m,at(u,start-tip,warp-.016),at(u+space,start-tip,warp-.014),
            at(u+(rnd()-.5)*.094/w,start+dv,warp+.018))
        }
      }
      l=r
    }
  }
  // Loose broken reeds, curved bundle ends and the streak of light just
  // above the shadow line. Vary length per sheaf as well as per blade.
  const count=Math.floor(w*(hero?37:fine?23:5))
  for(let i=0;i<count;i++){
    const u=(i+.35*rnd())*2/count-1
    const reach=thick*(.86+.36*rnd()+.091*sin(u*w*19))
    const shift=(rnd()-.5)*.112/w,width=(.019+.08*rnd())/w
    sheet(rnd()<.61?skin:M.thatch,at(u,0,-.03,.018),at(u+shift,-.098/length,-reach,.03),
      at(u+width,0,-.047,.021))
    if(hero)sheet(rnd()<.23?M.rope:M.rush,at(u,0,-thick*.44,.033),
      at(u-shift,0,-reach-.146*rnd(),.096),at(u+.024/w,0,-thick*.38,.049))
  }
  if(!fine)return
  const rafters=Math.round(w/(hero?.357:.498))
  for(let i=0;i<=rafters;i++){
    const u=2*(i+.27+.15*cos(i*2.6+wave))/(rafters+.54)-1
    const tip=-.027-.009*cos(i*5.3+wave)
    beam(i%5?M.wood:M.timber,at(u,tip,-thick+.006),at(u,1,-thick-.015),.115,.112,7)
    if(i%3===0){
      const atBatten=t=>at(u+.067*sin(t*4.68+i*2.19)/w,t,.036+.023*cos(i*1.59+t*7))
      for(let j=0;j<3;j++){
        const a=j/3,b=(j+1)/3
        beam(M.wood,atBatten(a),atBatten(b),.043,.044,5)
      }
      const knot=atBatten(.023)
      beam(M.rope,knot,at(u,.016,-thick-.038),.027,.028,5)
      beam(M.wood,at(u,-.006,-thick-.038),at(u,.025,-thick-.038),.131,.13,6)
    }
  }
  for(let j=0;j<rows;j+=2){
    const t=(j+.42)/rows
    beam(M.timber,at(-1,t,-thick-.118),at(1,t,-thick-.118),.18,.18,9)
    beam(M.rope,at(-1,t,-.009),at(1,t,-.009),.033,.033,5)
  }
}

// Each ridge is packed with bundles of parallel stems, then crossed and
// cinched. Inside the silhouette the binding casts a narrow shadow.
export function ridgeCap(B,M,rnd,x,y,z,w,r,level=2) {
  const {beam}=B
  beam(M.thatch,[x-w/2-.08,y,z],[x+w/2+.08,y,z],r*1.8,r*1.8,level?11:5)
  if(!level)return
  const count=level===3?23:level===2?12:3
  for(let k=0;k<count;k++){
    const a=PI*(k+.33)/count-.03, ry=y+r*sin(a)*.93,rz=z+r*cos(a)*.93
    const rad=r*(.14+.18*rnd())
    beam(k%5?M.thatch:M.rush,[x-w/2-.1*rnd(),ry,rz],[x+w/2+.12*rnd(),ry,rz],rad,rad,6)
  }
  if(level===1)return
  for(let u=-w/2+.22;u<w/2;u+=.56+.42*rnd()){
    const extra=level===3&&abs(u)<4?4:1
    for(let j=0;j<extra;j++) {
      const q=x+u+.017*j
      const at=a=>[q+.023*a,y+r*1.111*sin(a),z+r*1.111*cos(a)]
      for(let i=0;i<9;i++)beam(M.rope,at((i-1)*.458),at(i*.458),extra>1?.019:.033)
    }
  }
}

// The decoration is woven into the cloth geometry. A hanging panel bends
// from the crosspiece and curls again at each split end, including its hem.
export function drape(B,M,x,y,z,w,h,main,wind,phase,coarse=false) {
  const {face,beam}=B
  const dark=main===M.linen?M.timber:M.black
  const hem=main===M.linen?M.red:M.rope
  const cols=coarse?14:30
  const at=(u,v)=>{
    const ripple=sin(u*PI*5.66+v*2.22+phase)+.36*sin(u*44+phase-v*3.7)
    const sag=sin(PI*u)*(.029+.014*sin(v*8))+.014*v*sin(11*u)
    const torn=v**8*(.044*sin(PI*u)+.053*sin(10*u+phase)+.031*cos(25*u))
    return [x+w*(u-.5)+v*v*wind+.052*v*sin(5*v+phase),
      y-h*(v+sag*.33+torn*.51),z+w*(.048*ripple*(.23+.77*v)+.082*sin(v*6+u-.4)*v+.026*sin(u*7+phase))]
  }
  beam(M.wood,[x-w*.598,y+.02,z],[x+w*.598,y+.02,z],.083,.083,9)
  for(let i=0;i<5;i++){
    const u=(i+.45)/5
    beam(M.rope,[x+w*(u-.5),y+.05,z-.023],at(u,.04),.027,.031,5)
  }
  const edges=[0,.034,.056,.068,.125,.2,.28,.36,.44,.52,.6,.68,.76,.831,.855,.901,.916,.939,.977,1]
  for(let i=0;i<cols;i++){
    const u=i/cols,r=(i+1)/cols
    for(let j=0;j<edges.length-1;j++){
      const b=edges[j],t=edges[j+1]
      const side=i===0||i===cols-1
      let mat=main
      if(side||j===1||j===16)mat=dark
      else if(j===2||j===13||j===15||j===18)mat=hem
      const a=at(u,b),c=at(r,b),d=at(r,t),e=at(u,t)
      if(j===14&&!coarse){
        face(i%2?hem:main,a,e,c)
        face(i%2?main:hem,e,d,c)
      } else face(mat,a,e,d,c)
    }
    const a=at(u,1)
    for(let k=0;k<(coarse?1:2);k++){
      const p=at(u+k*.011,1), tip=[a[0]+.017,a[1]-h*(.023+.018*cos(i*19+k)),a[2]+.025]
      face(i%5?hem:main,p,tip,[p[0]+w*.007,p[1],p[2]])
    }
  }
}
