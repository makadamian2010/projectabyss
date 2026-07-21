---
name: R3F perf rules
description: Recurring performance pitfalls in this React Three Fiber project and how to catch them
---
Rule: no object allocation in `useFrame` hot paths — no `new THREE.Vector3/Color/Object3D`, no `.clone()`; preallocate module-level or ref temps and mutate with `.set()/.copy()/.lerp()`. Boid/school logic must avoid O(n²) per-pair allocations.

**Why:** design subagents repeatedly ship allocation-heavy animation loops; code review flagged GC churn as the top 60fps risk on phones, and a followup pass had to strip hundreds of allocs/frame.

**How to apply:** after any subagent adds/edits scene animation code, grep the diff for `new THREE.` and `.clone()` inside `useFrame` before accepting. Also: reuse a single `AudioContext` for WebAudio SFX (browsers cap concurrent contexts), and keep gameplay keybinds disjoint from WASD/Q/C/Space/Shift movement keys (E is reserved for pollution collection).
