---
person: Pastor
branch: pastor/fisica
session: 4c321158-5a20-42b9-8d40-fb50c70005ff
started: 2026-10-24 02:49
status: in progress
---

# The product vision against the repo, the Physical AI pitch, its technical plan and the imitation diagnosis

## Goal

Compare the repo with the product vision: video or camera → 3D skeleton → a simulated robot that learns to move by imitating that video, without falling when pushed and in varied environments, with data that is useful for real robots. Write down the pitch and the technical plan to finish it.

## What was done

- Review of `docs/status.md`, the session logs, the contract, `physics/`, `training/` and `web/`, including commit `5f29ace` (imitation), which is on `origin/main` and not yet on this branch.
- Product pitch in [`../pitch/pitch-producto.md`](../pitch/pitch-producto.md), with a table that separates what is true today from what is plan. It does not replace the 3-minute script.
- Technical plan in [`../plan-producto.md`](../plan-producto.md): the full flow in 7 steps, where each part runs, the proposed contract changes (`POST /clips`, training queue, policies, data and worlds), what is left to build per area (ENT, SIM, SRV, WEB, DOC) with its dependencies, and the order by schedule until the deadline. Pointer in my section of [`../status.md`](../status.md).
- The first version of the plan assigned tasks per person; at Pastor's request it was redone as a general plan, by area and without owners. Shipped in `8078d4c`.
- ENT-1, first step: `uv` installed on Pastor's Mac (M5, 10 cores) and `training/diagnose_reference.py`, which checks an imitation reference without a policy in 2 s: feet against the floor, the reward's foot targets, motor ranges, and the reference played by the motors with the pelvis held (error, delay per motor, foot contact).
- Imitation observation with the reference at 0.1 and 0.25 s (`f17e1e8`): for each instant, the angles and the position of the reference pelvis relative to the robot's. `obs_dim` goes from 126 to 190 (at the end, so the export logic does not change) and `policy.json` carries `lookahead_s`. A `walk-lookahead` training of 10 M steps launched on the M5.
- Proposed contract change (`261cbd5`, separate commit): `POST /clips` with its limits, the training queue (`/train`), the results, the retargeting `--out`, the new `policy.json` fields and the 190 observation, the data format and the worlds. Marked "proposal 2026-10-24".
- Fix in `imitate.Motion` (the reference cleanup): joints smoothed over 0.1 s, pelvis smoothed only in the floor plane, pelvis height set frame by frame so the lowest sphere of the training model's feet touches the floor, and foot targets taken from that final pose.

## What was found (for whoever continues)

- **Imitation already works for any clip.** `MimicEnv` (`training/imitate.py`) follows any `RobotMotion`. It is called `walk` only because its default clip is the walk and `vec.py` does not pass it another one. What is missing is being able to pass it the file (`--motion <path>`).
- **`g1-stand` is not a prior step of imitation.** Imitation starts from scratch (`ppo.py` only loads weights with `--init`), and the standing policy's weights do not fit (93 inputs versus 126). Balance is learned inside imitation: falling cuts the episode and takes away the reward it had left.
- **The browser cannot run an imitation policy.** `physics/src/policy.js` only accepts the 93-number observation.
- **The live camera does not save anything.** `createLiveCapture` already has `startRecording`/`stopRecording` (they return a `PoseClip`), but `web/` does not use them (W4.3), and there is no endpoint to send a `PoseClip` to the server.
- **The server ends at the `PoseClip`.** Retargeting, training and export are not chained. `npm run retarget` always writes to `physics/motions/` (versioned).
- **Training does not vary the environment.** Flat floor, friction fixed at 1, no wind. There are only pushes (turned off in `MimicEnv`) and noise in the initial pose.
- **Real robots:** the standing policy's observation uses only what a G1 measures (pelvis gyroscope and tilt, motor angles and velocities). The imitation one adds the real pelvis height (index 125), which a real robot does not measure directly.

## What worked

- The analysis and the documents come from reading the repo and the git history.
- Diagnosis of the walk (`clip_2026-10-23_caminar-perfil_01`), before → after the fix:

  | What | Before | After |
  | --- | --- | --- |
  | Frames with a foot sunk more than 1 cm | 10 % | 0 % |
  | Frames with both feet above 2 cm (walking has no flight phase) | 7 % | 0 % |
  | Foot targets against the pose: median (max) | 2.1 cm (12.7) | 0.1 cm (1.0) |
  | Leg error with the pelvis held | 0.123 rad | 0.123 rad |

