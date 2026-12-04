---
inclusion: always
---

# Technology

- Use Node 22, npm, Vite, React, TypeScript, Three.js, React Three Fiber, and urdf-loader. Serve the SO-101 follower assets locally, not from upstream at runtime.
- Use Web Speech recognition only during push-to-talk. Stop on release and cancel on interruption or unmount. Offer optional speechSynthesis playback after a gesture.
- Treat remote JSON and user input as untrusted. Only the validated, bounded plan format can move the simulated arm. No generated code, tool use, or arbitrary actions.
- Build the frontend to `dist/`. Use a Cloudflare Pages Function and its Workers AI binding; do not include credentials in the app. The client works without the function via the local parser.
- Use Vitest and fast-check for parser, plan validation, and interpolation tests. Run `npm test`, `npm run lint`, and `npm run build`.
