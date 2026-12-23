import { P, mix, type Poses } from '../../render/poses';
import { poses as light } from '../lynx/poses';

/**
 * The crane. Upright, long and quiet: weight on one leg, the arms are wings with the elbows heavy, the neck does what other beasts do with a fist.
 * Whatever is not listed here he shares with the lighter of the other two.
 */
function build(): Poses {
  const base = light;
  const idle = P({ hips: [0, 0, 24], spine: [-2], chest: [-3, 0, 14], head: [4, 0, -28], armF: [72, 24], foreF: [30], handF: [-26], armN: [-26, 38], foreN: [72], handN: [-20], legN: [-16, 10], shinN: [-24], legF: [26, 6], shinF: [-24] });
  const air = mix(idle, { hips: [-12, 0, 10], spine: [2], chest: [4], head: [14], armN: [20, 96], foreN: [14], handN: [8], armF: [34, 92], foreF: [12], handF: [8], legN: [-34, 6], shinN: [-26], legF: [-8, 4], shinF: [-48], footN: [-58], footF: [-52] }, { free: true });
  const low = P({ hips: [-26, 0, 20], spine: [-8], chest: [-4, 0, 14], head: [30, 0, -18], armF: [64, 30], foreF: [34], handF: [-20], armN: [-34, 44], foreN: [60], handN: [-10], legN: [10, 18], shinN: [-112], legF: [98, 12], shinF: [-108] });
  const all: Poses = {
    ...base, idle, air, crouch: low,
    standA: idle,
    /** the breath before a blow: one leg, one long line from claw to claw */
    standB: P({ hips: [2, 0, 16], spine: [0], chest: [-2, 0, 10], head: [0, 0, -20], armF: [88, 30], foreF: [10], handF: [-38], armN: [-62, 44], foreN: [26], handN: [-34], legF: [-3, 2], shinF: [-4], legN: [84, 8], shinN: [-122], footN: [-34] }, { up: 'N' }),
    windup: mix(idle, { hips: [8, 0, 40], chest: [6, 0, 34], head: [0, 0, -50], armN: [-70, 34], foreN: [70] }),
    guard: mix(idle, { hips: [6, 0, 30], spine: [-4], chest: [-8, 0, 18], head: [-2, 0, -30], armN: [66, -18], foreN: [104], handN: [-10], armF: [84, -12], foreF: [86], handF: [-10], legN: [-20, 10], shinN: [-36], legF: [38, 6], shinF: [-40] }, { squint: .4 }),
    crouchGuard: mix(low, { armN: [70, -14], foreN: [96], armF: [86, -12], foreF: [80], head: [12] }, { squint: .4 }),
    coilA: low, coilB: mix(low, { hips: [-30, 0, 16], armF: [72, 28], foreF: [26], armN: [-42, 46], legF: [102, 12], shinF: [-114] }), coilG: P({ armN: [98, -14], foreN: [104], armF: [112, -10], foreF: [84] }),
    prejump: mix(low, { armN: [-20, 88], foreN: [30], armF: [-10, 84], foreF: [28] }),
    soar: mix(air, { hips: [-4, 0, 10], spine: [6], chest: [10], head: [18], armN: [-20, 60], foreN: [10], handN: [-20], armF: [-6, 58], foreF: [10], handF: [-20], legN: [-24, 4], shinN: [-10], legF: [-8, 4], shinF: [-20] }),
    hang: mix(air, { armN: [16, 104], armF: [30, 100] }),
    reach: mix(air, { hips: [-6], armN: [30, 118], foreN: [20], armF: [42, 112], foreF: [18], legN: [14, 8], shinN: [-22], legF: [36, 6], shinF: [-26], footN: [-10], footF: [-8] }),
    settle: mix(low, { hips: [-30, 0, 18], armN: [10, 78], foreN: [24], armF: [40, 70], foreF: [20], head: [36] }),
    gather: mix(low, { hips: [-36, 0, 14], armN: [-60, 26], foreN: [30], armF: [-40, 24], foreF: [30], head: [40] }),
    /** a glide a hand above the ice, wings swept back */
    bound: mix(air, { hips: [-58, 0, 8], spine: [4], chest: [4], head: [52], armN: [-50, 40], foreN: [12], armF: [-34, 40], foreF: [12], legN: [-20, 6], shinN: [-8], legF: [34, 6], shinF: [-60] }, { free: true, lift: .10 }),
    brake: mix(low, { hips: [2, 0, 26], spine: [2], chest: [6], head: [4, 0, -24], armN: [40, 84], foreN: [20], armF: [56, 78], foreF: [16], legN: [-10, 14], shinN: [-60], legF: [64, 8], shinF: [-44] }),
    sit: mix(air, { hips: [14], armN: [70, 70], foreN: [20], armF: [80, 66], foreF: [18], legN: [40, 8], shinN: [-60], legF: [60, 6], shinF: [-70] }, { free: true }),
    over: mix(air, { hips: [22], spine: [6], chest: [8], head: [-10], armN: [96, 70], foreN: [6], armF: [104, 66], foreF: [6], legN: [44, 6], shinN: [-20], legF: [62, 6], shinF: [-34] }, { free: true, lift: .34 }),
    whip: mix(air, { hips: [4], armN: [20, 110], armF: [34, 106], legN: [6, 8], shinN: [-24], legF: [30, 6], shinF: [-30] }, { free: true, lift: .16 }),
    dash: mix(idle, { hips: [-30], head: [30], armN: [-60, 24], foreN: [14], armF: [-46, 24], foreF: [14], legN: [-40], shinN: [-12], legF: [60], shinF: [-54] }),
    backdash: mix(air, { hips: [18], armN: [80, 60], armF: [92, 56], legN: [20], shinN: [-30], legF: [44], shinF: [-40] }, { free: true, lift: .2 }),
    surge: P({ hips: [4], spine: [8], chest: [12], head: [16], jaw: [-22], armN: [20, 118], foreN: [6], handN: [14], armF: [30, 114], foreF: [6], handF: [14], legN: [-6, 8], shinN: [-10], legF: [58, 8], shinF: [-104], footF: [-30] }, { squint: .2, up: 'F' }),
    win: P({ hips: [2, 0, 18], spine: [2], chest: [4, 0, 10], head: [10, 0, -10], jaw: [-6], armN: [6, 30], foreN: [40], handN: [-20], armF: [14, 28], foreF: [44], handF: [-20], legF: [-3, 2], shinF: [-4], legN: [84, 8], shinN: [-126], footN: [-30] }, { up: 'N' }),
    // Spears: the tip of a wing goes in a straight line, the other wing opens behind it.
    lightW: mix(idle, { hips: [2, 0, 14], chest: [0, 0, 6], head: [4, 0, -14], armF: [40, 8], foreF: [104], handF: [-30] }),
    light: mix(idle, { hips: [-8, 0, 2], chest: [-6, 0, -10], head: [12, 0, 8], armF: [94, -4], foreF: [2], handF: [2], armN: [-66, 40], foreN: [20], legN: [-34, 8], shinN: [-10], legF: [44, 6], shinF: [-40] }),
    light2W: mix(idle, { hips: [-4, 0, 26], chest: [-2, 0, 20], head: [8, 0, -34], armN: [10, 16], foreN: [118], handN: [-30], armF: [60, 10], foreF: [40] }),
    light2: mix(idle, { hips: [-12, 0, -22], chest: [-8, 0, -40], head: [18, 0, 46], armN: [96, -10], foreN: [2], handN: [2], armF: [-54, 34], foreF: [20], legN: [-44, 8], shinN: [-6], legF: [52, 6], shinF: [-48] }),
    /** the long leg: knee first, then the whole line from the hip */
    heavyW: mix(idle, { hips: [12, 0, 14], spine: [2], chest: [2], head: [-6, 0, -16], armN: [-30, 74], foreN: [30], armF: [30, 70], foreF: [30], legN: [104, 6], shinN: [-128], footN: [-20], legF: [-10, 2], shinF: [-4] }, { up: 'N' }),
    heavy: mix(idle, { hips: [30, 0, -22], spine: [6], chest: [4, 0, -10], head: [-20, 0, 22], jaw: [-10], armN: [-40, 84], foreN: [8], armF: [14, 88], foreF: [8], legN: [66, 2], shinN: [-2], footN: [-46], legF: [-32, 2], shinF: [-4] }, { up: 'N' }),
    lowW: mix(low, { legN: [70, 8], shinN: [-128], legF: [70, 10], shinF: [-96], head: [24] }, { up: 'N' }),
    low: mix(low, { hips: [2, 0, -12], spine: [-6], chest: [-6], head: [2, 0, 12], legN: [44, 2], shinN: [-2], footN: [-40], legF: [74, 12], shinF: [-112], armN: [-50, 70], foreN: [16], armF: [40, 70], foreF: [16] }, { up: 'N' }),
    sweepW: mix(low, { hips: [-36, 0, 0], head: [40], armN: [10, 90], foreN: [20], armF: [20, 90], foreF: [20], legN: [60, 14], shinN: [-116], legF: [108, 10], shinF: [-120] }),
    sweep: mix(low, { hips: [-44, 0, 0], spine: [-4], chest: [0], head: [40], jaw: [-10], armN: [8, 96], foreN: [6], armF: [14, 96], foreF: [6], legN: [-34, 6], shinN: [-2], footN: [-30], legF: [122, 12], shinF: [-128] }),
    /** the crane's own kick, straight up past the opponent's chin */
    liftW: mix(low, { hips: [-20, 0, 10], armN: [-10, 96], foreN: [10], armF: [0, 92], foreF: [10], legN: [-20, 10], shinN: [-80] }),
    lift: mix(idle, { hips: [18, 0, -8], spine: [4], chest: [4], head: [-14, 0, 8], jaw: [-16], armN: [-30, 104], foreN: [6], armF: [-10, 100], foreF: [6], legN: [128, 2], shinN: [-4], footN: [-20], legF: [-18, 2], shinF: [-2], footF: [-20] }, { up: 'N', lift: .06 }),
    airLight: mix(air, { hips: [-20, 0, -14], chest: [-8, 0, -30], head: [26, 0, 34], armN: [72, 0], foreN: [2], handN: [0], armF: [-40, 80], foreF: [8] }),
    airHeavyW: mix(air, { hips: [10], legN: [84], shinN: [-128], legF: [30], shinF: [-90] }),
    airHeavy: mix(air, { hips: [14, 0, -18], head: [-4, 0, 18], legN: [50, 0], shinN: [0], footN: [-46], legF: [30], shinF: [-118], armN: [-20, 104], armF: [0, 100], jaw: [-12] }),
    /** a feather is drawn from the other wing like an arrow */
    shotW: mix(idle, { hips: [8, 0, 40], spine: [2], chest: [2, 0, 36], head: [0, 0, -56], armN: [70, -30], foreN: [122], handN: [-20], armF: [92, 2], foreF: [4], handF: [-20], legN: [-10, 10], shinN: [-40], legF: [34, 6], shinF: [-30] }),
    shot: mix(idle, { hips: [-14, 0, -26], chest: [-8, 0, -40], head: [18, 0, 50], armN: [92, 6], foreN: [2], handN: [-24], armF: [-64, 44], foreF: [14], legN: [-46, 8], shinN: [-6], legF: [54, 6], shinF: [-50] }),
    /** on one skate, the neck drawn like a bow, then nothing but beak */
    rushW: mix(idle, { hips: [-10, 0, 20], spine: [4], chest: [8], head: [10, 0, -10], armN: [-40, 70], foreN: [20], armF: [-30, 66], foreF: [20], legN: [14, 10], shinN: [-86], legF: [66, 8], shinF: [-86] }),
    rush: mix(idle, { hips: [-62, 0, 4], spine: [-8], chest: [-6], head: [54], jaw: [-2], armN: [-46, 34], foreN: [6], armF: [-38, 34], foreF: [6], legN: [-22, 4], shinN: [-6], footN: [-60], legF: [92, 6], shinF: [-64] }, { up: 'N' }),
    /** the wing goes down to the ice, and the ice stands up */
    riseW: mix(idle, { hips: [6, 0, 16], spine: [4], chest: [8], head: [-4, 0, -14], armN: [150, 30], foreN: [16], handN: [20], armF: [30, 70], foreF: [20], legN: [80, 8], shinN: [-116], footN: [-30], legF: [-8, 2], shinF: [-4] }, { up: 'N' }),
    rise2: mix(low, { hips: [-40, 0, -8], spine: [-14], chest: [-10, 0, -20], head: [52, 0, 24], armN: [66, 6], foreN: [2], handN: [30], armF: [-50, 70], foreF: [10], legN: [-20, 14], shinN: [-70], legF: [104, 10], shinF: [-96] }),
    diveW: mix(air, { hips: [6], spine: [-6], chest: [-4], head: [6], armN: [40, 112], foreN: [20], armF: [50, 108], foreF: [18], legN: [96, 6], shinN: [-128], legF: [104, 6], shinF: [-130] }, { free: true }),
    dive: mix(air, { hips: [34, 0, -8], spine: [4], chest: [4], head: [-24], jaw: [-20], armN: [-40, 64], foreN: [6], armF: [-30, 60], foreF: [6], legN: [16, 2], shinN: [-2], footN: [-50], legF: [30, 6], shinF: [-34], footF: [-50] }, { free: true }),
    /** absolute stillness; only the feathers move */
    still: P({ hips: [2, 0, 8], spine: [0], chest: [0, 0, 4], head: [-6, 0, -10], armF: [58, 6], foreF: [98], handF: [-30], armN: [-20, 26], foreN: [30], handN: [-20], legF: [-3, 2], shinF: [-4], legN: [88, 6], shinN: [-128], footN: [-30] }, { up: 'N', squint: .75 }),
    reply: mix(idle, { hips: [-16, 0, -40], spine: [-4], chest: [-4, 0, -52], head: [16, 0, 72], jaw: [-22], armN: [96, 20], foreN: [2], handN: [6], armF: [-30, 88], foreF: [6], legN: [-54, 8], shinN: [-4], legF: [64, 8], shinF: [-58] }),
    crownW: mix(idle, { hips: [8], spine: [6], chest: [10], head: [-10], armN: [166, 26], foreN: [8], handN: [20], armF: [172, 24], foreF: [8], handF: [20], legN: [84, 8], shinN: [-120], footN: [-30], legF: [-10, 2], shinF: [-2], footF: [-16] }, { up: 'N' }),
    crown: mix(idle, { hips: [-26], spine: [-12], chest: [-10], head: [38], jaw: [-20], armN: [66, 12], foreN: [2], handN: [16], armF: [70, 12], foreF: [2], handF: [16], legN: [-40, 10], shinN: [-20], legF: [82, 8], shinF: [-78] }),
    lungeW: mix(low, { armN: [-60, 40], foreN: [10], armF: [-50, 40], foreF: [10] }),
    lunge: mix(idle, { hips: [44, 0, -14], spine: [-2], chest: [-4], head: [-24], jaw: [-12], armN: [-60, 60], foreN: [6], armF: [-20, 80], foreF: [6], legN: [52, 2], shinN: [-2], footN: [-40], legF: [40, 8], shinF: [-108] }, { up: 'N' }),
    wingW: mix(idle, { hips: [4, 0, 48], chest: [2, 0, 46], head: [2, 0, -72], armN: [-40, 60], foreN: [30], armF: [70, 10], foreF: [50], legN: [-6, 12], shinN: [-46], legF: [40, 8], shinF: [-44] }),
    wing: mix(idle, { hips: [-14, 0, -34], chest: [-8, 0, -50], head: [18, 0, 64], jaw: [-14], armN: [104, 8], foreN: [2], handN: [8], armF: [-40, 80], foreF: [6], legN: [-50, 8], shinN: [-6], legF: [60, 6], shinF: [-54] }),
    stepW: mix(idle, { hips: [4], armN: [-30, 80], foreN: [16], armF: [10, 80], foreF: [16], legN: [90, 4], shinN: [-128], footN: [-20], legF: [-6, 2], shinF: [-6] }, { up: 'N' }),
    step: mix(idle, { hips: [16, 0, -14], head: [-6, 0, 14], armN: [-34, 88], foreN: [6], armF: [6, 88], foreF: [6], legN: [66, 2], shinN: [-2], footN: [-46], legF: [-18, 2], shinF: [-4] }, { up: 'N' }),
    scrapeW: mix(idle, { hips: [-4], legN: [-40, 6], shinN: [-60], footN: [-30], legF: [24, 6], shinF: [-40], armN: [40, 80], armF: [50, 76] }, { up: 'N' }),
    scrape: mix(idle, { hips: [10, 0, -14], head: [0, 0, 14], armN: [-50, 76], foreN: [8], armF: [10, 84], foreF: [8], legN: [36, 2], shinN: [-2], footN: [-36], legF: [16, 6], shinF: [-52] }, { up: 'N' }),
    whirlW: mix(idle, { hips: [-6, 0, 0], armN: [40, 10], foreN: [100], armF: [48, 10], foreF: [96], legN: [-10, 10], shinN: [-50], legF: [40, 8], shinF: [-50] }),
    whirl: mix(idle, { hips: [-6, 0, 0], spine: [2], chest: [4], head: [6], jaw: [-18], armN: [10, 94], foreN: [2], handN: [4], armF: [10, 94], foreF: [2], handF: [4], legN: [70, 8], shinN: [-116], footN: [-30], legF: [-4, 2], shinF: [-4], footF: [-16] }, { up: 'N' }),
    pierceW: mix(idle, { hips: [14, 0, 22], spine: [6], chest: [10], head: [6, 0, -18], armN: [10, 84], foreN: [16], armF: [24, 80], foreF: [16], legN: [-6, 10], shinN: [-54], legF: [30, 6], shinF: [-60] }),
    pierce: mix(idle, { hips: [-46, 0, -4], spine: [-10], chest: [-8], head: [46], jaw: [-4], armN: [-56, 50], foreN: [6], armF: [-44, 48], foreF: [6], legN: [-34, 6], shinN: [-4], legF: [94, 6], shinF: [-78] }),
    superW: mix(idle, { hips: [6, 0, 34], spine: [4], chest: [6, 0, 26], head: [-4, 0, -40], armN: [-70, 60], foreN: [10], armF: [96, 10], foreF: [6], legN: [-6, 10], shinN: [-46], legF: [40, 6], shinF: [-46] }),
    stabA: mix(idle, { hips: [-14, 0, -28], chest: [-8, 0, -46], head: [18, 0, 58], armN: [100, -8], foreN: [2], handN: [0], armF: [-60, 40], foreF: [30], legN: [-48, 8], shinN: [-6], legF: [58, 6], shinF: [-52] }),
    stabB: mix(idle, { hips: [-14, 0, 30], chest: [-8, 0, 40], head: [18, 0, -54], armF: [98, -8], foreF: [2], handF: [0], armN: [-60, 40], foreN: [30], legN: [-44, 8], shinN: [-10], legF: [60, 6], shinF: [-54] }),
    superE: mix(idle, { hips: [22, 0, -20], spine: [6], chest: [6], head: [-16, 0, 18], jaw: [-26], armN: [-20, 110], foreN: [4], armF: [0, 106], foreF: [4], legN: [112, 2], shinN: [-2], footN: [-30], legF: [-24, 2], shinF: [-2], footF: [-24] }, { up: 'N' }),
    sky: mix(air, { hips: [8], spine: [10], chest: [14], head: [10], jaw: [-20], armN: [20, 134], foreN: [6], armF: [30, 130], foreF: [6] }),
    cometA: mix(air, { hips: [-10, 0, -18], chest: [-10, 0, -30], head: [2, 0, 26], armN: [70, 20], foreN: [4], handN: [10], armF: [10, 124], foreF: [10] }),
    cometB: mix(air, { hips: [-8, 0, 24], chest: [-10, 0, 34], head: [2, 0, -30], armF: [74, 20], foreF: [4], handF: [10], armN: [0, 124], foreN: [10] }),
    /** after a blow that settled everything */
    land: mix(low, { hips: [-20, 0, 24], head: [18, 0, -20], armN: [-30, 88], foreN: [6], armF: [30, 84], foreF: [6], legN: [-20, 14], shinN: [-70], legF: [88, 10], shinF: [-86] }),
    stop: mix(idle, { hips: [4, 0, 26], armN: [20, 88], foreN: [10], armF: [34, 84], foreF: [10], legN: [-14, 12], shinN: [-44], legF: [54, 8], shinF: [-46] }),
    skate: mix(idle, { hips: [-14, 0, 10], spine: [2], chest: [4], head: [14, 0, -10], armN: [-20, 88], foreN: [8], armF: [-6, 84], foreF: [8], legF: [12, 4], shinF: [-22], legN: [-46, 6], shinN: [-14], footN: [-50] }, { up: 'N' }),
    draw: mix(idle, { hips: [-34, 0, -14], spine: [-6], chest: [-4, 0, -40], head: [38, 0, 40], armN: [94, 20], foreN: [2], handN: [0], armF: [-50, 80], foreF: [4], legN: [-52, 6], shinN: [-6], legF: [80, 6], shinF: [-64] }),
    finaleW: mix(idle, { hips: [2, 0, 16], spine: [2], chest: [4], head: [-2, 0, -14], armN: [10, 118], foreN: [6], armF: [20, 114], foreF: [6], legF: [-3, 2], shinF: [-4], legN: [84, 8], shinN: [-122], footN: [-30] }, { up: 'N', squint: .5 }),
    gYank: mix(idle, { hips: [-10], armN: [88, 14], foreN: [16], armF: [92, 14], foreF: [16], legN: [10, 10], shinN: [-70], legF: [50, 6], shinF: [-66] }),
    gBeatA: mix(air, { hips: [-6], armN: [60, 60], foreN: [20], armF: [66, 56], foreF: [20], legN: [-20, 6], shinN: [-30], legF: [10, 6], shinF: [-60] }, { free: true }),
    gBeatB: mix(air, { hips: [-14], armN: [70, 24], foreN: [10], armF: [76, 22], foreF: [10], legN: [-34, 6], shinN: [-12], legF: [-6, 6], shinF: [-34] }, { free: true }),
    gTurn: mix(air, { hips: [-110], spine: [-6], chest: [-6], head: [20], armN: [112, 14], foreN: [4], armF: [116, 14], foreF: [4], legN: [-10, 6], shinN: [-20], legF: [6, 6], shinF: [-40] }, { free: true }),
  };
  for (const [n, p] of Object.entries(all)) if (n.endsWith('W') && !(n in base)) p.push ??= -.09;
  return all;
}
export const poses = build();
