import * as T from 'three'

const {sin,cos,PI,exp,max,min,abs}=Math
const tau=2*PI,sq=t=>t*t,bell=t=>exp(-sq(t)),sat=t=>max(0,min(1,t))
const soft=t=>sat(t)**2*(3-2*sat(t))
// Short Hermite sections preserve the sharp transitions into the belt
// and gathered cuffs. Radial samples on either side of a seam are welded.
function section(keys,h){
  let j=1
  while(j<keys.length-1&&keys[j][0]<h)j++
  const a=keys[max(0,j-2)],b=keys[j-1],c=keys[j],d=keys[min(j+1,keys.length-1)]
  const span=c[0]-b[0],t=sat((h-b[0])/span)
  return b.slice(1).map((v,k)=>{
    const i=k+1
    return v+(c[i]-v)*soft(t)+span*t*(1-t)*
      ((1-t)*(c[i]-a[i])/(c[0]-a[0])-t*(d[i]-v)/(d[0]-b[0]))
  })
}
function sheet(n,m,point,wrap=true){
  const g=new T.BufferGeometry(),pos=[],col=[],idx=[],C=new T.Color()
  const count=wrap?n:n+1
  for(let j=0;j<=m;j++){
    for(let i=0;i<count;i++){
      const [x,y,z,c,f=1]=point(i/n,j/m,i,j)
      pos.push(x,y,z)
      C.set(c);col.push(C.r*f,C.g*f,C.b*f)
      if(j<m&&i<n){
        const k=j*count+i,a=j*count+(i+1)%count
        idx.push(k,a,k+count,a,a+count,k+count)
      }
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}

export function tunic({add,top,skirt,trim,hue,rite,hero,cord,egg,smith}){
  const n=hero?87:24,h=hero?65:16,phase=hue*.78
  const rows=[[-.016,.099,.072,0],[.036,.126,.092,0],[.087,.139,.104,0],
    [.139,.134,.106,-.003],[.161,.15,.117,-.001],[.226,.152,.114,.002],
    [.29,.16,.126,.004],[.345,.175,.129,.005],[.416,.188,.117,.001],
    [.465,.191,.096,-.002],[.489,.165,.082,-.003],[.506,.122,.074,-.002],
    [.519,.097,.068,-.001],[.526,.066,.064,0]]
  function coat(a,y,off=0){
    const [w,d,z]=section(rows,y),x=sin(a),b=cos(a)
    const neck=soft((y-.432)/.108)
    const front=max(0,b),underarm=abs(x)
    const waist=bell((y-.178)/.08)
    const pinch=sin(17*a+phase+9*y+1.4*sin(7*a-3*y))
    const overlap=y+.146*x-.375
    const tuck=bell((y-.227)/.091),tension=bell((y-.36)/.096)
    const under=underarm**4
    // Pull lines radiate from the fastening, fading towards the shoulders.
    const fold=.0026*sin(8*a+4*y)+.0017*sin(16*a-8*y)+.0009*sin(23*a+phase+y)
      +waist*(.00435*pinch+.0022*sin(81*y+5*sin(a*4)))
      +tuck*.0024*sin(12*a+sin(7*a)+y*3+phase)
      +.0038*front*sin(55*overlap+2*sin(a))*bell((y-.28)/.093)
      +.0028*front*bell((overlap-.055)/.022)
      +.0036*under*tension*sin(91*y+4*cos(a*3))
      +.002*under*sin(48*y+3*cos(a*3))-.004*bell((y-.124)/.02)
    // Long bias folds gather into small pinches where the sash
    // holds the loose fabric. The two lapels pull in opposite directions.
    const sashPull=a+.25*sin(y*9-1.38)+.114*sin(a*4+phase)
    const gather=bell((y-.166)/.071)*(sin(16*sashPull)+.58*sin(25*sashPull+1.1))
    const bias=y-.313+.052*x-.047*abs(x)**2+.007*sin(a*5)
    const shear=(bell((bias-.014)/.023)-.82*bell((bias+.007)/.009))*front**1.41
    const armpit=(.61+.39*sin(2*a+hue))*under*bell((y-.413)/.044)
    const pinchHeight=fold+.0042*gather+.0047*shear-.0063*armpit
    const r=off+pinchHeight*(1-neck)
    const shade=1+.154*max(-2,min(.55,pinchHeight/.005))-.28*under*tension-.17*armpit
      -.25*bell((y-.137)/.024)-.28*neck-.18*front*bell((overlap-.023)/.021)
    return [(w+r)*x,y,z+(d+r)*b,top,shade]
  }
  add(sheet(n,h,(u,v)=>coat(u*tau,-.016+.542*v)),top)
  const collar=hero?8:4
  add(sheet(n,collar,(u,v,i,j)=>{
    const r=j===collar?.047:.076-.009*v-.014*bell(v/.144)
    const y=j===collar?.53:.519+v*.019
    return [r*sin(tau*u),y,(r-.003)*cos(tau*u),j===collar-2?trim:skirt,j===collar?.3:.67+.13*v]
  }),skirt)
  // Crossed flat, folded facings. The top layer wraps around the flank.
  for(const sign of [-1,1]){
    const limit=sign<0?.412:smith?.368:.141
    const path=[[.137,-1.56],[.234,-1.02],[.335,-.44],[.416,.039],[.465,.308],[.50,.567],[.526,1.13]]
    function facing(u,v){
      const y=limit+v*(.525-limit),[a]=section(path,y)
      const t=a*sign+(u-.5)*(.31+.28*soft((y-.46)/.061))
      const [x,b,z]=coat(t,y,(sign>0?.008:.005)+.0023*sin(PI*u))
      return [x,b,z]
    }
    add(sheet(hero?8:4,h,(u,v)=>[...facing(u,v),u===0||u===1?top:skirt,.71+.28*sin(PI*u)],false),skirt)
    if(hero){
      for(const u of [.16,.83]){
        cord(trim,.00134,Array.from({length:31},(_,i)=>facing(u,i/30)),44,5)
      }
      if(rite)for(let j=0;j<(sign<0?6:21);j++){
        const strips=sign<0?6:21
        const p=[[.29,.34],[.50,.71],[.73,.27],[.50,.12],[.29,.34]].map(([u,v])=>{
          const [x,y,z]=facing(u,(j+v)/strips)
          return [x*1.014,y,z*1.016]
        })
        cord(trim,.0012,p,6,4)
      }
    }
  }
  if(smith){
    // A hide breast flap over the loose collar, sewn to the waistband.
    const bib=(u,v)=>{
      const y=.106+.271*v+.018*sin(PI*u)*v,w=1.03-.504*v
      const tuck=soft(v/.16)
      return coat((u-.5)*w*2,y,-.004+tuck*(.022+.0027*cos(13*u+2*v))).slice(0,3)
    }
    add(sheet(hero?47:11,hero?37:8,(u,v)=>[...bib(u,v),
      u===0||u===1?0x51311e:0x623d25,.78+.058*sin(32*u+v*.63)+.13*v],false),skirt)
    if(hero){
      const edge=Array.from({length:23},(_,i)=>bib(.015+.97*i/22,.989))
      cord(0x59331f,.0022,edge,28,6)
      for(let i=1;i<22;i+=2){
        const [x,y,z]=edge[i]
        cord(0xae8259,.00091,[[x-.002,y-.002,z],[x,y-.005,z+.003],[x+.002,y-.008,z]],4,4)
      }
    }
    for(const u of [.028,.972]){
      cord(0x886340,.0018,Array.from({length:13},(_,i)=>bib(u,i/12)),18)
      const a=(u-.5)*2
      cord(0x603a23,.009,[bib(u,1),coat(.63*a,.448,.015).slice(0,3),
        coat(.86*a,.486,.014).slice(0,3),coat(1.42*a,.52,.011).slice(0,3)],17)
      egg(0x775139,...bib(u,.95),.004,.005,.005)
    }
  }
  // The belt has turned-in edges, so a low viewing angle never sees
  // daylight between the sash and the gathered waist.
  const belt=(a,v)=>{
    const y=.069+.069*v+.007*sin(2*a+.3)+.003*cos(5*a)
    const r=.0037*sin(14*v+2*sin(3*a))-.003*sin(v*PI)-.008*soft((v-.73)/.27)
    return [(.161+r)*sin(a),y,(.125+r)*cos(a)]
  }
  const bands=hero?18:7
  add(sheet(n,bands,(u,v,i,j)=>{
    const [x,y,z]=belt(tau*u,sat((j-1)/(bands-2)))
    const hem=j===0||j===bands,scale=hem?.824:1
    const inlay=j===2||j===bands-2
    return [x*scale,y,z*scale,inlay?trim:skirt,hem?.38:.92+.14*cos(tau*v*2)]
  }),top)
  if(hero&&rite){
    // Zigzags sit on the folded sash and follow its full curvature.
    add(sheet(192,2,(u,v,i)=>{
      const [x,y,z]=belt(tau*u,.293+.153*abs((i%4)-2)+.052*v)
      return [x*1.034,y,z*1.034,trim,.72+.19*sin(PI*v)]
    }),trim)
  }
  const cordTone=rite?0xac8555:0x90704f
  // Knot the ends back through the toggle. A loose straight cord otherwise
  // passes through the lap when the wearer kneels or lifts a knee.
  for(const s of [-1,1]){
    const p=[[.048,.1,.115],[.059+.018*s,.129,.126],[.058+.022*s,.106,.13],
      [.058+.014*s,.089,.133],[.058-.005*s,.084,.137+s*.004],
      [.059-.024*s,.094,.129],[.058-.03*s,.109,.115+.012*s]]
    cord(cordTone,.0043,p,hero?27:10,hero?7:4)
    if(hero){
      const path=new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v)))
      const stitch=Array.from({length:54},(_,i)=>{
        const t=i/53,q=path.getPoint(t),a=path.getTangent(t)
        const n=new T.Vector3(0,0,1).cross(a).normalize()
        q.addScaledVector(n,.004*cos(t*57)).addScaledVector(n.cross(a),.004*sin(t*57))
        return q.toArray()
      })
      cord(trim,.001,stitch,60,4)
    }
  }
  egg(rite?0xc39c62:0x68472f,.058,.105,.13,.019,.013,.008,0,-.4,hero?16:8,rite?3:0)
}

