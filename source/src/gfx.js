// Photo materials, lighting, haze and post-processing.
import * as THREE from 'three';
import P from './photos.js';
import KIT0 from './kit.js'; import CITY from './city-data.js'; import NAT from './nature-data.js'; import BOSSES from './boss-data.js'; const KIT = { ...KIT0, ...CITY, ...NAT, ...BOSSES };
import SC from './sculpt.js';
import GK from './gecko.js'; SC.gwalk = GK.walk; SC.gcurl = GK.curl;
export const LY = { conc: 0, tile: 1, beige: 2, plaster: 3, wood: 4, roof: 5, paint: 6, rust: 7, cliff: 8, plate: 9, floor: 10, clay: 11, wtile: 12, grass: 13, moss: 14, plank: 15, brick: 16, canyon: 17, gravel: 18, glass: 20, leaf: 21, lamp: 22, car: 23, rubber: 24, pane: 25, wall: 30 };
export const MEAN = P.mean.map(m => new THREE.Color(m[0], m[1], m[2]));
// ---- haze: exponential, thicker near the ground, glowing toward the sun
export const FOGU = { uFA: { value: new THREE.Vector4(0, .02, .0012, .006) }, uSD: { value: new THREE.Vector3(0, 1, 0) }, uSC: { value: new THREE.Color('#fff') }, uHO: { value: new THREE.Vector4() } }; // uHO: where he is and how big, so that what stands between him and the camera can thin out (materials with see())
export const see = m => { (m.defines ||= {}).SEE = ''; return m; };
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFP;\n#endif'; THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFP = transpose(mat3(viewMatrix))*mvPosition.xyz + cameraPosition;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying vec3 vFP; uniform vec4 uFA; uniform vec3 uSD,uSC; uniform vec4 uHO;\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 #ifdef SEE
 if(uHO.w>0.){ vec3 hc=uHO.xyz-cameraPosition, hr=vFP-cameraPosition; float hl=length(hc), ht=dot(hr,hc)/hl; if(ht<hl-uHO.w*1.5){ float hd=ht>.4?length(hr-hc*(ht/hl))/ht*hl/(uHO.w*1.9):0.; float keep=smoothstep(.55,1.1,hd)+.1*step(.4,ht); if(keep<1.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>keep) discard; } }
 #endif
 { vec3 fr=vFP-cameraPosition; float fd=length(fr); vec3 fn=fr/max(fd,.001); float h0=cameraPosition.y-uFA.x, t=fr.y*uFA.y; float ig=exp(-max(h0,-20.)*uFA.y)*(abs(t)>.01?(1.-exp(-t))/t:1.); float f=1.-exp(-(uFA.z*fd+uFA.w*fd*ig)); f=clamp(f,0.,1.); float sg=max(dot(fn,uSD),0.); vec3 fc=fogColor+uSC*(pow(sg,5.)*.35+pow(sg,40.)*.6); gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,f); }
#endif`;
THREE.ShaderChunk.opaque_fragment += '\n gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(3.5));'; // one hot glint must not bleach the whole frame
THREE.Material.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, FOGU); };

