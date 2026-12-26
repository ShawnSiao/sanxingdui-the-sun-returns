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
const html = film.replace('</head>', meta + '\n</head>')
assert.ok(html.includes('name="twitter:card"'))
fs.mkdirSync('_site', {recursive:true})
fs.writeFileSync('_site/index.html', html)
fs.copyFileSync('docs/procession.jpg','_site/procession.jpg')
console.log('Page SHA-256', createHash('sha256').update(html).digest('hex'))
