# packs the things a knocked-out player floats down under into src/floats-data.js. All existing Polyfork models (CC BY 4.0). Usage: python3 floatpack.py <folder with the glb files> <folder with conv.py>
import sys,json,base64,struct,numpy as np
sys.path.insert(0,sys.argv[2]);import conv
D=sys.argv[1]
part_local=True
def only(f,name):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);k=[i for i,x in enumerate(j['nodes']) if x.get('name')==name][0];par={c:i for i,x in enumerate(j['nodes']) for c in x.get('children',[])};keep={k};q=k
    while q in par:q=par[q];keep.add(q)
    st=[k]
    while st:
        a=st.pop();keep.add(a);st+=j['nodes'][a].get('children',[])
    for i,x in enumerate(j['nodes']):
        if i not in keep:x.pop('mesh',None)
    for i in keep:
        if part_local:[j['nodes'][i].pop(q,None) for q in ('matrix','translation','rotation','scale')]
    s=json.dumps(j).encode();s+=b' '*(-len(s)%4);o=b[:8]+struct.pack('<I',12+8+len(s)+len(b)-20-n)+struct.pack('<I',len(s))+b'JSON'+s+b[20+n:];open('/tmp/_o.glb','wb').write(o);return '/tmp/_o.glb'
A={'umbrella':('bangasa-paper-umbrella-402f7b',None,3.6),'balloons':('balloon-seller-base','attach-righthand-mesh',4.2),'parasol':('beach-parasol-fd4530',None,3.9),'seed':('dandelion-seed-c6a8b7',None,4.2),'hotair':('hot-air-balloon-a2a511',None,5.4),'kite':('volantin-398e88',None,3.6),'plane':('scrap-built-aeroplane-65ac95',None,2.3)}
out={}
for k,(f,part,H) in A.items():
    p=D+'/'+f+'.glb';v,c,g=conv.load(only(p,part) if part else p);
    if part: # stand the bunch upright over the hand that holds it
        F=v.mean(0);hand=v[np.argmax(np.linalg.norm(v-F,axis=1))];v=v-hand;d=v.mean(0);d/=np.linalg.norm(d);y=np.array([0,1,0]);x=np.cross(d,y);s_=np.linalg.norm(x);co=d@y;K=np.array([[0,-x[2],x[1]],[x[2],0,-x[0]],[-x[1],x[0],0]]);v=v@(np.eye(3)+K+K@K*((1-co)/max(s_**2,1e-9))).T
    y0,y1=v[:,1].min(),v[:,1].max();low=v[v[:,1]<y0+(y1-y0)*(.04 if k!='plane' else 1)]
    o=np.array([(low[:,0].min()+low[:,0].max())/2,y0,(low[:,2].min()+low[:,2].max())/2]);v=(v-o)*H/(y1-y0);m=np.abs(v).max();s=np.where(c<.0031,c*12.92,1.055*np.clip(c,1e-6,1)**(1/2.4)-.055)
    out[k]={'n':len(v)//3,'m':round(float(m),4),'p':base64.b64encode(np.round(v/m*32767).astype('<i2').tobytes()).decode(),'c':base64.b64encode(np.clip(s.reshape(-1,3,3).mean(1)*255,0,255).astype(np.uint8).tobytes()).decode()};print(k,len(v)//3,np.round(v.min(0),2),np.round(v.max(0),2))
open('src/floats-data.js','w').write('export default '+json.dumps(out)+';\n')
