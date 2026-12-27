import * as THREE from 'three/webgpu';
import {
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  mx_worley_noise_float,
  normalView,
  positionGeometry,
  sin,
  smoothstep,
  uniform,
  vec3,
} from 'three/tsl';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Joints, type Flight } from '../avatar';
import { load } from '../unpack';
import { gallop } from '../../cast/dazhboh/look';
import { rear as proud } from '../../cast/mokosha/ewe';
import { looming, rear } from '../../cast/veles/look';
import { dial } from './dials';

/**
 * The holy beasts of the gods as the first night saw them: larger than hills, and made of stars.
 * They are the same bodies the gods change into in a fight, only the coat is a piece of sky.
 */
type N = any;
const RAD = Math.PI / 180;
export type Beast = 'eagle' | 'bear' | 'horse' | 'ewe' | 'falcon';
interface Sky {
  file: string;
  tint: string;
  /** where it hangs behind the one it belongs to, and how large it is */ at: readonly [x: number, y: number, z: number];
  size: number;
  pose: (time: number) => Flight;
}
const flap = (time: number, rate: number, deep: number, fold = 0): Flight['bones'] => {
  const a = Math.sin(time * rate),
    b = Math.sin(time * rate - 0.9),
    c = Math.sin(time * rate - 1.6);
  return {
    wing1: [0, -20 * fold, a * deep + 8],
    wing2: [0, 24 * fold - 8 * Math.max(0, -b), b * deep * 0.65],
    wing3: [0, -22 * fold - 12 * Math.max(0, -b), c * deep * 0.7],
    tail1: [7 * a],
    leg: [-40],
  };
};
export const BEASTS_OF: Readonly<Record<Beast, Sky>> = {
  eagle: {
    file: 'perun-eagle',
    tint: '#8fb8ff',
    at: [-3.4, 7.2, -15],
    size: 6.4,
    pose: (t) => ({
      at: [0, 0.25 * Math.sin(t * 1.5)],
      pitch: 34,
      roll: -22,
      yaw: 58,
      bones: { ...flap(t, 1.9, 30), neck: [-18], head: [-22], jaw: [-20] },
    }),
  },
  bear: {
    file: 'veles-bear',
    tint: '#7ef0a0',
    at: [-4.8, -4, -15],
    size: 5.2,
    pose: (t) =>
      rear(
        1.02 + 0.03 * Math.sin(t * 1.1),
        {
          ...looming(t * 0.24),
          arm: [14 + 6 * Math.sin(t * 1.3), -14],
          fore: [44],
          paw: [-26],
          neck: [-52],
          head: [-46 + 3 * Math.sin(t * 1.3)],
          chest: [-8],
        },
        { x: 0, size: 1, yaw: 62, knee: 6 },
      ),
  },
  horse: {
    file: 'dazhboh-horse',
    tint: '#ffd27a',
    at: [-3.2, 2.1, -16],
    size: 4.4,
    pose: (t) => gallop(t * 0.62, { size: 1, yaw: 24, x: 0 }),
  },
  ewe: {
    file: 'mokosha-ewe',
    tint: '#ffb4d6',
    at: [-3.2, 0.4, -16],
    size: 5.4,
    pose: (t) => ({ ...proud(0, { size: 1, yaw: 34, time: t * 0.22, call: 0 }), at: [0, 0.02 * Math.sin(t * 1.4)] }),
  },
  falcon: {
    file: 'svaroh-falcon',
    tint: '#ff9a5a',
    at: [-3, 6.6, -14],
    size: 7.4,
    pose: (t) => ({
      at: [0, 0.2 * Math.sin(t * 1.7)],
      pitch: 22,
      roll: -26,
      yaw: 52,
      bones: { ...flap(t, 2.5, 26, 0.7), neck: [-12], head: [-16], jaw: [-16] },
    }),
  },
};
/** Two of them quarrel: the bear stands up, the eagle comes down on it. */
const FIGHT: Partial<Record<Beast, { at: readonly [number, number, number]; pose: (time: number) => Flight }>> = {
  eagle: {
    at: [-3.4, 8.2, -17],
    pose: (t) => ({
      at: [0.9 * Math.max(0, Math.sin(t * 1.25)) ** 2, -0.5 * Math.max(0, Math.sin(t * 1.25)) ** 2],
      pitch: -14 - 16 * Math.sin(t * 1.25),
      roll: -30,
      yaw: 30,
      bones: { ...flap(t, 3.1, 40), leg: [46], claw: [26], neck: [10], head: [8], jaw: [-28] },
    }),
  },
  bear: {
    at: [1.9, -3.8, -17],
    pose: (t) => {
      const s = Math.sin(t * 1.25 + 0.5);
      return rear(
        1.05,
        { armR: [130 - 60 * s, 8], armL: [24 + 20 * s, -10], fore: [26], paw: [-16], neck: [-54], head: [-46], jaw: [-22], beard: [8] },
        { x: 0, size: 1, yaw: 40, knee: 8 + 5 * s },
      );
    },
  },
};

