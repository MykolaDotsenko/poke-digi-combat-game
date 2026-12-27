import * as THREE from 'three/webgpu';
import {
  abs,
  attribute,
  cameraPosition,
  cameraWorldMatrix,
  color,
  float,
  fract,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalWorld,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  step,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { dice } from '../lands/kit';
import { blow, dial } from './dials';
import { grow, type Oak } from './oak';

type N = any;
/** Where the Oak stands: metres from the middle of the ring. */
export const OAK = new THREE.Vector3(0, 0, -32);
/** Three flat tones that almost meet, as in a painted film. */
const tones = (k: N, dark: N, mid: N, light: N): N => mix(mix(dark, mid, smoothstep(0.26, 0.46, k)), light, smoothstep(0.62, 0.86, k));
/** How far each of the three worlds has woken: under the roots, round the trunk, in the crown. */
export const worlds = (): [N, N, N] => [dial.worlds.clamp(0, 1), dial.worlds.sub(1).clamp(0, 1), dial.worlds.sub(2).clamp(0, 1)];

/** The one leaf of an oak, drawn once, many times over, into one small picture: tone in the red, veins in the green. */
function tuft(): THREE.Texture {
  const c = document.createElement('canvas'),
    S = (c.width = c.height = 256),
    g = c.getContext('2d')!,
    rnd = dice(29);
  const leaf = (x: number, y: number, turn: number, long: number, tone: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    const half = [0.05, 0.2, 0.13, 0.3, 0.2, 0.34, 0.2, 0.26, 0.02];
    g.beginPath();
    g.moveTo(0, 0);
    for (const s of [1, -1]) {
      const list = s > 0 ? half : [...half].reverse();
      list.forEach((w, i) => {
        const u = s > 0 ? (i + 0.5) / half.length : 1 - (i + 0.5) / half.length;
        g.quadraticCurveTo(w * long * s * 1.05, -(u - 0.05 * s) * long, w * long * s * 0.92, -(u + 0.045 * s) * long);
      });
    }
    g.closePath();
    g.fillStyle = `rgb(${tone * 255},0,0)`;
    g.fill();
    g.strokeStyle = `rgb(${Math.min(1, tone + 0.12) * 255},150,0)`;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -long * 0.92);
    g.stroke();
    g.restore();
  };
  for (let i = 0; i < 46; i++) {
    const u = i / 45,
      a = i * 2.399 + rnd() * 0.5,
      r = S * 0.3 * Math.sqrt(1 - u) * (0.75 + rnd() * 0.4);
    leaf(
      S / 2 + Math.cos(a) * r,
      S / 2 + Math.sin(a) * r * 0.86,
      a + Math.PI / 2 + (rnd() - 0.5) * 3.4,
      S * (0.15 + 0.07 * rnd()),
      0.3 + 0.62 * u ** 0.7 * (0.55 + 0.45 * rnd()),
    );
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** What a mirror does to it: water moves the picture from side to side, more with every metre down. */
const sway = (t: N, p: N): N => mx_noise_float(vec3(p.x.mul(0.2), p.y.mul(1.5), t.mul(1.1))).mul(p.y.max(0).mul(0.035).add(0.12));

function bark(t: N, mirror: boolean) {
  const m = new THREE.MeshBasicNodeMaterial({ side: mirror ? THREE.BackSide : THREE.FrontSide, fog: false }),
    q: N = positionLocal,
    w: N = positionWorld,
    core: N = attribute('core', 'vec3'),
    born: N = attribute('born', 'float'),
    way: N = attribute('uv', 'vec2'),
    age: N = dial.oak.mul(1.08).sub(born),
    out: N = smoothstep(0, 0.09, age);
  // it swells out of its own middle, and the whole trunk shivers when the hammer falls
  const shiver: N = blow
    .mul(-3)
    .exp()
    .mul(sin(blow.mul(46).sub(q.y.mul(1.4))))
    .mul(0.09);
  let place: N = mix(core, q, out).add(vec3(shiver, 0, 0));
  if (mirror) place = place.add(vec3(sway(t, place), 0, 0));
  m.positionNode = place;
  m.maskNode = out.greaterThan(0.004);
  const eye: N = (cameraPosition as N).sub(w).normalize(),
    furrow: N = mx_fractal_noise_float(q.mul(vec3(2.1, 0.34, 2.1)), 4),
    fine: N = mx_noise_float(q.mul(vec3(7.5, 1.5, 7.5))),
    n: N = (normalWorld as N).add(vec3(furrow.mul(0.75).add(fine.mul(0.3)), furrow.mul(0.2), fine.mul(0.35))).normalize(),
    face: N = n.dot(eye).clamp(0, 1),
    day: N = dial.day,
    // moon from the left; the river of stars, or the first sun, from behind
    key: N = n
      .dot(vec3(-0.55, 0.42, 0.72))
      .mul(0.5)
      .add(0.5),
    rim: N = face.oneMinus().pow(2.6).mul(n.y.mul(0.3).add(0.8)),
    height: N = q.y.div(24).clamp(0, 1),
    hollow: N = smoothstep(-0.55, 0.15, furrow),
    k: N = key.mul(hollow.mul(0.55).add(0.45)).mul(mix(float(1), float(0.62), smoothstep(7, 13, q.y)));
  const night: N = tones(k, vec3(0.012, 0.016, 0.045), vec3(0.05, 0.075, 0.16), vec3(0.15, 0.22, 0.42)),
    dawn: N = tones(k, vec3(0.075, 0.035, 0.06), vec3(0.24, 0.125, 0.09), vec3(0.62, 0.36, 0.2));
  let c: N = mix(night, dawn, day).add(
    mix(vec3(0.2, 0.38, 0.85), vec3(1.25, 0.72, 0.3), day)
      .mul(rim)
      .mul(0.7),
  );
  // the three worlds shine through the cracks of the bark, and their light climbs
  const [nava, yava, vyrii] = worlds(),
    vein: N = smoothstep(0.085, 0, abs(mx_noise_float(q.mul(vec3(1.05, 0.2, 1.05)).add(vec3(0, 0, 4))))),
    climb: N = sin(q.y.mul(0.8).sub(t.mul(1.5)).add(furrow.mul(2)))
      .mul(0.32)
      .add(0.72),
    low: N = smoothstep(4.2, 0.2, q.y).mul(nava),
    high: N = smoothstep(9, 15, q.y).mul(vyrii),
    mid: N = smoothstep(0.8, 3.6, q.y)
      .mul(smoothstep(15, 9, q.y))
      .mul(yava),
    light: N = vec3(0.32, 0.36, 1.9)
      .mul(low)
      .add(vec3(0.4, 1.35, 0.42).mul(mid))
      .add(vec3(2.1, 1.15, 0.28).mul(high)),
    // in the dream it runs in even steps, as numbers do
    beat: N = step(0.62, fract(way.y.mul(0.55).sub(t.mul(1.3))))
      .mul(0.8)
      .add(0.35),
    asleep: N = dial.dream;
  c = c.add(
    mix(light.mul(climb), vec3(0.12, 1.5, 1.25).mul(beat), asleep)
      .mul(vein)
      .mul(1.25),
  );
  // where it grows this moment, it is all light
  c = c.add(
    vec3(2.4, 1.7, 0.75)
      .mul(smoothstep(0.16, 0.0, age))
      .mul(step(dial.oak, 0.995)),
  );
  // the air between: a tree this large fades a little at its feet
  c = mix(c, mix(vec3(0.05, 0.1, 0.22), vec3(0.75, 0.45, 0.3), day), smoothstep(3.5, -0.5, w.y.abs()).mul(0.22));
  m.colorNode = (mirror ? c.mul(0.72) : c.mul(height.mul(0.12).add(0.95))) as N;
  return m;
}

function leaves(t: N, oak: Oak, mirror: boolean, pic: THREE.Texture) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }),
    at: N = attribute('at', 'vec4'),
    more: N = attribute('more', 'vec2'),
    u: N = uv(),
    size: N = at.w,
    born: N = more.x,
    hue: N = more.y,
    age: N = dial.oak.mul(1.1).sub(born),
    out: N = smoothstep(0, 0.07, age),
    flip = mirror ? -1 : 1,
    // each tuft turns its face to whoever looks
    right: N = (cameraWorldMatrix as N).mul(vec4(1, 0, 0, 0)).xyz,
    top: N = (cameraWorldMatrix as N).mul(vec4(0, 1, 0, 0)).xyz,
    wind: N = mx_noise_float(vec3(at.x.mul(0.18).sub(t.mul(0.5)), at.y.mul(0.2), at.z.mul(0.3).add(t.mul(0.2)))).mul(
      dial.storm.mul(1.6).add(0.55),
    ),
    a: N = hue.mul(6.28).add(wind.mul(0.5)),
    p: N = (positionLocal as N).xy,
    s: N = vec2(p.x.mul(a.cos()).sub(p.y.mul(a.sin())), p.x.mul(a.sin()).add(p.y.mul(a.cos())))
      .mul(size)
      .mul(out),
    spot: N = at.xyz.add(vec3(wind.mul(0.3), wind.mul(0.12), 0));
  let place: N = spot.add(
    right
      .mul(s.x)
      .add(top.mul(s.y))
      .mul(vec3(1, flip, 1)),
  );
  if (mirror) place = place.add(vec3(sway(t, spot), 0, 0));
  m.positionNode = place;
  const px: N = texture(pic, u),
    day: N = dial.day,
    // the crown is one great heap of light and shade, not six thousand small ones
    mid: N = vec3(0, 14.5, 0),
    n: N = at.xyz.sub(mid).div(vec3(15, 10, 12)),
    lump: N = mx_noise_float(at.xyz.mul(0.34)),
    lit: N = n
      .dot(vec3(-0.42, 0.72, 0.4))
      .mul(0.5)
      .add(0.36)
      .add(lump.mul(0.34))
      .add(px.r.sub(0.55).mul(0.62))
      .add(hue.sub(0.5).mul(0.12)),
    behind: N = smoothstep(0.55, 1.1, n.length()).mul(smoothstep(0.35, 0.85, px.r));
  m.maskNode = px.a.greaterThan(0.5).and(out.greaterThan(0.02));
  const [, , vyrii] = worlds(),
    night: N = tones(lit, vec3(0.008, 0.02, 0.05), vec3(0.03, 0.085, 0.15), vec3(0.1, 0.25, 0.36)),
    gold: N = tones(lit, vec3(0.075, 0.022, 0.035), vec3(0.42, 0.13, 0.03), vec3(1.05, 0.56, 0.12)),
    dawn: N = tones(lit, vec3(0.075, 0.05, 0.05), vec3(0.34, 0.24, 0.05), vec3(0.95, 0.72, 0.24)),
    dream: N = tones(lit, vec3(0.006, 0.03, 0.045), vec3(0.015, 0.2, 0.2), vec3(0.12, 0.85, 0.72)),
    // Vyrii wakes from the middle of the crown outwards
    awake: N = smoothstep(0, 0.35, vyrii.mul(1.5).sub(n.length())),
    calm: N = mix(night, dawn, day);
  let c: N = mix(calm, mix(gold, calm, day.mul(0.45)), awake);
  c = mix(c, dream, dial.dream);
  const edge: N = mix(mix(vec3(0.12, 0.28, 0.6), vec3(1.5, 0.9, 0.35), day.max(awake)), vec3(0.2, 1.2, 1.05), dial.dream);
  c = c.add(edge.mul(behind).mul(0.5)).add(px.g.mul(0.14).mul(c));
  // a few leaves are lamps
  const wink: N = sin(t.mul(1.7).add(hue.mul(90)))
    .mul(0.5)
    .add(0.5);
  c = c.add(edge.mul(step(0.93, hue)).mul(awake.max(dial.dream)).mul(wink).mul(1.5));
  c = c.add(
    vec3(1.9, 1.5, 0.7)
      .mul(smoothstep(0.12, 0, age))
      .mul(step(dial.oak, 0.995)),
  );
  m.colorNode = (mirror ? c.mul(0.7) : c) as N;
  const g = new THREE.InstancedBufferGeometry();
  g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 2, 1, 3]), 1);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(oak.tufts.flatMap((o) => [o.x, o.y, o.z, o.size * 1.5])), 4));
  g.setAttribute('more', new THREE.InstancedBufferAttribute(new Float32Array(oak.tufts.flatMap((o) => [o.born, o.hue])), 2));
  g.instanceCount = oak.tufts.length;
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  return o;
}

