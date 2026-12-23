import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { BEASTS } from '../cast';
import { bits, fuse, joined, lighter, shade, type Detail } from './light';
import { lookOf } from './look';
import { CAST, type CharId } from '../sim/types';
import { load } from './unpack';
import { features } from './skin/features';
import { furry, scaly } from './skin/hide';
import { down } from './skin/pelt';
import { plume } from './skin/plume';

/** Layers of fur above the skin, the ones a weak device keeps first. */
const LAYERS = [0, 1 / 7, 3 / 7, 5 / 7, 1, 2 / 7, 4 / 7, 6 / 7];

/** A mesh with its lighter versions; a coat of fur is drawn once for every layer. */
class Part {
  private g: THREE.BufferGeometry[];
  constructor(
    private m: THREE.SkinnedMesh,
    fur = false,
  ) {
    this.g = ([0, 1, 2] as const).map((d) => {
      const q = lighter(m.geometry, d);
      if (!fur) return q;
      const f = new THREE.InstancedBufferGeometry();
      for (const k of Object.keys(q.attributes)) f.setAttribute(k, q.attributes[k]);
      f.setIndex(q.index);
      f.setAttribute('layer', new THREE.InstancedBufferAttribute(new Float32Array(LAYERS), 1));
      f.instanceCount = d < 2 ? 8 : 5;
      return f;
    });
  }
  show(d: Detail) {
    this.m.geometry = this.g[d];
  }
  free() {
    for (const g of this.g) g.dispose();
  }
}

/** First-stage young: they watch the fight and hop at every heavy blow. */
export class Cub {
  readonly group = new THREE.Group();
  private bones = new Map<string, { b: THREE.Object3D; q: THREE.Quaternion }>();
  private clock = uniform(0);
  private y = 0;
  private vy = 0;
  private e = new THREE.Euler();
  private q = new THREE.Quaternion();
  private parts: Part[] = [];
  private constructor(readonly char: CharId) {}
  static async create(char: CharId) {
    const c = new Cub(char),
      model = (await load(`models/${BEASTS[char].sculpt.cub}.glb.gz`)).scene,
      meshes: THREE.SkinnedMesh[] = [];
    const pw = { flash: uniform(0), tint: uniform(new THREE.Color()), glow: uniform(0), time: c.clock, line: uniform(0.003) };
    model.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh);
      else if ((o as THREE.Bone).isBone) c.bones.set(o.name, { b: o, q: o.quaternion.clone() });
    });
    const face = new THREE.Box3();
    for (const m of meshes)
      if (/^(white|iris)$/.test((m.material as THREE.Material).name)) {
        m.geometry.computeBoundingBox();
        face.union(m.geometry.boundingBox!);
      }
    joined(meshes);
    const coat: THREE.SkinnedMesh[] = [],
      small: THREE.SkinnedMesh[] = [],
      name = (m: THREE.SkinnedMesh) => (m.material as THREE.MeshStandardMaterial).name,
      hue = (m: THREE.SkinnedMesh) => (m.material as THREE.MeshStandardMaterial).color.toArray();
    for (const m of meshes) {
      m.castShadow = true;
      m.frustumCulled = false;
      if (name(m) !== 'skin') {
        (/^(main|light|accent|claw)$/.test(name(m)) ? coat : small).push(m);
        continue;
      }
      m.material = plume(pw, false);
      m.receiveShadow = true;
      c.parts.push(new Part(m));
      // a chick is mostly down: the same skin once more, in layers of fine hair
      const o = new THREE.SkinnedMesh(m.geometry, down(plume(pw, false), pw, true));
      o.bind(m.skeleton, m.bindMatrix);
      o.frustumCulled = false;
      o.position.copy(m.position);
      o.quaternion.copy(m.quaternion);
      o.scale.copy(m.scale);
      m.parent!.add(o);
      c.parts.push(new Part(o, true));
    }
    const add = (list: THREE.SkinnedMesh[], g: () => THREE.BufferGeometry, mat: THREE.Material, fur = false) => {
      if (!list.length) return;
      const o = new THREE.SkinnedMesh(g(), mat);
      o.bind(list[0].skeleton, new THREE.Matrix4());
      o.frustumCulled = false;
      o.receiveShadow = list === coat;
      list[0].parent!.add(o);
      c.parts.push(new Part(o, fur));
    };
    shade(meshes, {});
    add(small, () => bits(small, hue), features(pw));
    // The whole coat is one mesh, and fur draws it once for every layer of hair; the parts differ only in the numbers their points carry.
    const fur = lookOf(char).coat === 'fur',
      is = (m: THREE.SkinnedMesh, n: string) => (name(m) === n ? 1 : 0);
    add(
      coat,
      () =>
        fuse(coat, ['position', 'normal', 'skinIndex', 'skinWeight'], {
          dye: hue,
          kind: (m) =>
            fur
              ? [is(m, 'light') ? 0.034 : is(m, 'accent') ? 0.02 : 0.026, is(m, 'main'), is(m, 'accent')]
              : [is(m, 'main'), is(m, 'accent'), is(m, 'claw')],
        }),
      fur ? furry(face) : scaly(),
      fur,
    );
    for (const m of [...coat, ...small]) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    c.group.add(model);
    return c;
  }
  dispose() {
    for (const p of this.parts) p.free();
    this.group.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      m.skeleton?.dispose();
    });
    this.group.removeFromParent();
  }
  /** 0 = every triangle and hair, 1 = as seen from across the ring, 2 = for weak devices, with every second layer of fur. */
  detail(d: Detail) {
    for (const p of this.parts) p.show(d);
  }
  hop(v = 2.6) {
    if (this.y <= 0) this.vy = v * (0.85 + Math.random() * 0.3);
  }
  /** `look` is the world x the cub follows with its head. */
  update(dt: number, time: number, look: number) {
    this.vy -= 11 * dt;
    this.y = Math.max(0, this.y + this.vy * dt);
    if (!this.y) this.vy = 0;
    const o = CAST.indexOf(this.char) * 1.9,
      sq = this.y ? 1.05 : 1 + Math.sin(time * 4 + o) * 0.012;
    this.clock.value = time;
    this.group.position.y = this.y;
    this.group.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    const turn = (n: string, x: number, y: number, z: number) => {
      const t = this.bones.get(n);
      if (t) t.b.quaternion.copy(t.q).multiply(this.q.setFromEuler(this.e.set(x, y, z)));
    };
    turn('head', Math.sin(time * 0.9 + o) * 0.1, Math.max(-0.35, Math.min(0.35, look * 0.06)), 0);
    turn('tail1', 0, 0, Math.sin(time * 7 + o) * 0.3);
    const eyes = this.bones.get('eyes')?.b;
    if (eyes) eyes.scale.set(1, 1, (time * 0.31 + o * 0.2) % 1 > 0.96 ? 0.15 : 1);
  }
}
