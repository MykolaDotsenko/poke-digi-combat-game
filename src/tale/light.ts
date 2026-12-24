import type { Air } from '../render/lands/kit';

/** Other times of day, for films. */
export const NIGHT: Partial<Air> = {
  sun: ['#8fa4ff', 2.1],
  sky: ['#3a3f86', 0.3],
  tone: { dark: '#cfd6ff', light: '#e8ecff', punch: 1.12, rich: 1 },
};
export const DAWN: Partial<Air> = {
  sun: ['#ffc07a', 5.4],
  sky: ['#ffc4a0', 0.55],
  ground: '#8a4a1c',
  rift: ['#ffb27a', 3.2],
  kick: ['#ffa04a', 5.6],
  fog: '#c98a5a',
  glare: [-9, 4, 1.15, '#ffc27a'],
  mist: ['#ffb868', 0.95],
  tone: { dark: '#ffe9dc', light: '#ffeccc', punch: 1.05, rich: 1.1 },
};
