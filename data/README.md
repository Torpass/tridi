# data/: from video to `PoseClip`

Video (or a `.zip` of videos) → one subject is chosen and tracked → their 3D pose per frame → `PoseClip` as defined in [`../docs/contract.md`](../docs/contract.md). Owner: Juan.

The live camera (the same `PoseClip`, in the browser) is in [`live/`](live).

**Deploy:** the video server runs on Juan's Mac with a tunnel (`data/serve.sh`); there is no mirror of this repo.

## Usage

Requires [uv](https://docs.astral.sh/uv/) (`brew install uv`). The first run installs Python 3.12 and the dependencies, and downloads the models to `data/models/` (they are not versioned).

```bash
# From the repo root
uv run --project data python -m data.extract video.mp4                 # automatic subject
uv run --project data python -m data.extract video.mp4 --click 640,360 # the person at that point of the first frame
uv run --project data python -m data.extract videos.zip                # batch: one by one, a broken video does not bring down the batch
uv run --project data python -m data.overlay data/clips/<clip>.npz video.mp4  # draws the subject over the video
uv run --project data python -m data.extract video.mp4 --id clip_2026-10-23_caminar-perfil_01  # regenerates a preloaded clip with its same id
uv run --project data python -m data.jitter data/clips/*.json                  # how much each clip shakes
uv run --project data python -m data.check_scene                              # the scene geometry, without video
```

The output is `data/clips/<id>.json` (the `PoseClip`), `data/scenes/<id>.json` (the [place in the video](#video-scene)) and `<id>.npz` with the same data for training: `joints [F, 33, 4]`, `t [F]` and `meta` (the JSON without the frames). The `.npz` also carries `valid [F]` (detected frames, not interpolated), `frame_index`, `joints2d` and `boxes` (for the overlay and for drawing over the video on the web).

## Server for the web

The web uploads videos to the server ([`server.py`](server.py)), which processes them in a queue with the same code as the CLI and reports progress by stage. The API is in the [contract](../docs/contract.md#video-server-api-dataserverpy); the JS client for the web is `uploadVideo`, `watchJob` and `chooseSubject` from [`live/`](live/README.md).

```bash
data/serve.sh             # server on the Mac + tunnel (reuses the tunnel if it is still alive); publishes its URL so the web finds it on its own
data/serve.sh stop        # also shuts down the tunnel, and the web says the server is off
uv run --project data python -m data.server              # only the server, at http://127.0.0.1:8000
uv run --project data python -m data.check_server video1.mp4 video2.mp4  # end-to-end test
uv run --project data python -m data.check_training  # camera clips and training queue, with the real pipeline (~20 s)
uv run --project data python -m data.check_relay     # the phone as a camera: sessions, batches and long polling (seconds, no models)
```

- **Where it runs:** on Juan's Mac (MPS: ~40 s per 10 s video) with a Cloudflare quick tunnel (`brew install cloudflared`). The tunnel does not need an account, but **its URL changes every time it starts**: that is why `serve.sh` writes it to a [gist](https://gist.github.com/juanevillam/78eb7f16b9c2d8d21a9abfe6607a98da) (with `gh`) and the web reads it from there on its own, so `https://tridi-alpha.vercel.app` never changes. GitHub caches the gist for up to a minute, so **the tunnel outlives `serve.sh`**: Ctrl+C stops only the server, and the next run reuses the same tunnel and the same URL (`data/server_data/tunnel-<port>.*`), so the normal web finds it as soon as the server answers (~3 s). Only a new tunnel (after `data/serve.sh stop`, which also writes `null` to the gist, or a Mac restart) takes up to a minute to show up; `?api=<tunnel>` points to a different server. Before the demo: run `data/serve.sh` and open the normal web. The same code runs on Render (it reads `PORT`) if it is needed later, but without a GPU it is several times slower.
- **One video at a time:** the queue has a single worker, because YOLO and MediaPipe already use the whole GPU.
- **Limits because it is on the internet:** 60 MB per upload (`TRIDI_MAX_UPLOAD_MB`) and 30 s per video (`TRIDI_MAX_DURATION_S`), only video extensions or `.zip`, validated random ids, and CORS only for the deployed web and the development servers (`TRIDI_CORS_ORIGINS`).
- **Only the `PoseClip`s are kept:** the video is deleted on failure or cancel, and 10 minutes after finishing (the time to choose another person). Caps: 60 MB per upload and 30 s per video ([decision](../docs/decisiones/2026-10-24-servidor-de-video-en-la-mac.md)).
- **Jobs live in memory:** if the server restarts, the web loses the progress of what was queued. Clips stay in `data/server_data/clips/` (not versioned).
- **Camera clips and training:** `POST /clips` receives the camera's `PoseClip` (5 MB, 30 s and `valid_ratio` ≥ 0.8; the server gives it its own id). `POST /clips/{clip_id}/train` puts it in a **separate queue** from the video queue: one at a time and 3 waiting (`TRIDI_TRAIN_WAITING`). Each training runs as subprocesses `node physics/scripts/retarget-clip.mjs --out` → `training.ppo --task mimic --motion` (exports each checkpoint to ONNX when it is saved, every `TRIDI_TRAIN_EVERY` steps) → `training.rollout`, with logs in `server_data/train/<train_id>/`. Progress comes from `progress.csv` and from the exported `.json` files (`followed_s`). Results in `server_data/motions/`, `policies/` and `datasets/`, served by the `GET`s in the contract. `TRIDI_TRAIN_STEPS` (20 M by default, ~30 min on an M2) lowers the budget for testing.
- **The delivery:** at the end of the `data` stage, after the dataset, `training.deliver` builds the folder the customer takes in `server_data/deliveries/<clip_id>/` (log in `train/<train_id>/delivery.log`), with the latest policy, the finished dataset and the ladder of checkpoints from `policies/` exported by this training (`--since` with its start time, the same filter as the progress). If only the delivery fails, the training stays `done` with the reason in `error`: the policy and the dataset are already served, so the clip is not released to spend another ~30 min training it again. `GET /deliveries/{clip_id}/{name}` serves only the names in the [contract](../docs/contract.md#the-delivery-of-a-clip-proposed-by-juan-2026-10-24) (`delivery.json`, `replay.json`, `policy.onnx`, `policy.json`, `dataset.zip`, `motion.json`, `poseclip.json`, `scene.json`); any other name, or a clip without `delivery.json` (no delivery, or while it is being built), is `404`. The ones the panel does not read come out as a download.
- **The phone as a camera** ([`relay.py`](relay.py), [contract](../docs/contract.md#the-phone-as-a-camera-proposed-by-juan-2026-10-24)): `POST /live` opens a session (short random id); the phone sends its poses in 100 ms batches to `POST /live/{id}/poses` and the Mac asks for them with `GET /live/{id}/poses?since=&wait=` (*long polling* of up to 2 s). Everything in memory: only the last 5 s of frames per session, 20 sessions at most, and a session with no traffic for 3 minutes is forgotten. It stores nothing: neither video nor poses. The browser side is in [`live/`](live/README.md#the-phone-as-a-camera-live).
- **Preloaded deliveries:** in [`deliveries/`](deliveries), one folder per clip with the same format, to serve it as static files without the server (the web bundles it at build time: `web/src/screens/delivery.js`). Today it holds the walk (`clip_2026-10-23_caminar-perfil_01`, 2.4 MB); how it is regenerated is in [`training/`](../training/README.md#a-clips-delivery).

## How it works

| Step | File | What it does |
| --- | --- | --- |
| 1. Track everyone | [`track.py`](track.py) | YOLO11-pose + ByteTrack ([`bytetrack.yaml`](bytetrack.yaml)) gives a box, 17 points and an id per person in each frame. |
| 2. Choose the subject | [`track.py`](track.py) | Score = box height × closeness to the center × time on screen. With `--click`, the box that contains the point in the first frame. If ByteTrack changes the id after an occlusion, it is joined with the new track that appears nearby and with the same size. |
| 3. 3D | [`lift.py`](lift.py) | MediaPipe Pose Landmarker (heavy, world landmarks in meters) on a square crop of the subject. A frame counts only if MediaPipe matches YOLO's points (if not, it grabbed another person), the body is visible and it is not "flipped" compared to its neighbors. Bad frames are interpolated and get visibility 0. |
| 3b. Smoothing | [`smooth.py`](smooth.py) | Savitzky-Golay over time on the 33 points (see [Temporal smoothing](#temporal-smoothing)). |
| 4. Trajectory | [`lift.py`](lift.py) | MediaPipe gives the pose centered on the hips, with no displacement. It is rebuilt in two ways: the planted foot standing still on the ground, and fitting the 3D pose to the image. On each ground axis, the one that moved more wins (each one fails by seeing too little). At the end, a 0.6 s Savitzky-Golay. |

Every threshold has its reason in a comment next to it.

## Temporal smoothing

MediaPipe estimates each frame separately, so each point shakes a few centimeters from one frame to the next. On the robot it shows more: retargeting plants the lowest foot on the floor frame by frame, and ankle jitter becomes pelvis jitter. More points do not help (MediaPipe gives a fixed 33); what helps is filtering over time.

- **Video ([`smooth.py`](smooth.py), in [`lift.py`](lift.py)):** Savitzky-Golay, which fits a polynomial to each window instead of averaging it, so it keeps what is fast but real (the heel strike, the turn at the top of the step). The 33 points use a 0.4 s window and order 4. The hip trajectory uses 0.6 s and order 2, and replaces the 0.2 s moving average that was there before. The reason for each number is next to it.
- **Live camera ([`live/src/oneeuro.js`](live/src/oneeuro.js)):** live there are no future frames, so a causal filter is used, One Euro: a low-pass whose cutoff rises with the speed of each point. Slow motion stays still and fast motion follows with ~1 frame of delay (`minCutoff` 1.5 Hz, `beta` 1.0). `mimic`, the drawing and the recording see it; `createLiveCapture(video, { smooth: false })` turns it off. The trajectory of the recorded clip gets the same Savitzky-Golay as the video.
- **Measuring it:** `uv run --project data python -m data.jitter data/clips/<clip>.json` gives the frame-to-frame velocity and acceleration (p50/p95) of hips, knees, ankles and pelvis, plus three things the filter must not change: how much the planted foot slides, how much the feet lift, and how far the body moves forward.

Before → after on the preloaded clips (p95 acceleration in m/s², from the `PoseClip`; robot pelvis from the `RobotMotion` that comes out of `physics/scripts/retarget-clip.mjs`, without touching `physics/motions/`):

| Clip | Ankles | Knees | Hips | Robot pelvis, height: max | Robot leg angles: p95 acceleration | `valid_ratio` |
| --- | --- | --- | --- | --- | --- | --- |
| `caminar-perfil` | 177 → 55 | 109 → 30 | 63 → 14 | 2.41 → 1.10 m/s | 161 → 93 rad/s² | 1.000 → 1.000 |
| `correr-perfil` | 383 → 108 | 176 → 62 | 107 → 59 | 2.96 → 1.45 m/s | 388 → 159 rad/s² | 0.967 → 0.967 |
| `jumping-jacks-nasm` | 52 → 21 | 37 → 15 | 18 → 12 | 0.47 → 0.43 m/s | 40 → 23 rad/s² | 1.000 → 1.000 |

What was not supposed to change: the robot's knee range stays the same (walk 1.40 → 1.38 rad, run 1.65 → 1.75, jumping jacks 0.44 → 0.44). The planted foot slides less (walk 1.09 → 0.87 m/s, run 3.43 → 3.18). The walk moves forward 9.0 m instead of 8.4: with less noisy feet, the foot trajectory now wins over the camera one (0.76 m/s).

- **On the live camera**, with the Mixkit 4855 walk as the camera in the browser (`full` model, 30 fps), knee and ankle acceleration drops from p95 84 to 43 and from p50 30 to 13 m/s². On the detections of the three clips, One Euro keeps 94% of the ankles' travel in the walk (90% of the offline one in the run).
- **How the values were chosen:** MediaPipe's detections of the three videos were saved and windows and orders were swept against these metrics. With 0.3 s and order 3 on the points the same is removed, but the run loses more foot height. A trajectory with 0.8 s lets the planted foot slide, and the 0.2 s average (what was there before) leaves ~5 times more horizontal acceleration on the pelvis.

## Video scene

So the simulation recreates the place (a kitchen, an office), [`scene.py`](scene.py) looks at the clip's first frame and places on the floor the objects that matter for a robot. The format is in the [contract](../docs/contract.md#scenes-places-with-furniture-2026-10-24), in the same format as the hand-made scenes in `physics/scenes/`.

- **What it detects:** YOLO11m (COCO) with confidence ≥ 0.35: chair, sofa, bed, table, toilet, fridge, oven, sink (as the countertop that holds it), bench, potted plant, suitcase, fire hydrant, bicycle, motorcycle and car. Left out: people (they move) and whatever rests on another piece of furniture (TV, microwave): its box does not touch the floor.
- **Where it is:** no depth model. The floor is the plane under the person's feet, in camera space (the same fit that gives the trajectory). The vertical comes from the body, without the lean of the gait. The object is placed where the ray through the base of its box hits that floor. Width and height are measured with the corner rays; the depth, which is not visible, is a typical size per type. The scale is the person's feet.
- **Heading:** it follows the person's path (people walk along countertops and walls); if the person stands still, the furniture faces the camera.
- **Where the person walked there is nothing:** an object less than 0.35 m from the hip path is a depth error. It is moved along the camera ray until the path is clear.
- **Friction:** with a fridge, oven, sink or toilet, `friction_hint` 0.6 (tile); otherwise, `null`.
- **Where it ends up:** `data.extract` writes it to `scenes/` next to the clips folder (`data/clips` → `data/scenes`). The server serves it at `GET /scenes/{clip_id}.json`; camera clips carry an empty scene (the server does not receive their video). If something fails, the scene comes out empty with the reason in `why`: it never brings down the clip.
- **Test:** `uv run --project data python -m data.check_scene` projects two chairs with a known camera at 1.5 m and requires finding them: it lands 1 cm from where it is, with the height within 5 cm. The one on the path is moved. With real videos: in `decelera_landscape` the camera comes out at 0.48 m (it is on the sand) and the beach chair 1.1 m behind and 2.6 m to the left of the person; in `People-counting` (security camera) the camera comes out at 3.8 m.
- **Limits:** a single frame, so whatever the person covers does not appear. The heading of each piece of furniture is not measured. An object cut off at the bottom is not placed (its base is outside the image). With the camera very high and looking down (security cameras), a potted plant's box includes the leaves: the width of potted plants is capped at 0.6 m.

## Known limits

- **Record from the side.** From the front or from behind, MediaPipe barely sees the depth of the feet, and if the camera also follows the person, forward motion comes out ≈ 0. From the side (fixed or panning camera) forward motion comes out fine: 0.7 m/s walking, 3.6 m/s jogging.
- **The focal length is assumed** (65° on the long side, a phone's 1x camera). With a telephoto lens (a lot of stock video) forward motion toward the camera comes out short.
- **MediaPipe's scale is approximate**: bodies come out ~10-20% shorter than they really are.
- In the flight phase of a run the hips do not rise (support is taken from the lowest foot).
- Slow-motion videos give slow movements: there is no way to know it from the file.
- Smoothing takes some amplitude off the ankle in the run (24 frames/s, steps of ~0.3 s): part of it is noise, but the run's feet already looked bad because of MediaPipe's depth.

## Preloaded clips

In [`clips/`](clips), from [Mixkit](https://mixkit.co) videos (Mixkit free license):

| Clip | Video | Quality |
| --- | --- | --- |
| `clip_2026-10-23_caminar-perfil_01` | Mixkit 4855, Young man walking listening to music | 100% valid, 11.8 s, 0.71 m/s |
| `clip_2026-10-23_correr-perfil_01` | Mixkit 4831, View of a park while a girl runs across | 97% valid, 3.8 s, 2.6 m/s |
| `clip_2026-10-24_jumping-jacks-nasm_01` | YouTube [`uLVt6u15L98`](https://www.youtube.com/watch?v=uLVt6u15L98), NASM, How to do a Jumping Jack (seconds 0 to 5.2) | 100% valid, 5.2 s, in place |

The jumping jacks one is the backup for ENT-1: an in-place movement, with no path to drift away from. Only the first 5.2 s of the video are used (standing and ~4 cycles at real speed, 1.2 s per cycle): from 5.3 to 8.3 s the camera zooms in and cuts off the head and feet, and a zoom changes the scale of the 3D skeleton. Only the `PoseClip` stays in the repo, never the video. Videos are downloaded from YouTube with `yt-dlp --cookies-from-browser chrome -f "bv*[ext=mp4]/bv*"` (no audio); from the event network YouTube asks for a session, hence the cookies.

Multi-person selection test: Mixkit 4519, Students walking in a university: 5 people seen from behind, the 5 ids hold for the whole video and the automatic subject is the one in the center; with `--click` another one is tracked.
