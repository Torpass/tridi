---
person: Juan
branch: juan/data
session: 32e0dcb2-9db9-43bc-8c85-e727bde56451
started: 2026-10-23 23:00
status: in progress
---

# data/: video → PoseClip, live camera and video server

## Goal

CLI `python -m data.extract <video|zip> [--click x,y]` that follows one subject among several people and outputs their `PoseClip` (JSON + `.npz`) per the contract, plus 2 or 3 preloaded clips.

## What was done

- Python project with uv in `data/` (Python 3.12: torch has no wheels for Homebrew's 3.15).
- `track.py`: YOLO11s-pose + ByteTrack, size × center × time score, `--click`, id stitching after occlusion.
- `lift.py`: MediaPipe Pose Landmarker heavy on a square crop; check against the YOLO points; filter for "flipped" frames; hip trajectory; normalization to the contract.
- `extract.py`: CLI, `.zip` processed video by video with progress and a summary; `overlay.py` draws the subject over the video.
- Preloaded in `data/clips/`: `caminar-perfil` (100% valid, 0.71 m/s) and `correr-perfil` (97%, 3.6 m/s). Usage and limits in [`../../data/README.md`](../../data/README.md).

## What worked

- Video of 5 students seen from behind (Mixkit 4519): the 5 ByteTrack ids last all 603 frames without changes; automatic mode picks the one in the center; `--click 180,450` follows the one in the green dress. Checked with the overlay.
- `.zip` with a video cut to 50 KB, a `.txt` and two good videos: 2 clips, 1 failure with a clear message, and the batch continues.
- Side-view walk with people in the background: 100% valid frames, the people in the background do not interfere.

## What did not work

- Comparing MediaPipe with YOLO as is rejected 65% of the frames of people seen from behind: one of the two models swaps left and right. Now the mirrored match also counts, and a separate filter removes frames where the body faces the opposite way from its neighbors (±0.5 s).
- People seen from behind with their feet out of frame: ~50% valid. Discarding them is correct (without legs they are useless for the robot).
- Trajectory only from fitting to the camera: with a camera that follows the person, forward motion comes out as 0. Only from the feet: from the front it comes out as 0 (MediaPipe barely sees the depth of the feet). They are combined per axis, keeping the one that moves the most. Even so, running toward the camera with a following camera still gives ≈ 0: **you have to record from the side**.
- MediaPipe's IMAGE mode (detecting on every frame instead of tracking) did not improve the from-behind case: 45% vs 44%. VIDEO stayed, since it is smoother.

## Decisions

- `.npz` carries extras on top of the contract (`valid`, `frame_index`, `joints2d`, `boxes`): they do not change the contract, they only add to it.
- Bad frames are interpolated and get visibility 0 in the JSON, instead of cutting the clip.
- For our own clips (good preloaded ones and the demo): record from the side, fixed or panning camera, whole body in frame. César: worth saying this in the upload UI.

## Phase 2: live camera (`data/live/`)

- Deploy: Pastor already had the mirror `torpass/tridi`. Juan asked for his own: [`juanevillam/tridi-data`](https://github.com/juanevillam/tridi-data), with `main` copied. Nothing is deployed from there for now; the video server will run on Juan's Mac with a tunnel. The `pre-push` hook blocks any push to `main`, also to the mirror: `ALLOW_MAIN_PUSH=1` is used (noted in `data/README.md`).
- `data/live/`: JS package like `physics/` (Vite, no framework). `createLiveCapture(video, opts)` for César, `buildPoseClip` (same steps as `lift.py`, resampled to 30 fps), `drawSkeleton`, demo page and `npm run check`.
- Worked: `npm run check` (synthetic person at 1.2 m/s → 1.18 m/s, the mirrored frame is discarded). In the browser, with a video as the camera: 30 fps with the `full` model, 100% valid, 1.0 m/s walking. With the same landmarks, JS gives 0.77 m/s and Python 0.71: parity.
- Did not work at first: 0.10 m/s in the browser. Cause: jumping to another point in the video cut the stream (10 samples in 5 s), and integration by the planted foot loses steps when there are gaps. Also, a hidden browser pane pauses `requestAnimationFrame`. `fps()` was added and the demo warns below 20 fps.
- Limit: live mode has no tracker; with several people MediaPipe picks any of them (in the group test, the one on the right).

## Video server (`data/server.py`)

- API first in the contract (two contract commits shipped before the code): chunked upload, `GET /jobs/{id}` with stages `tracking` and `pose3d`, first frame with people and picking another one with a click, `GET /clips/{id}.json`.
- FastAPI with a single queued worker (YOLO and MediaPipe already take the GPU). When another person is picked, the tracking is reused: only the 3D pose is redone (38 s instead of ~60 s).
- `data/serve.sh`: server + Cloudflare quick tunnel. Tested from the internet: `/health`, CORS preflight from `tridi-alpha.vercel.app` and an error in Spanish. It was shut down after testing.
- `data/check_server.py`: end-to-end test with the real models, `.zip` with 2 good videos, a broken one and a `.txt`, a resent chunk, errors 400/404/409/413/415/416/422 and a subject change. It passes.
- JS client `data/live/src/upload.js` tested in Node against the local server.
- Fixed: the running video has nobody in frame 0, so there was no one to click. Now the pick happens on the first frame with people (`first_frame`), also in the CLI.
- The pipeline's error messages were switched to Spanish, because the web shows them as is.
- Note: Pastor's deploy decision says "server on Render"; Juan chose his Mac with a tunnel because of the GPU. The code works for both. The fixed URL stays as an open question.

## Server URL in the web

- Juan decided: the web reads the URL from `?api=` and Juan starts `data/serve.sh` before the demo. `resolveApiUrl` and `checkApi` in `data/live/src/api.js`; `serve.sh` prints and copies `https://tridi-alpha.vercel.app/?api=<tunnel>`.
- Tested in the browser with a real tunnel: the link provides the URL, it is remembered on reload without the parameter, `checkApi` returns `true` through the tunnel (CORS ok) and `false` with a server that does not exist; `?api=javascript:…` is ignored. Everything shut down afterwards.
- `web/` was not touched: it is César's; the call goes in his W5.

## Deploy mirror after Ale's ship

- Ale's ship (`0d1ba20`) merged fine, but `scripts/mirror.sh` failed: it only pushed over SSH, and Ale's SSH key is not registered on GitHub (her `origin` is HTTPS with `gh`). Her invitation to `Torpass/tridi` was already accepted.
- The mirror was already up to date: Juan's following ships resynced it (`Torpass/tridi` = `main` = `7ab3cbf`).
- Fix in `scripts/mirror.sh` (Pastor's, separate commit): if SSH fails, it pushes over HTTPS authenticating with `gh auth git-credential`, without configuring anything. Tested: SSH still works on Juan's Mac; the HTTPS path authenticates with `gh`. Broken SSH could not be tested end to end on this Mac because here `origin` is also SSH.
- Ale: run `scripts/ship.sh` from her branch to bring in her pending session log (`1f692c4`).

## Research on the other teams (Ale)

- Juan asked for a prompt so Ale studies the 24 public repos from Caracas (`platanus-hack-26-ve-team-N`), focused on Three-Dimensional, and saves it in `platanus-ideas`.
- So the research reaches everyone without a manual `pull`, `scripts/sync-main.sh` now also fast-forwards `../platanus-ideas` on every prompt (only if it is on `main` and has no local changes). Tested: it brings in the new commit and announces it; with nothing new it says nothing.
- Mistake during the test: a `reset --hard` in `platanus-ideas` undid an uncommitted deletion of `campo/` that was on Juan's Mac. Nothing was lost (everything is in git); Juan confirmed the deletion was not on purpose, so `campo/` stays as it is.

## Messages to the team Discord

- Automating them was tried (`scripts/discord.py` with a webhook), but webhooks cannot be created in `#team-26-interno`: the server belongs to Platanus. Juan decided to send them by hand; the script was deleted.

## Corporate brand

- Juan decided (non-negotiable): the web is a product for humanoid robot companies, professional and sober, with its own style and no third-party logos. Decision in `docs/decisiones/2026-10-24-marca-b2b-robotica.md`, guide in `docs/brand.md` (audience, message, visual principles, 8 landing sections, 10 references to vote on) and task M9 in `web/TAREAS.md`.

## Next

- Pastor: test the retargeting with `data/clips/*.npz`.
- Record Pastor/César walking and running from the side with a phone (known focal length) for our own preloaded clips.
- César: integrate `createLiveCapture` in W4 (see `data/live/README.md`).
- César: W5/W6 with `uploadVideo` and `watchJob` (`data/live/README.md`).
- César: `resolveApiUrl`/`checkApi` when the web starts; if there is no server, gallery only.
- Juan: test the `data/live` demo with the real webcam; before the demo, `data/serve.sh`.
- Shipped to `main` as `14045b3`. Pastor's G1 came in on the rebase; his question about the pelvis translation was answered in [`../preguntas-abiertas.md`](../preguntas-abiertas.md): it already comes in the `PoseClip`. Heads up Pastor: the contract uses y up, MuJoCo z up.
