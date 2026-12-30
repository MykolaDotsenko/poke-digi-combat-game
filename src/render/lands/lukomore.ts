import * as THREE from 'three/webgpu';
import { dice, type Air, type Land, type N, verge } from './kit';
import { mix, vec3 } from 'three/tsl';
import { strandAir as clime } from '../quest/climes/lukomore';
import { sheet } from '../quest/brine';
import { heavens } from '../quest/heavens';
import { Terrain, spot } from '../quest/terrain';
import { Grass } from '../quest/grass';
import { PLANTS, mood, parts, stuff } from '../quest/stuff';
import { halo } from '../quest/works';

/** Lukomorye: an island that was not here yesterday, an evening the colour of a shell, and a light for whoever is late. */

const L = vec3(0.3, 0.5, 0.2);
/** The dry shore, the island, the back of the Fish; and then the morning the sea came home, or the hour in which she fell asleep again. */
export const grade = ([strand, isle, ridge]: N[]): [N, N, N, N] => {
  const l: N = isle.dot(L),
    dusk: N = mix(isle, vec3(l.mul(0.62), l.mul(0.72), l.mul(1.3)), 0.72).mul(0.8),
    home: N = mix(isle, vec3(l.mul(0.98), l.mul(1.02), l.mul(1.02)), 0.34).mul(1.12);
  const s: N = strand.dot(L);
  // so much light needs its shadows
  return [
    mix(vec3(s, s, s), strand.pow(vec3(1.3, 1.3, 1.3)), 1.22)
      .max(0)
      .mul(0.86),
    isle,
    ridge.mul(1.08),
    mix(home, dusk, clime.turn),
  ];
};
const grow: Land['grow'] = async (k) => {
  const { m, all } = await heavens(clime, ['lukomore-strand', 'lukomore-isle', 'lukomore-ridge'], k.paint, k.t, grade);
  k.horizon(m, k.g);
  const near = new THREE.Group();
  near.name = 'near';
  k.g.add(near);
  const land = new Terrain(
      [
        [-34, 0.7],
        [-12, 0],
        [12, 0],
        [34, 0.7],
      ],
      k.t,
      k.rock,
      clime,
      undefined,
      { isles: [[-99, 99]], open: [-7.6, -10.6] },
    ),
    grass = new Grass({ t: k.t, blows: k.blows, feet: k.feet }, land.relief, clime, 4200),
    sea = sheet(k.t, clime);
  sea.position.y = -1.3;
  near.add(land.group, grass.group, sea);
  k.lush.push((n) => grass.lush(n));
  k.live.push((_, x) => grass.follow(x, 17));
  const things = await parts('lukomore'),
    lit = mood('#ffcf8a'),
    lamp = mood('#ffb347'),
    grown = { moss: vec3(0.1, 0.16, 0.06), lichen: vec3(0.6, 0.44, 0.2) },
    mat = stuff(k.t, lit, undefined, undefined, grown),
    alive = stuff(k.t, lit, undefined, undefined, { blows: k.blows }),
    fire = stuff(k.t, lamp),
    rnd = dice(41);
  const put = (name: string, x: number, z: number, turn: number, size = 1, sink = 0.08, on: THREE.Material = mat) => {
    const p = spot(land.line, x, z);
    if (!p) return;
    const o = new THREE.Mesh(things.get(name)!, on === mat && PLANTS.test(name) ? alive : on);
    o.position.copy(p).y -= sink;
    o.rotation.y = turn;
    o.scale.setScalar(size);
    o.castShadow = z > -9;
    o.receiveShadow = true;
    near.add(o);
    return o;
  };
  put('beacon', -5.6, -4.6, 0.5, 1.75, 0.1, fire);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), halo('#ffc060', 0.42));
  glow.position.set(-5.6, 4, -4.2);
  near.add(glow);
  for (const [n, x, z, turn, s] of [
    ['hut', 8.4, -6.8, -0.4, 1.15],
    ['hut', -12.4, -6.6, 0.4, 1.1],
    ['pear', 4.2, -7, 1, 1.3],
    ['pear', -9, -7, 2, 1.35],
    ['pear', 12.6, -5.6, 4, 1.3],
    ['net', 1, -5.4, 0.15, 1.15],
    ['wreck', -1.8, -7.4, 0.35, 1.1],
    ['shell', 6, -3.6, 0.5, 1.2],
    ['coral', -3.2, -3.8, 1, 1.2],
    ['coral', 10.4, -3.8, 2, 1.3],
    ['boulder', 3, -4, 0, 0.8],
    ['boulder', -7.8, -3.6, 2, 0.9],
    ['trinket', 0.6, -2.9, 1, 1.4],
    ['trinket', -5, -2.8, 3, 1.3],
  ] as const)
    put(n, x, z, turn, s, n === 'wreck' ? 0.2 : 0.06);
  for (let i = 0; i < 16; i++) put('reed', -14 + i * 1.9 + rnd(), -3.4 - rnd() * 3, rnd() * 6, 0.9 + rnd() * 0.5, 0.05);
  // rocks stand in the sea and wait for ships
  for (const [x, z, s] of [
    [-13, -19, 1.2],
    [6, -24, 1.4],
    [15, -17, 1.1],
  ]) {
    const o = new THREE.Mesh(things.get('stack')!, mat);
    o.position.set(x, -2.4, z);
    o.rotation.y = rnd() * 6;
    o.scale.setScalar(s);
    near.add(o);
  }
  k.live.push((time) => {
    lit.glow.value = 0.9 + 0.12 * Math.sin(time * 1.4);
    lamp.glow.value = 1.5 + 0.4 * Math.sin(time * 1.1);
  });
  verge(k, put, rnd, [
    ['reed', 0.8, 3],
    ['coral', 0.32, 2],
    ['boulder', 0.42, 2],
    ['trinket', 0.8, 2],
    ['shell', 0.17, 2],
  ]);
  return all[1];
};

export const lukomore: Land = {
  air: {
    ...(clime.air(clime.at(clime.origin.value)) as Air),
    cast: { kind: 'net', power: 0.8, size: 3.4, tint: '#fff2d0', below: true, floor: 0.1 },
  },
  ground: { dust: '#d8b088', crumbs: ['#a87a58', '#6a5048'] },
  wound: { dark: '#2a1c20', glow: '#8ff0ff', shine: 0.5, cool: 1, heal: 12 },
  struck: (fx, x, power) => {
    fx.fleck({ x, y: 0.3 }, Math.round(power * 16), '#c8f6ff', 3.4, 7, 0.045);
    if (power > 0.8) fx.powder(x, 0.1, 0.2, Math.round(power * 6), 0.7, lukomore.ground.dust, true);
  },
  weather: (fx, at) => {
    if (Math.random() < 0.35) fx.blades(at + (Math.random() - 0.5) * 16, 3, 0.6, -2 - Math.random() * 4, ['#ffffff', '#ffe4ea', '#ffd0dc']);
    if (Math.random() < 0.2) fx.firefly(at + (Math.random() - 0.5) * 14);
  },
  grow,
};
