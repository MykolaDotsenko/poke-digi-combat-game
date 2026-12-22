import * as THREE from 'three/webgpu';
import { float, instanceIndex, length, materialColor, mx_fractal_noise_float, mx_noise_float, normalLocal, positionLocal, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import { MM } from './rig';
import type { Element, Shot } from '../sim/types';

type N = any;
const clock: N = uniform(0);
const glowMat = (o: THREE.MeshBasicNodeMaterialParameters = {}) => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o });
/** Sprite materials: turbulent fire, a soft spark, lit smoke. */
const fireMat = () => {
  const m = glowMat({ blending: THREE.NormalBlending }), u: N = uv(), id: N = float(instanceIndex).mul(1.73);
  const n: N = mx_fractal_noise_float(vec3(u.x.mul(3.2).add(id), u.y.mul(2.4).sub(clock.mul(3.4)), id), 3), x: N = u.x.sub(.5).mul(2), y: N = u.y;
  const d: N = x.abs().mul(y.mul(1.1).add(1.05)).add(y.sub(.32).abs().mul(1.25)).sub(n.mul(.42));
  const q: N = smoothstep(.75, .1, d); m.opacityNode = smoothstep(.86, .3, d).mul(.9); m.colorNode = vec3(q.mul(.9).add(.75), q.mul(1.25).add(.4), q.mul(.9).add(.2)); return m;
};
const sparkMat = () => { const m = glowMat(), d: N = length(uv().sub(.5)).mul(2); m.opacityNode = smoothstep(1, 0, d); m.colorNode = vec3(1, 1, 1).mul(smoothstep(.6, 0, d).mul(2).add(.6)); return m; };
const smokeMat = () => {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), u: N = uv(), id: N = float(instanceIndex).mul(2.31);
  const n: N = mx_fractal_noise_float(vec3(u.mul(2.6), id.add(clock.mul(.5))), 3).mul(.5).add(.5), d: N = length(u.sub(.5)).mul(2);
  m.opacityNode = smoothstep(1, .15, d.add(n.mul(.6).sub(.25))).mul(.42); m.colorNode = vec3(1, 1, 1).mul(n.mul(.7).add(u.y.mul(.5)).add(.25)); return m;
};

const hot = (c: THREE.ColorRepresentation, k = 1) => new THREE.Color(c).multiplyScalar(k);
export const PALETTE: Record<Element, { core: string; mid: string; deep: string }> = {
  storm: { core: '#f2fffb', mid: '#4dffc3', deep: '#7b5cff' },
  ember: { core: '#fff6cf', mid: '#ffa22e', deep: '#ff4326' },
};

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; drag: number; life: number; max: number; size: number; long: number; rot: number; spin: number; bounce: boolean }

