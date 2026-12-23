import { P, mix, stock } from '../../render/poses';

/** A heavy body: open palms, low hips, the whole trunk behind every blow. */
export const poses = stock({
  idle: P({ hips: [-6, 0, 12], spine: [-6], chest: [-4, 0, 14], head: [12, 0, -8], armN: [32, 26], foreN: [72], armF: [48, 20], foreF: [70], legN: [-20, 14], shinN: [-24], legF: [38, 8], shinF: [-40] }),
  body: ({ idle }) => ({
    // Loose and low: open palms, one high and one by the belly, trading places like water.
    standA: P({ hips: [4, 4, 22], spine: [-4, -3], chest: [-2, 4, 26], head: [4, -4, -20], armF: [78, 20], foreF: [62], handF: [26], armN: [22, 34], foreN: [84], handN: [18], legN: [14, 24], shinN: [-74], legF: [46, 16], shinF: [-50] }),
    standB: P({ hips: [-8, -4, 8], spine: [-6, 3], chest: [-6, -4, 2], head: [22, 4, -4], armF: [44, 30], foreF: [74], handF: [30], armN: [60, 26], foreN: [104], handN: [24], legN: [-22, 24], shinN: [-48], legF: [64, 16], shinF: [-78] }),
    soar: P({ hips: [-14, 0, 10], spine: [8], chest: [12, 0, 6], head: [10, 0, -6], armN: [128, 34], foreN: [46], armF: [146, 30], foreF: [34], legN: [-34, 14], shinN: [-34], legF: [18, 12], shinF: [-52], footN: [-40], footF: [-34], jaw: [-16] }, { free: true }),
    hang: P({ hips: [-8, 0, 12], spine: [-12], chest: [-10, 0, 6], head: [22, 0, -6], armN: [34, 74], foreN: [52], armF: [64, 66], foreF: [48], legN: [96, 12], shinN: [-116], legF: [112, 14], shinF: [-112], footN: [-14], footF: [-10], jaw: [-22] }, { free: true }),
    reach: P({ hips: [-10, 0, 14], spine: [-8], chest: [-8, 0, 8], head: [22, 0, -8], armN: [6, 62], foreN: [44], armF: [52, 56], foreF: [40], legN: [-6, 26], shinN: [-34], legF: [46, 18], shinF: [-44], footN: [-8], footF: [-4], jaw: [-10] }, { free: true }),
    settle: P({ hips: [-34, 0, 18], spine: [-16], chest: [-12, 0, 12], head: [44, 0, -12], armN: [40, 34], foreN: [22], armF: [64, 40], foreF: [34], legN: [18, 34], shinN: [-108], legF: [96, 26], shinF: [-104], jaw: [-12] }),
    coilA: P({ hips: [-20, 0, 18], spine: [-12, 3], chest: [-10, 0, 14], head: [32, 0, -14], armN: [42, 42], foreN: [40], handN: [20], armF: [60, 26], foreF: [70], handF: [26], legN: [16, 34], shinN: [-106], legF: [88, 26], shinF: [-104] }),
    coilB: P({ hips: [-24, 0, 12], spine: [-14, -3], chest: [-12, 0, 6], head: [38, 0, -8], armN: [50, 38], foreN: [54], handN: [26], armF: [48, 32], foreF: [84], handF: [30], legN: [8, 34], shinN: [-98], legF: [96, 26], shinF: [-112] }),
    coilG: P({ armN: [104, -16], foreN: [92], armF: [116, -12], foreF: [80] }),
    drive: P({ hips: [-34, 0, 26], spine: [-10], chest: [-8, 0, 22], head: [38, 0, -22], armN: [-34, 34], foreN: [70], armF: [78, 6], foreF: [92], legN: [-44, 12], shinN: [-24], legF: [72, 10], shinF: [-62], jaw: [-14] }),
    sit: P({ hips: [18, 0, 10], spine: [-24], chest: [-20], head: [-4], armN: [54, 26], foreN: [60], armF: [66, 22], foreF: [56], legN: [66, 20], shinN: [-112], legF: [92, 16], shinF: [-108] }, { free: true, lift: -.3 }),
    ball: P({ hips: [0], spine: [-38], chest: [-34], head: [-24], armN: [64, 14], foreN: [96], armF: [76, 12], foreF: [90], legN: [112, 16], shinN: [-128], legF: [120, 12], shinF: [-130], footN: [-10], footF: [-10] }, { free: true, lift: -.2, squint: .6 }),
    riseA: P({ hips: [0, 0, 26], spine: [-24], chest: [-18, 0, 20], head: [-14, 0, -16], jaw: [-12], armN: [-46, 34], foreN: [10], armF: [50, 24], foreF: [60], legN: [44, 20], shinN: [-46], legF: [78, 14], shinF: [-104] }, { free: true, squint: .6 }),
    riseB: P({ hips: [-40, 0, 24], spine: [-20], chest: [-12, 0, 20], head: [44, 0, -20], jaw: [-18], armN: [56, 20], foreN: [4], handN: [-20], armF: [44, 34], foreF: [72], legN: [16, 20], shinN: [-118], legF: [108, 14], shinF: [-104] }, { free: true, lift: -.3 }),
    guard: mix(idle, { hips: [-2, 0, 14], spine: [-6], chest: [-10, 0, 12], head: [2, 0, -10], armN: [58, -26], foreN: [96, 0, 0], armF: [72, -20], foreF: [84], legN: [-22, 20], shinN: [-46], legF: [50, 14], shinF: [-56] }, { squint: .5 }),
  }),
  strikes: ({ idle, windup, crouch, air }) => ({
    heavyW: mix(windup, { hips: [10, 0, 44], chest: [12, 0, 40], armN: [-84, 40], foreN: [70], jaw: [-10] }),
    heavy: mix(idle, { hips: [-20, 0, -34], spine: [-10], chest: [-14, 0, -52], head: [30, 0, 60], jaw: [-26], armN: [92, -10], foreN: [10], armF: [-20, 40], foreF: [80], legN: [-58, 10], shinN: [-6], legF: [62], shinF: [-62] }),
    /** the turn itself comes from motion.ts; these are the coil and the low, open body that carries the tail round */
    sweepW: mix(crouch, { hips: [-26, 0, 0], spine: [-16], chest: [-12, 0, -24], head: [30, 0, 26], jaw: [-12], armN: [64, -6], foreN: [76], armF: [-30, 44], foreF: [50], legN: [2, 20], shinN: [-92], legF: [92, 16], shinF: [-104] }),
    sweep: mix(crouch, { hips: [-30, 0, 0], spine: [-8], chest: [-4, 0, 26], head: [30, 0, 34], jaw: [-34], armN: [34, 74], foreN: [18], armF: [30, 74], foreF: [22], legN: [-18, 30], shinN: [-58], legF: [98, 18], shinF: [-98] }),
    liftW: mix(crouch, { hips: [-30, 0, 24], chest: [-14, 0, 30], armN: [-40, 20], foreN: [40] }),
    lift: mix(idle, { hips: [10, 0, -10], spine: [12], chest: [12, 0, -30], head: [30], jaw: [-34], armN: [158, 0], foreN: [16], armF: [-20, 30], foreF: [70], legN: [-22], shinN: [-6], legF: [16], shinF: [-14] }),
    airHeavyW: mix(air, { hips: [16], armN: [172, 14], foreN: [30], armF: [166, 14], foreF: [30] }),
    airHeavy: mix(air, { hips: [-46], spine: [-10], head: [40], jaw: [-28], armN: [66, -6], foreN: [10], armF: [74, -6], foreF: [10], legN: [-30], shinN: [-50], legF: [10], shinF: [-60] }),
    shotW: mix(idle, { hips: [15, 0, -8], spine: [10], chest: [16], head: [24], jaw: [-8], armN: [-58, 46], foreN: [64], armF: [-36, 52], foreF: [68], legN: [-34, 18], shinN: [-30], legF: [26, 14], shinF: [-58] }),
    shot: mix(idle, { hips: [-22], spine: [-10], chest: [-6], head: [38], jaw: [-60], armN: [-74, 42], foreN: [22], armF: [-60, 48], foreF: [26], legN: [-38, 16], shinN: [-8], legF: [74, 12], shinF: [-66] }),
    /** coiled on the back leg, claws dragging */
    rushW: mix(idle, { hips: [-32, 0, 16], spine: [-16], chest: [-12], head: [-4], armN: [-26, 34], foreN: [46], armF: [-8, 34], foreF: [52], legN: [8, 14], shinN: [-62], legF: [98, 8], shinF: [-92] }),
    /** trunk and arms of the charge; the legs run */
    rush: mix(idle, { spine: [-20], chest: [-14], head: [-18], armN: [-34, 32], foreN: [70], armF: [-24, 32], foreF: [78] }),
    toss: mix(idle, { hips: [8, 0, 6], spine: [12], chest: [18], head: [34], jaw: [-42], armN: [-46, 52], foreN: [34], armF: [-20, 52], foreF: [30], legN: [-42, 14], shinN: [-10], legF: [34, 8], shinF: [-58] }),
    skid: mix(idle, { hips: [12, 0, 10], spine: [-12], chest: [-10], head: [10], jaw: [-20], armN: [30, 54], foreN: [36], armF: [64, 40], foreF: [30], legN: [-22, 14], shinN: [-66], legF: [44, 8], shinF: [-26] }),
    /** the stomp: knee to the chest, weight thrown back on one leg */
    riseW: mix(idle, { hips: [16, 0, -8], spine: [8], chest: [12], head: [2], jaw: [-28], armN: [-18, 64], foreN: [66], armF: [44, 60], foreF: [58], legN: [126, 20], shinN: [-84], footN: [-6], legF: [-14, 8], shinF: [-10] }, { up: 'N' }),
    /** and down: everything lands on the front foot, fists clenched low */
    rise2: mix(idle, { hips: [-34, 0, -4], spine: [-16], chest: [-12], head: [46], jaw: [-50], armN: [-6, 46], foreN: [48], armF: [18, 50], foreF: [46], legN: [86, 16], shinN: [-62], legF: [-10, 16], shinF: [-34] }),
    /** a ball of plates and fire: it rolls through the air */
    diveW: mix(air, { hips: [0], spine: [-30], chest: [-34], head: [-34], jaw: [-6], armN: [44, 22], foreN: [126], armF: [44, 22], foreF: [126], legN: [128, 14], shinN: [-136], footN: [20], legF: [122, 14], shinF: [-136], footF: [20] }, { free: true }),
    dive: mix(air, { hips: [-34], spine: [-14], chest: [-10], head: [34], jaw: [-48], armN: [168, 10], foreN: [8], armF: [168, 10], foreF: [8], legN: [70, 14], shinN: [-96], legF: [50, 14], shinF: [-110] }, { free: true }),
    /** both fists high over a braced, arched body */
    finaleW: mix(idle, { hips: [10], spine: [14], chest: [16], head: [18], jaw: [-34], armN: [166, 22], foreN: [44], armF: [160, 22], foreF: [48], legN: [-34, 22], shinN: [-30], legF: [44, 16], shinF: [-52] }),
    /** both fists driven into the floor */
    pound: mix(crouch, { hips: [-50, 0, 6], spine: [-24], chest: [-16], head: [50], jaw: [-44], armN: [74, 10], foreN: [8], armF: [82, 10], foreF: [8], legN: [4, 24], shinN: [-74], legF: [106, 18], shinF: [-96] }),
    /** drawing breath: the ribs open and the Core shows */
    inhale: mix(idle, { hips: [6], spine: [9], chest: [14], head: [10], jaw: [-20], armN: [-58, 34], foreN: [58], armF: [-40, 40], foreF: [64], legN: [-30, 20], shinN: [-34], legF: [46, 14], shinF: [-58] }),
    finale: mix(idle, { hips: [-28], spine: [-14], chest: [-10], head: [14], jaw: [-58], armN: [-58, 48], foreN: [36], armF: [-42, 48], foreF: [36], legN: [-58, 16], shinN: [-8], legF: [70, 12], shinF: [-72] }),
    /** two fists behind the head, the belly stretched like a bow */
    crownW: mix(idle, { hips: [16], spine: [14], chest: [16], head: [10], jaw: [-18], armN: [186, 10], foreN: [62], armF: [182, 10], foreF: [64], legN: [-28, 18], shinN: [-34], legF: [40, 12], shinF: [-44] }),
    crown: mix(idle, { hips: [-34], spine: [-20], chest: [-14], head: [42], jaw: [-46], armN: [82, 4], foreN: [6], armF: [84, 4], foreF: [6], legN: [-34, 18], shinN: [-32], legF: [78, 14], shinF: [-76] }),
    /** the shoulder goes in first, the head is tucked behind it */
    lunge: mix(idle, { hips: [-30, 0, 34], spine: [-12], chest: [-10, 0, 44], head: [30, 0, -46], jaw: [-24], armN: [-34, 26], foreN: [86], armF: [66, -26], foreF: [118], legN: [-56, 8], shinN: [-12], legF: [82, 8], shinF: [-74] }),
    /** elbow: the arm folds shut and the whole trunk turns behind its point */
    elbowW: mix(idle, { hips: [4, 0, 40], spine: [2], chest: [4, 0, 44], head: [6, 0, -56], jaw: [-10], armN: [-40, 34], foreN: [128], armF: [62, 18], foreF: [92], legN: [-10, 18], shinN: [-56], legF: [40, 14], shinF: [-54] }),
    elbow: mix(idle, { hips: [-24, 0, -30], spine: [-10], chest: [-8, 0, -46], head: [28, 0, 54], jaw: [-28], armN: [98, -16], foreN: [142], armF: [-26, 40], foreF: [96], legN: [-52, 10], shinN: [-14], legF: [74, 10], shinF: [-66] }),
    /** horns: the neck draws back like a hammer, then the brow falls */
    buttW: mix(idle, { hips: [16, 0, 8], spine: [14], chest: [18], head: [34], jaw: [-16], armN: [58, 34], foreN: [66], armF: [66, 30], foreF: [62], legN: [-30, 16], shinN: [-40], legF: [22, 12], shinF: [-54] }),
    butt: mix(idle, { hips: [-24, 0, -4], spine: [-14], chest: [-14], head: [-16], jaw: [-6], armN: [-48, 44], foreN: [54], armF: [-34, 46], foreF: [58], legN: [-38, 14], shinN: [-24], legF: [84, 10], shinF: [-76] }, { squint: .5 }),
    /** a heavy foot set down on somebody else's */
    stampW: mix(idle, { hips: [10, 0, 4], spine: [2], chest: [2], head: [4], armN: [14, 46], foreN: [80], armF: [52, 40], foreF: [74], legN: [96, 10], shinN: [-86], footN: [6], legF: [-8, 10], shinF: [-22] }, { up: 'N' }),
    stamp: mix(idle, { hips: [-26, 0, -10], spine: [-8], chest: [-4], head: [32], jaw: [-28], armN: [-34, 48], foreN: [62], armF: [40, 46], foreF: [66], legN: [70, 6], shinN: [-24], legF: [66, 14], shinF: [-92] }),
    /** upright whip of the tail; the turn comes from motion.ts */
    tailW: mix(idle, { hips: [-14, 0, 0], spine: [-10], chest: [-8, 0, -26], head: [20, 0, 26], jaw: [-12], armN: [58, 10], foreN: [96], armF: [-10, 44], foreF: [70], legN: [-8, 18], shinN: [-52], legF: [56, 14], shinF: [-70] }),
    tail: mix(idle, { hips: [-34, 0, 0], spine: [-6], chest: [0, 0, 22], head: [36, 0, 30], jaw: [-34], armN: [30, 68], foreN: [26], armF: [26, 68], foreF: [30], legN: [-10, 24], shinN: [-32], legF: [70, 16], shinF: [-60] }),
    /** the furnace in one palm */
    blastW: mix(idle, { hips: [2, 0, 46], spine: [-2], chest: [2, 0, 50], head: [8, 0, -62], jaw: [-20], armN: [-62, 30], foreN: [96], handN: [-50], armF: [76, 8], foreF: [30], legN: [0, 20], shinN: [-66], legF: [50, 16], shinF: [-66] }),
    blast: mix(idle, { hips: [-26, 0, -34], spine: [-10], chest: [-10, 0, -50], head: [32, 0, 60], jaw: [-54], armN: [96, -12], foreN: [4], handN: [70], armF: [-58, 40], foreF: [30], legN: [-60, 12], shinN: [-4], legF: [78, 12], shinF: [-72] }),
    /** a small sun held over the head */
    superW: mix(idle, { hips: [12], spine: [10], chest: [14], head: [34], jaw: [-34], armN: [164, 34], foreN: [22], armF: [158, 34], foreF: [24], legN: [-30, 24], shinN: [-32], legF: [42, 18], shinF: [-54] }),
    super: mix(idle, { hips: [-26], spine: [-12], chest: [-8], head: [38], jaw: [-52], armN: [96, 14], foreN: [6], handN: [40], armF: [98, 14], foreF: [6], handF: [40], legN: [-56, 14], shinN: [-6], legF: [76, 12], shinF: [-70] }),
    /** a falling mountain: both fists in front, the tail straight behind */
    cometW: mix(air, { hips: [12], spine: [12], chest: [16], head: [22], jaw: [-34], armN: [176, 24], foreN: [40], armF: [172, 24], foreF: [44], legN: [40, 14], shinN: [-104], legF: [62, 12], shinF: [-116] }, { free: true }),
    comet: mix(air, { hips: [-104], spine: [-8], chest: [-4], head: [48], jaw: [-52], armN: [152, 8], foreN: [6], armF: [156, 8], foreF: [6], legN: [-16, 12], shinN: [-34], footN: [-50], legF: [10, 10], shinF: [-60], footF: [-50] }, { free: true }),
    /** after the eruption: tall, arms wide, roaring */
    roar: mix(idle, { hips: [8], spine: [12], chest: [16], head: [30], jaw: [-50], armN: [-30, 66], foreN: [54], armF: [22, 66], foreF: [50], legN: [-30, 22], shinN: [-20], legF: [36, 18], shinF: [-34] }),
  }),
});
