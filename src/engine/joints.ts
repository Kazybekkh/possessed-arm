/**
 * URDF-aligned joint definitions for the SO-101 follower arm.
 * All angles are in radians.
 */

export const JOINT_NAMES = [
  'shoulder_pan',
  'shoulder_lift',
  'elbow_flex',
  'wrist_flex',
  'wrist_roll',
  'gripper',
] as const;

export type JointName = (typeof JOINT_NAMES)[number];

export type JointVector = Record<JointName, number>;

export interface JointLimit {
  lower: number;
  upper: number;
}

/** URDF joint limits in radians. */
export const JOINT_LIMITS: Record<JointName, JointLimit> = {
  shoulder_pan: { lower: -1.91986, upper: 1.91986 },
  shoulder_lift: { lower: -1.74533, upper: 1.74533 },
  elbow_flex: { lower: -1.69, upper: 1.69 },
  wrist_flex: { lower: -1.65806, upper: 1.65806 },
  wrist_roll: { lower: -2.74385, upper: 2.84121 },
  gripper: { lower: -0.174533, upper: 1.74533 },
};

/** Zero/rest pose for the arm. */
export const ZERO_POSE: JointVector = {
  shoulder_pan: 0,
  shoulder_lift: 0,
  elbow_flex: 0,
  wrist_flex: 0,
  wrist_roll: 0,
  gripper: 0,
};

/** Clamp a single joint angle to its URDF limits. */
export function clampJoint(name: JointName, value: number): number {
  const { lower, upper } = JOINT_LIMITS[name];
  return Math.max(lower, Math.min(upper, value));
}

/** Clamp all joints in a vector to their URDF limits. */
export function clampVector(v: JointVector): JointVector {
  return {
    shoulder_pan: clampJoint('shoulder_pan', v.shoulder_pan),
    shoulder_lift: clampJoint('shoulder_lift', v.shoulder_lift),
    elbow_flex: clampJoint('elbow_flex', v.elbow_flex),
    wrist_flex: clampJoint('wrist_flex', v.wrist_flex),
    wrist_roll: clampJoint('wrist_roll', v.wrist_roll),
    gripper: clampJoint('gripper', v.gripper),
  };
}

/** Return true if every joint angle is a finite number. */
export function isFiniteVector(v: Partial<JointVector>): v is JointVector {
  return JOINT_NAMES.every((n) => typeof v[n] === 'number' && isFinite(v[n]));
}

/** Interpolate linearly between two joint vectors. t in [0,1]. */
export function lerpVectors(a: JointVector, b: JointVector, t: number): JointVector {
  const r = {} as JointVector;
  for (const n of JOINT_NAMES) {
    r[n] = a[n] + (b[n] - a[n]) * t;
  }
  return r;
}