export function lowerRobe({add,top,skirt,trim,hue,rite,hero,cord,priest,walk,knees,smith}){
  const n=hero?84:24,h=hero?47:walk?16:13
  const hem=knees?-.239:priest?-.727:rite?-.693:walk?-.302:-.593-(hue%3)*.043
  const foot=priest?.246:rite?.235:walk?.218:.225
  const profile=knees?[
    [hem,.209,.235,.159],[-.211,.212,.243,.164],[-.172,.209,.257,.162],
    [-.137,.207,.251,.151],[-.095,.199,.245,.125],[-.043,.19,.221,.093],
    [-.006,.18,.189,.057],[.042,.16,.138,.018],[.073,.143,.111,.003],[.092,.136,.105,0]]:
    walk?[[hem,.227,.248,.021],[hem*.82,.221,.234,.018],[hem*.54,.214,.212,.016],
      [hem*.24,.202,.18,.005],[-.019,.191,.161,0],[.029,.186,.145,.001],
      [.049,.183,.136,.001],[.071,.148,.116,0],[.09,.14,.108,0]]:
    [[hem,foot,.203,.009],[hem*.82,foot-.007,.194,.013],[hem*.54,.205,.179,.014],
      [hem*.24,.181,.161,.005],[-.019,.17,.14,0],[.045,.158,.122,.001],[.09,.14,.108,0]]
  function wrap(a,v,off=0){
    const y=hem+(.092-hem)*v,[w,d,z]=section(profile,y)
    const x=sin(a),b=cos(a)
    const flare=1-.65*v
    const kneeFold=knees?bell((y+.151)/.093):0
    const side=x**4
    const folds=flare*(.0081*sin(10*a+v*1.1+hue)+.0046*sin(16*a+v*2.3)
      +.0037*sin(21*a-v*2.2)+.0026*sin(32*a+v*3.1+hue))
      +.002*sin(44*y+7*a)*bell((y-.009)/.081)
      +kneeFold*(side*(.0054*sin(98*y+11*b)+.004*sin(129*y+13*a))
        +.003*cos(72*y+4*b-1.4*sin(a*3))+.002*sin(12*a-18*y))
    const crease=(.0042*sin(17*a+4*v+hue)+.0029*sin(45*a+7*v))*bell((v-.74)/.21)
    const ao=.985+min(.16,(folds+crease)*15)-.27*soft((v-.83)/.14)-.12*bell(v/.037)
    const front=kneeFold*max(0,b)
    const hollow=bell(x/.24)
    const lobes=front*(.045*bell((abs(x)-.57)/.27)-.034*hollow)
    const r=folds+off+crease
    // A folded skirt spreads across both kneecaps. The hem rises at the
    // ankles so the feet, weight and line of contact stay readable.
    const heel=knees?.045*max(0,-b)**3*soft((.41-v)/.41):0
    const hemWave=(knees?.002:.009)*flare*(sin(3*a)+.4*sin(7*a))
    return [(w+r)*x,y+hemWave+heel,
      z+(d+r)*b+lobes,rite?top:skirt,ao*(1-.21*front*hollow)]
  }
  // Keep the woven border and the linen body on a single skin. Separate
  // meshes with different vertex spacing may split at the advancing knee.
  const edge=knees?.144:walk?.137:.114,border=hero?9:5
  add(sheet(n,h+3,(u,v,i,j)=>{
    if(j>border)return wrap(tau*u,edge+(j-border)*(1-edge)/(h+3-border))
    const t=j/border
    const [x,y,z]=wrap(tau*u,edge*t,.001+.0015*soft((1-t)*4))
    return [x,y,z,j===2||j===border-1?trim:rite?skirt:top,.69+.2*sin(PI*t)]
  }),top)
  // The free edge runs down from beneath the sash. Without this line the
  // lower tunic reads as a single solid volume even in side light.
  if(!rite){
    const overlap=(u,v)=>wrap(-1.28+(1-v)*.86+.104*u,edge+(.94-edge)*v,.002+.002*sin(u*PI))
    add(sheet(hero?5:3,h,(u,v)=>{
      const [x,y,z,c,shade]=overlap(u,v)
      return [x,y,z,u<.21?trim:c,shade*(.72+.19*sin(u*PI))]
    },false),skirt)
  }
  if(rite){
    const project=(a,v)=>wrap(a,v,.003).slice(0,3)
    for(const s of [-1,1])for(const back of [0,PI]){
      for(const a of [.123,.85]){
        const seam=Array.from({length:21},(_,j)=>project(back+s*a,.117+.879*j/20))
        cord(trim,.0026,seam,hero?34:15,4)
      }
      if(priest){
        for(let j=0;j<6;j++){
          const v=.198+j*.14
          const whorl=[[.19,.052],[.51,.025],[.78,.05],[.74,-.019],[.59,-.041],[.41,-.047],
            [.29,-.025],[.34,.001],[.51,.009],[.56,-.017],[.46,-.023]]
          cord(trim,.0022,whorl.map(([a,y])=>project(back+s*a,y+v)),hero?18:10,4)
        }
      }
    }
  }
}

