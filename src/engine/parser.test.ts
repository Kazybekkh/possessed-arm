import { describe, it, expect } from 'vitest';
import { parseCommand, EXAMPLE_COMMANDS } from './parser.js';
import { JOINT_NAMES, JOINT_LIMITS } from './joints.js';
import { buildTimeline, sampleTimeline, timelineDuration } from './interpolation.js';
import { ZERO_POSE } from './joints.js';

describe('parseCommand - known commands', () => {
  it('routes polite commands by their action, not by "you"', () => {
    expect(parseCommand('Can you bow?')).toEqual(parseCommand('bow'));
    expect(parseCommand('Could you grab the skull?')).toEqual(parseCommand('grab the skull'));
    expect(parseCommand('you')).toEqual(parseCommand('point'));
  });

  const cases: Array<[string, string]> = [
    ['wave', 'wave'],
    ['Wave at me!', 'wave'],
    ['point', 'point'],
    ['Point at something', 'point'],
    ['grab the skull', 'grab_skull'],
    ['Grab the skull', 'grab_skull'],
    ['pick up the skull', 'grab_skull'],
    ['place the skull in the cauldron', 'place_skull'],
    ['drop the skull', 'place_skull'],
    ['write in the air', 'write'],
    ['bow', 'bow'],
    ['kneel', 'bow'],
  ];

  for (const [input, _demoKey] of cases) {
    it(`"${input}" returns a success`, () => {
      const result = parseCommand(input);
      expect(result.kind).toBe('success');
    });

    it(`"${input}" result has source=local`, () => {
      const result = parseCommand(input);
      expect(result.source).toBe('local');
    });
  }

  it('"grab and place" returns grab_and_place plan', () => {
    const result = parseCommand('grab and place the skull');
    expect(result.kind).toBe('success');
    if (result.kind !== 'success') return;
    // Grab-and-place has a grasp and release event
    const events = result.plan.steps.filter(s => s.event).map(s => s.event!.kind);
    expect(events).toContain('grasp');
    expect(events).toContain('release');
  });
});

describe('parseCommand - unknown commands', () => {
  const unknowns = ['dance', 'sing', 'fly', 'xyz123', '', '   '];

  for (const input of unknowns) {
    it(`"${input}" returns unknown`, () => {
      const result = parseCommand(input);
      expect(result.kind).toBe('unknown');
    });
  }

  it('unknown result includes example commands', () => {
    const result = parseCommand('dance');
    expect(result.kind).toBe('unknown');
    if (result.kind !== 'unknown') return;
    expect(result.examples.length).toBeGreaterThan(0);
    for (const e of EXAMPLE_COMMANDS) {
      expect(result.examples).toContain(e);
    }
  });
});

describe('parseCommand - plan properties', () => {
  it('wave plan has at least 3 steps', () => {
    const result = parseCommand('wave');
    expect(result.kind).toBe('success');
    if (result.kind !== 'success') return;
    expect(result.plan.steps.length).toBeGreaterThanOrEqual(3);
  });

  it('all plans have non-empty reply', () => {
    for (const cmd of ['wave', 'point', 'grab the skull', 'place the skull', 'write', 'bow']) {
      const result = parseCommand(cmd);
      expect(result.kind).toBe('success');
      if (result.kind !== 'success') return;
      expect(result.plan.reply.length).toBeGreaterThan(0);
    }
  });

  it('all demo plans stay within joint limits when sampled', () => {
    const commands = ['wave', 'point', 'grab the skull', 'place the skull', 'write', 'bow', 'grab and place'];
    for (const cmd of commands) {
      const result = parseCommand(cmd);
      if (result.kind !== 'success') continue;
      const segs = buildTimeline(result.plan, ZERO_POSE);
      const total = timelineDuration(segs);
      for (let i = 0; i <= 50; i++) {
        const t = (i / 50) * total;
        const pose = sampleTimeline(segs, t);
        for (const n of JOINT_NAMES) {
          const { lower, upper } = JOINT_LIMITS[n];
          expect(pose[n]).toBeGreaterThanOrEqual(lower - 1e-9);
          expect(pose[n]).toBeLessThanOrEqual(upper + 1e-9);
        }
      }
    }
  });
});
