// Frame, infill, wattle shutters and a small working bay. All members
// reference the same sill height and door axis, including on pile dwellings.
import {seeded} from './metal.js'
export function homestead(B,M,type,detail,half,z,floor,h,dx){
  const {box,post,beam,face}=B
  const {wood,timber,pale,clay,stone,rope,thatch,rush,linen}=M
  const y=floor+h,hi=Math.min(h-.317,1.79)
  const r=seeded(type*4139+113),sides=[-1,1]
  const raised=floor>.54,round=type===2||type===5
  if(!detail){
    // Make the recess read at the same size as the full prototype.
    for(const s of sides)box(timber,dx+s*.535,floor+hi/2,z+.052,.127,hi+.13,.15)
    box(wood,dx,floor+hi,z+.064,1.42,.145,.17)
    box(timber,dx-.223,floor+hi/2,z+.056,.516,hi,.083)
    for(const t of [.19,.76])box(wood,dx-.213,floor+t*hi,z+.101,.561,.076,.055)
    if(round){
      for(let j=0;j<8;j++){
        const a=(j+.5)*Math.PI/4
        box(timber,half*Math.sin(a),floor+h*.46,half*Math.cos(a),.143,h*.94,.139,a)
      }
    }else{
      for(const s of sides) {
        box(timber,s*half,floor+.26,0,.112,.21,2*z)
        box(wood,s*half,floor+.457*h,0,.126,.92*h,.181)
        box(timber,s*half,y-.262,0,.18,.21,2*z+.25)
        if(raised)beam(wood,[s*(half-.26),.02,z-.172],[s*(half-1.35),floor-.21,z-.172],.137)
      }
    }
    return
  }
  const closed=type%2?7:4,mid=dx-.487+closed*.049
  for(const t of [.19,.77]){
    box(wood,mid,floor+hi*t,z+.064,.098*closed+.042,.082,.051)
    for(const s of sides)beam(pale,[mid+s*.029*closed,floor+t*hi,z+.087],
      [mid+s*.029*closed,floor+t*hi,z+.104],.024,.024,6)
  }
  const latch=mid+.049*closed-.049
  beam(rope,[latch,floor+hi*.61,z+.05],[latch+.018,floor+hi*.562,z+.144],.026)
  beam(rope,[latch+.018,floor+hi*.562,z+.144],[latch,floor+hi*.48,z+.053],.028)
  if(round){
    for(let i=0;i<7;i++){
      const a=(i+.5)*2*Math.PI/7,X=(half-.12)*Math.sin(a),Z=(half-.12)*Math.cos(a)
      post(stone,X,-.117,Z,.236,.22,7)
      post(wood,X,floor-.352,Z,.155,.224,10)
      beam(timber,[X,.13,Z],[X*.63,floor-.133,Z*.63],.114)
    }
    return
  }
  if(raised){
    for(const x of [half-.26,.1,-half+.26])for(const s of sides){
      const v=s*(z-.172)
      post(stone,x,-.104,v,.228,.254,8)
      box(wood,x,floor-.331,v,.444,.193,.414)
      for(let j=0;j<3;j++)box(rope,x,floor-.432-j*.038,v,.252,.027,.251)
      beam(timber,[x,.116,v],[x,floor-.22,v-s*.78],.137)
    }
    for(const s of sides){
      const end=s*(half-.167),begin=dx+s*.645
      const X=(end+begin)*.5,W=Math.abs(end-begin)
      for(const u of [end,begin]){
        post(wood,u,floor-.218,z+.497,1.02,.06)
        post(rope,u,floor+.629,z+.497,.092,.069)
      }
      for(const v of [.208,.682])box(timber,X,floor+v,z+.497,W+.18,.092,.09)
      for(let j=0;j<Math.floor(W/.275);j++){
        const u=begin+s*(j+1)*W/(1+Math.floor(W/.275))
        box(wood,u,floor+.441,z+.497,.038,.472,.05)
      }
      for(let j=0;j<3;j++)box(wood,X,floor+.011,z+.15+.174*j,W+.277,.034,.168)
    }
  }
  for(const s of sides){
    for(const v of [.19,h-.486])box(timber,s*half,floor+v,0,.132,.133,z*2+.26)
    const a=dx+s*.63,b=s*(half-.075)
    for(const v of [.16,h-.469])box(wood,(a+b)*.5,floor+v,z,Math.abs(b-a)+.22,.113,.145)
    const large=Math.abs(b-a)>2.25
    if(large){
      const u=a+s*.67
      post(wood,u,floor,z,h-.26,.079,8)
      for(const f of [1,h-.66])post(rope,u,floor+f,z,.057,.088,8)
      beam(timber,[u,y-.88,z],[u+s*.53,y-.372,z],.083)
      // A narrow exposed lath panel, tied to the frame at two heights.
      for(let i=0;i<16;i++){
        const Y=floor+.279+i*(h-.849)/16
        face(i%4?thatch:rope,[a,Y,z+.016],[u,Y+.017,z+.03],[u,Y+.076,z+.029],[a,Y+.066,z+.017])
      }
      for(const f of [.2,.74])box(wood,a+(u-a)*f,floor+.457*h,z+.042,.029,h-.71,.032)
    }
    const x=s*(half-.79)
    if(Math.abs(x-dx)<1.192)continue
    for(const k of sides)box(wood,x+k*.414,floor+1.303,z+.078,.081,.712,.108)
    box(timber,x,floor+1.655,z+.068,.989,.096,.181)
    for(let i=0;i<4;i++)box(rope,x,floor+1.047+.166*i,z+.084,.818,.023,.031)
    if(type%3===0&&s===-1){
      for(let i=0;i<9;i++)box(i%3?wood:timber,x,floor+1.616-.032*i,z+.14+.052*i,.799,.044,.055)
      for(const k of sides){
        beam(wood,[x+k*.278,floor+1.02,z+.11],[x+k*.278,floor+1.326,z+.559],.031)
        beam(wood,[x+k*.278,floor+1.585,z+.124],[x+k*.278,floor+1.326,z+.559],.036)
      }
    }
  }
  // Put the shaded work bay entirely to one side of the threshold.
  if(type===3||type===4||type===6){
    const s=dx>0?-1:1,b=s*(half-.112),a=dx+s*.976
    const pos=(u,v,H=0)=>[a+(b-a)*u,y-.48-.49*v+H-.043*Math.sin(v*Math.PI),z+v*1.18]
    for(const u of [0,1]){
      const [x,H,v]=pos(u,.883,-.082)
      post(timber,x,-.108,v,H+.138,.068,7)
      post(stone,x,-.096,v,.225,.132,6)
      beam(wood,[x,H-.417,v],pos(u,.52,-.057),.073)
      beam(wood,[x,H-.457,v],pos(u+(u?-.17:.17),.883,-.061),.068)
    }
    beam(timber,pos(0,.883,-.082),pos(1,.883,-.082),.119)
    for(let i=0;i<=5;i++)beam(wood,pos(i/5,0,-.068),pos(i/5,1.025,-.044),.064)
    for(let j=0;j<3;j++)for(let i=0;i<13;i++){
      const u=i/13,v=j/3,e=(i+1)/13,t=(j+1)/3+r()*.058
      face(i%4?rush:thatch,pos(u,v),pos(e,v),pos(e,t,.057),pos(u,t,.058))
      face(thatch,pos(u,t,.058),pos(e,t,.057),pos(e,t,-.064),pos(u,t,-.069))
    }
  }
  if(type%2===0){
    const s=dx>0?1:-1,x=s*(half-(type===4?.274:.921))
    for(const v of [x-.432,x+.432]){
      beam(timber,[v,.042,z+.169],[v,.042,z+.869],.091)
      for(const q of [z+.182,z+.856])post(wood,v,-.076,q,.571,.031,6)
    }
    for(let row=0;row<4;row++)for(let i=0;i<5-row;i++){
      const Z=z+.275+.124*(i+row*.5),Y=.142+row*.105
      beam(i%3?wood:timber,[x-.626-r()*.14,Y,Z],[x+.62+r()*.163,Y+r()*.027,Z],.118,.118,7)
    }
  }else{
    const x=(dx>0?-1:1)*(half-.875)
    for(const s of sides)post(wood,x+s*.72,-.126,z+.759,2.12,.047,6)
    beam(wood,[x-.83,1.83,z+.759],[x+.83,1.83,z+.759],.058)
    const cloth=(u,v)=>[x-.496+.997*u,1.865-v*.862-.027*Math.sin(u*13),z+.825+.054*Math.sin(u*29+v)+.052*v*v]
    for(let i=0;i<20;i++)for(const j of [0,.86,.94]){
      const k=j===0?.86:j===.86?.94:1
      face(j===.86?thatch:linen,cloth(i/20,j),cloth(i/20,k),cloth((i+1)/20,k),cloth((i+1)/20,j))
    }
  }
}
