import type { Flight, Guise } from '../../render/avatar';

/** Two moments of a gallop: the back like a drawn bow, and the arrow. */
export const gathered: Flight = {
  at: [0, 0.03],
  pitch: -9,
  bones: {
    hips: [0],
    chest: [-15],
    neck: [6],
    head: [12],
    armR: [-38],
    armL: [-26],
    fore: [-26],
    paw: [-30],
    legR: [52],
    legL: [40],
    shin: [-14],
    foot: [20],
    tail1: [-12],
    tail2: [-14],
    jaw: [-6],
  },
};
export const stretched: Flight = {
  at: [0, 0.17],
  pitch: 5,
  bones: {
    chest: [7],
    neck: [-10],
    head: [-2],
    armR: [66],
    armL: [54],
    fore: [8],
    paw: [-26],
    legR: [-52],
    legL: [-40],
    shin: [-16],
    foot: [-34],
    tail1: [22],
    tail2: [10],
    jaw: [-24],
  },
};

/** Those who wait for the word: on four feet, the head low, looking past him at the other one. */
export const waiting: Flight = {
  at: [0, 0],
  pitch: 0,
  bones: { chest: [-5], neck: [-8], head: [10], armR: [6], armL: [-6], legR: [-6], legL: [7], tail1: [-10], tail2: [-6], jaw: [-3] },
};

/** He never turns into anything: he is already what he is. But those who answer him come in this shape. */
export const pack: Guise = { sculpt: 'siroman-pack', herd: [gathered, stretched, waiting], herdOf: 'night' };
