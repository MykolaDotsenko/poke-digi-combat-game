import * as THREE from 'three/webgpu';
import { atan, attribute, cameraViewMatrix, color, exp, float, floor, length, lights, mix, mx_fractal_noise_float, mx_noise_float, normalWorldGeometry, positionLocal, positionWorld, sin, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import backdropUrl from '../assets/arena/backdrop.webp?inline';
import meadowUrl from '../assets/arena/meadow.webp?inline';
import ringColorUrl from '../assets/arena/ring-color.webp?inline';
import ringReliefUrl from '../assets/arena/ring-relief.webp?inline';
import rockUrl from '../assets/arena/rock-relief.webp?inline';
import ruinsUrl from '../assets/arena/ruins.glb.gz?inline';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { load } from './rig';
import { PLACES, type Place } from '../journey';
import { forge, mere, rift, type Grow } from './lands';

type N = any;
/** Lamp positions; the view hangs flames on them. */
export const FIRES: [number, number, number][] = [[-5.1, 1.75, -3.4], [5.1, 1.75, -3.4]];
/** Half the width of the sculpted floor map, in metres. */
const HALF = 9.4;
const image = async (url: string, srgb: boolean, repeat = false) => {
  const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const toView = (n: N): N => cameraViewMatrix.mul(vec4(n, 0)).xyz.normalize();

/** Lightning rods of the meadow: foot x, height, foot z. */
export const RODS: [number, number, number][] = [[-5.4, 4.6, -3.6], [5.4, 4.6, -3.6]];

/** Arenas built elsewhere and grown on the first visit. */
const LANDS: Partial<Record<Place, Grow>> = { forge, mere, rift };

/** The arenas. Two live here: an old weather temple above the clouds, and the storm meadows where masts of the forgotten network still burn. */
export class Stage {
  readonly group = new THREE.Group();
  private lands = Object.fromEntries(PLACES.map((p) => [p, new THREE.Group()])) as Record<Place, THREE.Group>; readonly temple = this.lands.temple; readonly meadow = this.lands.meadow; place: Place = 'temple';
  private parts = new Map<string, THREE.Mesh>(); private ring!: THREE.Texture[]; private grown: Partial<Record<Place, Promise<void>>> = {}; private live: Partial<Record<Place, ((time: number) => void)[]>> = {}; private keys: THREE.Light[] = [];
  readonly time = uniform(0);
  /** 0..1: the world darkens and speed lines appear during cinematics. */
  readonly drama = uniform(0);
  /** 1 = speed lines, 0 = only a darkened sky, so the light of a finale stands out. */
  readonly rays = uniform(1);
  readonly dramaColor = uniform(new THREE.Color('#4dffc3'));
  /** Brightness of distant lightning. */
  readonly storm = uniform(0);
  /** The painted world, also used for reflections. */
  backdrop!: Record<Place, THREE.Texture>;
  private far: THREE.Mesh[] = []; private lines: THREE.Mesh; private shards!: THREE.InstancedMesh; private seeds: number[][] = []; private rock!: THREE.Texture;
  private lamps = Object.fromEntries(PLACES.map((p) => [p, []])) as unknown as Record<Place, THREE.PointLight[]>; private next = 3; private o = new THREE.Object3D();
  readonly ready: Promise<void>;

  constructor() {
    const g = this.temple, t: N = this.time; for (const p of PLACES) { this.lands[p].visible = p === 'temple'; this.group.add(this.lands[p]); }
    // thin cloud drifting past the edge of the ring
    for (const [z, y, s, k] of [[-26, -4.6, 1, .55], [-12.5, -2.7, 1.7, .42]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(80, 7), new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false })), u: N = uv();
      const n: N = mx_fractal_noise_float(vec3(u.x.mul(11).add(t.mul(.035 * s)), u.y.mul(2.1), t.mul(.04).add(s)), 4).mul(.5).add(.5);
      m.material.colorNode = mix(color('#3a2136'), color('#e08a5a'), smoothstep(.35, .8, n).mul(u.y)); m.material.opacityNode = smoothstep(.36, .8, n).mul(smoothstep(0, .45, u.y)).mul(smoothstep(1, .5, u.y)).mul(k);
      m.position.set(0, y, z); g.add(m);
    }
    const bronze = new THREE.MeshStandardNodeMaterial({ metalness: 1 });
    { const n: N = mx_fractal_noise_float(positionWorld.mul(5), 4).mul(.5).add(.5), pat: N = smoothstep(.5, .72, n); bronze.colorNode = mix(vec3(.62, .33, .13), vec3(.10, .25, .20), pat.mul(.8)).mul(n.mul(.6).add(.6)); bronze.roughnessNode = mix(.24, .72, pat); }
    for (const [x, y, z] of FIRES) {
      const o = new THREE.Group(); o.position.set(x, 0, z);
      const p = [[.36, 0], [.36, .05], [.28, .1], [.12, .16], [.075, .3], [.095, .42], [.06, .5], [.055, y - .62], [.1, y - .52], [.07, y - .44], [.2, y - .36], [.38, y - .2], [.46, y - .04], [.49, y], [.44, y], [.3, y - .14], [0, y - .16]].map(([a, b]) => new THREE.Vector2(a, b));
      const q = new THREE.Mesh(new THREE.LatheGeometry(p, 40), bronze); q.castShadow = q.receiveShadow = true; o.add(q);
      for (let i = 0; i < 3; i++) { const h = new THREE.Mesh(new THREE.TorusGeometry(.09, .018, 8, 20), bronze), a = i * 2.094 + .5; h.position.set(Math.cos(a) * .47, y - .16, Math.sin(a) * .47); h.rotation.y = -a; o.add(h); }
      const l = new THREE.PointLight('#ff8a3c', 26, 11, 1.7); l.position.set(0, y + .55, .3); o.add(l); this.lamps.temple.push(l); g.add(o);
    }
    for (let i = 0; i < 60; i++) { const r = (k: number) => ((Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1 + 1) % 1; this.seeds.push([r(1), r(2), r(3), r(4), r(5)]); }

    const lm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const q: N = uv().sub(.5), ang: N = atan(q.y.mul(.56), q.x).mul(28), rad: N = length(vec3(q.x, q.y.mul(.56), 0));
    const on: N = smoothstep(.4, .52, mx_noise_float(vec3(ang, floor(t.mul(16)).mul(3.1), 0)).add(rad.mul(1.1))).mul(this.rays);
    lm.colorNode = mix(color('#05040c'), this.dramaColor, on.mul(.8)); lm.opacityNode = this.drama.mul(mix(float(.84), float(.95), on));
    this.lines = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), lm); this.lines.position.set(0, 3, -9.6); this.lines.visible = false; this.lines.renderOrder = -1;   // under every flame and spark
     this.group.add(this.lines);
    this.ready = this.build();
  }

  /** Sculpted rock for anything built of stone: triplanar relief, baked shadow, worn edges, optional bronze; `top` = what settles on it: moss, ash or snow. */
  private masonry(tint: string, scale: number, baked: boolean, inlay = 1, top: N = vec3(.035, .075, .05)) {
    const m = new THREE.MeshStandardNodeMaterial(), rock = this.rock, p: N = positionWorld.mul(scale), n: N = normalWorldGeometry.normalize();
    const w0: N = n.abs().pow(vec3(5, 5, 5)), w: N = w0.div(w0.x.add(w0.y).add(w0.z)), a: N = texture(rock, p.zy), b: N = texture(rock, p.xz), c: N = texture(rock, p.xy);
    const d: N = vec3(0, a.y.sub(.5), a.x.sub(.5)).mul(w.x).add(vec3(b.x.sub(.5), 0, b.y.sub(.5)).mul(w.y)).add(vec3(c.x.sub(.5), c.y.sub(.5), 0).mul(w.z));
    m.normalNode = toView(n.sub(d.mul(vec3(1, -1, 1)).mul(baked ? 1.5 : .8)).normalize());
    const h: N = a.z.mul(w.x).add(b.z.mul(w.y)).add(c.z.mul(w.z)), v: N = baked ? attribute('color', 'vec4') : vec4(1, 0, 0, 1), broad: N = mx_noise_float(positionWorld.mul(.55)).mul(.5).add(.5);
    let col: N = color(tint).mul(h.mul(1.5).add(.28)).mul(broad.mul(.5).add(.72)); col = col.add(vec3(.16, .13, .12).mul(v.y).mul(h));
    const moss: N = smoothstep(.35, .8, n.y.add(broad.mul(.5)).sub(.3)).mul(smoothstep(.3, .7, h)).mul(.55); col = mix(col, top, moss);
    const br: N = smoothstep(.35, .65, v.z).mul(inlay).mul(smoothstep(.12, .3, h)), pat: N = smoothstep(.45, .7, broad.mul(.5).add(h.mul(.5)));
    m.colorNode = mix(col, mix(vec3(.62, .33, .13), vec3(.10, .25, .20), pat), br).mul(v.x.mul(v.x).mul(.85).add(.15)); m.metalnessNode = br; m.roughnessNode = mix(h.mul(-.25).add(.98), mix(float(.3), float(.7), pat), br); m.envMapIntensity = .75; return m;
  }

  private async build() {
    const g = this.temple, t: N = this.time, [back, ringC, ringR, rock, ruins] = await Promise.all([image(backdropUrl, false), image(ringColorUrl, true), image(ringReliefUrl, false), image(rockUrl, false, true), load(ruinsUrl)]);
    this.backdrop = Object.fromEntries(PLACES.map((p) => [p, back])) as Record<Place, THREE.Texture>; this.rock = rock; this.ring = [ringC, ringR];
    // ---- the far world ----
    const bm = new THREE.MeshBasicNodeMaterial({ depthWrite: false, fog: false });
    {
      const u: N = uv(), low: N = smoothstep(.62, .2, u.y), flow: N = vec2(mx_noise_float(vec3(u.x.mul(26).add(t.mul(.05)), u.y.mul(16), t.mul(.05))), mx_noise_float(vec3(u.x.mul(26), u.y.mul(16).sub(t.mul(.04)), t.mul(.05).add(9))));
      const s: N = texture(back, u.add(flow.mul(low.mul(.0022).add(.0002)))).rgb; let c: N = s.pow(vec3(2.2, 2.2, 2.2)).mul(2.05);
      const x: N = u.x.mul(2.5), off: N = mx_noise_float(vec3(u.y.mul(9), 2, t.mul(.12))).mul(.05).add(mx_noise_float(vec3(u.y.mul(38), 7, 0)).mul(.016)).add(mx_noise_float(vec3(u.y.mul(130), 3, floor(t.mul(9)))).mul(.0035));
      const d: N = x.sub(1.62).sub(off).abs(), span: N = smoothstep(.42, .6, u.y).mul(smoothstep(.97, .74, u.y)), lum: N = s.dot(vec3(.3, .5, .2));
      c = c.add(vec3(.30, .20, 1).mul(exp(d.mul(-7))).mul(span).mul(lum.mul(1.6).add(.12))).add(vec3(.1, .85, .72).mul(exp(d.mul(-42))).mul(span).mul(.9)).add(vec3(.9, 1, .97).mul(step(d, span.mul(.0085))).mul(3.4));
      const near: N = exp(x.sub(1.75).abs().mul(-2.2)); c = c.add(vec3(.55, .6, 1).mul(this.storm).mul(near).mul(lum.mul(lum)).mul(3));
      bm.colorNode = c;
    }
    this.horizon(bm, g);

    // ---- the ring ----
    const fm = new THREE.MeshStandardNodeMaterial();
    {
      const p: N = positionWorld, at: N = vec2(p.x.div(HALF * 2).add(.5), p.z.div(HALF * -2).add(.5)), c: N = texture(ringC, at).rgb, r: N = texture(ringR, at), k: N = texture(rock, p.xz.mul(1.35)), k2: N = texture(rock, p.xz.mul(.42).add(.3));
      const dry: N = smoothstep(.2, .6, r.z), s: N = r.xy.sub(.5).mul(2.1).add(k.xy.sub(.5).mul(dry).mul(.85)).add(k2.xy.sub(.5).mul(dry).mul(.35));
      const ripple: N = vec2(mx_noise_float(vec3(p.xz.mul(5), t.mul(.5))), mx_noise_float(vec3(p.xz.mul(5), t.mul(.5).add(7)))).mul(dry.oneMinus()).mul(.012);
      fm.normalNode = toView(vec3(s.x.add(ripple.x).negate(), 1, s.y.add(ripple.y).negate()).normalize());
      const hot: N = smoothstep(.18, .6, c.r.sub(c.b.mul(2.2)).sub(c.g.mul(.7))), gold: N = smoothstep(.08, .22, c.r.sub(c.b.mul(1.6))).mul(smoothstep(.62, .42, r.z)).mul(hot.oneMinus());
      fm.colorNode = c.mul(k.z.mul(.7).add(.62)).mul(1.12); fm.roughnessNode = r.z.mul(k.z.mul(-.16).add(1.06)).clamp(.07, 1); fm.metalnessNode = gold.mul(.9);
      fm.emissiveNode = vec3(1, .19, .022).mul(hot).mul(sin(t.mul(1.5).add(p.x.mul(1.7)).add(p.z)).mul(.3).add(1)).mul(2.6); fm.envMapIntensity = .85;
    }
    const deck = new THREE.Mesh(new THREE.CircleGeometry(9.32, 96).rotateX(-Math.PI / 2), fm); deck.receiveShadow = true; g.add(deck);

    // ---- masonry ----
    const { parts } = this; ruins.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) parts.set(o.name, o as THREE.Mesh); });
    const wall = this.masonry('#8c7880', .5, true), cliff = this.masonry('#5c4c58', .16, true);
    const put = (n: string, x: number, y: number, z: number, turn = 0, s = 1, m = wall) => { const q = new THREE.Mesh(parts.get(n)!.geometry, m); q.position.set(x, y, z); q.rotation.y = turn; q.scale.setScalar(s); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    const crag = put('crag', 0, 0, 0, 0, 1, cliff), cp = crag.geometry.attributes.position;
    for (let i = 0; i < cp.count; i++) if (Math.hypot(cp.getX(i), cp.getZ(i)) < 9.2) cp.setY(i, Math.min(cp.getY(i), -.35)); else cp.setY(i, Math.min(cp.getY(i), .02));
    put('pillarA', -8.15, -.05, -3.6, .3); put('pillarA', 8.15, -.05, -3.6, 1.3); put('pillarB', 3.35, -.05, -8.1, .6); put('pillarC', -2.9, -.05, -8.3, 2.2);
    const fallen = put('pillarC', 1.2, .5, -8.5, 0, .82); fallen.rotation.set(0, .35, Math.PI / 2 - .05);
    for (let i = 0; i < 34; i++) { const [a, b, c, d] = this.seeds[i], an = Math.PI * (1.06 + a * .88), r = 7.9 + b * 1.1, q = put(`rock${i % 3}`, Math.cos(an) * r, .02 + c * .06, Math.sin(an) * r, d * 6, .22 + c * c * .95); q.rotation.x = d * 3; }
    put('plinth', -5.9, -1, -7.3, .42, .95); put('plinth', 5.9, -1, -7.3, -.42, .95);

    // ---- fragments of the other side drifting out of the rift ----
    const sm = new THREE.MeshStandardNodeMaterial({ color: '#5b4a66', roughness: .85, flatShading: true }); sm.emissiveNode = vec3(.1, .8, .68).mul(smoothstep(.05, .0, mx_noise_float(positionLocal.mul(4)).abs())).mul(1.2);
    this.shards = new THREE.InstancedMesh(parts.get('rock1')!.geometry, sm, 60); this.shards.frustumCulled = false; g.add(this.shards);

    // ---- war cloth on the tall pillars ----
    for (const x of [-8.15, 8.15]) {
      const cm = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: .92 }), p: N = positionLocal, u: N = uv();
      cm.positionNode = p.add(vec3(sin(p.y.mul(2).add(t.mul(1.9))).mul(.07), 0, sin(p.y.mul(2.4).add(p.x.mul(3)).add(t.mul(2.7))).mul(.17)).mul(float(1).sub(u.y)));
      const weave: N = sin(u.x.mul(420)).mul(sin(u.y.mul(1100))).mul(.12).add(.9), stain: N = mx_fractal_noise_float(vec3(u.x.mul(4), u.y.mul(9), x), 4).mul(.5).add(.5), hem: N = step(.44, u.x.sub(.5).abs());
      const e: N = vec2(u.x.sub(.5), u.y.sub(.58).mul(2.8)), sign: N = smoothstep(.035, .02, length(e).sub(.27).abs()).max(smoothstep(.03, .015, e.x.abs().add(e.y.abs()).sub(.13).abs()));
      cm.colorNode = mix(color(x < 0 ? '#4a1f86' : '#8f1f14'), color('#c98a3a'), hem.max(sign).mul(.9)).mul(weave).mul(stain.mul(.9).add(.35)).mul(mix(1, .3, smoothstep(.4, .02, u.y)));
      cm.maskNode = u.y.greaterThan(mx_noise_float(vec3(u.x.mul(9), x, 0)).mul(.13).add(.12));
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 3.1, 8, 20), cm); cl.position.set(x, 3.6, -2.92); cl.castShadow = true; g.add(cl);
    }
  }

  private horizon(m: THREE.Material, g: THREE.Group) {
    // Twice as tall as the painting: above it the last row of sky simply goes on, for cameras that look up.
    const geo = new THREE.PlaneGeometry(110, 88), at = geo.getAttribute('uv'); for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) * 2);
    const f = new THREE.Mesh(geo, m); f.position.set(0, 30, -60); f.renderOrder = -5; g.add(f); this.far.push(f); }

  private want: Place = 'temple';
  /** Switches the arena; all but the temple are grown on the first visit. The last wish wins if several overlap. */
  async go(p: Place) {
    this.want = p; if (p !== 'temple') await (this.grown[p] ??= p === 'meadow' ? this.grow() : this.settle(p, LANDS[p]!)); if (this.want !== p) return;
    this.place = p; for (const q of PLACES) this.lands[q].visible = q === p;
  }
  private async settle(p: Place, grow: Grow) {
    const live: ((time: number) => void)[] = (this.live[p] = []);
    this.backdrop[p] = await grow({ g: this.lands[p], t: this.time, storm: this.storm, rock: this.rock, ring: this.ring, parts: this.parts, lamps: this.lamps[p], paint: (u) => image(u, false), masonry: (...a) => this.masonry(...a), horizon: (m, g) => this.horizon(m, g), live }); this.lit(this.keys);
  }

  private grass?: THREE.InstancedMesh; private thick = 1;
  /** Share of the grass that is drawn. */
  lush(k: number) { this.thick = k; if (this.grass) this.grass.count = Math.round(this.grass.instanceMatrix.count * k); }

  private async grow() {
    const g = this.meadow, t: N = this.time, { rock, parts } = this, [ringC, ringR] = this.ring, back = await image(meadowUrl, false); this.backdrop.meadow = back;
    /** Gusts roll over the grass as bands of light. */
    const gust = (p: N): N => mx_noise_float(vec3(p.x.mul(.32).sub(t.mul(.75)), p.z.mul(.5), t.mul(.12))).mul(.5).add(.5);
    {
      const bm = new THREE.MeshBasicNodeMaterial({ depthWrite: false, fog: false }), u: N = uv(), field: N = smoothstep(.375, .33, u.y), w: N = mx_noise_float(vec3(u.x.mul(46).sub(t.mul(.5)), u.y.mul(150), t.mul(.1)));
      const s: N = texture(back, u.add(vec2(t.mul(.00004), 0)).add(vec2(w.mul(field).mul(.0007), w.mul(field).mul(.0009)))).rgb; let c: N = s.pow(vec3(2.2, 2.2, 2.2)).mul(2.9); c = c.mul(w.mul(field).mul(.22).add(1));
      // lightning lights the thunderhead from inside
      const cell: N = exp(length(vec2(u.x.sub(.66).mul(4), u.y.sub(.62).mul(5))).mul(-1.5)); c = c.add(vec3(.75, .8, 1).mul(this.storm).mul(cell).mul(s.b.mul(1.5).add(.2)).mul(1.5)); bm.colorNode = c; this.horizon(bm, g);
    }
    // ---- the old circle, half swallowed by the meadow ----
    const fm = new THREE.MeshStandardNodeMaterial();
    {
      const p: N = positionWorld, at: N = vec2(p.x.div(HALF * 2).add(.5), p.z.div(HALF * -2).add(.5)), c: N = texture(ringC, at).rgb, r: N = texture(ringR, at), k: N = texture(rock, p.xz.mul(1.35)), k2: N = texture(rock, p.xz.mul(.42).add(.3));
      const s: N = r.xy.sub(.5).mul(1.8).add(k.xy.sub(.5).mul(.9)).add(k2.xy.sub(.5).mul(.4)), n: N = mx_fractal_noise_float(vec3(p.x.mul(.7), p.z.mul(.7), 3), 4).mul(.5).add(.5), far: N = length(p.xz);
      const hot: N = smoothstep(.18, .6, c.r.sub(c.b.mul(2.2)).sub(c.g.mul(.7))), grey: N = c.dot(vec3(.3, .5, .2));
      const soil: N = smoothstep(.5, .72, n.add(smoothstep(4.5, 9, far).mul(.38))).mul(hot.oneMinus()), moss: N = smoothstep(.42, .62, n.add(k.z.mul(.2))).mul(.7);
      fm.normalNode = toView(vec3(s.x.negate(), 1, s.y.negate()).normalize());
      const stone: N = mix(vec3(.70, .67, .60).mul(grey.mul(2.9).add(.12)), vec3(.16, .19, .06), moss), earth: N = mix(vec3(.13, .085, .045), vec3(.26, .22, .07), k2.z);
      fm.colorNode = mix(stone.mul(k.z.mul(.7).add(.62)), earth.mul(k.z.mul(.8).add(.5)), soil); fm.roughnessNode = mix(r.z.mul(.5).add(.38), float(.95), soil.max(moss));
      const pulse: N = sin(length(p.xz).mul(2.4).sub(t.mul(2.2))).mul(.5).add(.5); fm.emissiveNode = vec3(.05, 1, .74).mul(hot).mul(pulse.pow(3).mul(1.7).add(.28)).add(vec3(.3, .9, 1).mul(hot).mul(this.storm).mul(1.4)); fm.envMapIntensity = .8;
    }
    const deck = new THREE.Mesh(new THREE.CircleGeometry(9.32, 96).rotateX(-Math.PI / 2), fm); deck.receiveShadow = true; g.add(deck);
    // ---- the slope around it ----
    const height = (x: number, z: number) => { const r = Math.hypot(x, z), k = Math.min(1, Math.max(0, (r - 8.6) / 8)); return -.03 - k * k * 1.7 + Math.sin(x * .41 + 1) * Math.cos(z * .37) * .34 * k; };
    const slope = new THREE.RingGeometry(8.6, 34, 96, 14).rotateX(-Math.PI / 2), sp = slope.attributes.position; for (let i = 0; i < sp.count; i++) sp.setY(i, height(sp.getX(i), sp.getZ(i))); slope.computeVertexNormals();
    const gm = new THREE.MeshStandardNodeMaterial({ roughness: 1 }), gp: N = positionWorld; gm.colorNode = mix(vec3(.10, .115, .03), vec3(.42, .31, .085), gust(gp)).mul(mx_noise_float(gp.mul(9)).mul(.4).add(.8)); const land = new THREE.Mesh(slope, gm); land.receiveShadow = true; g.add(land);
    // ---- grass: every blade bends with the same gusts ----
    const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.38, .45, .05, .38, .45, .05, -.2, .8, .16, .2, .8, .16, 0, 1, .3], 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(Array(7).fill([0, .8, .6]).flat(), 3)); blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), spots: [number, number, number, number][] = [];
    const put = (x: number, z: number, h: number, y = height(x, z)) => spots.push([x, y, z, h]);
    for (let i = 0; i < 11500; i++) { const a = Math.PI * (1.02 + rnd() * .96), r = 7.4 + rnd() ** 1.5 * 13; put(Math.cos(a) * r * 1.12, Math.sin(a) * r, .34 + rnd() * .5 + (r > 9 ? .2 : -.12)); }
    for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = 2.6 + rnd() * 5.2, x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r; if (z > -1.7 && z < 1.4) continue; for (let k = 0; k < 9; k++) put(x + (rnd() - .5) * .34, z + (rnd() - .5) * .34, .12 + rnd() * .24, 0); }
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    const grass = new THREE.InstancedMesh(blade, undefined, spots.length), o = new THREE.Object3D(), mm = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: .8 }); grass.material = mm;
    spots.forEach(([x, y, z, h], i) => { o.position.set(x, y, z); o.rotation.set(0, rnd() * 6.283, 0); o.scale.set(.022 + rnd() * .022 + (z < -11 ? .02 : 0), h, h); o.updateMatrix(); grass.setMatrixAt(i, o.matrix); });
    { // positions leave the instance matrix first, so the wind pushes them in world space
      const up: N = attribute('position', 'vec3').y, p: N = positionLocal, wind: N = gust(p), flick: N = sin(t.mul(5).add(p.x.mul(7)).add(p.z.mul(5))).mul(.05); const push: N = wind.mul(.62).add(flick).mul(up.mul(up)).mul(.55);
      mm.positionNode = p.add(vec3(push, push.mul(-.28), push.mul(.12)));
      const dry: N = mx_noise_float(vec3(positionWorld.x.mul(.5), positionWorld.z.mul(.5), 4)).mul(.5).add(.5); mm.colorNode = mix(mix(vec3(.035, .06, .015), vec3(.07, .05, .015), dry), mix(vec3(.38, .42, .10), vec3(.86, .60, .19), dry), up.mul(up.mul(.4).add(.6))).mul(wind.mul(.6).add(.7)); mm.normalNode = toView(vec3(0, 1, .35).normalize()); mm.envMapIntensity = .6;
    }
    // near and far blades are shuffled, so a shorter list only thins the field
    this.grass = grass; this.lush(this.thick); grass.frustumCulled = false; grass.receiveShadow = true; g.add(grass);
    // ---- standing stones ----
    const wall = this.masonry('#a39f90', .5, true, 0), set = (n: string, x: number, y: number, z: number, turn = 0, s = 1) => { const q = new THREE.Mesh(parts.get(n)!.geometry, wall); q.position.set(x, y, z); q.rotation.y = turn; q.scale.setScalar(s); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    set('pillarB', -7.9, -.2, -5.2, .4, 1.05); set('pillarC', 7.7, -.2, -5.6, 1.4, 1.1); set('pillarC', -4.1, -.25, -9.2, 2, .95); set('pillarB', 3.9, -.3, -9.6, .9, .9); const down = set('pillarC', -1.1, .3, -9.9, 0, .8); down.rotation.set(0, -.4, Math.PI / 2 - .04);
    for (let i = 0; i < 22; i++) { const a = Math.PI * (1.05 + rnd() * .9), r = 7.7 + rnd() * 2.4, q = set(`rock${i % 3}`, Math.cos(a) * r, .02, Math.sin(a) * r, rnd() * 6, .25 + rnd() ** 2 * 1.1); q.rotation.x = rnd() * 3; }
    // ---- lightning rods with a caught storm on top ----
    const iron = new THREE.MeshStandardNodeMaterial({ metalness: 1 }); { const n: N = mx_fractal_noise_float(positionWorld.mul(6), 4).mul(.5).add(.5), rust: N = smoothstep(.45, .68, n); iron.colorNode = mix(vec3(.30, .31, .34), vec3(.30, .11, .035), rust); iron.roughnessNode = mix(.34, .85, rust); iron.metalnessNode = rust.oneMinus().mul(.9); }
    const glass = new THREE.MeshStandardNodeMaterial({ roughness: .15 }); glass.colorNode = vec3(.05, .3, .26); glass.emissiveNode = vec3(.08, 1, .78).mul(sin(t.mul(13)).mul(sin(t.mul(7.3))).mul(.3).add(1)).mul(this.storm.mul(2.5).add(1.5));
    for (const [x, h, z] of RODS) {
      const q = new THREE.Group(), bars: THREE.BufferGeometry[] = []; q.position.set(x, -.05, z); const bar = (a: number[], b: number[], r: number) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 5, 1, true), mid = A.clone().add(B).multiplyScalar(.5); bars.push(m.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize())).translate(mid.x, mid.y, mid.z)); };
      const N1 = 6, half = (i: number) => .42 - .31 * (i / N1), y = (i: number) => (h - .5) * (1 - (1 - i / N1) ** 1.25), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < N1; i++) for (let k = 0; k < 4; k++) { const [a, b] = c[k], [d, e] = c[(k + 1) % 4], u = half(i), v = half(i + 1); bar([a * u, y(i), b * u], [a * v, y(i + 1), b * v], .028); bar([a * u, y(i), b * u], [d * v, y(i + 1), e * v], .014); bar([a * v, y(i + 1), b * v], [d * v, y(i + 1), e * v], .014); }
      bar([0, h - .6, 0], [0, h + 1, 0], .022); const frame = new THREE.Mesh(mergeGeometries(bars), iron); frame.castShadow = true; q.add(frame); for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.17 - i * .035, 20, 10).scale(1, .42, 1), glass); d.position.y = h - .28 + i * .2; q.add(d); }
      const l = new THREE.PointLight('#4dffd0', 16, 10, 1.7); l.position.set(0, h - .4, .6); q.add(l); this.lamps.meadow.push(l); g.add(q);
    }
    // ---- a thin curtain of rain in the evening light ----
    const drop = new THREE.InstancedMesh(new THREE.PlaneGeometry(.006, .55), undefined, 420), dm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }); drop.material = dm; const at = new Float32Array(420 * 4);
    for (let i = 0; i < 420; i++) { at.set([(rnd() - .5) * 24, rnd() * 9, -9 + rnd() * 12.5, .8 + rnd() * .5], i * 4); drop.setMatrixAt(i, o.matrix.identity()); } drop.geometry.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
    { const a: N = attribute('at', 'vec4'), q: N = attribute('position', 'vec3'), y: N = a.y.sub(t.mul(a.w).mul(11)).mod(9); dm.positionNode = vec3(a.x.add(q.x).add(y.add(q.y).mul(.09)), y.add(q.y), a.z); dm.colorNode = vec3(.85, .80, .72); dm.opacityNode = smoothstep(0, .5, uv().y).mul(.20); }
    drop.frustumCulled = false; g.add(drop);
    this.lit(this.keys);
  }

  /** Stone answers only to the key light and the fires; the rim lights belong to the fighters. */
  lit(from: THREE.Light[]) {
    this.keys = from; for (const p of PLACES) { if (!this.lamps[p].length) continue; const set = lights([...from, ...this.lamps[p]]); this.lands[p].traverse((o) => { const m = (o as THREE.Mesh).material as any; if (m?.isMeshStandardNodeMaterial && !m.userData.home) { m.lightsNode = set; m.userData.home = p; } }); }
  }

  /** Giant stone guardians: the last form of each beast, carved by those who built the ring. */
  guardians(models: { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4; part: 'body' | 'gold' | 'wing' }[][]) {
    const m = this.masonry('#90808c', 1.1, false), wing = this.masonry('#90808c', 1.1, false), gold = new THREE.MeshStandardNodeMaterial({ metalness: 1 }); wing.side = THREE.DoubleSide;
    // Old gilding: worn to bronze, green where the rain collects.
    { const n: N = mx_fractal_noise_float(positionWorld.mul(4), 4).mul(.5).add(.5), pat: N = smoothstep(.46, .7, n); gold.colorNode = mix(vec3(.72, .42, .15), vec3(.12, .24, .19), pat.mul(.8)).mul(n.mul(.6).add(.6)); gold.roughnessNode = mix(.34, .8, pat); gold.side = THREE.DoubleSide; }
    models.forEach((parts, i) => { const o = new THREE.Group(), s = i ? 1 : -1; o.position.set(s * 5.9, .94, -7.3); o.rotation.y = -Math.PI / 2 - s * .75; o.scale.setScalar(i ? 1.42 : 1.62); for (const p of parts) { const q = new THREE.Mesh(p.geometry, p.part === 'body' ? m : p.part === 'wing' ? wing : gold); q.matrixAutoUpdate = false; q.matrix.copy(p.matrix); q.castShadow = false; q.receiveShadow = true; o.add(q); } this.temple.add(o); });
  }

  update(time: number, dt: number, camX: number, orbit: number) {
    this.time.value = time;
    this.next -= dt;
    if (this.next < 0) { this.storm.value = .5 + Math.random() * .5; this.next = Math.random() < .3 ? .14 : 4 + Math.random() * 7; }
    this.storm.value *= Math.exp(-dt * 6);
    this.lamps[this.place].forEach((l, i) => {
      const fire = Math.sin(time * 11 + i * 2) * 3.5 + Math.sin(time * 23.7 + i) * 3, k = l.userData.power as number;
      l.intensity = this.place === 'temple' ? 24 + fire : this.place === 'meadow' ? 13 + Math.sin(time * 13) * Math.sin(time * 7.3) * 4 + this.storm.value * 30 : this.place === 'forge' ? k + fire * 1.4 : k * (1 + Math.sin(time * 2.1 + i) * .18);
    });
    for (const f of this.live[this.place] ?? []) f(time);
    for (const f of this.far) { f.position.x = camX * .72 - Math.tan(orbit) * 44; f.rotation.y = orbit * .7; }   // mountains hundreds of metres away hardly move
    if (this.shards && this.temple.visible) {
      this.seeds.forEach(([a, b, c, d, e], i) => {
        const k = (e + time * (.008 + d * .012)) % 1, s = (.12 + c * c * 1.1) * Math.sin(k * Math.PI);
        this.o.position.set(2 + (a - .3) * 15 * (.3 + k), -2 + b * 5 + k * 12, -33 + c * 12); this.o.rotation.set(time * .2 * a + i, time * .17 * b + i * 2, 0); this.o.scale.set(s, s * (d > .6 ? 2 : 1), s); this.o.updateMatrix(); this.shards.setMatrixAt(i, this.o.matrix);
      });
      this.shards.instanceMatrix.needsUpdate = true;
    }
    this.lines.visible = this.drama.value > .02; this.lines.position.x = camX - Math.sin(orbit) * 9.6; this.lines.rotation.y = orbit;
  }
}
