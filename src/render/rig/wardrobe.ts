import { Coat, cover } from '../skin/matter';
import * as THREE from 'three/webgpu';
import { Skeleton, type Bone } from './skeleton';
import { Halo } from '../halo';
import { Wings } from '../wings';
import { Avatar } from '../avatar';
import { uniform } from 'three/tsl';
import { forge } from '../regalia';
import { contour, gilded, jewel } from '../skin/regalia';
import { features } from '../skin/features';
import { hide } from '../skin/hide';
import { layered, pelt } from '../skin/pelt';
import { plume } from '../skin/plume';
import { robe } from '../skin/robe';
import { mane, undercoat } from '../skin/mane';
import { nap, velvet } from '../skin/velvet';
import { type Power } from '../skin/parts';
import { lidsOf } from '../skin/lids';
import { Face } from '../face';
import { bits, joined, lighter, shade, type Detail } from '../light';
import { sculpt, source, surfaceMap } from '../sculpt';
import { JOINTS } from '../motion';
import { ASCEND, BREAK } from '../../sim/constants';
import { CAST } from '../../sim/types';

/** Ticks until the old body has turned to light, and until the new one has fully formed. */
export const MELT = 20,
  FORM = 52,
  /** in the ascension */ MOLT = 38;

interface Body {
  model: THREE.Group;
  /** a coat of real hair, drawn in layers */ hair?: { m: THREE.SkinnedMesh; g: THREE.BufferGeometry[] };
  /** big parts with their lighter versions */ parts: { m: THREE.SkinnedMesh; g: THREE.BufferGeometry[] }[];
  bones: Map<string, Bone>;
  restFoot: number;
  /** thigh plus shin */ leg: number;
  /** height of the hip joint at rest */ hip: number;
  /** from the joint of the head to the middle between the eyes */ brow: THREE.Vector3;
  /** turns every resting limb straight down, so captured motion fits any build */ fit: THREE.Quaternion[];
}