/** One instanced pool. Sprites shrink instead of fading, as drawn effects do. */
class Pool {
  readonly mesh: THREE.InstancedMesh; private bits: (Bit | undefined)[]; private next = 0;
  private o = new THREE.Object3D(); private v = new THREE.Vector3();
  constructor(geo: THREE.BufferGeometry, private n: number, mat: THREE.Material = new THREE.MeshBasicNodeMaterial()) {
    this.mesh = new THREE.InstancedMesh(geo, mat, n); this.mesh.frustumCulled = false; this.bits = new Array(n);
    this.o.scale.setScalar(0); this.o.updateMatrix();
    for (let i = 0; i < n; i++) { this.mesh.setMatrixAt(i, this.o.matrix); this.mesh.setColorAt(i, new THREE.Color('#fff')); }
  }
  add(c: THREE.Color, b: Partial<Bit> & { x: number; y: number; z: number; life: number; size: number }) {
    const i = this.next; this.next = (i + 1) % this.n;
    this.bits[i] = { vx: 0, vy: 0, vz: 0, g: 0, drag: 1, long: 0, rot: Math.random() * 6.28, spin: 0, bounce: false, max: b.life, ...b };
    this.mesh.setColorAt(i, c); this.mesh.instanceColor!.needsUpdate = true;
  }
  update(dt: number) {
    for (let i = 0; i < this.n; i++) {
      const b = this.bits[i]; if (!b) continue;
      b.life -= dt;
      if (b.life <= 0) { this.bits[i] = undefined; this.o.scale.setScalar(0); this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix); continue; }
      const k = b.drag ** (dt * 60);
      b.vx *= k; b.vy = b.vy * k - b.g * dt; b.vz *= k; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.spin * dt;
      if (b.bounce && b.y < b.size * .5) { b.y = b.size * .5; b.vy = Math.abs(b.vy) * .42; b.vx *= .7; b.spin *= .6; }
      const s = b.size * Math.min(1, (b.life / b.max) * 1.6);
      this.o.position.set(b.x, b.y, b.z);
      if (b.long) { this.v.set(b.vx, b.vy, 0); this.o.rotation.set(0, 0, Math.atan2(b.vy, b.vx)); this.o.scale.set(s * (1 + this.v.length() * b.long), s, s); }
      else { this.o.rotation.set(b.bounce ? b.rot : 0, b.bounce ? b.rot * .7 : 0, b.rot); this.o.scale.setScalar(s); }
      this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

function starGeo(points: number, inner: number, jag: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2, r = i % 2 ? inner : 1 - ((i * 7919) % 10) / 10 * jag;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
}
interface Timed { o: THREE.Object3D; t: number; life: number; tick: (o: THREE.Object3D, k: number) => void }
class Orb { group = new THREE.Group(); used = false }

export class Fx {
  readonly group = new THREE.Group();
  private streak = new Pool(new THREE.PlaneGeometry(2, 2), 420, sparkMat());
  private puff = new Pool(new THREE.PlaneGeometry(4, 4), 130, smokeMat());
  private flame = new Pool(new THREE.PlaneGeometry(3, 3.6), 260, fireMat());
  private rock = new Pool(new THREE.DodecahedronGeometry(1), 90, new THREE.MeshStandardNodeMaterial({ roughness: .9 }));
  private timed: Timed[] = [];
  private time = clock;
  private star = [starGeo(9, .3, .5), starGeo(7, .36, .4), starGeo(13, .42, .55)];
  private ring = new THREE.PlaneGeometry(2.3, 2.3); private disc = new THREE.PlaneGeometry(2, 2);
  private ringMat() { const m = glowMat({ side: THREE.DoubleSide }), d: N = length(uv().sub(.5)).mul(2.3); const o: N = uniform(1); m.opacityNode = smoothstep(.72, .98, d).mul(smoothstep(1.06, 1, d)).mul(o); m.userData.o = o; return m; }
  private discMat() { const m = glowMat(), d: N = length(uv().sub(.5)).mul(2), o: N = uniform(1); m.colorNode = materialColor; m.opacityNode = smoothstep(1, 0, d).pow(2.2).mul(o); m.userData.o = o; return m; }
  private slash = this.crescent();
  private orbs = new Map<Shot, Orb>();

  constructor() { this.group.add(this.puff.mesh, this.rock.mesh, this.flame.mesh, this.streak.mesh); }

  private crescent() {
    const s = new THREE.Shape(); s.absarc(0, 0, 1, -1.15, 1.25, false); s.absarc(-.2, .02, .93, 1.05, -.95, true);
    return new THREE.ShapeGeometry(s, 20);
  }
  private temp(geo: THREE.BufferGeometry, c: THREE.Color, x: number, y: number, z: number, life: number, tick: Timed['tick'], mat: THREE.MeshBasicNodeMaterial = glowMat({ side: THREE.DoubleSide })) {
    mat.color.copy(c); const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.renderOrder = 5; this.group.add(m); this.timed.push({ o: m, t: 0, life, tick }); tick(m, 0); return m;
  }

  impact(x: number, y: number, el: Element, power: number, dir: number) {
    const p = PALETTE[el], z = .75, size = .42 + power * .5, rot = Math.random() * 6.28;
    const pop = (s: number) => (o: THREE.Object3D, k: number) => { o.scale.setScalar(Math.max(.001, s * (k < .25 ? .5 + k * 2 : 1 - (k - .25) ** 2 * 1.7))); o.rotation.z = rot + k * .3; };
    const light = (o: THREE.Object3D, k: number) => { o.scale.setScalar(size * 2.5 * (1 + k * .3)); ((o as THREE.Mesh).material as THREE.Material).userData.o.value = .75 * (1 - k) ** 2; };
    this.temp(this.disc, hot(p.deep, .9), x, y, z, .34, light, this.discMat());
    this.temp(this.disc, hot(p.mid, 1.2), x, y, z + .02, .14, (o, k) => { o.scale.setScalar(size * 1.15 * (1 - k * .5)); }, this.discMat());
    this.temp(this.star[0], hot(p.mid, 1.1), x, y, z + .03, .15, pop(size * .95));
    this.temp(this.star[1], hot('#ffffff', 1.3), x, y, z + .06, .1, pop(size * .5));
    for (let i = 0; i < 2 + power * 4; i++) this.puff.add(new THREE.Color('#6a5a64'), { x, y, z: .5, vx: dir * (.6 + Math.random() * 2), vy: .4 + Math.random() * 1.2, drag: .93, life: .5 + Math.random() * .4, size: .16 + power * .16 });
    this.shock(x, y, p.mid, .35 + power * 1.05, .22);
    const n = Math.round(16 + power * 34);
    for (let i = 0; i < n; i++) {
      const a = (dir > 0 ? 0 : Math.PI) + (Math.random() - .5) * 2.7, v = 4 + Math.random() * (7 + power * 9);
      this.streak.add(hot(i % 3 ? p.mid : p.core, 1.35), { x, y, z: z + .1, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.5, g: 9, drag: .93, life: .22 + Math.random() * .3, size: .03 + Math.random() * .05, long: .55 });
    }
    if (el === 'ember') for (let i = 0; i < 5 + power * 9; i++) this.flame.add(hot(i % 2 ? p.deep : p.mid, 1.2), { x: x + (Math.random() - .5) * .5, y: y + (Math.random() - .5) * .5, z: .6, vx: (Math.random() - .3) * dir * 3, vy: 1.5 + Math.random() * 3, drag: .93, life: .3 + Math.random() * .3, size: .13 + Math.random() * .2, rot: (Math.random() - .5) * .6 });
    else for (let i = 0; i < 2 + power * 4; i++) this.bolt(new THREE.Vector3(x, y, .7), new THREE.Vector3(x + (Math.random() - .5) * 2.6, y + (Math.random() - .5) * 2.4, .7), .028, i % 2 ? p.mid : p.core, .16);
  }
  shock(x: number, y: number, c: string, r: number, life: number, flat = false) {
    const m = this.temp(this.ring, hot(c, 1.3), x, y, flat ? 0 : .7, life, (o, k) => { const e = 1 - (1 - k) ** 3; o.scale.setScalar(.2 + r * e); ((o as THREE.Mesh).material as THREE.Material).userData.o.value = .8 * (1 - k); }, this.ringMat());
    if (flat) m.rotation.x = -Math.PI / 2;
  }
  block(x: number, y: number) {
    this.shock(x, y, '#bfe9ff', .75, .2);
    this.temp(this.star[1], hot('#d9f4ff', 1.2), x, y, .75, .12, (o, k) => o.scale.setScalar(.42 * (1 - k * .8)));
    for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28; this.streak.add(hot('#d6f3ff', 1.1), { x, y, z: .8, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, drag: .9, life: .2, size: .035, long: .3 }); }
  }
  arc(x: number, y: number, dir: number, size: number, tilt: number, el: Element) {
    this.temp(this.slash, hot(PALETTE[el].mid, 1.05), x, y, .5, .15, (o, k) => { o.scale.set(size * dir * (.82 + k * .3), size * (1 - k * .75), 1); o.rotation.z = tilt * dir + k * .5 * dir; ((o as THREE.Mesh).material as THREE.Material).opacity = .7 * (1 - k); });
  }
  bolt(a: THREE.Vector3, b: THREE.Vector3, w: number, c: string, life = .12) {
    const n = 9, d = b.clone().sub(a), nx = -d.y, ny = d.x, pts: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, off = i && i < n ? (Math.random() - .5) * .34 : 0, x = a.x + d.x * t + nx * off, y = a.y + d.y * t + ny * off, l = d.length() || 1, ww = w * (1 - t * .7);
      pts.push(x - (nx / l) * ww, y - (ny / l) * ww, a.z, x + (nx / l) * ww, y + (ny / l) * ww, a.z);
      if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx);
    const m = this.temp(g, hot(c, 1.7), 0, 0, .1, life, (o, k) => { o.visible = Math.floor(k * 6) % 3 !== 1; }); m.userData.own = true;
  }
  dust(x: number, n: number, spread = 1) {
    for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; this.puff.add(new THREE.Color('#8d7a80'), { x: x + s * .15, y: .1, z: .35 + Math.random() * .3, vx: s * (1 + Math.random() * 2.6) * spread, vy: .3 + Math.random() * .9, drag: .9, life: .3 + Math.random() * .25, size: .13 + Math.random() * .2 }); }
  }
  debris(x: number, n: number) {
    for (let i = 0; i < n; i++) this.rock.add(new THREE.Color(i % 2 ? '#5f5260' : '#3e3442'), { x: x + (Math.random() - .5) * 1.2, y: .1, z: (Math.random() - .5) * 1.4, vx: (Math.random() - .5) * 6, vy: 3 + Math.random() * 5, vz: (Math.random() - .5) * 2, g: 15, life: .9 + Math.random() * .5, size: .05 + Math.random() * .12, spin: 8, bounce: true });
  }
  aura(x: number, y: number, h: number, el: Element, strong: boolean) {
    const p = PALETTE[el];
    for (let i = 0; i < (strong ? 4 : 1); i++) {
      const s = (Math.random() - .5) * 1.3;
      this.flame.add(hot(Math.random() < .5 ? p.mid : p.deep, 1.15), { x: x + s, y: y + Math.random() * h * .6, z: -.65 - Math.random() * .3, vx: -s * .8, vy: 2.4 + Math.random() * 2.5, drag: .98, life: .32 + Math.random() * .25, size: .15 + Math.random() * (strong ? .34 : .2), rot: (Math.random() - .5) * .3 });
    }
    if (el === 'storm' && Math.random() < (strong ? .6 : .14)) { const a = new THREE.Vector3(x + (Math.random() - .5), y + Math.random() * h, .55); this.bolt(a, a.clone().add(new THREE.Vector3((Math.random() - .5) * 1.1, (Math.random() - .5) * 1.1, 0)), .02, p.core, .1); }
  }
  trail(x: number, y: number, el: Element) {
    const p = PALETTE[el];
    if (el === 'ember') this.flame.add(hot(Math.random() < .5 ? p.deep : p.mid, 1.15), { x, y: y + (Math.random() - .5) * .4, z: -.1, vx: 0, vy: 1 + Math.random(), drag: .96, life: .35, size: .16 + Math.random() * .16, rot: (Math.random() - .5) * .5 });
    else this.streak.add(hot(p.mid, 1.3), { x, y: y + (Math.random() - .5) * .5, z: .1, vx: (Math.random() - .5) * 3, vy: (Math.random() - .5) * 3, life: .22, size: .04, long: .3 });
  }
  /** A steady brazier flame, and embers on the wind. */
  brazier(x: number, y: number, z: number) {
    for (let i = 0; i < 2; i++) this.flame.add(hot(i ? '#ff5a1c' : '#ffb04a', 1), { x: x + (Math.random() - .5) * .3, y: y + .1, z: z + .12, vx: (Math.random() - .4) * .3, vy: 1.2 + Math.random() * 1.1, drag: .98, life: .4 + Math.random() * .3, size: .13 + Math.random() * .13, rot: (Math.random() - .5) * .25 });
  }
  ember(x: number) { this.streak.add(hot(Math.random() < .75 ? '#ff7a2a' : '#3fe8d0', 1.6), { x: x + (Math.random() - .5) * 15, y: Math.random() * 1.5, z: -4 + Math.random() * 5.5, vx: .5 + Math.random() * 1.2, vy: .5 + Math.random() * 1.1, drag: .999, life: 2 + Math.random() * 2, size: .016 + Math.random() * .02 }); }
  /** Storm finale: bolts from the sky. */
  storm(x: number, power: number) {
    const p = PALETTE.storm, top = new THREE.Vector3(x + (Math.random() - .5) * 3, 7.5, .3), at = new THREE.Vector3(x + (Math.random() - .5) * 1.1, .05, .3);
    this.bolt(top, at, .13 * power, p.deep, .17); this.bolt(top, at, .08 * power, p.mid, .14); this.bolt(top, at, .045 * power, '#ffffff', .12);
    this.shock(at.x, .04, p.mid, 1.5, .3, true); this.dust(at.x, 3);
  }
  /** Ember finale: a torrent of fire from the mouth. */
  breath(m: THREE.Vector3, dir: number) {
    const p = PALETTE.ember;
    for (let i = 0; i < 7; i++) {
      const c = i < 2 ? hot(p.mid, .8) : i < 5 ? hot('#ff6a1c', .75) : hot(p.deep, .7), k = i < 2 ? .5 : 1;
      this.flame.add(c, { x: m.x + dir * .35, y: m.y, z: .1 + (6 - i) * .05, vx: dir * (13 + Math.random() * 6), vy: (Math.random() - .62) * 3.4 * k, drag: .985, life: .34 + Math.random() * .14, size: (.2 + Math.random() * .36) * (1.2 - k * .2), rot: dir * -1.57 + (Math.random() - .5) * .5 });
    }
  }

  private makeOrb(s: Shot): Orb {
    const o = new Orb(), p = PALETTE[s.element], r = s.r * MM;
    const layer = (c: string, k: number, size: number, amp: number, z: number) => {
      const mat = glowMat({ color: hot(c, k) });
      const n = mx_noise_float(positionLocal.mul(3.2).add(vec3(this.time.mul(7), this.time.mul(-5), 0)));
      mat.positionNode = positionLocal.add(normalLocal.mul(n.mul(amp)));
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), mat); m.scale.setScalar(size); m.position.z = z; o.group.add(m);
    };
    layer(p.deep, .55, r * 1.05, .55, -.3); layer(p.mid, .6, r * .78, .4, .1); layer(p.core, .8, r * .4, .22, .5);
    const halo = new THREE.Mesh(this.disc, this.discMat()); (halo.material as THREE.MeshBasicNodeMaterial).color.copy(hot(p.deep, .8)); halo.scale.setScalar(r * 2.8); halo.position.z = -.4; o.group.add(halo);
    const lamp = new THREE.PointLight(p.mid, 14, 6, 1.8); lamp.position.z = .6; o.group.add(lamp);
    if (s.element === 'ember') { const c = o.group.children; c[0].scale.x *= 1.5; c[0].position.x = -Math.sign(s.vx) * r * .4; c[1].scale.x *= 1.2; }
    this.group.add(o.group); return o;
  }
  shots(list: Shot[]) {
    for (const o of this.orbs.values()) o.used = false;
    for (const s of list) {
      let o = this.orbs.get(s); if (!o) this.orbs.set(s, (o = this.makeOrb(s)));
      o.used = true; o.group.position.set(s.x * MM, s.y * MM, 0);
      this.trail((s.x - Math.sign(s.vx) * s.r) * MM, s.y * MM, s.element); this.trail((s.x - Math.sign(s.vx) * s.r) * MM, s.y * MM, s.element);
    }
    for (const [s, o] of this.orbs) if (!o.used) { this.dispose(o.group); this.orbs.delete(s); }
  }
  private dispose(o: THREE.Object3D) {
    this.group.remove(o);
    o.traverse((m) => { const q = m as THREE.Mesh; if (q.isMesh) { (q.material as THREE.Material).dispose(); if (q.userData.own || q.geometry.type === 'IcosahedronGeometry') q.geometry.dispose(); } });
  }
  update(dt: number, time: number) {
    this.time.value = time;
    this.streak.update(dt); this.puff.update(dt); this.flame.update(dt); this.rock.update(dt);
    this.timed = this.timed.filter((e) => { e.t += dt; if (e.t >= e.life) { this.dispose(e.o); return false; } e.tick(e.o, e.t / e.life); return true; });
  }
}