/** A large soft light that is always turned to the camera. */
export function shine(tint: string, k: N, size: number, flat = 1) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    d: N = uv().sub(0.5).length().mul(2);
  m.colorNode = color(new THREE.Color(tint)) as N;
  m.opacityNode = smoothstep(1, 0, d).pow(2.2).mul(k).clamp(0, 1);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(size, size * flat), m);
  o.renderOrder = 2;
  return o;
}

/** The whole tree and its picture in the water. `lush` thins the leaves on weak devices. */
export function oak(t: N) {
  const tree = grow(),
    group = new THREE.Group(),
    pic = tuft(),
    all: THREE.Mesh[] = [];
  for (const mirror of [false, true]) {
    const side = new THREE.Group(),
      wood = new THREE.Mesh(tree.wood, bark(t, mirror)),
      crown = leaves(t, tree, mirror, pic);
    wood.frustumCulled = false;
    if (mirror) side.scale.y = -1;
    side.add(wood, crown);
    group.add(side);
    all.push(crown);
  }
  group.position.copy(OAK);
  const [nava, , vyrii] = worlds(),
    warm: N = vyrii.mul(0.3).mul(dial.dream.oneMinus()).mul(dial.day.mul(0.4).oneMinus()),
    halo = shine('#ffb347', warm, 46, 0.8),
    cold = shine('#2fe8d0', dial.dream.mul(0.26), 46, 0.8),
    deep = shine('#5560ff', nava.mul(0.3).mul(dial.day.mul(0.5).oneMinus()), 30, 0.32);
  halo.position.set(0, 15, -13);
  cold.position.set(0, 15, -13);
  deep.position.set(0, 0.8, 8);
  group.add(halo, cold, deep);
  const lush = (k: number) => {
    for (const o of all) (o.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.round(tree.tufts.length * Math.max(0.45, k));
  };
  return { group, tree, lush, dispose: () => pic.dispose() };
}
/** Only for whoever needs the colour of something as a number that can be turned. */
export const hue = (c: string): N => uniform(new THREE.Color(c));
