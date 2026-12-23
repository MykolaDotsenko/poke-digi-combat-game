import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BEASTS } from '../cast';
import { bytes, fetched, has } from '../depot';
import type { CharId, Fighter, Move } from '../sim/types';
import { Halo } from './halo';
import { Wings } from './wings';
import { contour, features, gilded, hide, jewel, plume, type Power } from './skin';
import { forge, melt } from './regalia';
import { CHARS } from '../sim/chars';
import { ASCEND, BREAK } from '../sim/constants';
import { moveOf } from '../sim/fighter';
import { bits, joined, lighter, shade, type Detail } from './light';
import { lookOf, type Look } from './look';
import { mannerOf } from './manner';
import { JOINTS, PARENT, Shape, direct, mirror, type Blow, type Hold } from './motion';

const RAD = Math.PI / 180;
export const MM = 1 / 1000;

const unpacked = new WeakMap<THREE.Texture, Promise<void>>();
/** Unpacks a picture on another thread. Otherwise the page would stand still while the graphics driver asks for its pixels. */
export function unpack(t: THREE.Texture): Promise<void> {
  let p = unpacked.get(t);
  if (!p) {
    p = createImageBitmap(t.image as HTMLImageElement, {
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
      imageOrientation: t.flipY ? 'flipY' : 'none',
    }).then(
      (b) => {
        t.image = b;
        t.flipY = false;
        t.needsUpdate = true;
        t.addEventListener('dispose', () => b.close());
      },
      () => {
        /* an old browser unpacks it by itself */
      },
    );
    unpacked.set(t, p);
  }
  return p;
}

/** Reads a packed model from the folder of assets. */
export async function load(path: string) {
  let buf = await bytes(path); // a host may have unpacked it on the way
  if (buf[0] === 0x1f && buf[1] === 0x8b)
    buf = new Uint8Array(
      await new Response(new Blob([buf as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
    );
  const loader = new GLTFLoader();
  // Decode textures through <img>: hosts with a strict security policy refuse fetch(), even for blobs.
  loader.register((parser) => {
    (parser as unknown as { textureLoader: THREE.Loader }).textureLoader = new THREE.TextureLoader(loader.manager);
    return { name: 'img-textures' };
  });
  const gltf = await loader.parseAsync(buf.buffer as ArrayBuffer, ''),
    jobs: Promise<void>[] = [];
  gltf.scene.traverse((o) => {
    const u = (o as THREE.Mesh).geometry?.userData;
    if (u?.lods && !u.lists)
      jobs.push(
        Promise.all((u.lods as number[]).map((i) => gltf.parser.getDependency('accessor', i))).then((l) => {
          u.lists = l;
        }),
      );
  });
  gltf.scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    for (const t of [m?.map, m?.normalMap]) if (t) jobs.push(unpack(t));
  });
  await Promise.all(jobs);
  return gltf;
}
/** Sculpts by evolution form: the fighter itself, nanotech, divine. The last one is the living beast again, in regalia. */
const sculpt = (c: CharId, form: number) => (form === 1 ? BEASTS[c].sculpt.nano : BEASTS[c].sculpt.body);
/** Baked shade of the folds. Not every sculpt has one. */
const maps = new Map<string, Promise<THREE.Texture>>();
const surfaceMap = (name: string): Promise<THREE.Texture | undefined> => {
  const file = `models/${name}-surface.webp`;
  if (!has(file)) return Promise.resolve(undefined);
  return keep(maps, name, () =>
    fetched(file, (u) => new THREE.TextureLoader().loadAsync(u)).then(async (t) => {
      t.flipY = false;
      await unpack(t);
      return t;
    }),
  );
};
/** Remembers what has been loaded, and forgets what has failed, so that it can be tried again. */
function keep<T>(m: Map<string, Promise<T>>, k: string, make: () => Promise<T>) {
  let p = m.get(k);
  if (!p) {
    p = make();
    m.set(k, p);
    p.catch(() => m.delete(k));
  }
  return p;
}
/** Stretches limbs along their bones in the resting pose, skin and skeleton together, and lifts the body so the soles stay on the ground. */
function lengthen(scene: THREE.Group, by: { arm: number; leg: number }) {
  scene.updateMatrixWorld(true);
  const bones = new Map<string, THREE.Bone>(),
    was = new Map<string, THREE.Matrix4>(),
    V = () => new THREE.Vector3();
  scene.traverse((o) => {
    if ((o as THREE.Bone).isBone) {
      bones.set(o.name, o as THREE.Bone);
      was.set(o.name, o.matrixWorld.clone());
    }
  });
  const at = (n: string) => V().setFromMatrixPosition(was.get(n)!),
    next: Record<string, [string, number]> = {};
  for (const s of ['L', 'R'])
    Object.assign(next, {
      ['arm' + s]: ['fore' + s, by.arm],
      ['fore' + s]: ['hand' + s, by.arm],
      ['leg' + s]: ['shin' + s, by.leg],
      ['shin' + s]: ['foot' + s, by.leg],
    });
  const rise = (by.leg - 1) * (at('legL').y - at('footL').y),
    move = new Map<string, { o: THREE.Vector3; head: THREE.Vector3; axis: THREE.Vector3; len: number; k: number }>();
  const plan = (n: string): THREE.Vector3 => {
    const have = move.get(n);
    if (have) return have.o;
    const up = bones.get(n)!.parent as THREE.Bone,
      from = up?.isBone ? move.get((plan(up.name), up.name))! : undefined,
      o = from ? from.o.clone() : new THREE.Vector3(0, rise, 0);
    if (from && next[up.name]?.[0] === n) o.addScaledVector(from.axis, from.len * (from.k - 1));
    const [child, k] = next[n] ?? ['', 1],
      head = at(n),
      axis = child ? at(child).sub(head) : V(),
      len = axis.length();
    if (len) axis.divideScalar(len);
    move.set(n, { o, head, axis, len, k });
    return o;
  };
  for (const n of bones.keys()) plan(n);
  const v = V(),
    sum = V(),
    done = new Set<THREE.BufferGeometry>();
  scene.traverse((q) => {
    const m = q as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh || done.has(m.geometry)) return;
    done.add(m.geometry);
    const p = m.geometry.attributes.position,
      si = m.geometry.attributes.skinIndex,
      sw = m.geometry.attributes.skinWeight,
      list = m.skeleton.bones.map((b) => move.get(b.name)!);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      sum.set(0, 0, 0);
      let all = 0;
      for (let j = 0; j < 4; j++) {
        const w = sw.getComponent(i, j);
        if (!w) continue;
        const b = list[si.getComponent(i, j)];
        all += w;
        sum.addScaledVector(b.o, w);
        if (b.k !== 1)
          sum.addScaledVector(
            b.axis,
            w *
              (b.k - 1) *
              Math.max(0, Math.min(b.len, (v.x - b.head.x) * b.axis.x + (v.y - b.head.y) * b.axis.y + (v.z - b.head.z) * b.axis.z)),
          );
      }
      if (all) v.addScaledVector(sum, 1 / all);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = true;
    m.geometry.computeBoundingSphere();
  });
  const pq = new THREE.Quaternion();
  for (const [n, b] of bones) {
    const up = b.parent!;
    if (!(up as THREE.Bone).isBone) b.position.add(new THREE.Vector3(0, rise, 0).applyQuaternion(up.getWorldQuaternion(pq).invert()));
    else if (next[up.name]?.[0] === n) b.position.multiplyScalar(next[up.name][1]);
  }
  scene.updateMatrixWorld(true);
  const seen = new Set<THREE.Skeleton>(),
    inv = new THREE.Matrix4();
  scene.traverse((q) => {
    const m = q as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh || seen.has(m.skeleton)) return;
    seen.add(m.skeleton);
    m.skeleton.bones.forEach((b, i) => {
      m.skeleton.boneInverses[i] = inv.copy(b.matrixWorld).invert().multiply(was.get(b.name)!).multiply(m.skeleton.boneInverses[i]).clone();
    });
  });
}
const cache = new Map<string, Promise<{ scene: THREE.Group }>>();
const source = (char: CharId, form: number) =>
  keep(cache, sculpt(char, form), () =>
    load(`models/${sculpt(char, form)}.glb.gz`).then((m) => {
      lengthen(m.scene, lookOf(char).limbs);
      return m;
    }),
  );
