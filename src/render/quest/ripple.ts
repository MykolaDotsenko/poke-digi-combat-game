import * as THREE from 'three/webgpu';
import type { Foe } from '../../quest';
import { DRAW, EYE, GATHER, flung } from '../../quest/vyr';
import { MM } from '../units';
import { breaker, flowing, whirl } from './brine';
import { Puppet, clamp, ease, near, type Paint } from './puppets';
import type { Parts } from './stuff';

/** Vyrovii: an old man of water with boats in his beard. He holds two anchors, and when he is in a hurry he is only a wave. */

type N = any;
/** What the country knows and he does not. */
export interface Shore {
  /** seconds since he has knelt, or -1 */ freed: number;
  /** which end the story has had */ end: string;
}
const LINKS = 15,
  FIST = 1.27,
  X = new THREE.Vector3(1, 0, 0);
interface Hold {
  arm: THREE.Mesh;
  anchor: THREE.Mesh;
  links: THREE.Mesh[];
  side: 1 | -1;
  /** raised (0 = forward, 1.57 = up) and to the side */ up: number;
  out: number;
  /** how the anchor hangs from his fist */ swing: number;
}

export class Ripple extends Puppet {
  private man = new THREE.Group();
  private skirt: THREE.Mesh;
  private chest = new THREE.Group();
  private head = new THREE.Group();
  private beard: THREE.Mesh;
  private holds: Hold[];
  private wave: ReturnType<typeof breaker>;
  private pit: ReturnType<typeof whirl>;
  private size = 1.2;
  private fold = 1;
  private lean = 0;
  private nod = 0;
  private spin = 0;
  private high = 0;
  private fist = new THREE.Vector3();
  private d = new THREE.Vector3();
  constructor(
    p: Parts,
    paint: Paint,
    t: N,
    private readonly shore: Shore,
  ) {
    super(p, paint, '#9af0ff');
    flowing(this.mat, t);
    this.body.add(this.man);
    this.skirt = this.part('vyr_skirt', [0, 0, 0], this.man);
    this.man.add(this.chest);
    this.chest.position.y = 1.1;
    this.part('vyr_body', [0, -1.1, 0], this.chest);
    this.head.position.set(0.12, 1.14, 0);
    this.chest.add(this.head);
    this.part('vyr_head', [0, 0, 0], this.head);
    this.beard = this.part('vyr_beard', [0, 0, 0], this.head);
    this.holds = ([1, -1] as const).map((side) => {
      const arm = this.part('vyr_arm', [0, 0.92, -side * 0.6], this.chest);
      arm.scale.z = side;
      return {
        arm,
        side,
        anchor: this.part('anchor', [0, 0, 0], this.man),
        links: Array.from({ length: LINKS }, () => this.part('link', [0, 0, 0], this.man)),
        up: -0.8,
        out: 0.3,
        swing: 0,
      };
    });
    this.wave = breaker(t, 4.4, 9);
    this.pit = whirl(t);
    this.body.add(this.wave.mesh, this.pit.mesh);
  }
  protected reset() {
    this.fold = 0;
    this.lean = this.nod = this.spin = this.high = 0;
    this.wave.k.value = this.pit.k.value = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      { shore } = this,
      done = s === 'kneel';
    let fold = 1,
      lean = 0.04 * Math.sin(time * 1.1),
      nod = 0.05 * Math.sin(time * 0.9),
      high = 0.06 * Math.sin(time * 1.6),
      wave = 0,
      pit = 0,
      spin = 0,
      // idle he weighs both anchors, as others weigh their words
      right = [-0.62 + 0.06 * Math.sin(time * 1.6), 0.42],
      left = [-0.62 + 0.06 * Math.sin(time * 1.6 + 1), 0.42],
      swing = 0.12 * Math.sin(time * 1.9),
      soon = 9,
      far = 0,
      low = 0.62;
    if (s === 'sleep') {
      // he rocks somebody
      lean = 0.13 * Math.sin(time * 0.8);
      nod = -0.25;
    } else if (s === 'wake' || s === 'swap') {
      const u = Math.sin(Math.PI * clamp(t / 90));
      fold = s === 'wake' ? 0.5 + 0.5 * ease(clamp(t / 40)) : 1;
      right = [-0.62 + 1.7 * u, 0.42 + 0.6 * u];
      left = [-0.62 + 1.7 * u, 0.42 + 0.6 * u];
      high = 0.5 * u;
      nod = 0.3 * u;
      pit = 0.75 * u;
    } else if (s === 'aim') {
      // the anchor goes round over his head
      const u = ease(clamp(t / 14));
      right = [-0.62 + 2.1 * u, 0.2];
      swing = u * t * 0.34;
      lean = 0.2 * u;
    } else if (s === 'reap') {
      far = flung(t) * MM;
      right = [0.02, 0.05];
      lean = -0.3;
      low = t > 24 ? 1.1 : 0.5;
      soon = 30;
    } else if (s === 'call' || s === 'hail') {
      const u = ease(clamp(s === 'call' ? t / 28 : 1));
      right = [-0.62 + 2 * u + 0.12 * Math.sin(time * 7), 0.6];
      left = [-0.62 + 2 * u + 0.12 * Math.sin(time * 7 + 1), 0.6];
      nod = 0.4 * u;
      high = 0.25 * u;
    } else if (s === 'stride') {
      // he sinks into himself; the wave is what is left
      const u = ease(clamp((t - 14) / 26));
      fold = 1 - 0.95 * u;
      wave = u;
      soon = 14;
    } else if (s === 'sweep') {
      fold = 0.03;
      wave = 1;
      soon = 20;
    } else if (s === 'stomp') {
      const u = ease(clamp(t / 30)),
        v = ease(clamp((t - 42) / 9));
      high = 1.25 * u * (1 - v);
      right = left = [-0.62 + 2.3 * u - 2.4 * v, 0.35];
      lean = 0.25 * u - 0.55 * v;
      swing = 0.7 * u * (1 - v);
      soon = 16;
    } else if (s === 'strike') {
      right = left = [-0.72, 0.35];
      lean = -0.3;
    } else if (s === 'inhale') {
      const u = ease(clamp(t / 40));
      pit = u;
      spin = 7 * u;
      right = left = [0.1, 1.45 * u];
      high = 0.5 * u;
    } else if (s === 'blaze') {
      pit = clamp(1 - t / 26);
      right = left = [0.7, 1.2];
      high = 0.5 * (1 - clamp(t / 40));
    } else if (s === 'lift' || s === 'rise') {
      const u = s === 'lift' ? ease(clamp(t / GATHER)) : 1,
        v = s === 'rise' ? ease(clamp(t / 12)) : 0;
      right = left = [-0.62 + 2.2 * u - 1.6 * v, 0.7];
      high = 0.55 * u * (1 - 0.6 * v);
      nod = 0.35 * u - 0.5 * v;
      lean = 0.2 * u - 0.45 * v;
    } else if (s === 'choke') {
      // he covers his ears; it does not help, it comes from below
      right = left = [1.15, -0.5];
      lean = 0.06 * Math.sin(t * 0.5);
      nod = -0.32 + 0.08 * Math.sin(t * 0.31);
      high = -0.08;
    } else if (s === 'rest') {
      lean = -0.2;
      nod = -0.3;
      right = left = [-1.05, 0.25];
    } else if (s === 'reel') lean = 0.3 * Math.exp(-t * 0.07) * Math.cos(t * 0.3);
    else if (done) {
      const free = shore.freed >= 0 ? ease(clamp(shore.freed / 3)) : 0;
      fold = 0.84 + 0.02 * Math.sin(time * 1.2);
      lean = -0.16 * (1 - free);
      // afterwards he looks up, or hums and rocks, but nobody is on a chain any more
      nod = -0.42 + 0.55 * free * (shore.end === 'wake' ? 1 : 0.5) + 0.03 * Math.sin(time);
      if (shore.end === 'lull') lean += 0.08 * free * Math.sin(time * 0.8);
      right = left = [-1.12, 0.3];
    }
    const size = done ? 1.12 : [1.16, 1.3, 1.46][e.head ?? 0];
    this.size = near(this.size, size, 2.4, dt);
    this.fold = near(this.fold, fold, soon, dt);
    this.lean = near(this.lean, lean, soon, dt);
    this.nod = near(this.nod, nod, 7, dt);
    this.high = near(this.high, high, 9, dt);
    const { size: S, fold: f } = this;
    this.man.visible = f > 0.06;
    this.man.scale.set(S * (1.5 - 0.5 * f), S * Math.max(0.04, f), S * (1.5 - 0.5 * f));
    this.man.position.y = Math.max(-0.05, this.high);
    this.spin = spin ? this.spin + dt * spin : near(this.spin, Math.round(this.spin / 6.2832) * 6.2832, 7, dt);
    // half turned to whoever looks: he has a face worth looking at
    const show = s === 'reap' || s === 'aim' ? 0.18 : 0.55;
    this.man.rotation.set(0, this.spin - show * Math.cos(this.group.rotation.y), 0);
    this.skirt.rotation.y = -time * (1.1 + 4 * pit);
    this.skirt.scale.set(1 + 0.04 * Math.sin(time * 3), 1 + 0.05 * Math.sin(time * 2.3), 1 + 0.04 * Math.cos(time * 3));
    this.chest.rotation.z = this.lean;
    const { open, weight } = this.lips;
    this.head.rotation.set(0, 0.1 * Math.sin(time * 0.7), this.nod + 0.08 * weight - 0.05 * open);
    this.beard.rotation.z = -0.5 * this.nod - 0.6 * this.lean + 0.16 * open;
    this.beard.scale.y = 1 + 0.12 * open;
    this.k.blow.value.set(-0.14 - clamp(Math.abs(e.vx) / 80) * 0.3 * Math.sign(e.vx * e.face || 1), 0, 0.12 * Math.sin(time * 1.4));
    const pose = [right, left];
    this.holds.forEach((h, i) => this.hold(h, pose[i], i ? 0.12 * Math.sin(time * 1.7 + 1) : swing, i ? 0 : far, low, S, soon, dt, done));
    this.wave.k.value = near(this.wave.k.value, wave, 9, dt);
    const { mesh: w } = this.wave;
    w.visible = this.wave.k.value > 0.02;
    const tall = 0.5 + 1.15 * this.wave.k.value;
    w.scale.set(1.35, tall, 1.1);
    w.position.y = 0;
    this.pit.k.value = near(this.pit.k.value, pit, 8, dt);
    const { mesh: o } = this.pit,
      grown = s === 'inhale' ? 0.55 + 0.45 * clamp(t / DRAW) : s === 'blaze' ? 1 + 0.5 * clamp(t / 20) : 0.7;
    o.visible = this.pit.k.value > 0.02;
    o.scale.set(EYE * MM * grown, 1.9 * grown, EYE * MM * grown);
    this.k.glow.value = near(
      this.k.glow.value,
      s === 'sleep' ? 0.5 : ['aim', 'stomp', 'inhale', 'lift', 'call'].includes(s) ? 2.6 : done ? 0.9 : 1.3,
      6,
      dt,
    );
  }
  /** One arm, what it holds, and the chain between them. `far` = how many metres before him the anchor flies. */
  private hold(h: Hold, to: number[], swing: number, far: number, low: number, S: number, soon: number, dt: number, idle: boolean) {
    const { arm, anchor, links, side } = h;
    h.up = near(h.up, to[0], soon, dt);
    h.out = near(h.out, to[1], soon, dt);
    h.swing = far ? 0 : swing;
    arm.rotation.set(0, side * h.out, h.up, 'YXZ');
    this.chest.updateMatrix();
    arm.updateMatrix();
    this.fist.copy(X).multiplyScalar(FIST).applyMatrix4(arm.matrix).applyMatrix4(this.chest.matrix);
    const free = idle && this.shore.freed >= 0;
    anchor.visible = !idle;
    if (far) {
      // it flies straight along the ground, whatever he himself does
      const a = this.man.rotation.y,
        flat = this.d.set(far / S, (low - this.man.position.y) / S, 0);
      flat.set(flat.x * Math.cos(a), flat.y, flat.x * Math.sin(a));
      anchor.position.copy(flat);
      anchor.rotation.set(0, -a, Math.PI / 2, 'YXZ');
      anchor.scale.setScalar(1.25);
      const from = this.fist;
      links.forEach((o, i) => {
        const u = (i + 0.5) / LINKS,
          stretch = flat.distanceTo(from) / LINKS / 0.62;
        o.visible = true;
        o.position.lerpVectors(from, flat, u);
        o.position.y -= 0.22 * Math.sin(u * Math.PI);
        o.rotation.set((i % 2) * (Math.PI / 2), -a, 0, 'YXZ');
        o.scale.set(Math.max(0.45, stretch), 0.62, 0.62);
      });
      return;
    }
    anchor.position.copy(this.fist);
    anchor.rotation.set(0, side * 0.5, h.swing, 'YXZ');
    anchor.scale.setScalar(0.92);
    links.forEach((o, i) => {
      // two links stay round his wrist; when he is free there is nothing to hold
      o.visible = i < 2 && !free;
      o.position.copy(this.fist);
      o.position.y -= 0.05 + i * 0.12;
      o.rotation.set(0, i * 1.5, Math.PI / 2);
      o.scale.setScalar(0.4);
    });
  }
}