// A single fabric tube covers the elbow, with a free hanging cuff.
// Rig the elbow ring to a half-angle bone to retain volume on flexion.
export function sleeve({s,rite,top,trim,skirt,hue,hero}){
  const n=hero?52:15,m=hero?82:20
  const cuff=rite?-.499:-.392
  const rows=[[cuff,rite?.049:.057,rite?.051:.058],[cuff+.034,rite?.048:.057,rite?.05:.06],
    [cuff+.059,.057,.061],[cuff+.079,.061,.065],[-.294,.063,.069],
    [-.246,.061,.065],[-.194,.063,.067],[-.137,.066,.071],
    [-.078,.068,.074],[-.043,.069,.076],[-.01,.068,.075],
    [.016,.063,.069],[.037,.052,.062],[.051,.046,.049],[.058,.032,.036],[.063,.0001,.0001]]
  const g=sheet(n,m,(u,v,i,j)=>{
    const a=tau*u
    // Tight paired rows separate contrasting threads at a folded cuff,
    // while the remaining rings follow the radius of a bent elbow.
    const bandRows=[0,.002,.0025,.005,.0055,.013,.0135,.025,.0255,.035,.0355,.039,.0395,.044,.0445]
    const inset=hero?(j<bandRows.length?bandRows[j]:.0445+(.069-cuff-.0445)*(j-14)/(m-14)):(.069-cuff)*v
    const base=cuff+inset
    const [w,d]=section(rows,base)
    const k=base-cuff
    const band=1-soft((k-.043)/.018)
    const fold=sin(a*7+sin(a*4)+base*6)+.6*cos(a*11+base*9)+.27*cos(a*17-2*base)
    const gather=bell((base+.29)/.069)
    const radial=sin(119*base+s*2.4*sin(a*2)+hue)+.36*cos(156*base-a*4)
    const drape=sin(4*a+7*base+sin(a*2))*bell((base+.126)/.172)
    const gatherCuff=bell((k-.074)/.036)
    const crease=sin(85*base+5*s*cos(a)+hue)*bell((base+.173)/.1)
    const line=base+.31+.028*s*cos(a)+.016*sin(2*a+.8*hue)
    const valley=bell(line/.0117)+.75*bell((line+.043+.009*sin(a))/.011)
    const foldOver=bell((line-.019)/.018)+.68*bell((line+.026)/.014)
    const twist=sin(6*a+8*base+hue)*bell((k-.086)/.038)
    const shoulder=bell((base+.081)/.082)*sin(4*a+1.3*cos(a)+.86*sin(base*18))
    const r=soft((.047-base)/.064)*((.0024*fold+.0032*drape+.0031*crease+
      .0033*gather*radial+.0024*gatherCuff*fold+.0033*twist+.0028*shoulder+
      .0043*foldOver-.0063*valley)*(1-.8*band)+
      .0011*band*sin(262*k))
    const y=base+band*(.0017*cos(3*a)+.0011*sin(a*2)-.0025)
    const value=.99+.119*max(-2,min(.8,r/.005))-.12*gather-.21*bell((k-.052)/.007)-.093*valley
    const rank=hero&&rite&&(j===6||j===7)&&(i%4===0||i%4===1)
    const border=hero?(j===2||j===3||j===10||j===11):j===1
    const color=k<.0444?(border||rank?trim:skirt):top
    const scale=1-.042*soft((.043-base)/.133)+.079*band
    const cap=soft((base+.022)/.085)
    return [(w*scale+r)*sin(a)-s*.014*cap,y-.002*cap,
      (d*scale+r)*cos(a)-.008*gather,color,value]
  })
  const attr=g.attributes.position,index=[],weight=[]
  for(let i=0;i<attr.count;i++){
    const d=attr.getY(i)+.29,upper=soft(d/.098),lower=soft(-d/.098)
    // Set-in sleeve: keep the cap at the shoulder seam under a lifted arm.
    const cap=.54*soft((attr.getY(i)+.008)/.069)
    index.push(0,1,2,3);weight.push(upper-cap,1-upper-lower,lower,cap)
  }
  g.setAttribute('surface',new T.Float32BufferAttribute(new Float32Array(attr.count),1))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
  return g
}

