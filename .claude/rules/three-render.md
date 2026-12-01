---
paths:
  - "src/three/**"
  - "src/game/**"
---
# three.js and scene lifetime
- One `WebGLRenderer`, owned by ThreeHost. Stages never create renderers or their own animation-frame loops.
- A stage frees everything it created (geometry, material, texture, render target, loaded GLTF) in `dispose()`, called from its scene's Phaser `shutdown` event.
- Scenes remove listeners, timers, tweens, DOM nodes and window listeners on `shutdown`. A scene must survive restart twice without double-registering anything.
- Tests assert that `renderer.info.memory` returns to baseline after a chapter exit.
- Reduced motion: stop or slow camera moves and particles. Flashes: at most 3 per second, no large saturated red; fade instead of cutting.
- Before writing Phaser code, read the matching `node_modules/phaser/skills/*/SKILL.md`.
