import {buildSync} from 'esbuild';import fs from 'fs';
const r=buildSync({entryPoints:['src/game.js'],bundle:true,loader:{'.mp3':'base64'},minify:true,format:'iife',write:false,target:'es2020'});const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
// ui.css is inlined, and url(ui/x) inside it becomes a data URI
const T={webp:'image/webp',woff2:'font/woff2'};let css=fs.readFileSync('src/ui.css','utf8').replace(/url\((ui\/[\w.-]+)\)/g,(m,f)=>`url(data:${T[f.split('.').pop()]};base64,${fs.readFileSync('src/'+f).toString('base64')})`);
const OUT=process.env.OUT||'chongqing-roll.html';fs.writeFileSync(OUT,fs.readFileSync('src/index.html','utf8').replace('/*CSS*/',()=>css).replace('/*JS*/',()=>js));console.log((fs.statSync(OUT).size/1024|0)+' KB, UI '+(css.length/1024|0)+' KB');
