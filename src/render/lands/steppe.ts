import * as THREE from 'three/webgpu';
import { mix, mx_noise_float, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { dice, type Air, type Land, type N } from './kit';
import { airOf, front, origin, weather, weatherAt } from '../quest/climate';
import { Terrain, spot } from '../quest/terrain';
import { Grass } from '../quest/grass';
import { mood, parts, stuff } from '../quest/stuff';

/**
 * The open steppe before the Oak. The adventure walks through it from one end to the other (src/render/quest);
 * as an arena it is one place of it, in whatever weather the story has brought there.
 */

/** Where the hero stands, metres of the level from `origin`. */
export const here: N = uniform(0);

/** Three paintings of one country: they lie exactly on one another, so that the weather can change while one looks. */
export async function heavens(paint: (name: string) => Promise<THREE.Texture>, t: N) {
  const [frost, noon, spring] = await Promise.all(['steppe-frost', 'steppe-noon', 'steppe-spring'].map(paint)),
    m = new THREE.MeshBasicNodeMaterial({ depthWrite: false, fog: false }),
    u: N = uv(),
    w = weather(origin.add(here)),
    ground: N = smoothstep(0.36, 0.3, u.y),
    ripple: N = mx_noise_float(vec3(u.x.mul(46).add(t.mul(0.5)), u.y.mul(150), t.mul(0.1))),
    // clouds go slowly, the country stays where it is
    at: N = u.add(vec2(ripple.mul(ground).mul(0.0006), ripple.mul(ground).mul(0.0008))),
    lit = (q: THREE.Texture): N => (texture(q, at).rgb as N).pow(vec3(2.2, 2.2, 2.2)).mul(2.5);
  const cold: N = lit(frost),
    grey: N = cold.dot(vec3(0.3, 0.5, 0.2)),
    // under the dead lines the same morning has lost its colours and gained some rust
    wires: N = mix(cold, vec3(grey, grey, grey).mul(vec3(1.08, 1, 0.86)), 0.45);
  m.colorNode = mix(mix(mix(wires, cold, w.frost), lit(noon).mul(vec3(0.86, 0.8, 0.74)), w.noon), lit(spring), w.spring);
  return { m, back: frost };
}

const grow: Land['grow'] = async (k) => {
  const { m, back } = await heavens(k.paint, k.t);
  k.horizon(m, k.g);
  // ---- the arena: a flat piece of the way ----
  const near = new THREE.Group();
  near.name = 'near';
  k.g.add(near);
  const land = new Terrain(
      [
        [-34, 0.6],
        [-12, 0],
        [12, 0],
        [34, 0.6],
      ],
      k.t,
      k.rock,
    ),
    grass = new Grass({ t: k.t, blows: k.blows, feet: k.feet }, land.relief, 9500);
  near.add(land.group, grass.group);
  k.lush.push((n) => grass.lush(n));
  k.live.push((_, x) => grass.follow(x, 17));
  const things = await parts('steppe'),
    quiet = mood('#ffc070'),
    w = weather(origin),
    mat = stuff(k.t, quiet, w.frost),
    rnd = dice(12);
  quiet.glow.value = 0.5;
  const put = (name: string, x: number, z: number, turn: number, size = 1, sink = 0) => {
    const p = spot(land.line, x, z);
    if (!p) return;
    const o = new THREE.Mesh(things.get(name)!, mat);
    o.position.copy(p).y -= sink;
    o.rotation.y = turn;
    o.scale.setScalar(size);
    o.castShadow = z > -8;
    o.receiveShadow = true;
    near.add(o);
  };
  put('baba', -4.7, -3.4, -1.0, 1.05, 0.06);
  put('singer', 5.6, -4.4, -2.1, 1, 0.1);
  put('singer', 7.4, -7, -1.4, 0.85, 0.2);
  put('rick', 9.6, -10, 0.3, 1.1);
  put('rick', -11, -12, 1.2, 1);
  for (const [x, z] of [
    [-8.2, -7.4],
    [-9.6, -10.6],
    [3.4, -12.5],
    [12.4, -14],
    [-3.2, -15],
  ])
    put('birch', x, z, rnd() * 6, 0.9 + rnd() * 0.5, 0.1);
  return back;
};

const start = airOf({ frost: 0, noon: 0, wires: 0, spring: 1 });
export const steppe: Land = {
  air: { ...(start as Air) },
  ground: { dust: '#8f8a6a', crumbs: ['#5a4632', '#4c5a2c'] },
  wound: { dark: '#1a120c', glow: '#ffb860', shine: 0.6, cool: 1, heal: 14 },
  struck: (fx, x, power) => {
    fx.blades(x, Math.round(power * 15), 0.7 + power * 0.35);
    if (power > 0.8) fx.powder(x, 0.1, 0.2, Math.round(power * 6), 0.7, steppe.ground.dust, true);
  },
  weather: (fx, at) => {
    const w = weatherAt(origin.value + here.value);
    if (w.spring > 0.4) fx.firefly(at);
  },
  grow,
};
/** Spring everywhere, as the tale leaves it behind, or the weather of one place of the level. */
export function season(at: number | null) {
  origin.value = at ?? 0;
  here.value = 0;
  if (at === null) front.value = 1e5;
  Object.assign(steppe.air, airOf(weatherAt(at ?? 0)));
}
