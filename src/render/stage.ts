import * as THREE from 'three/webgpu';
import {
  atan,
  attribute,
  color,
  float,
  floor,
  length,
  lights,
  mix,
  mx_noise_float,
  normalWorldGeometry,
  positionWorld,
  smoothstep,
  texture,
  uniform,
  uv,
  vec3,
  vec4,
} from 'three/tsl';
import { fetched } from '../depot';
import type { Locale } from '../lands';
import { LANDS } from './lands';
import { toView, type N } from './lands/kit';
import { slim, weld, weldable, type Slim } from './light';
import { Cracks, Quake } from './quake';
import { lay } from './strokes';
import { overgrown, sow, type Coat } from './crust';
import { load, unpack } from './unpack';

const image = async (name: string, srgb: boolean, repeat = false) => {
  const t = await fetched(`arena/${name}.webp`, (u) => new THREE.TextureLoader().loadAsync(u));
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  await unpack(t);
  return t;
};
/** An arena that has been built: its scenery, lamps and everything that moves by itself. */
interface Grown {
  group: THREE.Group;
  lamps: THREE.PointLight[];
  far: THREE.Mesh[];
  live: ((time: number, x: number, orbit: number) => void)[];
  struck: ((x: number, power: number) => void)[];
  lush: ((share: number) => void)[];
  thin: Slim;
  back: THREE.Texture;
}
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
  /** Where both fighters stand, for floors that answer to their steps. */
  private feet = uniform(new THREE.Vector4(-1, 0, 1, 0));
  private quake = new Quake();
  private cracks = new Cracks();
  private lines: THREE.Mesh;
  private rock!: THREE.Texture;
  private ring: THREE.Texture[] = [];
  private parts = new Map<string, THREE.Mesh>();
  private keys: THREE.Light[] = [];
  private next = 3;
  private grown = new Map<Locale, Promise<Grown>>();
  private here?: Grown;
  place?: Locale;
  private want?: Locale;
  private share = 1;
  /** Told what the arena on screen does that one can also hear; `x` in metres. */
  onsign = (_what: 'storm' | 'toll' | 'flock', _x: number, _k: number) => {};
  /** Told when an arena leaves memory. */
  onfree = (_: Locale) => {};
  /** What every arena is made of: the sculpted circle, rock and ruins. */
  private base?: Promise<void>;

  constructor() {
    const t: N = this.time;
    const lm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const q: N = uv().sub(0.5),
      ang: N = atan(q.y.mul(0.56), q.x).mul(28),
      rad: N = length(vec3(q.x, q.y.mul(0.56), 0));
    const on: N = smoothstep(0.4, 0.52, mx_noise_float(vec3(ang, floor(t.mul(16)).mul(3.1), 0)).add(rad.mul(1.1))).mul(this.rays);
    lm.colorNode = mix(color('#05040c'), this.dramaColor, on.mul(0.8));
    lm.opacityNode = this.drama.mul(mix(float(0.84), float(0.95), on));
    this.lines = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), lm);
    this.lines.position.set(0, 3, -9.6);
    this.lines.visible = false;
    this.lines.renderOrder = -1; // under every flame and spark
    this.group.add(this.lines, this.cracks.mesh);
  }

  private common() {
    return Promise.all([
      image('ring-color', true),
      image('ring-relief', false),
      image('rock-relief', false, true),
      load('arena/ruins.glb.gz'),
      image('turf', false, true),
      image('litter', false, true),
      image('growth', false, true),
      image('frost', false, true),
    ]).then(([c, r, rock, ruins, turf, litter, growth, frost]) => {
      lay(turf, litter);
      sow(growth, frost);
      this.ring = [c, r];
      this.rock = rock;
      ruins.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) this.parts.set(o.name, o as THREE.Mesh);
      });
    });
  }

  /** Sculpted rock for anything built of stone: triplanar relief, baked shadow, worn edges, optional bronze; `top` = what settles on it: moss, ash or snow. */
  private masonry(tint: string, scale: number, baked: boolean, inlay = 1, top: N = vec3(0.035, 0.075, 0.05), coat: Coat = {}) {
    const m = weldable(new THREE.MeshStandardNodeMaterial()),
      rock = this.rock,
      p: N = positionWorld.mul(uniform(scale)),
      n: N = normalWorldGeometry.normalize();
    const w0: N = n.abs().pow(vec3(5, 5, 5)),
      w: N = w0.div(w0.x.add(w0.y).add(w0.z)),
      a: N = texture(rock, p.zy),
      b: N = texture(rock, p.xz),
      c: N = texture(rock, p.xy);
    const d: N = vec3(0, a.y.sub(0.5), a.x.sub(0.5))
      .mul(w.x)
      .add(vec3(b.x.sub(0.5), 0, b.y.sub(0.5)).mul(w.y))
      .add(vec3(c.x.sub(0.5), c.y.sub(0.5), 0).mul(w.z));
    m.normalNode = toView(n.sub(d.mul(vec3(1, -1, 1)).mul(baked ? 1.5 : 0.8)).normalize());
    const h: N = a.z.mul(w.x).add(b.z.mul(w.y)).add(c.z.mul(w.z)),
      v: N = baked ? attribute('color', 'vec4') : vec4(1, 0, 0, 1),
      broad: N = mx_noise_float(positionWorld.mul(0.55)).mul(0.5).add(0.5);
    let col: N = (uniform(new THREE.Color(tint)) as N).mul(h.mul(1.5).add(0.28)).mul(broad.mul(0.5).add(0.72));
    col = col.add(vec3(0.16, 0.13, 0.12).mul(v.y).mul(h));
    const moss: N = smoothstep(0.35, 0.8, n.y.add(broad.mul(0.5)).sub(0.3)).mul(smoothstep(0.3, 0.7, h).mul(0.6).add(0.4));
    const grown = overgrown(col, positionWorld, n, moss, broad, top, coat);
    col = grown.paint;
    const br: N = smoothstep(0.35, 0.65, v.z)
        .mul(inlay)
        .mul(smoothstep(0.12, 0.3, h)),
      pat: N = smoothstep(0.45, 0.7, broad.mul(0.5).add(h.mul(0.5)));
    m.colorNode = mix(col, mix(vec3(0.62, 0.33, 0.13), vec3(0.1, 0.25, 0.2), pat), br).mul(v.x.mul(v.x).mul(0.85).add(0.15));
    m.metalnessNode = br;
    m.roughnessNode = mix(h.mul(-0.25).add(0.98), mix(float(0.3), float(0.7), pat), br);
    m.roughnessNode = (m.roughnessNode as N).add(grown.rough).clamp(0.05, 1);
    m.envMapIntensity = 0.75;
    return m;
  }

  private horizon(m: THREE.Material, g: THREE.Group, far: THREE.Mesh[]) {
    // Twice as tall as the painting: above it the last row of sky simply goes on, for cameras that look up.
    const geo = new THREE.PlaneGeometry(110, 88),
      at = geo.getAttribute('uv');
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) * 2);
    const f = new THREE.Mesh(geo, m);
    f.position.set(0, 30, -60);
    f.renderOrder = -5;
    g.add(f);
    far.push(f);
  }

  /** What a country outside of the ring needs from the workshop. */
  get lent() {
    return { t: this.time, rock: this.rock, feet: this.feet, blows: this.quake.blows };
  }
  /** Only the sun and the sky light the country, as they light every arena. */
  shine(root: THREE.Object3D) {
    const set = lights(this.keys);
    root.traverse((o) => {
      const m = (o as THREE.Mesh).material as any;
      if (m?.isMeshStandardNodeMaterial) m.lightsNode = set;
    });
  }
  /** Hides what stands near, so that only the painted horizon is left. */
  bare(on: boolean) {
    const n = this.here?.group.getObjectByName('near');
    if (n) n.visible = !on;
  }
  /** The painted sky of an arena that is in memory. */
  async sky(p: Locale) {
    return (await this.grown.get(p)!).back;
  }
  /** Builds an arena before anybody goes there. */
  async fetch(p: Locale) {
    let q = this.grown.get(p);
    if (!q) {
      this.grown.set(p, (q = this.settle(p)));
      q.catch(() => this.grown.delete(p));
    }
    await q;
  }
  /** Switches the arena; each is built on the first visit. If wishes overlap, the last one wins and the others answer false. */
  async go(p: Locale): Promise<boolean> {
    this.want = p;
    let q = this.grown.get(p);
    if (!q) q = this.settle(p);
    this.grown.delete(p);
    this.grown.set(p, q); // the freshest one stands last
    let g: Grown;
    try {
      g = await q;
    } catch (e) {
      this.grown.delete(p);
      throw e;
    }
    if (this.want !== p) return false;
    if (this.here) this.here.group.visible = false;
    if (this.here !== g) {
      this.quake.still();
      this.cracks.dress(LANDS[p].wound);
    }
    this.here = g;
    this.place = p;
    g.group.visible = true;
    this.sweep();
    return true;
  }
  private async settle(p: Locale): Promise<Grown> {
    await (this.base ??= this.common().catch((e) => {
      this.base = undefined;
      throw e;
    }));
    const g = new THREE.Group(),
      lamps: THREE.PointLight[] = [],
      far: THREE.Mesh[] = [],
      live: Grown['live'] = [],
      struck: Grown['struck'] = [],
      lush: Grown['lush'] = [];
    g.visible = false;
    const back = await LANDS[p].grow({
      g,
      t: this.time,
      storm: this.storm,
      rock: this.rock,
      ring: this.ring,
      parts: this.parts,
      lamps,
      paint: (n) => image(n, false),
      masonry: (...a) => this.masonry(...a),
      horizon: (m, o) => this.horizon(m, o, far),
      live,
      lush,
      feet: this.feet,
      blows: this.quake.blows,
      struck,
      sign: (...a) => this.onsign(...a),
    });
    weld(g);
    const thin = slim(g);
    lush.push((n) => thin.set(n));
    // Stone answers only to the key light and the lamps of its own place; the rim lights belong to the fighters.
    const set = lights([...this.keys, ...lamps]);
    g.traverse((o) => {
      const m = (o as THREE.Mesh).material as any;
      if (m?.isMeshStandardNodeMaterial) m.lightsNode = set;
    });
    for (const f of lush) f(this.share);
    this.group.add(g);
    return { group: g, lamps, far, live, struck, lush, back, thin };
  }
  private sweep() {
    for (const p of [...this.grown.keys()]) {
      if (this.grown.size <= KEEP) return;
      if (p === this.place || p === this.want) continue;
      const q = this.grown.get(p)!;
      this.grown.delete(p);
      void q.then(
        (o) => {
          const shared = new Set([...this.parts.values()].map((m) => m.geometry));
          o.group.removeFromParent();
          o.back.dispose();
          o.thin.free();
          this.onfree(p);
          o.group.traverse((x) => {
            const m = x as THREE.InstancedMesh;
            if (!m.isMesh) return;
            if (!shared.has(m.geometry)) m.geometry.dispose();
            (m.material as THREE.Material).dispose();
            if (m.isInstancedMesh) m.dispose();
          });
        },
        () => {},
      );
    }
  }
  /** Lights that fall on the scenery; must be known before the first arena is built. */
  lit(from: THREE.Light[]) {
    this.keys = from;
  }
  /** Share of grass and other small things that is drawn. */
  lush(k: number) {
    this.share = k;
    for (const q of this.grown.values())
      void q.then(
        (g) => {
          for (const f of g.lush) f(k);
        },
        () => {},
      );
  }

  /** A blow that shakes the floor at `x`; one that brings a body down hard also cracks it. */
  strike(x: number, power: number, crack = power >= 0.8) {
    this.quake.strike(x, power);
    if (crack && this.pan === null) this.cracks.open(x, power);
    for (const f of this.here?.struck ?? []) f(x, power);
  }
  /** A new fight begins on a whole floor. */
  mend() {
    this.quake.still();
    this.cracks.still();
  }
  /** How far the painted world slides along with the camera: mountains hundreds of metres away hardly move. */
  slide = 0;
  /** The painting follows an adventurer who walks for miles; null = the arena stands still. */
  pan: number | null = null;
  update(time: number, dt: number, camX: number, orbit: number, stand: readonly [number, number, number, number]) {
    this.time.value = time;
    this.slide = (this.pan ?? camX * 0.72) - Math.tan(orbit) * 44;
    this.quake.update(dt);
    this.cracks.update(dt);
    const near = 1 - Math.exp(-dt * 9),
      { x, y, z, w } = this.feet.value;
    this.feet.value.set(x + (stand[0] - x) * near, y + (stand[1] - y) * near, z + (stand[2] - z) * near, w + (stand[3] - w) * near);
    this.next -= dt;
    if (this.next < 0) {
      this.storm.value = 0.5 + Math.random() * 0.5;
      this.onsign('storm', 3, this.storm.value);
      this.next = Math.random() < 0.3 ? 0.14 : 4 + Math.random() * 7;
    }
    this.storm.value *= Math.exp(-dt * 6);
    this.lines.visible = this.drama.value > 0.02;
    this.lines.position.x = camX - Math.sin(orbit) * 9.6;
    this.lines.rotation.y = orbit;
    const { here, place } = this;
    if (!here || !place) return;
    const { lamp } = LANDS[place];
    here.lamps.forEach((l, i) => {
      const k = l.userData.power as number;
      l.intensity = lamp ? lamp(i, k, time, this.storm.value, this.quake.jolt) : k * (1 + Math.sin(time * 2.1 + i) * 0.18);
    });
    for (const f of here.live) f(time, camX, orbit);
    for (const f of here.far) {
      f.position.x = this.slide;
      f.rotation.y = orbit * 0.7;
    }
  }
}
