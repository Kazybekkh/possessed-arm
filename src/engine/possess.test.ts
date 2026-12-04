import { describe, expect, it } from 'vitest';
import { onRequestPost } from '../../functions/api/possess.js';

describe('POST /api/possess', () => {
  it.each([false, true])('returns normalized plans with events (string output: %s)', async (stringOutput) => {
    const event = { kind: 'grasp', prop: 'skull' };
    const plan = { version: 1, reply: 'A lovely skull.', steps: [{ duration: 1, pose: 'grasp_skull', event }] };
    const response = await onRequestPost({
      request: new Request('https://example.test/api/possess', {
        method: 'POST',
        body: JSON.stringify({ command: 'grab the skull' }),
      }),
      env: { AI: { run: async () => ({ response: stringOutput ? JSON.stringify(plan) : plan }) } },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      version: 1,
      reply: plan.reply,
      steps: [{ duration: 1, joints: { gripper: 0.1 }, event }],
    });
  });
});
