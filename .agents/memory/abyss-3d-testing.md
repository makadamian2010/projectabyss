---
name: Abyss 3D testing limits
description: How to verify the R3F ocean scene given the tester browser lacks WebGL
---
The testing subagent's browser cannot create a WebGL context (`webgl`/`webgl2` both fail), so the 3D canvas throws "THREE.WebGLRenderer: Error creating WebGL context" there. This is NOT an app bug — the real preview renders fine.

**How to apply:** use the tester only for DOM/UI flows that render without the canvas mounting, otherwise verify via typecheck, workflow/browser console logs, and static screenshots (screenshots show only the splash — entering requires a click).
