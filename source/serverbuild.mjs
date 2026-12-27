import {buildSync} from 'esbuild';import fs from 'fs';
const r=buildSync({entryPoints:['server/server.src.js'],bundle:true,format:'esm',platform:'node',target:'node20',external:['ws'],loader:{'.html':'text'},write:false,charset:'utf8'});fs.mkdirSync('deploy',{recursive:true});fs.writeFileSync('deploy/server.js',r.outputFiles[0].text);console.log('server.js',r.outputFiles[0].text.length);
