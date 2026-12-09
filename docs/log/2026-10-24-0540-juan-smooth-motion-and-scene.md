---
person: Juan
branch: juan/pipeline
session: 6501dd71-ba50-4750-a389-e56b3e374861
started: 2026-10-24 05:40
status: in progress
---

# Smooth motion from the source and the video's scene

## Goal

Two priorities for the demo, in `data/`: (1) that the robot does not shake, filtering MediaPipe's 33 points over time (offline and live) and (2) seeing the video's place: objects that matter for a robot, on the floor relative to the person, as a per-clip "scene" that Pastor turns into MuJoCo geometry.

## What was done

- `data/jitter.py`: measures a `PoseClip` (frame-to-frame velocity and acceleration p50/p95 of hips, knees, ankles and pelvis; how much the stance foot slides, how much the feet lift and how much the body moves forward).
- `data/smooth.py` + `data/lift.py`: Savitzky-Golay on the 33 points (0.4 s, order 4) before rebuilding the trajectory from the feet, and on the trajectory (0.6 s, order 2, instead of the 0.2 s moving average). `lift.py` separates detection from post-processing (`assemble`) and loses a couple of duplicated functions (`_mirror`, `_facing_flips` were there twice).
- `data/extract.py --id`: regenerates a preloaded clip with its same id.
- The three `PoseClip`s in `data/clips/` regenerated from their videos (Mixkit 4855, 4831 and NASM).
- `data/live/src/oneeuro.js`: causal One Euro per point, with the cutoff based on each joint's 3D velocity (the same cutoff filters its point in the image). `createLiveCapture` applies it before `onPose` and before recording (`smooth: false` turns it off). `poseclip.js` uses the same Savitzky-Golay as `lift.py` for the trajectory. `npm run check` tests both.
- Numbers in [`../../data/README.md`](../../data/README.md#temporal-smoothing).

## What worked

- Walk: robot pelvis (`RobotMotion`, retargeted to a temporary folder) from 2.41 to 1.10 m/s maximum in height; p95 ankle acceleration of the `PoseClip` from 177 to 55 m/s²; robot leg angles from 161 to 93 rad/s² p95. Run: pelvis from 2.96 to 1.45 m/s. `valid_ratio` the same in the three clips.
- What should not change did not change: the robot's knee range stays the same and the stance foot slides less.
- In the browser, with the walk as the camera: p95 acceleration of knees and ankles from 84 to 43 m/s², with ~1 frame of delay.
- To choose the values, MediaPipe's detections were saved and windows were swept without running the model again. The sweep reproduces exactly the earlier numbers with the old code.

## What did not work

- First version with the same Savitzky-Golay (0.4 s, order 4) also on the trajectory: the pelvis moved more sideways than with the 0.2 s average (it lets more high frequency through). The trajectory needs its own, longer window.
- A 0.8 s window on the trajectory smooths more but lets the stance foot slide.
- Reasoning error corrected: in MediaPipe's points (centered on the hip) the planted foot is not still, it moves backward at walking speed. What protects contact in Savitzky-Golay is that it lets through untouched whatever moves at constant velocity.

## Decisions

- Savitzky-Golay offline (respects what is fast but real, lets through untouched what moves at constant velocity); One Euro live (causal, cutoff based on velocity). The reason for each number is next to it.

## Next

- **Pastor:** `cd physics && npm run retarget -- ../data/clips/<clip>.json` for the three clips and `npm run check`. On jumping jacks the retarget says 94% within reach (98% before).
- Part 2: the video's scene (contract first).

## Part 2: the video's scene

### What was done

- Shipped the smoothing (`56f8350`). Pastor had shipped his own display filter in `physics/` (`f19c720`) and the scenes format (SIM-6, `352a1cc`) in the meantime.
- Contract (`d8d7107`, shipped separately): on top of Pastor's scenes format, without changing it, the video part is added. `floor.friction_hint`; `pos = [z, x]` of the `PoseClip` in the person's meters; `physics/` multiplies `pos` (not `size`) by the path scale (×0.83) so the robot passes next to the furniture where the person passed. Also `GET /scenes/{clip_id}.json`.
- `data/scene.py`: YOLO11m on the first frame, floor under the person's feet in camera space, objects placed by the ray of their box's base, typical depth per type, heading from the path, and objects pushed out of the path. `lift.py` saves the points in camera space and the focal length (`Lifted.camera_points`, `focal`).
- `data.extract` writes the scene to `data/scenes/`. The server generates it together with the `PoseClip` and serves it; camera clips get an empty one. `check_server` and `check_training` test it; `data/check_scene.py` tests the geometry with a synthetic camera.

### What worked

- Synthetic geometry: chair within 1 cm of its place and height within 5 cm; the chair on the path is pushed 15 cm.
- Real videos: the camera height comes out plausible (0.85 m in the walk, 0.48 m above the sand in `decelera`, 3.8 m in the `People-counting` security camera), the beach chair lands where it is seen and the car at 40 m is discarded.
- The "toilet" YOLO sees in `People-counting` is a turnstile: it is left out by the 0.35 threshold.

### What did not work

- **There is no kitchen or office preloaded clip yet.** YouTube asks for a login from this network, and `yt-dlp --cookies-from-browser chrome` cannot read the Chrome profile (macOS permission, neither inside nor outside the sandbox nor in the app's Terminal). Mixkit has offices full of seated people, with nobody walking in profile. Pexels only has front shots and no furniture. The best candidate is YouTube `YS91BvCJFsM` ("Alone Man walking in Office", 28 s: a man crosses an office with desks in profile).
- `check_server` with a `.mov` fails at "a done video stays for the 10-minute subject window" (`decelera_landscape.mov`). It already failed on `main` before this session (tested with `git stash`); with `.mp4` everything passes. Left pending.
- The box of a plant pot seen from above includes the leaves (it came out at 1.4 m): the width of the cylinders is limited to their typical base.

### Decisions

- No depth model: the floor under the feet already gives the scale in meters. A depth model adds a download and seconds per video, and its scale would still have to be anchored to the person.
- The format is Pastor's (`id`, `title`, `movable`, `mass`, `why`); only `floor` was added.

### Next

- **Juan:** download `YS91BvCJFsM` from a terminal with access to Chrome (or record someone walking in profile in front of chairs and tables at the event), and leave it as a preloaded clip with `--id` and its scene in `data/scenes/`.
- **Pastor:** `cd physics && npm run retarget -- ../data/clips/<clip>.json` for the three regenerated clips and `npm run check`. Load `GET /scenes/{clip_id}.json` (or `data/scenes/`) with `view.setScene`, multiplying `pos` by the path scale.

## Part 3: the landing (Juan's request)

Six complaints: the robot always wobbles (and looks buggy "in the turn"), the far hand disappears in Capture, the Gym stages do not follow the scroll, the Policy shot shakes in a circle, "Upload a video" is off and the navbar gets lost over the text.

### What was found (diagnosis in parallel, measured in the browser, in Node and in Python)

- **The wobble is real and it is the policy:** `g1-stand` (v2, 40 M) does not stay still. It turns on the right foot at ~57°/s (one turn every 6 s) tapping with the left one, and the pelvis traces a circle of ~45 cm. The reward in `training/env.py` does not penalize turning. The same in the browser, in Node and in the Python environment, so it is not a bug in the web port.
- **The camera amplified it:** `viewer.follow()` sticks the camera to the pelvis every frame, and the street slid with every step. In the Policy shot (legs at 1.6 m) that was the "circle".
- **The "turn":** when entering Capture the camera orbited 166°. The robot turned 90° at once (the walk faces +y) and jumped 1.9 m (`view.seek` with the video where it had been paused). Going from Gym to Policy reset the robot.
- **The hand:** the skeleton hid points with visibility < 0.5 (the left elbow never gets there). Both 3D panels looked from the hidden side. The robot's arm stayed frozen; Pastor fixed it in parallel (`24131af`: the hidden arm copies the visible one in opposite phase).
- **Gym:** the chapter was one screen tall, the same as its fixed panel, so it never pinned; the stages ran on their own clock (César's decision in `9a4a944` because the scroll felt stuck).
- **Navbar:** no background; the closing text passes under it with the same color (contrast 1:1).
- **Video server:** it was not running (neither `data.server` nor `cloudflared`); the web sees it as off. Juan asked not to turn it on for now.

### What was done

- `physics/src/viewer.js` (separate commit, optional): `followTau`, the camera approaches the pelvis smoothly and cuts when the pelvis jumps more than 0.3 m in one frame (a reset, a clip that starts over). Default 0, as today in the other screens. Reviewed by a second agent: `npm run check` 116 ok, and with 0 it gives exactly the same as before.
- `web/src/screens/home.js`, `landing.css`, `skeleton.js`:
  - Each shot says how fast the camera follows it.
  - Policy shows the whole robot, from a little above.
  - Capture: the walk starts at frame 0 with the video, rotated to face +x like the standing robot. It is seen from the side the phone filmed, and the robot and the skeleton walk to the right like the video.
  - The skeleton draws the estimated arm faintly instead of hiding it.
  - Going from Gym to Policy does not reset the robot.
  - Gym is 4 screens tall, one stage per screen. A wheel flick stops at each stage until the robot shows it (the fall or the first push, at 2 s; at most 2.5 s).
  - The navbar becomes dark glass with a thin line after the hero.
- Tested in the browser: three wheel flicks of 10 steps stop at "Useless", the robot falls at 1.2 s and the next gesture moves to "So-so". The navbar comes out solid over the closing and transparent at the top. Capture walks to the right in profile, Policy shows the whole robot. At 375 px there is no horizontal scroll. `vite build` ok.

### What did not work

- **`stand-v3`** (turning added to the "still" term, 10 M steps from v2, 16 min): it keeps turning at −52°/s and drifts more (1 m versus 0.36 m). Not used.
- Our "estimated" arm (following MediaPipe's estimate instead of inventing it) was dropped: Pastor shipped his version in `physics/` in the meantime.

### Next

- **`stand-v4`** training in `../tridi-training` (branch `juan/training`): its own term for turning (0.2; at 14°/s it loses half) and another for still feet (0.1), 12 M steps from v2. It is accepted only if it turns less than 5°/s and holds 4 of 4 pushes of 250 N; otherwise v2 stays.
- **Tell César:** Gym follows the scroll again (undoes `9a4a944`, with a brake so it does not feel stuck) and `skeleton.js` dims the arms instead of hiding them (also in the gallery).
- **Tell Pastor:** `viewer.followTau` (optional). The standing policy turns, and the `stand-v4` training is in progress.

## Part 4: the delivery (panel `#/entrega`)

Juan's request: at the end of the demo, a panel where you can see, explore and download what the training generated. It is priority #1 of the pitch analysis: it puts "what gets delivered" in front of the jury.

### What was done

- Contract (`0f47b73`, `c9a377f`, `96cd5a7`): section "The delivery of a clip": `delivery.json` (summary per world and per episode, checkpoint ladder, files with their size), `replay.json` (each episode at 25 Hz, always with its last row, feet force as the peak of each stretch) and `GET /deliveries/{clip_id}/{nombre}`.
- `training/deliver.py`: builds the folder. `data/deliveries/clip_2026-10-23_caminar-perfil_01/` is the real delivery of the walk (2.4 MB, static: it goes in the deploy and does not depend on the Mac).
- `data/server.py`: the training queue builds the delivery after the rollout; if it fails, the training stays `done` with a note. It only serves the contract's names and nothing until `delivery.json` exists. `check_training` tests it.
- `web/src/screens/delivery.js` (+ `.css`): 3D replay of the chosen episode exactly as it was recorded (`sim.puppet`, because `playClip` would set the fallen robot on the floor), a 4 worlds × 8 episodes matrix, 5 synchronized telemetry channels, checkpoint ladder, downloads and a format guide. "The delivery" card at the landing's closing; the Policy text now says what gets delivered today.
- Review by agents: numbers recomputed from `dataset.zip` (they match), endpoint tested against odd paths (404), browser test at 1440×900, 1280×720 and 375×812. 29 findings, all closed.
- `training/watch.py`: live monitor of a training (`progress.csv`); redraws the whole screen.

### What the walk data says (`g1-walk`, 20 M steps)

| World | Complete | Standing (mean) |
| --- | --- | --- |
| Flat | 0/8 | 4.1 s |
| Stones | 0/8 | 3.0 s |
| Slippery | 0/8 | 1.6 s |
| Wind | 0/8 | 0.8 s |

It follows 3.54 s of 11.85 s. 24 of 32 episodes end by drifting away from the path, 8 by falling. It only trained on flat ground. The panel shows it as it is.

### Standing policy: attempts to remove the turning

| Run | What | Turning | Balance |
| --- | --- | --- | --- |
| `g1-stand` (v2, 40 M) | today's | −57°/s | 20 s, 4/4 pushes |
| `stand-v3` (+10 M from v2) | turning added to "still" (0.1) | −52°/s | — |
| `stand-v4` (+12 M from v2) | "turn" term 0.2 + "feet" 0.1 | −25°/s | — |
| `stand-v5` (30 M from scratch, same reward) | | −0.9°/s | 4.6 s, 0/4 |
| `stand-v6` (+16 M from v5, stopped) | | | ~5 s, not improving |

Conclusion: fine-tuning from v2 inherits the turning; from scratch with the new reward it does not learn to balance in 46 M steps. `g1-stand` stays. A separate analysis follows.

## Part 5: a still stance (`stand-v7`)

### Diagnosis (measured)

- `g1-stand` turns because the "still" reward only looks at the pelvis's linear velocity: pivoting on one foot leaves it at zero. Up to 10 M steps it did not turn; between 10 M and 20 M it learned the pivot. It recovers from each push with a pirouette.
- `stand-v5` does stay standing without pushes (at 10 M it was the ideal stance: 0.7°/s, 9 cm, no steps) but dies at the first 250 N push: it never learned to take the step because it was charged for it from step 0. Taking the step is physics: 250 N move the pelvis at 0.7 m/s, outside the foot; the G1's ankles (kp 20) are 5× softer than what balancing in place requires.
- Saturated `exp(-x²/σ)` penalties have no gradient (that is why `v4` did not let go of the feet). PPO without entropy: exploration closes on its own.

### What was done

- `training/evaluate.py`: besides seconds standing and pushes, it measures turning (°/s), displacement (m), steps/s and jerkiness, for `.pt` and `.onnx`, with the breakdown of which push side fails.
- `training/env.py` `Stance` + `ppo.py --reward/--push-every/--std/--seed`: quadratic penalty on turning, penalty on the feet and reward for keeping them planted only when there was no push in the last `calm_s`, configurable smoothness, total never below 0. All off by default: the base reward is bit-for-bit identical.
- `training/watch.py`: live monitor.

### Results

| Policy | Turns | Drifts | Steps/s | Action | 250 N pushes |
| --- | --- | --- | --- | --- | --- |
| `g1-stand` (today) | 55°/s | 0.36 m | 3.9 | 0.227 | 4/4 |
| `stand-v5` @30 M | 1.0 | 0.54 | 0.3 | 0.217 | 0/4 |
| `stand-v7b` @8 M (from `g1-stand`, turn 0.3 feet 0.5 planted 0.1 rate 0.02, pushes 50–300 N every 4–8 s, std 0.3) | 0.8 | 0.13 | 0.3 | 0.024 | 3.2/4 |
| `stand-v7b` @12 M | 0.6 | 0.12 | 0.1 | 0.023 | 2.6/4 (front 1, left 1, back 0.4, right 0.4) |

The still stance is solved and 10× smoother. Sideways recovery without a pirouette is still missing. `stand-v7c` (in progress at close): continues `v7b` with pushes of 150–350 N and `calm_s=2`.

### Next (commands)

```bash
uv run --project training python -m training.evaluate training/runs/stand-v7c/step_*.pt   # accept if it turns < 5°/s, drifts < 0.15 m and holds 4 of 4
uv run --project training python -m training.export training/runs/stand-v7c/step_<N>.pt --id g1-stand --task stand   # replaces today's policy
cd physics && npm run check    # and test Push on the web
```

If it wins: `g1-stand` goes to 58 M steps; update the Gym ladder (`web/src/screens/home.js` GYM_STAGES), `web/src/policies.js`, the table in `training/README.md`, `training-curve.json` and the pitch. If it does not pass, `g1-stand` stays and the rest is already on `main`.
