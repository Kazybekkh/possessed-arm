# Possessed Arm

A Kiroween Frankenstein entry. The ghost of an SO-101 follower arm haunts a lab and obeys your commands. Type or speak to the ghost, and watch the arm perform wave, point, write, bow, and skull-to-cauldron grab-and-place sequences.

Everything runs in the browser. No hardware or robot control is involved.

---

## Play

Open the app, type a command in the input, or hold the microphone button to speak. The ghost replies in character and the arm moves. Use the example buttons to discover the six built-in demos without guessing.

**Supported commands:**

| Command | What the arm does |
|---|---|
| wave | Waves hello with wrist flicks |
| point | Points forward, left, and right |
| grab the skull | Reaches to the skull prop and closes the gripper |
| place the skull in the cauldron | Carries the skull to the cauldron and drops it |
| write in the air | Traces glyphs in the air with the wrist |
| bow | Dips down and rises again |

You can also say **grab and place** for the full pick-and-place sequence that combines the grab and place steps.

The ghost tries the cloud AI first. If the function is unavailable or times out, the local parser takes over. A badge on each reply tells you which source was used.

---

## Local setup

Requires Node 22 and npm.

```bash
# Install dependencies
npm install

# Run the dev server
npm run dev
```

Open `http://localhost:5173`.

The app works fully without the Cloudflare function. The local parser handles all six demos without any network access.

---

## Demo commands (quick test)

After starting the dev server, type any of these in the command box:

```
wave
point
grab the skull
place the skull in the cauldron
write in the air
bow
grab and place
```

---

## Verification

```bash
# Unit tests (Vitest + fast-check)
npm test

# Lint
npm run lint

# Production build
npm run build
```

The test suite covers:

- Joint clamping: fast-check property that clamped angles are always within URDF limits
- Interpolation continuity: fast-check property that segment endpoints agree and sampled joints stay in range
- Plan validation: rejection of malformed structure, unknown fields, bad events, NaN values, and over-budget durations
- Local parser: all six demo commands resolve to known routines; unknown inputs return examples
- Demo plans: all six demos stay within joint limits when sampled across their full timeline

---

## Cloudflare Pages deployment

The app deploys as a static site on Cloudflare Pages with a Workers AI function at `POST /api/possess`.

**Requirements:**
- A Cloudflare account with Workers AI access
- Cloudflare Pages project connected to this repository

**Steps:**

1. Create a Pages project and connect it to this repository.
2. Set the build command to `npm run build` and output directory to `dist`.
3. Add a Workers AI binding in the Pages project settings:
   - Variable name: `AI`
   - Binding type: Workers AI
4. Deploy. The function at `functions/api/possess.ts` is picked up automatically.

The function reads the `AI` binding from the Cloudflare environment. No credentials are included in the app. The local parser continues to work if the function is unavailable.

**Important:** Cloudflare deployment requires your personal account and must be done by you. This project does not deploy automatically.

---

## Kiro workflow

This project was built with [Kiro](https://kiro.dev), an AI IDE. The spec lives in `.kiro/specs/possessed-arm/`:

- `requirements.md`: five user-facing requirements
- `design.md`: architecture and implementation decisions
- `tasks.md`: ordered implementation checklist

Steering docs in `.kiro/steering/` define the product, structure, and technology constraints that Kiro applies to every change.

To iterate on the project, open it in Kiro and ask the agent to work from the spec or describe what you want to change.

---

## Project structure

```
src/engine/        Pure joint model, plan validation, interpolation, parser, demos
src/components/    React Three Fiber scene, command UI, speech
public/models/so101/ SO-101 URDF and STL assets (Apache 2.0)
functions/api/     Cloudflare Pages Function for Workers AI
```

---

## Licenses

**This project** is released under the MIT License. See `LICENSE`.

**SO-101 simulation assets** (`public/models/so101/`) are from the [TheRobotStudio/SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100) repository at commit `141aea7bcac2744d92998e30268c413202a56f96`, licensed under the **Apache License 2.0**. The original license file is at `public/models/so101/LICENSE`. Attribution and modification notes are at `public/models/so101/ATTRIBUTION.md`. No mesh or joint data was modified.
