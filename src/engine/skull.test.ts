import { describe, expect, it } from 'vitest';
import { isAboveCauldron, skullDropPosition } from './skull.js';

describe('isAboveCauldron', () => {
  it('accepts aligned releases and rejects horizontal misses', () => {
    expect(isAboveCauldron(0.16, 0.32, 0.1)).toBe(true);
    expect(isAboveCauldron(0.22, 0.38, 0.1)).toBe(true);
    expect(isAboveCauldron(0.24, 0.4, 0.1)).toBe(false);
  });
});

describe('skullDropPosition', () => {
  it.each([
    [0.4, -0.2, -0.515],
    [1.2, 0.5, -0.515],
    [-1.3, 0, -0.845],
    [0, -0.7, -0.845],
  ])('drops at (%s, %s) on the surface below', (x, z, y) => {
    const [dropX, dropY, dropZ] = skullDropPosition(x, z);
    expect([dropX, dropZ]).toEqual([x, z]);
    expect(dropY).toBeCloseTo(y);
  });
});
