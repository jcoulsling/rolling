// Wind streaks. They hang in the world and he rushes through them, so how long, how many and how bright they are is his real speed.
import * as THREE from 'three';
export class Wind {
  constructor(n = 340) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0], 3)); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    this.u = { v: { value: new THREE.Vector3() }, k: { value: 0 }, sp: { value: 0 }, col: { value: new THREE.Color('#fff') }, hero: { value: new THREE.Vector3() }, asp: { value: 1 } }; this.dir = new THREE.Vector3(0, 0, 1);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.NormalBlending, uniforms: this.u, vertexShader: `attribute vec4 seed; uniform vec3 v,hero; uniform float k,sp,asp; varying float a; varying vec2 q;
      void main(){ vec3 B=vec3(26.,18.,26.); vec3 c=hero+v*9.; vec3 p=c+mod(seed.xyz*B*7.3-c,B)-B*.5; float on=step(seed.w,.18+k*.9); float len=(.5+sp*.11)*(.5+seed.w); vec3 e=p-v*len; vec4 A=viewMatrix*vec4(p,1.),E=viewMatrix*vec4(e,1.); float t=position.x; vec4 m=mix(E,A,t); vec2 d=A.xy/max(.3,-A.z)-E.xy/max(.3,-E.z); float dl=length(d); d=dl>1e-5?d/dl:vec2(1.,0.); m.xy+=vec2(-d.y,d.x)*position.y*(.0026+.0036*seed.x*seed.x)*(.55+.9*k)*-m.z; gl_Position=projectionMatrix*m; vec4 h=projectionMatrix*viewMatrix*vec4(hero,1.); vec2 o=(gl_Position.xy/max(.1,gl_Position.w)-h.xy/max(.1,h.w))*vec2(asp,1.); float near=step(1.2,-A.z)*step(1.2,-E.z); a=on*near*smoothstep(.2,.55,length(o))*min(1.,k*1.6)*(.45+.5*seed.y)*smoothstep(24.,12.,-m.z); q=vec2(t,position.y); if(a<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `uniform vec3 col; varying float a; varying vec2 q; void main(){ gl_FragColor=vec4(col,a*smoothstep(0.,.7,q.x)*smoothstep(1.,.9,q.x)*(1.-q.y*q.y)); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
  }
  update(dt, sim, cam, night) {
    const u = this.u, sp = sim.dead ? 0 : sim.v.length(), t = Math.min(1, Math.max(0, (sp - 14) / 26)); u.k.value += (t * t * (3 - 2 * t) - u.k.value) * Math.min(1, dt * 5); u.sp.value = sp; if (sp > 3) u.v.value.copy(sim.v).divideScalar(sp); u.hero.value.copy(sim.p); u.asp.value = cam.aspect; u.col.value.setScalar(night ? 1.3 : 3); this.mesh.visible = u.k.value > .02;
  }
}
