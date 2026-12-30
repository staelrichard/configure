import {cp,mkdir,readFile,writeFile,rm} from 'node:fs/promises'
const output='android/app/src/main/assets'
await rm(output,{recursive:true,force:true})
await mkdir(output,{recursive:true})
await cp('dist',output,{recursive:true})
await rm(output+'/sw.js',{force:true})
await rm(output+'/.nojekyll',{force:true})
const html=await readFile(output+'/index.html','utf8')
const csp='<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\'; img-src \'self\' data:; connect-src \'none\'; frame-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">'
await writeFile(output+'/index.html',html.replace('<head>','<head>'+csp))
