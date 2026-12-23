import * as THREE from 'three/webgpu';
import { float, max, mix, mx_fractal_noise_float, mx_noise_float, mx_worley_noise_vec2, positionWorld, sin, smoothstep, uniform, uv, vec2, vec3 } from 'three/tsl';
import { DANGER, STRIP, type Ground, type Hazard } from '../sim/hazard';
import type { GameEvent } from '../sim/types';
import { STAGE } from '../sim/world';
import { MM } from './rig';
import type { Fx } from './fx';

type N = any;
/** The dangerous strip in metres: where it begins, and how far it is drawn past the last step a fighter can take. */
const FROM = (STAGE - STRIP) * MM, TO = STAGE * MM + .75, LONG = TO - FROM, SIDES = [-1, 1] as const;

/** What the arenas do at their edges, made visible: the sign on the floor is exactly as wide as the danger. */
export class Peril {
  readonly group = new THREE.Group();
  private t: N = uniform(0); private heat = [uniform(0), uniform(0)] as N[]; private grow = [uniform(0), uniform(0)] as N[];
  private floors: Partial<Record<Ground, THREE.Object3D>> = {}; private jets: THREE.Mesh[][] = [[], []]; private ground?: Ground; private age = [9, 9];

  constructor() {
    for (const g of ['forge', 'mere', 'rift'] as const) {
      const o = (this.floors[g] = new THREE.Group()); o.visible = false; this.group.add(o);
      SIDES.forEach((s, i) => {
        const m = g === 'forge' ? this.lava(i) : g === 'rift' ? this.charge(i) : this.ice(), d = new THREE.Mesh(new THREE.PlaneGeometry(LONG, 5.2).rotateX(-Math.PI / 2), m);
        d.position.set(s * (FROM + LONG / 2), .022, -.15); d.renderOrder = 1; d.receiveShadow = g === 'mere'; o.add(d);
        if (g !== 'forge') return;
        // Five jets of melt, the tallest in the middle of the strip.
        for (const [k, z, w, h] of [[.12, -.55, .8, 2.5], [.34, .25, .95, 3.4], [.55, -.35, 1.15, 4.1], [.76, .3, .95, 3.3], [.95, -.6, .8, 2.7]]) {
          const j = new THREE.Mesh(new THREE.PlaneGeometry(w, 1).translate(0, .5, 0), this.jet(i, k)); j.position.set(s * (FROM + .2 + k * (LONG - .7)), 0, z); j.userData = { h, wait: Math.abs(k - .55) * .16 }; j.renderOrder = 4; j.scale.y = .001; j.visible = false; o.add(j); this.jets[i].push(j);
        }
      });
    }
  }
  /** 0 at the line where safety begins, 1 at the far end; and a ragged outline for everything drawn on the floor. */
  private strip(): { p: N; k: N; mask: N; line: N } {
    const p: N = positionWorld, x: N = p.x.abs().sub(FROM), z: N = p.z.add(.15).abs(), rag: N = mx_noise_float(vec3(p.x.mul(1.3), p.z.mul(1.3), 7)).mul(.28);
    return { p, k: x.div(LONG), mask: smoothstep(-.02, .22, x.add(rag.mul(.35))).mul(smoothstep(2.5, 1.35, z.add(rag.mul(2.4)))).mul(smoothstep(LONG, LONG - .55, x.add(rag))), line: smoothstep(.055, .012, x.sub(.07).sub(rag.mul(.1)).abs()).mul(smoothstep(2.4, 1.6, z)) };
  }
  /** Basalt that splits open and shows the melt below. */
  private lava(i: number) {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), { p, mask, line } = this.strip(), h: N = this.heat[i];
    const bend: N = vec2(mx_noise_float(vec3(p.x.mul(1.8), p.z.mul(1.8), 1)), mx_noise_float(vec3(p.x.mul(1.8), p.z.mul(1.8), 5))).mul(.3), w: N = mx_worley_noise_vec2(p.xz.mul(1.35).add(bend)), gap: N = w.y.sub(w.x), flow: N = mx_noise_float(vec3(p.x.mul(2), p.z.mul(2).sub(this.t.mul(.5)), this.t.mul(.7))).mul(.35).add(.75);
    const crack: N = smoothstep(h.mul(.20).add(.035), 0, gap), halo: N = smoothstep(h.mul(.42).add(.1), 0, gap).mul(h), beat: N = sin(this.t.mul(13)).mul(.22).add(.85), power: N = h.mul(1.05).add(.16);
    const fire: N = crack.mul(flow).mul(power).add(halo.mul(.34)).add(line.mul(smoothstep(.12, .5, h)).mul(beat).mul(.75)).mul(mask.max(line));
    m.colorNode = vec3(2.3, fire.mul(.72).add(.22), fire.pow(3).mul(.14).add(.01)).mul(fire).add(vec3(.035, .022, .02)); m.opacityNode = max(fire.mul(1.4), mask.mul(h.mul(.4).add(.24))).clamp(0, 1); return m;
  }
  private jet(i: number, seed: number) {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), u: N = uv(), g: N = this.grow[i], x: N = u.x.sub(.5).abs().mul(2);
    const n: N = mx_fractal_noise_float(vec3(u.x.mul(3.4), u.y.mul(4).sub(this.t.mul(5.2)), seed * 31), 4), thread: N = mx_noise_float(vec3(u.x.mul(11), u.y.mul(2.6).sub(this.t.mul(6.5)), seed * 17)).mul(.5).add(.5);
    // A narrow throat that opens into a torn crown.
    const wide: N = mix(float(.42), float(.86), u.y.pow(1.6)), body: N = smoothstep(wide, wide.mul(.35), x.add(n.mul(u.y.mul(.5).add(.12)))), torn: N = smoothstep(.98, .55, u.y.add(n.mul(.42))), heat: N = body.mul(thread.mul(.55).add(.6)).mul(u.y.mul(-.42).add(1.08));
    m.colorNode = vec3(1.75, heat.mul(heat).mul(.80).add(.10), heat.pow(5).mul(.30).add(.008)).mul(heat.mul(.9).add(.2)); m.opacityNode = body.mul(torn).mul(g).clamp(0, 1); return m;
  }
  /** Light crawling through the seams of a floor that is already half data. */
  private charge(i: number) {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), { p, k, line } = this.strip(), h: N = this.heat[i], g: N = this.grow[i];
    const q: N = p.xz.mul(2.4), cell: N = q.floor(), f: N = q.fract().sub(.5).abs(), seam: N = smoothstep(.43, .495, f.x.max(f.y)), lit: N = mx_noise_float(vec3(cell.x.mul(1.9), cell.y.mul(1.9), this.t.mul(h.mul(3).add(.5)))).mul(.5).add(.5), on: N = smoothstep(h.mul(-.75).add(.86), h.mul(-.75).add(.98), lit);
    // The outline is made of whole squares, some of which are already missing.
    const c: N = cell.add(.5).div(2.4), miss: N = mx_noise_float(vec3(cell.x.mul(3.1), cell.y.mul(3.1), 11)).mul(.55), mask: N = smoothstep(.06, .14, c.x.abs().sub(FROM).add(.12)).mul(smoothstep(2.2, 1.5, c.y.add(.15).abs().add(miss))).mul(smoothstep(LONG, LONG - .5, c.x.abs().sub(FROM).add(miss)));
    const vein: N = smoothstep(.05, 0, mx_noise_float(vec3(p.x.mul(1.6), p.z.mul(2.6), this.t.mul(2.4))).abs()), run: N = sin(k.mul(-14).add(this.t.mul(16))).mul(.5).add(.5).pow(3), tint: N = mix(vec3(.46, .20, 1.15), vec3(.12, 1.25, 1.15), smoothstep(.25, .95, h));
    const v: N = seam.mul(h.mul(.75).add(.12)).add(on.mul(h).mul(.30)).add(vein.mul(smoothstep(.2, .8, h)).mul(.9)).add(run.mul(h).mul(.20)).add(line.mul(smoothstep(.08, .4, h)).mul(1.3)).add(g.mul(vein.mul(1.6).add(seam.mul(.35)).add(on.mul(.12))));
    m.colorNode = mix(tint, vec3(1.3, 1.6, 1.6), vein.mul(g).mul(.8)); m.opacityNode = v.mul(mask.max(line)).clamp(0, 1); return m;
  }
  /** Ice the wind has swept clean: dark, wet, with the marks of claws that did not hold. */
  private ice() {
    const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, metalness: 0 }), { p, mask, line } = this.strip();
    const mark = (a: number, s: number): N => smoothstep(.022, 0, mx_noise_float(vec3(p.x.mul(.35).add(p.z.mul(a)), p.z.mul(3.1).sub(p.x.mul(a)), s)).abs()).mul(smoothstep(.05, .4, mx_noise_float(vec3(p.x.mul(.9), p.z.mul(.9), s + 3)))), scratch: N = mark(.35, 1).max(mark(-.5, 9)).max(mark(.12, 20)), veil: N = mx_fractal_noise_float(vec3(p.x.mul(1.1), p.z.mul(1.1), 4), 3).mul(.5).add(.5);
    const shine: N = sin(p.x.mul(1.1).add(p.z.mul(.7)).sub(this.t.mul(.9))).mul(.5).add(.5).pow(14);
    m.colorNode = mix(vec3(.02, .145, .235), vec3(.05, .32, .44), veil).add(vec3(.6, .8, .9).mul(scratch).mul(.55)); m.roughnessNode = scratch.mul(.5).add(.035); m.envMapIntensity = 2; m.emissiveNode = vec3(.10, .42, .56).mul(shine.mul(.30).add(line.mul(.55))); m.opacityNode = max(mask.mul(.86), line.mul(.7)); return m;
  }

  /** Which signs lie on the floor; nothing when the danger is switched off. */
  show(ground?: Ground) { if (ground === this.ground) return; this.ground = ground; for (const g in this.floors) this.floors[g as Ground]!.visible = g === ground; this.age = [9, 9]; }
  /** Every shader once in view before the fight, so that the first outbreak does not stutter. */
  warm(on: boolean) { for (const s of this.jets) for (const j of s) j.visible = on && this.ground === 'forge'; }

  event(e: Extract<GameEvent, { type: 'omen' | 'erupt' | 'scald' }>, fx: Fx): { shake: number; punch: number; bolt: number } {
    const lava = e.ground === 'forge', still = { shake: 0, punch: 0, bolt: 0 };
    if (e.type === 'scald') { const x = e.x * MM, y = e.y * MM; if (lava) fx.scorch(x, y, e.blocked); else fx.jolt(x, y, e.blocked); return e.blocked ? { ...still, shake: .1 } : { shake: lava ? .34 : .2, punch: .5, bolt: lava ? 0 : 1 }; }
    for (const s of SIDES) {
      if (e.side && e.side !== s) continue; const mid = s * (FROM + LONG / 2);
      if (e.type === 'omen') { if (lava) { fx.dust(mid, 12, 1.4); fx.debris(mid, 5); } continue; }
      this.age[s < 0 ? 0 : 1] = 0;
      if (lava) { for (const k of [.12, .34, .55, .76, .95]) { const x = s * (FROM + .2 + k * (LONG - .7)); fx.pillar(x, 9, .5); fx.debris(x, 6); fx.spray(x, .2, 9, '#ffb04a', 6, 9, .8); } fx.dust(mid, 16, 2); fx.shock(mid, .05, '#ff8a2a', 3.4, .5, true); }
      else { fx.shock(mid, .05, '#4dffe0', 3.2, .4, true); fx.spray(mid, .1, 22, '#8ffff0', 9, 1, .4); }
    }
    return e.type === 'omen' ? { ...still, shake: .05 } : { shake: lava ? .3 : .16, punch: .25, bolt: lava ? 0 : .8 };
  }

  /** `ticks` = how many steps of the fight passed; the signs follow its clock, the light its own. Returns how much the floor trembles. */
  frame(h: Hazard | undefined, ticks: number, dt: number, time: number, fx: Fx): number {
    this.t.value = time; if (!this.ground) return 0; const lava = this.ground === 'forge'; let tremble = 0;
    SIDES.forEach((s, i) => {
      const mine = !!h && (h.side === 0 || h.side === s), d = lava ? DANGER.forge : DANGER.rift, k = mine && h!.stage === 'warn' ? 1 - h!.t / d.warn : 0, now = mine && h!.stage === 'burst';
      const want = now ? 1.25 : k ? .22 + .78 * k * k : 0; this.heat[i].value += (want - this.heat[i].value) * Math.min(1, dt * (want > this.heat[i].value ? 14 : 2.6));
      if (dt) this.age[i] += dt; const a = this.age[i], long = d.burst / 60;
      if (lava) {
        this.grow[i].value = a < long ? Math.min(1, a / .05) : Math.max(0, 1 - (a - long) / .32);
        for (const j of this.jets[i]) { const b = a - j.userData.wait, up = b <= 0 ? 0 : b < .13 ? 1 - (1 - b / .13) ** 3 : b < long ? 1 + .05 * Math.sin(b * 40) : Math.max(0, 1 - ((b - long) / .34) ** 2); j.visible = up > 0; j.scale.y = Math.max(.001, j.userData.h * up); }
        if (ticks && k) { tremble = .02 + .05 * k; if (Math.random() < .12 + k * .5) { const x = s * (FROM + Math.random() * LONG * .9); fx.pillar(x, 1, .16 + k * .22); if (Math.random() < .4) fx.debris(x, 1); } }
        if (ticks && now) { tremble = .12; const x = s * (FROM + Math.random() * LONG * .9); fx.pillar(x, 3, .55); if (Math.random() < .5) fx.spray(x, 1.6, 4, '#ffb04a', 5, 5, .9); }
      } else if (this.ground === 'rift') {
        this.grow[i].value = now ? 1 : Math.max(0, this.grow[i].value - dt * 4);
        if (ticks && k && Math.random() < .08 + k * .34) fx.crawl(s * (FROM + Math.random() * (LONG - .8)), .5 + k * .5, .018 + .02 * k, k);
        if (ticks && now) { tremble = .05; for (let n = 0; n < 2; n++) fx.crawl(s * (FROM + Math.random() * (LONG - 1.4)), 1.5, .06, 1); }
      }
    });
    return tremble;
  }
}
