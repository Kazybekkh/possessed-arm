export const BENCH_WIDTH = 2.4;
export const BENCH_DEPTH = 1;
export const BENCH_Y = -0.6;
export const BENCH_THICKNESS = 0.06;
export const FLOOR_Y = -0.9;

export type SkullPosition = [number, number, number];

export const SKULL_DROP: SkullPosition = [0.16, -0.465, 0.32];

export function isAboveCauldron(x: number, z: number, tolerance: number): boolean {
  return Math.hypot(x - SKULL_DROP[0], z - SKULL_DROP[2]) <= tolerance;
}

export function skullDropPosition(x: number, z: number): SkullPosition {
  const aboveBench = Math.abs(x) <= BENCH_WIDTH / 2 && Math.abs(z) <= BENCH_DEPTH / 2;
  const surface = aboveBench ? BENCH_Y + BENCH_THICKNESS / 2 : FLOOR_Y;
  return [x, surface + 0.055, z];
}
