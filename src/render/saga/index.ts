import * as THREE from 'three/webgpu';
import { attribute, fract, positionLocal, smoothstep, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Kit, Land, N } from '../lands/kit';
import { mood, parts, stuff } from '../quest/stuff';
import { tongue } from '../quest/river';
import { blow, dial } from './dials';
import { floor, sea, sky, stone } from './sea';
import { eyes, fangs, serpent } from './serpent';
import { Constellation, type Beast } from './stars';
import { OAK, oak, shine } from './tree';

/**
 * The first sea with the Oak in it: the only place of the game where nobody fights. Films go there to tell how everything began.
 * All it shows is turned by the dials.
 */

/** What is fetched only for the pictures that need it: a beast in the sky, the hall of the First Fire, or the serpent. */
type Guest = Beast | 'hall' | 'serpent';
let need: ((what: Guest) => Promise<void>) | null = null;
export const summon = (what: readonly Guest[]) => Promise.all(what.map((w) => need?.(w)));

/** Cables wound round the tree by people: they climb in turns, and count. */
function wires(k: Kit, trunk: (y: number) => { x: number; z: number; r: number }) {
  const all: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const line: THREE.Vector3[] = [],
      way = i % 2 ? -1 : 1;
    for (let j = 0; j <= 90; j++) {
      const u = j / 90,
        y = 0.4 + u * 11.5 + 0.25 * Math.sin(u * 17 + i),
        a = i * 1.256 + way * u * (9 + i * 1.3),
        { x, z, r } = trunk(y),
        off = r * 1.09 + 0.1 + 0.05 * Math.sin(j + i);
      line.push(new THREE.Vector3(x + Math.cos(a) * off, y, z + Math.sin(a) * off));
    }
    // then the wire leaves the tree and hangs away to its mast
    const side = i % 2 ? -1 : 1,
      from = line[line.length - 1],
      to = new THREE.Vector3(side * (22 + i * 3), 6.5 + i * 0.6, -4 + i * 2);
    for (let j = 1; j <= 26; j++) {
      const u = j / 26;
      line.push(
        from
          .clone()
          .lerp(to, u)
          .add(new THREE.Vector3(0, -7 * u * (1 - u), 0)),
      );
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 420, 0.075, 6);
    all.push(g);
  }
  const g = mergeGeometries(all)!,
    m = new THREE.MeshBasicNodeMaterial({ fog: false }),
    way: N = attribute('uv', 'vec2'),
    run: N = fract(way.x.mul(7).sub(k.t.mul(0.45)));
  m.colorNode = (vec3(0.012, 0.02, 0.03) as N).add(vec3(0.1, 0.42, 0.4).mul(smoothstep(0.2, 0.9, dial.wires))).add(
    vec3(0.5, 3.2, 2.7)
      .mul(smoothstep(0.86, 0.99, run))
      .mul(dial.dream.mul(0.6).add(0.4)),
  );
  // they are pulled up from below
  m.maskNode = way.x.lessThan(dial.wires.mul(1.02));
  const o = new THREE.Mesh(g, m);
  o.position.copy(OAK);
  o.frustumCulled = false;
  k.g.add(o);
  k.live.push(() => void (o.visible = dial.wires.value > 0.005));
}
/** The acorn: a small warm light under the greatest root, that beats like a heart. */
function acorn(k: Kit) {
  const o = new THREE.Group(),
    m = new THREE.MeshBasicNodeMaterial({ fog: false }),
    cup = new THREE.MeshBasicNodeMaterial({ fog: false }),
    p: N = positionLocal;
  m.colorNode = (vec3(1.35, 0.56, 0.08) as N).mul(smoothstep(-0.5, 0.35, p.y).mul(0.6).add(0.55)).mul(dial.acorn.mul(0.8).add(0.2));
  cup.colorNode = (vec3(0.13, 0.055, 0.02) as N).mul(
    fract(p.y.mul(16).add(p.x.mul(9)))
      .mul(0.5)
      .add(0.6),
  );
  const seed = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18).scale(1, 1.32, 1), m),
    cap = new THREE.Mesh(new THREE.SphereGeometry(0.39, 24, 10, 0, Math.PI * 2, 0, 1.35).translate(0, 0.12, 0), cup),
    glow = shine('#ffb04a', dial.acorn.mul(0.42), 9);
  glow.position.z = 0.6;
  o.add(seed, cap, glow);
  o.position.set(1.7, 1.9, OAK.z + 10.6);
  k.g.add(o);
  k.live.push((time) => {
    const u = dial.acorn.value,
      beat = Math.max(0, Math.sin(time * 3.4)) ** 8;
    o.visible = u > 0.01;
    o.scale.setScalar((0.8 + 0.5 * u) * (1 + 0.12 * beat * u));
    o.rotation.z = 0.35 + 0.09 * u * Math.sin(time * 21) * beat;
    glow.scale.setScalar(0.8 + 0.5 * beat);
  });
}
/** Sparks from under the hammer: each flies up in its own arc and stays in the sky for a while. */
function sparks(k: Kit) {
  const N0 = 520,
    g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1) as unknown as THREE.InstancedBufferGeometry),
    fly = new Float32Array(N0 * 4),
    m = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    });
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N0; i++) {
    const a = rnd() * Math.PI * 2,
      v = 5 + 13 * rnd() ** 1.6;
    fly.set([Math.cos(a) * v * 0.8, 7 + 15 * rnd(), Math.sin(a) * v * 0.45 + 4, rnd()], i * 4);
  }
  g.setAttribute('fly', new THREE.InstancedBufferAttribute(fly, 4));
  g.instanceCount = N0;
  const f: N = attribute('fly', 'vec4'),
    p: N = positionLocal,
    age: N = blow.div(f.w.mul(2.4).add(2.6)).clamp(0, 1),
    drag: N = blow.mul(-0.9).exp().oneMinus().div(0.9),
    size: N = f.w.mul(0.2).add(0.09).mul(age.oneMinus().pow(0.6)),
    u: N = attribute('uv', 'vec2');
  m.positionNode = f.xyz
    .mul(drag)
    .add(vec3(0, blow.mul(blow).mul(-0.75), 0))
    .add(vec3(p.x.mul(size), p.y.mul(size).mul(1.6), 0));
  m.colorNode = (vec3(3, 1.5, 0.45) as N).mul(age.oneMinus().mul(0.8).add(0.4));
  m.opacityNode = smoothstep(1, 0, u.sub(0.5).length().mul(2)).pow(1.6);
  const o = new THREE.Mesh(g, m);
  o.position.set(OAK.x, 2.2, OAK.z + 5);
  o.frustumCulled = false;
  k.g.add(o);
  const flash = shine('#ffe2a8', blow.mul(-2.6).exp(), 34);
  flash.position.set(OAK.x, 2.6, OAK.z + 8);
  k.g.add(flash);
  k.live.push(() => {
    const t = blow.value as number;
    o.visible = t < 5.2;
    flash.visible = t < 2.5;
  });
}
/** The First Fire, twelve seats round it, and the door. The seats are those that still stand in Vyrii. */
async function hall(k: Kit) {
  const all = await parts('vyrii'),
    g = new THREE.Group(),
    gold = mood('#ffc45a'),
    mat = stuff(k.t, gold),
    put = (n: string, to: THREE.Object3D, x = 0, y = 0, z = 0, turn = 0, size = 1) => {
      const o = new THREE.Mesh(all.get(n)!, mat);
      o.position.set(x, y, z);
      o.rotation.y = turn;
      o.scale.setScalar(size);
      o.castShadow = o.receiveShadow = true;
      to.add(o);
      return o;
    },
    FIRE = -3.2;
  gold.glow.value = 1.2;
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * (1.02 + 0.96 * ((i + (i > 5 ? 1.4 : 0)) / 12.4)),
      x = Math.cos(a) * 5.6,
      z = FIRE + 0.6 + Math.sin(a) * 3.1;
    put('seat', g, x, -0.05, z, Math.atan2(z - FIRE, -x), 0.95);
  }
  const door = new THREE.Group(),
    leaves = [1, -1].map((side) => {
      const hinge = new THREE.Group();
      put('door', hinge).scale.z = side;
      hinge.position.z = side * 2.05;
      door.add(hinge);
      return { hinge, side };
    });
  put('frame', door);
  door.position.set(0.2, -0.1, FIRE - 4.6);
  door.rotation.y = -Math.PI / 2;
  door.scale.setScalar(0.92);
  g.add(door);
  const beyond = shine('#ffd890', dial.door.clamp(0, 1).mul(0.6), 9);
  beyond.position.set(0.2, 2.2, FIRE - 5.4);
  g.add(beyond);
  const fire = [tongue(k.t, 1.9, 3.1, 3, { gold: true }), tongue(k.t, 1.5, 2.2, 11, { gold: true }), tongue(k.t, 1.4, 1.9, 19, {})];
  fire.forEach(({ mesh }, i) => {
    mesh.position.set([0, -0.34, 0.36][i], 0.06, FIRE + [0, 0.12, 0.16][i]);
    g.add(mesh);
  });
  const warm = shine('#ff9a3c', dial.fire.mul(0.5), 11, 0.75);
  warm.position.set(0, 1.1, FIRE - 0.4);
  g.add(warm);
  // whoever stands behind the shut door has been given no place; only a chill comes through
  k.g.add(g);
  k.live.push((time) => {
    const u = dial.fire.value;
    g.visible = u > 0.02;
    if (!g.visible) return;
    fire.forEach((f, i) => (f.k.value = u * (0.86 + 0.08 * Math.sin(time * 3.4 + i * 1.7))));
    const d = dial.door.value;
    door.visible = d > -0.5;
    for (const { hinge, side } of leaves) hinge.rotation.y = side * -1.9 * Math.max(0, d);
  });
}

