import * as THREE from 'three/webgpu';
import type { Foe } from '../../quest';
import { INHALE } from '../../quest/serpent';
import { lighter } from '../light';
import { MM } from '../units';
import { Puppet, clamp, ease, near, type Paint } from './puppets';
import type { Parts } from './stuff';

/** The one under the bridge: three heads on three necks, and one opinion too many. Whoever is not on duty waits behind the rail. */

const SIZE = 1.3,
  /** metres from one ring of a neck to the next, and how many a neck has at most */ GAP = 0.56,
  RINGS = 24;
interface Pose {
  /** nose up, jaw open, light in the throat */ pitch: number;
  jaw: number;
  glow: number;
}
const P = (pitch: number, jaw: number, glow = 1): Pose => ({ pitch, jaw, glow });
const POSES: Record<string, Pose> = {
  sleep: P(0, 0, 0.3),
  wake: P(0.55, 0.85, 2.2),
  swap: P(0.3, 0.5, 1.6),
  drift: P(-0.12, 0.12),
  aim: P(-1.15, 0.75, 2),
  strike: P(-1.3, 0.95, 2.2),
  inhale: P(0.42, 0.7, 2.6),
  blaze: P(0, 0.95, 3.4),
  choke: P(-0.1, 0.5, 1.4),
  lift: P(-0.05, 0.3, 1.8),
  sweep: P(0.03, 0.62, 2.2),
  call: P(1.05, 0.9, 2.6),
  hail: P(1.05, 0.8, 2.4),
  rest: P(-0.04, 0.2, 0.5),
  kneel: P(-0.06, 0.12, 0.9),
};
interface Head {
  skull: THREE.Group;
  jaw: THREE.Object3D;
  rings: THREE.Object3D[];
  /** 0 = it waits, 1 = it is the one who speaks */ duty: number;
  now: Pose;
  yaw: number;
}
export class Worm extends Puppet {
  private heads: Head[];
  /** where the necks come out of the river */ private root = 0;
  private fresh = true;
  /** the mouth of the one who is awake, and which way it looks */
  readonly mouth = new THREE.Vector3();
  private key = this.part('key');
  constructor(p: Parts, paint: Paint) {
    super(p, paint, '#ff8a2c');
    const ring = lighter(p.get('worm_link')!, 1);
    this.heads = [0, 1, 2].map((i) => {
      const skull = new THREE.Group();
      this.body.add(skull);
      this.part('worm_head', [0, 0, 0], skull);
      this.part(`worm_crown${i}`, [0, 0, 0], skull);
      const jaw = this.part('worm_jaw', [-0.02, -0.05, 0], skull),
        rings = Array.from({ length: RINGS }, () => {
          const o = this.part('worm_link');
          o.geometry = ring;
          return o;
        });
      skull.scale.setScalar(SIZE);
      return { skull, jaw, rings, duty: 0, now: P(0, 0), yaw: 0 };
    });
  }
  protected reset() {
    this.fresh = true;
  }
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private c = new THREE.Vector3();
  private d = new THREE.Vector3();
  private p = new THREE.Vector3();
  private q = new THREE.Vector3();
  private tan = new THREE.Vector3();
  private up = new THREE.Vector3();
  private out = new THREE.Vector3();
  private m = new THREE.Matrix4();
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      hx = e.x * MM,
      hy = e.y * MM + 0.62,
      on = e.head ?? 0,
      asleep = s === 'sleep',
      done = s === 'kneel',
      // his field is level: where the chin lies when he is out of breath
      floor = this.floor;
    this.group.position.set(0, 0, 0);
    this.group.rotation.y = 0;
    if (this.fresh) {
      this.root = hx;
      for (const [i, h] of this.heads.entries()) h.duty = i === on ? 1 : 0;
      this.fresh = false;
    }
    // the body swims under the bridge after the head, but not as quickly
    const want = hx - e.face * 1.6;
    this.root += clamp(want - this.root, -7.5 * dt, 7.5 * dt);
    this.heads.forEach((h, i) => {
      const mine = i === on;
      h.duty = near(h.duty, mine ? 1 : 0, mine && s !== 'swap' ? 6 : 2.4, dt);
      const k = ease(clamp(h.duty)),
        slot = (i - on + 3) % 3 === 1 ? 1 : -1,
        beat = time * 0.9 + i * 2.1,
        // the third one snores until it is called; the others look on
        snore = !mine && i === 2 && !done && !asleep,
        ix = this.root + (mine ? 0 : slot * 4.3) + 0.35 * Math.sin(beat * 0.7),
        iy = asleep ? -7 : done ? floor + 0.55 : floor + (snore ? 1.15 : 2.7) + (snore ? 0.16 : 0.3) * Math.sin(beat),
        iz = done ? -2.7 : -4.6;
      const shake = s === 'blaze' ? 0.04 * Math.sin(t * 2.7) : s === 'choke' ? 0.13 * Math.max(0, Math.sin(t * 0.33)) : 0,
        x = ix + (hx - ix) * k,
        y = iy + (hy + shake - iy) * k,
        z = iz * (1 - k);
      const to = mine
          ? (POSES[s] ?? POSES.drift)
          : snore
            ? P(-0.34 + 0.07 * Math.sin(beat), 0.12 + 0.1 * Math.sin(beat), 0.25)
            : done
              ? P(-0.05, 0.05, 0.7)
              : P(-0.12 + 0.08 * Math.sin(beat), 0.05 + 0.12 * Math.max(0, Math.sin(beat * 3.1)), 0.9),
        fast = s === 'strike' || s === 'blaze' ? 24 : 8;
      h.now.pitch = near(h.now.pitch, to.pitch, fast, dt);
      h.now.jaw = near(
        h.now.jaw,
        to.jaw + (mine && s === 'choke' ? 0.4 * Math.sin(t * 0.66) : 0) + (mine && s === 'drift' ? 0.08 * Math.sin(time * 2) : 0),
        fast,
        dt,
      );
      h.yaw = near(h.yaw, e.face > 0 ? 0 : 1, 7, dt);
      h.skull.visible = y > -6.2;
      h.skull.position.set(x, y, z);
      // those behind the rail turn to whoever is looking at the screen
      h.skull.rotation.set(
        s === 'choke' && mine ? 0.2 * Math.sin(t * 0.33) : 0.05 * Math.sin(beat),
        -(0.24 + 0.4 * (1 - k)) + h.yaw * (Math.PI + 0.48 + 0.8 * (1 - k)),
        h.now.pitch,
        'YXZ',
      );
      // everybody speaks with a mouth of his own, those behind the rail too
      if (i === this.tongue) h.skull.rotation.z += 0.1 * this.lips.weight;
      h.jaw.rotation.z = -Math.max(h.now.jaw, i === this.tongue ? 0.75 * this.lips.open : 0);
      this.neck(h, x, y, z, this.root + (mine ? 0 : slot * 2.6), time, i);
      if (mine) h.skull.localToWorld(this.mouth.set(0.85, -0.05, 0));
    });
    this.k.glow.value = near(this.k.glow.value, (POSES[s] ?? POSES.drift).glow + (s === 'inhale' ? (t / INHALE) * 1.5 : 0), 8, dt);
    this.k.blow.value.set(-e.vx * 0.0016 - 0.05, 0.04 * Math.sin(time * 1.3), 0.05 * Math.sin(time * 1.1));
    // what he has been choking on all the time
    const free = done ? ease(clamp((t - 70) / 70)) : 0;
    this.key.visible = free > 0;
    if (free) {
      this.key.position.set(this.mouth.x - e.face * -0.35, this.mouth.y + 0.1 + 1.15 * free + 0.07 * Math.sin(time * 2), 0.5 * free);
      this.key.rotation.set(0, time * 1.4, 0);
      this.key.scale.setScalar(0.5 + 1.5 * free);
    }
  }
  /** Height of his field, metres; told by the country. */
  floor = 0;
  /** A bow from the skull down to the river, ring by ring. */
  private neck(h: Head, x: number, y: number, z: number, rx: number, time: number, i: number) {
    const { a, b, c, d, p, q, tan, up, out, m } = this,
      dir = h.yaw < 0.5 ? 1 : -1,
      low = this.floor - 8.6,
      tilt = Math.max(-1.1, Math.min(1.1, h.now.pitch));
    a.set(x - dir * 0.42 * Math.cos(tilt), y - 0.05 - 0.42 * Math.sin(tilt), z - 0.05);
    b.set(x - dir * (2.9 * Math.cos(tilt) + 0.6), Math.max(y - 2.9 * Math.sin(tilt) + 0.5, this.floor + 1.1), z - 1.7);
    c.set(rx - dir * 0.8, this.floor + 2.6 + 0.25 * Math.sin(time * 0.8 + i), -4.9);
    d.set(rx, low, -5.4);
    const at = (u: number, o: THREE.Vector3) => {
      const v = 1 - u;
      return o
        .set(0, 0, 0)
        .addScaledVector(a, v * v * v)
        .addScaledVector(b, 3 * v * v * u)
        .addScaledVector(c, 3 * v * u * u)
        .addScaledVector(d, u * u * u);
    };
    let long = 0,
      n = 0;
    at(0, p);
    const place = (o: THREE.Object3D) => {
      at(Math.min(1, this.u + 0.03), q);
      tan.subVectors(p, q).normalize();
      // the back looks up, and where the neck climbs, away from us
      up.set(0, 1 - Math.abs(tan.y), -0.12 - Math.abs(tan.y)).normalize();
      out.crossVectors(tan, up).normalize();
      up.crossVectors(out, tan);
      m.makeBasis(tan, up, out);
      o.quaternion.setFromRotationMatrix(m);
      o.position.copy(p);
      o.scale.setScalar(SIZE * (0.94 + 0.012 * n + 0.02 * Math.sin(time * 2.4 - n * 0.7)));
      o.visible = p.y > low + 2;
    };
    this.u = 0;
    place(h.rings[n++]);
    const last = new THREE.Vector3().copy(p);
    for (let k = 1; k <= 90 && n < RINGS; k++) {
      this.u = k / 90;
      at(this.u, p);
      long += p.distanceTo(last);
      last.copy(p);
      if (long < GAP) continue;
      long -= GAP;
      place(h.rings[n++]);
    }
    for (; n < RINGS; n++) h.rings[n].visible = false;
  }
  private u = 0;
}
