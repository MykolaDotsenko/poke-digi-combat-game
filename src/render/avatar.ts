import * as THREE from 'three/webgpu';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Fighter } from '../sim/types';
import type { Look } from './look';
import { bits, joined, lighter, shade } from './light';
import { features } from './skin/features';
import { robe } from './skin/robe';
import type { Power } from './skin/parts';
import { bake, houndMat, herdMat, type Herd } from './herd';
import { load } from './unpack';

/** One moment of the other body. Angles in degrees, `at` in metres from the place of the fighter, ahead and up. */
export interface Flight {
  at: readonly [x: number, y: number];
  /** nose up, and over the shoulder */ pitch: number;
  roll?: number;
  /** turn towards the camera */ yaw?: number;
  size?: number;
  /** Bones by name without the side: up and down, back and forth, around itself. */
  bones: Record<string, readonly [number, number?, number?]>;
}
/** A god is a person until the last blow, and then, for a moment, the beast that stands for him. */
export interface Guise {
  sculpt: string;
  /** Where and how it is at this tick; nothing while he is himself. `scene` = tick of his finale. Without it, only the herd is ever seen. */
  pose?(f: Fighter, scene: number, time: number): Flight | null;
  /** It does not come alone: two moments of a leap, gathered and stretched, for all the others. */
  herd?: readonly [gathered: Flight, stretched: Flight, waiting?: Flight];
  /** What they are made of: golden thread, or the night. */ herdOf?: 'gold' | 'night';
}
const RAD = Math.PI / 180;

/** The bones of a beast, turned by name from how they were sculpted. */
export class Joints {
  readonly bones = new Map<string, { b: THREE.Object3D; q: THREE.Quaternion; up: THREE.Quaternion }>();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  constructor(model: THREE.Object3D) {
    model.updateMatrixWorld(true);
    model.traverse((o) => {
      if ((o as THREE.Bone).isBone)
        this.bones.set(o.name, { b: o, q: o.quaternion.clone(), up: o.parent!.getWorldQuaternion(new THREE.Quaternion()) });
    });
  }
  private turn(n: string, z: number, y: number, x: number) {
    const t = this.bones.get(n);
    if (!t) return;
    this.q.setFromEuler(this.e.set(x * RAD, y * RAD, z * RAD));
    t.b.quaternion.copy(t.up).invert().multiply(this.q).multiply(t.up).multiply(t.q);
  }
  bend(p: Pick<Flight, 'bones'>) {
    for (const [n, [z, y = 0, x = 0]] of Object.entries(p.bones)) {
      if (this.bones.has(n)) this.turn(n, z, y, x);
      else
        // wings and legs mirror each other
        for (const s of [1, -1]) this.turn(n + (s > 0 ? 'R' : 'L'), z, y * s, x * s);
    }
  }
}

export class Avatar {
  readonly group = new THREE.Group();
  private joints!: Joints;
  private coat!: { m: THREE.SkinnedMesh; mats: THREE.Material[]; g: THREE.BufferGeometry[] };
  herd?: Herd;
  private sample?: THREE.Mesh;
  /** Shown right now. */
  on = false;
  private constructor(private how: Guise) {
    this.group.visible = false;
  }
  static async create(how: Guise, look: Look, pw: Power, alt: boolean) {
    const a = new Avatar(how),
      model = clone((await load(`models/${how.sculpt}.glb.gz`)).scene) as THREE.Group,
      meshes: THREE.SkinnedMesh[] = [],
      own = { ...pw, lids: undefined, veil: undefined } as Power;
    a.group.add(model);
    a.joints = new Joints(model);
    model.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh);
    });
    joined(meshes);
    const name = (m: THREE.SkinnedMesh) => (m.material as THREE.Material).name,
      skin = meshes.find((m) => name(m) === 'skin')!,
      small = meshes.filter((m) => m !== skin);
    for (const m of meshes) {
      m.frustumCulled = false;
      m.castShadow = true;
    }
    shade(meshes, {});
    if (small.length && how.pose) {
      const o = new THREE.SkinnedMesh(
        bits(small, (m) => (m.material as THREE.MeshStandardMaterial).color.toArray()),
        features(own),
      );
      o.bind(small[0].skeleton, new THREE.Matrix4());
      o.frustumCulled = false;
      small[0].parent!.add(o);
      for (const m of small) m.removeFromParent();
    }
    // living and divine are one material, forged is another
    a.coat = {
      m: skin,
      mats: how.pose ? [robe(own, look, alt), robe(own, look, alt, 1)] : [],
      g: [skin.geometry, lighter(skin.geometry, 1)],
    };
    if (how.pose) skin.material = a.coat.mats[0];
    skin.receiveShadow = true;
    if (how.herd) {
      a.herd = bake(a.coat.m, how.herd as readonly Flight[], (p) => a.joints.bend(p));
      a.herd.userData.night = how.herdOf === 'night';
      // it is shown only to the graphics card, before the fight
      a.sample = new THREE.Mesh(a.herd, how.herdOf === 'night' ? houndMat() : herdMat());
      a.sample.visible = false;
      a.group.add(a.sample);
    }
    if (!how.pose) model.removeFromParent();
    return a;
  }
  /** Shows it if this is its moment. */
  play(f: Fighter, scene: number, time: number, form: number, thin: boolean) {
    const p = this.how.pose?.(f, scene, time);
    this.on = !!p;
    this.group.visible = this.on;
    if (!p) return false;
    this.wear(form === 1 ? 1 : 0, thin);
    this.group.position.set(p.at[0] * f.facing, p.at[1], 0.1);
    this.group.scale.setScalar(p.size ?? 1);
    // it looks along the ring; the pitch is the same whichever way that is
    this.group.rotation.set(0, (f.facing > 0 ? 0 : Math.PI) - (p.yaw ?? 0) * RAD * f.facing, 0, 'YZX');
    this.group.rotation.z = p.pitch * RAD;
    this.group.rotation.x = (p.roll ?? 0) * RAD;
    this.joints.bend(p);
    return true;
  }
  private wear(form: 0 | 1, thin: boolean) {
    const { m, mats, g } = this.coat;
    m.material = mats[form];
    m.geometry = g[thin ? 1 : 0];
  }
  hide() {
    this.on = this.group.visible = false;
  }
  /** For the hidden picture that prepares everything before the fight. */
  reveal(all: boolean) {
    this.group.visible = all || this.on;
    if (this.sample) this.sample.visible = all;
  }
  at(n: string, out: THREE.Vector3) {
    return this.joints.bones.get(n)!.b.getWorldPosition(out);
  }
  /** What it strikes with on this side: a talon or a paw. */
  grip(side: 'L' | 'R', out: THREE.Vector3) {
    return this.at((this.joints.bones.has('claw' + side) ? 'claw' : 'paw') + side, out);
  }
  dispose() {
    for (const m of this.coat.mats) m.dispose();
    for (const g of this.coat.g) g.dispose();
    this.herd?.dispose();
    (this.sample?.material as THREE.Material | undefined)?.dispose();
  }
}
