import * as THREE from 'three/webgpu';
import { atan, attribute, cross, float, fract, mix, mx_noise_float, positionGeometry, sin, smoothstep, uniform, vec3 } from 'three/tsl';
import type { N } from '../skin/parts';
import type { Boss } from '../../sim/giant';
import type { Fighter } from '../../sim/types';

/** What holds the giant from above: wires of the old net, and later the root of the Core itself with three rings around it. */

/** One rope between two points. The card bends it, so that moving it costs two vectors a frame. */
class Rope {
  readonly mesh: THREE.Mesh;
  readonly from = uniform(new THREE.Vector3());
  readonly to = uniform(new THREE.Vector3());
  /** how far it hangs out to the side */ readonly bend = uniform(new THREE.Vector3());
  /** how much light runs in it, and which way */ readonly live = uniform(0.3);
  constructor(time: N, r: number, lot: number, light: readonly [number, number, number], strands = 1) {
    const list: THREE.BufferGeometry[] = [];
    for (let i = 0; i < strands; i++) list.push(new THREE.CylinderGeometry(1, 1, 1, 8, 40, true).translate(0, 0.5, 0));
    const n = list[0].attributes.position.count,
      g = list[0].clone(),
      at = new Float32Array(n * 3 * strands),
      way = new Float32Array(n * 3 * strands),
      who = new Float32Array(n * strands),
      index: number[] = [];
    list.forEach((c, s) => {
      at.set(c.attributes.position.array, s * n * 3);
      way.set(c.attributes.normal.array, s * n * 3);
      who.fill(s / strands, s * n, (s + 1) * n);
      for (const k of c.index!.array) index.push(k + s * n);
      c.dispose();
    });
    g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(way, 3));
    g.setAttribute('strand', new THREE.BufferAttribute(who, 1));
    g.deleteAttribute('uv');
    g.setIndex(index);
    const m = new THREE.MeshStandardNodeMaterial(),
      p: N = positionGeometry,
      u: N = p.y,
      own: N = (attribute('strand', 'float') as N).mul(6.283),
      turn: N = own.add(u.mul(strands > 1 ? 9 : 0)),
      twist: N = strands > 1 ? vec3(turn.sin(), 0, turn.cos()).mul(r * 1.05) : vec3(0, 0, 0),
      sway: N = sin(
        (time as N)
          .mul(1.3)
          .add(lot * 7)
          .add(u.mul(4)),
      ).mul(0.03);
    // a rope may hang or fly level: its thickness lies across its own way
    const way3: N = (this.to as N).sub(this.from as N).normalize(),
      side: N = cross(way3, vec3(0, 0.001, 1)).normalize(),
      over: N = cross(side, way3);
    m.positionNode = mix(this.from as N, this.to as N, u)
      .add((this.bend as N).mul(sin(u.mul(3.1416))))
      .add(side.mul(p.x).add(over.mul(p.z)).mul(r))
      .add(side.mul(twist.x).add(over.mul(twist.z)))
      .add(vec3(sway, 0, sway.mul(0.6)).mul(u.mul(u.oneMinus()).mul(4)));
    const wind: N = sin(u.mul(190).add(p.x.mul(3)))
        .mul(0.5)
        .add(0.5),
      run: N = smoothstep(
        0.8,
        1,
        fract(
          u
            .mul(2.2)
            .add((time as N).mul(0.9))
            .add(lot)
            .add(own),
        ),
      ),
      grain: N = mx_noise_float(vec3(p.x.mul(3), u.mul(30), p.z.mul(3).add(own)));
    m.colorNode = mix(vec3(0.07, 0.045, 0.06), vec3(0.4, 0.19, 0.1), wind.mul(0.7).add(grain.mul(0.3)));
    m.emissiveNode = vec3(...light)
      .mul(run.mul(1.5).add(0.12).add(grain.mul(0.1)))
      .mul(this.live);
    m.roughness = 0.45;
    m.metalness = 0.5;
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.visible = false;
  }
}

/** Where each of the three wires comes out of the dark, metres beside its socket. */
const HIGH = [
  [1.5, -1.2],
  [-0.2, -2],
  [-1.7, -1.3],
] as const;
const AMBER = [1, 0.5, 0.12] as const,
  HONEY = [1, 0.72, 0.28] as const;