/** Gives back the memory of a beast nobody is looking at any more. */
export function forget(char: CharId) {
  for (const form of [0, 1]) {
    const name = sculpt(char, form);
    void cache.get(name)?.then(({ scene }) => {
      for (const g of Object.values((scene.userData.made ?? {}) as Record<string, THREE.BufferGeometry>)) g.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        const q = m.material as THREE.MeshStandardMaterial;
        q.map?.dispose();
        q.normalMap?.dispose();
        q.dispose();
      });
    });
    cache.delete(name);
    void maps.get(name)?.then((t) => t.dispose());
    maps.delete(name);
  }
  melt(char);
}
/** The last form of a beast in its resting pose, regalia and wings included, for the stone guardians of the arena. */
export interface Carved {
  geometry: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  part: 'body' | 'gold' | 'wing';
}
export async function statue(char: CharId) {
  const out: Carved[] = [],
    { scene } = await source(char, 2);
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !/^(white|iris|mouth|tongue|line)$/.test((m.material as THREE.Material).name)) {
      const geometry = new THREE.BufferGeometry();
      for (const k of ['position', 'normal']) geometry.setAttribute(k, m.geometry.getAttribute(k).clone());
      geometry.setIndex(m.geometry.index);
      out.push({ geometry, matrix: m.matrixWorld.clone(), part: 'body' });
    }
  });
  const set = forge(char, scene),
    at = scene.getObjectByName('chest')!.getWorldPosition(new THREE.Vector3()),
    id = new THREE.Matrix4();
  for (const g of [set.gold, set.stone]) {
    const geometry = new THREE.BufferGeometry();
    for (const k of ['position', 'normal']) geometry.setAttribute(k, g.getAttribute(k).clone());
    out.push({ geometry, matrix: id, part: 'gold' });
  }
  out.push({ geometry: Wings.still(char, at.add(new THREE.Vector3(lookOf(char).body.wings[0], 0.18, 0))), matrix: id, part: 'wing' });
  return out;
}
/** Ticks until the old body has turned to light, and until the new one has fully formed. */
const MELT = 20,
  FORM = 52;

interface Body {
  model: THREE.Group;
  /** big parts with their lighter versions */ parts: { m: THREE.SkinnedMesh; g: THREE.BufferGeometry[] }[];
  bones: Map<string, Bone>;
  restFoot: number;
  /** thigh plus shin */ leg: number;
  /** height of the hip joint at rest */ hip: number;
  /** turns every resting limb straight down, so captured motion fits any build */ fit: THREE.Quaternion[];
}
interface Bone {
  /** resting place, for limbs that stretch at full reach */ pos: THREE.Vector3;
  b: THREE.Bone;
  rest: THREE.Quaternion;
  parent: THREE.Quaternion;
  inv: THREE.Quaternion;
}

/** What the steps of one update tell each other. */
interface Moment {
  readonly f: Fighter;
  readonly ticks: number;
  readonly time: number;
  readonly stopped: boolean;
  readonly foe?: Fighter;
  /** tick of a scene that both take part in, 0 = none */ readonly scene: number;
  readonly hold?: Hold;
  flying: boolean;
  calm: boolean;
  breath: number;
  /** metres moved forward since the last picture */ dx: number;
  mv?: Move;
  /** limb that carries the blow */ which?: string;
  /** how far the blow has gone out, 0…1 */ force: number;
  lying: boolean;
}
/** The side that is closer to the camera. */
const near = (f: Fighter) => (f.facing > 0 ? 'R' : 'L');

const FORE = new THREE.Vector3(0, 0, 1);
const STRETCH = ['foreL', 'handL', 'foreR', 'handR', 'shinL', 'footL', 'shinR', 'footR'];

export class Rig {
  readonly group = new THREE.Group();
  private body = new THREE.Group();
  private regalia: THREE.Object3D[] = [];
  private bodies: Body[] = [];
  private bones = new Map<string, Bone>();
  private halo: Halo;
  private wings!: Wings;
  private worn = 0;
  private goal = 0;
  echo = false;
  private morph = -1;
  /** Band of pure light between these two heights hides the change of body. */
  private veil = uniform(new THREE.Vector2(0, 0));
  private divine = uniform(0);
  private ghost = uniform(0);
  private gone = uniform(-1);
  private aim = new Shape();
  private shown = new Shape();
  private cue = '';
  private soft = 1;
  private since = 99;
  /** What is left of the previous movement: it melts away while the new one already plays. */
  private rest = JOINTS.map(() => new THREE.Quaternion());
  private carry = { push: 0, lift: 0, jaw: 0, squint: 0 };
  private jerk = 0;
  private jerkV = 0;
  private bend = 0;
  private bendV = 0;
  private air = false;
  private leg = 1;
  private hip = 1;
  private plant = { L: 1, R: 1 };
  private touch = 99;
  private flight = -1;
  private goal90 = 90;
  private gait = 0;
  private based = 0;
  private base = [0, 0];
  private heel = [0, 0];
  private stride = 0;
  private flash = uniform(0);
  private tint = uniform(new THREE.Color('#ffffff'));
  private glow = uniform(0);
  private clock = uniform(0);
  /** Contour width in metres. */
  private line = uniform(0.007);
  private squint = 0;
  private speed = 0;
  private restFoot = 0.12;
  private sway = 0;
  private yaw = 0;
  private lastX = 0;
  private jolt = 0;
  readonly hand = new THREE.Vector3();
  readonly mouth = new THREE.Vector3();
  readonly core = new THREE.Vector3();
  readonly foot = new THREE.Vector3();

  private readonly look: Look;
  private constructor(readonly char: CharId) {
    this.look = lookOf(char);
    this.halo = new Halo(char);
    this.group.add(this.body, this.halo.group);
  }

