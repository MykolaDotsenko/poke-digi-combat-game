import * as THREE from 'three/webgpu';
import { abs, atan, float, fract, length, mix, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import type { CharId } from '../sim/types';

/* TSL node types are loose, so the shader code below works on `any`. */
type N = any;

/** Divine stage: a wheel of light behind the shoulders. Storm wears a ring of bolts, ember a sun. */
export class Halo {
  readonly group = new THREE.Group();
  private on = uniform(0); private clock = uniform(0); private size = 0; private p = new THREE.Vector3();
  constructor(char: CharId) {
    const storm = char === 'zivra', m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const q: N = (uv() as N).sub(.5).mul(2), r: N = length(q), a: N = (atan(q.y, q.x) as N).div(Math.PI * 2), t: N = this.clock;
    const ring = (at: number, w: number): N => smoothstep(w, w * .35, abs(r.sub(at)));
    const cell = (k: number, spin: number): N => abs(fract(a.mul(k).add(t.mul(spin))).sub(.5)).mul(2);
    const rays: N = storm
      ? smoothstep(.04, 0, cell(8, .03).sub(float(1).sub(r).mul(.62))).mul(smoothstep(.61, .63, r))
        .add(smoothstep(.04, 0, abs(fract(a.mul(8).add(t.mul(.03)).add(.5)).sub(.5)).mul(2).sub(float(.8).sub(r).mul(.8))).mul(smoothstep(.61, .63, r)))
      : smoothstep(float(.86).sub(r).mul(2.4).add(.1), float(.86).sub(r).mul(2.4), cell(16, .05)).mul(smoothstep(.56, .6, r)).mul(smoothstep(.98, .8, r));
    const runes: N = smoothstep(.3, .22, cell(28, -.06)).mul(ring(.47, .035));
    const v: N = ring(.56, .022).add(ring(.4, .012).mul(.7)).add(rays.mul(.85)).add(runes.mul(.8)).add(smoothstep(.7, 0, r).mul(.09));
    const c: N = mix(vec3(1, .78, .32), storm ? vec3(.45, 1, .82) : vec3(1, .5, .14), smoothstep(.5, .72, r));
    m.colorNode = c.mul(v).mul(this.on).mul(1.15); m.opacityNode = v.clamp(0, 1).mul(this.on);
    const wheel = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), m); wheel.renderOrder = -1; this.group.add(wheel); this.group.visible = false;
  }
  /** `chest` leads the wheel, `root` is the group both live in. */
  update(show: number, chest: THREE.Object3D, root: THREE.Object3D, facing: number, time: number, lying: boolean) {
    this.size += ((lying ? show * .55 : show) - this.size) * .2; this.on.value = this.size; this.clock.value = time;
    this.group.visible = this.size > .01; if (!this.group.visible) return;
    root.worldToLocal(chest.getWorldPosition(this.p));
    this.group.position.set(this.p.x - facing * .22, this.p.y + .34, -.62); this.group.scale.setScalar(.55 + this.size * .45);
    this.group.rotation.y = facing * .28;
  }
}
