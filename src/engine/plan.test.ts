import { describe, it, expect } from 'vitest';
import { validatePlan } from './plan.js';
import { JOINT_LIMITS, JOINT_NAMES } from './joints.js';

const BASE_STEP = { duration: 1, joints: { shoulder_pan: 0, shoulder_lift: 0, elbow_flex: 0, wrist_flex: 0, wrist_roll: 0, gripper: 0 } };

function makePlan(overrides: Record<string, unknown> = {}, stepOverrides: Record<string, unknown> = {}) {
  return {
    version: 1,
    reply: 'Test reply',
    steps: [{ ...BASE_STEP, ...stepOverrides }],
    ...overrides,
  };
}

describe('validatePlan - accepts valid plans', () => {
  it('accepts a minimal valid plan', () => {
    const result = validatePlan(makePlan());
    expect(result.ok).toBe(true);
  });

  it('accepts a plan with a named pose', () => {
    const result = validatePlan(makePlan({}, { joints: undefined, pose: 'rest' }));
    expect(result.ok).toBe(true);
  });

  it('accepts a plan with a prop event', () => {
    const result = validatePlan(makePlan({}, { event: { kind: 'grasp', prop: 'skull' } }));
    expect(result.ok).toBe(true);
  });
});

describe('validatePlan - rejects malformed inputs', () => {
  it('rejects null', () => {
    expect(validatePlan(null).ok).toBe(false);
  });

  it('rejects an array', () => {
    expect(validatePlan([]).ok).toBe(false);
  });

  it('rejects wrong version', () => {
    expect(validatePlan(makePlan({ version: 2 })).ok).toBe(false);
  });

  it('rejects missing reply', () => {
    expect(validatePlan(makePlan({ reply: undefined })).ok).toBe(false);
  });

  it('rejects reply that is too long', () => {
    expect(validatePlan(makePlan({ reply: 'a'.repeat(301) })).ok).toBe(false);
  });

  it('rejects empty steps array', () => {
    expect(validatePlan(makePlan({ steps: [] })).ok).toBe(false);
  });

  it('rejects too many steps', () => {
    const steps = Array.from({ length: 21 }, () => ({ ...BASE_STEP }));
    expect(validatePlan({ version: 1, reply: 'hi', steps }).ok).toBe(false);
  });

  it('rejects step with zero duration', () => {
    expect(validatePlan(makePlan({}, { duration: 0 })).ok).toBe(false);
  });

  it('rejects step with negative duration', () => {
    expect(validatePlan(makePlan({}, { duration: -1 })).ok).toBe(false);
  });

  it('rejects step with excessive duration', () => {
    expect(validatePlan(makePlan({}, { duration: 11 })).ok).toBe(false);
  });

  it('rejects step with both pose and joints', () => {
    expect(validatePlan(makePlan({}, { pose: 'rest', joints: { shoulder_pan: 0, shoulder_lift: 0, elbow_flex: 0, wrist_flex: 0, wrist_roll: 0, gripper: 0 } })).ok).toBe(false);
  });

  it('rejects step with no target', () => {
    const step = { duration: 1 };
    expect(validatePlan({ version: 1, reply: 'hi', steps: [step] }).ok).toBe(false);
  });

  it('rejects an unknown pose name', () => {
    expect(validatePlan(makePlan({}, { joints: undefined, pose: 'nonexistent_pose' })).ok).toBe(false);
  });

  it('rejects inherited names as poses', () => {
    expect(validatePlan(makePlan({}, { joints: undefined, pose: 'constructor' })).ok).toBe(false);
  });

  it('rejects missing or unknown joint names', () => {
    const { gripper, ...missing } = BASE_STEP.joints;
    expect(validatePlan(makePlan({}, { joints: missing })).ok).toBe(false);
    expect(validatePlan(makePlan({}, { joints: { ...missing, grip: gripper } })).ok).toBe(false);
    expect(validatePlan(makePlan({}, { joints: { ...BASE_STEP.joints, grip: gripper } })).ok).toBe(false);
  });

  it('rejects a step with NaN joint value', () => {
    expect(validatePlan(makePlan({}, { joints: { ...BASE_STEP.joints, shoulder_pan: NaN } })).ok).toBe(false);
  });

  it('rejects an unknown top-level field', () => {
    expect(validatePlan({ version: 1, reply: 'hi', steps: [BASE_STEP], bogus: true }).ok).toBe(false);
  });

  it('rejects an invalid prop event kind', () => {
    expect(validatePlan(makePlan({}, { event: { kind: 'explode', prop: 'skull' } })).ok).toBe(false);
  });

  it('rejects an invalid prop event prop id', () => {
    expect(validatePlan(makePlan({}, { event: { kind: 'grasp', prop: 'wand' } })).ok).toBe(false);
  });
});

describe('validatePlan - joint clamping', () => {
  it('clamps out-of-range joints and still accepts the plan', () => {
    const result = validatePlan(makePlan({}, { joints: { shoulder_pan: 999, shoulder_lift: 0, elbow_flex: 0, wrist_flex: 0, wrist_roll: 0, gripper: 0 } }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.plan.steps[0].joints.shoulder_pan).toBe(JOINT_LIMITS.shoulder_pan.upper);
  });

  it('clamped plan has all joints within limits', () => {
    const bigJoints: Record<string, number> = {};
    for (const n of JOINT_NAMES) bigJoints[n] = 999;
    const result = validatePlan({ version: 1, reply: 'hi', steps: [{ duration: 1, joints: bigJoints }] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    for (const n of JOINT_NAMES) {
      const v = result.plan.steps[0].joints[n];
      expect(v).toBeLessThanOrEqual(JOINT_LIMITS[n].upper);
      expect(v).toBeGreaterThanOrEqual(JOINT_LIMITS[n].lower);
    }
  });
});
