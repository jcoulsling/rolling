// strips of every boss: node _beast.mjs [html]  ->  /tmp/be_<n>_<k>.jpg
import { chromium } from 'playwright'; import fs from 'fs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:360}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+(process.argv[2]||'/tmp/t.html')+'?shot'); await p.waitForFunction('window.G&&window.G.ready',null,{timeout:300000});
const only=process.argv[3]&&process.argv[3].split(',').map(Number);
const ids=await p.evaluate(()=>{const G=window.G;G.save.told=1;return G.CAMP.map((q,i)=>[q,i]).filter(([q])=>q.boss||/^The (King Salmon|Gorge Dragon|Ice Dragon)$/.test(q.n)).map(q=>q[1])});let n=0;
for(const c of ids){const me=n++;if(only&&!only.includes(me))continue;await p.evaluate(c=>{const G=window.G;G.menu();G.playC(c)},c);await p.waitForFunction("document.body.dataset.scr===''&&window.G.run&&!window.G.run.over&&window.G.W.boss",null,{timeout:300000});
 const out=await p.evaluate(()=>{const G=window.G,S=G.W.sim,m={},B=G.W.boss,o=[],{cam,THREE}=G.lab;let w=0;const go=t=>{for(let k=0;k<t*30;k++){for(let j=0;j<4;j++){if(S.dead){w+=1/120;S.step(1/120,{x:0,y:0});if(w>1.05){S.reset();w=0}}else S.step(1/120,G.bot(S,m));}G.frame(1/30);}},
  shot=()=>{const q=B.body.position.clone(),P=cam.position.clone(),d=P.clone().sub(q);const l=d.length();cam.position.copy(q).addScaledVector(d.normalize(),Math.min(l,15));cam.position.addScaledVector(S.up,1);cam.fov=40;cam.clearViewOffset();cam.lookAt(q.clone().addScaledVector(S.up,1.6));cam.updateProjectionMatrix();G.draw();o.push(document.querySelector('canvas').toDataURL('image/jpeg',.85));};
  B.hp=B.max=99;go(1);shot();go(1.6);shot();go(.25);shot();
  const wait=(f)=>{for(let k=0;k<150&&!f();k++)go(1/30)};wait(()=>B.drops.length===0);const at0=()=>B.at;wait(()=>B.at>.4&&B.at<.5);shot();wait(()=>B.at>.6||!B.at);shot();go(1);B.hurt();go(.1);shot();go(1);B.hp=0;go(.4);shot();go(.5);shot();return o});
 out.forEach((d,k)=>fs.writeFileSync(`/tmp/be_${me}_${k}.jpg`,Buffer.from(d.split(',')[1],'base64')));}
console.log(n);await b.close();
