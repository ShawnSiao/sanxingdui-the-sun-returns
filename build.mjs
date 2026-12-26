import {createHash} from 'node:crypto'
import {pack} from './materials.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
const base=path.dirname(fileURLToPath(import.meta.url))
process.chdir(base)
const cache=path.resolve(process.argv[2]||'.')
const media=path.resolve(process.argv[3]||'media')
const dest=path.resolve(process.argv[4]||'dist')
const deps=path.join(cache,'node_modules')
const require=createRequire(path.join(cache,'package.json'))
const esbuild=require('esbuild')
const read=f=>fs.readFileSync(f,'utf8')
const b64=f=>fs.readFileSync(f).toString('base64')
fs.mkdirSync(dest,{recursive:true})
const font=path.join(cache,'solar-city.woff2')
if(!fs.existsSync(font))execFileSync('python',['-m','fontTools.subset',path.join(cache,'brush.ttf'),'--text=三星堆太阳归城古蜀','--flavor=woff2','--output-file='+font],{env:{...process.env,PYTHONPATH:path.join(cache,'fonttools')}})
function shelter(){
  const bundle=esbuild.buildSync({entryPoints:['foundry.js'],write:false,bundle:true,platform:'node',format:'cjs',nodePaths:[deps]}).outputFiles[0].contents
  const signature=createHash('sha256').update(bundle).digest('hex')
  const baked=path.join(media,'foundry.json')
  if(fs.existsSync(baked)){
    const data=JSON.parse(read(baked))
    if(data.signature===signature)return data.plates
  }
  const file=path.join(media,'foundry.cjs')
  fs.writeFileSync(file,bundle)
  const plates=require(file).bake()
  fs.writeFileSync(baked,JSON.stringify({signature,plates}))
  return plates
}
const js=esbuild.buildSync({entryPoints:['main.js'],write:false,bundle:true,format:'iife',minify:true,target:'es2021',nodePaths:[deps]}).outputFiles[0].text
const credit=['three','mp4-muxer','webm-muxer'].map(n=>n+'\n'+read(path.join(deps,n,'LICENSE'))).join('\n\n')+'\nMa Shan Zheng\n'+read(path.join(cache,'OFL.txt'))
// Use the master subtitle timeline for both the film and the offline player.
const cues=read(path.join(media,'film.srt')).trim().split(/\r?\n\r?\n/).map(block=>{
  const [,line,...words]=block.split(/\r?\n/)
  const seconds=line.split(' --> ').map(t=>t.replace(',','.').split(':').reduce((v,n)=>60*v+Number(n),0))
  return [...seconds,words.join('\n')]
})
const html=read('shell.html').replace('@cues',()=>JSON.stringify(cues)).replace('@css',()=>read('style.css')).replace('base64,@font',()=> 'base64,'+b64(font)).replace('@textures',()=>pack(media)).replace('@shadeData',()=>JSON.stringify(shelter())).replace('@fieldmusic',()=>b64(path.join(media,'field.mp3'))).replace('@music',()=>b64(path.join(media,'score.mp3'))).replace('@bundle',()=>js.replaceAll('</script','<\\/script')).replace('@credit',()=>credit.replaceAll('--','—'))
fs.writeFileSync(path.join(dest,'Sanxingdui.html'),html)
console.log('offline html',html.length,'characters')
