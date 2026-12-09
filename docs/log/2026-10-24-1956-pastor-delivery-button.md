---
person: Pastor
branch: pastor/fisica
session: 3310e0cf-2178-48c1-82df-2369fafc667d
started: 2026-10-24 19:56
status: in progress
---

# A button from the landing to the delivery

## Goal

The landing's "Tridi Policy" chapter, which talks about the trained policy and the data, should lead to the page where they are shown (`#/entrega`).

## What was done

- Branch synced with `main` (rebase without conflicts).
- `web/src/screens/home.js` and `web/src/landing/landing.css` (César's and Juan's folder): button "Ver los datos entrenados →" ("See the trained data →") under the Policy chapter's note, with the "Empújalo" ("Push it") style (`btn btn-signal btn-small`) and `data-warm`, which preloads the delivery screen on mouse hover. On phone the note is hidden but the button stays.

## What worked

- In the browser: the button shows up in the Policy chapter on desktop and at 375 px (no horizontal scroll), and opens `#/entrega` with the Walk delivery. `vite build` passes.

## What did not work

- Nothing about the button. The console shows CORS errors against a `trycloudflare.com` tunnel that the video server's gist still publishes and that no longer responds: that is the video server, not this change.

## Next

- Tell César and Juan about the button on the landing.
- Pending from the previous session: the server deployment on Render (`data/Dockerfile` and `.dockerignore` not committed, not tested).

## Part 2: the button also in the Train box

- Pastor was looking for the button in Simulations, not on the landing (he saw it in a screenshot). `web/src/training.js` (César's): "Ver los datos entrenados →" in the "Entrenar al robot con este movimiento" ("Train the robot with this motion") box, under the train button, visible even when the server is off. It opens `#/entrega` (the Walk delivery). The landing button stays.
- Tested locally with a test camera clip: it shows up in the box and opens the delivery. `vite build` passes.

## Part 3: the skeleton over the person in the landing video

- **What happened:** Pastor noticed that in the landing's Capture there is no tracking over the person in the video. There never was: since `2c67918` (Juan) the landing shows the video and, separately, the 3D skeleton. The drawing over the video was added by César in Simulations (`114b22e`) and in the Upload example (`59d8b8b`); in Simulations it still works.
- **`web/src/video-overlay.js`** (César's): the drawing is split out into `createPoseDrawing(video, canvas, { fit })`, which draws the nearest frame from the poses file with the video's fit (`contain` or `cover`). `createVideoOverlay` (Simulations, Upload) uses it the same as before.
- **Landing** (`screens/home.js`, `landing/landing.css`, Juan's and César's): a canvas over the Capture video draws `caminar.pose2d.json` with `cover`, on the same clock that already moves the video, 3D skeleton and robot (`walk.t`), so it also goes backward when scrolling up.

### What worked

- In the browser: desktop and 375 px, the skeleton sits on the body; when scrolling up the video goes backward and the drawing changes with it; Simulations still draws over its video. No new errors in the console. `vite build` passes.

### Next

- Tell Juan and César (the landing and `video-overlay.js` are theirs).

## Part 4: the submission files up to date

- `platanus-hack-project.jsonc` and `project-description.md` (Pastor's request) had been filled in since Friday 22:52 (validation passed), but with the first day's idea ("un robot simulado que aprende a moverse solo" / "a simulated robot that learns to move on its own"). Now they describe the current product with the landing's words ("Robots que aprenden de un video" / "Robots that learn from a video"): capture → 3D skeleton → G1 in MuJoCo → practice with physics → the policy (ONNX) and the data tested in 4 worlds; what can be tried on the web; and where we are, with measured figures (standing 20 s and 3.6 of 4 pushes of 250 N with 60 M steps; the walk lasts 3.5 s of 11.8 s) and what comes next as a plan.
- Checked against what is true today: imitation trained without pushes, and the phone camera and training go through the video server; the sentences say so. `scripts/check-submission.sh` passes and the `.jsonc` is valid JSON without comments.
- Heads up: the "Qué es verdad hoy y qué es plan" ("What is true today and what is plan") table in `docs/pitch/pitch-producto.md` is out of date (it says imitation does not learn and that the web does not use the queue); it is Ale's.
- **Second pass (Pastor's request):** `project-description.md` becomes the team's text (Capture, Gym, Policy; the problem; how we built it; where we are; try it), with 5 sentences corrected against the repo: 60 M steps without the "73 minutes" (those were from the 40 M version); the four environments are the test, not the training; "listo para un robot real" ("ready for a real robot") becomes "en ONNX; probarlo en un G1 real es lo que sigue" ("in ONNX; testing it on a real G1 is what comes next"); "aguanta la mayoría de los empujones de 250 N" ("withstands most of the 250 N pushes") (3.6 of 4); "Ver el laboratorio" ("See the lab") becomes "Ver la entrega" ("See the delivery") (the home page no longer links to Simulations). The short sentence in the `.jsonc`: "Convertimos un video común en data para robots humanoides." ("We turn an ordinary video into data for humanoid robots.")
