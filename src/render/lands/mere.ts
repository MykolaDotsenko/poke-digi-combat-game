import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, exp, float, length, mix, mx_fractal_noise_float, mx_noise_float, mx_worley_noise_vec2, normalWorld, positionWorld, sin, smoothstep, texture, uv, vec2, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toView, dice, far, sheet, floorOf, lay, setter, lamp, prism, type Land, type N } from './kit';

const grow: Land['grow'] = async (k) => {
  const { g, t } = k, back = await k.paint('mere'), rnd = dice(41);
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

/** The lake that never thaws, where the first light of Kodria falls. */
export const mere: Land = {
  air: { sun: ['#fff0e2', 4.3], sky: ['#a8c4ee', .62], ground: '#8fb0c8', rift: ['#8fd8ff', 3.2], kick: ['#ffb890', 4.2], fog: '#c9a9ae', shine: 2.1, warm: '#ffb08a' },
  weather: (fx, at) => { fx.mote(at, false); },
  grow,
};
