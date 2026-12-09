---
person: Juan
branch: juan/experimental
session: f4039e1b-2fb0-4ba8-a1c0-e31a058bcb5a
started: 2026-11-03 12:00
status: open
---

# Experimental branch: landing in ES/EN and the Tridi v2 plan

## Goal

Work on a separate branch (`juan/experimental`, local, no push or deploy: the demo stays as it was sent to YC) on a much better version of Tridi, to show it to the cofounders once it is far along. First: a smoother landing, in Spanish and English without reloading (like Juan's portfolio). Then: the most ambitious plan possible for tracking, training and product.

## What was done

- Branch `juan/experimental` from `main`.
- **Languages without reloading** (`web/src/i18n.js`): each text is in the DOM once per language, and the CSS shows the one for `<html data-lang>`, the same pattern as the portfolio (`website/src/components/T.astro`). A script in `index.html` picks the language before the first frame (`?lang=`, saved, browser, otherwise English). `dict()` per screen gives `T()` (HTML with both languages), `t()` (plain text) and `A()` (attributes like `aria-label` that follow the language). Numbers with each language's comma or period (`fmt`, `fmtInt`). ES · EN switcher (`langSwitch()`) in the landing bar.
- **Whole landing translated** (`web/src/landing/strings.js`), including what it writes live: HUD, Gym states, loading, step counter, manifesto word by word.
- **Smoothness:** measured scrolling end to end: median 16.7 ms/frame, p95 17.6 ms, but one ~1,030 ms frame when entering Capture. Likely cause: the Capture skeleton creates a second WebGL renderer and compiles shaders when it arrives. Now it is built at an idle moment after the robot loads (and drawn once), and the Gym checkpoints are downloaded to the cache earlier.
- **Master plan:** [`docs/plan-v2.md`](../plan-v2.md): baseline with numbers, 7 pillars (web, SMPL-X capture with hands, retargeting with IK and hands, GPU training with billions of steps and a general tracker, product, infrastructure, sim2real), order by blocks, decision points, risks and questions.

## What worked

- Switching ES ↔ EN on the landing is instant and does not reload; the `aria-label` and the numbers change too. Tested in the app's browser (hero, Gym and closing texts in both languages). `vite build` passes.

## What did not work

- The Capture freeze could not be measured again after the fix: the browser panel was hidden and `requestAnimationFrame` does not run there. It still needs to be measured with the panel visible.

## Decisions

- Default language when the browser is neither Spanish nor English: English (the company targets the US).
- Each screen keeps its copy next to its code (one dictionary per screen), not one giant translations file.
- The branch is not pushed to `origin` until Juan says so.
- **Juan's answers (second round):** everything belongs to Juan; the branch lives in his private repo `juanevillam/tridi` (pushed; never `main` or `Torpass/tridi`); 5-finger hands; compute only on his M2 Mac with free, local tools (24 h per video is fine); it is not shown to Pastor before. Vision: one video (e.g. 3 min washing dishes) → faithful physics → RL with millions of variations → skills that run under a large model, for any humanoid. Comparable at YC: Asimov (collects lots of real data; we multiply one with physics).
- `docs/plan-v2.md` rewritten with that: controls against stagnation (C1-C4, fixed evaluation, fall map, health, plateau detector, decade rule, log), scene and objects, robot package for any humanoid, efficient CPU training, a ladder of 8 skills up to washing, licenses.

- **Third round:** no cloud GPU, not even free: everything on the Mac. Juan records the test set by himself. The Mac is a work machine: it must not burn out.
- `docs/grabacion/test-set.md`: guide to recording the 20 videos alone (equipment, measurements sheet, marks at 3 m, iPhone 1080p60 with AE/AF locked, clothing, routine with T-pose, each video with camera, what to do, duration and what it is for; the videos stay in `~/Tridi/test-set/`, never in the repo).
- **Block 1, first part (`training/`):** `guard.py` (full / shared / paused depending on usage, battery, macOS thermal state via `ProcessInfo.thermalState`, and memory; `taskpolicy` for background priority; `caffeinate` only when plugged in; `pause`/`resume`/`status`), `plateau.py` (window of 3 evaluations with +2 %, decade rule +10 %, "done" at 98 % of the ceiling; self-test with the shape of `walk-v4`), and in `ppo.py`: `latest.pt` every 5 min and when stopped, `--resume`, evaluation at each checkpoint (`evals.csv`), stop and `plateau.md`, log `training/experiments.csv`, `--note`, `--shared`.
- Tested: plateau self-test ok; a 100 k step run stopped with SIGTERM and resumed with `--resume` until the end (progress and log fine); measured 11,400 steps/s at full speed, ~1,100-1,500 at background priority, ~11,000 with `--shared nice` while the Mac is in use. The Mac is a MacBook Air M2 (`Mac14,2`), with no fan.
- Found and fixed: a run launched in the background inherited an ignored SIGINT and Ctrl-C did nothing; now `ppo.py` handles SIGINT/SIGTERM and the workers ignore SIGINT.

- **Block 1, second part:** `training/checks.py` (C1 feasible reference, reuses `diagnose_reference.analyze`; C2 feasible physics: motors at their limit with the pelvis held up + the reference's ZMP against the planted feet; C3 overfitting the first second in 2 M steps; C4 1 M step smoke test), `training/failmap.py` (falls per 0.5 s segment with a 2 s horizon, accepts `.pt` or `.onnx`) and in `ppo.py` the learning health per update (KL, clipped fraction, explained variance, std, gradient norm; warning after 20 out-of-range updates in `health.txt`) and the fall map at each imitation evaluation.
- **Did not work and was changed:** C2 with inverse dynamics (`mj_inverse`): with soft contacts it does not infer the floor force from a kinematic reference, and it asked for all the weight "from outside" even when standing still. Replaced by motor saturation + ZMP.
- **What the controls said:** the walk, the jumping jacks and running fail C1 and C2. Walk: feet on the floor when they should be 55 %, planted foot sliding 0.25 m/s, motors 100 ms late; center of mass outside the planted foot in 84 % of frames even when still (~17 cm), ZMP outside in 93 %. `g1-walk` lasts 2 s from 61 % of the starts and falls mostly between 4.5 and 8 s. **That is why more steps did not help: the reference is not balanced.** Block 3 starts by fixing the reference.
- Measured: at background priority, with the Mac in use, imitation runs at ~530 steps/s; the controls use `--shared nice` by default.

- **Fourth round (Juan):** Juan does not record the test set: videos that already exist (TikTok, YouTube, Instagram, stock video sites), and Tridi has to work with any camera and with several people, without studio conditions. Done: `data/testset.py` (`list`, `add`, `download` with curl for Pexels and yt-dlp for the rest, `extract`, `quality`), `data/test-set/manifest.csv` with 25 candidates from Pexels (free license, commercial use too; checked at pexels.com/license), `data/quality.py` (valid, jitter, slide, sink, bones, height) with the baseline in `quality.csv`, and the guide rewritten. The videos have not been downloaded yet: Juan's OK is still needed.
- **C3 for the walk: passes.** It learns the first second in ~100 k steps (follows 1.02 s of 1.0). The health check flagged something real: the gradient is always clipped (norm ~22 against the limit of 1): the real size of each learning step is unknown. Candidate to fix (normalize the critic's returns).
- **C4 for the walk: passes.** Episode 0.72 → 0.92 s (+28 %), reward 0.459 → 0.562 in 1 M steps. Together: the walk can be learned (C3, C4), but its reference is not balanced (C1, C2). The problem is not the learning but what it is asked to do.
- **Bug fixed in `checks.py`:** running `--only c3,c4` wrote a report that said "Ready for long training" without the failed C1/C2. Now each control's results are saved in the clip's `results.json`, and the report and the verdict combine all of them (and say what is missing).

- **Fifth round (Juan: "yes, download them"):** downloaded 19 of 25 from Pexels (218 MB in `~/Tridi/test-set/videos`). `curl` to the Pexels download link gives 403; `yt-dlp` (generic extractor) works, so `testset download` uses yt-dlp for everything. Six kept getting a Cloudflare 403 even spaced 45 s apart: it was not forced (that would be bypassing anti-bot protection); they stay `sin-bajar` to download by hand. Reviewed with 4 frames each: 10 ok, 8 hard, 1 discarded (3 s of only gloves); caminar-02 is actually jumps (→ `saltar`).
- Extracted 14 clips; the 4 without a full body failed (lavar-02, lavar-05, correr-02, dedos-02) and the half-body lavar-04 came out 30 % valid. **Finding:** today's capture does not work for washing dishes or fingers the way people film them; capture 2.0 needs half body + hands (HaMeR). Baseline saved as `mediapipe-2026-11-03` in `quality.csv` and in the guide.

- **Sixth round (Juan: "keep going, full body for now, don't stop"):**
  - **`training/balance.py`** (new): balances the reference before training. It detects the supports (foot low and slow, without flickering), pins the planted foot where it landed (it can lift the heel at toe-off), lifts the foot in the air 5 cm at mid-step, and solves the center of mass path whose ZMP stays over the planted foot (cart-table model, like gait generators), with IK of pelvis and legs. 5 s per clip.
  - **Finding:** the center of mass of the original walk was 21 cm (median) from the feet: the body moved forward faster than the steps (the foot "slid" to keep up). The first attempt (correct the CoM bit by bit) diverged; the gait generator method converges in 4 iterations.
  - **Three controls were wrong and were fixed:** C2 built the support polygon from the centers of the foot capsules (a 4×5 cm triangle with no heel); now it uses their ends. C1 said the network sees 20 ms ahead (it sees 250 ms since the hackathon) and demanded exact contact from a foot held in the air; now it measures with the same 1.5 cm tolerance as the reference, and with the motors aiming ahead by their own delay (what any policy learns). C2 torque only fails for motors that carry the body (the wrist saturated from the jerk of the dragged pelvis, with a reference of 0 for the whole clip).
  - **Result on the walk:** ZMP outside the support 87 % → 2 %; planted foot sliding 0.25 → 0.01 m/s; C1, C2, C3 and C4 green (C4: episode +60 %, the original +28 %). The original is still red with the fixed controls.
  - **Gradient always clipped, fixed:** the critic learns normalized returns (running mean and std). Gradient norm ~22 → 1-2.4; the critic explains 95 % of the returns.
  - **Long training run launched:** `walk-balanced-v1`, up to 100 M steps with a plateau cutoff, `--shared nice`.

- **Seventh round (keeps going on its own, full body):**
  - **Languages across the whole web:** Live, Upload, Simulations, Phone, Network, Offline and Delivery (the longest: ~150 texts, with its own ES · EN switcher because clients arrive by link). What is drawn in one language (episode card, telemetry chart, HUD, ladder, guide) is redrawn on switch without cutting the replay; numbers with each language's comma or period; world and file names translated by id. Walked through every screen in English: no text in Spanish, no errors.
  - **`walk-balanced-v1` learned the whole walk:** it follows **11.86 s of 11.85** in **10 M steps and 21.6 min** (the hackathon: 3.54 s at 20 M and stuck). The plateau detector stopped it on its own ("done"). With `training.rung1` (20 episodes from the start, with the small initial nudge from the resets): **90 % reach the end** (18 of 20, right at the threshold); with random pushes only 5 % (it did not train with pushes; the delivery test does push).
  - **Second humanoid:** robot packages (`robots/<id>.json` + `training/robot.py`) with the **Unitree H1** from MuJoCo Menagerie (BSD-3; 1.66 m, 51 kg, 19 joints, no hands; torque motors converted to PD servos with Unitree's gains). `training.retarget` moves a motion from one robot to another (points scaled by the leg, arms by segment direction, planted feet pinned): G1 → H1 with feet at 0.4 cm and planted foot sliding 0.011 m/s. `training.balance` now reads the package (on the G1 it gives the same file, byte for byte): H1 ZMP outside the support 61 % → 2 %. `training.feasible` asks C1/C2's physical questions of any robot and matches `checks` on the G1. The training environment also reads the package (G1: same observations and rewards, difference 0.0).
  - **Did not work / missing:** the balanced H1 touches the floor when the reference says so 76 % of the time (C1 asks for 80 %): in ~24 % of frames the foot stays 2-4 cm up with the pelvis held, with any motor lead. Unsolved. My bug along the way: the H1 output overwrote the G1's balanced file (same `clip_id`); restored, and now the id includes the robot.
  - Decision: the second robot copies the already-clean G1 motion instead of redoing retargeting from the person; direct person → any-robot retargeting is left for capture 2.0.

- **Eighth round (walk rung 1):**
  - **Second seed** (`walk-balanced-v1-seed1`): it also follows the whole walk (11.86 s, 10 M steps, 23.4 min), but only **25 %** of the starts with a small nudge reach the end. Rung 1: 1 of 2 seeds, **does not pass**. Cause: neither trained with perturbed starts.
  - **`--robust`** (`ea9b41b`): mimic trains with nudged starts and pushes of 0-300 N.
  - **Did not work:** fine-tuning the two seeds 10 M steps with 0-300 N pushes from the first step **ruined them**: 5 % reach the end in calm (before 90 % and 25 %), 0 % with pushes; seed 0 followed the whole clip at 1 M steps and lost it at 3 M. Pushes of that strength on a walk, without a ramp, erase what was learned.
  - **Only with the small nudge** (`--robust --push-max 0`, 5 M steps per seed, from the original checkpoints) **neither**: seed 0 65 %, seed 1 0 %. The evaluation jumped between the whole clip and 1 s from one measurement to the next.
  - **Cause found in the training health:** the fixed learning rate (3e-4) gave bigger and bigger policy changes as the network became precise: KL per update 0.003 at the start of `walk-balanced-v1`, 0.087 at 10 M steps, 55 % of the batch clipped. Ruled out: the observation normalizer (it changes the policy by KL 0.0000006).
  - **Fix (`2d7fe26`):** adaptive rate by KL (the rsl_rl rule, the legged_gym trainer): it goes up or down ×1.5 after each minibatch to keep KL ≈ 0.01, floor 1e-6 (with rsl_rl's floor, 1e-5, KL stayed at 0.02). `--fixed-lr` goes back to the old behavior. Relaunched: `walk-nudge-v2-seed{0,1}`, with rung 1 measured at 1 M, 3 M and 5 M steps.
  - **With the adaptive rate, seed 0 passes solidly:** `walk-nudge-v2-seed0` reaches the end from **100 %** of the nudged starts at 1 M, 3 M and 5 M steps (before 90 %, and oscillating). With pushes it stays at 5 %.
  - **Seed 1 does not:** 45 % at 1 M, 25 % at 3 M, 5 % at 5 M; KL was in order (0.012-0.016). From the middle of the clip it survives 96 % of the starts; from the first frame it falls at 1.2 s almost always. The resets are spread evenly across the clip (~1 in 10 lands in the first second), and rung 1 and the delivery always start at the first frame.
  - **Fix:** with `--robust`, 25 % of the resets start at the first frame (`START_SHARE`). Relaunched `walk-nudge-v3-seed1` from the original checkpoint.
  - **Rung 1 PASSED:** `walk-nudge-v3-seed1` reaches the end from **100 %** of the starts at 3 M and 5 M steps (85 % at 1 M). With `walk-nudge-v2-seed0` (100 %): **2 of 2 seeds**. With pushes, both at 5 %: that is next. `training.rung1` now judges per run (before, it counted checkpoints as seeds).
  - **Ramped pushes (launched):** each seed continues from its checkpoint that passed rung 1, in 4 stages of 3 M steps with the strongest push at 75, 150, 225 and 300 N (`walk-push{75,150,225,300}-seed{0,1}`), measuring calm and pushes at the end of each one. ~1 h 40 min for both.
  - **Push ramp had no effect:** seed 0 at 75, 150, 225 and 300 N: in calm it stays at 100 %, with pushes 5 % at every stage. **Why:** 17 of 20 pushed episodes did not end from a fall but from being more than 0.6 m from the reference path (fixed in the world). A pushed robot cannot get back to the path, and the cutoff hid what happened after: with the path following the robot, 19 of 20 do fall. Training never practiced recovering away from the path.
  - **Fix (`11cf6e3`):** `--follow`: past 0.3 m, the reference path slides with the robot and the episode ends only on a fall. `training.rung1` measures pushes the same way. The old ramp was stopped (seed 1 at 75 N); relaunched with `--follow` at 150 and 300 N, 4 M steps per stage (`walk-follow{150,300}-seed{0,1}`).
  - **First stage with `--follow`** (`walk-follow150-seed0`, 4 M steps, 21.9 min): calm 100 %, with pushes **15 %** (before 5 %): first improvement with pushes. **Paused at Juan's request** (he needs the Mac for other projects): `walk-follow300-seed0` stopped as it started, seed 1 not started. To continue: run the 300 N stage from `walk-follow150-seed0/latest.pt`, and the two stages of seed 1 from `walk-push75-seed1/latest.pt`.
  - **Ramp with `--follow` finished** (4 M steps per stage, 8-22 min each): calm stays at 100 % for both seeds. With random pushes of 0 to F N every 2-4 s, these reach the end:

    | Policy | 50 N | 100 N | 150 N | 200 N | 300 N |
    | --- | --- | --- | --- | --- | --- |
    | `walk-nudge-v2-seed0` (before) | 100 % | 65 % | 35 % | 10 % | 5 % |
    | `walk-follow300-seed0` | 100 % | 95 % | 75 % | 40 % | 10 % |
    | `walk-follow300-seed1` | 100 % | 90 % | 45 % | 15 % | 10 % |

  - **The web's push (250 N, once, 0.1 s; `training/evaluate.py`) always knocks the walk over:** 0 of 20 (4 sides × 5 moments) for all three policies. Even 100 N from the front knocks it over 2.5 s later. The standing policies withstand it; while walking, recovering requires leaving the reference (taking an extra step), and the reward pays for copying it. 4 M steps per stage is too little: the standing ones trained 40 M+.
  - Next: a long run with pushes (tens of M steps, ~1-2 h with the Mac free) and, if that is not enough, a reward that tolerates moving away from the reference pose right after a push.
  - **Long run with pushes** (`walk-long-seed0`, 30 M steps, 68 min, from `walk-follow300-seed0`, `--follow`, up to 300 N): calm 100 %. Random pushes 0-F N: 100 N **100 %**, 150 N **90 %**, 200 N 55 %, 300 N 15 % (before 95/75/40/10). Web push (250 N once): **5 of 20** (at 10 M steps 1 of 20; before 0); left 3/5, right 0/5. It improves with more steps, no plateau yet. Tests in the scratchpad (pending: move them to `training/`).
  - Next: continue this run (more steps) or the reward that tolerates moving away after a push; then the H1.
  - **Train smartly (Juan's request: the Mac is limited and almost always busy):** no more long blind runs. Measure the metric that matters during training, forecast from the curve whether continuing pays off, and test new ideas with short probes before giving them hours.
    - `training/pushwalk.py`: the web's push (250 N, once) from 4 sides at 10 moments of the walk, 40 trials, deterministic, ~8 s per checkpoint.
    - **The curve already existed for free:** `walk-long-seed0` saved a checkpoint per million. Measured: ~8 % up to 14 M, ~20 % from 16 M to 30 M; fit on log of steps: +0.11 per 10× steps (noise 0.06). Reaching 90 % this way needs ~3 million times the steps: **more of the same does not pay; the method has to change.**
    - `plateau.py`: forecast (fit on log10 of steps) and `judge_forecast`: stops when the goal lands past the step budget. `ppo.py --metric pushwalk --goal --budget-steps` trains against the web's push.
    - `--recover`: for 1 s after a push, the reward pays for staying upright (0.4) and staying alive (0.4) more than for copying the pose (0.2).
    - **Probes (4 M steps, ~10 min each, from `walk-long-seed0`):** B pushes of 150-300 N (close to the web's 250 N) and C `--recover`. The control is not run: the forecast already gives it (0.22 ± 0.06). Rule set beforehand: the one that reaches ≥ 0.35 wins.
  - **Probe results** (web push, 40 trials; forecast control 0.22):

    | Probe | 1 M | 2 M | 3 M | 4 M | Calm |
    | --- | --- | --- | --- | --- | --- |
    | B, pushes 150-300 N | 0.33 | 0.40 | 0.30 | **0.40** | 100 % |
    | C, `--recover` | 0.20 | 0.28 | 0.30 | **0.38** | 100 % |

    Both pass the rule (≥ 0.35) in ~10 min each, what the long run gained in 30 M steps (68 min). C climbs more steadily; B climbs fast and oscillates. Weakest point: push from the right (10-20 %).
  - **Overnight run** (`walk-night-seed0`): both together, from probe B; up to 60 M steps, evaluating the web push every 1 M and stopping on its own if the forecast puts 0.9 beyond 60 M. `background` mode (slow and cool while Juan uses the Mac, fast when he leaves it).
  - **The overnight run stopped on its own at 5 M steps (13 min):** web push 0.38 → 0.47 → 0.28 → 0.50 → 0.43 → 0.43; flat forecast (+0.003 per 10×). Combining the two ideas did not add up: ~0.42, the same as each probe. The forecast saved the remaining hours. Random: 100 N 95 %, 150 N 85 %, 200 N 60 %, 300 N 25 %; calm 100 %.
  - **How it falls:** 23 of 40, a median of 1.1 s after the push; 61 % fall after the 1 s recovery window closes (it goes back to asking for the clip's pose and velocity too soon).
  - **Probe:** 2 s window (`--recover 2`), 4 M steps from the overnight run. It wins if it reaches ≥ 0.55.
  - **2 s window probe: does not win** (0.35 → 0.53 → 0.48 → 0.45; rule ≥ 0.55). Reward shaping ran out at ~0.45.
  - **Finding:** the policy does not see its own velocity. The observation (93 from `stand` + reference) has angular velocity, gravity and joints, but not the pelvis's linear velocity, which is exactly what a push changes (~0.76 m/s with 250 N × 0.1 s on 33 kg). It finds out late, through the tilt, and falls ~1 s later. The observation is contract (`docs/contract.md`, computed by `physics/src/policy.js`): changing it touches the web. Open question for Juan: (A) a critic with privileged information (real velocity, only in training; no contract change) or (B) give the pelvis velocity to the policy (contract + `physics/src/policy.js`; on the real robot it has to be estimated).
  - **Juan: "pick the best option".** Chose B (the policy sees its velocity), carefully: `--sense-velocity` adds 3 inputs at the end of the observation, only in training for now. Old checkpoints are widened with zero weights (they act the same: difference 3e-6) and training learns to use them. Evaluations read the input size from the checkpoint (`imitate.senses`). The contract and `physics/src/policy.js` change only if the probe wins (≥ 0.55; baseline 0.42-0.45). Probe: `probe-velocity`, 4 M steps from the overnight run.
  - **Velocity probe: inconclusive** (0.40 → 0.43 → 0.48 → 0.32; rule ≥ 0.55). The new inputs barely learned: weights of 0.004 against 0.06 for the rest. The adaptive rate lives at the floor (~2e-6) in every fine-tuning run: a walk this finely tuned only allows tiny steps (KL 0.015 per update; with rate 0 it gives 1e-8, so it is not a bug). Weights that start at zero would need ~10× more steps.
  - **Overnight run (launched, `background` mode):** (1) `walk-vel-seed0`: walk from scratch seeing its velocity, no pushes, up to 20 M steps, stops on its own when it follows the whole clip; (2) `walk-vel-push-seed0`: strong pushes + `--recover`, against the web push, up to 60 M, stopped by the forecast. At the end: rung 1, web push and force sweep.
  - My mistake: a `git checkout` of `training/experiments.csv` deleted the `walk-nudge-v1` rows; rebuilt from their `evals.csv` (marked in the note).
  - The Mac switched to battery in the middle of training: the guard paused it, and it resumed on its own when plugged in.

## Next

- Train the walk with pushes, raising the force little by little (curriculum); the delivery tests it by pushing.
- Train the H1 on its balanced walk and solve the 76 % contact.
- Measure steps/s and profile (block 2), with the Mac free.
- Apply `training.balance` to running and to jumping jacks (they have flight: they need a phase with no support).
- Measure the web's smoothness with the panel visible (no frame > 50 ms).
- Capture 2.0: ask Juan about the SMPL-X license (non-commercial) before using it.
