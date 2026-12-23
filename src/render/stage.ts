import * as THREE from 'three/webgpu';
import { atan, attribute, color, float, floor, length, lights, mix, mx_noise_float, normalWorldGeometry, positionWorld, smoothstep, texture, uniform, uv, vec3, vec4 } from 'three/tsl';
import { fetched } from '../depot';
import type { Place } from '../lands';
import { LANDS } from './lands';
import { toView, type N } from './lands/kit';
import { weld, weldable } from './light';
import { load, unpack } from './rig';

const image = async (name: string, srgb: boolean, repeat = false) => {
  const t = await fetched(`arena/${name}.webp`, (u) => new THREE.TextureLoader().loadAsync(u)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; await unpack(t); return t;
};
/** An arena that has been built: its scenery, lamps and everything that moves by itself. */
interface Grown { group: THREE.Group; lamps: THREE.PointLight[]; far: THREE.Mesh[]; live: ((time: number, x: number, orbit: number) => void)[]; lush: ((share: number) => void)[]; back: THREE.Texture }
/** Arenas kept in memory at once. The one seen longest ago makes room for a new one. */
const KEEP = 3;

/** The arenas: one is on screen, the last few wait nearby, and all others exist only as files. */
export class Stage {
  readonly group = new THREE.Group();
  readonly time = uniform(0);
  /** 0..1: the world darkens and speed lines appear during cinematics. */
  readonly drama = uniform(0);
  /** 1 = speed lines, 0 = only a darkened sky, so the light of a finale stands out. */
  readonly rays = uniform(1);
  readonly dramaColor = uniform(new THREE.Color('#4dffc3'));
  /** Brightness of distant lightning. */
  readonly storm = uniform(0);
  private lines: THREE.Mesh; private rock!: THREE.Texture; private ring: THREE.Texture[] = []; private parts = new Map<string, THREE.Mesh>(); private keys: THREE.Light[] = []; private next = 3;
  private grown = new Map<Place, Promise<Grown>>(); private here?: Grown; place?: Place; private want?: Place; private share = 1;
  /** Told when an arena leaves memory. */
  onfree = (_: Place) => {};
  /** What every arena is made of: the sculpted circle, rock and ruins. */
  private base?: Promise<void>;

  constructor() {
    const t: N = this.time;
    const lm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const q: N = uv().sub(.5), ang: N = atan(q.y.mul(.56), q.x).mul(28), rad: N = length(vec3(q.x, q.y.mul(.56), 0));
    const on: N = smoothstep(.4, .52, mx_noise_float(vec3(ang, floor(t.mul(16)).mul(3.1), 0)).add(rad.mul(1.1))).mul(this.rays);
    lm.colorNode = mix(color('#05040c'), this.dramaColor, on.mul(.8)); lm.opacityNode = this.drama.mul(mix(float(.84), float(.95), on));
    this.lines = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), lm); this.lines.position.set(0, 3, -9.6); this.lines.visible = false; this.lines.renderOrder = -1;   // under every flame and spark
    this.group.add(this.lines);
  }

  private common() {
    return Promise.all([image('ring-color', true), image('ring-relief', false), image('rock-relief', false, true), load('arena/ruins.glb.gz')]).then(([c, r, rock, ruins]) => {
      this.ring = [c, r]; this.rock = rock; ruins.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) this.parts.set(o.name, o as THREE.Mesh); });
    });
  }

  /** Sculpted rock for anything built of stone: triplanar relief, baked shadow, worn edges, optional bronze; `top` = what settles on it: moss, ash or snow. */
  private masonry(tint: string, scale: number, baked: boolean, inlay = 1, top: N = vec3(.035, .075, .05)) {
    const m = weldable(new THREE.MeshStandardNodeMaterial()), rock = this.rock, p: N = positionWorld.mul(uniform(scale)), n: N = normalWorldGeometry.normalize();
    const w0: N = n.abs().pow(vec3(5, 5, 5)), w: N = w0.div(w0.x.add(w0.y).add(w0.z)), a: N = texture(rock, p.zy), b: N = texture(rock, p.xz), c: N = texture(rock, p.xy);
    const d: N = vec3(0, a.y.sub(.5), a.x.sub(.5)).mul(w.x).add(vec3(b.x.sub(.5), 0, b.y.sub(.5)).mul(w.y)).add(vec3(c.x.sub(.5), c.y.sub(.5), 0).mul(w.z));
    m.normalNode = toView(n.sub(d.mul(vec3(1, -1, 1)).mul(baked ? 1.5 : .8)).normalize());
    const h: N = a.z.mul(w.x).add(b.z.mul(w.y)).add(c.z.mul(w.z)), v: N = baked ? attribute('color', 'vec4') : vec4(1, 0, 0, 1), broad: N = mx_noise_float(positionWorld.mul(.55)).mul(.5).add(.5);
    let col: N = (uniform(new THREE.Color(tint)) as N).mul(h.mul(1.5).add(.28)).mul(broad.mul(.5).add(.72)); col = col.add(vec3(.16, .13, .12).mul(v.y).mul(h));
    const moss: N = smoothstep(.35, .8, n.y.add(broad.mul(.5)).sub(.3)).mul(smoothstep(.3, .7, h)).mul(.55); col = mix(col, top, moss);
    const br: N = smoothstep(.35, .65, v.z).mul(inlay).mul(smoothstep(.12, .3, h)), pat: N = smoothstep(.45, .7, broad.mul(.5).add(h.mul(.5)));
    m.colorNode = mix(col, mix(vec3(.62, .33, .13), vec3(.10, .25, .20), pat), br).mul(v.x.mul(v.x).mul(.85).add(.15)); m.metalnessNode = br; m.roughnessNode = mix(h.mul(-.25).add(.98), mix(float(.3), float(.7), pat), br); m.envMapIntensity = .75; return m;
  }

  private horizon(m: THREE.Material, g: THREE.Group, far: THREE.Mesh[]) {
    // Twice as tall as the painting: above it the last row of sky simply goes on, for cameras that look up.
    const geo = new THREE.PlaneGeometry(110, 88), at = geo.getAttribute('uv'); for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) * 2);
    const f = new THREE.Mesh(geo, m); f.position.set(0, 30, -60); f.renderOrder = -5; g.add(f); far.push(f);
  }

  /** The painted sky of an arena that is in memory. */
  async sky(p: Place) { return (await this.grown.get(p)!).back; }
  /** Switches the arena; each is built on the first visit. If wishes overlap, the last one wins and the others answer false. */
  async go(p: Place): Promise<boolean> {
    this.want = p; let q = this.grown.get(p); if (!q) q = this.settle(p);
    this.grown.delete(p); this.grown.set(p, q);   // the freshest one stands last
    let g: Grown; try { g = await q; } catch (e) { this.grown.delete(p); throw e; }
    if (this.want !== p) return false;
    if (this.here) this.here.group.visible = false; this.here = g; this.place = p; g.group.visible = true; this.sweep(); return true;
  }
  private async settle(p: Place): Promise<Grown> {
    await (this.base ??= this.common().catch((e) => { this.base = undefined; throw e; })); const g = new THREE.Group(), lamps: THREE.PointLight[] = [], far: THREE.Mesh[] = [], live: Grown['live'] = [], lush: Grown['lush'] = []; g.visible = false;
    const back = await LANDS[p].grow({ g, t: this.time, storm: this.storm, rock: this.rock, ring: this.ring, parts: this.parts, lamps, paint: (n) => image(n, false), masonry: (...a) => this.masonry(...a), horizon: (m, o) => this.horizon(m, o, far), live, lush }); weld(g);
    // Stone answers only to the key light and the lamps of its own place; the rim lights belong to the fighters.
    const set = lights([...this.keys, ...lamps]); g.traverse((o) => { const m = (o as THREE.Mesh).material as any; if (m?.isMeshStandardNodeMaterial) m.lightsNode = set; });
    for (const f of lush) f(this.share); this.group.add(g); return { group: g, lamps, far, live, lush, back };
  }
  private sweep() {
    for (const p of [...this.grown.keys()]) {
      if (this.grown.size <= KEEP) return; if (p === this.place || p === this.want) continue;
      const q = this.grown.get(p)!; this.grown.delete(p);
      void q.then((o) => {
        const shared = new Set([...this.parts.values()].map((m) => m.geometry)); o.group.removeFromParent(); o.back.dispose(); this.onfree(p);
        o.group.traverse((x) => { const m = x as THREE.InstancedMesh; if (!m.isMesh) return; if (!shared.has(m.geometry)) m.geometry.dispose(); (m.material as THREE.Material).dispose(); if (m.isInstancedMesh) m.dispose(); });
      }, () => {});
    }
  }
  /** Lights that fall on the scenery; must be known before the first arena is built. */
  lit(from: THREE.Light[]) { this.keys = from; }
  /** Share of grass and other small things that is drawn. */
  lush(k: number) { this.share = k; for (const q of this.grown.values()) void q.then((g) => { for (const f of g.lush) f(k); }, () => {}); }

  update(time: number, dt: number, camX: number, orbit: number) {
    this.time.value = time; this.next -= dt;
    if (this.next < 0) { this.storm.value = .5 + Math.random() * .5; this.next = Math.random() < .3 ? .14 : 4 + Math.random() * 7; }
    this.storm.value *= Math.exp(-dt * 6); this.lines.visible = this.drama.value > .02; this.lines.position.x = camX - Math.sin(orbit) * 9.6; this.lines.rotation.y = orbit;
    const { here, place } = this; if (!here || !place) return; const { lamp } = LANDS[place];
    here.lamps.forEach((l, i) => { const k = l.userData.power as number; l.intensity = lamp ? lamp(i, k, time, this.storm.value) : k * (1 + Math.sin(time * 2.1 + i) * .18); });
    for (const f of here.live) f(time, camX, orbit);
    for (const f of here.far) { f.position.x = camX * .72 - Math.tan(orbit) * 44; f.rotation.y = orbit * .7; }   // mountains hundreds of metres away hardly move
  }
}
