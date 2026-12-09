---
person: Pastor
branch: pastor/fisica
session: 627494f1-788a-4d6f-b5e2-ff567adc5904
started: 2026-10-23 23:00
status: in progress
---

# The G1 standing in the browser, which robot we use, and the deploy

## Goal

Set up the machine, answer Pastor's two open questions (which robot, who trains), take the first step in `physics/` (a humanoid standing in MuJoCo, visible in the browser) and get the deploy set up.

## What was done

- Setup: team skill installed, `scripts/setup.sh`, branch `pastor/fisica` on top of `main`.
- I measured the candidates on the Mac (M5, one core, MuJoCo 3.16.0): G1 with meshes at 89 times real time and it stays standing; the training G1 (`g1_mjx.xml`) at 240 times; MuJoCo's humanoid at 390 times. Decision in [`../decisiones/2026-10-23-robot-g1.md`](../decisiones/2026-10-23-robot-g1.md).
- `physics/`: official MuJoCo WASM (`@mujoco/mujoco` 3.16.0) + three.js 0.186.1 + Vite 8.3.4. The Menagerie G1 unchanged in `physics/models/unitree_g1/` (35 meshes, 19 MB).
  - `src/sim.js`: loads the MJCF from memory, holds the `stand` pose with the position actuators, steps in 2 ms increments at clock pace, a 250 N push for 0.1 s.
  - `src/viewer.js`: one three.js object per visible MuJoCo geometry; works for any MJCF.
  - `src/index.js`: `createSimView(canvas)` with the shape César proposed (no `loadClip` or `loadPolicy` yet).
  - `scripts/check.mjs` (`npm run check`): the same physics in Node, standing for 10 s and falling when pushed.
