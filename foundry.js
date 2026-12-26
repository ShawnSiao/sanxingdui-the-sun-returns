import {MeshBasicMaterial} from 'three'
import {combine} from './metal.js'
import {makeMask} from './mask.js'
import {makeStatue} from './statue.js'
import {makeTree} from './tree.js'

// Build-time vertex AO. Preserve the exact order of the non-indexed material
// batches, including their split edges. Weld samples only within a normal fan.
function samples(group){
  let count=0
  for(const m of group.children)count+=m.geometry.attributes.position.count
  const index=new Uint32Array(count), keys=new Map(), xyz=[],normal=[]
  let offset=0
  for(const m of group.children){
    const p=m.geometry.attributes.position.array,n=m.geometry.attributes.normal.array
    for(let j=0;j<p.length;j+=3){
      const key=Math.round(p[j]*1e6)+','+Math.round(p[j+1]*1e6)+','+Math.round(p[j+2]*1e6)+','+
        Math.round(n[j]*1e3)+','+Math.round(n[j+1]*1e3)+','+Math.round(n[j+2]*1e3)
      let id=keys.get(key)
      if(id===undefined){
        id=xyz.length/3
        keys.set(key,id)
        xyz.push(p[j],p[j+1],p[j+2])
        normal.push(n[j],n[j+1],n[j+2])
      }
      index[offset++]=id
    }
  }
  return {p:new Float32Array(xyz),n:new Float32Array(normal),index}
}