- The remaining error is not gravity (0.016 rad with the pose still) nor the floor (0.102 rad without contact): it is delay. Hips and ankles follow the reference 60 to 100 ms late (kp = 75 and 20 with kv = 2 in `scene_mjx.xml`), and the observation shows the reference only 20 ms ahead.
- With the clean reference, training runs (`ppo.py --task walk`, 20 k test steps) at 14,400 steps/s on the M5.
- `walk-clean` training (10 M steps, clean reference, 13.3 min on the M5). Mean episode from `progress.csv`:

  | Steps | 0.1 M | 1 M | 3 M | 5 M | 7 M | 10 M |
  | --- | --- | --- | --- | --- | --- | --- |
  | `walk-clean` | 0.54 s | 0.66 s | 0.75 s | **0.93 s** | 1.02 s | 1.03 s |
  | `walk-v2` (Juan, M2) | | | | **0.9 s** | | |

  From the start of the clip (`evaluate_walk.py`): it follows 0.7 s untrained, 1.3 s at 3 M and 1.0 s at 10 M, out of 11.8 s.
- `walk-lookahead` training (10 M steps, clean reference and 190 observation, 15.5 min on the M5). Mean episode / reward per step:

  | Steps | 1 M | 3 M | 5 M | 7 M | 10 M |
  | --- | --- | --- | --- | --- | --- |
  | `walk-clean` | 0.66 s / 0.56 | 0.75 s / 0.56 | 0.93 s / 0.52 | 1.02 s / 0.49 | 1.03 s / 0.47 |
  | `walk-lookahead` | 0.65 s / 0.57 | 0.75 s / 0.58 | 0.89 s / 0.58 | 0.91 s / 0.56 | **1.23 s / 0.52** |

  From the start of the clip it follows 1.4 s (versus 1.0 s for `walk-clean`). Of 40 episodes at 10 M: 27 are cut for drifting away from the path and 13 for falling. When cut, the reference is 0.5 m ahead in its direction of travel (median): the robot falls behind.

## What did not work

- I suggested "starting from a policy that already knows how to balance" so each video trains faster, and it was confused with `g1-stand` as a requirement. It is an optional shortcut and today it cannot be plugged in (different inputs, different action).
- The first ENT-1 diagnosis in the plan said "play the reference with the motors only". `evaluate_walk.py` already does that (the "no policy" row) and it proves nothing: without a network the robot falls even if the reference is good. Corrected to playing it with the pelvis held and measuring angle tracking and foot support.
- The first version of the diagnosis flagged angles "out of range" that exceeded it by 0.00 rad: retargeting leaves them right at the limit. Now it only counts if they exceed it by more than 0.01 rad. Sliding measured every 20 ms was inflated by jitter; now it is measured in 0.3 s windows, as in `physics/README.md`.
- Advancing each motor's target to account for damping (`kv/kp × velocity`) did not lower the error (0.123 → 0.133 rad): the delay comes from inertia, not damping.
- **The clean reference did not speed up learning:** at 5 M steps, 0.93 s versus 0.9 s for `walk-v2`. Both reference errors were real, but they were not what was holding it back.
- **Why episodes end** (40 episodes from random instants): untrained, 33 by falling and 7 by drifting from the path; at 10 M, 6 by falling, 33 by drifting from the path (the pelvis more than 0.6 m from the reference) and 1 complete. The network learned not to fall, but it does not take the steps to move forward with the reference. The ~1 s ceiling is that cut: the reference moves at 0.59 m/s and gets 0.6 m away in 1.0 s. The 0.9 s of `walk-v2` is probably the same ceiling. The foot reward stays at 0.02 out of 0.15: the feet do not go where the reference asks.
- The run (`correr-perfil`) does not work as a reference for now: the "planted" foot moves at 2.3 m/s, almost the same as the pelvis. It is MediaPipe's depth, already noted as a limit in `data/`.

## Decisions

Proposed by Pastor, pending from the team. When accepted, they go to [`../decisiones/`](../decisiones).

