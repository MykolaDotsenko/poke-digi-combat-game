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
import { clay } from './skin/clay';
import { plume } from './skin/plume';
import { robe } from './skin/robe';
import { mane, undercoat } from './skin/mane';
import { nap, velvet } from './skin/velvet';
import type { Power } from './skin/parts';
import { lidsOf } from './skin/lids';
import { lay } from './face/muscles';
import { Face } from './face';
import type { Mood } from './face/mood';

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
  /** Resting turn of every bone: its own, and that of its parent in the space of the body. */
  private bones = new Map<string, { b: THREE.Object3D; q: THREE.Quaternion; up: THREE.Quaternion }>();
  protected pw!: Power;
  /** carries the sculpt; a fighter hangs it by its middle */ protected shift = new THREE.Group();
  private clock = uniform(0);
  private y = 0;
  private vy = 0;
  private e = new THREE.Euler();
  private q = new THREE.Quaternion();
  private parts: Part[] = [];
  readonly face: Face;
  constructor(readonly char: CharId) {
    this.face = new Face(CAST.indexOf(char) * 0.29 + 0.5, lookOf(char).face.temper);
  }
  static async create(
    char: CharId,
    how: {
      alt?: boolean;
      echo?: boolean;
      make?: typeof Cub;
      /** another sculpt on the same bones */ as?: { sculpt: string; form: number };
    } = {},
  ): Promise<Cub> {
    const c = new (how.make ?? Cub)(char),
      model = (await load(`models/${how.as?.sculpt ?? BEASTS[char].sculpt.cub}.glb.gz`)).scene,
      meshes: THREE.SkinnedMesh[] = [],
      { cub: parts } = lookOf(char).face;
    lay(model, parts.muscles);
    c.face.over(model);
    const pw = {
      flash: uniform(0),
      tint: uniform(new THREE.Color()),
      glow: uniform(0),
      time: c.clock,
      belly: uniform(0),
      line: uniform(0.003),
      lids: lidsOf(parts.eye, c.face, how),
      ...(how.echo ? { ghost: uniform(1), gone: uniform(-1) } : {}),
    };
    c.pw = pw;
    model.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh);
      else if ((o as THREE.Bone).isBone) c.bones.set(o.name, { b: o, q: o.quaternion.clone(), up: new THREE.Quaternion() });
    });
    model.updateMatrixWorld(true);
    for (const t of c.bones.values()) t.b.parent!.getWorldQuaternion(t.up);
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
      twin = new THREE.Color(),
      hue = (m: THREE.SkinnedMesh) => {
        twin.copy((m.material as THREE.MeshStandardMaterial).color);
        return (how.alt && /^(main|accent|line)$/.test(name(m)) ? twin.offsetHSL(lookOf(char).twin || 0.4, 0, 0) : twin).toArray();
      };
    for (const m of meshes) {
      m.castShadow = true;
      m.frustumCulled = false;
      if (name(m) !== 'skin') {
        (/^(main|light|accent|claw)$/.test(name(m)) ? coat : small).push(m);
        continue;
      }
      const look = lookOf(char),
        furred = look.coat === 'velvet';
      m.receiveShadow = true;
      c.parts.push(new Part(m));
      if (look.coat === 'clay') {
        m.material = clay(pw, how.as?.form ?? -1);
        continue;
      }
      if (look.coat === 'robe') {
        m.material = robe(pw, { ...look, tones: undefined }, !!how.alt); // carved things keep the paint they were given
        continue;
      }
      const shaggy = look.coat === 'mane',
        bare = () => (shaggy ? mane(pw, look, !!how.alt) : furred ? velvet(pw, look, !!how.alt) : plume(pw, !!how.alt));
      m.material = bare();
      // a chick is mostly down, a little desman mostly fur: the same skin once more, in layers of fine hair
      const o = new THREE.SkinnedMesh(
        m.geometry,
        shaggy ? undercoat(mane(pw, look, !!how.alt), pw, true) : furred ? nap(bare(), pw, 0.7) : down(plume(pw, !!how.alt), pw),
      );
      o.bind(m.skeleton, m.bindMatrix);
      o.receiveShadow = m.receiveShadow;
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
      fur ? furry(face, pw, lookOf(char).echo) : scaly(pw, lookOf(char).echo),
      fur,
    );
    for (const m of [...coat, ...small]) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    c.shift.add(model);
    c.group.add(c.shift);
    return c;
  }
  protected has = (n: string) => this.bones.has(n);
  protected bone = (n: string) => this.bones.get(n)?.b;
  /** Turns a bone in the space of the body, degrees: up and down, to the side, over the shoulder. */
  protected aim(n: string, z: number, y: number, x: number) {
    const t = this.bones.get(n);
    if (!t) return;
    const d = Math.PI / 180;
    this.q.setFromEuler(this.e.set(x * d, y * d, z * d));
    t.b.quaternion.copy(t.up).invert().multiply(this.q).multiply(t.up).multiply(t.q);
  }
  /** Eyes torn open by what it feels. */
  protected stare() {
    this.bones.get('eyes')?.b.scale.setScalar(1 + this.face.wide * 0.1);
  }
  point(n: string, out: THREE.Vector3) {
    const b = this.bones.get(n)?.b;
    if (b) b.getWorldPosition(out);
    return !!b;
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
  /** What it feels about the fight, and for how many seconds more. */
  private heart: Mood = 'calm';
  private left = 0;
  /** 0..1: pressed to the ground, only the eyes look out. */
  private low = 0;
  private hide = 0;
  private joy = 0;
  feel(m: Mood, sec: number) {
    this.heart = m;
    this.left = sec;
  }
  /** Something heavy came down right next to it. */
  duck(sec = 0.75) {
    this.hide = sec;
    this.feel('dread', sec);
    this.vy = Math.min(this.vy, 0);
  }
  /** Its own kind has won: it cannot sit still. */
  rejoice(sec: number) {
    this.joy = sec;
  }
  hop(v = 2.6) {
    if (this.y <= 0 && !this.hide) this.vy = v * (0.85 + Math.random() * 0.3);
  }
  /** `look` is the world x the cub follows with its head. */
  update(dt: number, time: number, look: number) {
    const hid = this.hide > 0;
    this.hide = Math.max(0, this.hide - dt);
    // the head comes up slowly, and then it stares
    if (hid && !this.hide) this.feel('awe', 1.1);
    this.left -= dt;
    this.joy -= dt;
    if (this.joy > 0 && !this.y) this.hop(2 + Math.random());
    this.low += ((this.hide ? 1 : 0) - this.low) * (1 - Math.exp(-dt * (this.hide ? 26 : 5)));
    this.vy -= 11 * dt;
    this.y = Math.max(0, this.y + this.vy * dt);
    if (!this.y) this.vy = 0;
    const o = CAST.indexOf(this.char) * 1.9,
      sq = (this.y ? 1.05 : 1 + Math.sin(time * 4 + o) * 0.012) * (1 - this.low * 0.3);
    this.clock.value = time;
    this.group.position.y = this.y;
    this.group.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    const turn = (n: string, x: number, y: number, z: number) => {
      const t = this.bones.get(n);
      if (t) t.b.quaternion.copy(t.q).multiply(this.q.setFromEuler(this.e.set(x, y, z)));
    };
    turn('head', Math.sin(time * 0.9 + o) * 0.1, Math.max(-0.35, Math.min(0.35, look * 0.06)), this.low * -0.45);
    turn('tail1', 0, 0, Math.sin(time * 7 + o) * 0.3);
    // A heavy blow in the ring is the best thing in the world.
    this.face.play(this.face.pose ?? (this.left > 0 ? this.heart : this.y ? 'glad' : 'calm'), time, dt * 60);
    this.stare();
  }
}
