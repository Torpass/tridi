---
person: Pastor
branch: pastor/fisica
session: 31e53a9d-8fda-41b3-88f5-830539865f59
started: 2026-10-24 10:00
status: closed
---

# Where the product is: status and plan up to date

## Goal

Compare the repo with the product vision (Physical AI: video → imitation in varied worlds → policy + data), count the challenges overcome and what is missing, and bring `status.md` and `plan-producto.md` up to date.

## What was done

- Review of the session logs, `status.md`, `plan-producto.md`, the `main` commits and the trainings in `training/runs/` (the `followed_s` of each checkpoint).
- [`../status.md`](../status.md), Pastor's section: SIM-1/2/4/6/7 done, ENT-1 in progress with the numbers of `walk-v4` and `jacks-v2`, the learning ladder and what comes next.
- [`../plan-producto.md`](../plan-producto.md): "Today" column of the flow, ENT-1 with `walk-long`, `walk-v4` and `jacks-v2`, 12:00 checkpoint, new ENT-6 (the ladder), DOC-1 in progress and a list of what is missing in order of importance.

## What worked

- Following from the start of the clip, read from the `.json` of each checkpoint:

  | Steps | 0 | 10 k | 100 k | 1 M | 3 M | 10 M | 20 M |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | `walk-v4` (of 11.85 s; starts from `walk-long`) | 0.86 | 0.88 | 1.00 | 2.88 | 1.98 | 3.68 | 3.54 |
  | `jacks-v2` (of 5.17 s; from scratch) | 0.74 | 0.74 | 0.74 | 0.76 | 0.76 | 1.26 | |

## What did not work

- The walk does not improve between 10 M and 20 M steps (3.68 → 3.54 s): more practice alone is no longer enough.

## Decisions

- The ladder checkpoints live in `training/runs/`, which is not versioned; only those of the chosen run are copied to `training/policies/` (ENT-6), as `g1-stand-step-*`.

## Next

- ENT-1 checkpoint at 12:00: if the walk does not go beyond ~4 s, the demo relies on jacks (20 to 30 M more steps) or on a short step cycle.
- **Ale:** the ladder is no longer blocked; the run still has to be chosen (ENT-6).
- **César:** WEB-2 and WEB-3, with the server ready.
- This branch is 5 commits behind `main`: sync before shipping.

## Part 2: the ladder in the Walk delivery

- **Review of Juan's delivery panel** (`3561e6b`, on `main` and in the deploy since 10:03): replay of the 32 episodes, the 4 worlds × 8 episodes matrix, telemetry, the 6 downloads (all 6 return 200 in the deploy) and the ladder, which came empty because Juan did not have the `walk-v4` checkpoints.
- **Branch synced** with `main` (rebase without conflicts).
- **Delivery regenerated** with `training.deliver ... --dataset <copy of the same dataset.zip> --checkpoints training/runs/walk-v4`: only `delivery.json` changes (the ladder and `created_at`); the dataset and the other files are identical (same sha1 of the zip, same numbers per world). Ladder: 0.86 → 0.88 → 1.00 → 2.88 → 1.98 → 3.68 → 3.54 s, at 0, 10 k, 100 k, 1 M, 3 M, 10 M and 20 M steps.
- **Verified in the browser** (`npm run dev` in `web/`, `#/entrega/clip_2026-10-23_caminar-perfil_01`): the chart draws the 7 points with the end marked, with no errors except the expected notice that the local video server is off.
- `plan-producto.md`, `status.md` and `training/README.md` (how to regenerate it with the ladder) up to date.

### What is not right yet

