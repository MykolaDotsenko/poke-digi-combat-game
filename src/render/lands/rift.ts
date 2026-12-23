import * as THREE from 'three/webgpu';
import { attribute, exp, floor, length, mix, mx_noise_float, positionWorld, sin, smoothstep, uv, vec2, vec3 } from 'three/tsl';
import { toView, dice, far, sheet, floorOf, lay, setter, lamp, type Land, type N } from './kit';
import { loose as free } from '../light';

const grow: Land['grow'] = async (k) => {
  const { g, t, storm } = k, back = await k.paint('rift'), rnd = dice(77);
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
  const loose: { o: THREE.Object3D; y: number; a: number; s: number }[] = [], hang = (o: THREE.Object3D, s = 1) => { free(o); loose.push({ o, y: o.position.y, a: rnd() * 6.283, s }); return o; };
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

/** The inside of the wound itself: the last scrap of the ring, hanging before the Core. */
export const rift: Land = {
  air: { sun: ['#e6e2ff', 3.9], sky: ['#8a78e0', .45], ground: '#1f5a5c', rift: ['#5cf5e0', 4.4], kick: ['#b07aff', 4.6], fog: '#241a44', shine: 3.2, warm: '#a050ff' },
  weather: (fx, at) => { fx.mote(at, true); },
  grow,
};
