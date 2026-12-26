import {V} from './metal.js'
import {smooth} from './light.js'
import {bend,gateX} from './land.js'

// Cut points are also used when leaving the moving camera to explore.
export const eyeIn=2.625, eyeOut=6, streetIn=44.625, streetOut=46.875
export const gripIn=81.75, gripCut=83.5
export function flight(t,wide=false){
  function path(a,b,p,q,m,n,f,g,span,dof=0,ev=1,bow=[0,0,0],roll=0){
    const u=(t-a)/(b-a),r=u*.68+.32*smooth(u)
    const pos=V(...p).lerp(V(...q),r).addScaledVector(V(...bow),Math.sin(Math.PI*r))
    const aim=V(...m).lerp(V(...n),r)
    return {pos,aim,span,fov:f+(g-f)*r,roll:roll*Math.sin(u*3.142),dof,ev}
  }
  // In the middle of the first aerial move, look back through the mask.
  // The flight continues during the insert, so we return closer to the river.
  if(!wide&&t>=eyeIn&&t<eyeOut){
    const c=path(eyeIn,eyeOut,[-.986,5.563,-.562],[-.523,5.448,-.106],
      [-.145,5.582,-1.533],[-.044,5.534,-1.611],24,31,5,.59,1.41,[-.062,.031,.087])
    c.focus=c.pos.distanceTo(V(-.202,5.59,-1.387))
    return c
  }
  if(t<10)return path(0,10,[181,173,358],[35,73,114],[-49,23,-121],[-48,7,-106],44,47,348,0,1,[14,4,-18],-.028)
  if(t<18){
    const u=(t-10)/8,dive=smooth((t-10)/4.08),dock=smooth((t-16.12)/1.88)
    const x=gateX-33+47*u+3.71*Math.sin(Math.PI*u)
    const pos=V(x,.155+.34*u+(1-dive)*5.946+.865*dock,bend(x)+Math.sin(5.1*u)*.58+6.74*dock-1.169*Math.sin(Math.PI*dive))
    const aim=V(x+29-9*dive,2.01-1.75*dive,bend(x+18)-1.14*dive)
    aim.lerp(V(-129,-.25,-129.49),.81*smooth((t-13.55)/1.17)*(1-dock))
    aim.lerp(V(-124,.71,-113.4),dock)
    return {pos,aim,fov:49+8*dive-5*dock,dof:.05,ev:1.09,span:46,roll:.014*Math.sin(u*6)}
  }
  if(t<25)return path(18,25,[-38,25,-190],[-67.62,4.87,-243.39],[-72,2,-266],[-68,8.31,-263],43,52,61,.084,1.14,[1,-5,-6],.025)
  if(t<29)return path(25,29,[-67.21,4.55,-259.82],[-68.68,4.53,-260.26],[-67.91,4.34,-261],[-68.16,4.28,-261.1],38,36,8,.78,1.56)
  if(t<32)return path(29,32,[-68.61,5.55,-261.55],[-68.77,5.44,-262.34],[-68.82,5.48,-261.32],[-68.82,5.43,-261.32],24,30,9,.96,1.42)
  if(t<33.25)return path(32,33.25,[70.09,1.07,-246.54],[69.29,1.13,-246.37],[69.38,.41,-247.39],[68.99,.42,-247.63],37,34,9,.62,1.17)
  if(t<35)return path(33.25,35,[66.87,.73,-247.94],[67.32,.391,-247.89],[67.96,.422,-248.53],[68,.221,-248.48],41,34,6,.41,1.071,[-.051,.019,.043])
  if(t<37&&!wide){
    const c=path(35,37,[67.04,.467,-247.925],[67.35,.351,-247.921],[68.021,.643,-248.47],[68.02,.658,-248.48],22.8,20.7,3.7,.94,1.22,[-.024,.009,-.016])
    c.focus=c.pos.distanceTo(V(67.964,.633,-248.414))
    return c
  }
  if(t<37)return path(35,37,[67.42,1.43,-244.1],[67.26,1.69,-243.6],[67.91,.591,-248.45],[67.97,.652,-248.4],44,43,13,.18,1.16)
  if(t<38.5)return path(37,38.5,[83.36,2.25,-243.94],[85.128,1.68,-244.19],[84.754,1.212,-249.31],[85.64,1.046,-249.24],51,47,13,.15,1.03)
  if(t<40.25)return path(38.5,40.25,[83.994,1.299,-247.69],[84.168,1.147,-247.83],[84.82,1.047,-248.56],[84.91,.884,-248.53],50,46,7,.37,1.084)
  if(t<43)return path(40.25,43,[88.12,1.21,-247.89],[87.27,.813,-247.91],[86.81,.931,-249.04],[86.82,.766,-248.793],37,36,6,.334,.89,[.007,-.034,.035])
  // Let the first three bystanders make room before we pass the next flag.
  if(!wide&&t>=streetIn&&t<streetOut){
    const c=path(streetIn,streetOut,[-2.31,1.67,37.26],[-1.96,1.42,34.5],
      [-3.59,1.19,29.27],[-1.17,1.85,24],37,41,21,.39,1.093,[.037,.038,.05])
    c.focus=4.13-.47*smooth((t-streetIn)/1.04)+5.76*smooth((t-45.82)/1.055)
    return c
  }
  if(t<49){
    const shot=path(43,49,[.73,9.64,67.84],[.13,1.53,25.8],[0,4.83,5.1],[0,6.12,-1],42,54,52,.071,1.04,[-.39,-2.13,0])
    shot.focus=22-13.6*smooth((t-43.3)/2.1)+15*smooth((t-46.23)/2)
    return shot
  }
  if(t<53)return path(49,53,[6.63,4.08,12.18],[4.93,4.52,13.26],[4.68,3.923,11.49],[4.21,4.18,10.74],38,44,18,.35,1.2)
  if(t<56)return path(53,56,[-.15,2.2,15.72],[-.2,3.99,10.1],[.5,6.1,-2],[.2,5.56,2.3],57,53,23,0,1)
  if(t<61){
    const linger=smooth((t-58.41)/2.49)
    const shot=path(56,61,[-2.01,3.737,6.604],[-3.56,4.136,6.43],[-2.699,3.813,5.086],[-2.699,3.764,5.225],34,36,6,.42,1.196,[.028,.029,.116])
    shot.aim.y-=.262*linger
    shot.aim.z+=.175*linger
    shot.focus=shot.pos.distanceTo(V(-2.70,3.9-.39*linger,4.98+.39*smooth((t-56.98)/1.69)))
    shot.fov-=14*linger
    return shot
  }
  if(t<63.5&&!wide)return path(61,63.5,[-3.92,3.565,6.504],[-4.218,3.49,6.095],[-3.116,3.248,5.47],[-3.129,3.273,5.44],36,33,5,.52,1.21)
  if(t<66&&!wide){
    const c=path(63.5,66,[2.029,4.025,5.37],[1.742,3.995,5.418],[1.607,3.972,6.1],[1.609,3.983,6.106],26.8,23.7,4.1,.89,1.19,[.025,-.008,-.011])
    c.focus=c.pos.distanceTo(V(1.66,3.98,6.115))
    return c
  }
  if(t<66)return path(61,66,[-7.21,5.61,6.74],[-5.1,4.4,3.43],[-.5,3.48,3.11],[-.97,3.53,2.24],38,44,22,.245,1.12)
  if(t<70)return path(66,70,[-.81,3.22,3.11],[-.18,3.94,1.71],[-2.09,3.32,1.46],[-2.1,3.35,1.28],43,42,14,.64,1.29)
  if(t<75)return path(70,75,[4.59,4.37,-5.09],[.53,4.16,-4.82],[3.36,4.23,-6.15],[1.52,4.26,-6.08],32,34,14,.64,1.52)
  if(t<79)return path(75,79,[.19,3.23,-6.95],[-.36,4.21,-2.93],[.12,3.96,4.7],[.11,3.69,5.7],52,52,19,0,1.26)
  // A matched cut leaves the two fist openings in precisely the same
  // position with and without the tusk. Use an eased move on either side.
  if(!wide&&t>=gripIn&&t<86){
    const left=smooth((gripCut-.16-t)/(gripCut-.16-gripIn))
    const right=smooth((t-gripCut-.16)/(86-gripCut-.16))
    const pos=V(3.487+.32*left-.607*right,4.385+.09*left-.056*right,6.83+.12*left+.125*right)
    const aim=V(2.937-.033*left,4.455+.025*right,5.954)
    return {pos,aim,span:6,fov:36.5+3.5*left+4.4*right,dof:.49,ev:1.306,
      emptyHands:t>=gripCut,focus:pos.distanceTo(V(2.995,4.485,5.987))}
  }
  if(t<86)return path(79,86,[5.02,3.91,7.17],[1.83,4.42,8.41],[2.91,4.36,5.7],[2.49,4.25,5.74],47,49,13,.523,1.18,[.21,.17,.05])
  if(t<88.75)return path(86,88.75,[-1.34,2.768,4.67],[-.87,3.017,5.15],[-.015,2.781,4.41],[.024,2.92,4.377],32,35,11,.51,1.38)
  if(t<93.625){
    let u=(t-88.75)/4.875,a=-.589+u*1.96,r=2.16-u*.64+.24*Math.sin(u*7)
    return {pos:V(Math.sin(a)*r,3.56+u*2.98,4+Math.cos(a)*r),aim:V(.03,4.17+1.94*u,4),span:12,fov:49-u*14,dof:.754,ev:1.23}
  }
  if(t<96)return path(93.625,96,[1.21,6.198,4.055],[.87,6.12,3.61],[.52,6.029,4.21],[.49,6.04,4.22],37,33,11,.78,1.34)
  if(t<102)return path(96,102,[-1.88,4.59,.58],[.28,5.69,.44],[0,5.43,-1.56],[0,5.6,-1.67],26,26,7,.46,1.23)
  if(t<109){
    let r=(t-102)/7,b=r*r*r
    // At 103.82 s the sightline to the sun passes through the bore in
    // the roof disc. Delay the rise until that point, then clear the finial.
    const rise=Math.max(0,(r-.26)/.74)**2
    const pos=V(.48-r,15.38+r*.223+rise*12.67,-9.61+r*.64+10*b)
    const aim=V(-.031*r,15.58-rise*6.55,-7.82+rise*63.4)
    return {pos,aim,fov:31+26*r,span:9+116*b,dof:.28*(1-r)}
  }
  if(t<116)return path(109,116,[-21,18,23],[9.5,44.5,93],[0,5,1],[0,4,-.2],45,48,107,0,1.1,[-3,-4,0])
  return path(116,128,[9.5,44.5,93],[252,329,495],[0,4,-.2],[-21,3,-55],48,42,421,0,1.04,[19,0,22],.023)
}
