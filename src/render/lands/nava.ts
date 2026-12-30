import * as THREE from 'three/webgpu';
import { mix, vec3 } from 'three/tsl';
import { dice, type Air, type Land, type N, verge } from './kit';
import { navaAir as clime } from '../quest/climes/nava';
import { heavens } from '../quest/heavens';
import { Terrain, spot } from '../quest/terrain';
import { Grass } from '../quest/grass';
import { PLANTS, mood, parts, stuff } from '../quest/stuff';

/** Nava: a hall under the roots of the Oak, lit by acorns and by those who rise. The adventure walks through it from one end to the other. */

/** The same hall in four lights: the bank, the halls, the river, and the day that has found its way down. */
export const grade = ([shore, roots, dawn]: N[]): [N, N, N, N] => {
  const l: N = roots.dot(vec3(0.3, 0.5, 0.2));
  return [shore, roots, mix(roots, vec3(l.mul(0.82), l.mul(0.9), l.mul(1.3)), 0.6).mul(0.94), dawn];
};
const grow: Land['grow'] = async (k) => {
  const { m, all } = await heavens(clime, ['nava-shore', 'nava-roots', 'nava-dawn'], k.paint, k.t, grade);
  k.horizon(m, k.g);
  const near = new THREE.Group();
  near.name = 'near';
  k.g.add(near);
  const land = new Terrain(
      [
        [-34, 0.9],
        [-12, 0],
        [12, 0],
        [34, 0.9],
      ],
      k.t,
      k.rock,
      clime,
    ),
    grass = new Grass({ t: k.t, blows: k.blows, feet: k.feet }, land.relief, clime, 6000);
  near.add(land.group, grass.group);
  k.lush.push((n) => grass.lush(n));
  k.live.push((_, x) => grass.follow(x, 17));
  const things = await parts('nava'),
    quiet = mood('#8af0e4'),
    lit = mood('#ffb040'),
    grown = { moss: vec3(0.05, 0.16, 0.16), lichen: vec3(0.2, 0.5, 0.52) },
    mat = stuff(k.t, quiet, undefined, undefined, grown),
    alive = stuff(k.t, quiet, undefined, undefined, { blows: k.blows }),
    warm = stuff(k.t, lit),
    rnd = dice(61);
  k.live.push((time) => {
    quiet.glow.value = 0.8 + 0.2 * Math.sin(time * 1.1);
    lit.glow.value = 1.3 + 0.15 * Math.sin(time * 5) + 0.08 * Math.sin(time * 13);
  });
  const put = (name: string, x: number, z: number, turn: number, size = 1, sink = 0.08, m = mat) => {
    const p = spot(land.line, x, z);
    if (!p) return;
    const o = new THREE.Mesh(things.get(name)!, m === mat && PLANTS.test(name) ? alive : m);
    o.position.copy(p).y -= sink;
    o.rotation.y = turn;
    o.scale.setScalar(size);
    o.castShadow = z > -9;
    o.receiveShadow = true;
    near.add(o);
    return o;
  };
  put('fire', -4.9, -3.4, -0.7, 1.05, 0.05, warm);
  put('arch', 3.6, -6.4, 0.22, 1.25, 0.2);
  put('arch', -9.6, -8.2, -0.5, 1.1, 0.2);
  for (const [x, z, s] of [
    [-6.6, -9.4, 1],
    [0.2, -11.5, 0.9],
    [8.6, -8.8, 1.1],
    [13.6, -11.6, 1],
    [-13.4, -10.8, 1.1],
  ])
    put('pillar', x, z, rnd() * 6, s, 0.3);
  for (const [n, x, z, s] of [
    ['bells', -3, -3.2, 1],
    ['bells', 7.4, -4.4, 1.2],
    ['caps', 2.6, -3.6, 1.1],
    ['caps', -7.8, -4.8, 1.4],
    ['caps', 9.8, -5.2, 1.3],
    ['curl', -1.6, -4.4, 1.1],
    ['curl', 5.6, -3.5, 1],
    ['curl', -10.6, -4.6, 1.3],
    ['knot', 5.4, -5.6, 1.1],
    ['knot', -5.8, -6, 1],
    ['stones', 0.6, -3.1, 0.8],
    ['stones', 8.4, -3.2, 0.9],
  ] as const)
    put(n, x, z, rnd() * 6, s, 0.04);
  for (const [x, y, z, s] of [
    [-2.2, 10.2, -5.4, 1.3],
    [6.4, 9.6, -4.6, 1.2],
    [-8.6, 9.8, -4.8, 1.4],
    [11.4, 10, -6, 1.3],
  ]) {
    const o = put('tress', x, z, rnd(), s);
    if (o) o.position.y = y;
  }
  // three acorns that somebody lights every evening for those who are late
  for (const [x, y, z] of [
    [-1.4, 4.7, -4.6],
    [4.2, 5.3, -5.4],
    [9.4, 4.5, -4.8],
  ]) {
    const o = put('lamp', x, z, 0, 0.9, 0, warm);
    if (o) o.position.y = y;
  }
  verge(k, put, rnd, [
    ['caps', 0.5, 4],
    ['bells', 0.36, 4],
    ['curl', 0.27, 2],
    ['stones', 0.5, 1],
  ]);
  return all[1];
};

export const nava: Land = {
  air: {
    ...(clime.air(clime.at(clime.origin.value)) as Air),
    cast: { kind: 'net', power: 0.7, size: 4.2, tint: '#9adcff', below: true, floor: 0.16, pace: 0.5 },
  },
  ground: { dust: '#6a5a86', crumbs: ['#3a2a44', '#241a34'] },
  wound: { dark: '#0a0612', glow: '#8a6aff', shine: 0.8, cool: 1, heal: 14 },
  struck: (fx, x, power) => {
    // souls that have slept in the ground start up
    for (let i = 0; i < power * 7; i++) fx.soul(x, i % 3 ? '#9af4ff' : '#b69aff', 2.4);
    if (power > 0.8) fx.powder(x, 0.1, 0.2, Math.round(power * 6), 0.7, nava.ground.dust, true);
  },
  weather: (fx, at) => {
    if (Math.random() < 0.7) fx.soul(at, Math.random() < 0.35 ? '#b69aff' : '#9af4ff');
    if (Math.random() < 0.14)
      fx.wisp({ x: at + (Math.random() - 0.5) * 14, y: 0.3, z: -3 - Math.random() * 4 }, 1, '#5a5a9a', 0.2, 0.15, 0.5);
  },
  grow,
};
