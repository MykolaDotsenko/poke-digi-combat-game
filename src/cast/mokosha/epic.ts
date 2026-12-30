import * as THREE from 'three/webgpu';
import { abs, fract, max, mix, normalView, positionLocal, smoothstep, step, uv, vec2 } from 'three/tsl';
import type { N } from '../../render/fx/pool';
import { after, clamp, dial, ease, ramp, type Epic } from '../../render/epic/kit';

/** A cloth with a whole life woven into it. She throws it over the one in front of her, winds it round him, and pulls. */
const SEG = 130,
  /** share of the cloth that leads from her hands to him */ LEAD = 0.26,
  TURNS = 2.4;
/** Rhombs, crosses and a seam at each edge, as one draws them on squared paper. */
function pattern(): N {
  const u: N = uv(),
    // three rows of rhombs across, and as many along as the cloth is long
    sq = (k: number, at: number): N => {
      const c: N = fract(vec2(u.y.mul(k), u.x.mul(k / 13).add(at))).sub(0.5);
      return abs(c.x).add(abs(c.y));
    },
    big = sq(26, 0.5);
  const ring: N = step(0.3, big).mul(step(big, 0.4)),
    heart: N = step(big, 0.15).mul(step(0.06, big)),
    cross: N = step(0.86, big),
    edge: N = step(0.9, abs(u.x.sub(0.5)).mul(2)),
    seam: N = step(0.79, abs(u.x.sub(0.5)).mul(2)).mul(step(abs(u.x.sub(0.5)).mul(2), 0.84));
  return max(max(ring, heart), max(cross, max(edge, seam)));
}
class Cloth {
  private p = new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3);
  readonly geo = new THREE.BufferGeometry();
  constructor() {
    const u: number[] = [],
      ix: number[] = [];
    for (let i = 0; i <= SEG; i++) {
      u.push(0, i / SEG, 1, i / SEG);
      if (i < SEG) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    this.geo.setAttribute('position', this.p.setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    this.geo.setIndex(ix);
  }
  lay(at: (s: number, side: 1 | -1, out: THREE.Vector3) => void, v = new THREE.Vector3()) {
    for (let i = 0; i <= SEG; i++)
      for (const s of [0, 1] as const) {
        at(i / SEG, s ? 1 : -1, v);
        this.p.setXYZ(i * 2 + s, v.x, v.y, v.z);
      }
    this.p.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}
export default {
  body: { gather: 'superW', wind: 'shotW', blows: ['shot', 'heavy'] },
  // She looks at her thread, and then at you.
  face: {
    gather: { up: 0.66, low: 0.12, tilt: 0.1 },
    shout: { up: 0.2, low: 0.16, tilt: 0.95, gape: 22 },
    blow: { up: 0.24, low: 0.24, tilt: 0.9, gape: 2 },
    after: { up: 0.5, low: 0.2, tilt: -0.3, smile: 0.4 },
    meets: 'dread',
  },
  view: { y: 2.3, z: 13 },
  make(kit) {
    const group = new THREE.Group(),
      flash = dial(),
      grow = dial(),
      cloths = [0, 1].map(() => {
        const c = new Cloth(),
          m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, fog: false }),
          lightly: N = smoothstep(0.05, 0.8, abs(normalView.z)).mul(smoothstep(-0.9, 0.5, positionLocal.z).mul(0.75).add(0.25)),
          cream: N = mix(kit.c('#7a4a5e', 0.7), kit.c('#fff3e0', 1.06), lightly),
          red: N = mix(kit.c('#5a0a28', 0.9), kit.c('#ff3a5e', 1.15), lightly);
        m.colorNode = mix(mix(cream, red, pattern()), kit.c('#fff0d8', 2), flash);
        m.opacityNode = step(uv().y, grow).mul(kit.fade);
        m.alphaTest = 0.4;
        const o = kit.mesh(c.geo, m, 3);
        group.add(o);
        return { c, o };
      });
    return {
      group,
      pose({ n, end, foe, foeY, hand, time }) {
        const far = Math.max(1.1, foe),
          y0 = foeY,
          tight = ease(clamp(n / (end - 4))),
          burst = ramp(n, end, 11);
        grow.value = ease(ramp(n, -14, 24)) * 1.01;
        flash.value = after(n, end, 4);
        cloths.forEach(({ c, o }, i) => {
          o.visible = n > -14 && burst < 1;
          if (!o.visible) return;
          const turn = i * Math.PI,
            r = (1.65 - 1.0 * tight) * (1 + burst * 3.2),
            wide = 0.17 - 0.02 * tight;
          c.lay((s, side, v) => {
            if (s < LEAD) {
              const u = s / LEAD,
                k = ease(u);
              // from her hands, in a long wave, to where the winding begins
              const ex = far + r * Math.cos(turn),
                ez = r * Math.sin(turn) * 0.9;
              v.set(
                hand.x + (ex - hand.x) * u,
                hand.y +
                  (y0 + 0.35 + i * 0.5 - hand.y) * k +
                  Math.sin(u * 7 - time * 9 + i * 2) * 0.24 * Math.sin(u * Math.PI) * (1 - tight * 0.6),
                0.25 + (ez - 0.25) * k,
              );
              v.y += side * wide * (0.35 + 0.65 * u);
            } else {
              const u = (s - LEAD) / (1 - LEAD),
                a = turn + u * TURNS * Math.PI * 2 - time * (2.2 + 6 * tight),
                q = r * (1 + 0.12 * Math.sin(u * 19 + time * 5) * (1 - tight));
              v.set(far + q * Math.cos(a), y0 + 0.3 + i * 0.4 + u * 2.2 * (1 + burst) + side * wide, q * Math.sin(a) * 0.9);
            }
          });
        });
      },
      tick({ n, gap, end, k, fx, x, fx0, calm, hand, d, foeY }) {
        if (calm > 0 && calm < 1) {
          if (Math.random() < 0.5) fx.fluff(x + (Math.random() - 0.5) * 6, 0.6 + Math.random() * 3, 2, 1);
          if (Math.round(calm * 78) % 20 === 8 && calm > 0.36) fx.stitch(x + d * hand.x, hand.y, 0.9 + calm, 0.5, -0.7);
        }
        if (n >= 0 && n < end && n % gap === 0) {
          fx.stitch(fx0, foeY + 1.2, 1.2, 0.4);
          k.shake = Math.max(k.shake, 0.08);
        }
        if (n === end) {
          fx.snap(fx0, foeY + 1.3);
          fx.fluff(fx0, foeY + 1.3, 50, 7);
          fx.crash(fx0, 'thread');
          k.hop(3);
        }
      },
    };
  },
} satisfies Epic;
