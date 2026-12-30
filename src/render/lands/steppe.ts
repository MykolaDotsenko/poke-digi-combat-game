import * as THREE from 'three/webgpu';
import { flowers, type Bloom, type Seat } from '../growth';
import { float, mix, vec3 } from 'three/tsl';
import { dice, type Air, type Land, type N } from './kit';
import { steppeAir as clime } from '../quest/climes/steppe';
import { heavens } from '../quest/heavens';
import { Terrain, spot } from '../quest/terrain';
import { Grass } from '../quest/grass';
import { PLANTS, mood, parts, stuff } from '../quest/stuff';

/**
 * The open steppe before the Oak. The adventure walks through it from one end to the other (src/render/quest);
 * as an arena it is one place of it, in whatever weather the story has brought there.
 */

const grow: Land['grow'] = async (k) => {
  const { m, all } = await heavens(clime, ['steppe-frost', 'steppe-noon', 'steppe-spring'], k.paint, k.t, ([frost, noon, spring]) => {
    const grey: N = frost.dot(vec3(0.3, 0.5, 0.2));
    // under the dead lines the same morning has lost its colours and gained some rust
    return [frost, mix(frost, vec3(grey, grey, grey).mul(vec3(1.08, 1, 0.86)), 0.45), noon.mul(vec3(0.86, 0.8, 0.74)), spring];
  });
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
      clime,
    ),
    grass = new Grass({ t: k.t, blows: k.blows, feet: k.feet }, land.relief, clime, 9500);
  near.add(land.group, grass.group);
  k.lush.push((n) => grass.lush(n));
  k.live.push((_, x) => grass.follow(x, 17));
  const things = await parts('steppe'),
    quiet = mood('#ffc070'),
    grown = { moss: vec3(0.14, 0.17, 0.05), lichen: vec3(0.6, 0.42, 0.1) },
    mat = stuff(k.t, quiet, clime.mask(float(0).add(clime.origin)).first, undefined, grown),
    alive = stuff(k.t, quiet, clime.mask(float(0).add(clime.origin)).first, undefined, { blows: k.blows }),
    rnd = dice(12);
  quiet.glow.value = 0.5;
  const put = (name: string, x: number, z: number, turn: number, size = 1, sink = 0) => {
    const p = spot(land.line, x, z);
    if (!p) return;
    const o = new THREE.Mesh(things.get(name)!, PLANTS.test(name) ? alive : mat);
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
  // a meadow in bloom between the camera and the ring
  const beds: Record<Bloom, Seat[]> = { poppy: [], cornflower: [], daisy: [] },
    kinds = Object.keys(beds) as Bloom[];
  for (let i = 0; i < 26; i++) {
    const x = (i % 2 ? 1 : -1) * (1.8 + ((i * 0.618) % 1) * 8.6),
      list = beds[kinds[i % 3]];
    for (let j = 0; j < 7; j++) {
      const at = spot(land.line, x + (rnd() - 0.5) * 1.1, 3.3 + rnd() * 1.3);
      if (at) list.push({ at, up: new THREE.Vector3(0, 1, 0), size: 0.2 + rnd() * 0.16 });
    }
  }
  for (const n of kinds) flowers(k, n, beds[n]);
  return all[0];
};

export const steppe: Land = {
  air: {
    ...(clime.air(clime.at(0)) as Air),
    // the sun looks in from the side and must not bleach the baba that stands there
    glare: [-26, 6, 0.42, '#ffdcb0'],
    cast: { kind: 'clouds', power: 0.7, size: 16, tint: '#fff0c8', shade: '#6a8ad8', pace: 1.3 },
  },
  ground: { dust: '#8f8a6a', crumbs: ['#5a4632', '#4c5a2c'] },
  wound: { dark: '#1a120c', glow: '#ffb860', shine: 0.6, cool: 1, heal: 14 },
  struck: (fx, x, power) => {
    fx.blades(x, Math.round(power * 15), 0.7 + power * 0.35);
    if (power > 0.8) fx.powder(x, 0.1, 0.2, Math.round(power * 6), 0.7, steppe.ground.dust, true);
  },
  weather: (fx, at) => {
    if (clime.at(clime.origin.value + clime.here.value).last > 0.4) fx.firefly(at);
  },
  grow,
};
