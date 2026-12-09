---
person: Juan
branch: juan/movimiento-vivo
session: afdb4027-123e-4b62-8669-3401b07c08e4
started: 2026-10-24 17:58
status: in progress
---

# Polished Live and a web that loads fast

## Goal

Polish Train live for the demo: "Empujar al robot" ("Push the robot") should draw the landing's arrow, replace the dotted robot of the loading screen (it was not part of the brand) with something in 3D, more room between the buttons, stop asking to see the body from head to toe, and keep the hands from going through the head or the other hand.

## What was done

- `web/src/push-arrow.js`: the lime push arrow, pulled out of `screens/home.js` so the landing and the robot panels (`robot-pane.js`: Live and Simulations) can use it.
- `robot-pane.js` + `style.css`: the loading screen is a cube of lime edges spinning in 3D over a floor grid (pure CSS, shows up before WebGL). The dotted robot (`dots.addView(pane, waiting)`) is no longer used; `mountRobotPane` and `mountStage` stop receiving `dots`.
- `style.css`: Live with 16 px between buttons and between the bar's lines (12 px on phone).
- `data/live` (`poseclip.js` `isSeen`): a frame counts if shoulders, elbows and wrists are visible (before, the 12 points, legs included). The retargeting already left whatever is not visible in the standing posture and `root.js` only uses the feet it sees. Live, phone and training texts changed to "hombros, brazos y manos" ("shoulders, arms and hands").
- `physics/src/clearance.js`: two new collisions. Hand against head (9 cm sphere at 0.39 m above the torso, measured from the `head_link` STL) and hand against hand (9 cm between centers: they touch, they do not cross; both shoulders open equally). The shoulder can open up to 60° (before 30°): lowering the hand onto the crown of the head needs 55°.
- `physics/scripts/check-touch.mjs` (in `npm run check`): clapping and hands on the head.
- Shipped to `main` (first prompt).
- **Facing away, in live mode** (second prompt): `data/live/src/facing.js`. MediaPipe sometimes reads the back as if it were the front: it mirrors the body in depth and swaps left and right, and the robot turned 180° and back, with its arms swapped. Offline (`lift.py`, `poseclip.js`) those frames are discarded by comparing with their neighbors; in live mode there are no future frames and discarding freezes the robot, so each frame is compared with the heading of the last second and, if it goes against it, it is corrected (left↔right and depth flipped back; if that does not fix it, only left↔right). It runs before the One Euro filter, in `createLiveCapture`, so it also works for the phone. `scripts/check-facing.mjs` in `npm run check`.

- **Performance** (third prompt), measured with real Chrome (M2) on a 20 Mbps network, from opening the landing to seeing the robot (`.film.ready`):

  | | Before (production) | Now (local build) |
  | --- | --- | --- |
  | Desktop | 14.6 s | 7.9 s |
  | Phone (CPU 4× slower) | 21.4 s | 11.0 s |
  | Download | 27.6 MB compressed | 16.7 MB uncompressed |

  - `physics/src/onnx-lite.js`: the policies run in JavaScript (it reads the .onnx and evaluates Gemm, Elu, Clip, Slice and arithmetic). onnxruntime-web brought 14 MB of WebAssembly for a 270 KB network. `check-onnx` compares the 8 policies with onnxruntime: max 1.4e-6 rad. The policy checks now run with the page's runtime.
  - `physics/scripts/decimate_meshes.py`: G1 meshes down to a fifth of the triangles, 19.7 → 4.3 MB (the chest logo stays whole: its letters broke). In `scene_mjx.xml` (training and the web with a policy) the meshes are visual only: density 0 and no contacts. All `physics/` checks pass.
  - ~~`web/src/landing/lab.js` replaces the city~~ Juan did not want to remove it, but to simplify it (fourth prompt): `city.js` came back, simpler. Street from 148 to 88 m (the fog hides the end anyway), 6 towers instead of 16 and none on phone, fewer cars on phone, and removed the shop signs, the café with tables, the bus stop, benches, trash cans, plants and hydrant. What stays: buildings, sunset sky, street lamps, trees, cars and crosswalk. Measured the same way as above (local build): 8.2 s desktop and 10.9 s phone, almost the same as without the city (7.9 and 11.0): the robot does not wait for the buildings.
  - `web/vercel.json`: the files in `assets/` (with a hash in the name) are cached for a year; before, each visit revalidated ~200 files (`max-age=0`). The HTML still has no cache, so a new deploy shows up just the same.
  - `stage.js`: the Push button is not enabled before the robot exists.

## What worked

- `npm run check` for `physics/` passes entirely; check-touch: clapping 0.4 → 9.8 cm between hands, hand on the head 0.5 → 14.2 cm from the center. The walk, the run and the jumping jacks stay the same in check-smooth.
- `data/live` `npm run check` passes (check-facing: the 4 mirrored frames come out like the real pose, 0.0 cm; a real 180° turn in 1.5 s is not touched). `vite build` passes.
- In the browser: the cube shows on desktop and phone; the arrow appears when pushing in Live and in Simulations; the landing still pushes with its arrow.

## What did not work

- At first the shoulder opened up to 30° and the hand stayed 7.5 cm from the center of the head (inside). That is why 60°.

## Decisions

- `valid` of the `PoseClip` recorded live also becomes "the torso is visible": what the robot copies is what gets saved. A torso-only clip trains with the legs in the standing posture.
- The landing checkpoints are not raised to 1,000 M steps: at ~40 M per 73 min on the M2 that would be ~30 h, and the standing policy no longer improves with more steps (60 M holds 3.6 of 4 pushes; v2 with 40 M held 4).

- Vercel does not compress the `.STL` files (`model/stl`); the MuJoCo wasm does go in brotli. That is why the meshes mattered so much.
- FPS cannot be measured in the app's browser pane (it throttles it without focus); it was measured with headless Chrome and a real GPU. On the M2 everything runs at 60 fps before and after: the city gain shows on phones and slow machines, not there.

## Next

- Test with a real webcam: clapping, hands on the head, and turning around slowly. Remaining limit: if MediaPipe reads the back as the front in a sustained way from the first second, the guard does not have a good heading to compare against; start facing the camera and turn passing through profile.