- Niche: Physical AI. Customer: humanoid companies; hardware companies later (one sentence in the pitch).
- We do not sell robots or a physics engine: we sell the environment simulator on top of MuJoCo.
- Two things are delivered: the policy (ONNX) and the physics-corrected data.
- Each user video is trained by imitation, in a queue, without pretrained movements. The camera starts recording when it turns on.
- Avoiding obstacles and testing on a real robot are promised as what comes next, never as done.
- Deployment: everything heavy on the server Mac (extraction, retargeting in Node and training one at a time, with a queue limit); the web stays static on Vercel. A second Mac trains the preloaded clips at night.
- Worlds are defined only once in `physics/worlds/` and both training and the web read them, so what is seen is what was trained.
- The preloaded clips come out of the same flow as a user video (they are not made by hand).
- The plan does not assign tasks: the team assigns them.
- The reference cleanup lives in `imitate.Motion`, because it depends on the training model (the spheres of its feet). The browser (SIM-1) has to repeat exactly that cleanup.
- Proposed contract: the server puts its own ids on camera clips (ids name files), trains one at a time with 3 waiting (~30 min each: the last one waits an hour and a half), does not train the same clip twice, and requires a `valid_ratio` of 0.8 to train (below that, the body is missing in more than 1 frame out of 5). Limit of 5 MB per clip: a 30 s clip at 30 frames per second weighs ~0.9 MB.
- The position of the reference pelvis relative to the robot's is easy in simulation; a real robot would need odometry to know it. Noted for when we work on moving to a real robot.

## Next

The detail is in [`../plan-producto.md`](../plan-producto.md). In short:

