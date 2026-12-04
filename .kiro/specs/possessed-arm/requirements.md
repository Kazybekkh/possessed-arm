# Possessed Arm requirements

## R1. Enter the lab

As a player, I want an identifiable SO-101 in a haunted lab, so I can see what the ghost controls.

1. When the experience opens, the app shall show a 3D SO-101 follower arm, a skull, a candle, and a cauldron in a haunted lab with fog and candlelight.
2. While reduced motion is requested, the app shall suppress decorative flicker and nonessential motion while preserving command feedback.
3. If the model or WebGL is unavailable, then the app shall show a readable error instead of a blank scene.

## R2. Issue a command

As a player, I want to speak or type to the ghost, so I can interact without learning joint controls.

1. When the player submits text, the app shall interpret the command and show the ghost's in-character reply as text.
2. When the player holds push-to-talk and microphone access is available, the app shall listen for one utterance, end listening when released, and put the transcript into the command flow.
3. If speech recognition is unsupported, denied, or interrupted, then the app shall show usable feedback and keep typed commands available.
4. While spoken replies are enabled and speech synthesis is available, the app shall speak new ghost replies.

## R3. Animate a validated plan

As a player, I want the arm to act out commands smoothly and manipulate objects.

1. When the interpreter recognizes a supported command, the app shall convert its resulting JSON plan of named poses or joint keyframes into a validated timeline and animate it with continuous interpolation.
2. When the player asks the ghost to wave, point, grab the skull, place the skull in the cauldron, write in the air, or bow, the app shall offer a distinct motion for that command, including a composed grab-and-place sequence.
3. When an accepted grasp marker is reached, the app shall attach the targeted prop to the gripper only if it is available and in reach. When an accepted release marker is reached, the app shall detach it, placing it in the cauldron when aligned with the target.
4. If a plan is structurally invalid, then the app shall not animate it. When accepted finite joint angles exceed bounds, the app shall clamp them to the SO-101 limits before playback.

## R4. Interpret with or without the cloud

As a player, I want the same core demos to work when the cloud is unavailable.

1. When Workers AI is available, `POST /api/possess` shall request a strict JSON response from the model, independently validate the result, and return a typed plan or a controlled error.
2. If the function is unavailable, times out, or returns an unusable result, then the app shall use the deterministic local parser. If neither mode understands the command, the app shall show examples and leave the arm still.
3. When the app interprets a command, it shall disclose whether the result came from Workers AI or the local parser.

## R5. Verify and ship

As a maintainer, I want reproducible checks and clear third-party attribution.

1. For every accepted plan, the app shall keep all sampled joints within their limits, including at keyframe boundaries. The endpoint pose of each segment shall match the start pose of the next segment.
2. The repository shall provide runnable fast-check properties for joint clamping and interpolation continuity, plus examples for invalid plans and local commands.
3. The README shall document local setup, demo commands, Cloudflare Pages deployment and AI binding, Kiro usage, and the respective project and SO-101 asset licenses.
