import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[20+n+8:]
    def acc(i):
        a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t=CT[a['componentType']];k=N[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',0);z=np.dtype(t).itemsize*k
        if s and s!=z: r=np.stack([np.frombuffer(B,t,k,o+s*q) for q in range(a['count'])])
        else: r=np.frombuffer(B,t,k*a['count'],o).reshape(-1,k)
        r=r.astype(np.float64)
        if a.get('normalized'): r/=np.iinfo(t).max
        return r
    def M(q):
        if 'matrix' in q: return np.array(q['matrix']).reshape(4,4).T
        m=np.eye(4);x,y,z,w=q.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);m[:3,:3]=R*np.array(q.get('scale',[1,1,1]));m[:3,3]=q.get('translation',[0,0,0]);return m
    out=[]
    def walk(i,m,name):
        q=J['nodes'][i];m=m@M(q);nm=name+'/'+q.get('name','')
        if 'mesh' in q:
            for pr in J['meshes'][q['mesh']]['primitives']:
                P=acc(pr['attributes']['POSITION']);mm=np.eye(4) if 'skin' in q else m;P=P@mm[:3,:3].T+mm[:3,3];C=acc(pr['attributes']['COLOR_0'])[:,:3] if 'COLOR_0' in pr['attributes'] else np.ones_like(P)*np.array((J.get('materials',[{}])[pr.get('material',0)].get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1]))[:3])
                I=acc(pr['indices']).astype(int).ravel() if 'indices' in pr else np.arange(len(P));out.append((nm,P[I].reshape(-1,3,3),C[I].reshape(-1,3,3)))
        for c in q.get('children',[]): walk(c,m,nm)
    for r in J['scenes'][J.get('scene',0)]['nodes']: walk(r,np.eye(4),'')
    return out
def comps(T):
    k={};par=list(range(len(T)))
    def f(a):
        while par[a]!=a: par[a]=par[par[a]];a=par[a]
        return a
    for i,t in enumerate(T):
        for v in t:
            q=tuple(np.round(v,4));j=k.setdefault(q,i);par[f(i)]=f(j)
    return np.array([f(i) for i in range(len(T))])
def hx(c): c=np.clip(c,0,1);s=np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055);return '#%02x%02x%02x'%tuple(int(round(x*255)) for x in s)
