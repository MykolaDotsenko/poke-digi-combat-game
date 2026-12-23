import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, cameraViewMatrix, exp, float, floor, length, mix, mx_fractal_noise_float, mx_noise_float, mx_worley_noise_vec2, normalWorld, normalWorldGeometry, positionWorld, sin, smoothstep, texture, uv, vec2, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import forgeUrl from '../assets/arena/forge.webp?inline';
import mereUrl from '../assets/arena/mere.webp?inline';
import riftUrl from '../assets/arena/rift.webp?inline';

type N = any;
/** What the stage lends to every land it grows. */
export interface Kit {
  g: THREE.Group; t: N; storm: N; rock: THREE.Texture; ring: THREE.Texture[]; parts: Map<string, THREE.Mesh>; lamps: THREE.PointLight[];
  paint: (url: string) => Promise<THREE.Texture>; masonry: (tint: string, scale: number, baked: boolean, inlay?: number, top?: N) => THREE.MeshStandardNodeMaterial; horizon: (m: THREE.Material, g: THREE.Group) => void;
  /** called on every frame while the land is on screen */
  live: ((time: number) => void)[];
}
export type Grow = (k: Kit) => Promise<THREE.Texture>;

const HALF = 9.4, toView = (n: N): N => cameraViewMatrix.mul(vec4(n, 0)).xyz.normalize();
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** The far world as light: stored colour, already back in linear light. */
const far = (back: THREE.Texture, at: N): N => texture(back, at).rgb.pow(vec3(2.2, 2.2, 2.2));
const sheet = () => new THREE.MeshBasicNodeMaterial({ depthWrite: false, fog: false });
/** Reads the sculpted circle and the rock detail under the feet. */
function floorOf({ rock, ring: [ringC, ringR] }: Kit) {
  const p: N = positionWorld, at: N = vec2(p.x.div(HALF * 2).add(.5), p.z.div(HALF * -2).add(.5)), c: N = texture(ringC, at).rgb, r: N = texture(ringR, at), k: N = texture(rock, p.xz.mul(1.35)), k2: N = texture(rock, p.xz.mul(.42).add(.3));
  return { p, c, r, k, k2, hot: smoothstep(.18, .6, c.r.sub(c.b.mul(2.2)).sub(c.g.mul(.7))) as N, grey: c.dot(vec3(.3, .5, .2)) as N };
}
function lay({ g }: Kit, m: THREE.Material) { const d = new THREE.Mesh(new THREE.CircleGeometry(9.32, 96).rotateX(-Math.PI / 2), m); d.receiveShadow = true; g.add(d); }
function setter({ g, parts }: Kit, m: THREE.Material) {
  return (n: string, x: number, y: number, z: number, turn = 0, s = 1, mat = m) => { const q = new THREE.Mesh(parts.get(n)!.geometry, mat); q.position.set(x, y, z); q.rotation.y = turn; q.scale.setScalar(s); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
}
function lamp({ g, lamps }: Kit, c: string, power: number, x: number, y: number, z: number, reach = 11) { const l = new THREE.PointLight(c, power, reach, 1.7); l.position.set(x, y, z); l.userData.power = power; g.add(l); lamps.push(l); return l; }
/** A six-sided column or crystal; tip > 0 ends it in a slanted point. */
function prism(r: number, h: number, tip: number, top = 1) {
  const a = new THREE.CylinderGeometry(r * top, r, h, 6, 1, tip > 0).translate(0, h / 2, 0), parts: THREE.BufferGeometry[] = [a];
  if (tip) { const c = new THREE.CylinderGeometry(0, r * top, tip, 6, 1, true).translate(0, h + tip / 2, 0), p = c.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > h + tip * .9) { p.setX(i, r * .28); p.setZ(i, -r * .12); } parts.push(c); }
  const g = mergeGeometries(parts.map((q) => q.toNonIndexed())); g.computeVertexNormals(); return g;
}

/** Where fire breaks out of the terraces. */
export const VENTS: [number, number, number][] = [[-6.35, -.1, -4.7], [6.35, -.1, -4.7]];