// Orthographic projection with one ray through each sample, rather than a
// fixed pixel grid. The grid just indexes these rays. Exact barycentric
// depth along each one retains relief finer than a shadow-map texel.
function visibility({p,n,index},meters){
  const N=p.length/3, side=384
  const x=new Float64Array(N),y=new Float64Array(N),z=new Float64Array(N)
  const next=new Int32Array(N),heads=new Int32Array(side*side)
  const positive=new Float32Array(N),negative=new Float32Array(N)
  const front=new Float32Array(N),back=new Float32Array(N),weight=new Float32Array(N)
  const frontHits=new Float32Array(N),backHits=new Float32Array(N)
  const pad=.00011/meters,skin=.0038/meters
  // Cycle through incident faces to integrate AO over a small footprint.
  // This limits the influence of an engraving narrower than the triangles
  // of the underlying plate. Sample points remain exactly on that plate.
  const ring=new Int32Array(index.length),corner=new Int32Array(N).fill(-1)
  for(let j=0;j<index.length;j++){
    const i=index[j]
    if(corner[i]===-1){corner[i]=j;ring[j]=j}
    else{ring[j]=ring[corner[i]];ring[corner[i]]=j}
  }
  const Xray=new Float64Array(N),Yray=new Float64Array(N),Zray=new Float64Array(N)
  const axes=96
  for(let k=0;k<axes;k++){
    // Antipodal Fibonacci directions, evaluated in pairs.
    const dz=(k+.5)/axes,a=(k+.317)*2.399963229728653
    const c=Math.cos(a),s=Math.sin(a),r=Math.sqrt(1-dz*dz)
    const dx=c*r,dy=s*r
    let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity
    for(let i=0,j=0;i<N;i++,j+=3){
      const u=-s*p[j]+c*p[j+1],v=-dz*(c*p[j]+s*p[j+1])+r*p[j+2]
      x[i]=u;y[i]=v;z[i]=dx*p[j]+dy*p[j+1]+dz*p[j+2]
      xmin=Math.min(u,xmin);xmax=Math.max(u,xmax)
      ymin=Math.min(v,ymin);ymax=Math.max(v,ymax)
    }
    const sx=(side-.001)/(xmax-xmin),sy=(side-.001)/(ymax-ymin)
    for(let i=0;i<N;i++){
      x[i]=(x[i]-xmin)*sx;y[i]=(y[i]-ymin)*sy
    }
    heads.fill(-1)
    const d=k%5===0?0:.1+.38*((k*.754877666)%1)
    const u=d*((k*.569840296)%1),v=d-u
    for(let i=0;i<N;i++){
      const j=corner[i],f=j-j%3
      const a=index[f+(j+1)%3],b=index[f+(j+2)%3]
      if(d)corner[i]=ring[j]
      Xray[i]=x[i]*(1-d)+u*x[a]+v*x[b]
      Yray[i]=y[i]*(1-d)+u*y[a]+v*y[b]
      Zray[i]=z[i]*(1-d)+u*z[a]+v*z[b]
      const bin=(Xray[i]|0)+side*(Yray[i]|0)
      next[i]=heads[bin];heads[bin]=i
    }
    positive.fill(Infinity)
    negative.fill(Infinity)
    for(let f=0;f<index.length;f+=3){
      const A=index[f],B=index[f+1],C=index[f+2]
      const X=x[A],Y=y[A],Z=z[A]
      const ux=x[B]-X,uy=y[B]-Y,vx=x[C]-X,vy=y[C]-Y
      const det=ux*vy-uy*vx
      if(Math.abs(det)<1e-11)continue
      const ix=vy/det,iy=-vx/det,jx=-uy/det,jy=ux/det
      const uZ=z[B]-Z,vZ=z[C]-Z
      const nx=n[3*A]+n[3*B]+n[3*C],ny=n[3*A+1]+n[3*B+1]+n[3*C+1],nz=n[3*A+2]+n[3*B+2]+n[3*C+2]
      const left=Math.min(X,x[B],x[C])|0,right=Math.max(X,x[B],x[C])|0
      const low=Math.min(Y,y[B],y[C])|0,high=Math.max(Y,y[B],y[C])|0
      for(let row=low;row<=high;row++){
        for(let bin=row*side+left,end=row*side+right;bin<=end;bin++){
          for(let i=heads[bin];i!==-1;i=next[i]){
            if(i===A||i===B||i===C)continue
            const px=Xray[i]-X,py=Yray[i]-Y,u=ix*px+iy*py
            if(u< -1e-8||u>1.00000001)continue
            const v=jx*px+jy*py
            if(v< -1e-8||u+v>1.00000001)continue
            const depth=Z+u*uZ+v*vZ-Zray[i]
            // Parallel layers of the same casting often intersect at their
            // feathered ends. Exclude almost coplanar support triangles.
            if(Math.abs(depth)<skin){
              const j=3*i
              if(nx*n[j]+ny*n[j+1]+nz*n[j+2]>1.77+1.2*Math.abs(depth)/skin)continue
            }
            if(depth>pad&&depth<positive[i])positive[i]=depth
            if(depth< -pad&&-depth<negative[i])negative[i]=-depth
          }
        }
      }
    }
    for(let i=0,j=0;i<N;i++,j+=3){
      const dot=dx*n[j]+dy*n[j+1]+dz*n[j+2],w=Math.abs(dot)
      const near=dot>=0?positive[i]:negative[i],far=dot>=0?negative[i]:positive[i]
      weight[i]+=w
      if(near!==Infinity){
        frontHits[i]+=w
        front[i]+=w*falloff(near*meters)
      }
      if(far!==Infinity){
        backHits[i]+=w
        back[i]+=w*falloff(far*meters)
      }
    }
  }
  const ao=new Float32Array(N),exposure=new Float32Array(N)
  for(let i=0;i<N;i++){
    // Some castings have inward-wound islands. Compare sky visibility on
    // both sides before using the short-range attenuation on the lit side.
    const w=weight[i]||1
    const t=Math.min(1,Math.max(0,((frontHits[i]-backHits[i])/w-.18)/.44))
    ao[i]=(front[i]+(back[i]-front[i])*t*t*(3-2*t))/w
    exposure[i]=Math.max(0,1-Math.min(frontHits[i],backHits[i])/w)
  }
  return {ao,exposure}
}

// Physical distances, in metres: engraving, adjacent forms and broad recess.
function falloff(d){
  const d2=d*d
  return .58/(1+d2/.0016)+.33/(1+d2/.0324)+.09/(1+d2/.2304)
}

