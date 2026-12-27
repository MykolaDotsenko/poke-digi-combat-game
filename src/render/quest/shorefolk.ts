import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { Foe } from '../../quest';
import { LIT, OVER, STUCK } from '../../quest/shoal';
import { flowing } from './brine';
import { Puppet, clamp, ease, near, type Company, type Paint } from './puppets';
import type { Parts } from './stuff';
import { halo } from './works';

/** Who has stayed on the shore: a crab with a borrowed house, a bird that aims at a sea that is gone, a lamp of jelly, a wet one, an eel. */

type N = any;
/** Everything is in the jug except his opinion. */
class Crab extends Puppet {
  private house = new THREE.Group();
  private legs: { o: THREE.Mesh; s: number; i: number }[] = [];
  private claws: { o: THREE.Mesh; s: number }[] = [];
  private roll = 0;
  constructor(p: Parts, paint: Paint) {
    super(p, paint, '#ffb070');
    this.body.add(this.house);
    this.part('crab_body', [0, -0.42, 0], this.house);
    for (const s of [1, -1]) {
      for (let i = 0; i < 3; i++) {
        const o = this.part('crab_leg', [0.3 - i * 0.24, -0.02, -s * 0.24], this.house);
        o.scale.z = s;
        this.legs.push({ o, s, i });
      }
      const o = this.part('crab_claw', [0.44, 0.02, -s * 0.26], this.house);
      o.scale.set(0.95, 0.95, 0.95 * s);
      this.claws.push({ o, s });
    }
  }
  protected reset() {
    this.roll = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      over = s === 'rest' && !!e.n,
      walks = s === 'roam' || (s === 'strike' && t < 13);
    let high = 0.44,
      lean = 0,
      open = 0.15 + 0.08 * Math.sin(time * 2.4 + e.id),
      fore = 0,
      pace = walks ? time * 17 : 0;
    if (s === 'sleep') {
      // only the jug lies there
      high = 0.3;
      fore = -0.34;
      open = 0;
    } else if (s === 'wake') {
      const u = clamp(t / 34);
      high = 0.3 + 0.2 * ease(u) + 0.05 * Math.abs(Math.sin(t * 0.7));
      fore = -0.34 * (1 - ease(u));
    } else if (s === 'aim') {
      lean = 0.26 * ease(clamp(t / 16));
      open = 0.9;
      fore = -0.12;
    } else if (s === 'strike') {
      lean = -0.12;
      fore = 0.34 * clamp(t / 4) * clamp((24 - t) / 8);
      open = t < 8 ? 0.6 : 0;
    } else if (over) {
      // on his back he rows with all his legs
      high = 0.62;
      pace = time * 26;
      open = 0.5 + 0.4 * Math.sin(time * 13);
    } else if (s === 'reel' || s === 'dead') lean = 0.5 * Math.exp(-t * 0.06) * Math.cos(t * 0.3);
    const to = over ? Math.PI * (t > OVER - 14 ? clamp((OVER - t) / 14) : 1) : 0;
    this.roll = near(this.roll, to, 11, dt);
    this.house.rotation.set(this.roll + (over ? 0.18 * Math.sin(time * 9) : 0), 0, near(this.house.rotation.z, lean, 14, dt));
    this.house.position.y = near(this.house.position.y, high + (walks ? 0.05 * Math.abs(Math.sin(pace * 0.5)) : 0), 14, dt);
    this.body.scale.setScalar(1.12);
    // half turned, so that both eyes are seen
    this.body.rotation.y = -0.3 * Math.cos(this.group.rotation.y);
    for (const { o, s: side, i } of this.legs) {
      const step = Math.sin(pace + i * 2.1 + (side > 0 ? 0 : Math.PI));
      o.rotation.set(side * (0.12 * step - (s === 'sleep' ? 0.9 : 0)), side * (i - 1) * 0.42 + 0.2 * step, 0);
      o.visible = s !== 'sleep' || t < 4;
    }
    for (const { o, s: side } of this.claws) {
      o.position.x = 0.44 + fore;
      o.rotation.set(0, side * (0.2 + open * 0.5), 0.1 + open * 0.4 + 0.06 * Math.sin(time * 3 + side));
    }
    this.k.glow.value = 1;
  }
}

