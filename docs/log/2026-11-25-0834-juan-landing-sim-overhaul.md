---
person: Juan
branch: juan/studio-overhaul
session: 2026-11-25-0834-tridi-landing-overhaul
started: 2026-11-25 08:34
status: closed
---

# Overhaul of Simulation, 3D World, Landing Continuity and Research (M1–M5)

## Goal

Fix the sideways torso lean in `g1-stand.onnx` (R1), replace the polygonal 3D environment of the landing (`#/`) with a professional architectural world (R2), get cinematic continuity in a single shot with a smooth redeploy animation after falls (R4), document the 3 requested technical research pieces (R1–R3) and sync the 2-layer documentation, leaving everything on `juan/studio-overhaul` for local review before `scripts/ship.sh` (R5).

## What was done

- **Straight `g1-stand.onnx` policy and regression guardrail (`training/` + `physics/`):**
  - Added the `STANCE_STRAIGHT` reward in `training/env.py` (`waist_roll=10.0`, `waist_yaw=2.0`, `torso_upright=0.25` on `torso_link`) and the `--reward straight` flag in `training/ppo.py`.
  - Fine-tuning `stand-straight-v1` (12 M steps from `training/runs/stand-300m/step_300000000.pt`, row 50 in `training/experiments.csv`) on the 4 worlds (`plano`, `piedras`, `resbaloso`, `viento`), selecting `training/runs/stand-straight-v1/step_1000000.pt` and exporting `training/policies/g1-stand.{onnx,json}` (`274.751 B`, `obs_dim=96`, `nu=29`, `worlds: ["plano", "piedras", "resbaloso", "viento"]`).
  - Added a guardrail in `physics/scripts/check-policy.mjs` (`MAX_TILT_DEG = 1.0`) that requires `|waist_roll_joint| < 1,0°` and `|torso_lateral_tilt| < 1,0°` during `0..20 s` at rest, plus `4/4` recoveries from `150 N` and `250 N` pushes.
- **New 3D world exclusive to the landing (`web/src/landing/world*.js`):**
  - Created `world.js` (728 lines), `world-textures.js` (723), `world-buildings.js` (420) and `world-foliage.js` (348) with an architectural plaza/street at dusk (`Sky` + `FogExp2` + `twilight-horizon-skirt` + `PMREMGenerator` disposed after generating the environment), procedural PBR textures cached per session (`canvasCache`), buildings with an interior parallax shader, branching trees (`CatmullRomCurve3` + `InstancedMesh` foliage) and EV cars, with no polygonal primitives and no extra shadow-casting lights.
  - Strictly decoupled from `web/src/landing/city.js` (which stays untouched for `#/simulations` via `web/src/looks/index.js`), respecting `KEEP_CLEAR` (`x ∈ [-9, 12], z ∈ [-7, 5.8]`) / `STAGE_CLEAR` (`x ∈ [-9, 15], z ∈ [-7.5, 6.2]`) and `undress()` with full `dispose()` of geometries, materials, textures and `InstancedMesh`.
- **Cinematic single-shot continuity and Telemetry Redeploy (`web/src/screens/home.js`, `web/src/landing/telemetry.js`, `physics/src/{viewer,sim,index}.js`):**
  - Wired `dressLandingWorld` in `home.js` with harmonized lighting; `view.viewer.snapOnTeleport = false` on the landing (keeping `true` as the default for Studio).
  - Removed the cuts from `controls.target.set`, `forceReset` and `GYM_RESTART_S`; smooth `blendPose` transitions (quaternion SLERP) between `#home ↔ #capture ↔ #gym (10M/100M/300M without reset) ↔ #policy ↔ #teams`, `lenisScrollTo` with `lenis.reset()` for fast clicks and a dynamic `reducedMotionQuery`.
  - In `physics/src/index.js` (`createSimView.playClip` + `smoothClip` with the `WeakSet` `smoothedMotionSet`), added an atomic initial `time`, `autoAdvance` (`true` by default for Studio) and exposure of the cached smoothed trajectory so `home.js` (`#capture`) shares exactly the same trajectory in `blendPose` and `playClip` and closes any jump when going backward (`walk.dir < 0`) or on loop wrap (`recenterWalkLoop`).
  - Replaced the instant reset after a fall (Hero and Gym) with a cancelable 4-phase **Telemetry Redeploy** (`1.080 ms` after `FLOOR_SETTLE_MS = 1.050 ms`): `dematerialize` (`280 ms`, fade + `--signal` `#c8ff2e` emissive + scan ring in `telemetry.js`) → invisible `reset` in `knees_bent` → `materialize` (`540 ms`, `knees_bent → home` unfold) → `handoff` (`260 ms`, `releasePuppet({ resetPolicy: true, syncPrevious: true })`).
