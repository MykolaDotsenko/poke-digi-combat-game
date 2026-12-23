import { P, mix, stock } from '../../render/poses';

/** A light body: side-on, on its toes, one long line from hip to claw. */
export const poses = stock({
  idle: P({ hips: [-8, 0, 14], spine: [-6], chest: [-5, 0, 18], head: [16, 0, -12], armN: [38, 16], foreN: [98], armF: [62, 10], foreF: [82], legN: [-28, 12], shinN: [-34], legF: [44, 6], shinF: [-52] }),
  body: ({ idle }) => ({
    // Bladed: the lead claw low and alive, the rear one by the chin, back heel off the ground.
    standA: P({ hips: [4, 0, 34], spine: [-4], chest: [-6, 0, 24], head: [6, 0, -38], armF: [66, 10], foreF: [82], handF: [-12], armN: [40, 6], foreN: [168], handN: [-16], legN: [-10, 14], shinN: [-56], legF: [46, 8], shinF: [-40] }),
    standB: P({ hips: [-7, 0, 28], spine: [-7], chest: [-8, 0, 16], head: [20, 0, -30], armF: [76, 6], foreF: [66], handF: [-6], armN: [46, 4], foreN: [164], handN: [-16], legN: [-32, 12], shinN: [-40], legF: [54, 8], shinF: [-60] }),
    soar: P({ hips: [-10, 0, 12], spine: [6], chest: [10, 0, 8], head: [12, 0, -8], armN: [142, 14], foreN: [22], armF: [158, 12], foreF: [14], legN: [-40, 6], shinN: [-22], legF: [6, 6], shinF: [-34], footN: [-50], footF: [-44] }, { free: true }),
    hang: P({ hips: [-14, 0, 14], spine: [-14], chest: [-10, 0, 10], head: [34, 0, -10], armN: [30, 48], foreN: [54], armF: [74, 40], foreF: [40], legN: [58, 14], shinN: [-122], legF: [86, 10], shinF: [-124], footN: [-26], footF: [-22] }, { free: true }),
    tuck: P({ hips: [0, 0, 8], spine: [-34], chest: [-30], head: [-16], armN: [62, 10], foreN: [84], armF: [74, 8], foreF: [78], legN: [112, 10], shinN: [-132], legF: [122, 8], shinF: [-134], footN: [-34], footF: [-34] }, { free: true }),
    reach: P({ hips: [-14, 0, 18], spine: [-10], chest: [-8, 0, 12], head: [32, 0, -14], armN: [-26, 52], foreN: [30], armF: [60, 40], foreF: [24], legN: [-10, 12], shinN: [-32], legF: [48, 8], shinF: [-34], footN: [-34], footF: [-26] }, { free: true }),
    settle: P({ hips: [-52, 0, 20], spine: [-20], chest: [-12, 0, 14], head: [58, 0, -14], armN: [-6, 46], foreN: [34], armF: [76, 10], foreF: [16], handF: [30], legN: [12, 18], shinN: [-122], legF: [114, 10], shinF: [-112] }),
    coilA: P({ hips: [-34, 0, 26], spine: [-16], chest: [-10, 0, 18], head: [48, 0, -24], armN: [46, 14], foreN: [116], handN: [-14], armF: [62, 12], foreF: [40], handF: [16], legN: [6, 20], shinN: [-112], legF: [104, 10], shinF: [-114] }),
    coilB: P({ hips: [-40, 0, 20], spine: [-18], chest: [-10, 0, 12], head: [56, 0, -18], armN: [40, 18], foreN: [108], handN: [-8], armF: [72, 8], foreF: [30], handF: [22], legN: [0, 20], shinN: [-104], legF: [112, 10], shinF: [-120] }),
    coilG: P({ armN: [112, -12], foreN: [104], armF: [126, -8], foreF: [84] }),
    gather: P({ hips: [-48, 0, 16], spine: [-20], chest: [-14], head: [58, 0, -8], armN: [-30, 20], foreN: [60], armF: [30, 14], foreF: [70], legN: [22, 12], shinN: [-116], legF: [92, 8], shinF: [-120] }),
    bound: P({ hips: [-66, 0, 8], spine: [4], chest: [6], head: [54], armN: [146, 12], foreN: [16], handN: [-14], armF: [160, 10], foreF: [10], handF: [-14], legN: [-12, 8], shinN: [-20], legF: [8, 6], shinF: [-40], footN: [-52], footF: [-46], jaw: [-14] }, { free: true, lift: .16 }),
    brake: P({ hips: [-30, 0, 30], spine: [-14], chest: [-8, 0, 24], head: [42, 0, -28], armN: [-10, 44], foreN: [44], armF: [72, 20], foreF: [40], legN: [-22, 16], shinN: [-66], legF: [92, 8], shinF: [-76] }),
    sit: P({ hips: [16, 0, 6], spine: [10], chest: [14], head: [10], armN: [132, 12], foreN: [22], armF: [146, 10], foreF: [18], legN: [40, 10], shinN: [-92], legF: [62, 8], shinF: [-96] }, { free: true, lift: -.22 }),
    over: P({ hips: [0], spine: [20], chest: [22], head: [30], armN: [168, 14], foreN: [6], handN: [40], armF: [172, 12], foreF: [6], handF: [40], legN: [-12, 8], shinN: [-46], legF: [22, 6], shinF: [-30], footN: [-46], footF: [-46] }, { free: true, lift: .3 }),
    whip: P({ hips: [0], spine: [-18], chest: [-16], head: [10], armN: [112, 14], foreN: [26], armF: [124, 12], foreF: [20], legN: [74, 10], shinN: [-52], legF: [88, 8], shinF: [-60], footN: [-20], footF: [-20] }, { free: true, lift: .16 }),
    riseA: P({ spine: [-34], chest: [-26], head: [-26], armN: [150, 24], foreN: [96], armF: [160, 20], foreF: [92], legN: [128, 10], shinN: [-50], legF: [138, 8], shinF: [-56], footN: [-30], footF: [-30] }, { free: true, lift: .06 }),
    riseB: P({ spine: [14], chest: [18], head: [22], armN: [96, 34], foreN: [24], armF: [120, 28], foreF: [18], legN: [4, 14], shinN: [-84], legF: [30, 8], shinF: [-96], footN: [-26], footF: [-24] }, { free: true, lift: .16 }),
    guard: mix(idle, { hips: [0, 0, 26], spine: [-8], chest: [-12, 0, 16], head: [4, 0, -24], armN: [56, -16], foreN: [118], armF: [70, -10], foreF: [98], legN: [-24, 12], shinN: [-46], legF: [48, 8], shinF: [-50] }, { squint: .5 }),
  }),
  strikes: ({ idle, windup, crouch, air }) => ({
    heavyW: mix(windup, { hips: [6, 0, 20], legN: [48], shinN: [-116], armN: [10, 30] }, { up: 'N', push: -.1 }),
    // side kick
    heavy: mix(idle, { hips: [30, 0, -26], spine: [8], chest: [2, 0, -10], head: [-14, 0, 24], jaw: [-16], armN: [-20, 40], foreN: [60], armF: [70, 20], foreF: [90], legN: [70, 4], shinN: [-4], footN: [-20], legF: [-34], shinF: [-4] }),
    sweepW: mix(crouch, { hips: [-34, 0, 0], spine: [-14], chest: [-14], head: [44], armN: [40, 26], foreN: [44], armF: [70, 10], foreF: [16], legN: [66, 16], shinN: [-108], legF: [106, 10], shinF: [-122] }),
    /** one paw and both hands on the floor, the other leg long behind her: the turn brings it round */
    sweep: mix(crouch, { hips: [-58, 0, 0], spine: [-10], chest: [-8], head: [52], jaw: [-22], armN: [96, 22], foreN: [4], armF: [92, 14], foreF: [4], legN: [-18, 6], shinN: [-2], footN: [-30], legF: [130, 14], shinF: [-126] }),
    liftW: mix(crouch, { chest: [-10, 0, 30], armN: [-40, 20], foreN: [40] }),
    // rising backflip-style kick
    lift: mix(idle, { hips: [48, 0, -10], spine: [6], head: [-20], jaw: [-20], armN: [-40, 40], foreN: [20], armF: [-20, 40], foreF: [30], legN: [92, 2], shinN: [-2], footN: [-30], legF: [-48], shinF: [-4] }),
    airHeavyW: mix(air, { hips: [10], legN: [60], shinN: [-120] }),
    airHeavy: mix(air, { hips: [22, 0, -20], legN: [58, 0], shinN: [0], footN: [-24], legF: [40], shinF: [-120], armN: [-40, 40], foreN: [30], head: [-10], jaw: [-20] }),
    shotW: mix(windup, { armN: [-50, 20], foreN: [60], armF: [-30, 20], foreF: [60] }),
    shot: mix(idle, { hips: [-18, 0, -16], chest: [-10, 0, -20], head: [22, 0, 30], jaw: [-24], armN: [90, -12], foreN: [4], armF: [94, -12], foreF: [4], legN: [-52], shinN: [-8], legF: [56], shinF: [-54] }),
    rushW: mix(crouch, { hips: [-34], armN: [-60, 20], foreN: [20] }),
    rush: mix(air, { hips: [-62, 0, -10], spine: [-6], head: [62], jaw: [-24], armN: [150, -8], foreN: [4], armF: [-60, 20], foreF: [20], legN: [-20], shinN: [-14], legF: [40], shinF: [-90] }, { lift: .25 }),
    riseW: mix(crouch, { hips: [-26, 0, 30], armN: [-30, 20], foreN: [50] }),
    rise2: mix(air, { hips: [6, 0, -30], spine: [8], chest: [8, 0, -40], head: [26, 0, 40], jaw: [-30], armN: [176, 0], foreN: [2], armF: [-20, 30], foreF: [60], legN: [-16], shinN: [-20], legF: [70], shinF: [-110] }),
    diveW: mix(air, { hips: [0], spine: [-26], chest: [-26], head: [-24], armN: [60, 14], foreN: [104], armF: [60, 14], foreF: [104], legN: [126, 6], shinN: [-138], legF: [120, 6], shinF: [-138] }, { free: true }),
    /** the bolt: heel, hips and shoulders on one line */
    dive: mix(air, { hips: [40, 0, -14], spine: [4], chest: [2], head: [-30], jaw: [-34], armN: [-52, 34], foreN: [8], armF: [-74, 20], foreF: [12], legN: [10, 0], shinN: [-2], footN: [-46], legF: [78, 4], shinF: [-134] }, { free: true }),
    /** all fours, haunches up, claws in the stone: a cat about to become lightning */
    finaleW: mix(crouch, { hips: [-52, 0, 14], spine: [-16], chest: [-8, 0, 8], head: [58, 0, -10], jaw: [-22], armN: [62, 26], foreN: [22], armF: [84, 20], foreF: [16], legN: [44, 18], shinN: [-108], legF: [96, 10], shinF: [-116] }, { squint: .3 }),
    /** the heel goes up past her ear, then comes down like an axe */
    crownW: mix(idle, { hips: [24, 0, -10], spine: [6], chest: [2], head: [-12], jaw: [-14], armN: [-30, 46], foreN: [40], armF: [36, 50], foreF: [40], legN: [146, 4], shinN: [-10], footN: [-10], legF: [-26, 6], shinF: [-6] }, { up: 'N' }),
    crown: mix(idle, { hips: [-10, 0, -22], spine: [-8], chest: [-6, 0, -10], head: [26, 0, 16], jaw: [-28], armN: [-52, 40], foreN: [30], armF: [24, 46], foreF: [50], legN: [74, 2], shinN: [-2], footN: [-30], legF: [-14, 6], shinF: [-34] }, { up: 'N' }),
    /** on one hip along the floor, the long leg first */
    lunge: mix(crouch, { hips: [52, 0, -8], spine: [-14], chest: [-16], head: [-22], jaw: [-20], armN: [-66, 24], foreN: [10], armF: [54, 40], foreF: [40], legN: [44, 4], shinN: [-2], footN: [-14], legF: [92, 14], shinF: [-128] }, { free: true }),
    /** knee: both paws pull down what the knee comes up to meet */
    kneeW: mix(idle, { hips: [-14, 0, 16], spine: [-4], chest: [2, 0, 12], head: [14, 0, -10], armN: [112, 8], foreN: [24], armF: [118, 6], foreF: [22], legN: [-46, 6], shinN: [-46], footN: [-30], legF: [30, 8], shinF: [-44] }),
    knee: mix(idle, { hips: [12, 0, -22], spine: [-14], chest: [-16, 0, -12], head: [22, 0, 18], jaw: [-26], armN: [46, 22], foreN: [86], armF: [56, 16], foreF: [80], legN: [92, 0], shinN: [-122], footN: [-34], legF: [-22, 4], shinF: [-4], footF: [-22] }, { up: 'N' }),
    /** flick of the shin at the ankles, everything above it stays covered */
    flickW: mix(idle, { hips: [2, 0, 24], spine: [-6], chest: [-4, 0, 22], head: [14, 0, -26], legN: [-26, 8], shinN: [-84], footN: [-30], legF: [34, 10], shinF: [-62] }, { up: 'N' }),
    flick: mix(idle, { hips: [16, 0, -26], spine: [-10], chest: [-10, 0, -8], head: [6, 0, 26], jaw: [-14], armN: [-24, 36], foreN: [70], armF: [66, 14], foreF: [104], legN: [30, 2], shinN: [-2], footN: [-26], legF: [18, 10], shinF: [-60] }, { up: 'N' }),
    /** spinning heel: a tight coil that opens at the last quarter of the turn */
    hookW: mix(idle, { hips: [-4, 0, 0], spine: [-10], chest: [-8, 0, 0], head: [12], armN: [44, -6], foreN: [122], armF: [50, -4], foreF: [120], legN: [62, 2], shinN: [-118], footN: [-20], legF: [14, 4], shinF: [-34], footF: [-14] }, { up: 'N' }),
    hook: mix(idle, { hips: [34, 0, -16], spine: [4], chest: [-2, 0, -8], head: [-22, 0, 20], jaw: [-34], armN: [-48, 44], foreN: [22], armF: [40, 52], foreF: [40], legN: [72, 0], shinN: [-2], footN: [-30], legF: [-38, 6], shinF: [-6], footF: [-16] }, { up: 'N' }),
    /** both palms from the hip, claws open like a jaw */
    fangW: mix(idle, { hips: [10, 0, 34], spine: [2], chest: [4, 0, 40], head: [6, 0, -48], jaw: [-12], armN: [-34, 20], foreN: [112], handN: [-30], armF: [10, 6], foreF: [128], handF: [-30], legN: [4, 16], shinN: [-84], legF: [62, 12], shinF: [-88] }),
    fang: mix(idle, { hips: [-30, 0, -14], spine: [-8], chest: [-6, 0, -18], head: [40, 0, 24], jaw: [-46], armN: [98, -8], foreN: [2], handN: [62], armF: [84, -8], foreF: [2], handF: [-40], legN: [-64, 8], shinN: [-2], legF: [84, 10], shinF: [-72] }),
    /** three ways a claw can come: down across, back across, and straight from the hip */
    clawA: mix(idle, { hips: [-22, 0, -34], spine: [-10], chest: [-12, 0, -52], head: [34, 0, 62], jaw: [-24], armN: [92, -18], foreN: [4], armF: [-46, 34], foreF: [40], legN: [-52, 8], shinN: [-12], legF: [72, 8], shinF: [-66] }),
    clawB: mix(idle, { hips: [-18, 0, 40], spine: [-8], chest: [-10, 0, 52], head: [30, 0, -66], jaw: [-24], armN: [-54, 34], foreN: [36], armF: [96, -14], foreF: [4], legN: [-46, 10], shinN: [-18], legF: [70, 8], shinF: [-62] }),
    clawC: mix(crouch, { hips: [-38, 0, -30], spine: [-12], chest: [-8, 0, -46], head: [52, 0, 54], jaw: [-20], armN: [84, -10], foreN: [4], armF: [-60, 30], foreF: [30], legN: [-22, 14], shinN: [-52], legF: [100, 12], shinF: [-100] }),
    /** after the eruption of claws: up on the toes, everything thrown to the sky */
    superE: mix(idle, { hips: [12, 0, -34], spine: [12], chest: [14, 0, -44], head: [26, 0, 40], jaw: [-46], armN: [172, 4], foreN: [4], armF: [-40, 40], foreF: [30], legN: [-26, 8], shinN: [-6], legF: [24, 8], shinF: [-28] }),
    /** hanging in the air, one claw flung down at the ground */
    cometA: mix(air, { hips: [-22, 0, -22], spine: [-12], chest: [-12, 0, -40], head: [8, 0, 34], jaw: [-44], armN: [66, -6], foreN: [2], armF: [-70, 44], foreF: [20], legN: [-24, 12], shinN: [-60], footN: [-40], legF: [62, 10], shinF: [-104], footF: [-30] }),
    cometB: mix(air, { hips: [-18, 0, 30], spine: [-12], chest: [-12, 0, 42], head: [10, 0, -40], jaw: [-44], armN: [-74, 44], foreN: [20], armF: [70, -6], foreF: [2], legN: [56, 12], shinN: [-100], footN: [-30], legF: [-18, 10], shinF: [-64], footF: [-40] }),
    /** stretched flat behind one claw */
    cut: mix(air, { hips: [-74, 0, -12], spine: [-6], chest: [-4, 0, -26], head: [70, 0, 22], jaw: [-30], armN: [158, -4], foreN: [4], armF: [-46, 26], foreF: [16], legN: [-22, 6], shinN: [-10], footN: [-50], legF: [18], shinF: [-46], footF: [-50] }, { lift: .28 }),
    /** low stop after a cut, one arm still out */
    stop: mix(crouch, { hips: [-26, 0, 30], spine: [-10], chest: [-6, 0, 30], head: [36, 0, -20], jaw: [-14], armN: [-58, 40], foreN: [14], armF: [70, 34], foreF: [30], legN: [-34, 20], shinN: [-46], legF: [100, 12], shinF: [-104] }),
    /** hanging in the clouds, chest open to the bolt */
    sky: mix(air, { hips: [16, 0, 8], spine: [14], chest: [18], head: [34], jaw: [-44], armN: [138, 46], foreN: [22], armF: [128, 46], foreF: [26], legN: [-30, 14], shinN: [-52], footN: [-40], legF: [34, 10], shinF: [-84], footF: [-40] }),
    /** straight down, fangs and both claws first */
    fall: mix(air, { hips: [-142, 0, 0], spine: [-4], chest: [6], head: [40], jaw: [-46], armN: [160, 12], foreN: [12], armF: [150, 12], foreF: [18], legN: [-14, 8], shinN: [-14], footN: [-60], legF: [16, 6], shinF: [-52], footF: [-60] }, { lift: 1.15 }),
    /** one knee, one fist in the crater */
    land: mix(crouch, { hips: [-40, 0, 26], spine: [-20], chest: [-10, 0, 16], head: [22, 0, -14], jaw: [-10], armN: [58, 8], foreN: [6], armF: [-64, 40], foreF: [12], legN: [-6, 20], shinN: [-108], legF: [104, 12], shinF: [-104] }),
    finale: mix(idle, { hips: [4], spine: [8], chest: [10], head: [22], jaw: [-34], armN: [140, 34], foreN: [10], armF: [150, 34], foreF: [10], legN: [-30, 20], shinN: [-12], legF: [40, 14], shinF: [-34] }),
  }),
});
