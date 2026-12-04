/**
 * Plan schema, validation, and normalization.
 *
 * A plan is a versioned JSON envelope describing a sequence of arm motions.
 * Only structurally valid, bounded plans may reach the animation layer.
 */

import { clampVector, isFiniteVector, JOINT_NAMES, type JointVector, ZERO_POSE } from './joints.js';
import { POSE_LIBRARY } from './poses.js';

// ---------------------------------------------------------------------------
// Schema types
// ---------------------------------------------------------------------------

export type PropId = 'skull' | 'cauldron';
export type EventKind = 'grasp' | 'release';

export interface PropEvent {
  kind: EventKind;
  prop: PropId;
}

export interface PlanStep {
  /** Duration in seconds. Must be > 0 and <= MAX_STEP_DURATION. */
  duration: number;
  /** Named pose from the pose library, OR explicit joint targets. */
  pose?: string;
  joints?: Partial<Record<string, number>>;
  /** Optional prop event fired at the start of this segment boundary. */
  event?: PropEvent;
}

export interface Plan {
  version: 1;
  reply: string;
  steps: PlanStep[];
}

// ---------------------------------------------------------------------------
// Limits
// ---------------------------------------------------------------------------

const MAX_STEPS = 20;
const MAX_STEP_DURATION = 10; // seconds
const MAX_TOTAL_DURATION = 30; // seconds
const MAX_REPLY_LENGTH = 300;

// ---------------------------------------------------------------------------
// Validation errors
// ---------------------------------------------------------------------------

export type ValidationError =
  | { tag: 'bad_version' }
  | { tag: 'missing_reply' }
  | { tag: 'reply_too_long'; length: number }
  | { tag: 'no_steps' }
  | { tag: 'too_many_steps'; count: number }
  | { tag: 'total_duration_exceeded'; total: number }
  | { tag: 'step_bad_duration'; index: number; duration: unknown }
  | { tag: 'step_no_target'; index: number }
  | { tag: 'step_both_targets'; index: number }
  | { tag: 'step_unknown_pose'; index: number; name: string }
  | { tag: 'step_bad_joints'; index: number }
  | { tag: 'step_bad_event'; index: number }
  | { tag: 'unknown_fields' };

export type ValidationResult =
  | { ok: true; plan: NormalizedPlan }
  | { ok: false; errors: ValidationError[] };

// ---------------------------------------------------------------------------
// Normalized form - all names resolved, joints clamped
// ---------------------------------------------------------------------------

export interface NormalizedStep {
  duration: number;
  joints: JointVector;
  event?: PropEvent;
}

export interface NormalizedPlan {
  reply: string;
  steps: NormalizedStep[];
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const KNOWN_TOP_FIELDS = new Set(['version', 'reply', 'steps']);
const KNOWN_STEP_FIELDS = new Set(['duration', 'pose', 'joints', 'event']);
const VALID_PROP_IDS: PropId[] = ['skull', 'cauldron'];
const VALID_EVENT_KINDS: EventKind[] = ['grasp', 'release'];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function validatePlan(raw: unknown): ValidationResult {
  const errors: ValidationError[] = [];

  if (!isRecord(raw)) {
    return { ok: false, errors: [{ tag: 'bad_version' }] };
  }

  // Unknown top-level fields
  for (const k of Object.keys(raw)) {
    if (!KNOWN_TOP_FIELDS.has(k)) {
      errors.push({ tag: 'unknown_fields' });
      break;
    }
  }

  if (raw['version'] !== 1) errors.push({ tag: 'bad_version' });

  if (typeof raw['reply'] !== 'string') {
    errors.push({ tag: 'missing_reply' });
  } else if (raw['reply'].length > MAX_REPLY_LENGTH) {
    errors.push({ tag: 'reply_too_long', length: raw['reply'].length });
  }

  if (!Array.isArray(raw['steps'])) {
    errors.push({ tag: 'no_steps' });
    return { ok: false, errors };
  }

  const steps = raw['steps'];
  if (steps.length === 0) {
    errors.push({ tag: 'no_steps' });
    return { ok: false, errors };
  }
  if (steps.length > MAX_STEPS) {
    errors.push({ tag: 'too_many_steps', count: steps.length });
    return { ok: false, errors };
  }

  if (errors.length > 0) return { ok: false, errors };

  // Per-step validation
  const normalizedSteps: NormalizedStep[] = [];
  let totalDuration = 0;

  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (!isRecord(s)) {
      errors.push({ tag: 'step_no_target', index: i });
      continue;
    }

    // Unknown step fields
    for (const k of Object.keys(s)) {
      if (!KNOWN_STEP_FIELDS.has(k)) {
        errors.push({ tag: 'unknown_fields' });
        break;
      }
    }

    // Duration
    const dur = s['duration'];
    if (typeof dur !== 'number' || !isFinite(dur) || dur <= 0 || dur > MAX_STEP_DURATION) {
      errors.push({ tag: 'step_bad_duration', index: i, duration: dur });
      continue;
    }
    totalDuration += dur;

    // Target - must have exactly one of pose or joints
    const hasPose = 'pose' in s && s['pose'] !== undefined;
    const hasJoints = 'joints' in s && s['joints'] !== undefined;
    if (hasPose && hasJoints) {
      errors.push({ tag: 'step_both_targets', index: i });
      continue;
    }
    if (!hasPose && !hasJoints) {
      errors.push({ tag: 'step_no_target', index: i });
      continue;
    }

    let joints: JointVector;

    if (hasPose) {
      const poseName = s['pose'];
      if (typeof poseName !== 'string' || !(poseName in POSE_LIBRARY)) {
        errors.push({ tag: 'step_unknown_pose', index: i, name: String(poseName) });
        continue;
      }
      joints = POSE_LIBRARY[poseName as keyof typeof POSE_LIBRARY];
    } else {
      const jRaw = s['joints'];
      if (!isRecord(jRaw)) {
        errors.push({ tag: 'step_bad_joints', index: i });
        continue;
      }
      // Build partial vector from raw, ignoring unknown joint names
      const partial: Partial<JointVector> = { ...ZERO_POSE };
      for (const n of JOINT_NAMES) {
        const val = jRaw[n];
        if (val !== undefined) {
          if (typeof val !== 'number' || !isFinite(val)) {
            errors.push({ tag: 'step_bad_joints', index: i });
            break;
          }
          partial[n] = val;
        }
      }
      if (!isFiniteVector(partial)) {
        errors.push({ tag: 'step_bad_joints', index: i });
        continue;
      }
      joints = clampVector(partial);
    }

    // Optional prop event
    let event: PropEvent | undefined;
    if ('event' in s) {
      const ev = s['event'];
      if (
        !isRecord(ev) ||
        !VALID_EVENT_KINDS.includes(ev['kind'] as EventKind) ||
        !VALID_PROP_IDS.includes(ev['prop'] as PropId)
      ) {
        errors.push({ tag: 'step_bad_event', index: i });
        continue;
      }
      event = { kind: ev['kind'] as EventKind, prop: ev['prop'] as PropId };
    }

    normalizedSteps.push({ duration: dur, joints, event });
  }

  if (totalDuration > MAX_TOTAL_DURATION) {
    errors.push({ tag: 'total_duration_exceeded', total: totalDuration });
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    plan: {
      reply: (raw['reply'] as string),
      steps: normalizedSteps,
    },
  };
}
