import * as THREE from 'three/webgpu';
import { atan, attribute, cameraViewMatrix, color, exp, float, floor, length, lights, mix, mx_fractal_noise_float, mx_noise_float, normalWorldGeometry, positionLocal, positionWorld, sin, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import backdropUrl from '../assets/arena/backdrop.webp?inline';
import ringColorUrl from '../assets/arena/ring-color.webp?inline';
import ringReliefUrl from '../assets/arena/ring-relief.webp?inline';
import rockUrl from '../assets/arena/rock-relief.webp?inline';
import ruinsUrl from '../assets/arena/ruins.glb.gz?inline';
import { load } from './rig';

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

/** An old weather temple above the clouds, with the sky torn open behind it. */
export class Stage {
  readonly group = new THREE.Group();
  readonly time = uniform(0);
  /** 0..1: the world darkens and speed lines appear during cinematics. */
  readonly drama = uniform(0);
  readonly dramaColor = uniform(new THREE.Color('#4dffc3'));
  /** Brightness of distant lightning. */
  readonly storm = uniform(0);
  /** The painted world, also used for reflections. */
  backdrop!: THREE.Texture;
  private far!: THREE.Mesh; private lines: THREE.Mesh; private shards!: THREE.InstancedMesh; private seeds: number[][] = []; private rock!: THREE.Texture;
  private lamps: THREE.PointLight[] = []; private next = 3; private o = new THREE.Object3D();
  readonly ready: Promise<void>;

  constructor() {
    const g = this.group, t: N = this.time;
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
      const l = new THREE.PointLight('#ff8a3c', 26, 11, 1.7); l.position.set(0, y + .55, .3); o.add(l); this.lamps.push(l); g.add(o);
    }
    for (let i = 0; i < 60; i++) { const r = (k: number) => ((Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1 + 1) % 1; this.seeds.push([r(1), r(2), r(3), r(4), r(5)]); }

    const lm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const q: N = uv().sub(.5), ang: N = atan(q.y.mul(.56), q.x).mul(28), rad: N = length(vec3(q.x, q.y.mul(.56), 0));
    const on: N = smoothstep(.4, .52, mx_noise_float(vec3(ang, floor(t.mul(16)).mul(3.1), 0)).add(rad.mul(1.1)));
    lm.colorNode = mix(color('#05040c'), this.dramaColor, on.mul(.8)); lm.opacityNode = this.drama.mul(mix(float(.84), float(.95), on));
    this.lines = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), lm); this.lines.position.set(0, 3, -9.6); this.lines.visible = false; this.lines.renderOrder = 2; g.add(this.lines);
    this.ready = this.build();
  }

  /** Sculpted rock for anything built of stone: triplanar relief, baked shadow, worn edges, optional bronze. */
  private masonry(tint: string, scale: number, baked: boolean) {
    const m = new THREE.MeshStandardNodeMaterial(), rock = this.rock, p: N = positionWorld.mul(scale), n: N = normalWorldGeometry.normalize();
    const w0: N = n.abs().pow(vec3(5, 5, 5)), w: N = w0.div(w0.x.add(w0.y).add(w0.z)), a: N = texture(rock, p.zy), b: N = texture(rock, p.xz), c: N = texture(rock, p.xy);
    const d: N = vec3(0, a.y.sub(.5), a.x.sub(.5)).mul(w.x).add(vec3(b.x.sub(.5), 0, b.y.sub(.5)).mul(w.y)).add(vec3(c.x.sub(.5), c.y.sub(.5), 0).mul(w.z));
    m.normalNode = toView(n.sub(d.mul(vec3(1, -1, 1)).mul(baked ? 1.5 : .8)).normalize());
    const h: N = a.z.mul(w.x).add(b.z.mul(w.y)).add(c.z.mul(w.z)), v: N = baked ? attribute('color', 'vec4') : vec4(1, 0, 0, 1), broad: N = mx_noise_float(positionWorld.mul(.55)).mul(.5).add(.5);
    let col: N = color(tint).mul(h.mul(1.5).add(.28)).mul(broad.mul(.5).add(.72)); col = col.add(vec3(.16, .13, .12).mul(v.y).mul(h));
    const moss: N = smoothstep(.35, .8, n.y.add(broad.mul(.5)).sub(.3)).mul(smoothstep(.3, .7, h)).mul(.55); col = mix(col, vec3(.035, .075, .05), moss);
    const br: N = smoothstep(.35, .65, v.z).mul(smoothstep(.12, .3, h)), pat: N = smoothstep(.45, .7, broad.mul(.5).add(h.mul(.5)));
    m.colorNode = mix(col, mix(vec3(.62, .33, .13), vec3(.10, .25, .20), pat), br).mul(v.x.mul(v.x).mul(.85).add(.15)); m.metalnessNode = br; m.roughnessNode = mix(h.mul(-.25).add(.98), mix(float(.3), float(.7), pat), br); m.envMapIntensity = .75; return m;
  }

  private async build() {
    const g = this.group, t: N = this.time, [back, ringC, ringR, rock, ruins] = await Promise.all([image(backdropUrl, false), image(ringColorUrl, true), image(ringReliefUrl, false), image(rockUrl, false, true), load(ruinsUrl)]);
    this.backdrop = back; this.rock = rock;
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
    this.far = new THREE.Mesh(new THREE.PlaneGeometry(110, 44), bm); this.far.position.set(0, 8, -60); this.far.renderOrder = -5; g.add(this.far);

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
    const parts = new Map<string, THREE.Mesh>(); ruins.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) parts.set(o.name, o as THREE.Mesh); });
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

  /** Stone answers only to the key light and the fires; the rim lights belong to the fighters. */
  lit(from: THREE.Light[]) {
    const set = lights([...from, ...this.lamps]);
    this.group.traverse((o) => { const m = (o as THREE.Mesh).material as any; if (m?.isMeshStandardNodeMaterial) m.lightsNode = set; });
  }

  /** Giant stone guardians: the last form of each beast, carved by those who built the ring. */
  guardians(models: { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }[][]) {
    const m = this.masonry('#90808c', 1.1, false);
    models.forEach((parts, i) => { const o = new THREE.Group(), s = i ? 1 : -1; o.position.set(s * 5.9, .94, -7.3); o.rotation.y = -Math.PI / 2 - s * .75; o.scale.setScalar(i ? 1.42 : 1.62); for (const p of parts) { const q = new THREE.Mesh(p.geometry, m); q.matrixAutoUpdate = false; q.matrix.copy(p.matrix); q.castShadow = false; q.receiveShadow = true; o.add(q); } this.group.add(o); });
  }

  update(time: number, dt: number, camX: number) {
    this.time.value = time;
    this.next -= dt;
    if (this.next < 0) { this.storm.value = .5 + Math.random() * .5; this.next = Math.random() < .3 ? .14 : 4 + Math.random() * 7; }
    this.storm.value *= Math.exp(-dt * 6);
    this.lamps.forEach((l, i) => { l.intensity = 24 + Math.sin(time * 11 + i * 2) * 3.5 + Math.sin(time * 23.7 + i) * 3; });
    if (this.far) this.far.position.x = camX * .72;   // mountains hundreds of metres away hardly move
    if (this.shards) {
      this.seeds.forEach(([a, b, c, d, e], i) => {
        const k = (e + time * (.008 + d * .012)) % 1, s = (.12 + c * c * 1.1) * Math.sin(k * Math.PI);
        this.o.position.set(2 + (a - .3) * 15 * (.3 + k), -2 + b * 5 + k * 12, -33 + c * 12); this.o.rotation.set(time * .2 * a + i, time * .17 * b + i * 2, 0); this.o.scale.set(s, s * (d > .6 ? 2 : 1), s); this.o.updateMatrix(); this.shards.setMatrixAt(i, this.o.matrix);
      });
      this.shards.instanceMatrix.needsUpdate = true;
    }
    this.lines.visible = this.drama.value > .02; this.lines.position.x = camX;
  }
}
