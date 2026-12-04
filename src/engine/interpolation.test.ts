import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { buildTimeline, sampleTimeline, smoothstep, timelineDuration } from './interpolation.js';
import { JOINT_LIMITS, JOINT_NAMES, ZERO_POSE, clampVector, type JointVector } from './joints.js';
import { validatePlan } from './plan.js';

// ---------------------------------------------------------------------------
// smoothstep
// ---------------------------------------------------------------------------

describe('smoothstep', () => {
  it('maps 0 to 0', () => expect(smoothstep(0)).toBe(0));
  it('maps 1 to 1', () => expect(smoothstep(1)).toBe(1));
  it('maps 0.5 to 0.5', () => expect(smoothstep(0.5)).toBeCloseTo(0.5));
  it('clamps below 0', () => expect(smoothstep(-1)).toBe(0));
  it('clamps above 1', () => expect(smoothstep(2)).toBe(1));

  it('property: output always in [0,1]', () => {
    fc.assert(
      fc.property(fc.float({ noNaN: true }), (t) => {
        const v = smoothstep(t);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }),
    );
  });
});

// ---------------------------------------------------------------------------
// buildTimeline / sampleTimeline
// ---------------------------------------------------------------------------

function makeValidPlan(steps: Array<{ duration: number; joints: Partial<JointVector> }>) {
  const fullSteps = steps.map(({ duration, joints }) => ({
    duration,
    joints: { ...ZERO_POSE, ...joints },
  }));
  const result = validatePlan({ version: 1, reply: 'ok', steps: fullSteps });
  if (!result.ok) throw new Error('Invalid plan: ' + JSON.stringify(result.errors));
  return result.plan;
}

describe('buildTimeline', () => {
  it('creates one segment per step', () => {
    const plan = makeValidPlan([
      { duration: 1, joints: {} },
      { duration: 2, joints: {} },
    ]);
    const segs = buildTimeline(plan, ZERO_POSE);
    expect(segs.length).toBe(2);
  });

  it('segment times are contiguous', () => {
    const plan = makeValidPlan([
      { duration: 1, joints: {} },
      { duration: 2, joints: {} },
      { duration: 0.5, joints: {} },
    ]);
    const segs = buildTimeline(plan, ZERO_POSE);
    expect(segs[0].startTime).toBe(0);
    expect(segs[0].endTime).toBe(1);
    expect(segs[1].startTime).toBe(1);
    expect(segs[1].endTime).toBe(3);
    expect(segs[2].startTime).toBe(3);
    expect(segs[2].endTime).toBeCloseTo(3.5);
  });

  it('each segment start equals previous segment end', () => {
    const plan = makeValidPlan([
      { duration: 1, joints: { shoulder_pan: 0.5 } },
      { duration: 1, joints: { shoulder_pan: 1.0 } },
      { duration: 1, joints: { shoulder_pan: 0.0 } },
    ]);
    const segs = buildTimeline(plan, ZERO_POSE);
    for (let i = 1; i < segs.length; i++) {
      for (const n of JOINT_NAMES) {
        expect(segs[i].start[n]).toBeCloseTo(segs[i - 1].end[n]);
      }
    }
  });
});

describe('sampleTimeline - endpoints', () => {
  it('at t=0 returns initial pose', () => {
    const plan = makeValidPlan([{ duration: 1, joints: { shoulder_pan: 1.0 } }]);
    const start = { ...ZERO_POSE, shoulder_pan: 0.3 };
    const segs = buildTimeline(plan, start);
    const sampled = sampleTimeline(segs, 0);
    expect(sampled.shoulder_pan).toBeCloseTo(start.shoulder_pan);
  });

  it('at t=end returns final joints', () => {
    const target: JointVector = { shoulder_pan: 0.5, shoulder_lift: 0, elbow_flex: 0, wrist_flex: 0, wrist_roll: 0, gripper: 0 };
    const plan = makeValidPlan([{ duration: 2, joints: target }]);
    const segs = buildTimeline(plan, ZERO_POSE);
    const sampled = sampleTimeline(segs, 2);
    expect(sampled.shoulder_pan).toBeCloseTo(0.5);
  });

  it('at t > end clamps to final pose', () => {
    const plan = makeValidPlan([{ duration: 1, joints: { shoulder_pan: 0.8 } }]);
    const segs = buildTimeline(plan, ZERO_POSE);
    const sampled = sampleTimeline(segs, 999);
    expect(sampled.shoulder_pan).toBeCloseTo(0.8);
  });
});