/** Kordrak's home: steps of basalt above a lake of fire. */
export const forge: Grow = async (k) => {
  const { g, t, storm } = k, back = await k.paint(forgeUrl), rnd = dice(23);
  {
    const m = sheet(), u: N = uv(), low: N = smoothstep(.46, .30, u.y), w: N = vec2(mx_noise_float(vec3(u.x.mul(60), u.y.mul(46).sub(t.mul(1.1)), t.mul(.3))), mx_noise_float(vec3(u.x.mul(60), u.y.mul(46).sub(t.mul(1.1)), 9)));
    let c: N = far(back, u.add(w.mul(low.mul(.0011).add(.0001)))).mul(2.6); const hot: N = smoothstep(.5, 1.6, c.r.sub(c.b.mul(1.5)));
    c = c.mul(mx_noise_float(vec3(u.x.mul(34), u.y.mul(50), t.mul(.55))).mul(hot).mul(.55).add(1));
    // the crater breathes, and lightning runs through its smoke
    const cr: N = length(vec2(u.x.sub(.428).mul(2.5), u.y.sub(.592))); c = c.add(vec3(1.3, .30, .05).mul(exp(cr.mul(-24))).mul(sin(t.mul(.9)).mul(.3).add(sin(t.mul(2.3)).mul(.15)).add(.5))).add(vec3(.8, .6, 1).mul(storm).mul(exp(length(vec2(u.x.sub(.44).mul(5), u.y.sub(.68).mul(4))).mul(-7))).mul(.9));
    m.colorNode = c; k.horizon(m, g);
  }
  const heat = (h: N): N => vec3(2.9, h.mul(h).mul(.9).add(.34), h.pow(3).mul(.30).add(.02)).mul(h);
  {
    const m = new THREE.MeshStandardNodeMaterial(), { p, c, r, k: a, k2, hot, grey } = floorOf(k), s: N = r.xy.sub(.5).mul(2).add(a.xy.sub(.5).mul(.95)).add(k2.xy.sub(.5).mul(.45));
    const gold: N = smoothstep(.08, .22, c.r.sub(c.b.mul(1.6))).mul(smoothstep(.62, .42, r.z)).mul(hot.oneMinus()), ash: N = smoothstep(.52, .78, mx_fractal_noise_float(vec3(p.x.mul(.55), 2, p.z.mul(.55)), 4).mul(.5).add(.5).add(smoothstep(5, 9, length(p.xz)).mul(.22)));
    m.normalNode = toView(vec3(s.x.negate(), 1, s.y.negate()).normalize());
    m.colorNode = mix(mix(vec3(.30, .275, .31).mul(grey.mul(2.6).add(.10)), vec3(.62, .31, .11).mul(c.r.mul(1.4).add(.3)), gold), vec3(.115, .10, .105), ash.mul(.75).mul(gold.oneMinus())).mul(a.z.mul(.8).add(.55));
    m.roughnessNode = mix(r.z.mul(.45).add(.32), float(.95), ash); m.metalnessNode = gold.mul(.9);
    const run: N = mx_noise_float(vec3(p.x.mul(.9), p.z.mul(.9).sub(t.mul(.25)), t.mul(.12))).mul(.5).add(.5); m.emissiveNode = heat(hot.mul(run.mul(.75).add(.42))).mul(1.5); m.envMapIntensity = .75; lay(k, m);
  }
  { // the lake: dark plates drifting on fire
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }), p: N = positionWorld, q: N = vec3(p.x.mul(.42).add(t.mul(.035)), p.z.mul(.42).add(t.mul(.02)), 0), bend: N = vec2(mx_noise_float(q.mul(1.7)), mx_noise_float(q.mul(1.7).add(5))).mul(.34), w: N = mx_worley_noise_vec2(q.xy.add(bend)), cr: N = w.y.sub(w.x), open: N = mx_noise_float(vec3(p.x.mul(.12), p.z.mul(.12).add(t.mul(.03)), 3)).mul(.5).add(.5);
    const fire: N = smoothstep(open.mul(.34).add(.05), 0, cr).mul(mx_noise_float(vec3(p.x, p.z, t.mul(.5))).mul(.3).add(.85)), crust: N = mx_fractal_noise_float(vec3(p.x.mul(2.4), p.z.mul(2.4), 1), 3).mul(.5).add(.5);
    const near: N = smoothstep(60, 16, length(p.xz)); m.colorNode = mix(vec3(.62, .165, .06), heat(fire).add(vec3(.085, .034, .028).mul(crust.add(.35))), near); const l = new THREE.Mesh(new THREE.RingGeometry(6, 58, 64, 4).rotateX(-Math.PI / 2), m); l.position.y = -2.7; g.add(l);
  }
  // Everything above the lake takes its glow from below.
  const under = (m: THREE.MeshStandardNodeMaterial, power: number) => { const p: N = positionWorld, n: N = normalWorldGeometry; m.emissiveNode = vec3(1, .23, .035).mul(exp(p.y.add(2.7).mul(-.62))).mul(n.y.mul(-.5).add(.62)).mul(power).mul(sin(t.mul(1.1).add(p.x)).mul(.12).add(1)); return m; };
  const dust: N = vec3(.10, .085, .09), stone = under(k.masonry('#5d545e', .5, true, 1, dust), .62), basalt = under(k.masonry('#4d4650', .42, false, 0, dust), .62), put = setter(k, stone);
  { // the steps, each column of its own height
    const list: THREE.BufferGeometry[] = [], R = .52, a = R * Math.sqrt(3), falls = [-7.6, 7.6];
    for (let i = -16; i <= 16; i++) for (let j = -13; j <= 1; j++) {
      const x = (i + (j & 1) * .5) * a, z = j * R * 1.5 - 1.2, r = Math.hypot(x, z); if (r < 9.35 || r > 17.5 || z > .6) continue;
      const side = Math.abs(x) - 5.6, rise = side > 0 ? side * .62 + Math.max(0, r - 9.6) * .10 : -.9 - (r - 9.4) * .55, h = Math.floor(rise / .72) * .72 + rnd() * .30 + 2.9 - (r < 10.1 ? .25 : 0);
      if (h < .35 || falls.some((f) => Math.abs(x - f * 1.13) < .55 && z < -5.2)) continue; list.push(prism(R * .985, h, 0, .985).rotateY(Math.PI / 6 + (rnd() - .5) * .05).translate(x, -2.95, z));
    }
    const q = new THREE.Mesh(mergeGeometries(list), basalt); q.castShadow = q.receiveShadow = true; g.add(q);
  }
  const crag = put('crag', 0, 0, 0, 0, 1, under(k.masonry('#4a4048', .16, true, 1, dust), .8)); crag.geometry = crag.geometry.clone(); { const p = crag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.min(p.getY(i), Math.hypot(p.getX(i), p.getZ(i)) < 9.2 ? -.35 : .02)); }
  put('pillarB', -4.5, -.05, -8.1, .4, .95); put('pillarC', 4.1, -.05, -8.2, 1.9, 1); const fallen = put('pillarC', -.6, .42, -8.6, 0, .74); fallen.rotation.set(0, -.3, Math.PI / 2 - .05);
  for (let i = 0; i < 26; i++) { const an = Math.PI * (1.05 + rnd() * .9), r = 8 + rnd() * 1.1, q = put(`rock${i % 3}`, Math.cos(an) * r, .03, Math.sin(an) * r, rnd() * 6, .2 + rnd() ** 2 * .8); q.rotation.x = rnd() * 3; }
  // ---- fire falling between the steps ----
  for (const s of [-1, 1]) {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, fog: false }), u: N = uv(), x: N = u.x.sub(.5).abs().mul(2), n: N = mx_fractal_noise_float(vec3(u.x.mul(7), u.y.mul(3.2).add(t.mul(.62)), s), 4).mul(.5).add(.5), str: N = mx_noise_float(vec3(u.x.mul(16), u.y.mul(1.3).add(t.mul(.8)), 4)).mul(.5).add(.5), h: N = n.mul(.6).add(str.mul(.5)).add(x.mul(-.35)).add(.12).clamp(.12, 1.15);
    m.colorNode = heat(h).mul(1.15); m.opacityNode = smoothstep(1, .82, x.add(n.sub(.5).mul(.35))); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 5.4), m); f.position.set(s * 8.55, -.25, -5.9); f.rotation.y = -s * .62; g.add(f);
    // hot spray where it meets the lake
    const b = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); b.colorNode = vec3(1.5, .42, .08).mul(exp(length(u.sub(.5)).mul(-9))).mul(sin(t.mul(3).add(s)).mul(.12).add(.9)).sub(.016).max(0); const q = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), b); q.position.set(s * 8.3, -1.4, -5.5); g.add(q);
    lamp(k, '#ff6a26', 34, s * 6.3, 1.3, -4.3, 12);
  }
  return back;
};

