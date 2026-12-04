/**
 * POST /api/possess
 *
 * Cloudflare Pages Function that interprets a command using Workers AI and
 * returns a validated plan or a controlled error. The plan schema is strictly
 * enforced before the response is forwarded to the client.
 */

import { validatePlan } from '../../src/engine/plan.js';

interface Env {
  AI: {
    run(model: string, options: Record<string, unknown>): Promise<unknown>;
  };
}

interface RequestBody {
  command: string;
}

const MAX_COMMAND_LENGTH = 200;

const SYSTEM_PROMPT = `You are the ghost that possesses an SO-101 robot arm in a haunted lab. When given a command, you respond with a JSON plan describing how to move the arm. Reply ONLY with valid JSON matching the exact schema below. Never add text outside the JSON.

The arm has six joints: shoulder_pan, shoulder_lift, elbow_flex, wrist_flex, wrist_roll, gripper.
Joint limits (radians): shoulder_pan [-1.91986, 1.91986], shoulder_lift [-1.74533, 1.74533], elbow_flex [-1.69, 1.69], wrist_flex [-1.65806, 1.65806], wrist_roll [-2.74385, 2.84121], gripper [-0.174533, 1.74533].

Required schema:
{
  "version": 1,
  "reply": "<in-character ghost reply, max 200 chars>",
  "steps": [
    {
      "duration": <seconds, 0.1 to 8.0>,
      "joints": {
        "shoulder_pan": <number>,
        "shoulder_lift": <number>,
        "elbow_flex": <number>,
        "wrist_flex": <number>,
        "wrist_roll": <number>,
        "gripper": <number>
      }
    }
  ]
}

Rules:
- Include 2 to 8 steps.
- All joint values must be finite numbers within their limits.
- Each step must have EITHER "joints" OR "pose" (not both), where pose is one of: rest, wave_a, wave_b, wave_c, point, bow_down, bow_up, reach_skull, grasp_skull, lift_skull, carry_skull, over_cauldron, drop_cauldron, write_a, write_b, write_c, write_d.
- For a wave, use wave_a, wave_b, wave_c, wave_b, and rest. For a bow, use bow_down, bow_up, and rest.
- To pick up the skull, use reach_skull, grasp_skull, lift_skull, and rest. Add "event": {"kind":"grasp","prop":"skull"} only on grasp_skull.
- To place a held skull in the cauldron, use lift_skull, carry_skull, over_cauldron, drop_cauldron, and rest. Add "event": {"kind":"release","prop":"skull"} only on drop_cauldron.
- Never include unknown fields.
- The reply must be short, spooky, and in-character.`;

export const onRequestPost: (ctx: { request: Request; env: Env }) => Promise<Response> = async ({ request, env }) => {
  // Parse and validate request body
  let body: RequestBody;
  try {
    body = (await request.json()) as RequestBody;
  } catch {
    return jsonError('Invalid JSON body', 400);
  }

  if (typeof body?.command !== 'string') {
    return jsonError('Missing command field', 400);
  }

  const command = body.command.trim();
  if (!command) {
    return jsonError('Empty command', 400);
  }
  if (command.length > MAX_COMMAND_LENGTH) {
    return jsonError('Command too long', 400);
  }

  // Check AI binding
  if (!env?.AI) {
    return jsonError('AI binding unavailable', 503);
  }

  let rawPlan: unknown;
  try {
    const response = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: command },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 800,
      temperature: 0.2,
    });

    const output = (response as { response?: unknown })?.response;
    if (!output) {
      return jsonError('AI returned empty response', 502);
    }

    rawPlan = typeof output === 'string' ? JSON.parse(output) : output;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI error';
    return jsonError(`AI request failed: ${msg}`, 502);
  }

  // Independently validate the plan
  const result = validatePlan(rawPlan);
  if (!result.ok) {
    return jsonError(
      `AI plan failed validation: ${result.errors.map((e) => e.tag).join(', ')}`,
      502,
    );
  }

  return new Response(JSON.stringify({ version: 1, ...result.plan }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