/** He has dived here all his life. Nobody has told him. */
class Diver extends Puppet {
  private trunk = this.part('diver_body');
  private wings = [1, -1].map((s) => {
    const o = this.part('diver_wing', [0.02, 0.07, -s * 0.13]);
    o.scale.z = s;
    return { o, s };
  });
  private beat = 0;
  private lean = 0;
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      dive = s === 'strike',
      stuck = s === 'rest',
      hang = s === 'aim';
    this.beat += dt * (hang ? 15 : stuck ? (t > 20 ? 19 : 6) : s === 'reel' ? 24 : 8);
    let lean = clamp(-Math.abs(e.vx) / 700, -0.25, 0) + 0.1,
      flap = Math.sin(this.beat) * 0.7 + 0.14,
      sweep = 0,
      high = 0.42;
    if (hang) lean = -1.05 * ease(clamp((t - 14) / 22));
    else if (dive) {
      lean = -1.5;
      flap = 1.25;
      sweep = 0.75;
    } else if (stuck) {
      // beak in the sand, feet in the air; he pulls
      const pull = t > 20 ? Math.abs(Math.sin(t * 0.21)) : 0;
      lean = -1.42 + 0.14 * Math.sin(t * 0.42) * (t > 20 ? 1 : 0);
      flap = 0.5 + 0.5 * Math.sin(this.beat);
      high = 0.98 + 0.12 * pull + 0.7 * clamp((t - STUCK + 9) / 9);
    } else if (s === 'flee') lean = t < 20 ? -1.3 : 1.1;
    else if (s === 'reel' || s === 'dead') lean = t * 0.22;
    this.lean = s === 'reel' || s === 'dead' ? lean : near(this.lean, lean, dive ? 30 : 10, dt);
    this.body.rotation.set(0, -0.3 * Math.cos(this.group.rotation.y) * (stuck || dive ? 1.6 : 1), this.lean);
    this.body.position.y = near(this.body.position.y, high, 12, dt);
    this.body.scale.setScalar(1.22);
    this.trunk.rotation.x = stuck ? 0.16 * Math.sin(t * 0.42) : 0;
    for (const { o, s: side } of this.wings) o.rotation.set(side * flap, side * sweep, 0);
    this.k.glow.value = near(this.k.glow.value, hang ? 3 : 1, 8, dt);
  }
}

/** While she shines she is a lamp; in between she is only wet. */
class Jelly extends Puppet {
  private bell = this.part('jelly_bell');
  private arms = this.part('jelly_arms');
  private light: N = uniform(0);
  private aura: THREE.Mesh;
  private lit = 0;
  constructor(p: Parts, paint: Paint) {
    super(p, paint, '#ff9af0');
    this.aura = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), halo('#ffa0f0', this.light));
    this.aura.position.y = 0.5;
    this.group.add(this.aura);
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e,
      on = s === 'blaze',
      puls = Math.sin(time * (on ? 7 : 2.6) + e.id);
    this.lit = near(
      this.lit,
      on ? 1 - 0.3 * clamp((t - LIT + 12) / 12) : s === 'aim' ? 0.45 + 0.4 * Math.sin(t * 1.3) : 0.06,
      on ? 16 : 7,
      dt,
    );
    this.k.glow.value = 0.35 + this.lit * 3.4;
    this.light.value = this.lit * 0.75;
    this.aura.visible = this.lit > 0.1;
    this.aura.rotation.y = -this.group.rotation.y;
    this.aura.position.z = -0.45 * Math.cos(this.group.rotation.y);
    // she swims in air as if nothing had happened
    this.bell.scale.set(1.12 - 0.09 * puls, 1.12 + 0.12 * puls, 1.12 - 0.09 * puls);
    this.arms.scale.set(1.1, 1.05 - 0.14 * puls, 1.1);
    this.arms.position.y = 0.06 + 0.04 * puls;
    this.k.blow.value.set(-0.2 - 0.1 * puls, 0, 0.1 * Math.sin(time * 1.3));
    const spin = s === 'reel' || s === 'dead' ? 0.6 * Math.exp(-t * 0.05) * Math.sin(t * 0.4) : 0.1 * Math.sin(time * 0.9 + e.id);
    this.body.rotation.set(0, -0.5 * Math.cos(this.group.rotation.y), spin);
    this.body.scale.setScalar(s === 'dead' ? 1 + 0.4 * clamp(t / 30) : 1.1);
  }
}

