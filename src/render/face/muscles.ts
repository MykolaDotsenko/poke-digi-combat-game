import * as THREE from 'three/webgpu';
import type { RGB } from '../look';
import type { Channel } from './mood';

/**
 * Muscles of a face. The sculpts come with a skull and a jaw only; everything finer is added when a sculpt is loaded:
 * small bones under the skin of the brows, lips and ears, each of which takes over a soft spot of the skin around it.
 * Fur, contour and shadow follow by themselves, because they wear the same skin.
 */

/** Move in metres (forward, up, outwards), then turn in degrees about the axes forward, up, outwards, then growth: 0.1 = a tenth larger. */
export type Pull = readonly [x: number, y: number, z: number, rx?: number, ry?: number, rz?: number, grow?: number];
/** One muscle on the right side; the left one mirrors it. Places are those of the resting body, in metres. */
export interface Muscle {
  name: string;
  /** the bone whose skin it takes over */ on: string;
  at: RGB;
  /** how far it reaches along each axis */ reach: RGB;
  /** An ear is held at its root and moves whole: nothing below this height follows. */
  above?: number;
  /** what each feeling does to it at full strength */ does: Partial<Record<Channel, Pull>>;
}
/** Where the right eye is, so that a lid can be drawn over it. */
export interface Eye {
  at: RGB;
  /** degrees it looks away from straight ahead */ aside: number;
  /** half of its width and height, metres */ size: readonly [number, number];
  /** how far its ball stands out, metres; the glints lie beyond that and go out under a closed lid */ bulge?: number;
  /** degrees by which its outer corner is lifted */ slant?: number;
  /** paint of the lid; `holy` in the divine stage, `twin` on the second of two twins */
  lid: RGB;
  holy?: RGB;
  twin?: RGB;
}
/** What moves in the face of one body. */
export interface Features {
  eye: Eye;
  muscles?: readonly Muscle[];
}

/** What a muscle remembers of itself; it survives the copying of a model. */
export interface Tendon {
  does: Muscle['does'];
  side: 1 | -1;
}
const soft = (t: number) => t * t * (3 - 2 * t);

/** Lays the muscles into a loaded sculpt. */
export function lay(scene: THREE.Object3D, muscles: readonly Muscle[] = []) {
  if (!muscles.length) return;
  scene.updateMatrixWorld(true);
  const skins: THREE.SkinnedMesh[] = [],
    bones = new Map<string, THREE.Bone>();
  scene.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) skins.push(o as THREE.SkinnedMesh);
    else if ((o as THREE.Bone).isBone) bones.set(o.name, o as THREE.Bone);
  });
  const all = muscles.flatMap((m) =>
    ([1, -1] as const).map((side) => {
      const up = bones.get(m.on)!,
        b = new THREE.Bone(),
        data: Tendon = { does: m.does, side };
      b.name = m.name + (side > 0 ? 'R' : 'L');
      b.userData.tendon = data;
      up.add(b);
      // It rests square to the world, so that forward means forward whatever way the skull was built.
      up.worldToLocal(b.position.set(m.at[0], m.at[1], m.at[2] * side));
      up.getWorldQuaternion(b.quaternion).invert();
      b.updateMatrixWorld(true);
      return { m, side, b, up };
    }),
  );
  const frames = new Set<THREE.Skeleton>();
  for (const { skeleton: s } of skins) {
    if (frames.has(s)) continue;
    frames.add(s);
    for (const { b, up } of all) {
      const i = s.bones.indexOf(up);
      s.bones.push(b);
      s.boneInverses.push(b.matrixWorld.clone().invert().multiply(up.matrixWorld).multiply(s.boneInverses[i]));
    }
    s.init();
  }
  const done = new Set<unknown>(),
    v = new THREE.Vector3();
  for (const skin of skins) {
    const { position: p, skinIndex: si, skinWeight: sw } = skin.geometry.attributes;
    if (done.has(sw)) continue;
    done.add(sw);
    const names = skin.skeleton.bones,
      hold = all.map((q) => ({ ...q, up: names.indexOf(q.up), own: names.indexOf(q.b) }));
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(skin.bindMatrix);
      for (const { m, side, up, own } of hold) {
        // the middle of the face belongs to both sides, half to each
        const z = v.z * side,
          half = Math.max(0, Math.min(1, 0.5 + z / 0.05));
        if (!half) continue;
        const far = Math.hypot((v.x - m.at[0]) / m.reach[0], (v.y - m.at[1]) / m.reach[1], (z - m.at[2]) / m.reach[2]);
        if (far >= 1) continue;
        const take =
          m.above === undefined
            ? soft(1 - far) * half
            : soft(Math.max(0, Math.min(1, (v.y - m.above) / 0.09))) * Math.min(1, (1 - far) * 4);
        if (take < 0.01) continue;
        for (let j = 0; j < 4; j++) {
          const w = sw.getComponent(i, j);
          if (si.getComponent(i, j) !== up || w < 0.02) continue;
          // the weakest hold on this point is given up for the muscle
          let k = 0;
          for (let n = 1; n < 4; n++) if (sw.getComponent(i, n) < sw.getComponent(i, k)) k = n;
          if (k === j) break;
          const lost = sw.getComponent(i, k);
          sw.setComponent(i, j, w * (1 - take) + lost);
          si.setComponent(i, k, own);
          sw.setComponent(i, k, w * take);
          break;
        }
      }
    }
    si.needsUpdate = sw.needsUpdate = true;
  }
}

const NONE: Pull = [0, 0, 0];
const RAD = Math.PI / 180,
  d = new THREE.Vector3(),
  e = new THREE.Euler(),
  q = new THREE.Quaternion();
/** The muscles of one body, ready to be pulled. */
export class Mask {
  private list: { b: THREE.Object3D; pos: THREE.Vector3; rest: THREE.Quaternion; pulls: [Channel, Pull][]; side: number }[] = [];
  constructor(model: THREE.Object3D) {
    model.traverse((o) => {
      const t = o.userData.tendon as Tendon | undefined;
      if (!t) return;
      this.list.push({
        b: o,
        pos: o.position.clone(),
        rest: o.quaternion.clone(),
        pulls: Object.entries(t.does) as [Channel, Pull][],
        side: t.side,
      });
    });
  }
  /** `by` says how strongly each feeling pulls now. `more` lifts an ear of its own accord: degrees for the left and the right one. */
  pull(by: Record<Channel, number>, more: readonly [number, number]) {
    for (const { b, pos, rest, pulls, side } of this.list) {
      const s = [0, 0, 0, 0, 0, 0, 0];
      for (const [k, p] of pulls) for (let i = 0; i < 7; i++) s[i] += by[k] * (p[i] ?? NONE[0]);
      if (b.name.startsWith('ear')) s[5] += more[side > 0 ? 1 : 0];
      b.position.copy(pos).add(d.set(s[0], s[1], s[2] * side).applyQuaternion(rest));
      b.quaternion.copy(rest).multiply(q.setFromEuler(e.set(s[3] * side * RAD, s[4] * side * RAD, s[5] * RAD)));
      b.scale.setScalar(1 + s[6]);
    }
  }
}