// Screen-space filtering would bleed across silhouettes. Average a small
// fraction of the one-ring neighbours, keeping creases and narrow cuts.
function finish({p,n,index},{ao,exposure},meters){
  const sum=new Float32Array(ao.length),weights=new Float32Array(ao.length)
  const k=(meters/.008)**2
  // Raised ornaments overlap their support. A vertex completely buried
  // inside a narrow band should not blacken a whole panel of the robe.
  // Propagate shade a few edges inwards from the exposed support.
  for(let pass=0;pass<4;pass++){
    for(let f=0;f<index.length;f+=3){
      for(let j=0;j<3;j++){
        let a=index[f+j],b=index[f+(j+1)%3]
        if(exposure[a]>exposure[b]){const c=a;a=b;b=c}
        if(exposure[a]>.082||exposure[b]<=.082)continue
        const u=3*a,v=3*b
        const r=(p[u]-p[v])**2+(p[u+1]-p[v+1])**2+(p[u+2]-p[v+2])**2
        const d=Math.max(0,n[u]*n[v]+n[u+1]*n[v+1]+n[u+2]*n[v+2])
        const w=(.05+d*d)/(1+k*r)
        sum[a]+=w*ao[b];weights[a]+=w
      }
    }
    for(let j=0;j<ao.length;j++)if(weights[j]>0){
      const alpha=Math.min(1,.089+exposure[j]*.911/.082)
      ao[j]=alpha*ao[j]+(1-alpha)*sum[j]/weights[j]
      exposure[j]=.1
    }
    weights.fill(0)
    sum.fill(0)
  }
  // A small decorative line can share a vertex with a long triangle in
  // the apron. Filter the smooth, widely spaced support more than the
  // densely sampled cast decoration itself.
  const coarse=new Float32Array(ao.length)
  for(let f=0;f<index.length;f+=3){
    for(let j=0;j<3;j++){
      const a=index[f+j],b=index[f+(j+1)%3],u=3*a,v=3*b
      const r=(p[u]-p[v])**2+(p[u+1]-p[v+1])**2+(p[u+2]-p[v+2])**2
      const fraction=Math.min(1,(r*meters*meters-.0009)/.0135)
      if(fraction>coarse[a])coarse[a]=fraction
      if(fraction>coarse[b])coarse[b]=fraction
    }
  }
  for(let f=0;f<index.length;f+=3){
    for(let j=0;j<3;j++){
      const a=index[f+j],b=index[f+(j+1)%3],u=3*a,v=3*b
      const dot=n[u]*n[v]+n[u+1]*n[v+1]+n[u+2]*n[v+2]
      if(dot<.7)continue
      const r=(p[u]-p[v])**2+(p[u+1]-p[v+1])**2+(p[u+2]-p[v+2])**2
      const q=1+10*Math.min(coarse[a],coarse[b])
      const w=dot**3/(1+(k*r+30*(ao[a]-ao[b])**2)/q)
      sum[a]+=w*ao[b];weights[a]+=w
      sum[b]+=w*ao[a];weights[b]+=w
    }
  }
  const packed=Buffer.alloc(index.length)
  for(let j=0;j<ao.length;j++){
    const value=ao[j]+(.35+.48*coarse[j])*(sum[j]-weights[j]*ao[j])/(1+weights[j])
    ao[j]=Math.round(255*Math.max(0,Math.min(1,value)))
  }
  for(let j=0;j<index.length;j++)packed[j]=ao[index[j]]
  return packed.toString('base64')
}

export function bake(){
  const M={}
  for(const name of ['bronze','lip','jade','dark'])M[name]=new MeshBasicMaterial({name})
  const encode=(make,meters)=>{
    const mesh=samples(combine(make(M)))
    return finish(mesh,visibility(mesh,meters),meters)
  }
  return {mask:encode(makeMask,.345),statue:encode(makeStatue,2.62/3),tree:encode(makeTree,.99)}
}
