---
person: Juan
branch: juan/movimiento-vivo
session: 27bac5c6-8df0-4d1c-9947-f9d999dbb804
started: 2026-10-24 16:36
status: closed
---

# The live robot really walks and jumps, and the replayed walk no longer slides

## Goal

Juan: make the walk look more natural, and in live mode make the robot go where the person goes: if they walk in a straight line, the robot walks along that line; if they jump, the robot jumps.

## What was done

- **Why it was not happening:** MediaPipe gives the 33 points centered on the hip in every frame, and `mimic` left the pelvis at the origin and always rested the lowest foot on the floor. The robot walked in place and a jump only bent the legs.
- `data/live`: each pose from `onPose` carries `camera`, the hip in meters relative to the camera (`cameraTranslation`, the same `fitTranslation` fit the recording already used). The phone too (`relay.js`).
- `physics/src/root.js` (new, `createRootTracker`): where the robot is on the floor in live mode. On the floor, the pelvis follows the planted foot (whatever the foot moves against the pelvis, the pelvis moved the opposite way), with the weight split between the feet by their height (1 to 2 cm), and the camera corrects drift slowly (2 s, at most 0.15 m/s so the foot does not slide). In the air it follows the camera. Jump: the lowest foot rises more than 6 cm at more than 0.5 m/s (in the image, already filtered); it ends below 2 cm or after 1.2 s. The heading comes from the walking direction (last second, above 0.35 m/s), as offline. `mimic` also returns `airborne`.
- `physics/src/motion.js`: `plantFeet` with the same soft weight split; `playClip` uses it by default in `'auto'` mode (plants the feet unless the feet do not explain the travel, like running in profile). `sampleMotion` interpolates with Catmull-Rom instead of a straight line between frames (the clip runs at 30 fps and the screen at 60).
- `web/src/screens/live.js` (César's folder): the scene camera catches up with the robot in 0.5 s instead of staying glued to it, so you can see it move forward; the recording text says "camina, salta: el robot va adonde vas" ("walk, jump: the robot goes where you go") instead of "de frente se queda en el lugar" ("facing the camera it stays in place").
- `physics/scripts/check-root.mjs` (in `npm run check`): the real walk from `data/clips` in live mode with the camera and 2 cm of noise, and a synthetic 30 cm jump.

## What worked

- `check-root`: the planted foot slides 0.13 m/s (median, same as offline `plantFeet`), the robot walks 7.1 m of the scaled person's 7.5, zero false jumps while walking; in a 30 cm jump the pelvis rises 24 cm and returns to the floor, without moving from its spot (1 cm).
- `check-smooth`: the on-screen walk drops from 3.2 to 2.7 m/s² of pelvis acceleration and the knee from 77 to 64 rad/s² (Catmull-Rom). Jumping jacks with the feet planted: the pelvis sways 6 cm instead of 34.
- In the browser (`#/en-vivo`, synthetic poses from the console because there is no webcam): walks 3.3 m in 6 s, jumps from 0.76 to 1.00 m and lands. Simulations without physics replays the walk without errors.
- All of `npm run check` for `physics/` and `data/live` passes.

## What did not work

- First attempt: 1 to 5 cm for the weight split let the lifting heel drag the anchor (0.20 m/s, 6.5 m). 1 to 2 cm fixed it.
- First attempt at the jump: with 2 cm of camera noise, the foot speed came out at 0.8 m/s frame to frame and while walking it "jumped" 93 frames. Filtering the foot height (One Euro) and averaging the speed over 0.1 s brought it to zero.
- `plantFeet` when running: the retargeted feet only cover 0.9 m of the 8.8 (in profile the legs move in depth). That is why there is an `'auto'` mode.

## Decisions

- The physics walk (`walk-v4`, which falls at ~3.5 s) is not touched: that is training (ENT-1, Pastor), not animation.
- The recorded clips do not store the jump yet: the pelvis height of the `RobotMotion` comes from resting the lowest foot, and changing that changes the reference that the already trained policies imitate (jumping jacks has little hops).

## The Hero robot gets up on its own

- **Problem (Juan):** if the Hero robot fell, it stayed on the floor until the page was reloaded.
- **Cause:** `web/src/screens/home.js` only stood it up with a fixed timer 5 s after the push. A later fall, or coming back to the Hero with the robot down, left it there.
- **Fix** (César's folder): `standHeroUp`, every frame in the Hero: pelvis below 0.45 m for 1.6 s (`GYM_RESTART_S`, same as the Gym) → `view.reset()`. A fall only counts if there was a push. The notice said "1 de cada 15" ("1 in 15") and with `stand-v7d` it is roughly 1 in 4 (standing balance session log): now it says "se levanta y lo vuelve a intentar" ("it gets up and tries again").
- **Checked in the browser:** laid down by hand without a push, it gets up in ~1.7 s and the HUD keeps "de pie" ("standing"); with a push, it counts 1 fall, shows the notice and goes back to "de pie con su política" ("standing with its policy").

## Live that would not open, tilted robot in Capture, Gym iterations and less text

- **"No pudimos abrir esta parte" ("We could not open this part") when entering Live:** each screen is a file with a per-build name. A tab opened before a deploy (we shipped twice today) asks for the old file, Vercel no longer has it, and the router showed the error screen until reload. Opened fresh in production it loads fine. `web/src/router.js`: if a screen does not download, the page reloads itself once (stored in `sessionStorage`, 30 s), and only if it fails again do you see the error.
- **Tilted robot at the end of Capture:** it was not the robot, it was the camera. It looked downward and also shifted the image sideways (film offset) to make room for the text: verticals far from the center tilt, and at the end of Capture the shot rises toward the Gym one. `directCamera` (`home.js`) now keeps the camera level and shifts the image upward (vertical off-center projection), like an architecture lens: same framing, straight verticals. Checked in the browser.
- **Gym with the iterations:** 4 stops instead of 3: 0 (1.1 s, 0 of 4), 10 M (9.6 s, 1 of 4), 40 M = v2 "Estable" ("Stable") (20 s, 4 of 4, but it spins on one foot) and 60 M = `stand-v7d` "Quieto" ("Still") (20 s, 3.6 of 4, the one the web uses). v2 was recovered from git (`abea922`) as `training/policies/g1-stand-v2`; it is also in the Simulations selector. The final stop said "40 M, 4 de 4" ("40 M, 4 of 4"), which was no longer true. The laptop minutes come from the log (73 min up to 40 M) plus the next 20 M at 11,400 steps/s: 102 min. The Gym is 5 screens tall instead of 4. The 48 M one (`g1-stand-quiet`) was not added: it looks the same as the 60 M one and holds up less.
- **Less text:** Capture, Gym (text, steps explanation, chart caption), Policy (the note) and the closing, shorter. "4 de 4 empujones" ("4 of 4 pushes") was removed from Policy and the closing (it now comes from the last stop: 3.6 of 4).

## The Capture robot no longer walks crooked

- **What was left:** the level camera was not everything. The robot itself was leaning: in the walk the waist had a fixed −6.5° of lateral roll and both hips ~8° to the same side (the ankles compensated), so the torso leaned 6° to its left for the whole clip (running, 9°; jumping jacks, 5.6°). In profile, the person's left-right axis is MediaPipe's depth, its noisiest and most biased axis.
- **Fix, `physics/src/level.js`:** a walking person sways a little at each step but on average goes straight. We remove the 2 s average (more than one step cycle, ~1.1 s) from the shared roll of the hips (the ankles roll the opposite way so the soles stay flat) and from the lateral lean of the torso measured with kinematics (the waist joint angle was only enough in jumping jacks, −3.4°, because there the waist also turns and bends). Then the feet go back to the floor. In `smoothForDisplay` with a centered average; in `mimic` with a causal one, before `root.js`, which now rests the lowest foot.
- **Only in what is shown:** `physics/motions/` does not change, because those are the references the policies were trained with (and Pastor keeps training with them).
- **Measured:** torso on average at 0.1° (walking), 0.3° (running) and 0.3° (jacks) instead of 6.0, 9.0 and 5.6; in live mode, 0.1°. Tests in `check-smooth` and `check-root`; all of `npm run check` passes. In the browser, at the end of Capture the front-facing robot goes straight.
- The tree has `web/` changes that are not from this session (a new brand: `brand.js`, `index.html`, `style.css`…): they were not touched or committed.

## Hands off the legs, feet apart

- **What was left (Juan):** in Capture it still looked a bit crooked, and the hands went through the legs.
- **Measured in the displayed walk:** the hand at 0.2 cm from the thigh axis in the reference (inside the leg in 237 of 356 frames); the ankles got to 6.5 cm side to side (feet that touch, legs that look crossed; running 5.9 cm).
- **`physics/src/clearance.js`:** where needed, first the hips open (the ankles roll the opposite way so the soles stay flat) up to 12 cm between ankles, and then the shoulders open until the hand and wrist are 11 cm from each thigh axis and 15 cm from the pelvis-torso axis (before, one hand crossed in front of the pelvis). Up to 10° per hip and 30° per shoulder. The opening never falls short and changes at 86°/s at most: in a clip it starts before the contact; in live mode, it opens instantly and closes at that rate. A smooth average following it arrived late and left the hand inside in 49 frames.
- Like `level.js`, only in what is shown (`smoothForDisplay` and `mimic`); `physics/motions/` does not change.
- **Checked:** `check-smooth` measures in the three clips hands at ≥11 cm from the thighs and ankles at ≥12 cm; all of `npm run check` passes. In the browser, at the end of Capture, the robot walks straight, with arms at its sides and legs not crossing.
- The research on hands and fingers in live mode is in [`../research/2026-10-24-manos-y-dedos-en-vivo.md`](../research/2026-10-24-manos-y-dedos-en-vivo.md).

## Step 1 of the research: looser arms in live mode

All behind the retargeting `live` option (`createRetargeter(..., { live: true })`, used by `mimic`): the clips' `RobotMotion`s, which are the training references, do not change (`check-retarget` checks it).

- **Wrists:** they copy how the hand bends relative to the forearm (up-down and sideways), using the wrist, index and pinky points of the pose. The bend is measured on the person's forearm and applied on the robot's, so the difference between the two arms does not show up as a bent wrist.
  - First attempt, which also copied the hand twist (roll): it jumped between its limits (±113°) in jumping jacks, because index and pinky are ~5 cm apart and their depth is noisy. It was left at 0: the forearm twist comes from the shoulder.
  - In profile the hand is seen edge-on and its points are made up (the walk stayed bent ~45° the whole clip): the bend counts fully facing the camera and fades out toward profile (cos² of the heading).
  - Measured: walk in profile, wrists within 6° of straight (p95); jumping jacks facing the camera, they cover 74°, without jumps (36° between frames, p95, before the joint filter).
- **Shoulder:** the penalty on twist drops from 0.05 to 0.005 facing the camera and goes back to 0.05 in profile. "Goalpost" pose (elbows at shoulder height, forearms up): the robot gets within 4.8 cm instead of 7.7.
- **One filter less:** `pose.js` filtered again the points that `data/live` already filtered; in live mode it no longer does (`createPoseTracker({ smooth: false })`). The live tests in `check-smooth` stay at 33 ms of knee delay (the removed filter is not measured there: the clip already comes smoothed).
- **60 fps:** `data/live` asks for `frameRate: { ideal: 60 }`. A camera that does not have them gives what it can. Not tested with the real webcam.
- **Checked:** all of `npm run check` for `physics/` and `data/live` passes, with a new wrist test in `check-smooth`. In the browser, `mimic` with the jacks: the robot follows the arms and bends the wrists, without errors.

## Next

- Shipped to `main` with `scripts/ship.sh` without testing with a real webcam.

- Test with a real webcam and iPhone: the assumed field of view (65°) and a tilted camera may require adjusting the jump thresholds.
- Bring the jump to the recorded `PoseClip` and to the `RobotMotion`, coordinated with Pastor (it changes the training reference).
- Tell Pastor (`physics/`) and César (`web/src/screens/live.js`).
