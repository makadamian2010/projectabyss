---
name: Abyss spatial audio
description: How the procedural Web Audio spatial layer is structured and its sync constraints
---
All sound is synthesized (no audio assets). A singleton engine owns the AudioContext; an in-Canvas component syncs the listener to the camera each frame.

**Constraint:** the whale's audio panner and the vent bubble sources don't read live object positions — they replicate the whale's deterministic path formula and hardcode vent coordinates. If animal paths or vent positions change in the scene files, the audio component must be updated in lockstep or sounds detach from their visuals.

**Why:** avoids cross-component refs/store churn for objects whose motion is a pure function of clock time.