- **Three documented technical research pieces and 2-layer sync (`docs/`):**
  - [`docs/research-incremental-policy-tuning.md`](../research-incremental-policy-tuning.md) (R1): diagnosis of `g1-stand`, comparison of KL-PPO, Residual Adapter per Slice, Frozen Trunk and LoRA over the 17 ops of `onnx-lite.js`/`export_mcu.py`.
  - [`docs/research-local-3d-environments-from-photos.md`](../research-local-3d-environments-from-photos.md) (R2): a local 4-stage architecture with no external LLMs (`Apple M2 16 GB` vs CUDA GPU `12–24 GB`) for Street View and interiors → `.glb` + MuJoCo `<pair>`.
  - [`docs/research-humanoid-joint-tracking.md`](../research-humanoid-joint-tracking.md) (R3): full audit (`17/33/127/2×21` → `22` 2D / `41+42` `SkeletonView` → `29` G1 / `19` H1), concluding `SÍ` (yes) on raw sufficiency (`75` points) and detailing 4 architectural adjustments.
  - Updated [`docs/README.md`](../README.md), [`docs/status.md`](../status.md), [`docs/architecture-and-sim2real.md`](../architecture-and-sim2real.md) and [`docs/ROADMAP.md`](../ROADMAP.md).

## What worked

- `npm --prefix physics run check` passed all **13 suites** (including `check-policy.mjs` with `max |waist_roll| = 0.44 deg < 1.0 deg`, `max |torso_lat| = 0.27 deg < 1.0 deg`, `4/4` pushes at `150 N` and `250 N`).
- `training/runs/stand-straight-v1/evals.csv` logged `20.00 of 20.00: the whole task is learned` at `1.003.520` steps and kept `20.00 of 20.00` up to `12.001.280` steps.
- `npm --prefix web run check` passed with **`12` dictionaries, `719` ES/EN keys, `500` lookups** and `17` translated preloaded clips.
- `npm --prefix web run build` built `web/dist` cleanly (`108 MB` total, `og.png` at `285 KB`, largest file `mujoco.wasm` at `10 MB`, under the `25 MiB` Cloudflare Pages limit).
- Pre-Commit Delta Audit (`craft`, `data`, `cache`, `perf`, `motion` on `git diff --name-only`) closed with **0 P0/P1 blockers** and strict isolation on `juan/studio-overhaul` (zero changes in `landing.css`, `city.js`, `street.js`, `looks/` or the internal Studio screens); the M2 checks (`0` GPU leaks, `33–35` draws, `20` `InstancedMesh.dispose()`) and M3 checks (`0` camera jumps and smooth redeploy) were approved in their earlier milestones.

## What did not work / Findings solved along the way

- During the last 10 M of the historical `stand-300m` run (`training/experiments.csv:49`), leaving out `--worlds` overwrote `step_300000000.pt` with `plano` only and locked in the sideways `waist_roll` bias (while `ret_norm` was still skipped for `stand` in `training/ppo.py:380`). It was documented in R1 so `ret_norm` + `L_KL` are turned on in future fine-tunings.
- In the 3D world and landing continuity, these were solved before closing M2/M3: an explicit call to `InstancedMesh.dispose()`, adjusting the `twilight-horizon-skirt` radius (`80 < camera.far 100`), `lenis.reset()` on fast navigation clicks, dynamic reading of `prefers-reduced-motion` and the `if (redeploy) return;` guard in `runGym()`.
- **Challenger M5 finding (teleport `9,54 m → 10,20 m` when scrolling up `#gym → #capture` with `walk.dir < 0`, plus a secondary `0,6614 m` jump from `smoothForDisplay` and the wrap in `#capture`):** when entering `walk` backward (`walk.t = walkDuration()`), `playClip()` left `loop = true`, `clipTime = 0` and `autoAdvance = true` before `seek(walk.t)`, so the internal `rAF` of `createSimView` (`physics/src/index.js`) wrapped `clipTime` modulo `% clip.duration` on the next frame before `updateWalk()`; and when `blendPose` ended there was also a `0,6614 m` difference between the raw clip and `smoothForDisplay({ plantFeet: 'auto' })`, plus the `snapFollow()` when the loop restarted in `#capture`. Solved with `playClip(motion, { loop: false, autoAdvance: false, offset: walkOffset, time: walk.t })`, `view.smoothClip(motion)` (no double smoothing thanks to the `WeakSet`) and `recenterWalkLoop()` with `smoothBlendDur()` (`max dPelvis = 0,0507 m` in smooth scrolling and `0,1359–0,2552 m` on loop jumps/wraps).

## Decisions

- Keep `web/src/landing/world*.js` isolated from `city.js` (`#/simulations`) and leave `snapOnTeleport = true` as the default in `RobotView` so no Studio screen or responsive view changes (R5).
- Select `training/runs/stand-straight-v1/step_1000000.pt` for `g1-stand.onnx` because it kept the best balance between uprightness (`< 0,5°`) and survival in the 4 worlds compared with later checkpoints (`8M–12M`).
- Do not run a final `git commit`, `scripts/ship.sh`, `merge` or `push` to `main` until Juan reviews manually locally.

## Next

- Manual browser check by Juan on `juan/studio-overhaul` (`npm --prefix web run preview -- --host`) reviewing the landing (`#/`), robot posture, 3D world, continuity between sections and Telemetry Redeploy.
- Next stage (internal screens / responsive views if any adjustment is still pending) and `scripts/ship.sh` to `main` after Juan's explicit approval.
