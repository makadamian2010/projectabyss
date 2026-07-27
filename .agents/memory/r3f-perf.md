---
name: R3F perf rules
description: Recurring performance pitfalls in this React Three Fiber project and how to catch them
---
Rule: no object allocation in `useFrame` hot paths — no `new THREE.Vector3/Color/Object3D`, no `.clone()`; preallocate module-level or ref temps and mutate with `.set()/.copy()/.lerp()`. Boid/school logic must avoid O(n²) per-pair allocations.

**Why:** design subagents repeatedly ship allocation-heavy animation loops; code review flagged GC churn as the top 60fps risk on phones, and a followup pass had to strip hundreds of allocs/frame.

Terrain-conforming geometry: planes rotated -PI/2 about X map local +Y to world **-Z** — sample getTerrainHeight with `worldZ = -localY + centerZ`, wrong sign mirrors the heightfield (bit us in the sunken city streets).

Instancing pitfalls (all hit once by a subagent perf pass): multi-part instanced entities must use stable per-entity indices for every subpart (hide culled ones with scale 0, never repack by visible count); every InstancedMesh needs a one-time full matrix init on mount or off-camera instances render at origin; FPS monitors must accumulate in refs and only setState on tier crossings (with cooldown), never per frame.

**How to apply:** after any subagent adds/edits scene animation code, grep the diff for `new THREE.` and `.clone()` inside `useFrame` before accepting, and check instanced meshes for stable indexing + initial population. Also: reuse a single `AudioContext` for WebAudio SFX (browsers cap concurrent contexts), and keep gameplay keybinds disjoint from WASD/Q/C/Space/Shift movement keys (E is reserved for pollution collection).
