---
person: Juan
branch: juan/pipeline
session: defcc784-f5a3-4adf-9878-528b78712c19
started: 2026-10-24 05:10
status: in progress
---

# Per-clip training chain: contract, ENT-4, ENT-5 and SRV-1..3

## Goal

That a clip (from the camera or from a video) trains on its own on the server and delivers a policy and data: review the proposed contract, export each checkpoint to ONNX (ENT-4), generate the data (ENT-5) and the server's training queue (SRV-1 to SRV-3). Without touching `imitate.py`, the reward or the observation (they are Pastor's). Backup for 12:00: a jumping jacks clip.

## What was done

- **Current contract** (shipped, `docs(contract)`): the 2026-10-24 parts work as they are. Changes: `policy.json` adds `followed_s` and `duration_s` (the server reads them from there for the progress); each data episode adds `push_n`; the world example is now the real `piedras.json` (scene `scene_mjx_stones.xml`, field `why`); `task: "mimic"` is `--task walk` in `training.ppo`; `worlds` is `["plano"]` until ENT-3.
- **ENT-4** (`training/ppo.py`, `export.py`): each checkpoint is exported to ONNX when saved (`<prefix>-step-<N>.onnx` + `.json`), with `worlds`, `followed_s` and `duration_s` added to what it already wrote (`task`, `motion`). `--every N` saves extra checkpoints; `--export-dir`, `--policy-prefix`, `--no-export`.
- **ENT-5** (`training/rollout.py`): the final policy (the ONNX, what the client receives) in N episodes per world from the start of the clip, with each parameter drawn from the range in `physics/worlds/<id>.json` and applied the same way as `applyWorld()` in `physics/src/sim.js` (friction of the foot-floor pairs, mass and inertia, kp/kv/torque, wind with the same formula, pushes). It saves `datasets/<clip_id>.zip` with the contract's `meta.json` + `rollouts.npz`.
- **SRV-1..3** (`data/server.py`): `POST /clips` with its validations; a training queue separate from the video queue (one at a time, 3 waiting) that chains `retarget --out → training.ppo --task mimic --motion (exports each checkpoint) → training.rollout` as subprocesses in their own process group (canceling also kills the PPO workers); `GET /train/{id}` reads `progress.csv` and the exported `.json` files; `GET` for motions, policies and datasets. New test: `data/check_training.py`.

## What worked

- `uv run --project data python -m data.check_training`: 29 checks in ~20 s with the real chain and 8 k steps (validations 400/413/422, own id, same `train_id` for the same clip, full queue 409, cancel while waiting, 3 exported checkpoints with `followed_s`, motion, policies and dataset with the contract's shapes, paths outside the folders 404).
- Canceling a running training: the `uv`, the `python` and the 8 workers end (no orphan processes).
- The feet contact force comes out with the right sign: standing, +z ≈ the robot's weight.
- The `stand` policy still exports the same (with `task: "stand"`).

## What did not work

- **Clash with Pastor:** while I was working, Pastor shipped ENT-2 (`--task mimic --motion`, the checkpoint saves `task` and `motion`) and SIM-4 (`--out`), and I had done the same in `ppo.py`, `vec.py` and the retargeting. The rebase conflicted in 4 files: I dropped my version of `--motion` and `--out` (his is more complete) and redid ENT-4 on top of his. My old branch stayed as `backup/juan-pipeline-pre-rebase` (local).
- Limit: the policy does not walk (ENT-1 is still with Pastor), so today the data has episodes shorter than 1 s. The chain was tested with very short trainings, not with 20 M steps.

- **Jumping jacks backup:** `clip_2026-10-24_jumping-jacks-nasm_01` (YouTube `uLVt6u15L98`, NASM, seconds 0 to 5.2), in `data/clips/` and `physics/motions/`. Extraction with `data.extract` (the same code as the server): 100% valid, verified with `data.overlay`. Retargeting: 98% within reach, the pelvis moves 0.3 m in total. `diagnose_reference`: feet neither sinking nor in the air, no angle out of range; with the pelvis held, 0.115 rad of error in the legs (like the walk, 0.123) and `right_hip_roll` up to 200 ms behind; the feet touch the floor when the reference asks for it only 31% of the time. Note: the clean clip never has both feet in the air, and jumping jacks do have flight. Pastor decides (`imitate.Motion`).

## What did not work (video)

- The free videos (Coverr) are in slow motion. YouTube blocked the download from the event network ("Sign in to confirm you're not a bot", 429), even with an updated yt-dlp. From this app Chrome's cookies cannot be read (macOS prevents it); it was downloaded from Terminal.app with `--cookies-from-browser chrome` (profile `Default`).
- Only 5.2 s of the NASM video are usable: after that the camera zooms.

## Decisions

- The extra `--every` checkpoints are named by the threshold (like the usual ones), not by the exact step.
- The data is generated with the ONNX and not with the torch weights: it is what gets delivered.
- Training jobs live in memory like the video jobs; their files stay in `TRIDI_DATA_DIR`.

## Next

- Pastor: review and train `clip_2026-10-24_jumping-jacks-nasm_01` (ENT-1 backup).
- César: WEB-2/WEB-3 can now use `POST /clips`, `POST /clips/{id}/train`, `GET /train/{id}` and the downloads.
- Pastor: `ppo.py` now exports each checkpoint by default (in the run folder); `--no-export` turns it off if it gets in the way of his tests. `export.py` measures `followed_s` (adds ~1 s per checkpoint).
