import * as THREE from 'three/webgpu';
import { positionLocal, sin, uniform, vec3 } from 'three/tsl';
import type { N } from '../skin/parts';

const LINKS = 26,
  Z = new THREE.Vector3(0, 0, 1);
/** Svaroh's chain: links still hot from the anvil, from a ring in the sea to a collar behind the head. */
export class Chain {
  readonly group = new THREE.Group();
  private links: THREE.InstancedMesh;
  private collar: THREE.Mesh;
  private heat: N = uniform(1);
  private time: N = uniform(0);
  private mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.42, metalness: 0.75 });
  constructor() {
    this.mat.colorNode = vec3(0.3, 0.22, 0.17);
    this.mat.emissiveNode = vec3(1, 0.36, 0.07)
      .mul(this.heat)
      .mul(
        sin(this.time.mul(5).add((positionLocal as N).y.mul(9)))
          .mul(0.18)
          .add(0.7),
      ) as N;
    const link = new THREE.TorusGeometry(0.17, 0.052, 7, 14).scale(1, 1.5, 1);
    this.links = new THREE.InstancedMesh(link, this.mat, LINKS);
    this.links.frustumCulled = false;
    this.links.castShadow = true;
    this.collar = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.15, 10, 32), this.mat);
    this.collar.castShadow = true;
    this.group.add(this.links, this.collar);
    this.group.visible = false;
  }
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private r = new THREE.Quaternion();
  private p = new THREE.Vector3();
  private d = new THREE.Vector3();
  private one = new THREE.Vector3(1, 1, 1);
  /** From `a` to the neck at `b`, which runs along `along`; `taut` 0 hangs, 1 is straight as a string. */
  lay(a: THREE.Vector3, b: THREE.Vector3, along: THREE.Vector3, taut: number, time: number) {
    const sag = 1.6 * (1 - taut) + 0.05,
      way = (u: number, out: THREE.Vector3) => {
        out.lerpVectors(a, b, u).y -= Math.sin(Math.PI * u) * sag;
        out.y += Math.sin(time * 38 + u * 9) * 0.02 * taut;
        return out;
      };
    for (let i = 0; i < LINKS; i++) {
      const u = (i + 0.5) / LINKS;
      way(u + 0.02, this.d)
        .sub(way(u - 0.02, this.p))
        .normalize();
      way(u, this.p);
      this.q.setFromUnitVectors(this.one.set(0, 1, 0), this.d).multiply(this.r.setFromAxisAngle(this.one, (i % 2) * 1.57));
      this.m.compose(this.p, this.q, this.one.set(1, 1, 1));
      this.links.setMatrixAt(i, this.m);
    }
    this.links.instanceMatrix.needsUpdate = true;
    this.collar.position.copy(b);
    this.collar.quaternion.setFromUnitVectors(Z, along);
    this.time.value = time;
    this.heat.value += ((taut > 0.6 ? 1.5 : 0.55) - this.heat.value) * 0.08;
  }
  /** Just forged. */
  flare() {
    this.heat.value = 4;
  }
  dispose() {
    this.links.geometry.dispose();
    this.links.dispose();
    this.collar.geometry.dispose();
    this.mat.dispose();
  }
}