/** What the beast wears: its bodies for every stage, regalia, halo, wings, and the change from one to another. */
export class Wardrobe extends Skeleton {
  protected regalia: THREE.Object3D[] = [];
  protected bodies: Body[] = [];
  protected halo = new Halo(this.char);
  protected wings!: Wings;
  /** The other body of a god, and whether it is worn right now. */
  protected guise?: Avatar;
  protected worn = 0;
  protected goal = 0;
  echo = false;
  readonly face = new Face(CAST.indexOf(this.char) * 0.41 + 0.13, this.look.face.temper);
  protected morph = -1;
  /** Band of pure light between these two heights hides the change of body. */
  protected veil = uniform(new THREE.Vector2(0, 0));
  protected divine = uniform(0);
  protected ghost = uniform(0);
  protected gone = uniform(-1);
  protected flash = uniform(0);
  protected tint = uniform(new THREE.Color('#ffffff'));
  protected glow = uniform(0);
  protected clock = uniform(0);
  /** Contour width in metres. */
  protected line = uniform(0.007);
  /** Regalia of the divine stage: forged to the body, so it is only made for beasts that may reach it. */
  protected armour() {
    const { char, pw } = this,
      { model, parts } = this.bodies[0],
      coat = parts[0].m,
      set = forge(char, model);
    for (const [g, mat] of [
      [set.gold, gilded(char, pw)],
      [set.stone, jewel(char, pw)],
    ] as const) {
      const o = new THREE.SkinnedMesh(g, mat);
      o.bind(coat.skeleton, coat.bindMatrix);
      o.frustumCulled = false;
      o.receiveShadow = true;
      o.visible = false;
      coat.parent!.add(o);
      o.position.copy(coat.position);
      o.quaternion.copy(coat.quaternion);
      o.scale.copy(coat.scale);
      this.regalia.push(o);
    }
  }
  protected pw!: Power;
  /** What a sentence turns it into, laid over every material it has. */
  readonly coat = new Coat();
  protected covered() {
    for (const b of this.bodies) cover(b.model, this.coat);
  }
  protected alt = false;
  protected whole?: Promise<void>;
  /** Everything it can turn into. Must be ready before a fight, so that no evolution waits for the network. */
  full() {
    const { avatar } = this.look;
    return (this.whole ??= Promise.all([this.dress(1, this.alt), avatar && Avatar.create(avatar, this.look, this.pw, this.alt)]).then(
      ([b, guise]) => {
        this.bodies[1] = b;
        this.armour();
        this.guise = guise;
        if (guise) this.group.add(guise.group);
        this.covered();
        this.wear(this.worn);
      },
      (e) => {
        this.whole = undefined;
        throw e;
      },
    ));
  }
  protected detail: Detail & (0 | 1) = 0;
  /** 0 = everything there is, 1 = fewer layers of hair, 2 = half of the triangles and no hair. */
  thin(how: 0 | 1 | 2) {
    this.detail = how > 1 ? 1 : 0;
    this.bald = how;
    for (const b of new Set(this.bodies)) {
      for (const { m, g } of b.parts) m.geometry = g[this.detail];
      this.comb(b);
    }
  }
  private bald: 0 | 1 | 2 = 0;
  private comb({ hair }: Body) {
    if (!hair) return;
    hair.m.visible = this.bald < 2;
    hair.m.geometry = hair.g[Math.min(1, this.bald)];
  }
  protected wear(form: number) {
    const b = this.bodies[form];
    this.worn = form;
    this.bones = b.bones;
    this.restFoot = b.restFoot;
    this.leg = b.leg;
    this.hip = b.hip;
    this.divine.value = form === 2 ? 1 : 0;
    for (const o of this.bodies) o.model.visible = o.model === b.model;
    for (const o of this.regalia) o.visible = form === 2;
  }
  protected async dress(form: number, alt: boolean): Promise<Body> {
    const r = this,
      { char } = r,
      bones = new Map<string, Bone>(),
      [{ scene: src }, map] = await Promise.all([source(this.char, form), surfaceMap(sculpt(this.char, form))]);
    const { clone } = await import('three/addons/utils/SkeletonUtils.js');
    const model = clone(src) as THREE.Group;
    r.body.add(model);
    r.face.over(model);
    model.updateMatrixWorld(true);
    const wq = new THREE.Quaternion();
    model.traverse((o) => {
      if (!(o as THREE.Bone).isBone) return;
      const parent = (o.parent as THREE.Object3D).getWorldQuaternion(wq).clone();
      bones.set(o.name, { pos: o.position.clone(), b: o as THREE.Bone, rest: o.quaternion.clone(), parent, inv: parent.clone().invert() });
    });
    const meshes: THREE.SkinnedMesh[] = [];
    model.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh);
    });
    joined(meshes);
    const pw = {
      flash: r.flash,
      tint: r.tint,
      glow: r.glow,
      time: r.clock,
      line: r.line,
      veil: r.veil,
      divine: r.divine,
      lids: lidsOf((form ? r.look.face.nano : r.look.face.body).eye, r.face, { alt, divine: form ? undefined : r.divine }),
      ...(r.echo ? { ghost: r.ghost, gone: r.gone } : {}),
    }; // only echoes pay for these effects
    if (!form) r.pw = pw;
    const made = (src.userData.made ??= {}) as Record<string, THREE.BufferGeometry>,
      small: THREE.SkinnedMesh[] = [],
      hue = (m: THREE.SkinnedMesh) => {
        const { name, color } = m.material as THREE.MeshStandardMaterial,
          c = color.clone();
        return (alt && name === 'cloth' ? c.offsetHSL(r.look.twin, 0, 0.01) : c).toArray();
      };
    // Sculpts without a picture carry their colour in every point: feathers or dense fur.
    const furred = r.look.coat === 'velvet',
      shaggy = r.look.coat === 'mane',
      clad = r.look.coat === 'robe',
      bare = (form: number) =>
        clad
          ? robe(pw, r.look, alt, form)
          : shaggy
            ? mane(pw, r.look, alt, form)
            : furred
              ? velvet(pw, r.look, alt, form)
              : plume(pw, alt, form);
    for (const m of meshes) {
      const std = m.material as THREE.MeshStandardMaterial;
      m.castShadow = std.name !== 'white';
      m.frustumCulled = false;
      if (std.name !== 'skin') {
        small.push(m);
        continue;
      }
      m.userData.std = std;
      m.material = map ? hide(char, std, map, pw, alt, form) : bare(form);
      if (!map) m.receiveShadow = true;
    }
    shade(meshes, made, pw.gone);
    // Sculpted hide needs no drawn outline, cloth does.
    for (const [key, list, mat] of [
      ['small', small, () => features(pw)],
      ['line', small.filter((m) => (m.material as THREE.Material).name === 'cloth'), () => contour(pw)],
    ] as const) {
      if (list.length) {
        const o = new THREE.SkinnedMesh((made[key + alt] ??= bits(list, hue)), mat());
        o.bind(list[0].skeleton, new THREE.Matrix4());
        o.frustumCulled = false;
        list[0].parent!.add(o);
      }
    }
    for (const m of small) m.removeFromParent();
    if (!form) {
      const coat = meshes.find((m) => m.geometry.attributes.position.count > 9000)!;
      if (!coat.geometry.attributes.paw) {
        // How much of a paw each point is: paws keep their colour when the rest of the coat turns white.
        const { skinIndex: si, skinWeight: sw, position: p } = coat.geometry.attributes,
          names = coat.skeleton.bones.map((b) => (/^(hand|foot)/.test(b.name) ? 1 : 0)),
          paw = new Float32Array(p.count);
        for (let i = 0; i < p.count; i++) for (let j = 0; j < 4; j++) paw[i] += names[si.getComponent(i, j)] * sw.getComponent(i, j);
        coat.geometry.setAttribute('paw', new THREE.BufferAttribute(paw, 1));
      }
    }
    const parts = meshes.filter((m) => !small.includes(m)).map((m) => ({ m, g: [m.geometry, lighter(m.geometry, 1)] }));
    for (const { m, g } of parts) m.geometry = g[r.detail];
    let hair: Body['hair'];
    const [skin] = parts,
      std = skin.m.userData.std as THREE.MeshStandardMaterial | undefined;
    // Feathers are whole blades and need no hair between them.
    if (std && !form && (map ? r.look.coat === 'fur' : furred || shaggy)) {
      const o = new THREE.SkinnedMesh(
        skin.m.geometry,
        map
          ? pelt(hide(char, std, map, pw, alt, 0, true) as THREE.MeshStandardNodeMaterial, std.map!, pw)
          : shaggy
            ? undercoat(mane(pw, r.look, alt), pw)
            : nap(velvet(pw, r.look, alt), pw, 2),
      );
      o.receiveShadow = !map; // hair lit in the shade of its own body would look like holes in the skin
      o.bind(skin.m.skeleton, skin.m.bindMatrix);
      o.frustumCulled = false;
      o.position.copy(skin.m.position);
      o.quaternion.copy(skin.m.quaternion);
      o.scale.copy(skin.m.scale);
      skin.m.parent!.add(o);
      const [most, few] = map ? [7, 5] : [4, 3]; // combed coats are short and need fewer layers than fur
      hair = { m: o, g: [layered(lighter(skin.m.geometry, 1), most), layered(lighter(skin.m.geometry, 2), few)] };
    }
    const { eye } = form ? r.look.face.nano : r.look.face.body,
      at = (n: string) => bones.get(n)!.b.getWorldPosition(new THREE.Vector3()),
      [a, b, c] = [at('legL'), at('shinL'), at('footL')];
    const body: Body = {
      model,
      hair,
      parts,
      bones,
      restFoot: c.y,
      leg: a.distanceTo(b) + b.distanceTo(c),
      hip: a.y,
      brow: at('head')
        .negate()
        .add(new THREE.Vector3(eye.at[0], eye.at[1], 0)),
      fit: JOINTS.map((n) => {
        const next = ({ arm: 'fore', fore: 'hand', hand: 'hand', leg: 'shin', shin: 'foot' } as Record<string, string>)[n.slice(0, -1)],
          q = new THREE.Quaternion(),
          s = n.slice(-1);
        if (!next) return q;
        const from = n.startsWith('hand') ? 'fore' : n.slice(0, -1);
        return q.setFromUnitVectors(
          at(next + s)
            .sub(at(from + s))
            .normalize(),
          new THREE.Vector3(0, -1, 0),
        );
      }),
    };
    r.comb(body);
    return body;
  }
  protected slow = false;
  /** Steps into the ascension in the middle of it, in the shape it ends with; no flash is needed then. */
  protected bloom(rite: number) {
    this.slow = true;
    this.broke = false;
    this.morph = rite;
    return 0;
  }
  protected broke = false;
  /** The body melts into light from the ground up, and the next one is built the same way. */
  protected evolve(form: number, ticks: number, rite: number) {
    if (form !== this.goal) {
      this.goal = form;
      this.morph = 0;
      this.slow = rite > 0;
      this.broke = false;
    }
    if (this.morph < 0) return;
    this.morph = this.slow ? rite || ASCEND : this.morph + ticks;
    if (this.morph >= (this.slow ? MOLT : MELT) && this.worn !== this.goal) this.wear(this.goal);
    const up = (a: number, b: number) => {
      const t = Math.max(0, Math.min(1, (this.morph - a) / (b - a)));
      return t * 3.4;
    };
    // In the ascension the body stays pure light until it breaks open.
    if (this.slow) this.veil.value.set(up(BREAK, BREAK + 15), up(8, 34));
    else this.veil.value.set(up(MELT + 3, FORM), up(0, MELT - 2));
    if (this.morph > (this.slow ? BREAK + 16 : FORM)) {
      this.morph = -1;
      this.veil.value.set(0, 0);
    }
  }
  /** Everything this beast can ever wear, for one hidden picture that prepares all of it before the fight. */
  reveal(all: boolean) {
    this.guise?.reveal(all);
    if (!all) return this.wear(this.worn);
    for (const o of [...this.bodies.map((b) => b.model), ...this.regalia, this.wings.group, this.halo.group]) o.visible = true;
  }
  /** Shows a form at once: the bestiary keeps one figure per stage. */
  show(form: 0 | 1 | 2) {
    this.goal = form;
    this.morph = -1;
    this.veil.value.set(0, 0);
    this.wear(form);
  }
  /** Steps out of light. */
  greet() {
    this.flash.value = 1.6;
  }
  /** 0 = whole, 1 = nothing left. */
  dissolve(k: number) {
    this.gone.value = k > 0 ? k * 3.9 : -1;
    this.halo.group.visible = this.wings.group.visible = k < 0.1;
  }
}
