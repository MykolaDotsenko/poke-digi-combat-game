import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { BEASTS } from '../src/cast';
import { lookOf } from '../src/render/look';
import { CAST } from '../src/sim/types';

interface Gltf {
  nodes: { name?: string; children?: number[]; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[];
  scenes: { nodes: number[] }[];
  meshes: { primitives: { attributes: { POSITION: number }; material: number }[] }[];
  materials: { name: string }[];
  accessors: { min?: number[]; max?: number[] }[];
}
/** What is written at the head of a model: its bones and how far every part of it reaches. */
function read(name: string) {
  const b = gunzipSync(readFileSync(`src/assets/models/${name}.glb.gz`)),
    j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as Gltf,
    at = new Map<string, THREE.Vector3>();
  const walk = (i: number, up: THREE.Matrix4) => {
    const n = j.nodes[i],
      m = n.matrix
        ? new THREE.Matrix4().fromArray(n.matrix)
        : new THREE.Matrix4().compose(
            new THREE.Vector3(...((n.translation ?? [0, 0, 0]) as [number, number, number])),
            new THREE.Quaternion(...((n.rotation ?? [0, 0, 0, 1]) as [number, number, number, number])),
            new THREE.Vector3(...((n.scale ?? [1, 1, 1]) as [number, number, number])),
          );
    m.premultiply(up);
    if (n.name) at.set(n.name, new THREE.Vector3().setFromMatrixPosition(m));
    n.children?.forEach((c) => walk(c, m));
  };
  j.scenes[0].nodes.forEach((n) => walk(n, new THREE.Matrix4()));
  const eyes = j.meshes
    .flatMap((m) => m.primitives)
    .filter((p) => j.materials[p.material]?.name === 'iris')
    .map((p) => j.accessors[p.attributes.POSITION])
    .map(({ min, max }) => new THREE.Vector3(...min!.map((v, i) => (v + max![i]) / 2)))
    .filter((v) => v.z > 0);
  // a god carries more things that shine: the eye is the one next to the head
  const head = at.get('head')!;
  return { at, eye: eyes.sort((a, b) => a.distanceTo(head) - b.distanceTo(head))[0] };
}

/** The lids are painted where the face says the eye is. If a body has grown since and the face has not heard of it, nobody ever blinks. */
describe('the lids lie on the eyes', () => {
  for (const c of CAST) {
    const { face, limbs, toon } = lookOf(c),
      { sculpt } = BEASTS[c];
    it(`${c}: as a cub`, () => {
      const { eye } = read(sculpt.cub);
      if (!eye) return;
      const { at, size } = face.cub.eye;
      expect(Math.abs(at[1] - eye.y)).toBeLessThan(size[1] * 0.7);
      expect(Math.abs(at[2] - eye.z)).toBeLessThan(size[0] * 0.9);
    });
    for (const [form, name] of [
      ['body', sculpt.body],
      ['nano', sculpt.nano],
    ] as const)
      it(`${c}: ${form}`, () => {
        const { at: bones, eye } = read(name);
        if (!eye) return; // painted eyes have no place of their own in the model
        const all = limbs.all ?? 1,
          rise = (limbs.leg - 1) * all * (bones.get('legL')!.y - bones.get('footL')!.y),
          head = bones.get('head')!.y * all + rise,
          y = head + toon.head * (eye.y * all + rise - head),
          z = eye.z * all * toon.head,
          { at, size } = face[form].eye;
        expect(Math.abs(at[1] - y), `${at[1]} instead of ${y.toFixed(3)}`).toBeLessThan(size[1] * 0.7);
        expect(Math.abs(at[2] - z), `${at[2]} instead of ${z.toFixed(3)}`).toBeLessThan(size[0] * 0.9);
      });
  }
});
