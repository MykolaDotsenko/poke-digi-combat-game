import * as THREE from 'three/webgpu';
import {
  Fn,
  If,
  float,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalWorld,
  positionWorld,
  sin,
  smoothstep,
  vec3,
  vec4,
} from 'three/tsl';
import { LEVEL, river, tongue } from '../quest/river';
import { riverAir as clime } from '../quest/climes/bridge';
import { heavens } from '../quest/heavens';
import { span } from '../quest/span';
import { PLANTS, mood, parts, stuff } from '../quest/stuff';
import { dice, type Air, type Land, type N } from './kit';
import { fine } from '../crust';
import { berries } from '../growth';
import { ripple } from '../quake';

/**
 * Wood that has burnt for a thousand years: coal broken into squares, and ash on whatever looks up. Where fire has not come yet the red wood of
 * viburnum still shows. `skin` gives the colour, and in the last place how much fire looks out of the cracks.
 */
const burnt = (paint: N): N =>
  Fn(() => {
    const w: N = positionWorld,
      wood: N = (paint as N).xyz.toVar(),
      up: N = (normalWorld as N).y.toVar(),
      out: N = vec4(0, 0, 0, 0).toVar();
    If(fine.greaterThan(0.5), () => {
      const grain: N = mx_fractal_noise_float(w.mul(vec3(5.5, 9, 1.1)), 3),
        slow: N = mx_noise_float(w.mul(0.75).add(4)),
        // coal cracks across the log and along it
        rift: N = mx_noise_float(w.mul(vec3(3.4, 3.4, 5.2)).add(grain.mul(0.5))).abs(),
        ash: N = smoothstep(0.35, 0.95, up.add(slow.mul(0.4)).add(grain.mul(0.35))),
        coal: N = mix(vec3(0.035, 0.028, 0.045), vec3(0.17, 0.12, 0.15), grain.mul(0.5).add(0.5)),
        alive: N = smoothstep(0.3, 0.55, slow.add(grain.mul(0.2))),
        c: N = mix(mix(coal, wood.mul(0.75), alive.mul(0.6)), vec3(0.42, 0.38, 0.46), ash.mul(0.62));
      out.assign(
        vec4(c.mul(smoothstep(0.07, 0.01, rift).mul(-0.7).add(1)), smoothstep(0.045, 0.004, rift).mul(smoothstep(0.35, -0.15, slow))),
      );
    }).Else(() => {
      const rift: N = mx_noise_float(w.mul(vec3(3.4, 3.4, 3.2)));
      out.assign(
        vec4(
          mix(vec3(0.09, 0.07, 0.09), vec3(0.29, 0.25, 0.31), smoothstep(0.3, 1, up).mul(0.8)).mul(rift.mul(0.5).add(1)),
          smoothstep(0.045, 0.004, rift.abs()).mul(0.3),
        ),
      );
    });
    return out;
  })();

/** The red-hot bridge over the river of fire, at night. The adventure comes here from its burnt bank. */

