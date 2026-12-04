/**
 * Timeline sampling and smooth interpolation for normalized plans.
 *
 * Provides cubic ease-in-out within each segment so that the arm accelerates
 * and decelerates rather than snapping between keyframes.
 */

import { type JointVector, JOINT_NAMES, JOINT_LIMITS, lerpVectors } from './joints.js';
import { type NormalizedPlan, type NormalizedStep } from './plan.js';

/** Smooth step (cubic ease-in-out). Maps t in [0,1] to [0,1]. */
export function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * A resolved timeline segment: start and end joint vectors plus duration.
 */
export interface TimelineSegment {
  start: JointVector;
  end: JointVector;
  startTime: number;
  endTime: number;
  stepIndex: number;
}

/**
 * Build an array of timeline segments from a normalized plan and an initial
 * pose. The initial pose is prepended so playback starts from whatever is
 * currently shown on screen.
 */
export function buildTimeline(
  plan: NormalizedPlan,
  currentPose: JointVector,
): TimelineSegment[] {
  const segments: TimelineSegment[] = [];
  let time = 0;
  let prev = currentPose;

  for (let i = 0; i < plan.steps.length; i++) {
    const step: NormalizedStep = plan.steps[i];
    const start = prev;
    const end = step.joints;
    segments.push({
      start,
      end,
      startTime: time,
      endTime: time + step.duration,
      stepIndex: i,
    });
    time += step.duration;
    prev = end;
  }

  return segments;
}

/** Total duration in seconds of a built timeline. */
export function timelineDuration(segments: TimelineSegment[]): number {
  if (segments.length === 0) return 0;
  return segments[segments.length - 1].endTime;
}

/**
 * Sample the arm pose at an absolute time `t` within the timeline.
 * Uses cubic ease-in-out within each segment.
 * Returns the last keyframe pose for t >= total duration.
 */
export function sampleTimeline(segments: TimelineSegment[], t: number): JointVector {
  if (segments.length === 0) {
    return { shoulder_pan: 0, shoulder_lift: 0, elbow_flex: 0, wrist_flex: 0, wrist_roll: 0, gripper: 0 };
  }

  // Before the start
  if (t <= segments[0].startTime) return segments[0].start;

  // After the end
  const last = segments[segments.length - 1];
  if (t >= last.endTime) return last.end;

  // Find the containing segment
  for (const seg of segments) {
    if (t >= seg.startTime && t <= seg.endTime) {
      const dur = seg.endTime - seg.startTime;
      const local = dur > 0 ? (t - seg.startTime) / dur : 1;
      const eased = smoothstep(local);
      return lerpVectors(seg.start, seg.end, eased);
    }
  }

  return last.end;
}

/**
 * Verify that sampled joints stay within URDF limits at all given times.
 * Returns the first violation found, or null if all are within limits.
 */
export function checkBounds(
  segments: TimelineSegment[],
  times: number[],
): { joint: string; value: number; limit: { lower: number; upper: number } } | null {
  for (const t of times) {
    const pose = sampleTimeline(segments, t);
    for (const n of JOINT_NAMES) {
      const v = pose[n];
      const { lower, upper } = JOINT_LIMITS[n];
      if (v < lower - 1e-9 || v > upper + 1e-9) {
        return { joint: n, value: v, limit: { lower, upper } };
      }
    }
  }
  return null;
}
