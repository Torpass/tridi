---
session: 681d7f66-e9b3-48ed-a124-57b0942d8f43
started: 2026-10-24 18:12
status: in progress
---

# Arms that move like a person's in Live

## Goal

Juan reports in Live: the robot does not tell palms facing forward from palms facing backward, and when raising the elbows it sometimes looks like it lowers the hands. First a planning round; then do everything (Pastor is at the pitch and César on Simulations, so `physics/` and the Live screen of `web/` were touched).

## What was done

- Plan and result in [`docs/research/2026-10-24-brazos-humanos-en-vivo.md`](../research/2026-10-24-brazos-humanos-en-vivo.md) (tasks B0..B8).
- `physics/scripts/check-gestures.mjs` (B0): synthetic gestures with hands, in `npm run check`.
- `retarget.js` (B1): `wrist_roll` and a palm normal cost; (B4) hidden arm mirrored only in profile, `mirroredArm` in the result; (B6) reads the palm from the hand model if `hands` arrives.
- `clearance.js` (B8): chest, the shoulder goes forward; `createLive().opened()`.
- `index.js` `mimic`: returns `fixes` and passes `pose.hands`.
- `motion.js`: camera clips are re-aimed with `live` (palms and wrists).
- `data/live/src/bones.js` (B2) + `check-bones.mjs`; `createLiveCapture({ hands })` with `HandLandmarker` (B6).
- `web/src/screens/live.js`: `?debug` (distance and fixes) and the "Seguir las palmas de cerca" ("Follow the palms up close") checkbox.

- Brighter scene (separate prompt): `SCENE_THEME` (`web/src/skeleton.js`), `--scene` and `--panel` from `#0f1112` (almost black) to `#2b3034` (charcoal), floor and grid to match. It affects Live, the delivery and every Simulations scene without a "world". Not tested in the browser: the 5-server limit is taken by other chats.

## What worked

- `npm run check` for `physics/` and `data/live` pass entirely; `web/` and `data/live` builds pass.
- Palms: from 78–102° of error to under 45° in the 5 cases; 35° the worst with 2 cm of noise.
- Hidden arm facing the camera: before 22 cm of invented swing, now 0.5 cm.

## What did not work

- First chest with the shoulder's 60° limit: it stayed at 4.1 cm (it needed 5). It takes 66°: chest limit at 90°.
- The trunk check (pelvis to waist) opened the arm sideways and uncrossed the arms: the chest goes first.
- Could not test in the browser: 5 servers from other chats take the folder's limit, and there is no webcam in the panel.

- **Live stopped tracking (broken in `b23e0e2`, fixed in `98d25ed`):** when rewriting `matchHands` in `data/live/src/index.js`, the `smoothed` function that came after it was deleted. Every frame with a body threw `ReferenceError: smoothed is not defined` and the camera loop died: no skeleton showed up and the status stayed at "Esperando el permiso de la cámara…" ("Waiting for camera permission…"). No check caught it: `vite build` does not detect undefined names and `npm run check` does not import `index.js`. It was found on tridi-alpha with a fake camera (`caminar.mp4` cropped to the top half in a canvas, like `getUserMedia`). Everything touched in the session was reviewed with eslint `no-undef`: no other cases.

- **The Live robot could not be rotated with the mouse:** `4d5dd3e` (brand spinner) removed `pointer-events: none` from `.robot-loading`. The layer fades out on load but stayed on top of the canvas and took the drags. Restored in `style.css`; tested on tridi-alpha dragging over the robot (the camera rotates). It also fixes the Simulations panels, which use the same layer.

- **The web keeps Live and the delivery** ([decision](../decisiones/2026-10-24-web-solo-en-vivo-y-entrega.md)): Simulations removed (5 files and its route), video upload disabled ("Próximamente" / "Coming soon"), Live without recording. Tested on tridi-alpha: 3 cards on phone and desktop, `#/simulaciones` opens the landing, Live still works with the fake camera and no errors in the console.

- **Palms and fingers on their own (B7 done):** no checkbox; on laptop the hand model always runs, every frame while it sees a hand and every 6 if not (that way, at a distance, it costs a sixth). Dex3 hands from Menagerie (`physics/models/dex3`, same commit as the G1, meshes 16.3 → 3.3 MB) drawn on the wrists instead of the rubber ones while the robot copies (`physics/src/dex3.js`); the fingers come from `physics/src/fingers.js`, one IK per finger in the hand frame (the middle finger follows the middle, ring and pinky). `check-fingers`: open, fist, thumbs up, pointing and pinch come back within 3° in both hands and with the hand rotated; a human thumbs up stays at 30° (the Dex3 thumb limit), with 1.6 ms per frame for two hands. Tested on tridi-alpha: the 16 meshes and the hand model download, the robot copies without errors. **Not tested with real fingers**: the test video is full body and there is no webcam in the panel.

- **My mistake: recording and training were lost.** When removing Simulations I also removed recording from Live, and with it the training step that came after: only turning the camera on and off was left. It comes back in `web/src/screens/live.js` (recording as before, also with the phone) and `web/src/training.js` (restored, now with the training box inside: `trainBoxHTML` and `mountTrainBox`). Tested on tridi-alpha with the fake camera: it records, "Parar y guardar" ("Stop and save") saves 25 s at 100 % visible and "Entrenar al robot" ("Train the robot") shows up enabled. I did not press it: it launches a real ~30 min training on the Mac.

- **Recording leads to the simulation; upload trains on its own** (Juan's request): Simulations comes back (`simulations.js`, `gallery.js`, `stage.js`, `props.js` and the route), without a card on the home page; Live, after "Parar y guardar", offers "Ver la simulación" ("See the simulation"). The training box lives in `training.js` and Simulations and Upload use it; in Upload it starts on its own when finished. Tested on tridi-alpha with the fake camera: 15 s saved → Simulations with the clip, the person, the robot on the street and "Entrenar al robot" enabled. Upload with automatic training **not tested**: it would launch a real training on the Mac.

## Decisions

- B3 (weighting the elbow more) was not done: with exact geometry the elbows already came out right; the cause was depth and mirroring.
- The hand model assigns each hand to the nearest pose wrist, not by the hand label.
- B7 (Dex3 fingers) is still to be decided because of the mesh weight.

## Next

- Test with a real webcam with `?debug`: palms, elbows toward the camera, crossed arms, hands checkbox.
- Tell Pastor: `retarget.js`, `clearance.js`, `motion.js`, `index.js` were touched. Tell César: `screens/live.js` and `style.css`.
