export interface Star {
  /** Share of the window. */
  x: number;
  y: number;
  /** 0 is far away, 1 is near. */
  depth: number;
  size: number;
  alpha: number;
  colour: number[];
  /** Drawn as a small plus. */
  cross: boolean;
  speed: number;
  phase: number;
  twinkle: number;
  /** Rises near the pointer. */
  glow: number;
}

/** Share of all stars and their colour. */
const COLOURS: [number, number[]][] = [
  [0.68, [0.93, 0.95, 1]],
  [0.16, [0.66, 0.8, 1]],
  [0.05, [0.44, 0.86, 0.94]],
  [0.06, [1, 0.88, 0.54]],
  [0.03, [1, 0.67, 0.54]],
  [0.02, [0.9, 0.54, 0.84]],
];

/** The same sky on every visit: the numbers come from a fixed seed. */
export function createStars(width: number, height: number): Star[] {
  let seed = 4711;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: Math.min(420, Math.round((width * height) / 3900)) }, () => {
    let pick = random();
    const colour = COLOURS.find(([share]) => (pick -= share) < 0)?.[1] ?? COLOURS[0][1];
    const depth = random() ** 1.8;
    return {
      x: random(),
      y: random(),
      depth,
      size: 1.3 + depth * 1.3,
      alpha: 0.35 + depth * 0.5,
      colour,
      cross: random() < 0.13,
      speed: 0.3 + random() * 0.9,
      phase: random() * 6.28,
      twinkle: random() < 0.5 ? 0.3 : 0.05,
      glow: 0,
    };
  });
}
