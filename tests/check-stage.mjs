import esbuild from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const home=path.dirname(fileURLToPath(import.meta.url))
const src=path.dirname(home)
await esbuild.build({stdin:{contents:fs.readFileSync(path.join(home,'stage-points.js'),'utf8'),resolveDir:src},bundle:true,platform:'node',format:'cjs',nodePaths:[path.join(src,'node_modules')],outfile:path.join(home,'scan.cjs'),plugins:[{name:'stage',setup(b){
 b.onLoad({filter:/world\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('function procession(','export function procession(').replace('neighbours(scene,cohorts,U)','globalThis.crowds=cohorts.flat()')}))
 b.onLoad({filter:/land\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace(/  grove\(root,M,r,U.clock\)\(near.filter\(clearPlot\),trees.filter\(clearPlot\)\)/,'  globalThis.treeRoots=[...near,...trees].filter(clearPlot)').replace('  bankPlanting(root,M,ground)','')}))
}}]})

await import('./scan.cjs')
