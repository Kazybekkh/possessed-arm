# Possessed Arm

A Kiroween Frankenstein entry that combines a browser-based SO-101 simulator, a ghost powered by an LLM, and voice commands. This repository currently contains the scaffold and Kiro spec; the playable demo comes next.

## Local development

Use Node.js 22 and npm.

```sh
npm ci
npm run dev
npm run lint
npm run build
```

Once the engine test suite is implemented, run it with `npm test`. The implementation checklist is in [the Kiro spec](.kiro/specs/possessed-arm/tasks.md).

## Planned deployment

Build with `npm run build` and use `dist` as the Cloudflare Pages output directory. The planned `functions/api/possess.ts` endpoint uses a Workers AI binding named `AI`. The static build works without a binding once the local parser is implemented. Deploy only to the personal Cloudflare account and only after approval.

## License and model attribution

Project code is [MIT licensed](LICENSE). The planned robot model is the SO-101 follower URDF and referenced meshes from [TheRobotStudio/SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100/tree/141aea7bcac2744d92998e30268c413202a56f96/Simulation/SO101), separately licensed under [Apache-2.0](https://github.com/TheRobotStudio/SO-ARM100/blob/141aea7bcac2744d92998e30268c413202a56f96/LICENSE). The model assets are not yet included.
