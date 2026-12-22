import * as THREE from 'three/webgpu';
import { float, normalLocal, normalView, positionLocal, step, uniform } from 'three/tsl';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import zivraUrl from '../assets/models/zivra.glb?inline';
import kordrakUrl from '../assets/models/kordrak.glb?inline';
import type { CharId, Fighter } from '../sim/types';
import { POSES, choose, type Joint, type Pose, type Rot } from './poses';

const RAD = Math.PI / 180;
const JOINTS: Joint[] = ['hips', 'spine', 'chest', 'head', 'jaw', 'armN', 'foreN', 'handN', 'armF', 'foreF', 'handF', 'legN', 'shinN', 'footN', 'legF', 'shinF', 'footF'];
const LIMB = /^(arm|fore|hand|leg|shin|foot)(N|F)$/;
export const MM = 1 / 1000;

/** Two flat tones: the core of the cel look. */
const ramp = new THREE.DataTexture(new Uint8Array([118, 118, 255, 255]), 4, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;
export const toon = (color: THREE.ColorRepresentation) => new THREE.MeshToonNodeMaterial({ color, gradientMap: ramp });

/** The models are embedded, so decode them without any network request. */
async function load(url: string) {
  const bin = atob(url.slice(url.indexOf(',') + 1)), buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return new GLTFLoader().parseAsync(buf.buffer, '');
}
const cache = new Map<CharId, Promise<{ scene: THREE.Group }>>();
const source = (c: CharId) => {
  if (!cache.has(c)) cache.set(c, load(c === 'zivra' ? zivraUrl : kordrakUrl));
  return cache.get(c)!;
};

interface Bone { b: THREE.Bone; rest: THREE.Quaternion; parent: THREE.Quaternion; inv: THREE.Quaternion }

export class Rig {
  readonly group = new THREE.Group();
  private body = new THREE.Group();
  private bones = new Map<string, Bone>();
  private cur = new Map<string, THREE.Vector3>();
  private flash = uniform(0);
  private tint = uniform(new THREE.Color('#ffffff'));
  private glow = uniform(0);
  private outline = uniform(.016);
  private squint = 0; private lift = 0; private restFoot = .12; private sway = 0; private yaw = 0; private lastX = 0; private jolt = 0;
  readonly hand = new THREE.Vector3(); readonly mouth = new THREE.Vector3(); readonly core = new THREE.Vector3(); readonly foot = new THREE.Vector3();

  private constructor(readonly char: CharId) { this.group.add(this.body); }

  static async create(char: CharId, alt: boolean) {
    const r = new Rig(char), src = (await source(char)).scene;
    const { clone } = await import('three/addons/utils/SkeletonUtils.js');
    const model = clone(src) as THREE.Group;
    r.body.add(model);
    model.updateMatrixWorld(true);
    const wq = new THREE.Quaternion();
    model.traverse((o) => {
      if (!(o as THREE.Bone).isBone) return;
      const parent = (o.parent as THREE.Object3D).getWorldQuaternion(wq).clone();
      r.bones.set(o.name, { b: o as THREE.Bone, rest: o.quaternion.clone(), parent, inv: parent.clone().invert() });
    });
    const meshes: THREE.SkinnedMesh[] = [];
    model.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh); });
    for (const m of meshes) {
      const std = m.material as THREE.MeshStandardMaterial, n = std.name, flat = /^(white|iris|dark|mouth)$/.test(n);
      const col = std.color.clone();
      if (alt && !flat && n !== 'light') col.offsetHSL(char === 'zivra' ? .36 : .42, 0, .03);
      const mat = flat ? new THREE.MeshBasicNodeMaterial({ color: col }) : toon(col);
      // Impact flash and surge glow are added on top of the cel shading.
      const base = n === 'accent' ? 1.6 : .35;
      (mat as THREE.MeshToonNodeMaterial).emissiveNode = powerGlow(r.flash, r.tint, r.glow, base, col);
      if (flat) (mat as THREE.MeshBasicNodeMaterial).colorNode = null;
      m.material = mat; m.castShadow = !flat; m.frustumCulled = false;
      if (n === 'iris' || n === 'mouth') continue;
      const ink = new THREE.MeshBasicNodeMaterial({ color: '#1b1230', side: THREE.BackSide });
      ink.positionNode = positionLocal.add(normalLocal.mul(r.outline));
      const line = new THREE.SkinnedMesh(m.geometry, ink);
      line.bind(m.skeleton, m.bindMatrix); line.frustumCulled = false;
      m.parent!.add(line);
      line.position.copy(m.position); line.quaternion.copy(m.quaternion); line.scale.copy(m.scale);
    }
    for (const j of JOINTS) r.cur.set(j, r.target(POSES[char].idle, j));
    return r;
  }

  private target(p: Pose, j: Joint): THREE.Vector3 {
    let v: Rot = p.j[j] ?? [0];
    const s = j.at(-1)!;
    if (j.startsWith('foot') && !p.j[j]) {
      // Keep soles level with the ground.
      const g = (k: string) => p.j[k as Joint]?.[0] ?? 0;
      v = [-(g('hips') + g('leg' + s) + g('shin' + s))];
    }
    return new THREE.Vector3(v[0], v[1] ?? 0, v[2] ?? 0);
  }

  private e = new THREE.Euler(); private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion();
  private rotate(name: string, z: number, x: number, y: number, fix = 0) {
    const b = this.bones.get(name);
    if (!b) return;
    this.q.setFromEuler(this.e.set(x * RAD, y * RAD, z * RAD, 'ZXY'));
    if (fix) this.q.multiply(this.q2.setFromEuler(this.e.set(fix * RAD, 0, 0)));
    b.b.quaternion.copy(b.inv).multiply(this.q).multiply(b.parent).multiply(b.rest);
  }

  /** `ticks` = simulation steps since the last call; poses move only when the fight does. */
  update(f: Fighter, ticks: number, time: number, element: THREE.Color, stopped: boolean) {
    const { pose, speed } = choose(f);
    const k = 1 - (1 - speed) ** ticks;
    const near = f.facing > 0 ? 'R' : 'L', far = f.facing > 0 ? 'L' : 'R', mir = f.facing;
    const calm = f.state === 'idle' || f.state === 'crouch' || f.state === 'guard' || f.state === 'win';
    const breath = calm ? Math.sin(time * (this.char === 'zivra' ? 5.4 : 3.4)) : 0;
    for (const j of JOINTS) {
      const c = this.cur.get(j)!;
      c.lerp(this.target(pose, j), k);
      let [z, x, y] = [c.x, c.y, c.z];
      if (breath) {
        if (j === 'chest') z += breath * 2.2; else if (j === 'spine') z -= breath * 1.4;
        else if (j.startsWith('arm')) z += breath * 3; else if (j === 'head') z -= breath * 1.2;
        else if (j.startsWith('leg')) z += breath * 1.6; else if (j.startsWith('shin')) z -= breath * 3.2; else if (j.startsWith('foot')) z += breath * 1.6;
      }
      const lm = LIMB.exec(j);
      if (lm) {
        const side = lm[2] === 'N' ? near : far, sg = side === 'R' ? 1 : -1;
        // Models rest with arms held out; bring them to the sides first.
        const fix = lm[1] === 'arm' ? sg * (this.char === 'zivra' ? 36 : 42) : 0;
        this.rotate(lm[1] + side, z, -sg * x, (lm[2] === 'N' ? 1 : -1) * mir * -y, fix);
      } else this.rotate(j, z, x * mir, -y * mir);
    }
    // Loose parts trail behind the motion.
    const dx = (f.x - this.lastX) * MM * f.facing; this.lastX = f.x;
    this.sway += ((Math.max(-1, Math.min(1, dx * 9)) + f.vy * .003) - this.sway) * Math.min(1, ticks * .16);
    const w = (o: number, a: number) => Math.sin(time * 3.6 + o) * a, s = this.sway, power = f.surge > 0 ? 1 : 0;
    // On its back the tail curls towards the feet instead of through the floor.
    this.curl += ((f.state === 'launched' || f.state === 'down' || f.state === 'ko' ? 1 : 0) - this.curl) * Math.min(1, ticks * .3);
    const c = this.curl;
    this.rotate('tail1', w(0, 6) + s * 14 + c * 62, 0, w(1, 12)); this.rotate('tail2', w(-.8, 8) + s * 16 + c * 24, 0, w(.2, 14)); this.rotate('tail3', w(-1.6, 10) + s * 16, 0, w(-.6, 14));
    this.rotate('crest', w(2, 3) + s * 12 - power * 16, 0, w(1.4, 3));
    const cape = this.char === 'zivra';
    this.rotate('cloth1', cape ? 30 - s * 34 + w(.4, 8) : -s * 26 + w(.4, 4), 0, cape ? w(0, 12) : 0);
    this.rotate('cloth2', cape ? 14 - s * 10 + w(-.7, 14) : -s * 18 + w(-.7, 6), 0, cape ? w(-1, 18) : 0);
    // Eyes: blink when calm, squeeze shut when hurt.
    const blink = calm && (time * .37 + (this.char === 'zivra' ? 0 : .4)) % 1 > .955 ? 1 : 0;
    this.squint += (Math.max(pose.squint ?? 0, blink) - this.squint) * Math.min(1, .5 * Math.max(1, ticks));
    const eyes = this.bones.get('eyes');
    if (eyes) { const v = 1 - .84 * this.squint; eyes.b.scale.set(1, v, 1); if (eyes.b.name && Math.abs(eyes.rest.x) > .5) eyes.b.scale.set(1, 1, v); }

    this.lift += ((pose.lift ?? 0) - this.lift) * k;
    this.yaw += ((f.facing > 0 ? -.42 : Math.PI + .42) - this.yaw) * (ticks > 0 ? Math.min(1, .3 * ticks) : 0);
    this.group.position.set(f.x * MM, 0, 0);
    this.body.rotation.y = this.yaw;
    this.body.position.set(0, 0, 0);
    // Victims shiver during the freeze that follows an impact.
    this.jolt = stopped && (f.state === 'hit' || f.state === 'launched' || f.state === 'blockstun') ? (Math.floor(time * 60) % 2 ? .035 : -.035) : 0;
    this.group.position.x += this.jolt;
    this.group.updateMatrixWorld(true);
    const low = Math.min(this.y('footL'), this.y('footR'));
    const lying = f.state === 'down' || f.state === 'ko' || f.state === 'launched';
    const drop = pose.free ? (lying ? this.y('hips') - (this.char === 'zivra' ? .26 : .4) - (f.y > 0 ? .5 : 0) : f.y > 0 ? 0 : low - this.restFoot) : low - this.restFoot;
    this.off += (drop - this.off) * (ticks > 0 ? Math.min(1, .55 * ticks) : 0);
    this.body.position.y = f.y * MM - this.off + this.lift;
    this.group.updateMatrixWorld(true);

    this.flash.value *= .72 ** Math.max(1, ticks);
    this.tint.value.copy(element);
    this.glow.value += ((power ? .55 + .25 * Math.sin(time * 14) : 0) - this.glow.value) * .2;
    this.at('hand' + near, this.hand); this.at('jaw', this.mouth); this.at('chest', this.core); this.at('foot' + near, this.foot);
  }
  private off = 0; private curl = 0;
  hitFlash(v: number) { this.flash.value = v; }
  /** Keep line weight steady while the camera zooms. */
  setOutline(v: number) { this.outline.value = v; }
  private y(n: string) { return this.bones.get(n)!.b.getWorldPosition(this.tmp).y; }
  private tmp = new THREE.Vector3();
  private at(n: string, out: THREE.Vector3) { this.bones.get(n)?.b.getWorldPosition(out); }
}

function powerGlow(flash: any, tint: any, glow: any, base: number, col: THREE.Color): any {
  const own = uniform(col);
  // Coloured rim light on the silhouette, plus a lift of the part's own colour.
  const rim = step(float(.5), float(1).sub(normalView.z.abs()));
  return tint.mul(glow).mul(rim.mul(.55).add(base * .03)).add(own.mul(glow).mul(base * .7)).add(flash);
}