let AL, NR, WATER; const ROAD = {}, SKY = {}, imgs = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// Only what the title screen needs is fetched before it opens. The other road surfaces, and the bumps of the walls, come while somebody is looking at the menu; a level waits for its own (surfaces()).
const want = new Set(); let bumps = null; const again = async f => { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (k > 3) throw e; await new Promise(r => setTimeout(r, 500 * 2 ** k)); } };
export const surfaces = () => { const L = [...want].filter(k => !ROAD[k].done).map(k => road(k).on); if (bumps) L.push(bumps); return L.length ? Promise.all(L) : null; };
const S = 512, flat = (n, v) => { const d = new Uint8Array(S * S * 4 * n); for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = v[0]; d[i + 2] = v[1]; d[i + 3] = 255; } return d; }, sheet = (d, n, srgb) => { const t = new THREE.DataArrayTexture(d, S, S, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
const fill = async (list, d, tick) => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), L = list.map(u => again(() => imgs(u))); L.forEach(p => p.catch(() => { })); for (let k = 0; k < list.length; k++) { g.drawImage(await L[k], 0, 0, S, S); d.set(g.getImageData(0, 0, S, S).data, k * S * S * 4); tick && tick(); } };
const setup = (t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 12; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }, put = async (t, u, tick) => { t.image = await again(() => imgs(u)); t.needsUpdate = true; tick && tick(); return t; };
function road(k) { let q = ROAD[k]; if (!q) q = ROAD[k] = { map: setup(new THREE.Texture(), true), nor: setup(new THREE.Texture()), arm: setup(new THREE.Texture()) }; if (!q.on) { q.on = Promise.all([put(q.map, P.road[k][0]), put(q.nor, P.road[k][1]), put(q.arm, P.road[k][2])]).then(() => { q.done = 1; }, e => { q.on = null; throw e; }); q.on.catch(() => { }); } return q; }
export async function loadPhotos(tick) {
  const A = new Uint8Array(S * S * 4 * P.al.length); NR = { value: sheet(flat(P.nr.length, [128, 190]), P.nr.length) }; const one = async (u, srgb) => { const t = await put(setup(new THREE.Texture(), srgb), u, tick); return t; };
  const [, d, n, w] = await Promise.all([fill(P.al, A, tick), one(P.day, true), one(P.night, true), one(P.water), road('cobblestone_floor_08').on]); AL = { value: sheet(A, P.al.length, true) }; SKY.day = d; SKY.night = n; WATER = w; for (const k in SKY) SKY[k].wrapT = THREE.ClampToEdgeWrapping; P.al = null;
}
export async function loadRest() { const nr = NR.value, d = new Uint8Array(S * S * 4 * P.nr.length); bumps = fill(P.nr, d).then(() => { nr.image.data = d; nr.needsUpdate = true; bumps = null; }, () => { bumps = null; }); for (const k in P.road) { const q = road(k); if (q.on) await q.on.catch(() => { }); } }
export const roadTex = k => { want.add(k); return road(k); }, waterTex = () => WATER;

