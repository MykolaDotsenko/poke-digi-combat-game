import type { Desk } from './foley';
import { any, chime, wings } from './nature';

/** Sounds of the crown of the Oak: birds that carry, clouds that give way, those who winter there, and the one who only wanted to be let in. */
export const CROWN: Record<string, (d: Desk, n: number) => void> = {
  /** a lock falls open: iron first, and then the note its key has kept */ unlock: (d, n) => {
    d.tone('triangle', 330, 118, 0, 0.12, 0.5);
    d.air('spark', 'bandpass', [2600, 900], 0, 0.14, 0.5, 2);
    d.tone('triangle', 196, 82, 0.13, 0.2, 0.4);
    chime(d, [587.3, 740, 880, 1174.7][n % 4], 0.16, 0.24, 1.8);
  },
  puff: (d) => d.air('hiss', 'lowpass', [1400, 260], 0, 0.5, 0.34, 0.8, 0.1),
  'flock come': (d) => {
    wings(d, 1);
    [1174.7, 1480, 1318.5, 1760, 2093].forEach((h, i) => d.tone('sine', h, h * 1.16, 0.1 + i * 0.09, 0.12, 0.07, 0.02));
  },
  'flock there': (d) => [1760, 1480, 2093].forEach((h, i) => d.tone('sine', h, h * 1.1, i * 0.08, 0.1, 0.06, 0.02)),
  'flock gone': (d) => {
    wings(d, 0.8);
    d.tone('sine', 1760, 880, 0, 0.5, 0.07, 0.1);
  },
  heap: (d) => {
    for (let i = 0; i < 7; i++) d.air('hiss', 'bandpass', [any(2400, 4200), any(1100, 1800)], i * 0.035, 0.09, 0.3 * (1 - i / 9), 1.6);
  },
  warm: (d) => {
    d.air('fire', 'bandpass', [400, 2100, 900], 0, 0.9, 0.5, 1, 0.2);
    [440, 587.3, 740].forEach((h, i) => chime(d, h, 0.1 + i * 0.09, 0.18, 1.3));
  },
  stuck: (d) => {
    d.tone('triangle', 720, 240, 0, 0.07, 0.24);
    d.air('hiss', 'bandpass', [3200, 1200], 0, 0.08, 0.3);
  },
  tinder: (d, n) => {
    d.air('spark', 'highpass', [2200, 3600], 0, 0.18, 0.5);
    d.air('fire', 'bandpass', [700, 1700], 0.03, 0.4, 0.3 + n * 0.1, 1, 0.1);
    d.tone('triangle', 220 + n * 70, 160 + n * 60, 0, 0.16, 0.4);
  },
  kindled: (d) => {
    d.air('fire', 'lowpass', [300, 3200, 900], 0, 1.6, 0.9, 0.8, 0.3);
    [293.7, 440, 587.3, 740, 880].forEach((h, i) => chime(d, h, i * 0.07, 0.2, 1.8));
  },
  snuffed: (d) => {
    d.air('hiss', 'lowpass', [3600, 120], 0, 1.3, 0.8, 0.8, 0.05);
    d.tone('sine', 220, 41, 0, 1.4, 0.5);
  },
  'warn hoop': (d) => {
    d.air('hiss', 'highpass', [5200, 3600], 0, 0.6, 0.3, 1, 0.1);
    for (let i = 0; i < 9; i++) d.air('stone', 'bandpass', [2900, 2200], i * 0.045, 0.02, 0.3, 3);
  },
  'deed hoop': (d) => {
    for (let i = 0; i < 6; i++) d.tone('triangle', 160 + i * 16, 110 + i * 12, i * 0.09, 0.08, 0.26);
  },
  'hurt hoop': (d) => {
    d.tone('triangle', 380, 170, 0, 0.12, 0.4);
    d.air('hiss', 'bandpass', [4200, 1500], 0, 0.24, 0.4);
  },
  'warn sere': (d) => {
    for (let i = 0; i < 6; i++) d.air('hiss', 'bandpass', [any(1800, 3200), 1200], i * 0.07, 0.08, 0.3, 2);
    d.tone('triangle', 196, 262, 0, 0.4, 0.09, 0.1);
  },
  'deed sere': (d) => d.air('hiss', 'bandpass', [700, 3400, 900], 0, 0.8, 0.6, 1.2, 0.2),
  'hurt sere': (d) => d.air('hiss', 'bandpass', [4200, 1300], 0, 0.2, 0.6, 1.4),
  'warn raven': (d) => {
    for (const at of [0, 0.22]) {
      d.tone('sawtooth', 420, 300, at, 0.15, 0.13, 0.01);
      d.air('stone', 'bandpass', [1300, 900], at, 0.15, 0.3, 3, 0.01);
    }
  },
  'deed raven': (d) => d.air('hiss', 'bandpass', [2800, 800], 0, 0.3, 0.4, 1.4, 0.05),
  'hurt raven': (d) => {
    d.tone('sawtooth', 620, 340, 0, 0.16, 0.14);
    wings(d, 0.3);
  },
  'warn doused': (d) => {
    // teeth that chatter, if a fire had any
    for (let i = 0; i < 8; i++) d.tone('triangle', 880 + (i % 2) * 120, 780, i * 0.045, 0.03, 0.14);
    d.air('hiss', 'bandpass', [900, 400], 0, 0.5, 0.2);
  },
  'deed doused': (d) => d.air('hiss', 'lowpass', [1200, 300], 0, 0.6, 0.4, 0.8, 0.2),
  'hurt doused': (d) => {
    d.air('spark', 'highpass', [2400, 3300], 0, 0.16, 0.5);
    d.tone('triangle', 240, 150, 0, 0.12, 0.4);
  },
  'warn cloak': (d) => {
    d.tone('sine', 65, 98, 0, 0.6, 0.3, 0.2);
    d.air('hiss', 'bandpass', [300, 1000], 0, 0.6, 0.3, 2, 0.35);
  },
  'deed cloak': (d) => {
    d.tone('sine', 110, 30, 0, 0.8, 0.9);
    d.air('hiss', 'bandpass', [500, 2600, 300], 0, 0.6, 0.6, 1, 0.08);
  },
  'hurt cloak': (d) => {
    d.air('hiss', 'bandpass', [1700, 420], 0, 0.26, 0.6);
    chime(d, any(1500, 2300), 0, 0.09, 0.5); // some star or other in the lining
  },
  'cloak rise': (d) => {
    [73.4, 87.3, 110].forEach((h, i) => d.tone('sawtooth', h, h * 1.002, i * 0.25, 2.6, 0.09, 0.7));
    [1174.7, 1244.5, 880].forEach((h, i) => d.tone('sine', h, h * 0.99, 0.5 + i * 0.35, 1.6, 0.05, 0.3));
    d.air('hiss', 'lowpass', [200, 1100, 160], 0, 2.6, 0.6, 1, 0.7);
  },
  'cloak lean': (d) => {
    d.air('hiss', 'bandpass', [2800, 260], 0, 1.3, 0.5, 1.2, 0.9);
    d.tone('sine', 293.7, 73.4, 0, 1.3, 0.2, 0.6);
  },
  'cloak veil': (d) => d.air('hiss', 'bandpass', [400, 2400, 500], 0, 0.5, 0.5, 1.6, 0.2),
  'cloak breath': (d) => {
    d.air('hiss', 'bandpass', [260, 3000], 0, 2, 0.6, 1, 1.5);
    d.tone('sine', 49, 82, 0, 2, 0.5, 1);
  },
  'cloak blow': (d) => {
    d.air('hiss', 'lowpass', [4200, 200], 0, 1.8, 1, 0.8, 0.04);
    d.tone('sine', 92, 26, 0, 1.6, 0.9);
  },
  'cloak birds': (d) => {
    wings(d, 1);
    for (let i = 0; i < 26; i++) d.tone('sine', any(1500, 3400), any(1700, 3900), 0.05 + i * 0.045, any(0.06, 0.12), 0.05, 0.01);
    [587.3, 740, 880].forEach((h, i) => chime(d, h, 0.2 + i * 0.1, 0.16, 1.6));
  },
  'cloak choke': (d) => {
    [880, 740, 1174.7].forEach((h, i) => chime(d, h, i * 0.06, 0.18, 1.2));
    d.tone('sine', 196, 82, 0, 0.7, 0.3);
  },
  'cloak grow': (d) => {
    d.tone('sawtooth', 41.2, 82.4, 0, 2, 0.2, 0.6);
    d.tone('sine', 55, 27.5, 0.6, 1.8, 0.8, 0.2);
    d.air('hiss', 'lowpass', [200, 1500, 150], 0, 2.2, 0.7, 1, 0.8);
  },
  'cloak kneel': (d) => {
    d.tone('sine', 110, 41, 0, 2.6, 0.5);
    d.air('hiss', 'lowpass', [2600, 140], 0, 2.4, 0.4);
    [587.3, 698.5, 880, 1174.7].forEach((h, i) => chime(d, h, 0.7 + i * 0.3, 0.12, 2.2));
  },
  /** he sits down; one after another his stars come out */ seat: (d) => {
    [146.8, 220, 293.7, 370].forEach((h, i) => d.tone('sine', h, h, i * 0.35, 4, 0.12, 0.6));
    for (let i = 0; i < 14; i++) chime(d, [1174.7, 1318.5, 1480, 1760, 2349.3][i % 5] * (i % 3 ? 1 : 0.5), 0.8 + i * 0.19, 0.07, 1.6);
  },
  /** four locks, thousands of wings, and long after that somebody knocks */ away: (d) => {
    for (let i = 0; i < 4; i++) {
      d.tone('triangle', 230, 96, i * 0.34, 0.14, 0.5);
      d.air('spark', 'bandpass', [2200, 800], i * 0.34, 0.1, 0.4, 2);
    }
    for (let i = 0; i < 30; i++) d.tone('sine', any(1500, 3200), any(1700, 3700), 1.5 + i * 0.06, any(0.06, 0.12), 0.045, 0.01);
    for (const at of [4.6, 4.95, 5.3]) d.tone('sine', 120, 62, at, 0.16, 0.42);
  },
};