function starry(tint: string, k: N, t: N) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.FrontSide }),
    q: N = positionGeometry,
    n: N = normalView,
    face: N = n.z.abs().clamp(0, 1),
    rim: N = face.oneMinus(),
    hue: N = uniform(new THREE.Color(tint)),
    dust: N = mx_fractal_noise_float(q.mul(vec3(1.7, 2.6, 2.6)).add(vec3(t.mul(0.05), 0, t.mul(0.03))), 3),
    cloud: N = smoothstep(-0.25, 0.65, dust),
    wink: N = sin(t.mul(2.3).add(mx_noise_float(q.mul(9)).mul(20)))
      .mul(0.4)
      .add(0.7),
    small: N = smoothstep(0.2, 0.05, mx_worley_noise_float(q.mul(15))),
    large: N = smoothstep(0.13, 0.02, mx_worley_noise_float(q.mul(5.2).add(3))),
    line: N = smoothstep(0.42, 0.9, rim),
    // it comes together out of drifting dust
    torn: N = mx_noise_float(q.mul(vec3(2.4, 3.4, 3.4)))
      .mul(0.5)
      .add(0.5),
    here: N = smoothstep(torn.mul(0.72), torn.mul(0.72).add(0.28), k);
  // drawn, too: the beast has eyes, a beak, a mane, and one should see them
  const drawn: N = n
      .dot(vec3(-0.42, 0.62, 0.66))
      .mul(0.5)
      .add(0.5),
    tone: N = smoothstep(0.38, 0.56, drawn)
      .mul(0.45)
      .add(smoothstep(0.7, 0.92, drawn).mul(0.55));
  m.colorNode = mix(vec3(0.004, 0.008, 0.035), hue.mul(0.1).add(vec3(0.01, 0.015, 0.05)), cloud.mul(0.8))
    .add(hue.mul(tone).mul(0.13))
    .add(hue.mul(line.mul(line)).mul(2.6))
    .add(
      mix(hue, vec3(1, 1, 1), 0.55)
        .mul(small)
        .mul(wink)
        .mul(1.5),
    )
    .add(vec3(1, 0.97, 0.9).mul(large).mul(wink).mul(4)) as N;
  m.opacityNode = here
    .mul(line.mul(0.5).add(0.8).add(large))
    .clamp(0, 1)
    .mul(smoothstep(0, 0.06, k));
  return m;
}

export class Constellation {
  readonly group = new THREE.Group();
  private constructor(
    private what: Beast,
    private joints: Joints,
  ) {
    this.group.visible = false;
  }
  static async create(what: Beast, t: N) {
    const { file, tint } = BEASTS_OF[what],
      model = clone((await load(`models/${file}.glb.gz`)).scene) as THREE.Group,
      s = new Constellation(what, new Joints(model)),
      k: N = what === 'bear' ? dial.beast.max(dial.rival) : dial.beast,
      coat = starry(tint, k, t),
      eyes = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false }),
      veil = new THREE.MeshBasicNodeMaterial({ colorWrite: false, fog: false });
    eyes.colorNode = (uniform(new THREE.Color(tint)) as N).mul(2.2).add(0.7);
    eyes.opacityNode = smoothstep(0.5, 1, k);
    veil.maskNode = k.greaterThan(0.02);
    const all: THREE.SkinnedMesh[] = [];
    model.traverse((o) => void ((o as THREE.SkinnedMesh).isSkinnedMesh && all.push(o as THREE.SkinnedMesh)));
    for (const m of all) {
      const name = (m.material as THREE.Material).name;
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = false;
      m.material = /iris|white|gem/.test(name) ? eyes : coat;
      m.renderOrder = 2;
      // first the shape without colour, so that no far side shines through the near one
      const shape = new THREE.SkinnedMesh(m.geometry, veil);
      shape.bind(m.skeleton, m.bindMatrix);
      shape.frustumCulled = false;
      shape.renderOrder = 1;
      m.parent!.add(shape);
    }
    s.group.add(model);
    return s;
  }
  /** `fight` = there are two of them in the sky. */
  update(time: number, on: boolean, fight: boolean) {
    this.group.visible = on;
    if (!on) return;
    const own = BEASTS_OF[this.what],
      { at, pose } = (fight && FIGHT[this.what]) || own,
      p = pose(time),
      z = own.size * (p.size ?? 1);
    this.group.position.set(at[0] + p.at[0] * z, at[1] + p.at[1] * z, at[2]);
    this.group.scale.setScalar(z);
    const back = fight && this.what === 'bear';
    this.group.rotation.set((p.roll ?? 0) * RAD, (back ? Math.PI : 0) - (p.yaw ?? 0) * RAD * (back ? -1 : 1), p.pitch * RAD, 'YZX');
    this.joints.bend(p);
  }
}
