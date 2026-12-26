import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'

// Bundle the JSON imports exactly as in the player, without creating a test build on disk.
const source=buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './flight.js'
    export {makeStatue} from './statue.js'
    export {makeMask} from './mask.js'
    export {PerspectiveCamera,Box3,Vector3} from 'three'
  `},
  bundle:true,platform:'node',format:'esm',write:false
}).outputFiles[0].contents
const {flight,eyeIn,eyeOut,streetIn,streetOut,gripIn,gripCut,
  makeStatue,makeMask,PerspectiveCamera,Box3,Vector3}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))

const v=(...p)=>new Vector3(...p)
const camera=new PerspectiveCamera(45,16/9,.028,4800)
function view(shot,t){
  const {pos,aim,fov,focus=pos.distanceTo(aim),span,roll=0,dof=0,ev=1}=shot
  assert.ok([...pos,...aim,fov,focus,span,roll,dof,ev].every(Number.isFinite),`Non-finite camera at ${t}s`)
  assert.ok(pos.distanceTo(aim)>.01 && fov>0 && fov<180 && focus>0 && span>0,`Invalid camera at ${t}s`)
  camera.near=Math.max(.028,Math.min(2,focus*.005))
  camera.position.copy(shot.pos)
  camera.lookAt(shot.aim)
  camera.rotateZ(roll)
  camera.fov=fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  assert.ok(camera.projectionMatrix.elements.every(Number.isFinite) &&
    camera.matrixWorld.elements.every(Number.isFinite),`Invalid view matrix at ${t}s`)
}
function framed(point,t,label){
  const p=point.clone().project(camera)
  assert.ok(Math.abs(p.x)<.92 && Math.abs(p.y)<.82 && Math.abs(p.z)<1,
    `${label} outside safe area at ${t}s: ${p.toArray()}`)
  return p
}

// Place just the two sculptures with their stage transforms from world.js.
// Measure real landmarks so changes to the models affect the framing check.
const statue=makeStatue({})
statue.position.set(3.1,2.4,5.6)
statue.rotation.y=-.35
statue.scale.setScalar(2.62/3)
const fists=statue.userData.grips.map(p=>statue.localToWorld(v(...p)))
const mask=makeMask({})
mask.position.set(0,5.55,-1.66)
mask.scale.setScalar(.345)
mask.updateMatrixWorld()
const eyes=[new Box3(),new Box3()]
for(const part of mask.children)if(part.name==='柱目'){
  const box=new Box3().setFromObject(part,true)
  eyes[box.getCenter(v()).x>0?1:0].union(box)
}

assert.equal(fists.length,2)
assert.ok(eyes.every(box=>!box.isEmpty()),'Missing mask pupil geometry')
const pupils=eyes.map(box=>box.getCenter(v()))
const fps=24
assert.deepEqual([eyeIn,eyeOut,streetIn,streetOut,gripIn,gripCut].map(t=>t*fps),
  [63,144,1071,1125,1962,2004],'Cuts must remain on the specified soundtrack frames')

for(let frame=0;frame<=128*fps;frame++){
  const t=frame/fps,wide=flight(t,true),shot=flight(t)
  view(wide,t)
  assert.ok(!wide.emptyHands,`Wide view inherited the alternate pose at ${t}s`)
  view(shot,t)
  assert.equal(!!shot.emptyHands,t>=gripCut&&t<86,`Wrong tusk state at ${t}s`)
  if(t>=eyeIn&&t<eyeOut){
    const [near,far]=pupils.map(p=>framed(p,t,'Pupil'))
    assert.ok(far.x-near.x>.31 && Math.abs(near.x)<.4,`Mask too small or off axis at ${t}s`)
    assert.ok(Math.abs(shot.focus-shot.pos.distanceTo(pupils[0]))<.17,`Pupil out of focus at ${t}s`)
  }
  if(t>=streetIn&&t<streetOut){
    // Representative heights on the retreating front row and the second
    // standard. Use the centre of the moving files as the opposite edge.
    const row=framed(v(-3.7,1.47,28),t,'Front row')
    const lane=framed(v(0,1.47,18.6+56-t),t,'Procession')
    const flag=framed(v(-3.9,3.3,19.1+5.24),t,'Standard')
    assert.ok(lane.x-row.x>.39 && flag.y>row.y+.24,`Street composition lost at ${t}s`)
    if(t<streetIn+.85){
      const spectator=v(-3.5,1.47,33)
      framed(spectator,t,'First bystander')
      assert.ok(Math.abs(shot.focus-shot.pos.distanceTo(spectator))<1,`Missed near focus at ${t}s`)
    }
  }
  if(t>=gripIn&&t<86){
    const [upper,lower]=fists.map(p=>framed(p,t,'Fist opening'))
    assert.ok(upper.y-lower.y>.42 && lower.x-upper.x>.1,`Fists overlap or too small at ${t}s`)
    assert.ok(fists.every(p=>Math.abs(shot.pos.distanceTo(p)-shot.focus)<.23),
      `Focus lost between hands at ${t}s`)
  }
}
const rack=flight(streetOut-1/fps).focus-flight(streetIn).focus
assert.ok(rack>3,'Street focus should pass from the near row to the next standard')
for(const t of [eyeOut,streetOut,86]){
  assert.deepEqual(flight(t),flight(t,true),`Insert did not return to the main camera at ${t}s`)
}

// Compare the actual adjacent film frames. A subpixel difference is acceptable.
const before=flight(gripCut-1/fps),after=flight(gripCut)
assert.ok(!before.emptyHands&&after.emptyHands,'Missing alternate grip on the cut')
assert.ok(before.pos.distanceTo(after.pos)<.001 && before.aim.distanceTo(after.aim)<.001 &&
  Math.abs(before.focus-after.focus)<.001,'Camera or focus jumped on the match cut')
view(before,gripCut-1/fps)
const previous=fists.map(p=>p.clone().project(camera))
view(after,gripCut)
const drift=Math.max(...fists.map((p,i)=>{
  const delta=p.clone().project(camera).sub(previous[i])
  return Math.hypot(delta.x*1920,delta.y*1080)
}))
assert.ok(drift<.5,`Fists jumped by ${drift} pixels at UHD resolution`)
console.log(`Flight OK: ${128*fps+1} samples per camera mode, grip cut drift ${drift.toFixed(3)} px`)
