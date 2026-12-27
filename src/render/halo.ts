import * as THREE from 'three/webgpu';
import { abs, atan, float, fract, length, mix, smoothstep, step, uniform, uv, vec2 } from 'three/tsl';
import type { CharId } from '../sim/types';
import { lookOf } from './look';

/* TSL node types are loose, so the shader code below works on `any`. */
type N = any;

/** Divine stage: a wheel of light behind the head. Storm wears a ring of bolts, ember a sun. */
export class Halo {
  readonly group = new THREE.Group();
  private on = uniform(0);
  private clock = uniform(0);
  private size = 0;
  private p = new THREE.Vector3();
  constructor(char: CharId) {
    const look = lookOf(char).halo,
      heart: N = uniform(new THREE.Vector3(...look.heart)),
      rim: N = uniform(new THREE.Vector3(...look.rim)),
      m = new THREE.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
    const q: N = (uv() as N).sub(0.5).mul(2),
      r: N = length(q),
      a: N = (atan(q.y, q.x) as N).div(Math.PI * 2),
      t: N = this.clock;
    const ring = (at: number, w: number): N => smoothstep(w, w * 0.35, abs(r.sub(at)));
    const cell = (k: number, spin: number): N => abs(fract(a.mul(k).add(t.mul(spin))).sub(0.5)).mul(2);
    // Six branches of a snow crystal, each with two pairs of twigs.
    const arm: N = abs(fract(a.mul(6).add(t.mul(0.02))).sub(0.5))
        .mul(2)
        .mul(r)
        .mul(0.52),
      twig = (at: number): N => smoothstep(0.022, 0.008, abs(r.sub(at).sub(arm.mul(0.9)))).mul(smoothstep(0.15, 0.13, arm));
    const flake: N = smoothstep(0.02, 0.006, arm)
      .mul(smoothstep(0.98, 0.9, r))
      .add(twig(0.62))
      .add(twig(0.76))
      .mul(smoothstep(0.56, 0.6, r));
    // Six petals drawn with one compass, the thunder sign, in a ring of short flashes.
    const petal: N = abs(
        fract(a.mul(6).add(t.mul(0.015)))
          .sub(0.5)
          .mul(Math.PI / 3),
      ).mul(r),
      bow: N = r.sub(0.56).mul(float(0.94).sub(r)).mul(3.1).max(0),
      rosette: N = smoothstep(0.018, 0.006, abs(petal.sub(bow)))
        .mul(smoothstep(0.56, 0.58, r))
        .mul(smoothstep(0.95, 0.93, r))
        .add(ring(0.95, 0.014))
        .add(smoothstep(0.02, 0.008, length(vec2(petal, r.sub(0.75)))).mul(1.6))
        .add(
          smoothstep(0.3, 0.2, cell(6, 0.015).oneMinus())
            .mul(smoothstep(0.76, 0.78, r))
            .mul(smoothstep(0.92, 0.8, r))
            .mul(0.5),
        );
    // Leaves on a ring, each with its vein, and a berry between every two.
    const leafAt: N = abs(
        fract(a.mul(10).add(t.mul(0.018)))
          .sub(0.5)
          .mul(Math.PI / 5),
      ).mul(r),
      blade: N = r.sub(0.6).mul(float(0.97).sub(r)).mul(2.7).max(0),
      berry: N = r.mul(Math.PI / 10).sub(leafAt),
      boughs: N = smoothstep(0.016, 0.005, abs(leafAt.sub(blade)))
        .add(smoothstep(0.004, -0.004, leafAt.sub(blade)).mul(0.22))
        .add(smoothstep(0.009, 0.003, leafAt).mul(0.7))
        .mul(smoothstep(0.6, 0.62, r))
        .mul(smoothstep(0.98, 0.96, r))
        .add(smoothstep(0.028, 0.014, length(vec2(berry, r.sub(0.7)))).mul(1.5));
    // A warp of threads between two rings, and eight squares standing on their corners, sown in the middle.
    const square: N = abs(
        fract(a.mul(8).add(t.mul(0.012)))
          .sub(0.5)
          .mul(Math.PI / 4),
      )
        .mul(r)
        .add(abs(r.sub(0.78))),
      loom: N = smoothstep(0.02, 0.006, abs(square.sub(0.14)))
        .add(smoothstep(0.014, 0.004, abs(square.sub(0.085))).mul(0.7))
        .add(smoothstep(0.034, 0.018, square).mul(1.5))
        .add(
          smoothstep(0.35, 0.1, cell(72, 0.02))
            .mul(smoothstep(0.62, 0.64, r))
            .mul(smoothstep(0.94, 0.92, r))
            .mul(smoothstep(0.13, 0.16, square))
            .mul(0.34),
        )
        .add(ring(0.63, 0.012))
        .add(ring(0.94, 0.014));
    // A spark struck off an anvil: eight rays, long and short in turn, and a bead of iron between every two.
    const near8: N = abs(
        fract(a.mul(8).add(t.mul(0.012)))
          .sub(0.5)
          .mul(Math.PI / 4),
      ).mul(r),
      long8: N = step(0.5, fract(a.mul(4).add(t.mul(0.006)).add(0.25)))
        .mul(0.16)
        .add(0.82),
      spark: N = smoothstep(0, 0.02, long8.sub(r).mul(0.17).sub(near8))
        .mul(smoothstep(0.58, 0.6, r))
        .add(smoothstep(0.03, 0.016, length(vec2(r.mul(Math.PI / 8).sub(near8), r.sub(0.72)))).mul(1.3))
        .add(ring(0.62, 0.012));
    // The moon on a wheel of seven stars: a wolf's year has thirteen of the one and always the same of the other.
    const near7: N = abs(
        fract(a.mul(7).add(t.mul(0.014)))
          .sub(0.5)
          .mul((2 * Math.PI) / 7),
      ).mul(r),
      up7: N = r.sub(0.79),
      crest: N = length(vec2(near7, up7)),
      bite7: N = length(vec2(near7, up7.sub(0.045))),
      moon: N = smoothstep(0.075, 0.066, crest)
        .mul(smoothstep(0.052, 0.062, bite7))
        .mul(1.4)
        .add(smoothstep(0.02, 0.008, length(vec2(r.mul(Math.PI / 7).sub(near7), r.sub(0.79)))).mul(2))
        .add(
          smoothstep(
            0.014,
            0.004,
            r
              .mul(Math.PI / 7)
              .sub(near7)
              .abs()
              .add(abs(r.sub(0.79)).mul(0.12)),
          ).mul(0.8),
        )
        .add(ring(0.64, 0.012))
        .add(ring(0.94, 0.01).mul(0.7));
    // A cone seen from below: scales in three rows, each in the gap of the last, and a drop of light at every tip.
    const scales = (row: number): N => {
      const from = 0.585 + row * 0.105,
        side: N = abs(
          fract(
            a
              .mul(13)
              .add(t.mul(0.012))
              .add(row * 0.5),
          )
            .sub(0.5)
            .mul((2 * Math.PI) / 13),
        ).mul(r),
        up: N = r.sub(from).div(0.17),
        wide: N = float(1)
          .sub(up.mul(up))
          .max(0)
          .pow(0.6)
          .mul(0.155 + row * 0.022);
      return smoothstep(0.016, 0.005, abs(side.sub(wide)))
        .add(smoothstep(0.006, -0.006, side.sub(wide)).mul(up).mul(0.3))
        .mul(smoothstep(0, 0.05, up))
        .mul(smoothstep(1.03, 1, up))
        .add(smoothstep(0.026, 0.012, length(vec2(side, r.sub(from + 0.165)))).mul(1.4));
    };
    const cone: N = scales(0).add(scales(1)).add(scales(2).mul(0.9));
    // Comb: a ring of cells, each a hexagon standing on its corner, some of them full.
    const at9: N = a.mul(12).add(t.mul(0.012)),
      side9: N = fract(at9)
        .sub(0.5)
        .mul((2 * Math.PI) / 12)
        .mul(r),
      hex = (from: number, off: number): N => {
        const x: N = abs(
            fract(at9.add(off))
              .sub(0.5)
              .mul((2 * Math.PI) / 12)
              .mul(r),
          ),
          y: N = abs(r.sub(from));
        return x.max(x.mul(0.5).add(y.mul(0.866)));
      },
      combRow = (from: number, off: number, wide: number): N => {
        const h: N = hex(from, off);
        return smoothstep(0.016, 0.005, abs(h.sub(wide))).add(smoothstep(wide - 0.02, wide - 0.05, h).mul(0.34));
      },
      comb: N = combRow(0.67, 0, 0.15)
        .add(combRow(0.87, 0.5, 0.17))
        .mul(smoothstep(0.57, 0.6, r))
        .add(smoothstep(0.02, 0.008, length(vec2(side9, r.sub(0.67)))).mul(1.3));
    const rays: N =
      look.rays === 'comb'
        ? comb
        : look.rays === 'cone'
          ? cone
          : look.rays === 'moon'
            ? moon
            : look.rays === 'spark'
              ? spark
              : look.rays === 'loom'
                ? loom
                : look.rays === 'boughs'
                  ? boughs
                  : look.rays === 'rosette'
                    ? rosette
                    : look.rays === 'pearl'
                      ? // Rings on still water, and pearls strung on the outer ones.
                        ring(0.66, 0.012)
                          .add(ring(0.8, 0.016))
                          .add(ring(0.93, 0.01).mul(0.6))
                          .add(smoothstep(0.034, 0.02, length(vec2(cell(12, 0.02).oneMinus().mul(r).mul(0.262), r.sub(0.8)))).mul(1.5))
                          .add(smoothstep(0.022, 0.012, length(vec2(cell(20, -0.03).oneMinus().mul(r).mul(0.157), r.sub(0.66)))))
                      : look.rays === 'snow'
                        ? flake
                        : look.rays === 'bolts'
                          ? smoothstep(0.04, 0, cell(8, 0.03).sub(float(1).sub(r).mul(0.62)))
                              .mul(smoothstep(0.61, 0.63, r))
                              .add(
                                smoothstep(
                                  0.04,
                                  0,
                                  abs(fract(a.mul(8).add(t.mul(0.03)).add(0.5)).sub(0.5))
                                    .mul(2)
                                    .sub(float(0.8).sub(r).mul(0.8)),
                                ).mul(smoothstep(0.61, 0.63, r)),
                              )
                          : smoothstep(float(0.86).sub(r).mul(2.4).add(0.1), float(0.86).sub(r).mul(2.4), cell(16, 0.05))
                              .mul(smoothstep(0.56, 0.6, r))
                              .mul(smoothstep(0.98, 0.8, r));
    const runes: N = smoothstep(0.3, 0.22, cell(28, -0.06)).mul(ring(0.47, 0.035));
    const v: N = ring(0.56, 0.022)
      .add(ring(0.4, 0.012).mul(0.7))
      .add(rays.mul(0.85))
      .add(runes.mul(0.8))
      .add(smoothstep(0.7, 0, r).mul(0.09));
    const c: N = mix(heart, rim, smoothstep(0.5, 0.72, r));
    m.colorNode = c.mul(v).mul(this.on).mul(1.15);
    m.opacityNode = v.clamp(0, 1).mul(this.on);
    const wheel = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), m);
    wheel.renderOrder = -1;
    this.group.add(wheel);
    this.group.visible = false;
  }
  rest() {
    this.size = 0;
    this.group.visible = false;
  }
  free() {
    for (const o of this.group.children) (o as THREE.Mesh).geometry.dispose();
  }
  /** `head` leads the wheel, `root` is the group both live in. */
  update(show: number, head: THREE.Object3D, root: THREE.Object3D, facing: number, time: number, lying: boolean) {
    this.size += ((lying ? show * 0.55 : show) - this.size) * 0.2;
    this.on.value = this.size;
    this.clock.value = time;
    this.group.visible = this.size > 0.01;
    if (!this.group.visible) return;
    root.worldToLocal(head.getWorldPosition(this.p));
    this.group.position.set(this.p.x - facing * 0.06, this.p.y + 0.2, -0.42);
    this.group.scale.setScalar(0.55 + this.size * 0.45);
    this.group.rotation.y = facing * 0.28;
  }
}