  /** The beast as it stands in the menu. Its nanotech body follows with `full`. */
  static async create(char: CharId, alt: boolean, echo = false) {
    const r = new Rig(char);
    r.alt = alt;
    r.ghost.value = echo ? 1 : 0;
    r.echo = echo;
    r.wings = new Wings(char, echo);
    r.group.add(r.wings.group);
    r.line.value = r.look.ink;
    r.bodies[0] = r.bodies[1] = r.bodies[2] = await r.dress(0, alt);
    r.wear(0);
    return r;
  }
  /** Regalia of the divine stage: forged to the body, so it is only made for beasts that may reach it. */
  private armour() {
    const { char, pw } = this,
      { model, parts } = this.bodies[0],
      coat = parts[0].m,
      set = forge(char, model);
    for (const [g, mat] of [
      [set.gold, gilded(char, pw)],
      [set.stone, jewel(char, pw)],
    ] as const) {
      const o = new THREE.SkinnedMesh(g, mat);
      o.bind(coat.skeleton, coat.bindMatrix);
      o.frustumCulled = false;
      o.receiveShadow = true;
      o.visible = false;
      coat.parent!.add(o);
      o.position.copy(coat.position);
      o.quaternion.copy(coat.quaternion);
      o.scale.copy(coat.scale);
      this.regalia.push(o);
    }
  }
  private pw!: Power;
  private alt = false;
  private whole?: Promise<void>;
  /** Everything it can turn into. Must be ready before a fight, so that no evolution waits for the network. */
  full() {
    return (this.whole ??= this.dress(1, this.alt).then(
      (b) => {
        this.bodies[1] = b;
        this.armour();
        this.wear(this.worn);
      },
      (e) => {
        this.whole = undefined;
        throw e;
      },
    ));
  }
  /** A rig that has fought before starts its next fight with nothing left of the last one. */
  reset() {
    this.show(0);
    this.cue = '';
    this.soft = 1;
    this.since = 99;
    this.rest.forEach((q) => q.identity());
    this.carry = { push: 0, lift: 0, jaw: 0, squint: 0 };
    this.jerk = this.jerkV = this.bend = this.bendV = this.gait = this.based = this.stride = this.speed = this.sway = this.jolt = 0;
    this.air = false;
    this.touch = 99;
    this.flight = -1;
    this.flash.value = this.glow.value = 0;
    this.gone.value = -1;
    this.halo.rest();
    this.wings.rest();
  }
  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      (m.material as THREE.Material).dispose();
      m.skeleton?.dispose();
    });
    this.group.removeFromParent();
    this.halo.free();
    this.wings.free();
  }
  private detail: Detail & (0 | 1) = 0;
  /** Weak devices draw half of the triangles. */
  thin(on: boolean) {
    this.detail = on ? 1 : 0;
    for (const b of new Set(this.bodies)) for (const { m, g } of b.parts) m.geometry = g[this.detail];
  }
  private wear(form: number) {
    const b = this.bodies[form];
    this.worn = form;
    this.bones = b.bones;
    this.restFoot = b.restFoot;
    this.leg = b.leg;
    this.hip = b.hip;
    this.divine.value = form === 2 ? 1 : 0;
    for (const o of this.bodies) o.model.visible = o.model === b.model;
    for (const o of this.regalia) o.visible = form === 2;
  }
  private async dress(form: number, alt: boolean): Promise<Body> {
    const r = this,
      { char } = r,
      bones = new Map<string, Bone>(),
      [{ scene: src }, map] = await Promise.all([source(this.char, form), surfaceMap(sculpt(this.char, form))]);
    const { clone } = await import('three/addons/utils/SkeletonUtils.js');
    const model = clone(src) as THREE.Group;
    r.body.add(model);
    model.updateMatrixWorld(true);
    const wq = new THREE.Quaternion();
    model.traverse((o) => {
      if (!(o as THREE.Bone).isBone) return;
      const parent = (o.parent as THREE.Object3D).getWorldQuaternion(wq).clone();
      bones.set(o.name, { pos: o.position.clone(), b: o as THREE.Bone, rest: o.quaternion.clone(), parent, inv: parent.clone().invert() });
    });
    const meshes: THREE.SkinnedMesh[] = [];
    model.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh);
    });
    joined(meshes);
    const pw = {
      flash: r.flash,
      tint: r.tint,
      glow: r.glow,
      time: r.clock,
      line: r.line,
      veil: r.veil,
      divine: r.divine,
      ...(r.echo ? { ghost: r.ghost, gone: r.gone } : {}),
    }; // only echoes pay for these effects
    if (!form) r.pw = pw;
    const made = (src.userData.made ??= {}) as Record<string, THREE.BufferGeometry>,
      small: THREE.SkinnedMesh[] = [],
      hue = (m: THREE.SkinnedMesh) => {
        const { name, color } = m.material as THREE.MeshStandardMaterial,
          c = color.clone();
        return (alt && name === 'cloth' ? c.offsetHSL(r.look.twin, 0, 0.01) : c).toArray();
      };
    for (const m of meshes) {
      const std = m.material as THREE.MeshStandardMaterial;
      m.castShadow = std.name !== 'white';
      m.frustumCulled = false;
      if (std.name !== 'skin') {
        small.push(m);
        continue;
      }
      m.material = map ? hide(char, std, map, pw, alt, form) : plume(pw, alt, form);
      if (!map) m.receiveShadow = true;
    }
    shade(meshes, made, pw.gone);
    // Sculpted hide needs no drawn outline, cloth does.
    for (const [key, list, mat] of [
      ['small', small, () => features(pw)],
      ['line', small.filter((m) => (m.material as THREE.Material).name === 'cloth'), () => contour(pw)],
    ] as const) {
      if (list.length) {
        const o = new THREE.SkinnedMesh((made[key + alt] ??= bits(list, hue)), mat());
        o.bind(list[0].skeleton, new THREE.Matrix4());
        o.frustumCulled = false;
        list[0].parent!.add(o);
      }
    }
    for (const m of small) m.removeFromParent();
    if (!form) {
      const coat = meshes.find((m) => m.geometry.attributes.position.count > 9000)!;
      if (!coat.geometry.attributes.paw) {
        // How much of a paw each point is: paws keep their colour when the rest of the coat turns white.
        const { skinIndex: si, skinWeight: sw, position: p } = coat.geometry.attributes,
          names = coat.skeleton.bones.map((b) => (/^(hand|foot)/.test(b.name) ? 1 : 0)),
          paw = new Float32Array(p.count);
        for (let i = 0; i < p.count; i++) for (let j = 0; j < 4; j++) paw[i] += names[si.getComponent(i, j)] * sw.getComponent(i, j);
        coat.geometry.setAttribute('paw', new THREE.BufferAttribute(paw, 1));
      }
    }
    const parts = meshes.filter((m) => !small.includes(m)).map((m) => ({ m, g: [m.geometry, lighter(m.geometry, 1)] }));
    for (const { m, g } of parts) m.geometry = g[r.detail];
    const at = (n: string) => bones.get(n)!.b.getWorldPosition(new THREE.Vector3()),
      [a, b, c] = [at('legL'), at('shinL'), at('footL')];
    return {
      model,
      parts,
      bones,
      restFoot: c.y,
      leg: a.distanceTo(b) + b.distanceTo(c),
      hip: a.y,
      fit: JOINTS.map((n) => {
        const next = ({ arm: 'fore', fore: 'hand', hand: 'hand', leg: 'shin', shin: 'foot' } as Record<string, string>)[n.slice(0, -1)],
          q = new THREE.Quaternion(),
          s = n.slice(-1);
        if (!next) return q;
        const from = n.startsWith('hand') ? 'fore' : n.slice(0, -1);
        return q.setFromUnitVectors(
          at(next + s)
            .sub(at(from + s))
            .normalize(),
          new THREE.Vector3(0, -1, 0),
        );
      }),
    };
  }

  private e = new THREE.Euler();
  private q = new THREE.Quaternion();
  private rotate(name: string, z: number, x: number, y: number) {
    const b = this.bones.get(name);
    if (!b) return;
    this.q.setFromEuler(this.e.set(x * RAD, y * RAD, z * RAD, 'ZXY'));
    b.b.quaternion.copy(b.inv).multiply(this.q).multiply(b.parent).multiply(b.rest);
  }

  /** `ticks` = simulation steps since the last call; poses move only when the fight does. */
  update(
    f: Fighter,
    ticks: number,
    time: number,
    element: THREE.Color,
    stopped: boolean,
    foe?: Fighter,
    scene = 0,
    hold?: Hold,
    other?: Rig,
  ) {
    const p: Moment = { f, ticks, time, stopped, foe, scene, hold, flying: false, calm: false, breath: 0, dx: 0, force: 0, lying: false };
    this.evolve(f.form, ticks, f.state === 'surging' ? scene : 0);
    this.tumble(p);
    this.blend(p);
    this.spine(p);
    this.trail(p);
    this.eyes(p);
    this.strike(p);
    this.place(p);
    this.weigh(p);
    this.stand(p);
    this.extend(p);
    if (hold?.by && other) this.clasp(hold, other);
    this.shine(p, element);
  }
  /** How long it has stood on the floor, and how far it has turned over in the air. */
  private tumble(p: Moment) {
    const { f, ticks, scene, hold } = p;
    const make = this.look.body;
    this.touch =
      f.y > 0
        ? 0
        : f.state === 'attack' || f.state === 'down' || f.state === 'getup' || f.state === 'dash' || f.state === 'backdash' || hold || scene
          ? 99
          : this.touch + ticks;
    p.flying = f.state === 'launched' || (f.state === 'ko' && f.y > 0);
    const b = this.blow;
    if (p.flying) {
      // The turn is spread over the time left in the air, so the back always meets the floor.
      const g = 9,
        left = (f.vy + Math.sqrt(Math.max(0, f.vy * f.vy + 2 * g * f.y))) / g,
        mark = f.combo * 8 + (f.state === 'ko' ? 1 : 0);
      if (mark !== this.flight) {
        if (this.flight < 0) b.turn = 0;
        this.flight = mark;
        this.goal90 = 90 + (b.turn > 96 ? 360 : 0) + (left > make.tumble && b.turn < 96 ? 360 : 0);
      }
      b.turn += (this.goal90 - b.turn) * Math.min(1, ticks / Math.max(1, left + 1));
    } else {
      this.flight = -1;
      b.turn = f.state === 'down' || f.state === 'ko' ? 90 : 0;
    }
  }
  /** Asks for the pose of this moment and lets the previous movement melt into it. */
  private blend(p: Moment) {
    const { f, ticks, time, scene, hold } = p,
      { aim, shown } = this,
      b = this.blow;
    b.landed = this.touch;
    const cue = direct(f, time, aim, b, scene, hold),
      key = cue.key + f.facing;
    if (f.facing < 0) mirror(aim);
    if (aim.captured) {
      const { fit } = this.bodies[this.worn];
      for (let i = 0; i < JOINTS.length; i++) {
        const p = PARENT[i];
        aim.q[i].multiply(fit[i]);
        if (p >= 0) aim.q[i].premultiply(this.sq.copy(fit[p]).invert());
      }
    }
    p.calm = f.state === 'idle' || f.state === 'crouch' || f.state === 'guard' || f.state === 'win';
    const push = aim.captured ? aim.root.x * this.leg * 0.9 : aim.push;
    if (key !== this.cue) {
      if (this.cue) {
        this.rest.forEach((q, i) => {
          q.copy(aim.q[i]).invert().premultiply(shown.q[i]);
          if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
        });
        this.carry = { push: shown.push - push, lift: shown.lift - aim.lift, jaw: shown.jaw - aim.jaw, squint: shown.squint - aim.squint };
        this.since = 0;
        this.soft = cue.soft;
      }
      this.cue = key;
    }
    this.since += ticks;
    // The old movement fades like a damped spring, so nothing ever pops from pose to pose.
    const t3 = (3 * this.since) / this.soft,
      left = this.since > this.soft * 4 ? 0 : (1 + t3) * Math.exp(-t3);
    for (let i = 0; i < JOINTS.length; i++) shown.q[i].copy(this.q.identity().slerp(this.rest[i], left)).multiply(aim.q[i]);
    shown.push = push + this.carry.push * left;
    shown.lift = aim.lift + this.carry.lift * left;
    shown.jaw = aim.jaw + this.carry.jaw * left;
    shown.squint = aim.squint + this.carry.squint * left;
  }
  /** Turns the joints: the pose itself, breath, the shake of a blow, eyes kept on the opponent. */
  private spine(p: Moment) {
    const { f, ticks } = p,
      { aim, shown } = this,
      make = this.look.body;
    // Blows shake the spine, landings press the body down.
    const down = f.y > 0;
    if (this.air && !down && f.state !== 'ko' && f.state !== 'down') this.bendV += make.land;
    this.air = down;
    for (let i = 0; i < Math.min(ticks, 5); i++) {
      this.jerkV += -this.jerk * 0.16 - this.jerkV * 0.24;
      this.jerk += this.jerkV;
      this.bendV += -this.bend * 0.09 - this.bendV * 0.3;
      this.bend += this.bendV;
    }
    const breath = (p.breath = p.calm ? Math.sin(p.time * make.breath) : 0),
      lean = Math.max(-1, Math.min(1, this.speed * 9)),
      G = this.world.identity();
    const spread = aim.captured && !aim.free ? make.elbows : 0;
    JOINTS.forEach((n, i) => {
      const D = this.q.copy(shown.q[i]);
      if (n === 'hips') D.premultiply(this.turn(0, 0, -lean * 0.1));
      else if (n === 'spine') D.multiply(this.turn(0, 0, this.jerk * 0.5 - breath * 0.02));
      else if (n === 'chest') D.multiply(this.turn(0, 0, this.jerk * 0.7 + breath * 0.035));
      else if (n.startsWith('arm')) D.premultiply(this.turn((n === 'armR' ? -1 : 1) * spread, 0, -this.jerk * 0.8 + breath * 0.03));
      // Muzzles are longer than faces: open the elbows a little so the guard does not hide them.
      if (aim.captured && n.startsWith('fore')) D.slerp(this.sq.identity(), make.reach);
      if (n === 'hips' || n === 'spine' || n === 'chest') G.multiply(D);
      if (n === 'head') {
        // Eyes stay on the opponent while the body twists under them.
        const upright = Math.max(0, Math.min(1, (this.tmp.set(0, 1, 0).applyQuaternion(G).y - 0.45) * 3)),
          gaze = aim.captured && !aim.free && f.state !== 'taunt' && f.state !== 'win' ? 0.72 * upright * aim.look : 0;
        if (gaze) D.slerp(this.sq.copy(G).invert(), gaze);
        D.multiply(this.turn(0, 0, this.jerk * 1.3 - breath * 0.02));
        if (make.plumed) {
          // A long neck shares the turn of the head among its joints and keeps its S: drawn back in rest, shot out straight behind the beak.
          const s = this.crook + breath * 0.05,
            part = this.nq.identity().slerp(D, 0.38),
            set = (n: string, q: THREE.Quaternion, z: number) => {
              const b = this.bones.get(n)!;
              b.b.quaternion
                .copy(b.inv)
                .multiply(this.q2.setFromAxisAngle(FORE, z * f.facing).premultiply(q))
                .multiply(b.parent)
                .multiply(b.rest);
            };
          set('neck1', part, s * 0.62);
          set('neck2', part, -s * 0.95);
          D.premultiply(this.nq.multiply(part).invert());
          D.premultiply(this.q2.setFromAxisAngle(FORE, s * 0.33 * f.facing));
        }
      }
      const b = this.bones.get(n)!;
      b.b.quaternion.copy(b.inv).multiply(D).multiply(b.parent).multiply(b.rest);
    });
  }
  /** Everything that hangs loose: tail or plumage, crest, crystals, cloth. */
  private trail(p: Moment) {
    const { f, ticks, time } = p,
      { aim, shown } = this,
      make = this.look.body;
    this.rotate('jaw', shown.jaw + p.breath * 1.2, 0, 0);
    // Loose parts trail behind the motion.
    const dx = (p.dx = (f.x - this.lastX) * MM * f.facing);
    this.lastX = f.x;
    if (ticks) this.speed += (dx / ticks - this.speed) * Math.min(1, ticks * 0.2);
    this.sway += (Math.max(-1, Math.min(1, dx * 9)) + f.vy * 0.003 - this.sway) * Math.min(1, ticks * 0.16);
    const w = (o: number, a: number) => Math.sin(time * 3.6 + o) * a,
      s = this.sway,
      power = f.surge > 0 ? 1 : 0,
      lash = make.sweep === 'tail';
    // On its back the tail curls towards the feet instead of through the floor.
    this.curl +=
      ((f.state === 'launched' ||
      f.state === 'down' ||
      f.state === 'ko' ||
      f.state === 'thrown' ||
      (lash && f.y > 0 && moveOf(f)?.id === 'dive')
        ? 1
        : 0) -
        this.curl) *
      Math.min(1, ticks * 0.3);
    const c = aim.loose ? 1 : this.curl;
    this.ball +=
      ((lash && (aim.loose || (f.y > 0 && moveOf(f)?.id === 'dive')) ? 1 : 0) - this.ball) * Math.min(1, ticks * (aim.loose ? 0.5 : 0.3));
    const wrap = this.ball * 46; // rolled up, the tail closes the wheel
    // A heavy tail slides over the floor, never through it.
    const tip = this.bones.get('tail3')!.b.getWorldPosition(this.tmp).y;
    if (ticks) this.tailUp = Math.max(0, Math.min(40, this.tailUp + Math.max(-1.2, (0.3 - tip) * 26) * (c > 0.2 ? -1 : 1)));
    const u = this.tailUp,
      bend = (this.whip += (aim.tail * f.facing - this.whip) * Math.min(1, ticks * 0.55)),
      whirl = ['sweep', 'tail'].includes(moveOf(f)?.id ?? '') && lash ? Math.min(1, Math.abs(bend) / 14) : 0;
    for (const n of ['tail2', 'tail3']) {
      const b = this.bones.get(n)!;
      b.b.position.copy(b.pos).multiplyScalar(1 + 0.3 * whirl);
    } // at full speed the tail draws out
    if (make.plumed) this.wing(f, ticks, time, s, c, u);
    else {
      this.rotate('tail1', w(0, 6) - s * 10 + c * 62 - u, 0, w(1, 12) + bend * 0.7);
      this.rotate('tail2', w(-0.8, 8) - s * 12 + c * 24 + wrap - u * 0.5, 0, w(0.2, 14) + bend);
      this.rotate('tail3', w(-1.6, 10) - s * 14 + wrap - u * 0.3, 0, w(-0.6, 14) + bend);
    }
    this.rotate('crest', w(2, 3) + s * 12 - power * 16, 0, w(1.4, 3));
    // Awakening: crystals burst out with a little overshoot, then hum.
    this.wakeV += ((power - this.wake) * 0.16 - this.wakeV * 0.3) * Math.min(2, ticks);
    this.wake = Math.max(0, this.wake + this.wakeV * Math.min(2, ticks));
    const grow = Math.max(0.001, Math.min(this.wake, 1.2) * (1 + Math.sin(time * 9) * 0.015));
    this.rotate('wake1', w(0.5, 2) + s * 6, 0, 0);
    this.rotate('wake2', 0, 0, 0);
    for (const n of ['wake1', 'wake2']) this.bones.get(n)?.b.scale.setScalar(grow);
    const { cape } = make;
    this.rotate('cloth1', cape ? -8 - s * 44 + w(0.4, 9) : -s * 26 + w(0.4, 4), 0, cape ? w(0, 12) : 0);
    this.rotate('cloth2', cape ? -4 - s * 22 + w(-0.7, 14) : -s * 18 + w(-0.7, 6), 0, cape ? w(-1, 18) : 0);
  }
  /** Blinks when calm, squeezes shut when hurt. */
  private eyes(p: Moment) {
    const { ticks, time } = p,
      { shown } = this,
      make = this.look.body;
    const blink = p.calm && (time * 0.37 + make.blink) % 1 > 0.955 ? 1 : 0;
    this.squint += (Math.max(shown.squint, blink) - this.squint) * Math.min(1, 0.5 * Math.max(1, ticks));
    const eyes = this.bones.get('eyes');
    if (eyes) {
      const v = 1 - 0.84 * this.squint;
      eyes.b.scale.set(1, v, 1);
      if (eyes.b.name && Math.abs(eyes.rest.x) > 0.5) eyes.b.scale.set(1, 1, v);
    }
  }
  /** The blow: how far along it is and which limb carries it. */
  private strike(p: Moment) {
    const { f, ticks, scene, hold } = p,
      make = this.look.body;
    const mv = (p.mv = scene || hold ? undefined : moveOf(f)),
      which = (p.which = mv && mannerOf(this.char).limb[mv.id]),
      hitT = mv ? mv.startup : 0;
    let force = 0;
    if (mv && which)
      force =
        f.t < hitT
          ? Math.max(0, (f.t - hitT * 0.35) / (hitT * 0.65)) ** 1.7
          : 1 - Math.max(0, Math.min(1, (f.t - hitT - mv.active - mv.recovery * 0.3) / (mv.recovery * 0.5)));
    force = force * force * (3 - 2 * force);
    if (make.sweep === 'leg' && mv?.id === 'sweep')
      force = f.t < hitT ? Math.max(0, Math.min(1, (f.t - hitT + 2.5) / 2.5)) : 1 - Math.max(0, Math.min(1, (f.t - hitT - 3) / 4)); // the leg passes through, it does not stay
    if (mv?.id === 'dive' && f.y <= 0) force = 0;
    if (which && which !== 'body') this.limb = f.facing > 0 ? which : ((which.slice(0, 3) + (which.endsWith('L') ? 'R' : 'L')) as 'armL');
    const open = 0.42 - 0.3 * force; // shoulders swing into line with the blow
    this.yaw +=
      ((f.facing > 0 ? -open : Math.PI + open) - this.yaw) * (ticks > 0 ? Math.min(1, (scene ? 0.62 : force ? 0.5 : 0.3) * ticks) : 0);
    p.force = force;
  }
  /** Puts the body where the rules say it is. */
  private place(p: Moment) {
    const { f, time, stopped } = p,
      { shown } = this;
    this.group.position.set(f.x * MM, 0, 0);
    this.body.rotation.y = this.yaw;
    this.body.position.set(0, 0, 0);
    this.body.scale.setScalar(1 + Math.min(1.1, this.wake) * 0.08);
    // Victims shiver during the freeze that follows an impact.
    this.jolt =
      stopped && (f.state === 'hit' || f.state === 'launched' || f.state === 'blockstun')
        ? Math.floor(time * 60) % 2
          ? 0.035
          : -0.035
        : 0;
    this.group.position.x += this.jolt;
    this.group.position.x += shown.push * f.facing;
    for (const n of STRETCH) {
      const b = this.bones.get(n)!;
      b.b.position.copy(b.pos);
    }
    this.group.updateMatrixWorld(true);
  }
  /** Weight goes into the blow: the hips travel until the limb can land at full length, or lean back when the target is too close. */
  private weigh(p: Moment) {
    const { f, foe, hold, mv, which, force } = p,
      lash = this.look.body.sweep === 'tail';
    let lunge = 0;
    if (force > 0 && mv && which) {
      const dir = f.facing,
        box = mv.id === 'shot' ? 1.5 : mv.box[2] * MM,
        gap = foe ? (foe.x - f.x) * dir * MM - CHARS[foe.char].width * MM * 0.42 : 9,
        end = gap > 0 && gap < box + 0.35 ? gap : box,
        leg = which.startsWith('leg');
      if (mv.id === 'rush' && which === 'body') {
        // The horns, not the hips, arrive at the opponent; after the hit the body stays where it struck.
        if (!f.touched || f.t <= f.lastHit)
          this.ram = Math.max(-1.1, Math.min(0.45, end - (this.bones.get('head')!.b.getWorldPosition(this.tmp).x - f.x * MM) * dir - 0.3));
        lunge = this.ram;
      } else if ((mv.id === 'sweep' || mv.id === 'tail') && lash) {
        const at = (n: string) => this.bones.get(n)!.pos.length();
        lunge = Math.max(-0.5, Math.min(0.75, end + 0.1 - (at('tail2') + at('tail3') * 2) * 1.3 - 0.2));
      } else if (which === 'body')
        lunge =
          mv.id === 'lift'
            ? Math.max(0, Math.min(0.35, end - 0.75))
            : Math.max(-0.85, Math.min(0.3, end - (mv.id === 'rise' ? 1.35 : 1.3)));
      else {
        const S = this.bones.get(this.limb)!.b.getWorldPosition(this.target),
          tip = this.bones.get((leg ? 'foot' : 'hand') + this.limb.slice(3))!.b.getWorldPosition(this.tmp),
          L = this.span(this.limb) * 1.0,
          y = tip.y - this.off * (f.y > 0 ? 0 : 1) + f.y * MM,
          dy = Math.min(L * 0.8, Math.abs(tip.y - S.y));
        const tail = leg ? 0.1 : 0.15;
        lunge = end - tail - (S.x - f.x * MM) * dir - Math.sqrt(L * L - dy * dy);
        lunge = Math.max(leg ? (mv.id === 'sweep' ? -0.6 : -0.32) : mv.id === 'low' ? -0.85 : -0.6, Math.min(leg ? 0.42 : 0.6, lunge));
        this.target.set(
          f.x * MM + (end - tail) * dir,
          Math.max(mv.box[1] * MM + f.y * MM + 0.12, Math.min(mv.box[3] * MM + f.y * MM - 0.1, y)),
          tip.z * 0.4 + 0.14,
        );
      }
      lunge *= force;
      if (f.y > 0) lunge *= 0.4;
      this.group.position.x += lunge * dir;
      this.group.updateMatrixWorld(true);
    }
    if (hold) this.group.position.x += (f.x * MM - this.bones.get('hips')!.b.getWorldPosition(this.tmp).x) * Math.min(1, hold.t / 6); // both bodies hang on one path
    this.lunge = lunge;
  }
  /** Paws take the floor, and the hips find the height that lets them. */
  private stand(p: Moment) {
    const { f, ticks, time, scene, hold, calm, dx } = p,
      { aim, shown } = this,
      make = this.look.body;
    const yL = this.y('footL'),
      yR = this.y('footR'),
      low = Math.min(yL, yR),
      high = Math.max(yL, yR);
    p.lying = f.state === 'down' || f.state === 'ko' || f.state === 'launched';
    const walking = f.state === 'walk' || f.state === 'back';
    this.stride += ((walking ? 1 : 0) - this.stride) * (1 - 0.8 ** ticks);
    // Short sliding steps: the feet never cross, the lead foot goes first.
    this.gait += dx * make.stride;
    this.based += (aim.based - this.based) * (1 - 0.76 ** ticks);
    if (aim.based) for (const i of [0, 1]) this.base[i] = aim.base[i];
    for (const i of [0, 1]) this.heel[i] += (aim.heel[i] - this.heel[i]) * (1 - 0.55 ** ticks);
    for (const s of ['L', 'R'] as const) {
      const w = f.y > 0 || p.lying || aim.free ? 0 : walking ? 1 : aim.plant[s === 'L' ? 0 : 1];
      this.plant[s] += (w - this.plant[s]) * (1 - (w > this.plant[s] ? 0.16 : 0.5) ** ticks); // paws take the floor at once and leave it softly
    }
    const both = Math.min(aim.plant[0], aim.plant[1]),
      bob = calm && !aim.captured ? Math.sin(time * make.breath + 0.6) * 0.014 : 0;
    const dip = this.stride * (0.02 + 0.018 * Math.cos(this.gait * 2)) + this.bend + Math.max(0, this.lunge) * 0.3;
    const stand = both < 0.5 ? (aim.plant[0] > aim.plant[1] ? yL : yR) : low + (high - low) * 0.42;
    const drop = hold
      ? (hold.by ? this.y('hips') - hold.own * MM : Math.min(this.y('hips') - hold.y * MM, low - this.restFoot)) + f.y * MM
      : aim.captured
        ? this.hip - (this.restFoot + this.leg * (0.86 + aim.root.y)) + dip
        : aim.free
          ? p.lying
            ? (this.y('hips') - make.lying - 0.5 * Math.min(1, (f.y * MM) / 0.7)) *
              (p.flying && this.blow.zone < 3 ? Math.min(1, this.blow.turn / 75) : 1)
            : aim.loose
              ? Math.min(aim.flat * (this.y('hips') - make.lying), low - this.restFoot + shown.lift)
              : f.y > 0
                ? 0
                : low - this.restFoot
          : stand - this.restFoot + dip + bob;
    this.off += (drop - this.off) * (ticks > 0 ? Math.min(1, (hold ? 0.3 + hold.t * 0.07 : this.since < 8 ? 0.4 : 0.75) * ticks) : 0);
    this.body.position.y = f.y * MM - this.off + shown.lift + this.hover(f, scene, time);
    this.group.updateMatrixWorld(true);
    this.back =
      this.body.worldToLocal(this.bones.get('footL')!.b.getWorldPosition(this.h)).x <
      this.body.worldToLocal(this.bones.get('footR')!.b.getWorldPosition(this.k)).x
        ? 'L'
        : 'R';
    for (const s of ['L', 'R'] as const) if (this.plant[s] > 0.02) this.stepOn(s, this.plant[s], s === near(f) ? 0 : Math.PI * 0.84);
    this.group.updateMatrixWorld(true);
  }
  /** The striking limb goes all the way to its target. */
  private extend(p: Moment) {
    const { mv, which, force } = p;
    this.live = !!which && which !== 'body' && force > 0.25;
    this.lashing = (mv?.id === 'sweep' || mv?.id === 'tail') && this.look.body.sweep === 'tail' && Math.abs(this.whip) > 9;
    if (force > 0 && which && which !== 'body') this.reachFor(this.limb, this.target, force);
  }
  /** Light on the body, the halo, the wings, and the points where effects are attached. */
  private shine(p: Moment, element: THREE.Color) {
    const { f, ticks, time, scene, hold, mv } = p;
    this.flash.value *= 0.72 ** Math.max(1, ticks);
    this.tint.value.copy(element);
    this.clock.value = time;
    this.glow.value += ((f.surge > 0 ? 0.75 + 0.25 * Math.sin(time * 14) : f.state === 'taunt' ? 0.5 : 0) - this.glow.value) * 0.2;
    const born =
      this.worn !== 2 ? 0 : this.morph < 0 ? 1 : Math.max(0, Math.min(1, this.slow ? (this.morph - BREAK) / 7 : (this.morph - MELT) / 30));
    if (this.slow && this.morph >= BREAK && !this.broke) {
      this.broke = true;
      this.wings.burst(0.3);
    }
    this.halo.update(born, this.bones.get('head')!.b, this.group, f.facing, time, p.lying);
    this.fly(f, born, ticks, time, p.lying, !!mv?.heavy, scene, !!hold);
    const side = near(f);
    this.at('hand' + side, this.hand);
    this.at('jaw', this.mouth);
    this.at('chest', this.core);
    this.at('foot' + side, this.foot);
  }
  private nape = new THREE.Vector3();
  private faces = new THREE.Quaternion();
  private ahead = new THREE.Vector3();
  private ears = [new THREE.Vector3(), new THREE.Vector3()];
  private wasMove = '';
  /** What the wings do about it all: rest half folded, open for a blow, beat in the air, fold when struck. */
  private fly(f: Fighter, born: number, ticks: number, time: number, lying: boolean, heavy: boolean, scene: number, held: boolean) {
    const c = this.bones.get('chest')!,
      { wings: at, crest } = this.look.body,
      s = f.state,
      dive = s === 'attack' && f.move === 'dive';
    c.b.getWorldQuaternion(this.faces).multiply(this.sq.copy(c.parent).multiply(c.rest).invert());
    // The chest twists hard with every blow; the wings follow it only in part.
    this.faces.slerp(this.pq.setFromAxisAngle(this.ahead.set(0, 1, 0), f.facing > 0 ? -0.34 : Math.PI + 0.34), lying || held ? 0.1 : 0.5);
    c.b.getWorldPosition(this.nape).sub(this.group.position);
    this.nape.add(this.ahead.set(at[0], at[1], 0).applyQuaternion(this.faces));
    const h = this.bones.get('head')!;
    h.b.getWorldQuaternion(this.pq).multiply(this.sq.copy(h.parent).multiply(h.rest).invert());
    for (const i of [0, 1])
      h.b
        .getWorldPosition(this.ears[i])
        .sub(this.group.position)
        .add(
          this.ahead
            .set(crest[0], crest[1], (i ? 1 : -1) * crest[2])
            .multiplyScalar(this.body.scale.x)
            .applyQuaternion(this.pq),
        );
    const want = lying
      ? 0.04
      : held
        ? 0.3
        : scene || s === 'win' || s === 'taunt'
          ? 1.12
          : dive
            ? 0.22
            : f.y > 0
              ? 1
              : s === 'hit' || s === 'blockstun'
                ? 0.3
                : s === 'guard' || s === 'crouch'
                  ? 0.42
                  : s === 'attack'
                    ? heavy
                      ? 0.98
                      : 0.74
                    : 0.62 + Math.sin(time * 1.7) * 0.05;
    const key = s === 'attack' ? f.move : s;
    if (key !== this.wasMove && s === 'attack' && heavy) this.wings.burst(0.05);
    this.wasMove = key;
    this.wings.update(
      born,
      want,
      f.y > 0 && !lying && !dive ? 1 : scene && !lying ? 0.5 : 0,
      this.nape,
      this.faces,
      this.ears,
      this.ahead.set(f.facing, 0, 0.25),
      ticks,
      time,
    );
  }
  private slow = false;
  private broke = false;
  /** Height above the floor during the ascension. */
  private hover(f: Fighter, scene: number, time: number) {
    if (f.state !== 'surging' || !scene) return 0;
    const e = (a: number, b: number) => {
        const u = Math.max(0, Math.min(1, (scene - a) / (b - a)));
        return u * u * (3 - 2 * u);
      },
      up = e(26, 60),
      down = Math.max(0, Math.min(1, (scene - 98) / (ASCEND - 99))) ** 2;
    return (up * this.look.body.float + e(BREAK, BREAK + 8) * 0.12 + Math.sin(time * 4) * 0.03 * up) * (1 - down);
  }
  /** The body melts into light from the ground up, and the next one is built the same way. */
  private evolve(form: number, ticks: number, rite: number) {
    if (form !== this.goal) {
      this.goal = form;
      this.morph = 0;
      this.slow = rite > 0;
      this.broke = false;
    }
    if (this.morph < 0) return;
    this.morph = this.slow ? rite || ASCEND : this.morph + ticks;
    if (this.morph >= (this.slow ? 38 : MELT) && this.worn !== this.goal) this.wear(this.goal);
    const up = (a: number, b: number) => {
      const t = Math.max(0, Math.min(1, (this.morph - a) / (b - a)));
      return t * 3.4;
    };
    // In the ascension the body stays pure light until it breaks open.
    if (this.slow) this.veil.value.set(up(BREAK, BREAK + 15), up(8, 34));
    else this.veil.value.set(up(MELT + 3, FORM), up(0, MELT - 2));
    if (this.morph > (this.slow ? BREAK + 16 : FORM)) {
      this.morph = -1;
      this.veil.value.set(0, 0);
    }
  }
  /** Everything this beast can ever wear, for one hidden picture that prepares all of it before the fight. */
  reveal(all: boolean) {
    if (!all) return this.wear(this.worn);
    for (const o of [...this.bodies.map((b) => b.model), ...this.regalia, this.wings.group, this.halo.group]) o.visible = true;
  }
  /** Shows a form at once: the bestiary keeps one figure per stage. */
  show(form: 0 | 1 | 2) {
    this.goal = form;
    this.morph = -1;
    this.veil.value.set(0, 0);
    this.wear(form);
  }
  /** Two-bone solve in the fight plane: the sole meets the floor and the knee takes up the slack. */
  private stepOn(s: 'L' | 'R', weight: number, phase: number) {
    const local = (n: string, o: THREE.Vector3) => this.body.worldToLocal(this.bones.get(n + s)!.b.getWorldPosition(o));
    const H = local('leg', this.h),
      K = local('shin', this.k),
      A = local('foot', this.a);
    const l1 = Math.hypot(K.x - H.x, K.y - H.y),
      l2 = Math.hypot(A.x - K.x, A.y - K.y),
      w = this.stride,
      g = this.gait + phase;
    const span = this.look.body.step,
      side = s === 'L' ? 0 : 1,
      stood = (this.base[side] * this.leg - this.shown.push) / 0.92,
      heel = (this.heel[side] * (1 - w * 0.5) * Math.PI) / 180;
    let tx = A.x + (stood - A.x) * this.based + Math.cos(g) * span * w;
    const step = this.aim.captured ? Math.max(0, this.aim.foot[s === 'L' ? 0 : 1] - 0.03) * this.leg * (1 - w) : 0,
      ty =
        (this.restFoot + step + Math.max(0, -Math.sin(g)) * 0.13 * w + Math.sin(heel) * this.leg * 0.2 - this.body.position.y) /
        this.body.scale.y;
    const max = (l1 + l2) * 0.995,
      dy = ty - H.y,
      reach = Math.sqrt(Math.max(0.01, max * max - dy * dy));
    if (this.lunge && this.aim.plant[s === 'L' ? 0 : 1] > 0.5) tx += s === this.back ? -this.lunge : this.lunge * 0.25; // the back foot holds the floor
    tx = Math.max(H.x - reach, Math.min(H.x + reach, tx));
    const dist = Math.max(Math.abs(l1 - l2) + 0.02, Math.min(max, Math.hypot(tx - H.x, dy)));
    const thigh = Math.atan2(dy, tx - H.x) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))));
    const kx = H.x + Math.cos(thigh) * l1,
      ky = H.y + Math.sin(thigh) * l1,
      turn = (v: number) => Math.atan2(Math.sin(v), Math.cos(v)) * weight;
    const a = turn(thigh - Math.atan2(K.y - H.y, K.x - H.x)),
      b = turn(Math.atan2(ty - ky, tx - kx) - Math.atan2(A.y - K.y, A.x - K.x));
    this.spin('leg' + s, a);
    this.spin('shin' + s, b - a);
    // The heel lifts as the leg swings through.
    this.spin('foot' + s, -b - Math.max(0, -Math.sin(g + 0.5)) * 0.4 * w - heel * weight);
  }
  private h = new THREE.Vector3();
  private k = new THREE.Vector3();
  private a = new THREE.Vector3();
  private side = new THREE.Vector3();
  private pq = new THREE.Quaternion();
  private sq = new THREE.Quaternion();
  /** Turn a bone about the axis that points at the camera side of the body. */
  private spin(name: string, by: number) {
    const b = this.bones.get(name)!.b;
    this.side.set(0, 0, 1).applyQuaternion(this.body.getWorldQuaternion(this.sq));
    b.parent!.getWorldQuaternion(this.pq).invert();
    b.quaternion.premultiply(this.sq.setFromAxisAngle(this.side.applyQuaternion(this.pq), by));
    b.updateMatrixWorld(true);
  }
  private span(limb: string) {
    const s = limb.slice(3),
      arm = limb.startsWith('arm');
    return this.bones.get((arm ? 'fore' : 'shin') + s)!.pos.length() + this.bones.get((arm ? 'hand' : 'foot') + s)!.pos.length();
  }
  private lunge = 0;
  private ram = 0;
  private back: 'L' | 'R' = 'L';
  private limb: 'armL' | 'armR' | 'legL' | 'legR' = 'armR';
  private target = new THREE.Vector3();
  private live = false;
  private p0 = new THREE.Vector3();
  private p1 = new THREE.Vector3();
  private p2 = new THREE.Vector3();
  private u = new THREE.Vector3();
  private v = new THREE.Vector3();
  private rq = new THREE.Quaternion();
  /** World turn that takes direction `from` to `to`, by `w`, applied to one bone. */
  private swing(b: THREE.Bone, from: THREE.Vector3, to: THREE.Vector3, w: number) {
    this.rq.setFromUnitVectors(from.normalize(), to.normalize());
    this.rq.slerp(this.sq.identity(), 1 - w);
    b.parent!.getWorldQuaternion(this.pq);
    b.quaternion.premultiply(this.pq).premultiply(this.rq).premultiply(this.pq.invert());
    b.updateMatrixWorld(true);
  }
  /** Two-bone reach in space: the joint keeps its bend direction, the limb goes straight at full distance and may stretch a little beyond it. */
  private reachFor(limb: string, T: THREE.Vector3, w: number) {
    const s = limb.slice(3),
      arm = limb.startsWith('arm'),
      A = this.bones.get(limb)!,
      B = this.bones.get((arm ? 'fore' : 'shin') + s)!,
      C = this.bones.get((arm ? 'hand' : 'foot') + s)!,
      { p0, p1, p2, u, v } = this;
    const l1 = B.pos.length(),
      l2 = C.pos.length();
    A.b.getWorldPosition(p0);
    const want = p0.distanceTo(T),
      k = 1 + Math.max(0, Math.min(0.14, want / ((l1 + l2) * 0.985) - 1)) * w;
    B.b.position.copy(B.pos).multiplyScalar(k);
    C.b.position.copy(C.pos).multiplyScalar(k);
    A.b.updateMatrixWorld(true);
    const a = l1 * k,
      b = l2 * k,
      d = Math.max(Math.abs(a - b) + 0.02, Math.min(want, (a + b) * 0.985));
    B.b.getWorldPosition(p1);
    u.copy(T).sub(p0).normalize();
    v.copy(p1).sub(p0);
    v.addScaledVector(u, -v.dot(u));
    if (v.lengthSq() < 1e-5) v.set(0, -1, 0).addScaledVector(u, u.y);
    v.normalize();
    const c = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))),
      elbow = u
        .clone()
        .multiplyScalar(a * c)
        .addScaledVector(v, a * Math.sqrt(1 - c * c));
    this.swing(A.b, p1.sub(p0), elbow, w);
    B.b.getWorldPosition(p1);
    C.b.getWorldPosition(p2);
    this.swing(B.b, p2.sub(p1), v.copy(p0).addScaledVector(u, d).sub(p1), w);
  }
  private clasp(h: Hold, foe: Rig) {
    const on = ([a, b, c, d]: readonly [number, number, number, number]) => {
      const k = Math.min((h.t - a) / (b - a), (d - h.t) / (d - c)),
        u = Math.max(0, Math.min(1, k));
      return u * u * (3 - 2 * u);
    };
    const [near, far] = this.body.rotation.y < 1.2 ? ['R', 'L'] : ['L', 'R'],
      side = (n: string) => (/[NF]$/.test(n) ? n.slice(0, -1) + (n.endsWith('N') ? near : far) : n);
    for (const { limb, to, when, gap = foe.look.body.hide } of this.look.body.clasp) {
      const w = on(when),
        l = side(limb);
      if (w <= 0) continue;
      const T = foe.bones.get(side(to))!.b.getWorldPosition(this.target),
        S = this.bones.get(l)!.b.getWorldPosition(this.h);
      T.addScaledVector(S.sub(T).normalize(), gap);
      this.reachFor(l, T, w);
    }
  }
  /** Path of the striking limb for the light it leaves in the air: joint and tip. */
  blade(root: THREE.Vector3, tip: THREE.Vector3) {
    if (this.lashing) {
      this.at('tail2', root);
      this.at('tail3', tip);
      this.p0.copy(tip).sub(root);
      tip.addScaledVector(this.p0, 0.9);
      root.copy(tip).addScaledVector(this.p0.normalize(), -0.2);
      return true;
    }
    if (!this.live) return false;
    const s = this.limb.slice(3),
      arm = this.limb.startsWith('arm');
    this.at((arm ? 'fore' : 'shin') + s, root);
    this.at((arm ? 'hand' : 'foot') + s, tip);
    this.p0.copy(tip).sub(root).normalize();
    tip.addScaledVector(this.p0, arm ? this.look.body.claws : 0.16);
    return true;
  }
  private whip = 0;
  private lashing = false;
  private tailUp = 0;
  private off = 0;
  private curl = 0;
  private ball = 0;
  private wake = 0;
  private wakeV = 0;
  private crook = 0.5;
  private nq = new THREE.Quaternion();
  private q2 = new THREE.Quaternion();
  private fan = 0;
  private fanV = 0;
  private wasQ = [new THREE.Quaternion(), new THREE.Quaternion()];
  private lag = [0, 0];
  /** What belongs to the crane alone: how the neck is drawn, and how the long feathers of arms and tail open and trail. */
  private wing(f: Fighter, ticks: number, time: number, sway: number, lying: number, up: number) {
    const m = moveOf(f),
      st = m ? (f.t < m.startup ? 0 : f.t < m.startup + m.active ? 1 : 2) : -1,
      k = m && !st ? f.t / m.startup : 0,
      beak = !!m && ['rush', 'pierce'].includes(m.id),
      hurt = f.state === 'hit' || f.state === 'launched' || f.state === 'down' || f.state === 'ko';
    const want = hurt
      ? 0.1
      : beak
        ? st === 0
          ? 0.5 + k * 0.75
          : st === 1
            ? -0.12
            : 0.35
        : m
          ? st === 1
            ? 0.28
            : 0.5
          : f.state === 'crouch'
            ? 0.85
            : f.state === 'guard' || f.state === 'blockstun'
              ? 0.95
              : f.y > 0
                ? 0.15
                : f.state === 'win' || f.state === 'surging'
                  ? 0.1
                  : 0.55;
    this.crook += (want - this.crook) * (1 - (beak && st === 1 ? 0.25 : 0.74) ** ticks);
    const wide = hurt
      ? 0.5
      : m && (m.heavy || m.cost)
        ? st === 0
          ? 0.35 + k * 0.5
          : st === 1
            ? 1
            : 0.45
        : m
          ? st === 1
            ? 0.6
            : 0.3
          : f.y > 0
            ? 0.95
            : f.state === 'surging' || f.state === 'win' || f.state === 'taunt'
              ? 1
              : f.state === 'dash' || f.state === 'backdash'
                ? 0.5
                : f.state === 'guard' || f.state === 'blockstun'
                  ? 0.12
                  : 0.22 + 0.05 * Math.sin(time * 2.4);
    for (let i = 0; i < Math.min(ticks, 5); i++) {
      this.fanV += (wide - this.fan) * 0.14 - this.fanV * 0.42;
      this.fan += this.fanV;
    }
    ['L', 'R'].forEach((s, i) => {
      // Feathers drag behind the turn of the forearm and swing through when it stops.
      const q = this.shown.q[JOINTS.indexOf(('fore' + s) as 'foreL')],
        a = this.shown.q[JOINTS.indexOf(('arm' + s) as 'armL')],
        now = this.nq.copy(a).multiply(q),
        was = this.wasQ[i],
        z = 2 * (now.z * was.w - now.w * was.z) * f.facing;
      was.copy(now);
      if (ticks) this.lag[i] += (Math.max(-0.8, Math.min(0.8, (z / ticks) * 5)) - this.lag[i]) * Math.min(1, 0.3 * ticks);
      const d = f.facing,
        l = this.lag[i] * -34,
        o = this.fan;
      this.local('vane' + s, (l + (o - 0.2) * 14 - sway * 8) * d, Math.sin(time * 2 + i) * 2);
      this.local('fan' + s, (l * 1.5 + (o - 0.2) * 44 - sway * 12 + Math.sin(time * 2.6 + i * 2) * 3) * d, 0);
    });
    const w = (o: number, a: number) => Math.sin(time * 2.2 + o) * a,
      open = this.fan * 7;
    this.rotate('tail1', w(0, 3) - sway * 12 - open + lying * 34 - up * 0.6, 0, w(1, 4));
    this.rotate('tail2', w(-0.8, 3) - sway * 10 - open, 0, w(0.2, 5));
    this.rotate('tail3', w(-1.6, 4) - sway * 10 - open, 0, w(-0.6, 5));
  }
  /** Turns a bone in its own resting frame, about the axis that points across the body. */
  private local(name: string, z: number, y: number) {
    const b = this.bones.get(name);
    if (b)
      b.b.quaternion
        .copy(b.inv)
        .multiply(this.q.setFromEuler(this.e.set(0, y * RAD, z * RAD)))
        .multiply(b.parent)
        .multiply(b.rest);
  }
  /** 0 = whole, 1 = nothing left. */
  dissolve(k: number) {
    this.gone.value = k > 0 ? k * 3.9 : -1;
    this.halo.group.visible = this.wings.group.visible = k < 0.1;
  }
  /** Where the last blow landed: 0 head, 1 body, 2 legs; 3 = slammed flat by a throw. */
  readonly blow: Blow = { zone: 1, hard: false, side: 1, turn: 0, landed: 99 };
  hitFlash(v: number, power = 0) {
    this.flash.value = v;
    this.jerkV += power;
  }
  private world = new THREE.Quaternion();
  private tq = new THREE.Quaternion();
  private te = new THREE.Euler();
  private turn(x: number, y: number, z: number) {
    return this.tq.setFromEuler(this.te.set(x, y, z));
  }
  private y(n: string) {
    return this.bones.get(n)!.b.getWorldPosition(this.tmp).y;
  }
  private tmp = new THREE.Vector3();
  private at(n: string, out: THREE.Vector3) {
    this.bones.get(n)?.b.getWorldPosition(out);
  }
}