/** A puddle with eyes, or somebody in a straw hat: it depends on when one looks. */
class Wrack extends Puppet {
  private man = new THREE.Group();
  private arms: { o: THREE.Mesh; s: number }[];
  private pool: THREE.Mesh;
  private up = 0;
  constructor(p: Parts, paint: Paint, t: N) {
    super(p, paint, '#d8ffe0');
    flowing(this.mat, t, 1.6);
    this.body.add(this.man);
    this.part('wrack_body', [0, 0, 0], this.man);
    this.arms = [1, -1].map((s) => {
      const o = this.part('wrack_arm', [0.02, 0.86, -s * 0.28], this.man);
      o.scale.z = s;
      return { o, s };
    });
    this.pool = this.part('wrack_pool');
  }
  protected reset() {
    this.up = 0;
  }
  protected play(e: Foe, time: number, dt: number) {
    const { state: s, t } = e;
    let up = 1,
      lean = 0.05 * Math.sin(time * 1.9 + e.id),
      right = 0.1,
      left = 0.1,
      fast = 9;
    if (s === 'sleep' || s === 'roam') up = 0;
    else if (s === 'wake') {
      up = ease(clamp(t / 24));
      right = left = 1.6 * Math.sin(Math.PI * clamp(t / 30));
      fast = 22;
    } else if (s === 'sink') up = 1 - ease(clamp(t / 20));
    else if (s === 'aim') {
      const u = ease(clamp(t / 22));
      right = 2.5 * u;
      left = 0.5 * u;
      lean = 0.22 * u;
    } else if (s === 'strike') {
      // first one hand, then the other
      right = t < 16 ? 2.5 - 3 * ease(clamp(t / 6)) : 0.1;
      left = t < 14 ? 2.4 * clamp(t / 12) : 2.4 - 2.9 * ease(clamp((t - 16) / 7));
      lean = -0.2;
    } else if (s === 'rest') {
      lean = -0.14 + 0.05 * Math.sin(t * 0.25);
      right = left = -0.35;
    } else {
      lean = 0.45 * Math.exp(-t * 0.05) * Math.cos(t * 0.28);
      right = left = 1;
      if (s === 'dead') up = 1 - ease(clamp(t / 24));
    }
    this.up = near(this.up, up, fast, dt);
    const u = this.up,
      sway = 0.05 * Math.sin(time * 5 + e.id);
    this.man.visible = u > 0.05;
    this.man.scale.set((1.6 - 0.45 * u) * (1 - sway * 0.4), Math.max(0.04, 1.2 * u) * (1 + sway), (1.6 - 0.45 * u) * (1 - sway * 0.4));
    this.man.rotation.set(0, -0.35 * Math.cos(this.group.rotation.y), lean);
    this.arms[0].o.rotation.z = right + 0.12 * Math.sin(time * 3);
    this.arms[1].o.rotation.z = left + 0.12 * Math.sin(time * 3 + 1);
    this.pool.visible = u < 0.9;
    this.pool.scale.set(1.2 * (1 - 0.45 * u) + 0.06 * Math.sin(time * 4), 1.3, 1.2 * (1 - 0.45 * u) - 0.06 * Math.sin(time * 4));
    this.k.blow.value.set(-clamp(Math.abs(e.vx) / 60) * 0.3 * Math.sign(e.vx * e.face || 1), 0, 0.08 * Math.sin(time * 1.7));
    this.k.glow.value = near(this.k.glow.value, s === 'aim' ? 2.4 : 1, 8, dt);
  }
}

/** He is as long as the cleft is deep. */
const RINGS = 9;
class Eel extends Puppet {
  private head = this.part('eel_head');
  private rings = Array.from({ length: RINGS }, () => this.part('eel_ring'));
  protected play(e: Foe, time: number) {
    const { state: s, t } = e,
      out = s !== 'sleep' && s !== 'aim',
      // at the top he turns over and goes in head first
      down = s === 'dead' ? ease(clamp(t / 20)) : ease(clamp(-e.vy / 120)),
      wave = (i: number) => 0.13 * Math.sin(time * 9 - i * 0.8);
    this.group.visible = out;
    this.body.rotation.y = -0.35 * Math.cos(this.group.rotation.y);
    this.body.scale.setScalar(1.5);
    const arc = down * 2.5;
    this.head.position.set(0.1 + 0.42 * down, 0.45 - 0.2 * down, 0);
    this.head.rotation.z = 0.25 - arc;
    // the rest follows over the same hump
    this.rings.forEach((o, i) => {
      const d = 0.2 + i * 0.26,
        a = Math.max(0, 1 - d / 1.1) * down * 2;
      o.position.set(
        0.1 + wave(i) * (1 - down * 0.6) - 0.1 * down * i * 0.3 + 0.24 * down * Math.max(0, 1 - i * 0.4),
        0.45 - d + 0.36 * down * Math.exp(-i * 0.7),
        0,
      );
      o.rotation.z = -a + 0.3 * Math.cos(time * 9 - i * 0.8);
      o.scale.setScalar(1.06 - 0.05 * i);
    });
    this.k.glow.value = s === 'strike' ? 2 : 1;
  }
}

export const shorefolk = (p: Parts, paint: Paint, t: N): Company => ({
  crab: [0, 1].map(() => new Crab(p, paint)),
  diver: [0, 1].map(() => new Diver(p, paint, '#ff9a7a')),
  jelly: [0, 1].map(() => new Jelly(p, paint)),
  wrack: [0, 1].map(() => new Wrack(p, paint, t)),
  eel: [0, 1].map(() => new Eel(p, paint, '#ffd07a')),
});