// ---- one material family that maps any mesh with the photo array, box-projected, so nothing stretches
const GL_V = `attribute float aLay; flat varying float vLay; varying vec3 vOP; flat varying vec3 vON; flat varying vec2 vRt; flat varying vec4 vIS;
#ifdef BLD
attribute vec4 aS;
#endif
`;
const GL_F = `precision highp sampler2DArray; uniform sampler2DArray uAl,uNr; uniform mat3 normalMatrix; uniform float uTime,uNight,uLit,uWet,uGlow; uniform vec3 uWin; flat varying float vLay; varying vec3 vOP; flat varying vec3 vON; flat varying vec2 vRt; flat varying vec4 vIS;
float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y); }
float lsc(float l){ return l<.5?.13: l<1.5?.42: l<2.5?.22: l<3.5?.12: l<4.5?.24: l<5.5?.30: l<6.5?.16: l<7.5?.22: l<8.5?.028: l<9.5?.36: l<10.5?.14: l<11.5?.32: l<12.5?.34: l<13.5?.03: l<14.5?.08: l<15.5?.25: l<16.5?.30: .16; }
vec3 pT,pB,pN; vec2 pUV; float gRough,gMetal; vec3 gEmi; vec3 gNor; float gNo;
void photo(float l, float amt){ float s=lsc(l); vec4 a=texture(uAl,vec3(pUV*s,l)); vec3 n=texture(uNr,vec3(pUV*s,l)).xyz; vec2 xy=(n.xy*2.-1.)*amt; gNor=vec3(xy,sqrt(max(.05,1.-dot(xy,xy)))); gRough=n.z; diffuseColor_=a.rgb*3.1; }
`.replace('vec3 pT', 'vec3 diffuseColor_; vec3 pT');
const uni = { uTime: { value: 0 } };
export const gTime = uni.uTime;
export function photoMat(o = {}) { // o: layer (fixed), bld, night, lit, win, side, color
  const m = new THREE.MeshStandardMaterial({ vertexColors: !!o.vc, color: o.color || '#ffffff', roughness: 1, metalness: 0, side: o.side || THREE.FrontSide }); const U = { uAl: AL, uNr: NR, uTime: uni.uTime, uNight: { value: o.night || 0 }, uLit: { value: o.lit || 0 }, uWet: { value: o.wet || 0 }, uWin: { value: new THREE.Color(o.win || '#ffd9a0') }, uGlow: { value: o.glow || 0 } }; m.userData.U = U;
  if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei || .5; }
  if (o.bld) m.defines = { ...m.defines, BLD: 1 }; const fixed = o.layer === undefined ? -1 : o.layer;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, FOGU, U); if (fixed >= 0) s.uniforms.uFix = { value: fixed };
    s.vertexShader = GL_V.replace('attribute float aLay;', fixed >= 0 ? 'uniform float uFix;' : 'attribute float aLay;') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLay = ${fixed >= 0 ? 'uFix' : 'aLay'}; vRt=vec2(1.,0.); vIS=vec4(0.); vON=normal; vOP=position;
      #ifdef USE_INSTANCING
        vec3 sx=instanceMatrix[0].xyz; float sl=length(sx); vRt=vec2(sx.x,-sx.z)/sl; vOP=position*vec3(sl,length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      #endif
      #ifdef BLD
        vIS=aS;
      #endif`);
    s.fragmentShader = GL_F + s.fragmentShader.replace('#include <map_fragment>', `
      pN=normalize(vON); if(abs(pN.y)>.93){ pT=vec3(1.,0.,0.); } else pT=normalize(vec3(pN.z,0.,-pN.x)); pB=cross(pN,pT); pUV=vec2(dot(vOP,pT),dot(vOP,pB)); gEmi=vec3(0.); gMetal=0.; gNor=vec3(0.,0.,1.); gRough=.7; float L=floor(vLay+.5); vec3 tint=diffuseColor.rgb; float seed=vIS.w;
      float inW=0.; vec2 wq=vec2(0.); if(L>30.5){ if(abs(pN.y)>.5) L=10.; else { float cw=2.5+fract(seed*7.)*1.4; vec2 q=vec2(pUV.x/cw+50.,vOP.y/3.05); vec2 f=fract(q); vec2 fw=fwidth(q); float aa=clamp(1.4-max(fw.x,fw.y)*1.6,0.,1.); float w=step(.16,f.x)*step(f.x,.84)*step(.26,f.y)*step(f.y,.84); float fr=step(.13,f.x)*step(f.x,.87)*step(.22,f.y)*step(f.y,.87)-w; float led=step(.93,f.y); float ac=step(.6,hh(floor(q)+seed*3.))*step(.52,f.x)*step(f.x,.82)*step(.04,f.y)*step(f.y,.19); inW=w; if(w>.5&&aa>.25){ L=20.; } else { L=floor(vIS.x+.5); tint*=mix(1.,mix(1.,.62,w),1.-aa); tint=mix(tint,vec3(.72),fr*.55*aa); tint*=1.-.30*led*aa; tint=mix(tint,vec3(.62),ac*aa); } if(uNight>.1&&w>.5&&aa<=.25) gEmi+=uWin*step(1.-uLit,hh(floor(q)+seed*61.))*.5*uNight; } }
      else if(L>29.5){ L=floor(vIS.x+.5); }
      if(L<18.5){ photo(L, L==8.||L==13.||L==17.||L==18.?1.4:1.); float big=nz(pUV*.09+seed*17.); diffuseColor.rgb=tint*diffuseColor_*(.78+.44*big);
        if(abs(pN.y)<.5 && L<3.5){ float st=nz(vec2(pUV.x*1.7+seed*9.,pUV.y*.07)); diffuseColor.rgb*=1.-.34*smoothstep(.45,.9,st)*smoothstep(.2,.7,nz(pUV*.05+3.)); }
        #ifdef BLD
 if((L==4.||L==5.)&&uNight>.6){ float up=L==4.?1.:.22; gEmi=(tint*.5+.12)*vec3(1.,.42,.10)*up*.55*(.35+.9*nz(pUV*.5+seed*20.)); }
 #endif
 if(L==6.||L==7.||L==9.) gMetal=L==9.?.75:.12; if(L==6.) gRough*=.8; if(pN.y>.7) gRough*=1.-.55*uWet; }
      else if(L==20.){ // window glass: reflects the sky, some rooms lit, blinds and curtains
        vec2 q=pUV/vec2(2.6,3.0); vec2 id=floor(q); float r=hh(id+seed*61.+pN.xz*7.); vec3 vd=normalize(vViewPosition); float on=step(1.-uLit,r); float cur=step(.45,fract(r*13.)); vec2 f=fract(q); float dp=nz(f*3.+r*40.); vec3 room=mix(uWin,vec3(1.,.58,.28),step(.55,fract(r*31.))); room=mix(room,vec3(.55,.8,1.),step(.88,fract(r*47.)));
        diffuseColor.rgb=mix(vec3(.018,.026,.032),vec3(.30,.28,.25)*(.6+.5*fract(r*7.)),cur*.55*step(f.y,.3+fract(r*23.))); gRough=.07; gMetal=0.; gEmi=room*on*(.25+.95*uNight)*(.35+.65*dp)*(.5+.8*fract(r*19.)); gNor.xy=(vec2(nz(id*1.7+seed),nz(id*2.3+9.))-.5)*.05; gNo=1.; }
      else if(L==21.){ diffuseColor.rgb=tint*(.75+.5*nz(vOP.xz*2.1+vOP.y)); gRough=.55; }
      else if(L==22.){ diffuseColor.rgb=tint*.5; float r=nz(vOP.xz*1.3+vOP.y*.7+seed*30.); gEmi=vec3(1.,.55,.18)*(.10+1.5*uNight)*(.55+.7*r); gRough=.8; }
      else if(L==23.){ diffuseColor.rgb=tint; gRough=.22; gMetal=.25; }
      else if(L==24.){ diffuseColor.rgb=tint*.6; gRough=.75; }
      else { diffuseColor.rgb=vec3(.02,.03,.035); gRough=.05; gEmi=vec3(1.,.8,.5)*uNight*.25; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough,.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_maps>', `{ vec3 ln=normalize(pT*gNor.x+pB*gNor.y+pN*gNor.z); ln.xz=vec2(vRt.x*ln.x+vRt.y*ln.z,-vRt.y*ln.x+vRt.x*ln.z); normal=normalize(normalMatrix*ln); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += gEmi + diffuseColor.rgb*uGlow;');
  };
  m.customProgramCacheKey = () => 'ph' + (o.bld ? 'b' : '') + (fixed >= 0 ? 'f' : '') + (o.vc ? 'v' : ''); return m;
}
export const layAttr = (g, l) => { const n = g.attributes.position.count, a = new Float32Array(n).fill(l); g.setAttribute('aLay', new THREE.BufferAttribute(a, 1)); return g; };

// ---- imported models
const bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }; const KG = {};
export const has = k => !!KIT[k];
export function kit(k) {
  if (KG[k]) return KG[k]; const d = KIT[k], p = new Int16Array(bin(d.p)), c = new Uint8Array(bin(d.c)), n = d.n * 3, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), lay = new Float32Array(n), t = new THREE.Color(); for (let i = 0; i < n * 3; i++) pos[i] = p[i] / 32767 * d.m; for (let i = 0; i < d.n; i++) { t.setRGB(c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255, THREE.SRGBColorSpace); for (let j = 0; j < 3; j++) { const q = (i * 3 + j) * 3; col[q] = t.r; col[q + 1] = t.g; col[q + 2] = t.b; lay[i * 3 + j] = c[i * 4 + 3]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aLay', new THREE.BufferAttribute(lay, 1)); g.computeVertexNormals(); g.userData.keep = 1; g.userData.b = d.b;
  if (k === 'truck' || k === 'bus') for (let i = 0; i < col.length; i++) col[i] *= .58; /* big flat white roofs burn out in the sun */
  if (k === 'oak' || k === 'street') { const N = g.attributes.normal, h = d.b[1][1] * .62; for (let i = 0; i < n; i++) if (lay[i] === 21) { const v = new THREE.Vector3(pos[i * 3], pos[i * 3 + 1] - h, pos[i * 3 + 2]).normalize(); N.setXYZ(i, v.x, v.y, v.z); } } return KG[k] = g;
}
export function sculpt(k) { const d = SC[k], p = new Int16Array(bin(d.p)), a = new Int8Array(bin(d.g)), n = d.n, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), ao = new Float32Array(n); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { pos[i * 3 + j] = p[i * 3 + j] / 32767 * d.m; nor[i * 3 + j] = a[i * 4 + j] / 127; } ao[i] = a[i * 4 + 3] / 127; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aAO', new THREE.BufferAttribute(ao, 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin(d.i)), 1)); if (d.si) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bin(d.si)), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bin(d.sw)), 4, true)); } g.userData.J = d.J; g.userData.keep = 1; return g; }

// ---- sky from a real photo, graded to the hour
export function skyMat(th) {
  const c = x => ({ value: new THREE.Color(x) }), sd = new THREE.Vector3(...th.sunDir).normalize();
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ph: { value: th.night === 1 ? SKY.night : SKY.day }, a: c(th.top), b: c(th.mid), c: c(th.bot), f: c(th.fog), cl: c(th.cloud), s: { value: sd }, sc: { value: new THREE.Color(th.sun).multiplyScalar(th.night === 1 ? .5 : 9) }, n: { value: th.night === 1 ? 1 : 0 }, sat: { value: th.photo } }, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `uniform sampler2D ph; uniform vec3 a,b,c,f,cl,s,sc; uniform float n,sat; varying vec3 d; float hhh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float nzz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return smoothstep(.25,.75,mix(mix(hhh(i),hhh(i+vec2(1,0)),f.x),mix(hhh(i+vec2(0,1)),hhh(i+1.),f.x),f.y)); } void main(){ vec3 e=normalize(d); float y=e.y; float el=asin(clamp(y,-1.,1.))*57.2958; float e0=n>.5?18.:10.8; vec2 uv=vec2(atan(e.z,e.x)/6.28318+.5, clamp((max(el,0.)*.92+e0-(e0*.0)-e0*.0)/90.+0.,0.,1.)); float v=clamp((el*.9+ (n>.5?20.:12.)-e0)/(90.-e0),.004,.995); vec2 gx=vec2(uv.x,v); vec3 p=textureGrad(ph,gx,vec2(.0006,0.),vec2(0.,.002)).rgb;
      vec3 g=mix(mix(f,c,smoothstep(-.02,.07,y)),mix(b,a,smoothstep(.12,.62,y)),smoothstep(.03,.2,y)); vec3 k; if(n<.5){ float mx=max(p.r,max(p.g,p.b)),mn=min(p.r,min(p.g,p.b)); float st=(mx-mn)/max(mx,.01); float cm=1.-smoothstep(.12,.55,st); float lum=dot(p,vec3(.3,.6,.1)); vec3 cc=cl*(.45+lum*1.0); k=mix(g*(.72+.5*lum),cc,cm*.62*smoothstep(.02,.16,y)*(.35+.65*nzz(vec2(e.x,e.z)/(y+.25)*2.3))); k=mix(k,p*1.15,sat); }
      else { k=g+pow(p,vec3(1.25))*vec3(.9,.95,1.2)*1.2*smoothstep(.03,.2,y); }
      float m=max(dot(e,s),0.); k+=sc*(smoothstep(.9994,.9997,m)*2.5*(1.-n)+pow(m,900.)*.35+pow(m,60.)*.035); k=mix(f,k,smoothstep(-.03,.10,y)); gl_FragColor=vec4(k*mix(1.45,1.,n),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
}
// light the whole scene from that sky (plus city glow at night)
export function envFor(R, th) {
  const pm = new THREE.PMREMGenerator(R), sc = new THREE.Scene(); const m = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyMat(th)); sc.add(m); const gnd = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(th.gnd).multiplyScalar(.5) })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -7; sc.add(gnd);
  if (th.night) { const cs = th.neon || ['#ffb347', '#ff8a3c', '#ffd9a0']; for (let i = 0; i < 46; i++) { const a = i * 2.399, h = 2 + (i * 7.3 % 9), b = new THREE.Mesh(new THREE.BoxGeometry(1.4 + i % 3, h, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(cs[i % cs.length]).multiplyScalar(i % 3 ? .7 : 3.2) })); b.position.set(Math.cos(a) * 30, -3 + h * .5 + i % 4, Math.sin(a) * 30); b.lookAt(0, 0, 0); sc.add(b); } }
  const t = pm.fromScene(sc, .01, .1, 200); pm.dispose(); return t.texture;
}
export const FINAL = { uniforms: { tDiffuse: { value: null }, ex: { value: 1 }, t: { value: 0 }, li: { value: new THREE.Color('#fff') }, sp: { value: 0 }, asp: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float ex,t,sp; uniform vec3 li; varying vec2 u; vec3 fit(vec3 v){ vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081; return a/b; }
  void main(){ vec2 c=u-.5; float r=dot(c,c); vec2 o=c*r*(.006+sp*.03); vec3 k=vec3(texture2D(tDiffuse,u+o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o).b); if(sp>.02){ vec3 q=k; for(int i=1;i<5;i++) q+=texture2D(tDiffuse,u-c*float(i)*.012*sp*smoothstep(.03,.3,r)).rgb; k=q/5.; } k*=ex/.6; k=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*k; k=fit(k); k=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*k; k=clamp(k,0.,1.); float l=dot(k,vec3(.2126,.7152,.0722)); k=mix(vec3(l),k,1.12); k*=mix(vec3(1.),li,.35); k*=1.-r*.55; k=pow(max(k,0.),vec3(1./2.2)); float g=fract(sin(dot(u*vec2(913.,711.)+t,vec2(12.9898,78.233)))*43758.5453)-.5; k+=g*.022; gl_FragColor=vec4(k,1.); }` };
