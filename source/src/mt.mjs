// playtest of the marble run: node (bundled) mt.mjs [c|p|g] [players] [verbose]
import{buildRun,tables,lift,pieces,plan}from'./marble.js';import{Sim,chamBot,puffBot}from'./core.js';
const ch=process.argv[2]||'c',n=+(process.argv[3]||1),V=process.argv[4];
const t=buildRun({puff:ch=='p'&&n==1,race:n>1,baby:ch=='g',players:n}),L=t.lanes[0];
if(V){console.log('samples',L.length,'len',L[L.length-1].s|0,'lift',lift().len|0,'tables',Object.entries(tables()).map(([k,v])=>k+' '+v.time.toFixed(1)).join(),'plan',JSON.stringify(plan(n),(k,v)=>typeof v=='number'?+v.toFixed(2):v));for(const id in pieces()){const S=pieces()[id].L;console.log(id,S.length,S[0].p.toArray().map(Math.round).join(),S[S.length-1].p.toArray().map(Math.round).join())}}
const sims=[];for(let i=0;i<n;i++){const s=new Sim(t,{puff:ch=='p',shared:n>1,own:i,baby:ch=='g'});s.slot=i;sims.push({s,mem:{},ev:{},f:[]});}
let T=0;const mb=t.mb;let where={};
while(T<300&&!sims.every(q=>q.s.done&&!q.s.sl)){mb.t+=1/120;const go=mb.t>=0;if(go)T+=1/120;for(const q of sims){const s=q.s;let i={x:0,y:0};if(go&&!s.done)i=ch=='g'?{x:0,y:0,slash:Math.floor(T*2)!=Math.floor((T-1/120)*2)?{x:0,y:1}:null}:ch=='p'?puffBot(s,q.mem):chamBot(s,q.mem);s.step(1/120,i);
 for(const e of s.ev){q.ev[e.t]=(q.ev[e.t]||0)+1;if(e.t=='fail'||e.t=='rescue')q.f.push([e.t,s.idx,L[s.idx].id||'tube',L[s.idx].k,'v'+s.v.length().toFixed(0),'T'+T.toFixed(0)].join(' '));if(V&&(e.t=='lap'||e.t=='goal'||e.t=='tubeout'||e.t=='smush'||e.t=='knock'))console.log(T.toFixed(2),e.t,L[s.idx].id,'v'+s.v.length().toFixed(0));}s.ev=[];if(s.dead){s.reset();q.mem.last=null;if(q.f.length>25)T=1e9;}}}
for(const q of sims)console.log(ch,n,q.s.done?'DONE':'STUCK '+q.s.idx+' '+L[q.s.idx].id+' '+L[q.s.idx].k+' '+q.s.p.toArray().map(Math.round),T.toFixed(1),JSON.stringify(q.ev),q.f.slice(0,8).join(' | '));
