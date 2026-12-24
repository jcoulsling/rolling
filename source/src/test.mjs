import {buildStage,STAGES,Endless} from './levels.js';import {Sim,chamBot as cb,puffBot} from './core.js';
const only=process.argv[2],PF=process.argv[3]=='p',bot=PF?puffBot:cb;
for(let k=0;k<STAGES.length;k++){ if(only&&only!=k+1&&only!='e')continue; if(only=='e')break;
 const t=buildStage(k,PF);const L=t.lanes[0];let warn=[];
 for(let i=0;i<L.length;i+=2)for(let j=i+40;j<L.length;j+=2){const d=L[i].p,e=L[j].p;const h=Math.hypot(d.x-e.x,d.z-e.z);if(h<(L[i].w+L[j].w)/2+1&&Math.abs(d.y-e.y)<6.5&&!L[i].air&&!L[j].air)warn.push([i,j,(d.y-e.y).toFixed(1)]);}
 const sim=new Sim(t),mem={};let falls=[];let T=0;const vis=[];const ev={};
 while(T<400&&!sim.done){const inp=bot(sim,mem);sim.step(1/120,inp);T+=1/120;const q=sim.idx/10|0;vis[q]=(vis[q]||0)+1;
  for(const e of sim.ev){ev[e.t]=(ev[e.t]||0)+1;if(e.t=='fail'){falls.push([sim.cpi,sim.idx,e.d,L[sim.idx]?.surf,+T.toFixed(0)]);}}sim.ev=[];
  if(sim.dead){sim.reset();mem.last=null;mem.pop=0;if(falls.length>12)break;}}
 const c={};falls.forEach(f=>{c['cp'+f[0]+' i'+f[1]+' '+f[2]+' s'+f[3]]=(c['cp'+f[0]+' i'+f[1]+' '+f[2]+' s'+f[3]]||0)+1});
 console.log('slow',vis.map((v,i)=>[i*10,(v/120).toFixed(0)]).filter(v=>v[1]>4).join(' '));console.log(k+1,STAGES[k].id,'len',L[L.length-1].s.toFixed(0),'n',L.length,'cps',t.cps.map(c=>c.i).join(),'y',t.minY.toFixed(0),sim.done?'DONE '+T.toFixed(1):'STUCK at '+sim.idx+' p'+sim.p.toArray().map(v=>v.toFixed(0)),JSON.stringify(c),'overlaps',warn.length,warn.filter((w,i)=>i%Math.ceil(warn.length/6)==0).join(' | '),'items',t.items.length,'ob',JSON.stringify(Object.fromEntries(['crash','duck','jump','brake'].map(k=>[k,ev[k]||0]))),'rows',t.rows.length,'got',t.items.filter(i=>i.got).length);
}
if(!only||only=='e'){const agg={};let D=[];for(let s=1;s<=30;s++){const e=new Endless(s,PF);const kinds=[];while(kinds.length<4)kinds.push([e.next(),e.t.L.length]);const sim=new Sim(e.t,{runner:true}),mem={};let T=0;while(T<120&&!sim.dead){sim.target=Math.min(38,22+T*.16);const L=e.t.L;if(L.length-sim.idx<420){kinds.push([e.next(),L.length]);e.t.prune(e.n-9);}const inp=bot(sim,mem);sim.step(1/120,inp);T+=1/120;sim.ev=[]}
 const kd=kinds.find(k=>k[1]>=sim.idx)||['?'];D.push(sim.maxProg|0);if(!sim.dead&&sim.maxProg<3000)console.log('stall seed',s,kd[0],sim.idx,'lane',sim.lane,'v',sim.v.length().toFixed(1),'len',e.t.L.length,'air',sim.airT.toFixed(1),'T',T.toFixed(0),sim.stuck);if(sim.dead)agg[kd[0]]=(agg[kd[0]]||0)+1;}console.log('endless',D.join(),JSON.stringify(agg));}
