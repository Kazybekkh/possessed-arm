import { describe, expect, it } from 'vitest';
import { skullDropPosition } from './skull.js';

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
