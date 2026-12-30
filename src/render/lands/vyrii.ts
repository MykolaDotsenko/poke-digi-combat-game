import * as THREE from 'three/webgpu';
import { mix, vec3 } from 'three/tsl';
import { dice, type Air, type Land, type N, verge } from './kit';
import { vyriiAir as clime } from '../quest/climes/vyrii';
import { heavens } from '../quest/heavens';
import { Terrain, spot } from '../quest/terrain';
import { Grass } from '../quest/grass';
import { Flight, shaft } from '../quest/heights';
import { PLANTS, mood, parts, stuff } from '../quest/stuff';

/** Vyrii: a bough as wide as a meadow in the crown of the Oak, where it is autumn and morning at once. */

const deepen = (c: N, k: number): N =>
  mix(c.dot(vec3(0.3, 0.5, 0.2)).mul(vec3(1, 1, 1)), c.pow(vec3(1.35, 1.35, 1.35)), 1.25)
    .max(0)
    .mul(k);
/** The door, the garden, the top, and the two evenings that may follow: one with every star, one without anybody. */
export const grade = ([door, garden, crown]: N[]): [N, N, N, N] => {
  const l: N = crown.dot(vec3(0.3, 0.5, 0.2)),
    dusk: N = mix(crown.mul(vec3(1.5, 1.2, 1.25)), vec3(l.mul(2.1), l.mul(1.35), l.mul(1.15)), 0.35),
    d: N = door.dot(vec3(0.3, 0.5, 0.2)),
    noon: N = mix(door, vec3(d.mul(0.92), d.mul(1.06), d.mul(1.1)), 0.5).mul(1.12);
  // so near to the sun a painting of clouds has to keep its shadows
  return [deepen(door, 0.5), deepen(garden, 0.52), crown.mul(1.15), mix(dusk, noon.mul(0.62), clime.turn)];
};
const grow: Land['grow'] = async (k) => {
  const { m, all } = await heavens(clime, ['vyrii-door', 'vyrii-garden', 'vyrii-crown'], k.paint, k.t, grade);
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
      undefined,
      { isles: [[-99, 99]], open: [-7.4, -10.4] },
    ),
    grass = new Grass({ t: k.t, blows: k.blows, feet: k.feet }, land.relief, clime, 6000);
  near.add(land.group, grass.group);
  k.lush.push((n) => grass.lush(n));
  k.live.push((_, x) => grass.follow(x, 17));
  const things = await parts('vyrii'),
    lit = mood('#ffc860'),
    grown = { moss: vec3(0.2, 0.2, 0.04), lichen: vec3(0.62, 0.46, 0.14) },
    mat = stuff(k.t, lit, undefined, undefined, grown),
    alive = stuff(k.t, lit, undefined, undefined, { blows: k.blows }),
    rnd = dice(83);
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
  // the door stands open here: behind it is only sky
  put('frame', -6.4, -7.4, -0.95, 0.95, 0.2);
  for (const [s, z] of [
    [1, 1],
    [-1, -1],
  ]) {
    const o = put('door', -6.4, -7.4, 0, 0.95, 0.16);
    if (!o) continue;
    o.position.x += -0.95 * 2.05 * z * Math.sin(0.95);
    o.position.z += 0.95 * 2.05 * z * Math.cos(0.95);
    o.scale.z *= s;
    o.rotation.y = -0.95 - s * 1.75;
  }
  for (const [n, x, z, s] of [
    ['trunk', 5.2, -9.4, 1.05],
    ['trunk', -14.2, -10.4, 1.1],
    ['trunk', 14.4, -8.8, 1],
    ['arch', 2.2, -6, 1.15],
    ['arch', 10.4, -6.6, 1.2],
    ['tree', -1.4, -10.6, 1.3],
    ['tree', 9.4, -10.8, 1.4],
    ['tree', -11, -7.4, 1.2],
    ['bush', -2.6, -4.2, 1.2],
    ['bush', 6.6, -4.4, 1.3],
    ['bush', -9.6, -4.8, 1.4],
    ['bush', 12, -4.6, 1.2],
    ['fern', 0.8, -3.3, 1.1],
    ['fern', -4.6, -3.7, 1],
    ['fern', 4.3, -3.4, 1],
    ['fern', 8.9, -3.6, 1.2],
    ['fern', -7.8, -3.5, 1.1],
    ['nest', 3.4, -4.6, 1.2],
    ['seat', -0.4, -5.6, 1],
  ] as const)
    put(n, x, z, n === 'nest' ? 0.4 : n === 'seat' ? -1.4 : rnd() * 6, s, n === 'trunk' ? 0.4 : 0.05);
  for (const [x, y, z, s] of [
    [-3.4, 9.2, -5.6, 1.4],
    [7.6, 9, -5, 1.3],
    [-10.4, 9.4, -5.4, 1.5],
  ]) {
    const o = put('tress', x, z, rnd(), s);
    if (o) o.position.y = y;
  }
  for (const [x, z, w] of [
    [-3, -6.4, 3.4],
    [2.6, -8, 4.2],
    [8.4, -7, 3],
  ]) {
    const o = shaft(k.t, w, 13, '#ffe0a0', x);
    o.position.set(x, 0, z);
    near.add(o);
  }
  // those who winter here never stop flying round the trunk
  const birds = new Flight(things.get('bird')!, k.t, 26);
  near.add(birds.mesh);
  k.live.push((time) => {
    lit.glow.value = 1 + 0.12 * Math.sin(time * 1.4);
    birds.wheel(time, 1, 6.6, -13, 13, 1);
  });
  verge(k, put, rnd, [
    ['fern', 0.46, 5],
    ['bush', 0.27, 2],
    ['sprout', 0.4, 2],
  ]);
  return all[1];
};

export const vyrii: Land = {
  air: {
    ...(clime.air(clime.at(clime.origin.value)) as Air),
    cast: { kind: 'leaves', power: 0.8, size: 3.8, tint: '#ffd88a', shade: '#8a5ac0', floor: 0.8 },
  },
  ground: { dust: '#c89a5a', crumbs: ['#9a6a34', '#6a4420'] },
  wound: { dark: '#2a1408', glow: '#ffc45a', shine: 0.6, cool: 1, heal: 14 },
  struck: (fx, x, power) => {
    // gold that has lain here all winter flies up
    fx.leaves(x, 0.4, Math.round(power * 16), 4);
    if (power > 0.8) fx.powder(x, 0.1, 0.2, Math.round(power * 6), 0.7, vyrii.ground.dust, true);
  },
  weather: (fx, at) => {
    if (Math.random() < 0.75) fx.shed(at + (Math.random() - 0.5) * 16, 7, 1, 1, ['#e8a83c', '#d0702a', '#f0d068', '#a8482a']);
    if (Math.random() < 0.3) fx.blades(at + (Math.random() - 0.5) * 14, 1, 0.5, -3 - Math.random() * 3, ['#ffffff', '#fff2d0', '#cfe0ff']);
  },
  grow,
};