export const saga: Land = {
  air: {
    sun: ['#a8bcff', 3.1],
    sky: ['#5a6cc8', 0.42],
    ground: '#1c2450',
    rift: ['#8fc4ff', 4.4],
    kick: ['#ffc890', 4.2],
    fog: '#16244a',
    shine: 1.6,
    wet: 0,
    warm: '#ffb060',
    glare: [0, 5, 0.5, '#a8c4ff'],
    mist: ['#7f9cff', 0.18],
    tone: { dark: '#dfe6ff', light: '#fff6ea', punch: 1.08, rich: 1.1 },
  },
  ground: { dust: '#aab8e8', crumbs: ['#5a6aa0', '#38406c'] },
  wound: { dark: '#0a1024', glow: '#9fd0ff', shine: 1, cool: 1, heal: 10 },
  struck: () => {},
  weather: () => {},
  grow: async (k) => {
    const [night, gold] = await Promise.all([k.paint('saga-night'), k.paint('saga-gold')]),
      at = sky(k, night, gold);
    sea(k, at);
    stone(k);
    floor(k);
    const tree = oak(k.t);
    k.g.add(tree.group);
    k.lush.push(tree.lush);
    k.live.push(() => void (tree.group.visible = dial.oak.value > 0.001));
    wires(k, tree.tree.trunk);
    acorn(k);
    sparks(k);
    fangs(k);
    eyes(k);
    const beasts = new Map<Beast, Constellation>(),
      jobs = new Map<string, Promise<void>>();
    need = (what) => {
      let q = jobs.get(what);
      if (!q) {
        q =
          what === 'hall'
            ? hall(k)
            : what === 'serpent'
              ? serpent(k)
              : Constellation.create(what, k.t).then((b) => {
                  beasts.set(what, b);
                  k.g.add(b.group);
                });
        jobs.set(what, q);
        q.catch(() => jobs.delete(what));
      }
      return q;
    };
    k.live.push((time) => {
      const fight = dial.rival.value > 0.01;
      for (const [what, b] of beasts)
        b.update(time, dial.beast.value > 0.01 && (fight ? what === 'eagle' || what === 'bear' : what === shown), fight);
    });
    return night;
  },
};
/** Whose turn it is in the sky. */
let shown: Beast | null = null;
export const reveal = (b: Beast | null) => void (shown = b);
