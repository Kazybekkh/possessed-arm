/**
 * Deterministic local command parser.
 *
 * Normalizes command text, maps known phrases to named demo routines, and
 * returns a typed result with an in-character reply. Unknown commands return
 * a no-plan result with examples.
 */

import { DEMOS } from './demos.js';
import type { NormalizedPlan } from './plan.js';

export interface ParseSuccess {
  kind: 'success';
  plan: NormalizedPlan;
  source: 'local';
}

export interface ParseUnknown {
  kind: 'unknown';
  reply: string;
  examples: string[];
  source: 'local';
}

export type ParseResult = ParseSuccess | ParseUnknown;

/** Example commands shown to the player. */
export const EXAMPLE_COMMANDS: string[] = [
  'wave',
  'point',
  'grab the skull',
  'place the skull in the cauldron',
  'write in the air',
  'bow',
];

/** Normalize input: lowercase, strip punctuation, collapse whitespace. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Routing table: normalized phrase fragments -> demo key. */
const ROUTES: Array<{ patterns: string[]; demo: string }> = [
  { patterns: ['wave', 'hello', 'greet'], demo: 'wave' },
  { patterns: ['point', 'accuse'], demo: 'point' },
  {
    patterns: ['grab and place', 'pick up and place', 'move the skull', 'carry the skull', 'pick place', 'take skull to cauldron'],
    demo: 'grab_and_place',
  },
  {
    patterns: ['grab skull', 'grab the skull', 'pick up skull', 'pick up the skull', 'take skull', 'take the skull', 'lift skull', 'lift the skull'],
    demo: 'grab_skull',
  },
  {
    patterns: ['place skull', 'place the skull', 'drop skull', 'drop the skull', 'put skull', 'put the skull', 'cauldron'],
    demo: 'place_skull',
  },
  {
    patterns: ['write', 'scribe', 'inscribe', 'spell out', 'doom'],
    demo: 'write',
  },
  {
    patterns: ['bow', 'kneel', 'curtsy'],
    demo: 'bow',
  },
  { patterns: ['you'], demo: 'point' },
];

export function parseCommand(input: string): ParseResult {
  const norm = normalize(input);

  // Try routes in order - longer/more-specific patterns first
  for (const route of ROUTES) {
    for (const pattern of route.patterns) {
      if (pattern === 'you' ? norm === pattern : ` ${norm} `.includes(` ${pattern} `)) {
        const fn = DEMOS[route.demo];
        if (fn) {
          return { kind: 'success', plan: fn(), source: 'local' };
        }
      }
    }
  }

  return {
    kind: 'unknown',
    reply: "I sense your presence... but your words are lost on the wind. Perhaps you meant one of these?",
    examples: EXAMPLE_COMMANDS,
    source: 'local',
  };
}