- **The "0 steps" of `walk-v4` is not an untrained robot:** the run started from the 30 M steps of `walk-long`, and the card says "20.0 M steps" when in total it practiced 50 M (30 M with the old references). It is what the checkpoints save; the panel was not changed (it is Juan's). To show in the pitch how it learns from scratch, the good ladder is the `jacks-v2` one.

## Part 3: Train from the web (WEB-2)

Pastor's request: that your own clip (recorded or uploaded) can be trained from Simulations and taken to the delivery panel.

- **`data/live/src/upload.js`** (Juan's folder, separate commit): `sendClip` (`POST /clips`), `trainClip` (`POST /clips/{id}/train`) and `watchTraining` (`GET /train/{id}` every 2 s, as the contract asks, and up to 5 network errors in a row before giving up, because the tunnel can drop for a moment over half an hour). Documented in `data/live/README.md`. The contract did not change: it already had these routes.
- **`web/src/training.js`** (new): follows the training of each own clip outside the screen, so leaving Simulations does not cut it. The camera clip is sent when Train is pressed, not when it is recorded; a retry does not send it twice. Before sending, the button turns off without a server or with `valid_ratio` < 0.8 (the same limit as `data/server.py`) and says why.
- **Simulations** (César's folder: `screens/simulations.js`, `gallery.js` reports which clip was chosen, `style.css`, and the comment in `screens/live.js`): a "Train the robot with this video" box above the gallery, only for own clips. It shows the stages (queue, transfer to the robot, practice, test in 4 worlds), the steps bar, how much of the clip the last checkpoint follows and the time left. When it finishes, "See the delivery" opens `#/entrega/<clip_id>`, which Juan's panel requests from the server. If it finished without a delivery (`done` with `error`), it says so and does not show the link.

### What worked

- End to end against a local `data/server.py` with `TRIDI_TRAIN_STEPS=20000`, `TRIDI_TRAIN_EVERY=10000` and `TRIDI_ROLLOUT_EPISODES=1`, with the walk marked as a camera clip: `POST /clips` → queue → retarget → practice → data → "See the delivery" → the panel opens from the server with 3 checkpoints in the ladder and the 6 downloads. Leaving Simulations mid-training and coming back: it continues and finishes. With `valid_ratio` 0.5 the button stays off with the reason; in the preloaded clips the box does not appear. At 375 px wide there is no horizontal scroll. `vite build` passes.

### What did not work

- The first test said "the server is needed": the page checked `/health` before the server finished installing its dependencies (first time on this Mac). That is expected: the check is done once when the page opens.

### Next

- **César:** review W12.2 and W12.3 in `web/TAREAS.md` (I did it in his folder) and move the box to the W12.1 style if needed.
- Missing from WEB-2: loading the user's robot at each checkpoint while it trains. WEB-3: the user's robot with its policy in Simulations.
- Test it with Juan's real server and its tunnel (`data/serve.sh`) and an own camera recording.

## Part 4: that each world looks like a place

Pastor's request: the Simulations worlds at the landing's level, first the visuals and then the interaction. Stones as rocky terrain, wind with visible currents, a freshly cleaned slippery floor and flat ground as a sidewalk.

- **`web/src/looks/`** (César's folder): `dressWorld(view)` picks the environment from the physics world, and `stage.js` rebuilds it when the world or place changes and removes it when leaving the screen. All drawn in code (no images), and nothing collides with the robot.
  - Flat: the landing's city (`dressCity`), rotated 90° because here the walk goes along -z.
  - Stones: gravel with relief, the physics stones (the height field) painted as rock and clipped where the floor is flat, instanced rocks off the path and hills in the background, with a dusty afternoon sky.
  - Slippery: a lobby with tiles, columns, windows and ceiling lights; the mopping water is a `Reflector` with a stroke mask, so it reflects the robot and the windows only where it is wet. A yellow wet floor sign and a bucket with a mop.
  - Wind: a golden meadow with 24 000 grass blades (9000 on phones) that bend in gusts in the wind direction, a flag and eight windmills that spin with the speed.
  - Currents (in any world and place): wisps that travel with the direction and strength of `sim.wind`, longer with more wind, at 45 % of the real speed so they can be followed by eye.

### What worked

- In the browser: the four worlds at 60 frames per second on desktop; when choosing a place only the wind remains; when going out to the landing the scene returns to how it was (exposure, fog, sky, floor). At 375 px wide, no horizontal scroll. `vite build` passes.

### What did not work

- First version of the stones washed out and white: the per-vertex colors were written as if they were sRGB and three takes them as linear. Now they are chosen in sRGB and converted.
- The viewer's grid was still drawn: it was looked up with `isGridHelper`, which `GridHelper` does not have. The same bug is in `props.js` and `landing/city.js` (noted in W12.5 for César).
- The currents looked like laser beams: shorter, S-shaped and with a fading tail.
- The windmills were not visible: at 85 m and 46 m tall they were above the frame and in the fog. Now at half size, around and less than 100 m away (the camera's range).

### Next

- César: review W12.5 and the grid in `props.js` and `city.js`.
- Not measured on a real phone (the test window was hidden and does not draw at full rate).
- After that, the interaction: wind moving loose objects, splashes when stepping in the water, rolling stones.

## Part 5: the environments in the delivery panel replay

- **`web/src/screens/delivery.js`** (Juan's file, separate commit): the replay dresses the scene with the environment of each episode's world (`dressWorld` from `looks/`) when the robot reaches that world, animates it in the panel's loop and removes it on exit. Between episodes of the same world it is not rebuilt.
- **Each episode's wind:** `looks/` now accepts a given wind (`dressWorld(view, { wind })`), besides the physics one. The panel passes it the chosen episode's `params.wind_mps` (6.3 to 13.6 m/s in the Walk wind episodes): the grass, the flag, the windmills and the currents show that speed.
- **What is missing for it to be exact:** the wind direction is not in the delivery. `training/rollout.py` draws an angle per episode and does not save it, so the replay uses the app's wind direction (MuJoCo +y). For Juan: add `wind_angle` to each episode's parameters (contract, "Data to train robots") and the replay would read it.

### What worked

- Locally, `#/entrega/clip_2026-10-23_caminar-perfil_01`: flat on the street, stones in the rocky field, slippery in the wet lobby and wind in the meadow, with currents only in the wind episodes; 60 frames per second; when going out to Simulations a single environment remains, that screen's. `vite build` passes.

## Part 6: physics when choosing a world in Simulations

> **Dropped when syncing with `main` (10/24, 18:00):** César solved the same thing in `114b22e` and `9120f7a` with another approach (physics by default with a "no physics" switch, only for clips with an imitation policy), so my commit was not shipped. It stays in the local branch `backup/pastor-fisica-antes-de-sync`.

Team request: that in Simulations physics applies when choosing Conditions › World (before, the robot kept repeating the video as a puppet and the world did not affect it; in the delivery it did show because they are episodes recorded with physics).

- **`web/src/stage.js`** (César's folder, W12.6): `showRobot()` replaces the "repeat the clip again" calls when changing world, place, level and clip. Off flat ground: imitation with physics if the clip has it (Walk → `g1-walk`), otherwise `g1-stand` with the physical robot. On flat ground, repeat the video as before; if it was the world that set the imitation, the previous level comes back. A level chosen by hand is respected.

### What worked

- Locally, with the window visible: Walk in wind imitates with physics (the wind knocks it down and the policy resets it); Run on stones balances on its own, standing at 0.78 m; going back to flat repeats the video with the standing policy; "Start over" on stones restarts standing. `vite build` passes.

### What did not work

- One measurement gave "puppet off" on flat ground: the test browser window was hidden and did not draw frames (0 in 1.5 s), so nothing advanced. With the window visible, all good.

## Part 7: the video server on Pastor's Mac

- `cloudflared` was already installed (2026.10.3); Pastor started `data/serve.sh` in his terminal at 14:43. My attempt from the app failed: the app's launcher does not have permission to read in Documents, and from the terminal port 8000 was already taken by that server (and its attempt copied to the clipboard a link to a tunnel that had closed; the good one was copied again).
- Verified: `/health` through the tunnel (`{"ok":true,"queue":0,"train_queue":0}`), CORS for the deploy and the Upload screen enabled with `?api=`.
- Noted in the [server decision](../decisiones/2026-10-24-servidor-de-video-en-la-mac.md): it can run on Pastor's Mac; one at a time; the clips stay on the Mac that receives them.

## Part 8: up to date with main, and the backend question

- Branch synced with `main` (21 commits from Juan, César and Ale): my physics commit was dropped (see part 6) and the documentation ones stayed.
- `data/serve.sh` now publishes the tunnel URL to a gist of Juan's that the web reads on its own; from Pastor's Mac that gist cannot be written, so there `?api=` is still needed. Noted in the server decision.
- The server running on Pastor's Mac since 14:43 is the code from that time: to have the latest from `main` you have to restart `data/serve.sh` (the tunnel URL changes).
