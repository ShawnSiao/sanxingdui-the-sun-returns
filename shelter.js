import * as T from 'three'

// Bake exposure into each architectural prototype once. A fine occupancy
// volume records the actual staves, overhangs and braces. Two coarser levels
// catch neighbouring beams and roof slopes. Only RGB8 colours reach the GPU.
const tinted=new WeakMap()
function tint(base){
  if(tinted.has(base))return tinted.get(base)
  const m=base.clone()
  m.vertexColors=true
  m.onBeforeCompile=base.onBeforeCompile
  m.customProgramCacheKey=base.customProgramCacheKey.bind(base)
  tinted.set(base,m)
  return m
}
const {abs,ceil,max,min,floor}=Math

function grid(w,h,d){
  return {w,h,d,layer:w*h,occupied:new Uint8Array(w*h*d)}
}
function coarsen(vol){
  const {w,h,d,layer,occupied}=vol
  const next=grid(w>>1,h>>1,d>>1)
  let i=0
  for(let z=0;z<d;z+=2)for(let y=0;y<h;y+=2){
    let b=z*layer+y*w
    for(let x=0;x<w;x+=2){
      const j=b+x,k=j+layer
      next.occupied[i++]=occupied[j]|occupied[j+1]|occupied[j+w]|occupied[j+w+1]|
        occupied[k]|occupied[k+1]|occupied[k+w]|occupied[k+w+1]
    }
  }
  return next
}

// Sample a triangular surface with spacing bounded in grid units. Edges
// shorter than a cell need only their end points.
function mark(vol,geom,scale,ox,oy,oz){
  const {occupied:v,w,layer:s}=vol,p=geom.attributes.position.array,idx=geom.index.array
  for(let m=0;m<idx.length;m+=3){
    const i=idx[m]*3,j=idx[m+1]*3,k=idx[m+2]*3
    const x=p[i]*scale+ox,y=p[i+1]*scale+oy,z=p[i+2]*scale+oz
    const a=(p[j]-p[i])*scale,b=(p[j+1]-p[i+1])*scale,c=(p[j+2]-p[i+2])*scale
    const d=(p[k]-p[i])*scale,e=(p[k+1]-p[i+1])*scale,f=(p[k+2]-p[i+2])*scale
    const u=max(abs(a),abs(b),abs(c),abs(d),abs(e),abs(f)),span=max(abs(d-a),abs(e-b),abs(f-c))
    v[(x|0)+(y|0)*w+(z|0)*s]=1
    const steps=max(1,ceil(u*1.12))
    for(let t=1;t<=steps;t++){
      const q=t/steps,n=max(1,ceil(span*q*1.12))
      const X=x+a*q,Y=y+b*q,Z=z+c*q
      for(let r=0;r<=n;r++){
        const l=q*r/n
        v[((X+(d-a)*l)|0)+((Y+(e-b)*l)|0)*w+((Z+(f-c)*l)|0)*s]=1
      }
    }
  }
}
function occlusion(grid,x,y,z){
  const {w,layer:s,occupied:v}=grid
  const i=(x|0)+(y|0)*w+(z|0)*s,j=i+s
  const a=x-(x|0),b=y-(y|0),c=z-(z|0)
  return (1-c)*((1-b)*((1-a)*v[i]+a*v[i+1])+b*((1-a)*v[i+w]+a*v[i+w+1]))+
    c*((1-b)*((1-a)*v[j]+a*v[j+1])+b*((1-a)*v[j+w]+a*v[j+w+1]))
}

export function shelter(group,cell){
  const bounds=new T.Box3()
  for(const mesh of group.children){
    const g=mesh.geometry
    if(!g.boundingBox)g.computeBoundingBox()
    bounds.union(g.boundingBox)
  }
  const a=bounds.min,b=bounds.max,scale=1/cell
  const ox=12-a.x*scale,oy=12-a.y*scale,oz=12-a.z*scale
  const extent=d=>24+4*ceil(d*scale*.25)
  const near=grid(extent(b.x-a.x),extent(b.y-a.y),extent(b.z-a.z))
  for(const mesh of group.children)mark(near,mesh.geometry,scale,ox,oy,oz)
  const mid=coarsen(near),far=coarsen(mid)
  for(const mesh of group.children){
    const g=mesh.geometry,p=g.attributes.position.array,n=g.attributes.normal.array
    const rgb=new Uint8Array(p.length)
    const reed=['rush','thatch'].includes(mesh.material.name)
    const earth=['plaster','clay'].includes(mesh.material.name)
    for(let i=0;i<p.length;i+=3){
      const x=p[i]*scale+ox,y=p[i+1]*scale+oy,z=p[i+2]*scale+oz
      // Straw panels are double sided and mirror at the ridge. Gather
      // sky on the upper face, independently of the winding of the panel.
      const side=reed&&n[i+1]<-.24?-1:1
      const nx=n[i]*side,ny=n[i+1]*side,nz=n[i+2]*side
      const X=1.39*nx-.5,Y=1.39*ny-.5,Z=1.39*nz-.5
      const contact=occlusion(near,x+X,y+Y,z+Z)
      const shelter=occlusion(mid,x*.5+X,y*.5+Y+.31,z*.5+Z)
      const sky=occlusion(far,x*.25+nx*.67-.5,y*.25+ny*.26+1.21,z*.25+nz*.67-.5)
      const fade=1-min(.71,contact*.31+shelter*.226+sky*.248)
      const soil=max(0,1-p[i+1]*2.63)
      const tone=(1-.34*soil)*fade
      rgb[i]=255*tone
      rgb[i+1]=255*tone*(1-(earth?.048:.022)*contact)
      rgb[i+2]=255*tone*(1-(reed?.128:.061)*contact)
    }
    mesh.material=tint(mesh.material)
    g.setAttribute('color',new T.BufferAttribute(rgb,3,true))
  }
  return group
}
