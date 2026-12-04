/**
 * Six named demo routines plus a composed grab-and-place sequence.
 * Each routine returns a NormalizedPlan ready for playback.
 */

import { POSE_LIBRARY } from './poses.js';
import type { NormalizedPlan, NormalizedStep } from './plan.js';

function step(duration: number, pose: keyof typeof POSE_LIBRARY, event?: NormalizedStep['event']): NormalizedStep {
  return { duration, joints: POSE_LIBRARY[pose], event };
}

/** 1. Wave */
export function demoWave(): NormalizedPlan {
  return {
    reply: "Heeheehee... behold my ghostly greeting!",
    steps: [
      step(0.6, 'wave_a'),
      step(0.4, 'wave_b'),
      step(0.4, 'wave_c'),
      step(0.4, 'wave_b'),
      step(0.4, 'wave_c'),
      step(0.4, 'wave_b'),
      step(0.6, 'rest'),
    ],
  };
}

/** 2. Point */
export function demoPoint(): NormalizedPlan {
  return {
    reply: "YOU! Yes, you... I see you staring.",
    steps: [
      step(0.7, 'point'),
      step(0.5, 'point_left'),
      step(0.5, 'point_right'),
      step(0.5, 'point'),
      step(0.7, 'rest'),
    ],
  };
}

/** 3. Grab the skull */
export function demoGrabSkull(): NormalizedPlan {
  return {
    reply: "Ah, the skull... such a lovely companion.",
    steps: [
      step(0.5, 'reach_skull'),
      step(0.6, 'grasp_skull', { kind: 'grasp', prop: 'skull' }),
      step(0.6, 'lift_skull'),
      step(0.5, 'rest'),
    ],
  };
}

/** 4. Place the skull in the cauldron */
export function demoPlaceSkull(): NormalizedPlan {
  return {
    reply: "Into the cauldron you go, dear skull!",
    steps: [
      step(0.5, 'lift_skull'),
      step(0.7, 'carry_skull'),
      step(0.6, 'over_cauldron'),
      step(0.5, 'drop_cauldron', { kind: 'release', prop: 'skull' }),
      step(0.6, 'rest'),
    ],
  };
}

/** 5. Grab and place composed sequence */
export function demoGrabAndPlace(): NormalizedPlan {
  return {
    reply: "Watch closely as I move this delightful skull to the cauldron!",
    steps: [
      step(0.5, 'reach_skull'),
      step(0.6, 'grasp_skull', { kind: 'grasp', prop: 'skull' }),
      step(0.6, 'lift_skull'),
      step(0.7, 'carry_skull'),
      step(0.6, 'over_cauldron'),
      step(0.5, 'drop_cauldron', { kind: 'release', prop: 'skull' }),
      step(0.6, 'rest'),
    ],
  };
}

/** 6. Write in the air */
export function demoWrite(): NormalizedPlan {
  return {
    reply: "I write your doom in the ether... can you read it?",
    steps: [
      step(0.5, 'write_a'),
      step(0.4, 'write_b'),
      step(0.4, 'write_c'),
      step(0.4, 'write_d'),
      step(0.4, 'write_a'),
      step(0.4, 'write_b'),
      step(0.4, 'write_c'),
      step(0.6, 'rest'),
    ],
  };
}

/** 7. Bow */
export function demoBow(): NormalizedPlan {
  return {
    reply: "I bow to no one... and yet, here I am.",
    steps: [
      step(0.8, 'bow_down'),
      step(0.4, 'bow_up'),
      step(0.4, 'bow_down'),
      step(0.7, 'rest'),
    ],
  };
}

/** Map of all named demos. */
export const DEMOS: Record<string, () => NormalizedPlan> = {
  wave: demoWave,
  point: demoPoint,
  grab_skull: demoGrabSkull,
  place_skull: demoPlaceSkull,
  grab_and_place: demoGrabAndPlace,
  write: demoWrite,
  bow: demoBow,
};
