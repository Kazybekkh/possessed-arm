# Possessed Arm design

## Robot and scene

Use the [SO-101 follower simulation assets](https://github.com/TheRobotStudio/SO-ARM100/tree/141aea7bcac2744d92998e30268c413202a56f96/Simulation/SO101) from TheRobotStudio/SO-ARM100 at commit `141aea7bcac2744d92998e30268c413202a56f96`. Vendor `so101_new_calib.urdf` and only the relative `assets/*.stl` files it references. Keep the original Apache-2.0 license and attribution alongside the assets, separate from the project MIT license. Preserve upstream notices, document modifications if any, and avoid unrelated models or marketing assets.

Load the local URDF via urdf-loader with visual parsing enabled and collision parsing disabled. Use a Three.js LoadingManager for mesh completion and errors. Convert the model's Z-up frame to the scene's Y-up frame once at the robot root; set actuated joints through urdf-loader in radians. Use the URDF's fixed `gripper_frame_link` as the scene anchor for props. Keep the authored meshes intact and theme the arm by setting scene materials and lighting at runtime.

Build the workbench, cauldron, skull, candle, and other set dressing from local geometry. Keep the arm clearly lit against fog and a dim background. Use bounded, decorative light flicker and an accessible DOM status area independent of WebGL. Size and place interactive props to match the tested reach of the arm.

## Plan and playback

Keep a single typed lookup of URDF joint bounds in radians:

| Joint | Lower | Upper |
| --- | ---: | ---: |
| `shoulder_pan` | -1.91986 | 1.91986 |
| `shoulder_lift` | -1.74533 | 1.74533 |
| `elbow_flex` | -1.69 | 1.69 |
| `wrist_flex` | -1.65806 | 1.65806 |
| `wrist_roll` | -2.74385 | 2.84121 |
| `gripper` | -0.174533 | 1.74533 |

Use a versioned JSON envelope with plain-text `reply` and a bounded list of timeline steps. Each step has a duration and either a known pose name or six numeric joint targets. Allow only known grasp/release events and virtual prop IDs. Validate structure and finite values before clamping. Reject unknown fields, names, malformed events, and out-of-budget durations or step counts rather than guessing. Represent an unrecognized command as a controlled no-plan result.

Resolve named poses to joint vectors. Include the current pose at time zero so each command starts from what is shown. Sample adjacent targets with smooth easing and no overshoot. Fire prop events once at segment boundaries. Keep the held prop's transform in the gripper frame while attached; detach into world space when released and snap to the cauldron target only within its placement tolerance. Keep physical hardware and transport APIs out of scope.

Build hand-tuned named routines for wave, point, grab the skull, place it in the cauldron, write in the air, and bow. Include a sequence that picks up and places the skull. Normalize commands in the local parser, map known phrases to named routines, and return a deterministic in-character reply or examples.

## Interpretation and speech

The client POSTs bounded command text to its own `/api/possess` endpoint. Use a timeout and fall back to local interpretation on request, result, or validation error. Display the active source. Only one plan runs at a time, and a late or superseded reply must not take over the scene.

The Cloudflare Pages Function reads the `AI` binding from the environment. Use a Workers AI model listed as supporting JSON Schema mode. Request a strict schema with explicit fields, types, limits, and allowed names. Independently validate the returned value with the same pure engine contract before returning it. Reject malformed and oversized client input before invoking AI. Never send audio to the function; only command text is submitted. Do not enable any tools for the model.

Start recognition from a pointer or keyboard press, release it to finish the utterance, and cancel on interruption. Tell users browser speech recognition may use their browser provider's services. Use the recognition API when available and offer optional speechSynthesis. The typed interface remains usable without either.

## Verification

Use Vitest and fast-check to exercise clamping of finite targets, invalid-plan rejection, endpoint agreement, and continuity of sampled poses. Cover known and unknown local commands, unreachable prop events, and cloud failures with deterministic tests. Verify that the asset set loads and the six demos work in a browser before publishing. Cloudflare deployment must use the user's personal account and requires explicit approval.
