---
person: Juan
branch: juan/data
session: 5e198b2a-2bb0-49ce-aa61-97684d182e76
started: 2026-10-24 00:10
status: closed
---

# Integrating data/ with physics/ and web/

## Goal

Bring up the four pieces (video server with tunnel, `data/live`, `physics/`, `web/`), run the real clips end to end and see what is missing for them to work together.

## What was done

- `data/serve.sh` with the tunnel; upload of the runner video through the tunnel with the `uploadVideo`/`watchJob` client from Node.
- `physics/`: `npm run check` and, in the browser, the two clips from `data/clips/` passed frame by frame through `window.tridi.mimic`.
- `web/`: build, and in the browser César's new gallery (`eae933b`) with the two real clips.
- `data/live`: a video as the camera (`stream`), record 8 s and build the `PoseClip`.
- **Fix in `data/`:** outliers of the camera fit in the hip trajectory (`lift.py` and `data/live/src/poseclip.js`), and `correr-perfil` regenerated.

## What worked

- **Server + tunnel:** `/health` in 0.6 s, the CORS preflight from `tridi-alpha.vercel.app` responds correctly, a 3.2 MB upload in 1.2 s and the clip ready in 25 s, all through the tunnel.
- **physics:** `npm run check` passes (walking: 356/356 frames, 3.2 cm median error, 90° heading). In the browser: walking 356/356 frames at 2.2 ms each; running 89/92 frames with 2.0 cm.
- **Axes:** they match. Pastor's retargeting uses only directions, so the clip's translation does not bother it (same result with the hips centered or not). The conversion is contract `(x, y, z)` → robot `(z, x, y)`. Today it lives only in `physics/scripts/check-retarget.mjs`.
- **MediaPipe is not duplicated:** Pastor's Camera button imports `createLiveCapture` from `tridi-live` (`physics/src/main.js`, `startCamera`). The only repeated part is the axis step: MediaPipe → contract in `poseclip.js`, MediaPipe → robot in `physics/src/pose.js` and contract → MediaPipe in Pastor's check.
- **web:** the gallery shows Walk (11.9 s), Run (3.8 s) and the synthetic march; the skeleton runs with the fixed clip. The G1 shows next to it, but standing and not connected to the clip.
- **data/live:** 30 to 31 fps, 228/228 visible poses and a 240-frame clip at 30 fps.

## What did not work

- **The running clip was wrong:** in the first frame the runner enters cut off by the edge and the camera fit placed her 5 m farther away. Since on each axis the estimate that moves the most wins, that frame dragged the whole clip 6 m toward the camera, with a 28 m/s jump. Now a fit that ends up more than 1.5 m from the median of its half second is replaced by an interpolation. Result: the peak drops from 27.8 to 9.5 m/s and the average from 3.6 to 2.6 m/s. Walking comes out identical. The `data/live` check covers the case and fails without the fix.
- In running, the estimate from the feet gives the opposite direction (−4 m versus +12 m from the camera): when running in profile, choosing the planted foot fails. For now the camera wins, which is the right one. It is noted.
- **Live, the speed comes out 50% higher** than offline with the same video: 1.14 versus 0.74 m/s over the same 8 s (`full` versus `heavy` model). Still needs review.
- Live, the runner is not seen: she is 26 px wide and there is no YOLO crop, so it gives 0 frames. For the booth webcam it does not matter.
- **Nobody uses the trajectory yet:** with `mimic` the G1 pelvis stays at (0, 0). `loadClip`/`playClip` do not exist either.
- The server does not serve the preloaded clips (`GET /clips/clip_2026-10-23_…` returns 404). It is not needed: the web bundles them from `data/clips/`.
- The web does not read `?api=` yet, so the `serve.sh` link opens the web without a server (César's W5).
- The browser pane was not visible to the user, but `document.hidden` returned `false` and the fps were real (30).

## Decisions

- Frames with an outlier camera fit stay in the clip (their pose is fine); only their camera position is ignored.

## Next

- **Pastor:** `playClip(clip)` in `createSimView` (`physics/src/index.js`), which plays a `PoseClip` at its fps with the pelvis trajectory (`qpos[0] = caderas.z`, `qpos[1] = caderas.x`) and `mirror: false`; move the axis conversion from `check-retarget.mjs` to `src/`; clip heading taken from the displacement; decide between Render and the Mac for the server (today it runs on the Mac with a tunnel).
- **César:** in `stage.js` → `showClip`, call `robot.playClip(clip)` when it exists (meanwhile, `robot.mimic` frame by frame); W4 with `createLiveCapture` + `view.mimic` as in `physics/src/main.js`, adding `tridi-live` and the MediaPipe alias in `web/vite.config.js`; W5 with `resolveApiUrl`/`checkApi` at startup.
- **Juan:** check why the live speed comes out 50% higher; improve choosing the planted foot when running.
