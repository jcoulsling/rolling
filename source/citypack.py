# packs the newer city buildings into src/city-data.js. All existing Polyfork models (CC BY 4.0). Usage: python3 citypack.py <folder with the glb files> <folder with conv.py>
import sys,json,base64,colorsys,numpy as np
sys.path.insert(0,sys.argv[2]);import conv
A={'shr':'shanghai-residential-tower-23c451','blue':'1990s-blue-glass-office-e2cd57','walk':'six-storey-workers-village-036438','flats':'street-block-with-flats-a5d038','round':'rounded-street-corner-building-168c81','eave':'old-city-upturned-eave-d140c9','conc':'mumbai-1970s-concrete-office-65956b','deco':'art-deco-apartment-house-a7856b'};out={}
for k,f in A.items():
    v,c,g=conv.load(sys.argv[1]+'/'+f+'.glb');T=len(v)//3;p=v.reshape(-1,3,3);tri=c.reshape(-1,3,3).mean(1);s=np.clip(np.where(tri<.0031,tri*12.92,1.055*np.clip(tri,1e-6,1)**(1/2.4)-.055),0,1);g=g[::3];n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None];h=np.array([colorsys.rgb_to_hsv(*q) for q in s])
    lay=np.full(T,30);lay[h[:,2]<.36]=6;lay[n[:,1]>.8]=10;red=(h[:,1]>.55)&((h[:,0]<.05)|(h[:,0]>.95));brick=(h[:,1]>.3)&(h[:,0]<.12)&~red;lay[brick]=0;lay[red]=5 if k in('walk',) else 6;gl=g|(np.abs(s-np.array([0x57,0x74,0x8e])/255).max(1)<.05);lay[gl&(np.abs(n[:,1])<.8)]=20
    if k=='eave': lay[:]=30;lay[h[:,1]>.3]=4;lay[(h[:,2]<.5)&(h[:,1]<.15)]=5;lay[red]=6;lay[gl]=20
    m=np.abs(v).max();out[k]={'n':T,'m':round(float(m),4),'p':base64.b64encode(np.round(v/m*32767).astype('<i2').tobytes()).decode(),'c':base64.b64encode(np.concatenate([(s*255).astype(np.uint8),lay[:,None].astype(np.uint8)],1).tobytes()).decode(),'b':[np.round(v.min(0),2).tolist(),np.round(v.max(0),2).tolist()]};print(k,T,dict(zip(*[x.tolist() for x in np.unique(lay,return_counts=True)])))
js='export default '+json.dumps(out)+';\n';open('src/city-data.js','w').write(js);print(len(js)/1e6,'MB')
