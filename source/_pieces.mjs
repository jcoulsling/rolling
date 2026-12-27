// every cut piece of the long roads, rolled by the test bot with every character
import esbuild from 'esbuild';
await esbuild.build({stdin:{contents:"export {buildStage,babyStage,STAGES} from './src/levels.js';export {Sim,bot,puffBot} from './src/core.js';export {CAMP,cut} from './src/campaign.js';",resolveDir:'.'},bundle:true,format:'esm',platform:'node',outfile:'/tmp/pc.mjs',logLevel:'error'});
const M=await import('/tmp/pc.mjs?'+Date.now());
const chars=(process.env.CH||'cpgfhw'), only=process.argv[2];
let bad=0; const par={};
for(const q of M.CAMP){ if(q.road===undefined||q.whole||only&&!q.id.startsWith(only))continue; const row=[];
  for(const ch of chars){ const tr=M.cut(ch==='g'?M.babyStage(q.road):M.buildStage(q.road,ch==='p'),q.piece,q.of);
    const S=new M.Sim(tr,{frog:ch==='f',arms:'hw'.includes(ch),puff:ch==='p',baby:ch==='g',lv:{}}); S.reset(true); if(q.piece){ S.cpi=0; S.reset(); S.maxProg=tr.piece.from; }
    const mem={}, b=ch==='p'?M.puffBot:M.bot; let t=0,falls=0; while(!S.done&&t<240){ if(S.dead){S.__w=(S.__w||0)+1/120;S.step(1/120,{x:0,y:0});if(S.__w>1.05){S.reset();S.__w=0}}else S.step(1/120,ch==='g'?{slash:Math.round(t*120)%60===0?{x:0,y:1}:null}:b(S,mem)); t+=1/120; for(const e of S.ev){ if(e.t==='fail'||e.t==='fall')falls++; } S.ev.length=0; }
    row.push(ch+':'+(S.done?t.toFixed(0):'STUCK@'+(S.maxProg|0))+(falls?'/'+falls:'')); if(!S.done)bad++; if(ch==='c')par[q.id]=t; }
  console.log(q.id,q.n,(q.par),row.join(' ')); }
console.log('stuck',bad, JSON.stringify(Object.fromEntries(Object.entries(par).map(([k,v])=>[k,Math.round(v*1.05)]))));
