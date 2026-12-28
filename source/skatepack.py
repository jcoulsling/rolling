# packs the half pipe and what stands round it into src/skate-data.js. All existing models from Polyfork's skatepark kit and its skateboard (CC BY 4.0). Usage: python3 skatepack.py <folder with the glb files> <folder with conv.py>
import sys,json,base64,numpy as np
sys.path.insert(0,sys.argv[2]);import conv
A={'board':'skateboard-667a82','ramp':'concrete-transition-module-dc0ddf','kicker':'plywood-ramp-module-449005','rail':'ramp-deck-guardrail-run-a59442','light':'skatepark-floodlight-column-5f7964','speaker':'portable-party-speaker-92cdc1','banner':'vinyl-event-banner-85e835','tag':'graffiti-wall-decal-97ff22','kiosk':'container-snack-kiosk-7036e5','tile':'skate-concrete-slab-tile-d7aa31','van':'skate-team-tour-van-fb3c89','gate':'skatepark-entrance-gateway-659bf3','pole':'steel-skate-rail-8da920','tree':'staked-street-sapling-51ffb4'};out={}
for k,f in A.items():
    v,c,g=conv.load(sys.argv[1]+'/'+f+'.glb');m=np.abs(v).max();s=np.where(c<.0031,c*12.92,1.055*np.clip(c,1e-6,1)**(1/2.4)-.055)
    out[k]={'n':len(v)//3,'m':round(float(m),4),'p':base64.b64encode(np.round(v/m*32767).astype('<i2').tobytes()).decode(),'c':base64.b64encode(np.clip(s.reshape(-1,3,3).mean(1)*255,0,255).astype(np.uint8).tobytes()).decode()}
open('src/skate-data.js','w').write('export default '+json.dumps(out)+';\n')