- Contract: `RobotMotion` with `robot: "unitree_g1"` and a 36-value `qpos`; `policy.json` with `mjcf` (the scene it was trained with).
- Questions: crossed out the ones about the robot, who trains, checkpoints and the viewer interface; a new one for Juan about the pelvis trajectory in `PoseClip`.
- Shipped to `main` as [PR #5](https://github.com/platanus-hack/platanus-hack-26-ve-team-26/pull/5) (`e2fa335`). Before that, `gh` switched to the Torpass account: the one that was active (pastor-binaural) only has read permission on the repo.

- Deploy ([`../decisiones/2026-10-23-deploy.md`](../decisiones/2026-10-23-deploy.md)):
  - Public mirror [`Torpass/tridi`](https://github.com/Torpass/tridi); `scripts/mirror.sh` overwrites it with `main` and `ship.sh` calls it after every merge. Juan, César and Ale invited with write access.
  - Vercel project `tridi` (Pastor's account, Hobby plan) connected to the mirror, root `physics/`: https://tridi-alpha.vercel.app, already in `deploy-url`.
  - Render chosen for the video server; nothing created yet because `data/` does not have an HTTP server yet.
  - Shipped as [PR #8](https://github.com/platanus-hack/platanus-hack-26-ve-team-26/pull/8) (`11b93f9`): `ship.sh` updated the mirror and Vercel deployed that commit to production on its own, in 6 s.

- Retargeting with the camera ([`../decisiones/2026-10-24-retargeting-sombra-en-mujoco.md`](../decisiones/2026-10-24-retargeting-sombra-en-mujoco.md)):
  - Sombra's method (IK by coordinate descent, One Euro filter, visibility with hysteresis) was ported to `physics/src/{retarget,pose,filters}.js`. MuJoCo computes the kinematics (`mj_kinematics` on a copy), so the output is directly a G1 `qpos` row.
  - `view.mimic(pose)` takes what `onPose` from `data/live` delivers; `sim.puppet(qpos)` places the robot without dynamics; `reset()` goes back to physics.
  - "Cámara" button on the development page, with Juan's module (`tridi-live`, lazy loaded) and a MediaPipe alias in `vite.config.js` so the deploy build does not need `data/live/node_modules`.
  - `npm run check` adds `check-retarget.mjs`: synthetic poses with a known answer, Juan's real walking clip, and speed.

- Shipped the retargeting as [PR #19](https://github.com/platanus-hack/platanus-hack-26-ve-team-26/pull/19) (`f78a9d4`).
- Video server: decided to keep it on the team's Macs (Juan's, with a Cloudflare tunnel), without R2: the server deletes the video when it finishes and keeps only the `PoseClip`. Juan already documented it in [`../decisiones/2026-10-24-servidor-de-video-en-la-mac.md`](../decisiones/2026-10-24-servidor-de-video-en-la-mac.md).
- Deploy of César's web: the root of the Vercel project `tridi` changed from `physics/` to `web/` (a configuration change, no commit) and `3e1dc59` was redeployed; https://tridi-alpha.vercel.app shows the menu and the simulations. The `physics/` page with the Cámara button stays local only until César connects "En vivo" with `view.mimic`.

- Juan's tasks (training/ already in `main`), each piece shipped when finished:
  - **RobotMotion from a full PoseClip**: `src/motion.js` + `npm run retarget`; pelvis path scaled to the G1's legs (×0.83) and heading of travel (3 s window). The walking and running clips are in `physics/motions/`. In the walk the planted foot slides at 0.31 of the pelvis speed; the person in the data, 0.41.
  - **`view.playClip(motion)`**: with the clock from César's skeleton (`real time × speed`), `clipTime()` and `seek()`; blends neighboring frames for 60 fps.
  - **Render marked as replaced** in the deploy decision.
  - **`view.loadPolicy(onnx, json)`**: onnxruntime-web, one decision every 20 ms with the 93-number observation from `training/env.py`, switch to the training model (`scene_mjx.xml`). `sim.advance` became asynchronous. Test in Node against what Juan measured.
  - I touched `web/` (César's) in a separate commit: `onnxruntime-web` in his `package.json` and in the `dedupe` of his `vite.config.js`, because his build stopped compiling with `physics/ort.js`.

- Integration in `web/` (requested by the team; touches César's folder): `web/src/stage.js` makes the robot replay the clip in sync with the skeleton, loads the policy and provides Push and a checkpoint selector; `web/src/motions.js` and `web/src/policies.js` serve the saved motions and policies.
  - `view.retarget(poseClip)` (in batches, cancelable) for clips without a saved motion.
  - The retargeting uses its own G1 model **without meshes** (`g1_kinematics.xml`, generated by `npm run make-kinematic-model`): with the full model, building it took 3 s in the browser and froze the page.

- How Juan's Mac connects to the deployed web (read from the code, **not tested end to end**): `data/serve.sh` runs `data/server.py` and an account-less Cloudflare tunnel whose URL changes on every start. It prints a link `tridi-alpha.vercel.app/?api=<url>`; whoever opens it stores the URL in their browser's `localStorage` (`data/live/src/api.js`). On load, the web calls `/health` (4 s); if it does not answer, "Subir" (Upload) is hidden. The server allows the web's domain through CORS. Consequence for the demo: uploading only works in browsers that opened that link, and if the tunnel restarts the old link dies.
- Imitation plan (proposed, nothing built): looping reference from the walk (mine), imitation environment (Juan, who already has it as his next step; or mine if he prefers), training on two Macs in parallel, and `policy.js` with the motion clock (mine). My Mac does not have `uv` installed yet.

## What worked

- `npm run check`, three times: pelvis at 0.792 m after 10 s; after the push, at 0.061 m; 25,000 steps/s in WASM (50 times real time).
- In the pane's browser: loads 40 files (19.7 MB plus the WASM), real time x1.00, Push knocks it over and Reset gets it up; looks good at 375 px wide.
- `npm run build` and `vite preview`: the production build loads with no errors (30 MB in `dist/`).
- `createSimView` + `dispose()` on a separate canvas, no console errors.

- The public URL loads the 40 files (page, WASM with `application/wasm`, meshes) without a Vercel login; in the browser, the G1 standing at x1.00 and no console errors.

- Retargeting: 1.7 ms per frame; synthetic poses at 2 to 2.7 cm error; the real walking clip (356 frames) at 3.2 cm median error, median heading of 90° (toward where it moves) and knee between 0 and 1.3 rad. In the browser, a pose injected through `view.mimic` leaves the G1 with one arm in a T and one knee raised, pelvis at 0.79 m. The build from a clean clone (`npm ci`, without `data/live/node_modules`) compiles.

- Policy in Node: `g1-stand` holds for 20 s, withstands 150 N from all four sides and 250 N from three; the step-0 one falls at 1.2 s. In the browser, 150 N withstood from all four sides.
- Build from a clean clone of `physics/` and of `web/`.

- In the browser (visible tab, 60 frames per second): the robot copies the walk in sync with the skeleton; Push shows "se equilibra solo" (balances on its own); Start over goes back to the clip; the selector switches checkpoint. The synthetic clip is computed in 0.14 s, with a percentage and the page's worst stall at 25 ms.
- `npm run check`: now also requires the mesh-less model to give exactly the same motion as the full one, the batched version to give the same as the direct one, and `physics/motions/` to be up to date with `data/clips/`.

## What did not work

- `g1_mjx.xml` without a policy falls (pelvis from 0.78 to 0.1 m in 20 s): its motors are soft on purpose. That is why today `scene.xml` is shown and training uses `scene_mjx.xml`.
- With the browser pane hidden, the page barely draws frames and the counter shows real time close to 0. It is not a bug: the cap of 1/30 s per frame makes the physics not try to catch up on that time.
- `PCFSoftShadowMap` no longer exists in three.js 0.186; `PCFShadowMap` is used.
- The repo hooks did not run in this session because Claude Code is open in the parent folder (`platanus/`). Syncing with `main` was done by hand. Ale already documented how to fix it in her session log.

- The `pre-push` hook blocks any push to `main`, also to the mirror. `mirror.sh` uses the escape hatch the hook already had (`ALLOW_MAIN_PUSH=1`), without changing the hook.

- **Could not test with a real webcam:** the browser pane blocks the camera. It was confirmed that `tridi-live` loads, that MediaPipe downloads the model and creates the detector, and that the missing permission is shown in Spanish.
- My arm thresholds in the first version of `check-retarget` assumed 55 cm arms; the G1's reach 30 cm (shoulder to wrist). Now they are derived from the real measurement.
- The pelvis heading oscillates in side view (running clip: 24° to 101°), because the hip axis runs along the depth. Noted as a limit; for clips it will be taken from the displacement.

- The first policy test required all 4 pushes of 250 N; Juan measures 2.2 out of 4 on average, so the assertion was too optimistic. Now it checks 150 N with all 4 and 250 N with at least 2.
- My foot-slide metric came out wrong: with the "lowest" foot not even the human data gave a still foot, and frame by frame MediaPipe's jitter inflated the speed (the human pelvis at 1.19 m/s when the real forward motion is 0.71). The slowest foot is measured over a 0.3 s window.
- The `web/` build broke with `onnxruntime-web` (it does not get installed for a linked package). I caught it with the clean clone before shipping.
- ~~**Risk for the pitch:** the "Empujar" (Push) button uses 250 N and the policy fell from some directions.~~ Almost solved by Juan: `g1-stand` v2 (40 M steps) withstands the 250 N from the four test directions (`check-policy` requires 4 of 4). Measured from 60 directions around the robot: 56 withstood; the 4 that fail are from 186° to 204°. The button (random direction) knocks it over ~1 in 15 times.

- **I measured wrong twice in a row.** First with the browser pane in the background (8 frames in 12 s, timers at 1 per second); then I attributed ~10 ms per frame to the computation when it was 3 s of building the second model with meshes. I untangled it by measuring construction and computation separately, with the tab in front. Real: ~2 ms per frame.
- A new file in `physics/models/` is not seen by a Vite dev server that was already running (you have to restart it); the production build does see it.

## Decisions

- G1 robot with 29 joints; `scene.xml` to show without a policy and `scene_mjx.xml` to train. The web switches to `scene_mjx.xml` when there is a policy.
- Pastor starts `training/`; Juan joins with the first `PoseClip`. Checkpoints from step 0 (Ale's request).
- MuJoCo 3.16.0 in the browser and in Python, so the physics is the same when training and when showing. 3.16.0 (October 14) was chosen and not 3.17.0, released the day before.

- Deploy from a mirror updated by `ship.sh` (and not by a second push URL, an Action with a token, a scheduled sync or a manual deploy). Web on Vercel, video server on Render.

- Retargeting with Sombra's IK on top of MuJoCo's kinematics, including legs; the robot copies in puppet mode (no dynamics).

- The policy runs with a single onnxruntime-web thread and its WebAssembly served by our build, not by a CDN.

- Preloaded clips use their saved `RobotMotion` and the rest is computed in the browser, in batches: startup does not wait for computation, and the public uploading videos does not freeze the page either.

- Imitation is split with Juan so we do not duplicate work: he trains and owns `training/`; I prepare the reference and the browser side. Pending his confirmation.

## Next

- Python training environment with `scene_mjx.xml`: first policy that stays standing, with checkpoints.
- Juan, César and Ale: accept the invitation to `Torpass/tridi`.
- Render: account and Web Service with root `data/` once there is a server.
- Test `Cámara` in `npm run dev` or at https://tridi-alpha.vercel.app (after shipping) with a real webcam, and decide mirror or no mirror.
- Retarget a full `PoseClip` to `RobotMotion` (pelvis trajectory, heading of travel).
- César: connect `onPose` with `view.mimic` in `web/` (with the MediaPipe alias).
- Retargeting of `PoseClip` from the video server (new clips uploaded by the public) to `RobotMotion` in the browser: `retargetClip` is already pure and runs in the browser.
- Juan: the policy fails with 250 N in a ~20° sector from behind (186° to 204°); include it in training, or the web button can avoid that direction.
- **Imitation (the most important thing missing):** (1) looping reference of the walk, relative to the pelvis and smoothed; (2) imitation environment with the clock and the target pose in the observation; (3) train on two Macs; (4) `policy.js` with the motion clock, so the robot walks on its own next to the person. Decision point: Saturday 12:00; if it does not converge, show the retargeting and the standing policy.
- Test on a real phone (the public vote opens the link from phones: ~30 MB of simulation plus 14 MB of the policy).
- Test video upload end to end with Juan, and the live camera with a real webcam.
- The pitch ladder with several robots at once (today the selector shows one).