export class Tether {
  readonly group = new THREE.Group();
  private time = uniform(0);
  private wires = HIGH.map((_, i) => new Rope(this.time, 0.062, i * 0.37, AMBER));
  private whip = new Rope(this.time, 0.075, 0.6, AMBER);
  private root = new Rope(this.time, 0.13, 0.2, HONEY, 4);
  private rings: THREE.Mesh[] = [];
  private bright = uniform(0);
  private torn = [0, 0, 0];
  private low = 0;
  private beat = 0;
  private a = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private crown = new THREE.Vector3();
  private set = false;
  constructor() {
    const m = new THREE.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
      p: N = positionGeometry,
      round: N = atan(p.y, p.x).div(6.283).add(0.5),
      mark: N = smoothstep(0.1, 0.16, fract(round.mul(12))).mul(smoothstep(0.94, 0.88, fract(round.mul(12)))),
      go: N = sin(round.mul(6.283).sub((this.time as N).mul(2.2)))
        .mul(0.5)
        .add(0.5);
    m.colorNode = mix(vec3(1, 0.5, 0.1), vec3(1, 0.86, 0.5), go).mul(this.bright);
    m.opacityNode = mark.mul(0.6).add(0.25).mul(float(1));
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Mesh(new THREE.TorusGeometry(0.5 + i * 0.24, 0.026 - i * 0.005, 6, 72), m);
      o.frustumCulled = false;
      o.renderOrder = 4;
      this.rings.push(o);
      this.group.add(o);
    }
    this.group.add(...this.wires.map((w) => w.mesh), this.whip.mesh, this.root.mesh);
    this.calm();
  }
  calm() {
    this.torn.fill(0);
    this.low = this.beat = 0;
    this.set = false;
    for (const w of [...this.wires, this.whip, this.root]) w.mesh.visible = false;
    for (const r of this.rings) r.visible = false;
  }
  reveal(on: boolean) {
    for (const o of this.group.children) o.visible = on;
  }
  /** A knock runs through the rings. */
  strike(k: number) {
    this.beat = Math.max(this.beat, k);
  }
  /**
   * `sockets`: where the wires go in, `mouth`: what bites the root, `head`: the rings float above it;
   * `tip`: the end of the wire he lashes with, if he does; `hidden`: he is under the floor.
   */
  update(o: {
    f: Fighter;
    boss?: Boss;
    form: number;
    ticks: number;
    time: number;
    sockets: readonly THREE.Vector3[];
    mouth: THREE.Vector3;
    head: THREE.Vector3;
    tip: THREE.Vector3 | null;
    hidden: boolean;
  }) {
    const { f, boss, form, ticks, time, hidden } = o,
      at = f.state === 'attack' ? f.move : '',
      taut = at === 'current' ? Math.min(1, f.t / 30) : at === 'plug' ? Math.min(1, f.t / 50) : 0;
    this.time.value = time;
    this.beat *= 0.9 ** ticks;
    this.wires.forEach((w, i) => {
      // torn from the first to the last; a torn one whips up into the dark
      const holds = form === 1 && (boss ? i >= 3 - boss.cords : f.state !== 'ko');
      this.torn[i] = holds ? Math.max(0, this.torn[i] - 0.06 * ticks) : Math.min(1, this.torn[i] + 0.035 * ticks);
      const k = hidden ? 1 : this.torn[i];
      w.mesh.visible = form === 1 && k < 1;
      if (!w.mesh.visible) return;
      const s = o.sockets[i],
        [dx, dz] = HIGH[i];
      w.to.value.set(s.x + dx, 10, s.z + dz);
      w.from.value.copy(s);
      if (k) {
        w.from.value.lerp(w.to.value, k * k * 0.94);
        w.from.value.x += Math.sin(k * 14 + i) * 0.9 * k * (1 - k);
      }
      w.bend.value.set((i - 1) * 0.5 * (1 - taut), 0, -0.55 * (1 - taut)).addScalar(taut * Math.sin(time * 80 + i) * 0.018);
      w.live.value += ((taut ? 1.2 + taut * 1.4 : 0.55) - w.live.value) * 0.2;
    });
    this.whip.mesh.visible = !!o.tip && !hidden;
    if (o.tip) {
      this.whip.from.value.copy(o.sockets[0]);
      this.whip.to.value.copy(o.tip);
      this.a.copy(o.tip).sub(o.sockets[0]);
      // slack while it hangs behind him, taut as it lands
      const slack = Math.min(1, Math.max(0, 1 - (this.a.x * f.facing) / 3));
      this.whip.bend.value.set(-this.a.x * 0.1 * slack, 0.12 + 0.4 * slack, 0.15 + 0.2 * slack);
      this.whip.live.value = form === 2 ? 3 : 1.8;
    }
    // The root of the Core comes down to him, and light runs along it into his throat.
    const drinks = at === 'gnaw' && f.t < 164;
    this.low += ((drinks ? 1 : 0) - this.low) * (1 - 0.88 ** ticks);
    this.root.mesh.visible = form === 2 && this.low > 0.02;
    if (this.root.mesh.visible) {
      this.a.set(o.mouth.x - 0.5 * f.facing, 11, o.mouth.z - 1.2);
      this.root.to.value.copy(this.a);
      this.root.from.value.copy(this.a).lerp(o.mouth, this.low);
      this.root.bend.value.set(0.4 * f.facing, 0, -0.3);
      this.root.live.value = 0.8 + this.low * (f.t > 26 ? 1.6 + Math.sin(time * 9) * 0.5 : 0.3);
    }
    // Three rings, one for every knock.
    const shed = at === 'shed' ? Math.min(1, f.t / 84) : 0,
      on = form === 2 && f.state !== 'ko';
    this.aim.copy(o.head);
    this.aim.y += 1.15;
    this.aim.x -= f.facing * 0.55;
    if (!this.set) this.crown.copy(this.aim);
    this.set = true;
    this.crown.lerp(this.aim, 1 - 0.86 ** ticks);
    this.bright.value = 0.7 + this.beat * 1.6 + shed * 1.5;
    this.rings.forEach((r, i) => {
      r.visible = on && !hidden;
      r.position.copy(this.crown);
      r.position.y += Math.sin(time * 1.1 + i) * 0.05 + shed * 1.4 * i;
      r.scale.setScalar(1 + this.beat * 0.16 * (i + 1) + shed * shed * (1.6 + i));
      r.rotation.set(1.25 + Math.sin(time * 0.6 + i * 2) * 0.16, Math.cos(time * 0.5 + i) * 0.2, time * (0.5 - i * 0.32) * (1 + shed * 5));
    });
  }
  dispose() {
    for (const o of this.group.children as THREE.Mesh[]) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
    this.group.removeFromParent();
  }
}
