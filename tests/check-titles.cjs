const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const root = path.dirname(__dirname)
const objects = JSON.parse(fs.readFileSync(path.join(root,'bronzes.json'),'utf8').replace(/^\uFEFF/,''))
const groups = new Set()
for(const row of objects){
  for(const key of ['id','point','title','role','zh','meaning']) assert(row[key] && row[key].trim() === row[key], row.id)
  assert(/^[tl][lr]$/.test(row.corner))
  assert(!groups.has(row.point));groups.add(row.point)
}
function timeline(key,run){
  const times = objects.map(o=>key==='reel'?o.reel:[o.start,o.end]).filter(Boolean).sort((a,b)=>a[0]-b[0])
  let t=0
  for(const [a,b] of times){
    assert(a>=t && b>a && b<=run)
    assert(b-a>=2)
    t=b
  }
  console.log(key,times.length,'annotations')
}
timeline('film',128)
timeline('reel',90)
assert.equal(new Set(objects.map(o=>o.id)).size,objects.length)