// At a full bow the waistband rotates through 72 degrees. The upper skirt
// must travel with it, or the two open mesh rims separate behind the back.
// The kneeling hem and feet stay in the hip frame. On the short walking
// tunic the knees lift the front panel independently through each stride.
function joinWaist(m,walking){
  const {lower,torso}=m
  if(!lower.isLOD)return
  const bones=[lower,torso],bind=[new T.Matrix4(),new T.Matrix4()]
  if(walking)for(const s of [-1,1]){
    bones.push(m['thigh'+s])
    bind.push(new T.Matrix4().makeTranslation(-.088*s,0,0))
  }
  const rig=new T.Skeleton(bones,bind)
  for(const level of lower.levels){
    const src=level.object,g=src.geometry,attr=g.attributes.position
    if(!g.attributes.skinWeight){
      const ids=new Uint16Array(attr.count*4),weights=new Float32Array(attr.count*4)
      for(let i=0;i<attr.count;i++){
        const y=attr.getY(i)
        const f=soft((y+.107)/.172)
        ids[4*i+1]=1
        weights[4*i]=1-f;weights[4*i+1]=f
        if(walking){
          const right=soft(.5+attr.getX(i)/.256)
          const bend=(1-f)*(.33+.23*soft(attr.getZ(i)/.17))
          ids[4*i+2]=2;ids[4*i+3]=3
          weights[4*i]-=bend
          weights[4*i+2]=bend*(1-right)
          weights[4*i+3]=bend*right
        }
      }
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    }
    const mesh=new T.SkinnedMesh(g,src.material)
    mesh.bind(rig,new T.Matrix4())
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,-.25,0),.77)
    mesh.name=src.name;mesh.visible=src.visible
    mesh.castShadow=mesh.receiveShadow=true
    level.object=mesh
    lower.remove(src);lower.add(mesh)
  }
}

export function dressArms(skeleton,m,s,cloth,full,light){
  if(s<0)joinWaist(m,skeleton.parent.name==='walk'||skeleton.parent.name==='founder')
  const upper=m['upper'+s]=new T.Bone()
  const fore=m['fore'+s],middle=m['bend'+s]=new T.Bone()
  skeleton.add(upper,middle)
  const bind=new T.Matrix4().makeTranslation(0,.29,0)
  const shoulder=new T.Matrix4().makeTranslation(s*.171,.447,0)
  const rig=new T.Skeleton([upper,middle,fore,m.torso],[new T.Matrix4(),bind,bind,shoulder])
  const lod=new T.LOD()
  for(const geom of [full,light]){
    const mesh=new T.SkinnedMesh(geom,cloth)
    mesh.bind(rig,new T.Matrix4())
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.84,0),1.29)
    mesh.visible=geom===full
    mesh.castShadow=mesh.receiveShadow=true
    lod.addLevel(mesh,geom===full?0:7,.12)
  }
  lod.name='sleeve'+s
  skeleton.add(lod)
}
