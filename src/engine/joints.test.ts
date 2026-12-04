import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  clampJoint,
  clampVector,
  isFiniteVector,
  JOINT_LIMITS,
  JOINT_NAMES,
  lerpVectors,
  ZERO_POSE,
} from './joints.js';

describe('clampJoint', () => {
  it('leaves an in-range value unchanged', () => {
    expect(clampJoint('shoulder_pan', 0)).toBe(0);
    expect(clampJoint('gripper', 0.5)).toBe(0.5);
  });

  it('clamps a value above the upper limit', () => {
    expect(clampJoint('shoulder_pan', 999)).toBe(JOINT_LIMITS.shoulder_pan.upper);
  });

  it('clamps a value below the lower limit', () => {
    expect(clampJoint('wrist_roll', -999)).toBe(JOINT_LIMITS.wrist_roll.lower);
  });

  it('property: clamped value is always within limits', () => {
    fc.assert(
      fc.property(fc.float({ noNaN: true }), (v) => {
        for (const name of JOINT_NAMES) {
          const c = clampJoint(name, v);
          const { lower, upper } = JOINT_LIMITS[name];
          expect(c).toBeGreaterThanOrEqual(lower);
          expect(c).toBeLessThanOrEqual(upper);
        }
      }),
    );
  });
});

describe('clampVector', () => {
  it('clamps all joints independently', () => {
    const big = {
      shoulder_pan: 999,
      shoulder_lift: -999,
      elbow_flex: 999,
      wrist_flex: -999,
      wrist_roll: 999,
      gripper: 999,
    };
    const result = clampVector(big);
    for (const name of JOINT_NAMES) {
      const { lower, upper } = JOINT_LIMITS[name];
      expect(result[name]).toBeGreaterThanOrEqual(lower);
      expect(result[name]).toBeLessThanOrEqual(upper);
    }
  });
});

describe('isFiniteVector', () => {
  it('accepts the zero pose', () => {
    expect(isFiniteVector(ZERO_POSE)).toBe(true);
  });

  it('rejects a vector with NaN', () => {
    expect(isFiniteVector({ ...ZERO_POSE, shoulder_pan: NaN })).toBe(false);
  });

  it('rejects a partial vector', () => {
    expect(isFiniteVector({ shoulder_pan: 0 })).toBe(false);
  });
});

describe('lerpVectors', () => {
  it('returns start at t=0', () => {
    const a = ZERO_POSE;
    const b = { shoulder_pan: 1, shoulder_lift: 1, elbow_flex: 1, wrist_flex: 1, wrist_roll: 1, gripper: 1 };
    const r = lerpVectors(a, b, 0);
    for (const n of JOINT_NAMES) expect(r[n]).toBeCloseTo(a[n]);
  });

  it('returns end at t=1', () => {
    const a = ZERO_POSE;
    const b = { shoulder_pan: 1, shoulder_lift: 1, elbow_flex: 1, wrist_flex: 1, wrist_roll: 1, gripper: 1 };
    const r = lerpVectors(a, b, 1);
    for (const n of JOINT_NAMES) expect(r[n]).toBeCloseTo(b[n]);
  });

  it('returns midpoint at t=0.5', () => {
    const a = ZERO_POSE;
    const b = { shoulder_pan: 2, shoulder_lift: 2, elbow_flex: 2, wrist_flex: 2, wrist_roll: 2, gripper: 2 };
    const r = lerpVectors(a, b, 0.5);
    for (const n of JOINT_NAMES) expect(r[n]).toBeCloseTo(1);
  });
});