describe('sampleTimeline - in-range', () => {
  it('sampled joints stay within URDF limits', () => {
    const plan = makeValidPlan([
      { duration: 1, joints: { shoulder_pan: 1.5, gripper: 1.5 } },
      { duration: 1, joints: { shoulder_pan: -1.5, gripper: 0.1 } },
    ]);
    const segs = buildTimeline(plan, ZERO_POSE);
    const total = timelineDuration(segs);

    for (let i = 0; i <= 100; i++) {
      const t = (i / 100) * total;
      const pose = sampleTimeline(segs, t);
      for (const n of JOINT_NAMES) {
        const { lower, upper } = JOINT_LIMITS[n];
        expect(pose[n]).toBeGreaterThanOrEqual(lower - 1e-9);
        expect(pose[n]).toBeLessThanOrEqual(upper + 1e-9);
      }
    }
  });
});

describe('fast-check: timeline properties', () => {
  const f32 = Math.fround;
  const jointArb = fc.record({
    shoulder_pan: fc.float({ min: f32(-1.91986), max: f32(1.91986), noNaN: true }),
    shoulder_lift: fc.float({ min: f32(-1.74533), max: f32(1.74533), noNaN: true }),
    elbow_flex: fc.float({ min: f32(-1.69), max: f32(1.69), noNaN: true }),
    wrist_flex: fc.float({ min: f32(-1.65806), max: f32(1.65806), noNaN: true }),
    wrist_roll: fc.float({ min: f32(-2.74385), max: f32(2.84121), noNaN: true }),
    gripper: fc.float({ min: f32(-0.174533), max: f32(1.74533), noNaN: true }),
  });

  it('property: sampled joints always within limits', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({ duration: fc.float({ min: f32(0.1), max: f32(5), noNaN: true }), joints: jointArb }),
          { minLength: 1, maxLength: 10 },
        ),
        jointArb,
        fc.float({ min: 0, max: f32(60), noNaN: true }),
        (steps, initial, tRaw) => {
          const plan = makeValidPlan(steps);
          // Clamp initial pose - f32 bounds may slightly exceed double precision limits
          const segs = buildTimeline(plan, clampVector(initial));
          const total = timelineDuration(segs);
          const t = tRaw % (total + 1);
          const pose = sampleTimeline(segs, t);
          for (const n of JOINT_NAMES) {
            const { lower, upper } = JOINT_LIMITS[n];
            expect(pose[n]).toBeGreaterThanOrEqual(lower - 1e-9);
            expect(pose[n]).toBeLessThanOrEqual(upper + 1e-9);
          }
        },
      ),
    );
  });

  it('property: endpoint of segment i matches start of segment i+1', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({ duration: fc.float({ min: f32(0.1), max: f32(5), noNaN: true }), joints: jointArb }),
          { minLength: 2, maxLength: 10 },
        ),
        jointArb,
        (steps, initial) => {
          const plan = makeValidPlan(steps);
          const segs = buildTimeline(plan, clampVector(initial));
          for (let i = 0; i + 1 < segs.length; i++) {
            for (const n of JOINT_NAMES) {
              expect(segs[i + 1].start[n]).toBeCloseTo(segs[i].end[n], 9);
            }
          }
        },
      ),
    );
  });

  it('property: sample at segment end equals segment end pose', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({ duration: fc.float({ min: f32(0.1), max: f32(5), noNaN: true }), joints: jointArb }),
          { minLength: 1, maxLength: 10 },
        ),
        jointArb,
        (steps, initial) => {
          const plan = makeValidPlan(steps);
          const segs = buildTimeline(plan, clampVector(initial));
          for (const seg of segs) {
            const sampled = sampleTimeline(segs, seg.endTime);
            for (const n of JOINT_NAMES) {
              expect(sampled[n]).toBeCloseTo(seg.end[n], 9);
            }
          }
        },
      ),
    );
  });
});
