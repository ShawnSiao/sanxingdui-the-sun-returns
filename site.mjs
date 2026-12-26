import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const url = 'https://shawnsiao.github.io/sanxingdui-the-sun-returns/'
const film = fs.readFileSync('dist/Sanxingdui.html', 'utf8')
assert.ok(film.includes('id="scene"') && film.includes('id="playFilm"'))
assert.ok(!/@(?:bundle|cues|textures|fieldmusic|music|shadeData|credit|css)\b|base64,@font/.test(film),
  'An embedded asset was not replaced')
const title = 'Sanxingdui · The Sun Returns'
const description = 'Follow nine egrets into an imagined Bronze Age city in Sichuan. Watch the film or explore 40 views of ancient Shu.'
const meta = `<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${url}procession.jpg">
<meta property="og:image:alt" content="A procession passes beneath woven banners on the way to the sanctuary.">
<meta name="twitter:card" content="summary_large_image">`
// Leave the single-file offline build intact. The hosted edition has a small
// landing page. Changing the view or language reuses the same asset URLs.
fs.mkdirSync('_site/assets',{recursive:true})
function save(name,ext,data){
  const hash=createHash('sha256').update(data).digest('hex').slice(0,16)
  const src=`assets/${name}.${hash}.${ext}`
  fs.writeFileSync('_site/'+src,data)
  return src
}
const parts=[],original={}
function pack(name, data){
  const json=JSON.stringify(data)
  parts.push({url:save(name,'json',json),size:Buffer.byteLength(json)})
}
let html=film.replace(/(<script id="(music|fieldmusic|shadows|maps)"[^>]*>)([^<]+)<\/script>/g,(_,tag,id,data)=>{
  original[id]=data
  if(id==='maps'){
    const maps=JSON.parse(data),surfaces={}
    for(const [name,bytes] of Object.entries(maps)){
      if(name.endsWith('k'))pack(name,{maps:{[name]:bytes}})
      else surfaces[name]=bytes
    }
    pack('surfaces',{maps:surfaces})
  }else pack(id,{[id]:data})
  return tag+'</script>'
})
const boot=fs.readFileSync('hosted.js','utf8')
html=html.replace(/<script>([\s\S]*?)<\/script>/g,(tag,js)=>{
  if(!js.includes('playFilm'))return tag
  const src=save('city','js',js)
  return `<script id="parts" type="application/json">${JSON.stringify({parts,src})}</script>\n<script>${boot}</script>`
})
const sun=film.match(/<symbol id="sun"[^>]*>([\s\S]*?)<\/symbol>/)[1]
const icon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="#956527" stroke-width="4">'+sun+'</svg>'
const preview=`<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}">
<link rel="preload" as="image" href="procession.jpg">
<style>
#loading{background:linear-gradient(#0b131751,#080f13b0),url("procession.jpg") center/cover #101b1c;gap:17px}
#loading span{font-size:clamp(14px,1.5vw,20px);text-shadow:0 1px 6px #000}
#loading::after{content:"";width:min(260px,67vw);height:2px;background:linear-gradient(to right,var(--gold) var(--done,0%),#fff4 var(--done,0%))}
</style>`
html=html.replace('</head>', meta + '\n' + preview + '\n</head>')
assert.ok(html.includes('name="twitter:card"') && html.includes('id="parts"'))
assert.ok(html.length<150000 && parts.length===7,'Check hosted payloads')
// Verify that reconstructing the packed assets preserves the offline build.
const restored={maps:{}}
for(const {url} of parts){
  const payload=JSON.parse(fs.readFileSync('_site/'+url,'utf8'))
  if(payload.maps)Object.assign(restored.maps,payload.maps)
  else Object.assign(restored,payload)
}
for(const id of ['music','fieldmusic','shadows']){
  assert.ok(restored[id] && restored[id]===original[id],id+' changed while packing')
}
const maps=JSON.parse(original.maps)
assert.ok(Object.keys(maps).length===Object.keys(restored.maps).length &&
  Object.keys(maps).every(k=>maps[k]===restored.maps[k]),'Texture mismatch')
fs.writeFileSync('_site/index.html',html)
fs.copyFileSync('docs/procession.jpg','_site/procession.jpg')
console.log('Landing page',Buffer.byteLength(html),'bytes, data packs',parts.length)
console.log('Page SHA-256',createHash('sha256').update(html).digest('hex'))