- The team: review the pitch and the plan, and assign the tasks.
- First, the contract change, in a separate commit.
- The critical part: imitation learning the walk (ENT-1), with a checkpoint on Saturday at 12:00.
- **Rewarding pelvis speed does not change the picture either** (`walk-speed`, 10 M steps): 1.27 s per episode versus 1.23 s, 1.3 s from the start of the clip, and of 40 episodes 29 are cut for drifting away and 11 for falling. The robot moves forward at 0.47 m/s when the reference goes at 0.78, and moves 0.50 m/s sideways: it sways sideways to avoid falling and that eats its forward progress. It looks like balance while walking, not a lack of information or reward. The reward stays: it does not make anything worse.
- **Looking ahead helps little:** it follows the pose better and holds a bit longer, but the robot still does not move forward with the reference. It stays (shipped in `9d2bab0`) because it does not make anything worse and the network sees where the path is.
- SIM-1 and SIM-2 done: the browser runs imitation policies (`physics/src/reference.js`, the `imitate.Motion` cleanup ported number by number; `policy.js` with the 190 observation; `view.loadPolicy(onnx, json, { motion })`). `scripts/check-mimic.mjs` puts the robot in 40 states recorded by `training/browser_fixture.py` and requires the same as Python: observation equal to 3e-8, targets to 3e-7 rad, and with the cleanup broken on purpose it fails (0.21). From the first pose, with the browser's physics, it follows the clip 1.3 s, the same as Python. The foot capsules are not spheres: their lowest point is the center minus half the length times the axis tilt minus the radius, verified equal to `mj_geomDistance` (difference 0).
- **"When it walks or runs everything bugs out"** (Pastor: it stutters or jumps, and arms or torso look weird). It was not the data (with Juan's smoothing the walk went from 21 to 6 m/s peak, with no bones changing length or sideways knees) nor performance (a steady 60 frames per second). It was three things: (1) when looping the clip it jumped from the last pose to the first, 72° every 3.8 s in the run and 144° in the jumping jacks: now `sampleLoopStart` blends from one to the other over 0.3 s (9° and 12° per frame); (2) in profile the shoulder line is depth, so waist and shoulders over-rotated: penalized (waist 12° p95, shoulders ±3°); (3) the back arm, which the camera does not see, stayed frozen: now it swings as a mirror of the visible one and in counter-phase (42°). New tests in `check-retarget` and `check-smooth`; motions and fixture regenerated. The jumping jacks being trained (`jacks-v1`) started with the previous reference: they have to be retrained.
- **Legs that crossed** (Pastor's screenshot of the deploy: the knee went inward and one foot passed in front of the other). Measured on the walk: feet crossed in 12 % of frames, left hip rotated 27° to 71°, both legs closed against their limit. Cause: in profile, the side of the leg is MediaPipe depth, and the IK only fixes knee and ankle, so with the leg straight the hip rotation is free. Only raising the penalties lowered the rotation but not the crossings (the data itself puts the knees inward); what solved it was also limiting each leg segment to 5° inward in the hip frame. Result on the three clips: 0 % crossings, hip rotation 9° to 19° (p95), jumping jacks still open 24°, reach 97 to 100 %. New test in `check-retarget`. `physics/motions/` and the `g1-walk` fixture were regenerated (it now follows the walk 1.0 s: it was trained with the old reference). Imitation has to be retrained with the new motions.
- **Realistic places** (Pastor's request: the worlds were understandable but too simple for a demo). `physics/scenes/` with kitchen, warehouse and sidewalk, and `view.setScene()` (`src/scenes.js`): it generates the MJCF on top of the current scene with solid furniture and loose objects (free bodies), and contact pairs of each object with each robot part and of the loose ones with the floor (the robot has `contype` 0: it only collides through pairs). Scene format in the contract, the same one `data/` has to produce from video. "Place" selector in Simulations (touches `web/`: `stage.js`, `screens/simulations.js`, W3.8). `check-scenes.mjs`: all three load, the robot stays standing, loose objects rest on the floor, pushed against a wall it touches it and against a 2 kg box it moves it 81 cm. In the browser: kitchen, warehouse with imitation and sidewalk, no errors.
- `playClip` rejected motions in a place with loose objects: it compared against the size of the whole model (57) instead of the robot (36). Same with the camera filter. Now they measure the robot alone (the kinematics model).
- Furniture in the preloaded places stays outside the clips' corridor (x from −1.4 to 2.4 m, y from −0.5 to 8.5 m), because when looping a clip the robot is a puppet and would go through it.
- **Robot without jitter across the whole web** (Pastor's request: it looked unstable from the pelvis down even if it did not fall). It was not too few points (MediaPipe gives a fixed 33): it was frame-to-frame jitter, and the view showed the raw `RobotMotion`. `playClip` now shows `smoothForDisplay` (the clean training reference plus the pelvis height smoothed over 0.2 s): vertical pelvis acceleration 24.4 → 5.0 m/s² on the walk, knee 191 → 91 rad/s², feet less than 1.5 cm from the floor. Live, `createRobotPoseFilter` (One Euro on the robot pose): pelvis 22.2 → 5.4 m/s², knee 166 → 66, with 33 ms of delay. I tried 0.15/0.2/0.3 s for the height (0.3 smooths more but the feet float 1.9 cm) and interpolation curves (they change nothing: it stayed linear). `reference.js` now finds the feet by body and type (capsules in the training model, spheres in the kinematics one); `check-mimic` still matches Python. New test `check-smooth.mjs`. In the browser: a steady 60 frames per second in Simulations and the home page.
- WEB-4, first version (touches `web/`, César's: `policies.js`, `screens/simulations.js`, `stage.js`, and W3.7 in `web/TAREAS.md`): in Simulations, for Walk, "Robot trained with" offers "Imitating the video, with physics (in training)". The robot does the clip with `g1-walk` and its `RobotMotion`, the skeleton follows the robot's clock, and choosing another clip goes back to the standing policy. Tested in the browser: it walks ~1.3 s, falls and starts again; switching to slippery floor keeps the imitation; Run goes back to `g1-stand` with the option disabled.
- `physics/src/policy.js`: an imitation policy that falls restarts the clip 1 s later (the training fall), instead of lying there until it ends.
- `training/policies/g1-walk`: the best imitation policy today (`walk-speed`, 10 M steps), so the web can show it. It does not walk yet: it gets replaced when there is a better one.
- The web did not build on this Mac because a new landing font was not installed (`npm install` in `web/`); it was not a code problem.
- ENT-2 (`--task mimic --motion <file or clip_id>`) and SIM-4 (`retarget --out`) done: a user clip can now go from `PoseClip` to policy with commands.
- ENT-1, next tests, from the most direct to the fallback:
  1. More practice: 30 M steps with everything from today (the curve still rises from 1.04 to 1.27 s between 7 M and 10 M). Launched on the M5 as `walk-long`.
  2. An in-place movement (jumping jacks, arms, dancing without moving around): it has no path to drift away from, which is exactly where it fails today. It can be recorded with the `data/live` page (it has a Record button), run through `npm run retarget` and checked with `diagnose_reference.py`.
  3. Play the reference slower at first (for example at half speed) and speed it up as it learns, so the first steps are easier.
  4. More steps (30 M or more) on both Macs, if the curve keeps rising with 1, 2 or 3.
- The change in `imitate.Motion` affects any new imitation training: tell whoever is training before shipping it.
