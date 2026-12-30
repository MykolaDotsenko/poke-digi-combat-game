import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { hinge } from '../src/render/face/mood';
import { god } from '../src/kin/god/look';

interface Gltf {
  meshes: { primitives: { material: number; attributes: { POSITION: number } }[] }[];
  materials: { name: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }[];
  accessors: { min?: number[]; max?: number[] }[];
}
const read = (name: string) => {
  const b = gunzipSync(readFileSync(`src/assets/models/${name}.glb.gz`));
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as Gltf;
};
const GODS = ['perun', 'veles', 'dazhboh', 'mokosha', 'svaroh', 'morana'];

describe('The mouth of a god', () => {
  it('has a dark hollow and a tongue in both bodies, all of it inside the head', () => {
    for (const name of GODS.flatMap((g) => [g, g + '3'])) {
      const j = read(name),
        parts = (m: string) => j.meshes.flatMap((q) => q.primitives).filter((p) => j.materials[p.material]?.name === m),
        [tongue] = parts('tongue'),
        dark = j.materials.find((m) => m.name === 'mouth')!.pbrMetallicRoughness!.baseColorFactor!;
      expect(tongue, name).toBeTruthy();
      // one paint for the whole body: nobody else may take this name and make the hollow bright
      expect(Math.max(...dark.slice(0, 3)), name).toBeLessThan(0.15);
      const t = j.accessors[tongue.attributes.POSITION],
        [bag] = parts('mouth')
          .map((p) => j.accessors[p.attributes.POSITION])
          .sort((a, b) => b.max![1] - b.min![1] - (a.max![1] - a.min![1]));
      expect(bag.max![1] - bag.min![1], name).toBeGreaterThan(0.03);
      expect(t.min![1], name).toBeGreaterThan(bag.min![1] - 0.004);
      expect(t.max![1], name).toBeLessThan(bag.max![1]);
      expect(t.max![0], name).toBeLessThan(bag.max![0] + 0.002);
    }
  });
  it('never opens beyond what a jaw can do, and never bites through its own lip', () => {
    const most = god.body!.jaw!;
    let was = 0;
    for (let d = -1; d >= -60; d--) {
      const a = hinge(d, most);
      expect(a).toBeLessThan(was);
      expect(a).toBeGreaterThan(-most);
      was = a;
    }
    expect(hinge(-2, most)).toBeCloseTo(-2, 0);
    expect(hinge(3, most)).toBe(0);
    // beasts keep the jaws they had
    expect(hinge(-40)).toBe(-40);
    expect(hinge(3)).toBe(3);
  });
});
