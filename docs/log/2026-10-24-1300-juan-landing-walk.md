---
person: Juan
branch: juan/landing-walk
session: 87e08cde-fa1c-59df-9e3a-90efaf486e34
started: 2026-10-24 13:00
status: closed
---

# `stand-v7d` shipped as it came out, and Capture's walk without sliding

Cloud session (no access to the Mac and no push permission to the organization's repo: what is done here reaches `main` by applying the branch on the Mac, see "Next").

## Goal

1. Find out how `stand-v7d` turned out and ship it as `g1-stand` however it turned out (Juan's request).
2. On the landing, Capture section: the orange mannequin does not let you see that it moves forward, and the robot walks oddly.
3. Decide what to do when the robot falls (teach it to get up?).

## What was done

- **`stand-v7d`** (12 M steps from `v7b` @ 8 M, `turn=0,3 feet=0,25 planted=0,1 rate=0,02 calm_s=2`, pushes 50–300 N every 4–8 s), evaluated on the Mac with `training.evaluate`. No checkpoint passed the cut (turning < 5°/s, drifts < 0.15 m, 4 of 4). Juan wanted it anyway: `step_12001280` exported as `g1-stand` and shipped by hand from the Mac in `6b9bb38` (together with `g1-stand-quiet`, v7b @ 8 M, as an extra level on the web).
- **Capture's walk, measured in Node** (`physics/scripts`, `smoothForDisplay` + G1 kinematics): the foot carrying the weight slid backward at 0.35 m/s (median; p95 1.30), because the pelvis path scaled to the legs (7.5 m) is shorter than the robot's stride (9.8 m). Like a treadmill: that is "walks oddly".
- **`plantFeet`** (`physics/src/motion.js`, an option of `smoothForDisplay` and `view.playClip(motion, { plantFeet: true })`): rebuilds the horizontal path from the lowest foot (what moves relative to the pelvis is the pelvis moving in reverse, like `data/lift.py` with the person) and smooths it over 0.2 s. Optional: only for walking. `check-smooth.mjs` requires it (< 0.2 m/s). `physics/README.md` describes it. **Pastor's folder, separate commit: tell him.**
- **Landing** (`web/src/screens/home.js`): Capture's walk plays with `plantFeet`.
- **Skeleton** (`web/src/skeleton.js`, César's folder, separate commit): the camera follows the hips, so the walk only shows in the floor sliding, and with the theme colors the grid was not visible in the landing's small frame. A lighter grid (only in the skeleton) and an orange ribbon on the floor with the hips' path up to the current frame.

## What worked

| On-screen walk | Planted foot, median | p95 | Path | Horizontal pelvis acceleration (p95) |
| --- | --- | --- | --- | --- |
| Today (`smoothForDisplay`) | 0.35 m/s | 1.30 | 7.5 m | 7.1 m/s² |
| `plantFeet`, smoothed 0.1 s | 0.04 | 0.20 | 9.9 | 15.4 |
| **`plantFeet`, smoothed 0.2 s** | **0.13** | **0.48** | **9.8** | **9.1** |
| `plantFeet`, smoothed 0.3 s | 0.18 | 0.64 | 9.8 | 6.8 |

- `npm run check` in `physics/` passes fully with the new check. The pelvis height stays at 3.2 m/s².
- Capture photographed in headless Chromium (Playwright, SwiftShader): the robot moves along the street with the foot planted and the mannequin leaves its ribbon.

## What did not work

- `plantFeet` for all clips: in the run the lowest foot is in the air during flight (the path went from 8.8 m to 0.5 m) and in the *jumping jacks* the feet opening would rock the pelvis. That is why it is optional and the landing asks for it only for the walk.
- From this cloud session it is not possible to push: Claude's GitHub app is not installed in the `platanus-hack` organization (nor in Juan's account). The `juan/landing-walk` branch was committed in the container; it is taken to the Mac as a patch (suggested task in the app).

## Decisions

- **`g1-stand` is `stand-v7d` @ 12 M** even though it holds 3 of 4 (front 1.0, left 1.0, back 0.6, right 0.4): Juan prefers the still, smooth stance (1.7°/s, 0.17 m, action 0.018) to v2's pirouette (55°/s). With the web button, which pushes in a random direction, it falls ~1 in 4 times. `step_6000000` gave 3.6 of 4 in case someone wants to switch.
- **Do not train it to get up.** A G1 *get-up* is a separate training with a curriculum (days of GPU in the papers), with no margin before Sunday and with a risk of not working out. When it falls: the policy stops deciding and the motors hold the pose it fell in (`physics/src/policy.js`); Gym lifts it at 1.6 s. Proposal: that on falling it holds a tidy pose (the standing one, with the legs straight) instead of the pose it landed in, so it does not look like it has "broken" joints, and say it in the pitch as a plan.

## Next

- **Juan, on the Mac:** apply the branch (suggested task: patch + `scripts/ship.sh`), tell Pastor (`physics/`) and César (`skeleton.js`).
- The final Gym stage (`home.js` `GYM_STAGES`), the label in `web/src/policies.js`, the table in `training/README.md` and the pitch's "what is true today" table still say that `g1-stand` has 40 M steps and holds 4 of 4; the hero's notice on falling says "1 in 15" and with v7d it is ~1 in 4 (in headless Chromium: 12 falls in 40 pushes in a row).
- The fall test in headless Chromium did not manage to photograph the robot on the floor (the camera loses it on the fall and the capture takes longer than the reset): the "broken" pose is still unmeasured; check it on the Mac.
- Phone camera via QR for live capture (Juan's request, optional): separate suggested task.
- If wanted, `plantFeet` also in Simulations (`web/src/stage.js`) for the clips that walk.
