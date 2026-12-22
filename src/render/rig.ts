import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import zivraUrl from '../assets/models/zivra.glb.gz?inline';
import kordrakUrl from '../assets/models/kordrak.glb.gz?inline';
import zivra3Url from '../assets/models/zivra3.glb.gz?inline';
import kordrak3Url from '../assets/models/kordrak3.glb.gz?inline';
import type { CharId, Fighter } from '../sim/types';
import { Halo } from './halo';
import { contour, hide, surface } from './skin';
import { POSES, choose, type Joint, type Pose, type Rot } from './poses';

const RAD = Math.PI / 180;
const JOINTS: Joint[] = ['hips', 'spine', 'chest', 'head', 'jaw', 'armN', 'foreN', 'handN', 'armF', 'foreF', 'handF', 'legN', 'shinN', 'footN', 'legF', 'shinF', 'footF'];
/** Joints further down a chain answer later, so every move ripples from the hips outwards. */
const DRAG: Partial<Record<Joint, number>> = { hips: 1.12, spine: 1.05, chest: 1, head: .8, armN: .96, armF: .96, foreN: .86, foreF: .86 };
const LIMB = /^(arm|fore|hand|leg|shin|foot)(N|F)$/;
export const MM = 1 / 1000;

/** The models are embedded, so decode them without any network request. */
export async function load(url: string) {
  const bin = atob(url.slice(url.indexOf(',') + 1)); let buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const loader = new GLTFLoader();
  // Decode textures through <img>: hosts with a strict security policy refuse fetch(), even for blobs.
  loader.register((parser) => { (parser as unknown as { textureLoader: THREE.Loader }).textureLoader = new THREE.TextureLoader(loader.manager); return { name: 'img-textures' }; });
  return loader.parseAsync(buf.buffer, '');
}
/** Sculpts by evolution form: the fighter itself, nanotech, divine. */
const SCULPT: Record<CharId, string[]> = { zivra: [zivraUrl, zivra3Url, zivra3Url], kordrak: [kordrakUrl, kordrak3Url, kordrak3Url] };
const cache = new Map<string, Promise<{ scene: THREE.Group }>>();
const source = (url: string) => {
  if (!cache.has(url)) cache.set(url, load(url));
  return cache.get(url)!;
};
/** Ticks until the old body has turned to light, and until the new one has fully formed. */
const MELT = 20, FORM = 52;

const kicks = (p: Pose) => p.j.footN !== undefined || p.j.footF !== undefined;

interface Body { model: THREE.Group; bones: Map<string, Bone>; restFoot: number }
interface Bone { b: THREE.Bone; rest: THREE.Quaternion; parent: THREE.Quaternion; inv: THREE.Quaternion }

export class Rig {
  readonly group = new THREE.Group();
  private body = new THREE.Group();
  private bodies: Body[] = []; private bones = new Map<string, Bone>(); private halo: Halo; private worn = 0; private goal = 0; private morph = -1;
  /** Band of pure light between these two heights hides the change of body. */
  private veil = uniform(new THREE.Vector2(0, 0)); private divine = uniform(0);
  private cur = new Map<string, THREE.Vector3>(); private vel = new Map<string, THREE.Vector3>();
  private plant = { L: 1, R: 1 }; private gait = 0; private stride = 0; private push = 0; private pushV = 0;
  private flash = uniform(0);
  private tint = uniform(new THREE.Color('#ffffff'));
  private glow = uniform(0);
  private clock = uniform(0);
  /** Contour width in metres. */
  private line = uniform(.007);
  private squint = 0; private lift = 0; private restFoot = .12; private sway = 0; private yaw = 0; private lastX = 0; private jolt = 0;
  readonly hand = new THREE.Vector3(); readonly mouth = new THREE.Vector3(); readonly core = new THREE.Vector3(); readonly foot = new THREE.Vector3();

  private constructor(readonly char: CharId) { this.halo = new Halo(char); this.group.add(this.body, this.halo.group); }

