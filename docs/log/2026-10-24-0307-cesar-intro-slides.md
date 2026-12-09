---
person: César
branch: cesar/web
session: 2128dcdb-7eee-42c2-b4a0-ada7657dbaa2
started: 2026-10-24 03:07
status: in progress
---

# Two-slide intro, WEB-1 and worlds (SIM-3)

## Goal

Remove the corporate presentation (M9), go back to the earlier light style and open the web with two slides: one that explains Tridi with an animated intro and another to choose how to use it. Reference: the `Tridi Design System` built with Claude (local zip, outside the repo), especially `ui_kits/website/Intro.html`.

## What was done

- Restored from `0304266` (before the brand): `web/src/style.css`, `dots/robot.js` (the robot's face), `skeleton.js` (light colors), and the headers of `live.js`, `upload.js`, `offline.js` and `simulations.js`. Quicksand and Nunito come back; Geist and Geist Mono go away.
- `dots/stage.js`: the dot background and the face (`placeFace`) come back; the fixed `morph` used by the loading screen stays; new `addScene` to draw custom scenes on the same canvas.
- `dots/figure.js` (new): a walking dot person, with a scan band and a dot floor, adapted from the reference's `Intro.html` to the light palette. It assembles from a cloud in 1.8 s and scatters on scroll.
- `screens/home.js`: two slides with scroll-snap. Slide 1: what Tridi is, the problem, the three steps and the figure with live labels (head, wrist, knee). Slide 2: the three cards from before, which rise when they appear.
- Loading screen and robot texts back in the light tone ("Waking up Tridi…", "Hi!").
- Decision: [`../decisiones/2026-10-24-web-intro-dos-slides-estilo-claro.md`](../decisiones/2026-10-24-web-intro-dos-slides-estilo-claro.md). Plan: M10 in `web/TAREAS.md`.
- Second pass (César already talked with Juan): less text and better use of space. Slide 1 is now the title, one sentence, the Video → 3D Motion → Robot flow and the buttons; the figure takes 7 of 12 columns. Slide 2 is now the title and the cards, with short texts.
- The figure no longer walks: it goes through dancing, boxing, guitar and sewing, activities that stretch a robot's mobility. A skeleton with parameters (`rig` in `dots/figure.js`: torso turn and tilt, arm and leg angles, head) puts the lowest foot on the floor, so bent knees crouch and horizontal thighs sit. The guitar is dots that come out of the torso when it plays. A row under the figure marks the activity and lets you jump to another one.
- Third pass: the loading screen lost the dot animation (it made it slow) and is now name, bar and status, with a minimum of 0.9 s. On slide 1, the real G1 replaces the dot figure: it goes on its own through the preloaded motions that have a saved `RobotMotion` (walk and run, 9 s each; `hasSavedMotion` in `web/src/motions.js`), and after a push the label says "recovers on its own" and after 4 s it returns to the motion. César did not want buttons to choose the motion. Texts taken from the team's pitch. `dots/figure.js` and `addScene`, no longer used, were deleted.
- Fourth pass, with what Pastor and Juan collected: the product pitch (`docs/pitch/pitch-producto.md`, `8078d4c`) and the technical plan (`docs/plan-producto.md`). Slide 1 opens with "AI learned to talk by reading the internet. Physical AI has no internet of motion" and says "Turns video into training data for robots". Under the robot, three measured figures (4 of 4 pushes of 250 N, 73 min, 265 KB network). The robot's label says "motion from a video", and slide 2 makes clear that the learned walk and the corrected data are still in development, according to the pitch's table of what is true today. The Upload card says the video is deleted.
- `AGENTS.md` (separate commit, team file): describes the product with the new pitch and asks to check the table of what is true today before writing texts.
- WEB-1 (product plan): the Live camera records from the moment it is turned on, with a counter up to 30 s, "Stop and save" and saving when it is turned off or you leave. The clip goes to the gallery as "Your camera · hh:mm" and opens in Simulations, where the robot repeats it (motion computed in the browser). The result has its own block, because the status line is rewritten every second. Sending it to the server is still missing (`POST /clips`, SRV-1).
- SIM-3 (worlds), in Pastor's folder with its own commits: `physics/worlds/` (flat, stones, slippery, wind) with the "Worlds" format of the contract that Pastor proposed (`9d2bab0`); `sim.applyWorld` (friction on the contact pairs with the floor, masses and inertias with `mj_setConst`, `kp`/`kv` and torque limits, wind as a drag force on the torso: 10 m/s ≈ 30 N); generated stones scene (`npm run make-stones-scene`: height map of 161×161 cells of 5 cm, stones up to 3 cm, fixed seed) that the viewer now draws; `view.setWorld` in `index.js` (with another scene it reloads the model and the policy); `check-worlds` inside `npm run check`. On the web, a "World" selector in Simulations.
- Status at the close of this part (10/24, ~05:30): the Python world reader for `training/` was handed to Juan (with ENT-3). Juan redid the landing in `web/` (dark cinematic, the real G1 as the camera, GSAP and Lenis; his [brand decision](../decisiones/2026-10-24-marca-instrumento-de-laboratorio.md)), so the two slides of this session were replaced and their decision marked as such. In the rebase he kept the WEB-1 recording styles and phrases from César's intro. SIM-1 and SIM-2 (Pastor) and SRV-1, SRV-2 and SRV-3 (Juan) also came in: WEB-2 and WEB-3 are no longer blocked, and the contract accepted the SIM-3 worlds format.
- Tweaks to Juan's landing, requested by César: the floor is a street (`web/src/landing/street.js`, texture drawn in code: sidewalk with 1 m slabs, curb, asphalt with a dashed line, another sidewalk; the sidewalk runs along the walk, which goes toward −z in three.js) and the grid hides while the landing has the robot; a fixed veil (`.film-wash`, `updateWash` in `home.js`) replaces the veils of each section, which left a straight line at the end of each one; Capture went from 420svh to 200svh, with video, skeleton and robot at once and a single text; Gym went from 460svh and five levels on continuous scroll to 300svh and three stages with their measured figures, and the curve is drawn up to the stage on screen. On phones, Gym shows only the active stage, at the bottom.
- "Where we are" at the end of the landing: the three-row list became a progress line with three milestones (done, in progress, what comes next), each with a data point. The "Training" one comes from the steps in `training/policies/g1-walk.json` (10 M today), so the page follows the training on its own; that file does not have `followed_s` yet, which is why it says "does not walk on its own yet" instead of how many seconds it follows.
- Gym without a scroll transition (César's request: it still felt odd): the section is one screen tall and the stages have their own clock (5, 7 and 9 s, looping; each visit starts untrained) or are chosen with a click. The "Try" cards at the end became real cards: their own SVG icon, detail, button and mouse reaction.
- Gym, the steps ("the steps thing does not read clearly"): the three-row list became a gauge: a big number of steps that animates between stages, an axis from 0 to 40 M with the stops at their real position (0, 25 % and 100 %) and the bar up to the current one, detail only for the current stage, and the explanation of what a step is with figures from `training/README.md` (50 decisions per second, 64 robots in parallel; 40 M steps ≈ 222 hours of practice). The Gym text starts below the top bar and the curve got smaller, because the block no longer fit centered.
- Simulations: controls redone in two groups (Playback and Conditions) because they overlapped and overflowed on phones (550 px wide on a 390 screen); condition sliders (grip 0.2–1.2, wind 0–20 m/s, weight and motors ±20 %) on top of `view.setConditions`, which was added to `physics/` in its own commit and survives a change of place. Next: 3D models for the SIM-6 places (pending authorization to download the packs).
- Visual environments (with César's permission to download): three Kenney packs (Furniture Kit, Survival Kit, City Kit Roads; CC0, 9.6 MB in total) and only 12 models copied to the repo (256 KB, with their `License.txt` and `web/public/models/README.md`). `web/src/props.js` puts them on the objects of the places, scaled to the physics box or cylinder (what you see is what collides), and draws a floor per place. The landing street moved to `dressFloor`, reusable, and on the sidewalk its curb matches the physics curb. Poly Haven was not needed: the floors are drawn in code and add no downloads.
- "When it falls it starts shaking and breakdancing": training ends each attempt on a fall, so the network never saw the ground and its outputs there are noise. Measured in Node: `g1-stand` knocked down with 600 N moved its joints at ~55 rad/s on the ground. Fix in `physics/src/policy.js` (Pastor's folder, own commit): once fallen, the network stops deciding and the motors hold the pose it ended in; it decides again if it clearly gets up (pelvis above 0.6 m) or after a reset. It stays at 0.02–0.03 rad/s, and `check-policy` tests it.
- Nicer landing environment (requested for Gym): instead of a whole repo, pieces that three.js already ships (procedural `Sky` and `PMREMGenerator` so the robot reflects that sky) plus 11 buildings from the Kenney City Kit Commercial (CC0, 1.4 MB copied from a 4 MB zip). The fronts are 21 m from the robot, farther than any shot (6.5 m at most), and a haze from 6 to 38 m leaves them as silhouettes. At first the haze was softer than the viewer's (9–62 m versus 8–25 m) and the buildings looked bright and on top of the text.
- Simulations: (1) physics from the start: the cause was that the robot repeated the clip as a puppet (no physics) until a push; now the default mode is with physics (imitation if it exists, otherwise standing with its policy) and the puppet is left as "No physics". (2) Playback with SVG icons and a speed that cycles. (3) The person is shown in their original video with the orange skeleton on top: `joints2d` from the `data/` `.npz`, normalized to the original video (1280×720; the scale was checked by drawing the points on a frame), in `web/public/media/caminar.pose2d.json` (164 KB). Only Walk has a video in the repo; Run and the jumps keep the 3D skeleton.
- The landing: my unshipped changes (street furniture and terrains in Gym) clashed with Juan and Pastor's new landing; theirs was kept and mine are in `stash@{0}` (backup of the conflicting files in `/tmp/tridi-backup/`).
- Run and Synthetic gait repeat their motion again (César: "they used to work fine"): with physics they stayed standing because no policy learned them. Now physics applies only to clips with an imitation policy (today Walk); in the others the "With physics" button is disabled and the note explains it. The standing policy did not get worse: the team retrained it (`stand-v7d`, 12 M steps) and `check-policy` passes fully (20 s standing, 4 of 4 pushes of 250 N). What falls quickly is the walk with physics (`g1-walk` follows 3.5 s of 11.8).
- "It won't let me upload videos" with Pastor's server: the web queried the server only once on open (4 s timeout, in `data/live`), and if the first query through the tunnel took longer, the "Upload" card stayed gray and without a link. Now it retries (after 1.5 s and 4 s more, `web/src/api.js`), the card always leads to the section, and the upload screen without a server shows which one it tried and a "Retry" button. Tested with Pastor's tunnel (it gets to choosing a video) and with a server turned off (it explains and retries).
- Standardization with the landing (not shipped: César asked to keep it local until he says so): the app's palette moved from the light paper to the dark one of the landing and the delivery (`web/src/style.css`: background #0a0a09, light text, buttons with a thin border, uppercase titles, dark dropdowns, Push in orange). In Upload, the dot robot from the old design was replaced by the sample video with its orange skeleton. Panel borders use the line color instead of white.
- Black flashes when scrolling on phones (landing): the robot's canvas (`.film`, fixed with `inset: 0`) followed the visible height, which grows when the address bar hides on scroll down; the viewer's `ResizeObserver` called `setSize`, which clears the canvas, and the next draw arrived one frame late. Fix: `.film` is `100lvh` tall (the height with the bars hidden) and the viewer redraws immediately on resize (`physics/src/viewer.js`, own commit). It could not be reproduced in headless Chrome (the capture forces a new frame, also in production): it still needs to be confirmed on a phone.
- Landing on phones (César: "I drag my finger and nothing happens, it seems stuck"): the sections with scroll-pinned stretches (Gym 5 screens, Capture 2, Policy 2.6) are one screen tall at phone widths, and some fixed arrows go to the previous or next section; inside Gym, each tap moves one stage (on phones the stage no longer comes from scroll). The page went from 12.1 to 5.5 screens tall at 390 px.

- A single branded loader (`web/src/loader.js`): the Tridi logo spins like a coin inside a lime arc that goes around. It replaces the 3D cube in the robot panel, and is added to the landing load (`.boot`), the Delivery load (`.dl-boot`) and the "Loading…" notice between screens. CSS only, so it appears before WebGL; with reduced motion the logo stays still.
- The little dots are gone: `web/src/dots/` was deleted (the dot field behind the app screens, which no screen used anymore) along with the `<canvas id="scene">`. The background is now the fixed lime glow of `body::before`.

## What worked

- Captures with `puppeteer-core` and Chrome without GPU, at 1280×800 and 390×844: loading screen with the face, figure assembling, figure walking with labels, transition (the figure scatters and the cards rise) and slide 2. No horizontal overflow or console errors.
- Simulations with the light style and the robot repeating the clip; leaving the home screen removes the scroll-snap.
- `npm run build` passes.
- Places: kitchen, warehouse and sidewalk with their models and floors, with no errors or models that fail to load; when going back to Live the floor is the usual one.
- Controls: no overflow at 390 px; wind at 12 m/s shows 43 N; choosing Slippery floor sets grip to 0.35; `npm run check` in `physics/` passes fully (seven tests).
- Gym with the page still: the stages advance on their own and start over; clicking the third one shows it. Cards at 1280 and 375 px, no overflow.
- Landing at 1280×800 and 375×812: the street is visible under the robot in every shot, the move from Capture to Gym leaves no bands, the three stages change the robot's checkpoint and the curve, no console errors or overflow.
- SIM-3: `npm run check` in `physics/` passes fully (check, retarget, policy, worlds). Each world loads and its parameters reach MuJoCo. Today's policy (trained on flat ground) holds 10 s standing with the middle values of the four worlds; with 40 N of wind it fell at 3.5 s. In the browser: the selector changes the world, the stone terrain is visible, the robot resumes the clip, Push works in Wind, and when going back home the robot is on flat ground.
- WEB-1 with Chrome's fake camera (no person): it starts recording when turned on, the counter advances, Stop shows "Nobody was seen enough" with "Record another", and the second recording stops on its own at 0:30. **Not tested with a real person**: the path that saves the clip still needs to be checked with a webcam.
- Slide 1 robot, with Chrome without GPU: it starts walking, at 9 s it runs, the push changes the label to "recovers on its own" and then it resumes the motion. No overflow at 390 px.
- The four activities, in captures at 1280×800 and 390×844: the dance, the boxing guard, the guitar and the seated sewing are recognizable; the activity row marks the current one.

## What did not work

- Race when changing clips while the Walk imitation was loading: the policy arrived late and stayed set on Run. When it finishes loading, an imitation that is not for the current clip is replaced by the standing one.
- The 2D skeleton canvas stayed visible in clips without video: `.pane canvas` beat the rule that hid it, and the last frame was not cleared.

- The GLBs of the Survival Kit and the City Kit Roads read the texture `Textures/colormap.png` from outside: it had to be copied next to each one.
- The first sidewalk street had the physics curb crossing the slabs: the texture's curb was aligned with the edge of the physics curb.

- The first street texture came out almost white: the landing lights the robot strongly (a light on the camera and exposure 1.35) and it washed out the hero text. The tones were halved.
- On phones, the three stages and the curve covered the robot: there only the active stage is shown.

- The first version of the worlds used other names (`name`, wind in N, `push_newtons`); in the middle Pastor's contract proposal arrived with `title`, `wind_mps` and `push_n`, and it was aligned to it.
- To draw the stones, the row order of the height map had to be confirmed: with `mj_ray` on the tallest stone, row 0 is at −y.

- The failed-recording notice was shown in the status line and the per-second message overwrote it ("I can't see you…"): now it goes in its own block.

- The private repo `platanus-ideas` is not on this machine and does not show up with `gh`: the product material was taken from the public repo.

- If the automatic motion change landed right after a push, the robot resumed the clip before recovering: the push now pauses the alternation.

- The activity row broke into two lines (with `left: 50%` its width was limited to half) and covered the feet: `width: max-content` and the camera looks a bit lower.
- The guitar blended with the torso; now it comes out further forward and is bigger.

- On phones, slide 1 left the buttons off screen. It was compacted: the three steps in one row with only their name, and smaller texts.
- The old `.intro-text` and `.intro-grid` classes from the restored stylesheet gave the slide text a card style; the slide uses `.intro-copy` and the old ones were deleted (no file used them).

## Decisions

- From the pitch, only what the repo backs was put on the web: training pushes the robot (`PUSH_EVERY_S` in `training/env.py`), but there are no stones, wind, slippery floor or weight changes, so those do not appear.

- The slide 2 cards use the dot robots from before, not the scenes from the zip (César's choice).
- The return to the light style contradicts Juan's "non-negotiable" decision; it was recorded as César's decision linking to his, without editing it.

## Next

- César: the landing and the app screens with the new style (M12 in `web/TAREAS.md`), send the camera clip (`POST /clips`), WEB-2 and WEB-3.

- Pastor: review SIM-3 in `physics/` (it is his folder).
- Juan (ENT-3): the Python reader of `physics/worlds/` for `training/env.py`, applying the same as `sim.applyWorld` (same wind formula).

- César: test WEB-1 with a real webcam (save a clip and see it in Simulations). Send the clip to the server when Juan has `POST /clips` (SRV-1).

- Pastor: move the Vercel root to `web/`.

- César: look at the new loader on the phone and say whether it goes up to main.
