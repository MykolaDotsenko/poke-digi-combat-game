import * as THREE from 'three/webgpu';
import { mix, vec3 } from 'three/tsl';
import { dice, type Air, type Land, type N, verge } from './kit';
import { forestAir as clime } from '../quest/climes/forest';
import { heavens } from '../quest/heavens';
import { Terrain, spot } from '../quest/terrain';
import { Grass } from '../quest/grass';
import { PLANTS, mood, parts, stuff } from '../quest/stuff';

/** The walking forest: a glade in its thicket, lit by its own mushrooms. The adventure walks through it from one end to the other. */

/** What a blow shakes out of the crowns, by the light they stand in. */
const LEAVES = ['#c98a34', '#8a5a24', '#5c8a34', '#e0b050'];
const grow: Land['grow'] = async (k) => {
  const { m, all } = await heavens(clime, ['forest-dusk', 'forest-deep', 'forest-dawn'], k.paint, k.t, ([dusk, deep, dawn]) => {
    // in the heart the same thicket is colder and darker still
    const l: N = deep.dot(vec3(0.3, 0.5, 0.2));
    return [dusk.mul(vec3(0.72, 0.76, 0.86)), deep.mul(0.9), mix(deep, vec3(l.mul(0.5), l.mul(0.82), l.mul(1.35)), 0.62).mul(0.86), dawn];
  });
  k.horizon(m, k.g);
  const near = new THREE.Group();
  near.name = 'near';
  k.g.add(near);
  const land = new Terrain(
      [
        [-34, 0.8],
        [-12, 0],
        [12, 0],
        [34, 0.8],
      ],
      k.t,
      k.rock,
      clime,
    ),
    grass = new Grass({ t: k.t, blows: k.blows, feet: k.feet }, land.relief, clime, 8000);
  near.add(land.group, grass.group);
  k.lush.push((n) => grass.lush(n));
  k.live.push((_, x) => grass.follow(x, 17));
  const things = await parts('forest'),
    quiet = mood('#ffd45a'),
    grown = { moss: vec3(0.05, 0.13, 0.05), lichen: vec3(0.3, 0.46, 0.34) },
    mat = stuff(k.t, quiet, undefined, undefined, grown),
    alive = stuff(k.t, quiet, undefined, undefined, { blows: k.blows }),
    rnd = dice(23);
  const put = (name: string, x: number, z: number, turn: number, size = 1, sink = 0.08) => {
    const p = spot(land.line, x, z);
    if (!p) return;
    const o = new THREE.Mesh(things.get(name)!, PLANTS.test(name) ? alive : mat);
    o.position.copy(p).y -= sink;
    o.rotation.y = turn;
    o.scale.setScalar(size);
    o.castShadow = z > -9;
    o.receiveShadow = true;
    near.add(o);
    return o;
  };
  put('idol', -4.9, -3.5, -1.05, 1.15);
  put('oak', 6.8, -8.4, 1.1, 0.95, 0.2);
  put('log', 4.4, -3.6, 0.35, 1);
  put('heap', -7.6, -4.6, -1, 0.9);
  for (const [n, x, z] of [
    ['pine', -8.4, -6.6],
    ['pine', -3.1, -10.4],
    ['pine', 2.2, -7.4],
    ['pine', 11.4, -5.8],
    ['pine', -12.6, -10],
    ['pine', 14.4, -13],
    ['spruce', -5.8, -13],
    ['spruce', 9.8, -13.4],
    ['spruce', -10.8, -14.6],
    ['spruce', 0.4, -15],
  ] as const)
    put(n, x, z, rnd() * 6, 0.85 + rnd() * 0.35);
  for (const [n, x, z, s] of [
    ['shrooms', -3.3, -3.1, 1.1],
    ['shrooms', 3.1, -4.6, 1.5],
    ['shrooms', 7.4, -5.4, 1.2],
    ['shrooms', -9, -5.4, 1.6],
    ['agaric', 5.6, -3.2, 0.9],
    ['fern', -6.2, -3.3, 1],
    ['fern', -1.6, -4.4, 1.1],
    ['fern', 1.4, -5.2, 1.2],
    ['fern', 8.8, -4.2, 1.1],
    ['fern', -10.4, -4.4, 1.3],
    ['fern', 5.2, -5.8, 1.3],
  ] as const)
    put(n, x, z, rnd() * 6, s, 0.03);
  verge(k, put, rnd, [
    ['fern', 0.85, 5],
    ['shrooms', 0.8, 2],
    ['agaric', 0.75, 1],
    ['cone', 0.24, 1],
  ]);
  return all[1];
};

export const forest: Land = {
  air: {
    ...(clime.air(clime.at(clime.origin.value)) as Air),
    cast: { kind: 'leaves', power: 1, size: 3.4, tint: '#ffe6a0', shade: '#4a86a0', floor: 0.7 },
  },
  ground: { dust: '#6f7a58', crumbs: ['#4a3626', '#2f4a30'] },
  wound: { dark: '#120f0c', glow: '#6affd0', shine: 0.7, cool: 1, heal: 14 },
  struck: (fx, x, power) => {
    fx.blades(x, Math.round(power * 9), 0.6 + power * 0.3, 0, LEAVES);
    // whatever was still hanging comes down
    for (let i = 0; i < power * 5; i++) fx.blades(x + (Math.random() - 0.5) * 9, 1, 0.2, -1 - Math.random() * 4, LEAVES);
    if (power > 0.8) fx.powder(x, 0.1, 0.2, Math.round(power * 6), 0.7, forest.ground.dust, true);
  },
  weather: (fx, at) => {
    fx.firefly(at);
    if (Math.random() < 0.1) fx.blades(at + (Math.random() - 0.5) * 16, 1, 0.3, -2 - Math.random() * 4, LEAVES);
  },
  grow,
};
