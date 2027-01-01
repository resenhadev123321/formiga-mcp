import sharp from 'sharp'
import fs from 'node:fs'
fs.mkdirSync('build',{recursive:true})
for(const name of ['space-grotesk','jetbrains-mono']){
 const root='node_modules/@fontsource-variable/'+name+'/'
 fs.copyFileSync(root+'files/'+name+'-latin-wght-normal.woff2','public/'+name+'.woff2')
 fs.copyFileSync(root+'LICENSE','public/'+name+'.LICENSE')
}
fs.copyFileSync('node_modules/lucide/dist/umd/lucide.min.js','public/icons.js')
fs.copyFileSync('node_modules/lucide/LICENSE','public/icons.LICENSE')
const logo=sharp('public/logo.webp')
await logo.clone().resize(512).png().toFile('build/icon.png')
const png=await logo.clone().resize(256).png().toBuffer()
const header=Buffer.from('00000100010000000000010020000000000016000000','hex')
header.writeUInt32LE(png.length,14)
fs.writeFileSync('build/icon.ico',Buffer.concat([header,png]))