/** How high the river can spit beside the bridge, metres, and where. */
const SPOUTS = [
  [-9.5, -7.5, 9],
  [5.5, -9, 11],
  [12.5, -6.5, 8],
  [-3.4, -12, 12],
] as const;
const grow: Land['grow'] = async (k) => {
  const { m, all } = await heavens(clime, ['river-ash', 'river-night', 'river-dawn'], k.paint, k.t, ([ash, night, dawn]) => [
    ash,
    night,
    night.mul(vec3(0.92, 0.94, 1.12)),
    dawn,
  ]);
  k.horizon(m, k.g);
  const near = new THREE.Group();
  near.name = 'near';
  k.g.add(near);
  const things = await parts('bridge'),
    hot = mood('#ff5a1c'),
    quiet = mood('#ff6a24'),
    ember = stuff(k.t, hot),
    mat = stuff(k.t, quiet),
    alive = stuff(k.t, quiet, undefined, undefined, { blows: k.blows }),
    flood = river(k.t, clime, 0.7),
    rnd = dice(43);
  things.set('bunches', berries(things.get('bloom')!, rnd, 26));
  things.set('few', berries(things.get('bloom')!, rnd, 11));
  let skin!: N;
  const wood = stuff(k.t, hot, float(0) as N, (_q, paint) => (skin = burnt(paint)).xyz),
    w: N = positionWorld,
    breath: N = sin(k.t.mul(0.9).add(w.x.mul(0.7)).add(w.z))
      .mul(0.4)
      .add(0.75);
  // fire asleep in the cracks; a blow wakes it
  wood.emissiveNode = (wood.emissiveNode as N).mul(0.45).add(
    vec3(1.5, 0.3, 0.03)
      .mul(skin.w)
      .mul(breath.add(ripple(k.blows, w, 1.8, 1.1).mul(4))),
  );
  near.add(
    flood,
    span(
      things,
      wood,
      [
        [-20, 0, 0, 0],
        [0, 0, 20, 0],
      ],
      [[-11.6, -9.2]],
    ),
  );
  // the bridge is two decks wide here: the little ones watch from behind the rail
  const rear = span(things, wood, [[-20, -0.02, 20, -0.02]], [[-40, 40]]);
  rear.position.z = -4;
  near.add(rear);
  const put = (name: string, x: number, y: number, z: number, turn: number, size: number, own = PLANTS.test(name) ? alive : mat) => {
      const o = new THREE.Mesh(things.get(name)!, own);
      o.position.set(x, y, z);
      o.rotation.y = turn;
      o.scale.setScalar(size);
      o.castShadow = z > -9;
      o.receiveShadow = true;
      near.add(o);
      return o;
    },
    // what a plain picture does without
    extra: THREE.Object3D[] = [];
  k.lush.push((n) => {
    for (const o of extra) o.visible = n > 0.6;
  });
  // a carved gate on the left, islands of basalt with viburnum on them behind the rail
  put('tower', -10.4, -0.05, -0.2, 0.72, 1, stuff(k.t, hot));
  for (const [x, z, s] of [
    [-6.8, -9.5, 1.5],
    [8.6, -11.5, 1.8],
    [2.2, -17, 2],
    [-14, -15, 2.1],
    [16, -9.5, 1.5],
  ]) {
    put('basalt', x, LEVEL - 0.3, z, x, s);
    put('basalt', x + 1.5 * s, LEVEL - 0.9, z - 0.6, x + 2, s * 0.8);
    put('kalyna', x - 0.2, LEVEL + s * 1.15, z + 0.4, x, 1.1);
  }
  // viburnum does not burn: it stands on columns of its own, as high as the planks; every bush has seen other years
  for (const [x, z, high, wide, fruit, main] of [
    [-7.6, -7.9, 1.62, 1.45, 'bunches', 1],
    [-5.4, -9.6, 0.95, 1.1, 'few', 0],
    [-2.5, -8.7, 1.12, 1.35, 'few', 0],
    [3.3, -8.3, 1.5, 1.25, 'bunches', 1],
    [6.1, -9.4, 0.85, 1, '', 0],
    [8.8, -7.7, 1.75, 1.7, 'bunches', 1],
  ] as const) {
    const turn = x * 2.3,
      own = [put('raft', x, -0.35, z, x, 1.05), put('bloom', x, -0.42, z, turn, 1)];
    if (fruit) own.push(put(fruit, x, -0.42, z, turn, 1, alive));
    for (const o of own.slice(1)) o.scale.set(wide, high, wide);
    extra.push(put('basalt', x + 1.1, -2.6, z - 0.7, x * 2, 1.1), ...(main ? [] : own));
  }
  // coals that fell out of the beams
  for (let i = 0; i < 16; i++)
    extra.push(put('bomb', (rnd() - 0.5) * 24, 0.02, i % 3 ? -2.6 - rnd() * 3 : 2.1, rnd() * 6, 0.12 + rnd() ** 2 * 0.26, ember));
  const jets = SPOUTS.map(([x, z, h], i) => {
    const f = tongue(k.t, 2.4, h, i + 3, { column: true, wild: 1.6 });
    f.mesh.position.set(x, LEVEL - 0.2, z);
    near.add(f.mesh);
    return { ...f, at: x, hit: 0 };
  });
  // a heavy blow wakes the river nearest to it
  k.struck.push((x, power) => {
    for (const j of jets) if (power > 0.5 && Math.abs(j.at - x) < 7) j.hit = Math.max(j.hit, Math.min(1.2, power));
  });
  k.live.push((time, x) => {
    flood.position.x = x;
    const dt = 1 / 60;
    hot.glow.value = 0.85 + 0.25 * Math.sin(time * 1.3);
    jets.forEach((j, i) => {
      j.hit = Math.max(0, j.hit - dt * 0.8);
      const own = Math.max(0, Math.sin(time * 0.31 + i * 1.7) - 0.93) * 12,
        to = Math.min(1, Math.max(own, j.hit));
      j.k.value += (to - j.k.value) * 0.09;
      j.mesh.visible = j.k.value > 0.03;
    });
  });
  return all[1];
};

export const bridge: Land = {
  air: {
    ...(clime.air(clime.at(clime.origin.value)) as Air),
    // the moon is stronger here than on the way: cold from above, hot from below
    sky: ['#7a86d8', 1.5],
    rift: ['#a8c0ff', 5],
    kick: ['#ff9a58', 3.4],
    ground: '#8a3216',
    cast: { kind: 'net', power: 0.5, size: 5.6, tint: '#ff7430', below: true, floor: 0.3, pace: 0.8 },
  },
  ground: { dust: '#7a4a42', crumbs: ['#3a1c1a', '#8a4a2c'] },
  wound: { dark: '#120606', glow: '#ff7a2a', shine: 1.6, cool: 1.8, heal: 14 },
  struck: (fx, x, power) => {
    fx.embers(x, 0.1, Math.round(power * 30), 1.6 + power);
    // the river below answers along the whole bridge
    for (let i = 1; i < power * 4; i++) fx.embers(x + (Math.random() - 0.5) * 9, -0.6, 6, 0.7);
    fx.powder(x, 0.1, 0.2, Math.round(power * 6), 0.7, bridge.ground.dust, true);
  },
  weather: (fx, at) => {
    fx.ember(at + (Math.random() - 0.5) * 18);
    if (Math.random() < 0.3) fx.embers(at + (Math.random() - 0.5) * 20, -1.5, 1, 1);
  },
  grow,
};
