import type { CharId } from '../sim/types';
import { BEASTS } from '../cast';
import * as THREE from 'three/webgpu';
import { fetched, has } from '../depot';
import { load, unpack } from './unpack';
import { lookOf, type Look } from './look';
import { lay } from './face/muscles';
import { forge, melt } from './regalia';
import { Wings } from './wings';

/** Sculpts of the beasts: fetched, unpacked, stretched to their build, remembered and forgotten. */

/** Sculpts by evolution form: the fighter itself, nanotech, divine. The last one is the living beast again, in regalia. */
export const sculpt = (c: CharId, form: number) => (form === 1 ? BEASTS[c].sculpt.nano : BEASTS[c].sculpt.body);
/** Baked shade of the folds. Not every sculpt has one. */
const maps = new Map<string, Promise<THREE.Texture>>();
export const surfaceMap = (name: string): Promise<THREE.Texture | undefined> => {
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
/** The same body, larger as a whole: skin, joints and the pose they were bound in. */
function enlarge(scene: THREE.Group, k: number) {
  const skins = new Set<THREE.BufferGeometry>(),
    frames = new Set<THREE.Skeleton>(),
    e = new THREE.Vector3();
  scene.traverse((o) => {
    if ((o as THREE.Bone).isBone) o.position.multiplyScalar(k);
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    if (!skins.has(m.geometry)) {
      skins.add(m.geometry);
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    if (!frames.has(m.skeleton)) {
      frames.add(m.skeleton);
      for (const b of m.skeleton.boneInverses) b.setPosition(e.setFromMatrixPosition(b).multiplyScalar(k));
    }
  });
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
  settle(scene, was);
}
/** After joints have moved: the skin that was moved with them rests where it is now. */
function settle(scene: THREE.Group, was: Map<string, THREE.Matrix4>) {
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
/** Gives a sculpt the proportions of a drawn character. Hands and feet grow around their joints, everything on the head grows with it. */
function exaggerate(scene: THREE.Group, { head, hand, foot, eyes }: Look['toon'], form: 0 | 1) {
  scene.updateMatrixWorld(true);
  const was = new Map<string, THREE.Matrix4>(),
    grow = new Map<string, { at: THREE.Vector3; by: THREE.Vector3 }>(),
    by: Record<string, THREE.Vector3> = {
      head: new THREE.Vector3(head, head, head),
      hand: new THREE.Vector3(hand, hand, hand),
      foot: new THREE.Vector3(foot, 1, foot), // the sole stays on the ground
    },
    bones: THREE.Bone[] = [];
  scene.traverse((o) => {
    const b = o as THREE.Bone;
    if (!b.isBone) return;
    bones.push(b);
    was.set(b.name, b.matrixWorld.clone());
    const own = by[b.name.replace(/[LR]$/, '')],
      up = grow.get(b.parent!.name);
    if (up) grow.set(b.name, up);
    else if (own) grow.set(b.name, { at: new THREE.Vector3().setFromMatrixPosition(b.matrixWorld), by: own });
  });
  const v = new THREE.Vector3(),
    sum = new THREE.Vector3(),
    d = new THREE.Vector3(),
    done = new Set<THREE.BufferGeometry>();
  scene.traverse((q) => {
    const m = q as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh || done.has(m.geometry)) return;
    done.add(m.geometry);
    const { position: p, skinIndex: si, skinWeight: sw } = m.geometry.attributes,
      list = m.skeleton.bones.map((b) => grow.get(b.name));
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // A painted eye grows when the skin around its middle is drawn outwards.
      if (eyes) {
        const [x, y, z] = eyes.at[form];
        d.set(v.x - x, v.y - y, Math.abs(v.z) - z);
        const near = Math.max(0, 1 - d.length() / 0.105);
        if (near) {
          d.multiplyScalar((eyes.by[form] - 1) * near * near * (3 - 2 * near));
          v.add(d.set(d.x, d.y, d.z * Math.sign(v.z)));
        }
      }
      sum.set(0, 0, 0);
      for (let j = 0; j < 4; j++) {
        const g = list[si.getComponent(i, j)];
        if (g) sum.addScaledVector(d.copy(v).sub(g.at).multiply(d2.copy(g.by).subScalar(1)), sw.getComponent(i, j));
      }
      v.add(sum);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = true;
    m.geometry.computeBoundingSphere();
  });
  // Joints that sit on a grown part move out with it.
  for (const b of bones) {
    const g = grow.get(b.name);
    if (!g || grow.get(b.parent!.name) !== g) continue;
    v.setFromMatrixPosition(was.get(b.name)!).sub(g.at).multiply(g.by).add(g.at);
    b.parent!.updateWorldMatrix(true, false);
    b.position.copy(b.parent!.worldToLocal(v));
  }
  settle(scene, was);
}
const d2 = new THREE.Vector3();
const cache = new Map<string, Promise<{ scene: THREE.Group }>>();
export const source = (char: CharId, form: number) =>
  keep(cache, sculpt(char, form), () =>
    load(`models/${sculpt(char, form)}.glb.gz`).then((m) => {
      const { limbs, toon, face } = lookOf(char);
      if (limbs.all) enlarge(m.scene, limbs.all);
      lengthen(m.scene, limbs);
      exaggerate(m.scene, toon, form === 1 ? 1 : 0);
      lay(m.scene, (form === 1 ? face.nano : face.body).muscles);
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
