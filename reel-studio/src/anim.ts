import {Easing, interpolate} from 'remotion';

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** eased 0..1 between two frames */
export const ease = (f: number, a: number, b: number, e = Easing.inOut(Easing.cubic)) =>
  interpolate(f, [a, b], [0, 1], {...clamp, easing: e});

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const lerp3 = (a: number[], b: number[], t: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** pop-in scale: 0 -> 1.15 -> 1 over n frames */
export const pop = (f: number, start: number, n = 8) =>
  interpolate(f, [start, start + n * 0.6, start + n], [0, 1.15, 1], clamp);

/** deterministic pseudo random */
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const deg = (d: number) => (d * Math.PI) / 180;
