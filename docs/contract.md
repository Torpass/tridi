# Contract between the parts

What ties everyone's work together: message format, types and data schema. It is defined on Friday in the first 15 minutes.

Each change here is its own commit and ships with `scripts/ship.sh` before the code that uses it. Tell the group.

## Status: in force

Proposed by Juan on 2026-10-23 and in use since then.

**Train every video (Pastor, 2026-10-24; in force since Juan's review the same day).** What the [technical plan](plan-producto.md) asks for: clips from the camera to the server, a training queue per clip, imitation policies, data to train robots, and worlds. The new parts say *(2026-10-24)*. The review added `followed_s` and `duration_s` to `policy.json` (the server reads them from there for progress), `push_n` to the parameters of each episode in the data and the `why` field of the worlds, and made the world example match `physics/worlds/piedras.json`.

## Flow and owners

```
camera / .mp4 / .zip ──► data/ (Juan) ──PoseClip──► training/ ──policy.onnx──► web/ (César) + physics/ (Pastor)
                                                       ▲
                                    physics/ (Pastor): MuJoCo scene, robot, retargeting
```

With per-video training *(2026-10-24)*:

```
camera ──PoseClip (POST /clips)───────────┐
.mp4 / .zip ──► extraction ──PoseClip─────┤
                                          ▼
                       POST /clips/{clip_id}/train ──► training queue (one at a time)
                                          │   retarget ─► training ─► data
                                          ▼
     RobotMotion · policy.onnx + policy.json (a checkpoint every so often) · data (.zip)
                                          ▼
              web: the robot with its policy, Push, worlds and downloads
```

## `PoseClip`: the movement of a subject

Produced by `data/` (live camera or uploaded video). Consumed by retargeting, training and the web (to draw the skeleton).

```jsonc
{
  "id": "clip_2026-10-24_pastor-corre_01",
  "source": "camera" | "upload",
  "source_file": "pastor-corre.mp4",      // null if it comes from the camera
  "fps": 30,
  "skeleton": "mediapipe33",               // the 33 MediaPipe Pose points, in their order
  "units": "m",                            // meters, world axes: y up, z toward the camera
  "origin": "hips",                        // center of the hips in the first frame = (0, 0, 0)
  "subject": {
    "track_id": 3,                         // tracker id in the video
    "selected_by": "auto" | "user"
  },
  "frames": [
    { "t": 0.0, "joints": [[x, y, z, visibility], ...] }   // 33 entries
  ],
  "quality": { "valid_ratio": 0.94 }       // frames with the subject well detected / total
}
```

For training it is also saved as `.npz` with the same information (`joints`: `[frames, 33, 4]`).

### `PoseClip` v2: SMPL-X body, hands and contacts *(2026-11-05)*

Produced by capture 2.0 (`data/capture2/to_poseclip.py`, fusing GVHMR and WiLoR). It is backward compatible with v1: it keeps `joints` (the 33 MediaPipe points derived from SMPL-X, with the pinky, index and thumb tips `17..22` taken from the hands when WiLoR is present) so any v1 reader keeps working without changes.

```jsonc
{
  "id": "clip_dedos-01-gvhmr",
  "version": 2,                            // v1 does not have it
  "capture": "gvhmr+wilor" | "gvhmr",      // which models built the clip
  "body_model": "smplx",
  "betas": [0.12, -0.04, ...],             // 10 SMPL-X shape parameters of the subject (clip mean)
  "camera": {
    "static": false,                       // true if the camera did not move (--static)
    "f_mm": 24                             // 35 mm equivalent focal length (24 by default)
  },
  "source": "upload",
  "source_file": "dedos-01.mp4",
  "fps": 29.97,
  "skeleton": "mediapipe33",
  "units": "m",                            // meters, y up, z toward the camera
  "origin": "hips",                        // center of the hips in the first frame = (0, 0, 0)
  "subject": { "track_id": 0, "selected_by": "auto" },
  "frames": [
    {
      "t": 0.0,
      "joints": [[x, y, z, visibility], ...],  // 33 entries
      "spine": [[x, y, z], ...],               // optional; 4 SMPL-X vertebrae [3, 6, 9, 12] (spine1, spine2, spine3, neck) in contract space, anchored to the smoothed hip midpoint
      "smplx_global_orient": [rx, ry, rz],     // optional; global pelvis orientation (axis-angle) in contract space
      "smplx_body_pose": [...],                // optional; 63 floats (21 × 3 local parent-relative rotvecs for SMPL-X joints 1..21, with WiLoR wrists at indices 19, 20 when they were seen)
      "hands": {                           // optional; 21 points per seen hand, in the same space as joints
        "left": null,                      // null if it was not seen or did not match the subject's wrist
        "right": [[x, y, z], ...]          // 0 wrist, 1-4 thumb, 5-8 index, 9-12 middle, 13-16 ring, 17-20 pinky
      },
      "hands_conf": { "left": 0.0, "right": 0.92 },
      "contacts": { "left_foot": true, "right_foot": true }
    }
  ],
  "quality": {
    "valid_ratio": 1.0,
    "hands_ratio": { "left": 0.0, "right": 0.9 }  // fraction of frames with each of the subject's hands seen
  }
}
```

 Fusion rules and thresholds:

- **Wrist-hand association (`MAX_WRIST_IMAGE_DIST = 0.30`):** WiLoR detects the most confident hand on each side of the image, which in a video with several people may belong to someone else. The GVHMR wrist (`incam`) and the WiLoR wrist are projected onto the image plane normalized by the long side (`f_mm / 36` in GVHMR, `5000 / 256` in WiLoR); if they are more than 0.30 of the long side apart (measured on the test set: the subject gives p95 ≤ 0.13 and a maximum of 0.27 when waving fast), that hand is dropped in that frame (`conf = 0`).
- **Wrist and fingers in SMPL-X:** where the hand passes the filter, the wrist rotation in `body_pose` (`left_wrist` = joint 20, `right_wrist` = 21) is replaced by the WiLoR orientation relative to the GVHMR elbow in camera space (`R_elbow⁻¹ · R_wrist_wilor`), and `left_hand_pose` / `right_hand_pose` receive the 15 MANO joints (`flat_hand_mean = True`; the left hand is mirrored in `x` by flipping `y` and `z` of the rotation vector because WiLoR predicts on mirrored crops).
- **Foot contact:** a foot is planted (`left_foot`, `right_foot`) when its heel or toe is ≤ 2 cm from the clip's floor and its horizontal speed is ≤ 0.15 m/s (the same thresholds as `physics/src/motion.js` and `training/balance.py`).

In the `.npz` (`clip_<id>.npz`), besides `joints`, `t`, `valid`, `frame_index` and `meta`, v2 saves the SMPL-X parameters already rotated and centered in contract space (`float32`):

| Array | Shape | What it is |
| --- | --- | --- |
| `smplx_betas` | `[10]` | the subject's SMPL-X body shape |
| `smplx_transl` | `[F, 3]` | translation in contract space (`y` up, `z` toward the camera, hips of frame 0 at 0) |
| `smplx_global_orient` | `[F, 3]` | global orientation (axis-angle) in contract space |
| `smplx_body_pose` | `[F, 63]` | 21 body joints (axis-angle), with the WiLoR wrists where they were seen |
| `smplx_left_hand_pose`, `smplx_right_hand_pose` | `[F, 45]` | 15 joints per hand (axis-angle, `flat_hand_mean = True`) |
| `hand_joints` | `[F, 2, 21, 3]` | the 21 3D points per hand (`0` left, `1` right) in contract space |
| `hand_conf` | `[F, 2]` | confidence of each hand per frame (`0` if it was not seen or was not the subject's) |
| `foot_contact` | `[F, 2]` | contact of each foot (`bool`: `0` left, `1` right) |

## `RobotMotion`: the clip transferred to the robot

Produced by retargeting in `physics/`. Angles of each robot joint (MuJoCo `qpos`) per frame.

```jsonc
{
  "clip_id": "clip_2026-10-24_pastor-corre_01",
  "robot": "unitree_g1",                   // model folder in physics/models/
  "fps": 30,
  "qpos": [[...], ...]                     // [frames, 36]
}
```

It is generated with `cd physics && npm run retarget -- ../data/clips/<clip>.json` and ends up in [`physics/motions/<clip_id>.json`](../physics/motions). The ones for the preloaded clips are versioned there: they are what `training/` imitates and what the web plays next to the person.

*(2026-10-24)* `npm run retarget -- <clip>.json --out <folder>` writes it to another folder (it already exists): the server saves the `RobotMotion` of user clips there, so it does not touch `physics/motions/`, which is versioned.

`training/` does not imitate the `RobotMotion` as is: `imitate.Motion` cleans it for the training model (it smooths it, plants one foot on the floor frame by frame with the spheres of its feet, and takes the foot targets from there). Anyone who runs an imitation policy outside Python has to repeat that cleanup.

Each `qpos` row follows MuJoCo's order for the G1: pelvis position in meters (`x, y, z`, with z up), its orientation as a quaternion (`w, x, y, z`) and the angles of the 29 joints in radians, in the order they appear in `g1_mjx.xml` (from the left leg to the right wrist). The pelvis follows the person's path (their hips, with z up and the origin at the first position) **scaled by the G1's leg length over the person's** (about ×0.83: the robot's legs are shorter, and without scaling the feet would slide), and faces where it is moving; if the person is still, where their hips point. The feet stay on the floor (pelvis z adjusted).

## `Policy`: the trained model

Produced by `training/`. Run by the web with onnxruntime-web next to MuJoCo WASM.

- `policy.onnx`: input = robot observation (`[obs_dim]`), output = action (`[nu]`, motor targets).
- `policy.json`: `{ "id", "robot", "mjcf", "obs_dim", "nu", "trained_on": [clip_ids], "steps", "created_at" }`.
- `mjcf` is the scene it was trained with, relative to `physics/models/` (for example `"unitree_g1/scene_mjx.xml"`). A policy only works on that model, so the web loads that scene before running it.

*(2026-10-24)* There are two kinds of policy, and `policy.json` adds fields to tell them apart:

| Field | What it is | Today |
| --- | --- | --- |
| `task` | `"stand"` (standing, withstands pushes) or `"mimic"` (imitates a `RobotMotion`; in `training.ppo` it is `--task mimic`, or its old name `walk`) | Written by `training/export.py`. In old policies without the field, `obs_dim` tells them apart: 93 is `stand`, any other value is `mimic` |
| `motion` | The `clip_id` of the `RobotMotion` it imitates (only `mimic`) | Written by `training/export.py` |
| `lookahead_s` | How far ahead the observation shows the reference, in seconds (only `mimic`) | Written by `training/export.py`: `[0.1, 0.25]` |
| `sense_velocity` | `true` if the `mimic` observation includes at the end the pelvis linear velocity in its own frame (`R^T qvel[0:3]`, 3 more numbers: `obs_dim = 193` on the G1) | Written by `training/export.py` when the policy was trained with `--sense-velocity` |
| `worlds` | The ids of the worlds it was trained with (see "Worlds") | Written by `training/export.py`. `["plano"]` until imitation samples worlds (ENT-3) |
| `followed_s`, `duration_s` | How many seconds of the clip this checkpoint follows from the start, without falling or drifting more than 0.6 m from the path, in the flat world and without noise (like `training/evaluate_walk.py`), and how long the clip lasts (only `mimic`) | Written by `training/export.py` when it exports each checkpoint |

The observation of each kind, number by number:

- `stand` (93): the table in [`training/README.md`](../training/README.md).
- `mimic` (190, or 193 with `sense_velocity: true`): the 93 of `stand`; the reference angles 20 ms ahead minus the standing pose (29); the reference pelvis velocity in the pelvis frame (3); the reference pelvis height minus the current one (1); for each value of `lookahead_s`, the reference angles at that instant minus the standing pose (29) and the position of its pelvis minus the current one, in the pelvis frame (3); and, if `sense_velocity` is `true`, the linear velocity of the robot's own pelvis in the pelvis frame (`R^T qvel[0:3]`, 3 numbers in m/s). The detail is in `MimicEnv.observe()` in `training/imitate.py`. The output already has the reference pose added: it is written as is into `data.ctrl`.

## Video server API (`data/server.py`)

Run by `data/` (Juan); called by the web to upload videos (W5) and follow progress (W6). JSON except where noted. The base URL is configured by the web (it changes depending on where the server runs).

**Chunked upload.** A file (`.mp4`, `.mov`, `.m4v`, `.webm` or a `.zip` of those) is split into chunks of `chunk_size` bytes; the last one can be shorter. If a chunk fails, the same one is sent again: resending overwrites, it does not duplicate.

**What is kept.** Only the `PoseClip`s: they are the data that is useful for training. Videos are deleted as soon as they are no longer needed: on failure or cancel, right away; on success, after 10 minutes (the time to pick another person). An abandoned upload is deleted after an hour. Limits: **60 MB per upload** (`413`) and **30 s per video** (the video becomes `failed` with the reason).

| Method and route | Body | Response |
| --- | --- | --- |
| `POST /uploads` | `{ "filename": "pastor-corre.mp4", "size": 52428800 }` | `201 { "upload_id", "chunk_size", "total_chunks" }` |
| `PUT /uploads/{upload_id}/chunks/{index}` | chunk bytes (`application/octet-stream`), `index` from 0 | `{ "received": [0, 1, 2], "total_chunks" }` |
| `GET /uploads/{upload_id}` | | `{ "received": [...], "total_chunks" }`, to resume an interrupted upload |
| `POST /uploads/{upload_id}/complete` | | `202 { "job_id" }`: assembles the file and puts it in the queue |
| `DELETE /uploads/{upload_id}` | | `204`: cancels the upload and deletes what was received |

**Progress.** The web polls `GET /jobs/{job_id}` every ~0.5 s:

```jsonc
{
  "job_id": "…",
  "state": "queued" | "running" | "done" | "failed",
  "position": 0,                      // jobs ahead of this one in the queue (0 = it is next or already running)
  "videos": [                         // one per video (a .zip brings several)
    {
      "name": "pastor-corre.mp4",
      "stage": "waiting" | "tracking" | "pose3d" | "done" | "failed",
      "progress": 0.42,               // 0 to 1 within the stage
      "frame_size": [1280, 720],      // null until it starts
      "first_frame": 12,              // first frame with people (frame 0 can be empty); null until "tracking" finishes
      "people": [                     // people in that frame, when "tracking" finishes
        { "track_id": 3, "box": [x0, y0, x1, y1], "selected": true }
      ],
      "clip_id": "clip_…",            // when "pose3d" finishes
      "valid_ratio": 0.94,
      "error": null                   // message in Spanish if "failed"
    }
  ]
}
```

The web stages (W6.1) map like this: uploading (the web) → detecting people (`tracking`) → 3D pose (`pose3d`) → retargeting and training (in the training queue below).

**Pick another subject (W5.3).**

| Method and route | Body | Response |
| --- | --- | --- |
| `GET /jobs/{job_id}/videos/{n}/first-frame.jpg` | | the `first_frame` frame, in its original pixels, to draw `people` on top |
| `POST /jobs/{job_id}/videos/{n}/subject` | `{ "x": 640, "y": 360 }`, pixels of the `first_frame` frame | `202`; the video goes back to `pose3d` with that person (`selected_by: "user"`), without repeating tracking. `410` if the 10 minutes have passed and the video was deleted |

**Cancel.** `DELETE /jobs/{job_id}` → `204`: removes the job from the queue and deletes its videos (clips already made stay).

**Result.** `GET /clips/{clip_id}.json` returns the `PoseClip`. *(2026-10-24)* `GET /scenes/{clip_id}.json` returns its scene (see "Scenes"). `GET /health` responds `{ "ok": true, "queue": 0 }`.

### Camera clips and training *(2026-10-24)*

**Send a camera clip.** The camera builds the `PoseClip` in the browser (`source: "camera"`); to train it, it has to be sent.

| Method and route | Body | Response |
| --- | --- | --- |
| `POST /clips` | a `PoseClip` | `201 { "clip_id" }`. The server gives it its own id (ids name files: the browser's id is not used). `400` if it does not follow the schema, `413` if it weighs more than 5 MB, `422` with the reason in Spanish if it lasts more than 30 s or if `valid_ratio` is less than 0.8 |

- 5 MB: a 30 s `PoseClip` at 30 frames per second weighs ~0.9 MB (measured on the clips in `data/clips/`); the limit leaves margin without accepting anything at all.
- Minimum `valid_ratio` of 0.8: below it, the body was not seen in more than 1 frame out of 5, and the robot would imitate the gaps. It also applies to uploaded videos before they are trained.

**Train a clip.** Works for camera clips and for uploaded videos.

| Method and route | Body | Response |
| --- | --- | --- |
| `POST /clips/{clip_id}/train` | | `202 { "train_id" }`. If that clip is already in the queue or trained, it returns the same `train_id` (it is not trained twice). `404` if the clip does not exist, `409` if the queue is full |
| `GET /train/{train_id}` | | the progress (below). The web polls it every ~2 s: a checkpoint takes minutes |
| `DELETE /train/{train_id}` | | `204`: removes it from the queue or stops it. Checkpoints already exported stay |
| `GET /train/{train_id}/net` *(2026-10-25)* | | the policy network as it is right now (below), to draw it while it trains. `404` until the `training` stage starts. Refreshed every ~2 s; it is gzip-compressed (~25 KB) |

The live network is written by `training/netlive.py` from `training.ppo`: the actor at that moment runs on the last 16 observations of one of the robots that are practicing.

```jsonc
{
  "step": 3000000, "total_steps": 20000000, "task": "mimic",
  "created_at": 1761390000.1,             // Unix seconds: changes with each new snapshot
  "sizes": [190, 256, 128, 64, 29],       // normalized input, 3 hidden layers (ELU), 29 motors
  "activations": [[[…190], …16 frames], …],  // per layer, 16 frames x neurons
  "edges": [{ "from": [i…], "to": [j…], "w": [w…] }, …],  // the 500 strongest connections of each layer
  "change": [0.012, 0.009, 0.007, 0.05],  // how much each layer changed since the previous snapshot (relative); null in the first one
  "std": 0.42,                            // exploration: mean standard deviation of the action
  "history": { "step": […], "reward": […], "episode_s": […] }  // up to 200 points from progress.csv
}
```

A training run lives on the server, not on the page: it continues even if the tab is closed, until it finishes or someone cancels it (`DELETE`). It also survives a server restart *(2026-10-25)*: each one saves its state in `train/<id>/state.json`, and the new server picks up the process that is still running (and builds the delivery if it finished while the server was off).

The queue trains **one at a time** and allows **3** waiting: at about 30 min each, the last one waits an hour and a half, and more than that is no longer a demo. Each training run does `retarget → training → data`:

```jsonc
{
  "train_id": "…",
  "clip_id": "clip_…",
  "state": "queued" | "running" | "done" | "failed",
  "position": 0,                          // training runs ahead of this one (0 = it is next or already running)
  "stage": "retarget" | "training" | "data",
  "steps": 3000000, "total_steps": 20000000,
  "followed_s": 4.2, "duration_s": 11.8,  // how much of the clip the last checkpoint follows, from the start
  "checkpoints": [{ "steps": 3000000, "policy_id": "clip_…-step-3000000" }],
  "eta_s": 1500,                          // estimated time until "done"
  "error": null                           // in Spanish if "failed"; also if "done" but the delivery was not built (the policy and the dataset are)
}
```

**Results.** They are kept: they are what the product delivers. Videos are still deleted as above.

| Method and route | Response |
| --- | --- |
| `GET /motions/{clip_id}.json` | the clip's `RobotMotion` |
| `GET /policies/{policy_id}.onnx` and `.json` | each exported checkpoint, as soon as it exists. The last one is the final policy |
| `GET /datasets/{clip_id}.zip` | the data to train robots (below), when the `data` stage finishes |

### The phone as a camera *(proposed by Juan, 2026-10-24)*

To film someone standing without moving the Mac. The Mac opens a session and shows a QR code; the phone scans it and opens the camera page (`/?api=<server>#/camara/<session_id>`), which runs the same MediaPipe as the webcam (`createLiveCapture` from `data/live`, with the One Euro filter) and sends the poses to the server; the Mac receives them and treats them **the same as its webcam's**: the robot copies with `mimic` and Record builds the same `PoseClip` with `buildPoseClip`. So that it is clear on the Mac what is happening, the phone also sends **its camera image**, small and in JPEG, in the same frames as the poses: the Mac shows it in the camera panel and draws the skeleton on top, the same as with the webcam, and since image and pose travel together they never drift apart. The server only passes the frames from one hand to the other, **in memory**: it keeps neither video nor poses, and a session without traffic is forgotten.

| Method and route | Body | Response |
| --- | --- | --- |
| `POST /live` | | `201 { "session_id": "k7m3qx2p", "ttl_s": 180 }`. `503` if there are already 20 open sessions |
| `POST /live/{session_id}/poses` | the batch below | `{ "received": 3, "next": 58, "watched_s": 0.4 }`: how many frames came in, the number of the next one, and how many seconds ago the Mac last asked (`null` if never). `400` if the batch does not follow the schema, `404` if the session does not exist or expired, `413` if it weighs more than 256 KB |
| `GET /live/{session_id}/poses?since=<n>&wait=<ms>` | | `{ "next": 61, "frames": [...], "width": 1280, "height": 720, "sent_s": 0.1 }`: the frames with number ≥ `since` (and from then on, `next` is the `since` of the next call), the size of the phone's image and how many seconds ago it sent the last batch (`null` if never). If there are no new frames, the response waits up to `wait` ms (0 by default, 2000 at most) for them to arrive: *long polling*. `404` if the session does not exist |
| `DELETE /live/{session_id}` | | `204`: ends the session. The other side gets `404` on its next request and says so |

The phone's batch, every ~100 ms (at 30 frames per second that is 3 frames: ~5 KB of poses and ~40 KB of images):

```jsonc
{
  "width": 1280, "height": 720,         // pixels of the phone's image: they set the clip's field of view
  "frames": [
    { "t": 1234.567,                    // s, the phone's clock (performance.now() / 1000), always increasing
      "world": [[x, y, z], ...],        // 33, meters, MediaPipe axes (centered on the hips, y down), already smoothed
      "image": [[x, y, v], ...],        // 33, x and y between 0 and 1 over the image, v the visibility
      "jpeg": "/9j/4AAQ…" },            // optional: the image of that frame, JPEG in base64 (one of every two frames)
    { "t": 1234.6, "jpeg": "…" }        // a frame without a body: no world or image, so it counts in valid_ratio; the image still travels
  ]
}
```

The numbers and why:

- **`session_id`:** 8 characters from an alphabet of 31 (without `0`, `o`, `1`, `l`, `i`, which get confused): ~40 bits, impossible to guess in the minutes a session lives, and short for the QR code.
- **180 s without requests** from either side and the session is forgotten. While the Mac shows the QR code it asks every second, so a session in use never expires; an abandoned one (tab closed without `DELETE`) goes away in 3 minutes.
- **The last 150 frames are kept** (5 s at 30 frames per second, ~250 KB) per session: this covers a tunnel outage of a few seconds without losing frames of a recording; further back than that the robot would be copying the past. A `since` older than the oldest kept frame returns from that one.
- **100 ms batches:** sending each frame alone would be 30 requests per second through the tunnel; 500 ms batches would add half a second of delay. 256 KB per batch covers a normal batch (~45 KB) with room to spare and one that fell behind because of an outage (the phone retries only the poses, without the old images); and nobody fills the server's memory from the internet.
- **The image: 15 frames per second, 480 px on the long side, JPEG at 60 %** (~15 to 25 KB, ~300 KB/s): enough to see who is moving and that the skeleton lands on top, in a half-screen panel; bigger or more often weighs more through the tunnel and on the phone, which also runs MediaPipe. The Mac shows the last image that arrived up to the frame it is playing.
- **The server keeps the image only in the last 30 frames** (1 s, ~600 KB per session): an older image would no longer be shown, and this way 20 sessions stay under ~15 MB.
- **`wait` up to 2000 ms:** the Mac asks with `wait=1000` and asks again as soon as it gets an answer; with the phone sending, each response goes out as soon as a batch arrives; without a phone, it is one request per second. The 2 s limit quickly releases the connection of a Mac that left.
- **20 sessions at a time:** it is a laptop in a demo; the limit stops a visitor from opening sessions until memory is full.
- **Expected latency:** 150 to 300 ms from the person to the robot (the batch wait, two trips through the tunnel and the polling). Good enough for the robot to copy; not for a reflex game.
- **The Mac declares the phone lost after 5 s** without frames (`sent_s`): a tunnel outage lasts 1 or 2 s; a phone that locked its screen does not come back. Then it saves what was recorded and goes back to the webcam.

## Data to train robots *(2026-10-24)*

Produced by `training/` (`data` stage): the final policy run in several episodes per world, with physics. It is the person's movement corrected so the robot can do it, under different conditions.

`datasets/<clip_id>.zip` contains:

- `meta.json`:

  ```jsonc
  {
    "clip_id": "clip_…",
    "policy_id": "clip_…-step-20000000",
    "robot": "unitree_g1",
    "mjcf": "unitree_g1/scene_mjx.xml",
    "hz": 50,                                  // one row per policy decision (20 ms)
    "episodes": [                              // one per episode, in the order of rollouts.npz
      { "world": "piedras",
        "params": { "friction": 0.9, "wind_mps": 0.0, "mass_scale": 1.04, "motor_scale": 0.93, "push_n": 210.0 },
        "fell": false, "seconds": 11.8 }      // push_n: maximum force of the random pushes in that episode
    ]
  }
  ```

- `rollouts.npz`, all the episodes one after another (`N` rows in total):

  | Array | Shape | What it is |
  | --- | --- | --- |
  | `episode` | `[N]` | which episode in `meta.json` each row belongs to |
  | `t` | `[N]` | seconds since the start of the episode |
  | `qpos` | `[N, 36]` | the pose, as in `RobotMotion` |
  | `qvel` | `[N, 35]` | MuJoCo velocities |
  | `ctrl` | `[N, 29]` | motor targets the policy gave |
  | `foot_force` | `[N, 2, 3]` | floor contact force on each foot (left, right), in the world frame, in N |
  | `pose_error` | `[N]` | mean error of the angles against the reference, in rad |
  | `pelvis_error` | `[N]` | distance from the pelvis to the reference's, in m |

## The delivery of a clip *(proposed by Juan, 2026-10-24)*

What the customer takes away when the training of a video finishes, gathered in a folder to show it in a panel and download it. It is built by `training/deliver.py` from the final policy and the dataset (`training/rollout.py`), in the `data` stage of the training queue and for the preloaded ones. All paths are **relative to `delivery.json`**: the same folder works as static files (the preloaded ones, in `data/deliveries/<clip_id>/`, go in the deploy and do not depend on the server) or from the server.

`delivery.json`:

```jsonc
{
  "clip_id": "clip_2026-10-23_caminar-perfil_01",
  "title": "Caminar",                         // what the panel says
  "created_at": "2026-10-24T12:00:00+00:00",
  "duration_s": 11.85,                        // how long the clip lasts
  "policy": {                                 // the policy that is delivered (the final one)
    "id": "g1-walk", "task": "mimic", "steps": 20000768,
    "followed_s": 3.54,                       // how much of the clip it follows from the start, in the flat world and without pushes
    "trained_worlds": ["plano"],
    "onnx": "policy.onnx", "json": "policy.json"
  },
  "checkpoints": [{ "steps": 3000000, "followed_s": 1.2 }],  // the ladder, if the checkpoints were kept; otherwise []
  "worlds": [                                 // one summary per world, in the order of the test
    { "id": "piedras", "title": "Piedras", "episodes": 8, "completed": 0,
      "seconds": { "mean": 3.1, "min": 2.2, "max": 4.4 },
      "params": { "friction": [0.8, 1.2], "wind_mps": [0, 0], "mass_scale": [0.95, 1.05], "motor_scale": [0.9, 1.1], "push_n": [0, 300] } }  // the sampled range
  ],
  "episodes": [                               // one per episode, in the order of rollouts.npz
    { "world": "piedras", "params": { "friction": 0.93, "wind_mps": 0, "mass_scale": 1.02, "motor_scale": 0.97, "push_n": 210 },
      "fell": true, "seconds": 3.1,
      "pose_error": 0.21,                     // rad, episode mean
      "pelvis_error": 0.48,                   // m, episode maximum
      "foot_force_peak": 1350 }               // N, the largest vertical force of a foot against the floor
  ],
  "replay": "replay.json",                    // to watch it: below
  "files": [                                  // what is downloaded, with its size
    { "name": "policy.onnx", "bytes": 271360, "what": "La política: 190 números de entrada, 29 objetivos de motor" }
  ]
}
```

`replay.json`, to watch each episode without downloading the dataset: the same `rollouts.npz` at 25 Hz (one row out of every two), rounded to 0.1 mm and 0.001 rad. Row `i` is at (2i + 1)/50 s from the start of the episode; if the last row of the episode was left out when taking one of every two, it is added at the end and is at the episode's `seconds`.

```jsonc
{
  "hz": 25,
  "episodes": [
    { "qpos": [[...36]],                      // the pose, as in RobotMotion, as is: it is shown without cleanup (view.playClip would plant the robot that fell on the floor)
      "foot_force": [[310.2, 0.0]],           // N, vertical force of each foot (left, right): the peak from this row to the next, so a heel strike is not lost
      "pose_error": [0.12],                   // rad
      "pelvis_error": [0.03] }                // m
  ]
}
```

`files` lists what is in the folder to download: `policy.onnx`, `policy.json`, `dataset.zip` (the one from "Data to train robots"), `motion.json` (the `RobotMotion`), `poseclip.json` (the `PoseClip`) and `scene.json` (the video's scene, if there is one).

Server: `GET /deliveries/{clip_id}/delivery.json` and each file in the folder at `GET /deliveries/{clip_id}/{name}` (only those names). The web opens the panel at `#/entrega/<clip_id>`: first it looks for the static delivery and, if it is not there, it asks the server for it.

## Worlds *(2026-10-24)*

The conditions in which the robot practices. One file per world in `physics/worlds/<id>.json`, the same for training and the web: that way what you see is what was trained. Training samples each value within its range in each episode; the web shows the middle value.

```jsonc
{
  "id": "piedras",
  "title": "Piedras",                          // what the web's selector says
  "scene": "unitree_g1/scene_mjx_stones.xml",  // relative to physics/models/; the flat floor is scene_mjx.xml
  "friction": [0.8, 1.2],                      // floor friction (the foot-floor contact pairs)
  "wind_mps": [0.0, 0.0],                      // horizontal wind on the torso, in a random direction
  "mass_scale": [0.95, 1.05],                  // multiplies the mass and inertia of each body
  "motor_scale": [0.9, 1.1],                   // multiplies kp, kv and the maximum torque of each motor
  "push_n": [0.0, 300.0],                      // pushes, as in training/env.py
  "why": "Piedras de hasta 3 cm …"             // the reason for the values, for whoever reads the file
}
```

There are four: `plano`, `piedras`, `resbaloso` and `viento`, in [`physics/worlds/`](../physics/worlds). Wind becomes force with ½·ρ·Cd·A·v² (`physics/src/worlds.js`, ~30 N at 10 m/s); Python uses the same formula.

## Scenes: places with furniture *(2026-10-24)*

A place where the robot shares the floor with things: a kitchen, a warehouse, a sidewalk. The preloaded ones are in [`physics/scenes/<id>.json`](../physics/scenes); `data/` produces one per clip from the video (`GET /scenes/{clip_id}.json`, with the same format). It combines with the world: a kitchen with a slippery floor.

```jsonc
{
  "id": "cocina",                       // for a video, its clip_id
  "title": "Cocina",                    // what the web's selector says
  "objects": [
    {
      "label": "mesada",                // what it is; the web gives it a color per label
      "kind": "box" | "cylinder",
      "size": [0.6, 3.2, 0.9],          // m: width (x), length (y) and height (z); in a cylinder, x is the diameter
      "pos": [-2.1, 1.6],               // m, the center on the floor, with the PoseClip origin (the hips of the first frame, z up)
      "yaw": 0,                         // rad, rotation about the vertical
      "movable": false,                 // true: loose, it can be pushed and knocked over
      "mass": 4,                        // kg, only if it is loose (5 if missing)
      "confidence": 0.9                 // optional, from the detection in the video
    }
  ],
  "why": "…"                            // the reason for the layout, for whoever reads the file
}
```

**The scene of a video** *(proposed by Juan, 2026-10-24)*. `data/` takes it from the first frame of the clip, together with the `PoseClip`, with the same format and these details:

- `id` is the `clip_id`; `title` is `"Lugar del video"`; `why` says how it was estimated.
- `floor: { "friction_hint": 0.6 | null }`: a hint to choose the world, not a measurement. It comes from the type of place the objects suggest: with a fridge, oven, dishwasher or toilet (kitchen or bathroom, tile floor) it is 0.6; if there are no hints, `null` and the world's friction is used.
- **Axes and scale of `pos`:** `pos = [z, x]` of the `PoseClip` (robot x = `PoseClip` z, toward the camera; robot y = `PoseClip` x), in the person's meters, on the floor. The `RobotMotion` scales the path by leg length (×0.83). So that the robot passes next to the furniture where the person passed, `physics/` multiplies `pos` (not `size`) by that same scale.
- `size` measures the width and height in the image; the depth (the measurement that cannot be seen) comes from a typical size per object type. `yaw` follows the person's path (people walk along counters and walls): the detector cannot see which way a piece of furniture faces.
- `movable` and `mass` come from the type: a chair or a flowerpot can be pushed, a fridge cannot.
- `confidence` is the detector's, lowered if the object is cut off by the edge of the image.
- Objects that fall on the person's path are moved along the camera ray until it is clear: where they walked there was nothing solid.
- Empty list if nothing was detected, and always in camera clips (the server does not receive their video).

`GET /scenes/{clip_id}.json` returns it for each clip the server made (`404` if the clip does not exist). The ones for the preloaded clips are in [`data/scenes/<clip_id>.json`](../data/scenes).

`physics/src/scenes.js` turns it into solid MuJoCo geometry on the current scene: each object collides with every part of the robot (explicit contact pairs) and the loose ones also with the floor. Today they are seen and felt on the web (`view.setScene`); training does not use them yet (the robot does not learn to avoid them: that is the plan).

## Preloaded simulations

Clips (and, when they exist, policies) already made that the web always shows, also while a new video is being processed.

- **The list** is in `web/src/preloaded.json`, in gallery order; the first one plays when the page opens:

  ```jsonc
  [
    {
      "clip": "clip_2026-10-23_caminar-perfil_01",   // PoseClip id, same as the file name without .json
      "title": "Caminar",                            // what the card says
      "credit": "Video: Mixkit 4855, …"              // where the video came from
    }
  ]
  ```

- **The files** stay where their owner leaves them: `data/clips/*.json` (Juan) and `web/clips/*.json` (synthetic, for tests). The web bundles them at build time; they are not copied.
- **Add one:** drop the `PoseClip` in `data/clips/` and add an entry to the list. If the entry names a clip that does not exist, the web skips it and warns in the console.
- **Policies:** when `training/` has the first one, each entry adds `"policy"` with the id of its `policy.json`. *(2026-10-24)* For a preloaded one it is its imitation policy (`task: "mimic"`), output of the same flow as a user video.

## Assembler Hardware Component and Motor Catalog *(2026-11-10)*

Shared source of truth in `physics/components/catalog.json` (exported in JS by `physics/components/index.js` and `physics/src/index.js`, and served in Python by `data/server.py`):

- **Categories (`buckets`):** `mcus` (`arduino_uno`, `esp32_devkit_v1`, `plc_s7_1200`), `drivers` (`l298n`, `tb6612fng`), `actuators` (`tt_gearmotor_200rpm`, `sg90_servo`, `nema17_stepper`, `pneumatic_pusher_linear`), `sensors` (`hcsr04_ultrasonic`, `apds9960_optical`, `cny70_ir_reflective`), `structures` (`wheel_tt_65mm_tpu`, `caster_front_patin`) and `presets` (`luigi_lab3`, `luigi_lab4`, `factory_cell`).
- **Isolated 3D preview models (`physics/models/components/*.xml`):** all **14 components** in the catalog have their own standalone 3D MuJoCo scene (`nq=1, nu=1`, interactive jointed axis and realistic physical/PCB geometry), generated and verified by `physics/scripts/sync-hardware-catalog.py` and `physics/scripts/check-assembler.mjs`.
- **Schema of each component:**
  - `id` (snake_case), `name`, `category`.
  - `mujoco`: direct physical parameters to generate the MJCF (`joint_type`, `axis`, `range_rad`, `damping`, `armature`, `actuator_type`, `kp`/`kv`, `ctrlrange`, `forcerange`, `mass_kg`, `size_m`, `rgba`).
  - `mcu`: electronic and firmware constraints (`required_pins`, `deadzone_pwm`, `max_pwm`, `locks_timer_on_arduino_uno`, `disables_pwm_pins_on_arduino_uno`, `blocking_pulsein_timeout_ms`).
- **Endpoints in `data/server.py`:**
  - `GET /components` → returns the full catalog, combining `physics/components/catalog.json` with the custom components registered in `data/components/custom.json`.
  - `POST /components` → validates (`id`, `name`, `category`, `mujoco`) and registers a new component in `data/components/custom.json` (`201 Created`).
