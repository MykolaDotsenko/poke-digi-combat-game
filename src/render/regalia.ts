import type * as THREE from 'three/webgpu';
import type { CharId } from '../sim/types';
import { lookOf } from './look';
import { Smith, type Regalia } from './smith';

const made = new Map<CharId, Regalia>();
/** `model` must stand in its resting pose. */
export function forge(char: CharId, model: THREE.Object3D): Regalia {
  if (!made.has(char)) {
    const s = new Smith(model);
    lookOf(char).regalia(s);
    made.set(char, s.finish());
  }
  return made.get(char)!;
}
/** Frees the armour of a beast that has left the scene for good. */
export function melt(char: CharId) {
  const r = made.get(char);
  r?.gold.dispose();
  r?.stone.dispose();
  made.delete(char);
}