/** The lake that never thaws, where the first light of Kodria falls. */
export const mere: Grow = async (k) => {
  const { g, t } = k, back = await k.paint(mereUrl), rnd = dice(41);
  {
    const m = sheet(), u: N = uv(); let c: N = far(back, u).mul(2.35);
    // morning curtains of light fade over the peaks
    const x: N = u.x.mul(9), w: N = mx_noise_float(vec3(x.mul(.5).add(t.mul(.03)), 2, t.mul(.05))).mul(.09), y: N = u.y.sub(.62).sub(w), band: N = smoothstep(0, .02, y).mul(exp(y.max(0).mul(-11))), ray: N = mx_noise_float(vec3(x.mul(7), y.mul(2), t.mul(.22))).mul(.5).add(.5);
    c = c.add(mix(vec3(.10, .95, .62), vec3(.62, .26, .95), smoothstep(.02, .18, y)).mul(band).mul(ray.mul(.8).add(.2)).mul(smoothstep(.40, .58, u.x)).mul(.30));
    // sun glitter on the ice
    const gl: N = mx_noise_float(vec3(u.x.mul(900), u.y.mul(700), t.mul(1.4))); c = c.add(vec3(1.3, .95, .7).mul(smoothstep(.62, .85, gl)).mul(smoothstep(.36, .30, u.y)).mul(exp(u.x.sub(.338).abs().mul(-6))).mul(.8)); m.colorNode = c; k.horizon(m, g);
  }
  const snow: N = vec3(.80, .84, .95), drift = (p: N): N => mx_fractal_noise_float(vec3(p.x.mul(.38), p.z.mul(.62), 6), 4).mul(.5).add(.5);
  /** Clear ice: a dark depth, white fractures at two levels, and snow blown over it. */
  const ice = (m: THREE.MeshStandardNodeMaterial, body: N, cover: N, relief: N) => {
    const p: N = positionWorld, eye: N = p.sub(cameraPosition).normalize(), q: N = p.xz.add(eye.xz.div(eye.y.abs().add(.25)).mul(.22)), crack = (a: N, s: number, w: number): N => { const v: N = mx_worley_noise_vec2(a.mul(s).add(vec2(mx_noise_float(vec3(a.x, a.y, 2)), mx_noise_float(vec3(a.x, a.y, 8))).mul(.35))); return smoothstep(w, 0, v.y.sub(v.x)); };
    const top: N = crack(p.xz, .24, .016).mul(smoothstep(-.25, .3, mx_noise_float(vec3(p.x.mul(.5), p.z.mul(.5), 1)))), deep: N = crack(q, .42, .10).mul(.16), veil: N = mx_fractal_noise_float(vec3(q.x.mul(.9), q.y.mul(.9), 4), 3).mul(.5).add(.5), k1: N = texture(k.rock, p.xz.mul(.9));
    const col: N = body.mul(veil.mul(.5).add(.72)).add(vec3(.45, .68, .80).mul(top.mul(.7).add(deep))); m.colorNode = mix(col, snow.mul(k1.z.mul(.22).add(.84)), cover); m.roughnessNode = mix(top.mul(.4).add(veil.mul(.10)).add(.07), float(.92), cover); m.metalnessNode = float(0);
    m.normalNode = toView(vec3(relief.x.add(k1.x.sub(.5).mul(mix(.05, .55, cover))).negate(), 1, relief.y.add(k1.y.sub(.5).mul(mix(.05, .55, cover))).negate()).normalize()); m.envMapIntensity = 1.5; return m;
  };
  {
    const { p, c, r, hot, grey } = floorOf(k), gold: N = smoothstep(.08, .22, c.r.sub(c.b.mul(1.6))).mul(hot.oneMinus()), rad: N = length(p.xz), cover: N = smoothstep(.56, .72, drift(p).add(smoothstep(6, 9.2, rad).mul(.30))).mul(hot.oneMinus());
    const body: N = mix(vec3(.09, .235, .33).mul(grey.mul(3.6).add(.42)), vec3(.62, .52, .30).mul(c.r.add(.35)), gold.mul(.8)).add(vec3(.35, .75, .85).mul(hot)); const m = ice(new THREE.MeshStandardNodeMaterial(), body, cover, r.xy.sub(.5).mul(.22));
    m.emissiveNode = vec3(.10, .62, .85).mul(hot).mul(sin(t.mul(1.2).add(p.x)).mul(.25).add(.75)).mul(cover.oneMinus()).mul(.7); lay(k, m);
  }
  { // the open lake and the snow heaped around the circle
    const p: N = positionWorld, geo = new THREE.RingGeometry(9.2, 46, 120, 26).rotateX(-Math.PI / 2), at = geo.attributes.position; for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = at.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); at.setY(i, -.05 + Math.exp(-(((r - 11) / 1.3) ** 2)) * (.34 + .26 * Math.sin(a * 9 + 1) + .16 * Math.sin(a * 23)) - Math.min(.35, Math.max(0, r - 9.4) * .08)); } geo.computeVertexNormals();
    const lift: N = smoothstep(.02, .22, p.y.add(.12)), cover: N = smoothstep(.50, .66, drift(p.mul(.6))).max(lift).max(smoothstep(10.2, 9.3, length(p.xz))); const m = ice(new THREE.MeshStandardNodeMaterial(), vec3(.075, .27, .40), cover, vec2(0, 0)); m.transparent = true; m.opacityNode = smoothstep(44, 22, length(p.xz)); const l = new THREE.Mesh(geo, m); l.receiveShadow = true; g.add(l);   // far out the painted lake takes over
  }
  // ---- crystals grown out of the shore ----
  const cm = new THREE.MeshStandardNodeMaterial({ roughness: .08, flatShading: false });
  {
    const p: N = positionWorld, n: N = mx_fractal_noise_float(p.mul(vec3(1.4, .6, 1.4)), 4).mul(.5).add(.5), eye: N = cameraPosition.sub(p).normalize(), rim: N = eye.dot(normalWorld).clamp(0, 1).oneMinus(), flaw: N = smoothstep(.035, 0, mx_noise_float(p.mul(vec3(2.2, 1.3, 2.2))).abs()), root: N = smoothstep(1.1, -.2, p.y);
    cm.colorNode = mix(mix(vec3(.10, .42, .62), vec3(.50, .84, .95), n), snow, root.mul(.8)); cm.emissiveNode = vec3(.06, .34, .50).mul(n.mul(.7).add(.25)).add(vec3(.55, .80, .95).mul(rim.pow(3)).mul(.75)).add(vec3(.35, .7, .8).mul(flaw).mul(.35)).mul(root.mul(-.7).add(1)); cm.roughnessNode = mix(flaw.mul(.3).add(.08), float(.8), root); cm.envMapIntensity = 1.8;
    const grow = (x: number, z: number, h: number, count: number) => { const list: THREE.BufferGeometry[] = []; for (let i = 0; i < count; i++) { const q = i / count, a = rnd() * 6.283, H = h * (1 - q * .68) * (.85 + rnd() * .3), r = H * (.085 + rnd() * .04), b = q * h * .20; list.push(prism(r, H * .8, H * .24, .93).rotateY(rnd() * 3).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.sin(a) * (.05 + q * .55), 0, -Math.cos(a) * (.05 + q * .55)))).translate(x + Math.cos(a) * b, -.35, z + Math.sin(a) * b)); } const m = new THREE.Mesh(mergeGeometries(list), cm); m.castShadow = true; m.receiveShadow = true; g.add(m); };
    grow(-7.3, -5.4, 4.7, 11); grow(7.7, -5.2, 5.4, 12); grow(-3.2, -10.2, 2.7, 8); grow(4.6, -10.6, 3.4, 9); grow(-11.5, -9.5, 6, 9); grow(12.2, -10, 5.2, 9); grow(.9, -11.8, 1.6, 6); grow(-8.9, -1.6, 1.5, 6); grow(9.2, -1.5, 1.7, 6);
  }
  const put = setter(k, k.masonry('#8f97a8', .5, true, .8, snow)); put('pillarC', -4.9, -.1, -8.3, .5, 1); put('pillarB', 3.2, -.1, -8.6, 2, .92); put('pillarA', -9.6, -.3, -7.6, 1, 1); const down = put('pillarC', -.9, .40, -9, 0, .8); down.rotation.set(0, .3, Math.PI / 2 - .05);
  for (let i = 0; i < 24; i++) { const a = Math.PI * (1.04 + rnd() * .92), r = 8.7 + rnd() * 1.9, q = put(`rock${i % 3}`, Math.cos(a) * r, .02, Math.sin(a) * r, rnd() * 6, .22 + rnd() ** 2 * .9); q.rotation.x = rnd() * .6; }
  lamp(k, '#6fe0ff', 15, -6.1, 1.7, -4.1); lamp(k, '#8fd0ff', 15, 6.3, 1.9, -4);
  { // slow snow
    const n = 520, f = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), undefined, n), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), at = new Float32Array(n * 4), I = new THREE.Matrix4(); f.material = m; for (let i = 0; i < n; i++) { at.set([(rnd() - .5) * 26, rnd() * 9, -10 + rnd() * 15, rnd()], i * 4); f.setMatrixAt(i, I); } f.geometry.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
    const a: N = attribute('at', 'vec4'), q: N = attribute('position', 'vec3'), s: N = a.w.mul(a.w).mul(.034).add(.014), y: N = a.y.sub(t.mul(a.w.mul(.5).add(.55))).mod(9), x: N = a.x.add(t.mul(a.w.mul(.3).add(.35))).add(sin(t.mul(.9).add(a.w.mul(40))).mul(.4)).add(13).mod(26).sub(13);
    m.positionNode = vec3(x.add(q.x.mul(s)), y.add(q.y.mul(s)), a.z.add(sin(t.mul(.7).add(a.w.mul(20))).mul(.3))); m.colorNode = vec3(1.05, 1.02, 1.05); m.opacityNode = smoothstep(.5, .12, length(uv().sub(.5))).mul(smoothstep(0, .6, y)).mul(.85); f.frustumCulled = false; g.add(f);
  }
  return back;
};

