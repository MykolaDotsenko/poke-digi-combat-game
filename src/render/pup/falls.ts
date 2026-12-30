import type { Pose } from './pose';

/** What a blow does to somebody small. */
export function struck(t: number, { zone, hard, side }: { zone: number; hard: boolean; side: number }): Pose {
  const u = Math.exp(-t / (hard ? 9 : 5)),
    a = hard ? 1.25 : 0.8;
  return {
    pitch: (zone < 2 ? 26 : -20) * u * a,
    yaw: side * 26 * u * a,
    roll: side * 12 * u * a,
    nod: (zone < 1 ? 40 : -16) * u * a,
    bend: 10 * u,
    sq: 0.94 - 0.1 * u,
    y: 0.12 * u * a,
    fr: 34 * u,
    fl: 20 * u,
    br: 20 * u,
    bl: 30 * u,
    ear: -56,
    jaw: 0.7 * u + 0.1,
    shut: 1,
    tail: -20 * u,
    wing: 0.8 * u,
    // the arms stay where the body was
    nearOut: 78 * u * a,
    farOut: 58 * u * a,
    elbow: 34 * u,
  };
}
export const flying = (t: number, side: number): Pose => ({
  pitch: 40 + t * 11,
  roll: side * 10,
  fr: 40,
  fl: 26,
  br: -36,
  bl: -24,
  wide: 24,
  ear: 30,
  jaw: 0.6,
  shut: 1,
  tail: 30,
  wing: 1,
  nearOut: 34 * Math.sin(t * 0.7),
  farOut: -34 * Math.sin(t * 0.7),
});
/** On its back with all paws up, which would be sweet if it had not lost. */
export const floored = (kick: number, bump: number): Pose => ({
  pitch: 180,
  roll: 14,
  bend: 8,
  nod: 22,
  fr: 26 + kick,
  fl: 8 - kick,
  br: -14 + kick,
  bl: 10 - kick,
  wide: 10,
  ear: 34,
  shut: 1,
  tail: -10,
  sq: 0.9 - bump * 0.12,
  y: bump * 0.1,
  wing: 0.5,
  nearOut: 20 + kick * 2,
  farOut: 36 - kick * 2,
  elbow: 30,
});