  static async create(char: CharId, alt: boolean) {
    const r = new Rig(char); r.line.value = char === 'zivra' ? .0042 : .007;   // fur tufts need a finer pen
    for (let form = 0; form < 3; form++) r.bodies.push(await r.dress(form, alt));
    r.wear(0);
    for (const j of JOINTS) { r.cur.set(j, r.target(POSES[char].idle, j)); r.vel.set(j, new THREE.Vector3()); }
    return r;
  }
  private wear(form: number) {
    const b = this.bodies[form]; this.worn = form; this.bones = b.bones; this.restFoot = b.restFoot; this.divine.value = form === 2 ? 1 : 0;
    for (const o of this.bodies) o.model.visible = o.model === b.model;
  }
  private async dress(form: number, alt: boolean): Promise<Body> {
    const url = SCULPT[this.char][form], twin = SCULPT[this.char].indexOf(url);
    if (twin < form) return this.bodies[twin];
    const r = this, { char } = r, bones = new Map<string, Bone>(), src = (await source(url)).scene;
    const { clone } = await import('three/addons/utils/SkeletonUtils.js');
    const model = clone(src) as THREE.Group;
    r.body.add(model);
    model.updateMatrixWorld(true);
    const wq = new THREE.Quaternion();
    model.traverse((o) => {
      if (!(o as THREE.Bone).isBone) return;
      const parent = (o.parent as THREE.Object3D).getWorldQuaternion(wq).clone();
      bones.set(o.name, { b: o as THREE.Bone, rest: o.quaternion.clone(), parent, inv: parent.clone().invert() });
    });
    const meshes: THREE.SkinnedMesh[] = [];
    model.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh); });
    const pw = { flash: r.flash, tint: r.tint, glow: r.glow, time: r.clock, line: r.line, veil: r.veil, divine: r.divine };
    for (const m of meshes) {
      const std = m.material as THREE.MeshStandardMaterial, n = std.name, c = std.color.clone();
      if (alt && /^(main|cloth|trim|accent)$/.test(n)) c.offsetHSL(char === 'zivra' ? .42 : .5, 0, .01);
      m.geometry.computeBoundingBox();
      const coat = n === 'skin';
      m.material = coat ? hide(char, std, pw, alt, form) : surface(char, n, c, pw, m.geometry.boundingBox!); m.castShadow = n !== 'white'; m.frustumCulled = false;
      if (/^(white|iris|mouth|tongue|teeth|dark|line|nose|gem)$/.test(n)) continue;
      const line = new THREE.SkinnedMesh(m.geometry, contour(coat ? new THREE.Color(char === 'zivra' ? '#4a2a9a' : '#0c5a66') : c, pw));
      line.bind(m.skeleton, m.bindMatrix); line.frustumCulled = false; m.parent!.add(line);
      line.position.copy(m.position); line.quaternion.copy(m.quaternion); line.scale.copy(m.scale);
    }
    return { model, bones, restFoot: bones.get('footL')!.b.getWorldPosition(new THREE.Vector3()).y };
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

  private d = new THREE.Vector3(); private e = new THREE.Euler(); private q = new THREE.Quaternion();
  private rotate(name: string, z: number, x: number, y: number) {
    const b = this.bones.get(name);
    if (!b) return;
    this.q.setFromEuler(this.e.set(x * RAD, y * RAD, z * RAD, 'ZXY'));
    b.b.quaternion.copy(b.inv).multiply(this.q).multiply(b.parent).multiply(b.rest);
  }

  /** `ticks` = simulation steps since the last call; poses move only when the fight does. */
  update(f: Fighter, ticks: number, time: number, element: THREE.Color, stopped: boolean) {
    const { pose, speed } = choose(f);
    this.evolve(f.form, ticks);
    const k = 1 - (1 - speed) ** ticks;
    const near = f.facing > 0 ? 'R' : 'L', far = f.facing > 0 ? 'L' : 'R', mir = f.facing;
    const calm = f.state === 'idle' || f.state === 'crouch' || f.state === 'guard' || f.state === 'win';
    const breath = calm ? Math.sin(time * (this.char === 'zivra' ? 5.4 : 3.4)) : 0;
    for (const j of JOINTS) {
      const c = this.cur.get(j)!, v = this.vel.get(j)!, goal = this.target(pose, j);
      if (speed > .6) { const was = c.clone(); c.lerp(goal, k); if (ticks) v.copy(c).sub(was).multiplyScalar(.4 / ticks); }
      else for (let i = 0; i < Math.min(ticks, 6); i++) {
        // A spring with a touch of overshoot reads as weight.
        const o = Math.min(.62, speed * 1.25 * (DRAG[j] ?? 1));
        v.addScaledVector(this.d.copy(goal).sub(c), o * o).multiplyScalar(1 - Math.min(.92, 1.36 * o)); c.add(v);
      }
      let [z, x, y] = [c.x, c.y, c.z];
      // Wrists trail behind the forearm.
      if (j.startsWith('hand')) z -= Math.max(-34, Math.min(34, this.vel.get('fore' + j.at(-1))!.x * 1.5 + this.vel.get('arm' + j.at(-1))!.x * 1.1));
      if (breath) {
        if (j === 'chest') z += breath * 2.2; else if (j === 'spine') z -= breath * 1.4;
        else if (j.startsWith('arm')) z += breath * 3; else if (j === 'head') z -= breath * 1.2;
        else if (j.startsWith('leg')) z += breath * 1.6; else if (j.startsWith('shin')) z -= breath * 3.2; else if (j.startsWith('foot')) z += breath * 1.6;
      }
      const lm = LIMB.exec(j);
      if (lm) {
        const side = lm[2] === 'N' ? near : far, sg = side === 'R' ? 1 : -1;
        this.rotate(lm[1] + side, z, -sg * x, (lm[2] === 'N' ? 1 : -1) * mir * -y);
      } else this.rotate(j, z, x * mir, -y * mir);
    }
    // Loose parts trail behind the motion.
    const dx = (f.x - this.lastX) * MM * f.facing; this.lastX = f.x;
    this.sway += ((Math.max(-1, Math.min(1, dx * 9)) + f.vy * .003) - this.sway) * Math.min(1, ticks * .16);
    const w = (o: number, a: number) => Math.sin(time * 3.6 + o) * a, s = this.sway, power = f.surge > 0 ? 1 : 0;
    // On its back the tail curls towards the feet instead of through the floor.
    this.curl += ((f.state === 'launched' || f.state === 'down' || f.state === 'ko' ? 1 : 0) - this.curl) * Math.min(1, ticks * .3);
    const c = this.curl;
    // A heavy tail slides over the floor, never through it.
    const tip = this.bones.get('tail3')!.b.getWorldPosition(this.tmp).y;
    if (ticks) this.tailUp = Math.max(0, Math.min(40, this.tailUp + Math.max(-1.2, (.3 - tip) * 26) * (c > .2 ? -1 : 1)));
    const u = this.tailUp;
    this.rotate('tail1', w(0, 6) - s * 10 + c * 62 - u, 0, w(1, 12)); this.rotate('tail2', w(-.8, 8) - s * 12 + c * 24 - u * .5, 0, w(.2, 14)); this.rotate('tail3', w(-1.6, 10) - s * 14 - u * .3, 0, w(-.6, 14));
    this.rotate('crest', w(2, 3) + s * 12 - power * 16, 0, w(1.4, 3));
    // Awakening: crystals burst out with a little overshoot, then hum.
    this.wakeV += ((power - this.wake) * .16 - this.wakeV * .3) * Math.min(2, ticks); this.wake = Math.max(0, this.wake + this.wakeV * Math.min(2, ticks));
    const grow = Math.max(.001, Math.min(this.wake, 1.2) * (1 + Math.sin(time * 9) * .015));
    this.rotate('wake1', w(.5, 2) + s * 6, 0, 0); this.rotate('wake2', 0, 0, 0);
    for (const n of ['wake1', 'wake2']) this.bones.get(n)?.b.scale.setScalar(grow);
    const cape = this.char === 'zivra';
    this.rotate('cloth1', cape ? -8 - s * 44 + w(.4, 9) : -s * 26 + w(.4, 4), 0, cape ? w(0, 12) : 0);
    this.rotate('cloth2', cape ? -4 - s * 22 + w(-.7, 14) : -s * 18 + w(-.7, 6), 0, cape ? w(-1, 18) : 0);
    // Eyes: blink when calm, squeeze shut when hurt.
    const blink = calm && (time * .37 + (this.char === 'zivra' ? 0 : .4)) % 1 > .955 ? 1 : 0;
    this.squint += (Math.max(pose.squint ?? 0, blink) - this.squint) * Math.min(1, .5 * Math.max(1, ticks));
    const eyes = this.bones.get('eyes');
    if (eyes) { const v = 1 - .84 * this.squint; eyes.b.scale.set(1, v, 1); if (eyes.b.name && Math.abs(eyes.rest.x) > .5) eyes.b.scale.set(1, 1, v); }

    this.lift += ((pose.lift ?? 0) - this.lift) * k;
    this.yaw += ((f.facing > 0 ? -.42 : Math.PI + .42) - this.yaw) * (ticks > 0 ? Math.min(1, .3 * ticks) : 0);
    this.group.position.set(f.x * MM, 0, 0);
    this.body.rotation.y = this.yaw;
    this.body.position.set(0, 0, 0); this.body.scale.setScalar(1 + Math.min(1.1, this.wake) * .08);
    // Victims shiver during the freeze that follows an impact.
    this.jolt = stopped && (f.state === 'hit' || f.state === 'launched' || f.state === 'blockstun') ? (Math.floor(time * 60) % 2 ? .035 : -.035) : 0;
    this.group.position.x += this.jolt;
    this.pushV += ((pose.push ?? 0) - this.push) * .2 * Math.min(2, ticks); this.pushV *= .56; this.push += this.pushV * Math.min(2, ticks);
    this.group.position.x += this.push * f.facing;
    this.group.updateMatrixWorld(true);
    const yL = this.y('footL'), yR = this.y('footR'), low = Math.min(yL, yR), high = Math.max(yL, yR);
    const lying = f.state === 'down' || f.state === 'ko' || f.state === 'launched';
    const walking = f.state === 'walk' || f.state === 'back';
    this.stride += ((walking ? 1 : 0) - this.stride) * (1 - .8 ** ticks);
    this.gait += dx * 2.9;
    for (const s of ['L', 'R'] as const) {
      const n = s === near ? 'N' : 'F', kick = pose.j[`foot${n}`] !== undefined || pose.up === n;
      this.plant[s] += ((pose.free || f.y > 0 || lying || kick ? 0 : 1) - this.plant[s]) * (1 - .55 ** ticks);
    }
    const both = Math.min(this.plant.L, this.plant.R), bob = calm ? Math.sin(time * (this.char === 'zivra' ? 5.4 : 3.4) + .6) * .016 : 0;
    const dip = this.stride * (.04 + .025 * Math.cos(this.gait * 2));
    const stand = pose.up || kicks(pose) ? (this.plant.L > this.plant.R ? yL : yR) : low + (high - low) * .42 * both;
    const drop = pose.free ? (lying ? this.y('hips') - (this.char === 'zivra' ? .3 : .42) - (f.y > 0 ? .5 : 0) : f.y > 0 ? 0 : low - this.restFoot) : stand - this.restFoot + dip + bob;
    this.off += (drop - this.off) * (ticks > 0 ? Math.min(1, .55 * ticks) : 0);
    this.body.position.y = f.y * MM - this.off + this.lift;
    this.group.updateMatrixWorld(true);
    for (const s of ['L', 'R'] as const) if (this.plant[s] > .02) this.stepOn(s, this.plant[s], s === near ? 0 : Math.PI);
    this.group.updateMatrixWorld(true);

    this.flash.value *= .72 ** Math.max(1, ticks);
    this.tint.value.copy(element); this.clock.value = time;
    this.glow.value += ((power ? .75 + .25 * Math.sin(time * 14) : f.state === 'taunt' ? .5 : 0) - this.glow.value) * .2;
    this.halo.update(this.worn === 2 ? (this.morph < 0 ? 1 : Math.max(0, Math.min(1, (this.morph - MELT) / 30))) : 0, this.bones.get('chest')!.b, this.group, f.facing, time, lying);
    this.at('hand' + near, this.hand); this.at('jaw', this.mouth); this.at('chest', this.core); this.at('foot' + near, this.foot);
  }
  /** The body melts into light from the ground up, and the next one is built the same way. */
  private evolve(form: number, ticks: number) {
    if (form !== this.goal) { this.goal = form; this.morph = 0; }
    if (this.morph < 0) return;
    this.morph += ticks;
    if (this.morph >= MELT && this.worn !== this.goal) this.wear(this.goal);
    const up = (a: number, b: number) => { const t = Math.max(0, Math.min(1, (this.morph - a) / (b - a))); return t * 3.4; };
    this.veil.value.set(up(MELT + 3, FORM), up(0, MELT - 2));
    if (this.morph > FORM) { this.morph = -1; this.veil.value.set(0, 0); }
  }
  /** Shows a form at once: the bestiary keeps one figure per stage. */
  show(form: 0 | 1 | 2) { this.goal = form; this.morph = -1; this.veil.value.set(0, 0); this.wear(form); }
  /** Two-bone solve in the fight plane: the sole meets the floor and the knee takes up the slack. */
  private stepOn(s: 'L' | 'R', weight: number, phase: number) {
    const local = (n: string, o: THREE.Vector3) => this.body.worldToLocal(this.bones.get(n + s)!.b.getWorldPosition(o));
    const H = local('leg', this.h), K = local('shin', this.k), A = local('foot', this.a);
    const l1 = Math.hypot(K.x - H.x, K.y - H.y), l2 = Math.hypot(A.x - K.x, A.y - K.y), w = this.stride, g = this.gait + phase;
    const span = this.char === 'zivra' ? .34 : .3;
    let tx = A.x + (H.x + .02 + Math.cos(g) * span - A.x) * w;
    const ty = (this.restFoot + Math.max(0, -Math.sin(g)) * .2 * w - this.body.position.y) / this.body.scale.y;
    const max = (l1 + l2) * .995, dy = ty - H.y, reach = Math.sqrt(Math.max(.01, max * max - dy * dy));
    tx = Math.max(H.x - reach, Math.min(H.x + reach, tx));
    const dist = Math.max(Math.abs(l1 - l2) + .02, Math.min(max, Math.hypot(tx - H.x, dy)));
    const thigh = Math.atan2(dy, tx - H.x) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))));
    const kx = H.x + Math.cos(thigh) * l1, ky = H.y + Math.sin(thigh) * l1, turn = (v: number) => Math.atan2(Math.sin(v), Math.cos(v)) * weight;
    const a = turn(thigh - Math.atan2(K.y - H.y, K.x - H.x)), b = turn(Math.atan2(ty - ky, tx - kx) - Math.atan2(A.y - K.y, A.x - K.x));
    this.spin('leg' + s, a); this.spin('shin' + s, b - a);
    // The heel lifts as the leg swings through.
    this.spin('foot' + s, -b - Math.max(0, -Math.sin(g + .5)) * .5 * w);
  }
  private h = new THREE.Vector3(); private k = new THREE.Vector3(); private a = new THREE.Vector3(); private side = new THREE.Vector3(); private pq = new THREE.Quaternion(); private sq = new THREE.Quaternion();
  /** Turn a bone about the axis that points at the camera side of the body. */
  private spin(name: string, by: number) {
    const b = this.bones.get(name)!.b;
    this.side.set(0, 0, 1).applyQuaternion(this.body.getWorldQuaternion(this.sq));
    b.parent!.getWorldQuaternion(this.pq).invert();
    b.quaternion.premultiply(this.sq.setFromAxisAngle(this.side.applyQuaternion(this.pq), by)); b.updateMatrixWorld(true);
  }
  private tailUp = 0; private off = 0; private curl = 0; private wake = 0; private wakeV = 0;
  hitFlash(v: number) { this.flash.value = v; }
  private y(n: string) { return this.bones.get(n)!.b.getWorldPosition(this.tmp).y; }
  private tmp = new THREE.Vector3();
  private at(n: string, out: THREE.Vector3) { this.bones.get(n)?.b.getWorldPosition(out); }
}
