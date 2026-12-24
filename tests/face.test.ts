import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { blinking, CHANNELS, feel, plain, wear, type Mood } from '../src/render/face/mood';
import { lay, type Features } from '../src/render/face/muscles';
import { face as lynx } from '../src/kin/lynx/face';
import { face as drake } from '../src/kin/drake/face';
import { face as crane } from '../src/kin/crane/face';
import { face as desman } from '../src/kin/desman/face';
import { createWorld } from '../src/sim/world';

const FACES = { lynx, drake, crane, desman };
const MOODS: Mood[] = ['calm', 'keen', 'strike', 'rage', 'brace', 'pain', 'dread', 'out', 'weary', 'glad', 'proud', 'awe'];

describe('faces', () => {
  it('reads the feeling from the fight', () => {
    const [f, foe] = createWorld('zivra', 'kordrak').f;
    f.x = -5000;
    foe.x = 5000;
    const as = (o: Partial<typeof f>) => feel({ ...f, ...o }, { foe });
    expect(as({ state: 'idle' })).toBe('calm');
    expect(as({ state: 'idle', x: 4000 })).toBe('keen');
    expect(as({ state: 'idle', hp: 60 })).toBe('weary');
    expect(as({ state: 'hit' })).toBe('pain');
    expect(as({ state: 'blockstun' })).toBe('brace');
    expect(as({ state: 'ko', y: 0 })).toBe('out');
    expect(as({ state: 'win' })).toBe('glad');
    expect(feel({ ...f, state: 'idle' }, { foe: { ...foe, state: 'ko', hp: 0 } })).toBe('proud');
    expect(feel(f, { foe, held: true })).toBe('dread');
  });
  it('blinks now and then, not like a clock', () => {
    for (let who = 0; who < 4; who++) {
      const starts: number[] = [];
      let shut = 0,
        was = 0;
      for (let t = 0; t < 120; t += 1 / 60) {
        const b = blinking(t, who);
        expect(b).toBeGreaterThanOrEqual(0);
        expect(b).toBeLessThanOrEqual(1);
        if (b > 0.5) shut++;
        if (b > 0.5 && was <= 0.5) starts.push(t);
        was = b;
      }
      expect(starts.length).toBeGreaterThan(30);
      expect(shut / 7200).toBeLessThan(0.12);
      const gaps = starts.slice(1).map((t, i) => t - starts[i]);
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(1);
    }
  });
  it('keeps every feeling of every kin within what a face can do', () => {
    for (const { temper } of Object.values(FACES))
      for (const m of MOODS) {
        const l = wear(m, temper, plain());
        for (const c of CHANNELS) expect(Math.abs(l[c]), `${m} ${c}`).toBeLessThanOrEqual(c === 'gape' ? 26 : 1);
        for (const c of ['up', 'low', 'snarl', 'smile', 'wide', 'gape'] as const) expect(l[c]).toBeGreaterThanOrEqual(0);
      }
  });
  it('gives every body an eye, and muscles their own names', () => {
    for (const [kin, f] of Object.entries(FACES))
      for (const body of [f.cub, f.body, f.nano] as Features[]) {
        expect(Math.min(...body.eye.size), kin).toBeGreaterThan(0);
        const names = (body.muscles ?? []).map((m) => m.name);
        expect(new Set(names).size, kin).toBe(names.length);
      }
  });
  it('lays muscles without losing any of the skin', () => {
    const head = new THREE.Bone();
    head.name = 'head';
    const g = new THREE.SphereGeometry(0.3, 12, 8),
      n = g.attributes.position.count,
      weights = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) weights[i * 4] = 1;
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    const skin = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()),
      root = new THREE.Group();
    root.add(head, skin);
    skin.bind(new THREE.Skeleton([head]));
    lay(root, [{ name: 'brow', on: 'head', at: [0.25, 0.1, 0.1], reach: [0.15, 0.15, 0.15], does: { tilt: [0, -0.01, 0] } }]);
    expect(skin.skeleton.bones.map((b) => b.name).sort()).toEqual(['browL', 'browR', 'head']);
    const w = skin.geometry.attributes.skinWeight,
      j = skin.geometry.attributes.skinIndex;
    let taken = 0;
    for (let i = 0; i < n; i++) {
      const row = [w.getX(i), w.getY(i), w.getZ(i), w.getW(i)];
      expect(row.reduce((a, b) => a + b)).toBeCloseTo(1, 4);
      [j.getX(i), j.getY(i), j.getZ(i), j.getW(i)].forEach((b, k) => b && (taken += row[k]));
    }
    expect(taken).toBeGreaterThan(0.5);
  });
});