/** The inside of the wound itself: the last scrap of the ring, hanging before the Core. */
export const rift: Grow = async (k) => {
  const { g, t, storm } = k, back = await k.paint(riftUrl), rnd = dice(77);
  {
    const m = sheet(), u: N = uv(), d: N = vec2(u.x.sub(.451).mul(2.5), u.y.sub(.5545)), r: N = length(d), w: N = vec2(mx_noise_float(vec3(u.x.mul(15), u.y.mul(8), t.mul(.08))), mx_noise_float(vec3(u.x.mul(15), u.y.mul(8), t.mul(.08).add(5)))), beat: N = sin(t.mul(2.1)).mul(.5).add(.5).pow(4);
    let c: N = far(back, u.add(w.mul(.0009))).mul(2.35); const lum: N = c.dot(vec3(.3, .5, .2)), wave: N = r.mul(16).sub(t.mul(1.7)); c = c.mul(sin(wave).mul(.5).add(.5).pow(3).mul(exp(r.mul(-2.6))).mul(.5).add(1)).add(vec3(.25, .95, .85).mul(exp(r.mul(-13))).mul(beat.mul(.8).add(storm.mul(.7))));
    // the seam flickers and throws thin branches of light
    const s: N = d.x.sub(mx_noise_float(vec3(u.y.mul(17), t.mul(.5), 0)).mul(.035)).sub(mx_noise_float(vec3(u.y.mul(80), floor(t.mul(11)), 3)).mul(.010)).abs(); c = c.add(vec3(.5, .95, 1).mul(exp(s.mul(-260))).mul(smoothstep(.15, .7, mx_noise_float(vec3(u.y.mul(10).sub(t.mul(1.5)), 4, t.mul(.7))).add(.35))).mul(1.5)); c = c.add(vec3(.16, .09, .34).mul(storm).mul(lum)); m.colorNode = c; k.horizon(m, g);
  }
  const light: N = vec3(.09, 1, .84);
  {
    const m = new THREE.MeshStandardNodeMaterial(), { p, c, r, k: a, k2, hot, grey } = floorOf(k), s: N = r.xy.sub(.5).mul(2).add(a.xy.sub(.5).mul(.8)).add(k2.xy.sub(.5).mul(.35)), gold: N = smoothstep(.08, .22, c.r.sub(c.b.mul(1.6))).mul(smoothstep(.62, .42, r.z)).mul(hot.oneMinus()), rad: N = length(p.xz);
    m.normalNode = toView(vec3(s.x.negate(), 1, s.y.negate()).normalize()); m.colorNode = mix(vec3(.40, .335, .55).mul(grey.mul(2.8).add(.12)), vec3(.60, .58, .72), gold.mul(.8)).mul(a.z.mul(.7).add(.62)); m.roughnessNode = r.z.mul(.6).add(.14); m.metalnessNode = gold.mul(.9);
    // rings of light run outwards; near the edge the stone is already turning into squares of data
    const wave: N = sin(rad.mul(2.2).sub(t.mul(2.6))).mul(.5).add(.5).pow(4), cell: N = floor(p.xz.mul(3.2)), bit: N = mx_noise_float(vec3(cell.x.mul(1.7), cell.y.mul(1.7), t.mul(.35))).mul(.5).add(.5), lost: N = smoothstep(.62, .70, bit.add(smoothstep(6.4, 9.3, rad).mul(.34)).sub(.10)).mul(smoothstep(5.6, 8, rad)), q: N = p.xz.mul(3.2).fract().sub(.5).abs(), rimq: N = smoothstep(.36, .46, q.x.max(q.y));
    m.emissiveNode = light.mul(hot.mul(wave.mul(1.9).add(.55)).add(gold.mul(wave).mul(.55))).add(mix(vec3(.10, .55, .60), vec3(.55, .25, 1), bit).mul(lost).mul(rimq.mul(1.1).add(.10))); m.envMapIntensity = 1; lay(k, m);
  }
  const glow = (m: THREE.MeshStandardNodeMaterial) => { const p: N = positionWorld; m.emissiveNode = light.mul(smoothstep(.028, 0, mx_noise_float(p.mul(.75)).abs())).mul(smoothstep(-.1, .5, mx_noise_float(p.mul(.3).add(4)))).mul(sin(t.mul(1.6).add(p.y.mul(1.5))).mul(.35).add(.75)).mul(1.1); return m; }, dust: N = vec3(.10, .24, .24);
  const stone = glow(k.masonry('#756a92', .5, true, .8, dust)), put = setter(k, stone), crag = put('crag', 0, 0, 0, 0, 1, glow(k.masonry('#574c78', .16, true, 1, dust))); crag.geometry = crag.geometry.clone(); { const p = crag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.min(p.getY(i), Math.hypot(p.getX(i), p.getZ(i)) < 9.2 ? -.35 : .02)); }
  // ---- broken pillars whose upper halves never fell ----
  const loose: { o: THREE.Object3D; y: number; a: number; s: number }[] = [], hang = (o: THREE.Object3D, s = 1) => { loose.push({ o, y: o.position.y, a: rnd() * 6.283, s }); return o; };
  put('pillarC', -7.9, -.05, -4.2, .4, 1.05); put('pillarC', 7.9, -.05, -4.2, 2.1, 1.05); put('pillarC', -3.7, -.05, -8.2, 1.2, .95); put('pillarB', 4.0, -.05, -8, 2.8, .9);
  for (const [x, y, z, r, s, tilt] of [[-7.8, 2.8, -4.3, 1, .62, .22], [-7.5, 4.7, -4.6, 3, .42, -.38], [8, 2.9, -4.2, 2, .62, -.2], [7.6, 4.9, -4.5, .5, .40, .45], [-3.6, 2.6, -8.3, 0, .52, -.28], [-11.5, 3.2, -11, 1, 1.1, .3], [12, 4.4, -12, 4, 1.0, -.5]]) { const q = put('pillarC', x, y, z, r, s); q.rotation.set(tilt, r, tilt * .7 + (y > 4 ? 2.6 : 0)); hang(q); }
  for (let i = 0; i < 26; i++) { const an = Math.PI * (1.05 + rnd() * .9), r = 7.9 + rnd() * 1.2, q = put(`rock${i % 3}`, Math.cos(an) * r, .03, Math.sin(an) * r, rnd() * 6, .2 + rnd() ** 2 * .8); q.rotation.x = rnd() * 3; }
  for (let i = 0; i < 18; i++) { const an = Math.PI * (1 + rnd()), r = 11 + rnd() * 13, q = put(`rock${i % 3}`, Math.cos(an) * r, -3 + rnd() * 10, Math.sin(an) * r, rnd() * 6, .5 + rnd() ** 2 * 2.2); q.castShadow = false; hang(q, 1.8); }
  // ---- lanterns: splinters of the Core caught over the stumps ----
  for (const s of [-1, 1]) {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: .1, flatShading: true }), c = s < 0 ? vec3(.10, 1, .85) : vec3(.62, .30, 1); m.colorNode = c.mul(.25); m.emissiveNode = c.mul(sin(t.mul(2.1)).mul(.4).add(1.7)); const q = new THREE.Mesh(new THREE.OctahedronGeometry(.34).scale(.62, 1.35, .62), m); q.position.set(s * 5.7, 2.5, -4); g.add(q); hang(q, 1);
    const wire = new THREE.MeshStandardNodeMaterial({ metalness: 1, roughness: .3, color: '#8a7fa8' }); for (let i = 0; i < 2; i++) { const h = new THREE.Mesh(new THREE.TorusGeometry(.56 + i * .16, .018, 6, 48, 4.6), wire); h.position.copy(q.position); g.add(h); k.live.push((T) => { h.rotation.set(T * (.5 + i * .3) * s + i, T * .4 + i * 2, 0); h.position.y = q.position.y; }); }
    lamp(k, s < 0 ? '#4dffe0' : '#a878ff', 22, s * 5.6, 2.4, -3.6, 12);
  }
  k.live.push((T) => { for (const { o, y, a, s } of loose) { o.position.y = y + Math.sin(T * .55 + a) * .16 * s; o.rotation.y += .0011 * Math.sin(a) * s; } });
  { // the edge comes apart into cubes that climb towards the light
    const n = 300, f = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), undefined, n), m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true }), at = new Float32Array(n * 4), I = new THREE.Matrix4(); f.material = m; for (let i = 0; i < n; i++) { const a = Math.PI * (.97 + rnd() * 1.06), r = 8.7 + rnd() ** 2 * 8; at.set([Math.cos(a) * r, rnd() * 11, Math.sin(a) * r, rnd()], i * 4); f.setMatrixAt(i, I); } f.geometry.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
    const a: N = attribute('at', 'vec4'), q: N = attribute('position', 'vec3'), nn: N = attribute('normal', 'vec3'), life: N = a.y.add(t.mul(a.w.mul(.55).add(.22))).mod(11).div(11), size: N = a.w.mul(a.w).mul(.15).add(.035).mul(smoothstep(0, .12, life)).mul(smoothstep(1, .55, life)), sw: N = t.mul(.12).add(a.w.mul(6)).add(life.mul(2));
    m.positionNode = vec3(a.x.add(sin(sw).mul(life).mul(1.6)).sub(life.mul(life).mul(2.6)), life.mul(11).sub(1.2), a.z.sub(life.mul(life).mul(5))).add(q.mul(size)); const lit: N = nn.y.mul(.35).add(nn.x.mul(-.22)).add(.62); m.colorNode = mix(mix(vec3(.34, .28, .56), vec3(.16, .85, .95), smoothstep(.05, .5, life)), vec3(1.1, 1.4, 1.5), smoothstep(.55, 1, life)).mul(lit); m.opacityNode = smoothstep(1, .8, life); f.frustumCulled = false; g.add(f);
  }
  return back;
};
