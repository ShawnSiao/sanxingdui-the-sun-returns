// CC0 texture sets and outdoor light probes from Poly Haven. Only the build step uses the network.
import path from 'node:path'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const materials=["rough_wood","clay_plaster","excavated_soil_wall","thatch_roof_angled","reed_roof_03","rock_face","dirt_floor","sparse_grass","rough_linen","rust_coarse_01","aerial_grass_rock"]
const sky=['qwantani_morning_puresky_2k','qwantani_dusk_2_puresky_2k','kloofendal_misty_morning_1k']
export function pack(media){
  const folder=path.join(media,'pbr')
  fs.mkdirSync(folder,{recursive:true})
  const result={}
  function local(remote){
    const dest=path.join(folder,path.basename(remote))
    if(!fs.existsSync(dest))execFileSync(process.platform==='win32'?'curl.exe':'curl',['-fsSL','--retry','2','-o',dest,'https://dl.polyhaven.org/file/ph-assets/'+remote])
    return dest
  }
  for(const name of materials){
    for(const map of ['diff','nor_gl','arm']){
      const f=name+'_'+map+'_1k.jpg'
      const src=local('Textures/jpg/1k/'+name+'/'+f)
      const dest=path.join(folder,f.replace('.jpg','.webp'))
      if(!fs.existsSync(dest)){
        const size=map==='arm'?512:1024
        execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',src,'-vf','scale='+size+':'+size+':flags=lanczos','-c:v','libwebp','-q:v',map==='diff'?'88':'81',dest])
      }
      result[name+'_'+map]=fs.readFileSync(dest).toString('base64')
    }
  }
  for(const name of sky)result[name]=fs.readFileSync(local('HDRIs/hdr/'+name.slice(-2)+'/'+name+'.hdr')).toString('base64')
  return JSON.stringify(result)
}
