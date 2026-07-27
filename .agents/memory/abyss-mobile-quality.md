---
name: Abyss mobile quality scaling
description: How the abyss app adapts rendering quality for mobile, and build/env quirks
---

- Adaptive quality lives in a single detection hook (touch + DPR + cores + deviceMemory) that all scene components consume; add new effects through it rather than hardcoding counts.
- **Why:** mobile GPUs are fill-rate bound — high DPR, transmission materials, backdrop-filter blur, and bloom were the main frame-killers.
- Vite builds in the artifacts require `PORT` and `BASE_PATH` env vars set (`PORT=3000 BASE_PATH=/ pnpm run build`); the dev workflow provides them automatically.
- Headless screenshot browser has no WebGL — canvas errors there are environmental, not app bugs; verify HUD/DOM layout only.
- `?autostart=1` query param skips the click-to-enter screen (useful for demos and screenshots; audio stays off since it needs a user gesture).
