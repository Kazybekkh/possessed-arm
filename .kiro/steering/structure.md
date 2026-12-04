---
inclusion: always
---

# Project structure

- `.kiro/steering/`: product, technical, and layout guidance.
- `.kiro/specs/possessed-arm/`: requirements, design, and ordered implementation tasks.
- `.kiro/hooks/`: versioned Kiro save hooks.
- `src/engine/`: pure joint model, plan validation, pose library, local parser, interpolation, and colocated tests. Keep React, Three.js, and browser APIs out of this layer so the server can reuse its validation.
- `src/components/`: haunted lab, robot scene, props, and command UI. Use focused modules for browser speech and API calls.
- `public/models/so101/`: pinned URDF, referenced STL files, and upstream license and attribution.
- `functions/api/possess.ts`: Cloudflare Pages Function implementing `POST /api/possess`.
- `README.md`: play, setup, verification, deployment, Kiro workflow, and license attribution.
