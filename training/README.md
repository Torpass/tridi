# training/: the G1 learns to stay standing

MuJoCo solves the physics; the world where the robot learns is ours: what it sees, what it can do, what counts as good and what counts as a fall ([`env.py`](env.py)). A small network (MLP) learns with PPO to keep the Unitree G1 standing and to take the push from the "Push" button. It is exported to `policy.onnx` + `policy.json` following the [contract](../docs/contract.md). Owner: Juan.

## How to run it

Requires [uv](https://docs.astral.sh/uv/). From the repo root:

```bash
uv run --project training python -m training.ppo --steps 20000000 --run stand      # ~30 min on an M2
uv run --project training python -m training.evaluate training/runs/stand/step_*.pt  # still (turning, drift, steps, jerkiness) and pushes, per checkpoint
uv run --project training python -m training.watch training/runs/stand --steps 20000000  # live progress of a run
uv run --project training python -m training.export training/runs/stand/step_20000000.pt --id g1-stand
uv run --project training python -m training.diagnose_reference [clip_id ...]        # can the G1 do this RobotMotion? Before imitating it
uv run --project training python -m training.ppo --task mimic --motion <clip_id or RobotMotion.json> --steps 10000000 --run <run>
uv run --project training python -m training.browser_fixture training/policies/<id>.onnx  # states for the browser test (physics/)
```

To make it correct itself faster and hold up better, in the four worlds of the web and not only on flat ground (`--worlds`, [`worlds.py`](worlds.py)); `rollout.py` uses the same worlds for the dataset:

Wind comes in gradually with `--wind-max` (m/s): `stand-worlds-v1` got all of it from the first step (up to 14 m/s, ~59 N constant), with `--std 0.3`, and at 12 M steps it held up worse than `g1-stand-quiet` in every world (6/16 episodes of 20 s on flat ground, against 15/16). That is why it goes in stages and without reopening exploration:

```bash
uv run --project training python -m training.ppo --run stand-worlds-v2a --steps 6000000 --every 1000000 --init training/runs/stand-v7b/step_8000000.pt \
  --reward turn=0.3,feet=0.5,planted=0.1,rate=0.02 --push-every 4,8 --push-min 50 --push-max 300 \
  --worlds plano,piedras,resbaloso,viento --wind-max 6
uv run --project training python -m training.ppo --task mimic --motion <clip_id> --worlds plano,piedras,resbaloso,viento --init <walk.pt> --push-max 100
```

A still stance (see "Today's policy"): the stillness terms of `env.Stance` are turned on with `--reward`, pushes are spaced out with `--push-every`, and when continuing a run `--std` reopens exploration:

```bash
uv run --project training python -m training.ppo --run stand-v7a --steps 12000000 --init <checkpoint.pt> \
  --reward turn=0.3,feet=0.5,planted=0.1,rate=0.02 --push-every 4,8 --push-min 50 --push-max 300 --std 0.3
```

`diagnose_reference.py` checks an imitation reference without a policy, in 2 s: feet against the floor, the reward's foot targets, motor ranges, and the reference played by the motors with the pelvis held up (error, delay of each motor and foot contact).

Checkpoints are saved in `training/runs/<run>/` (not versioned) at steps 0, 10k, 100k, 1M, 3M, 10M… (and every `--every` steps) and at the end, with `progress.csv` for the curve. **Each checkpoint is exported to ONNX as soon as it is saved** (`<prefix>-step-<N>.onnx` + `.json`, in the run folder or in `--export-dir`; `--no-export` turns it off), so the web can load it while training goes on. In imitation, the `.json` carries `followed_s`: how much of the clip it follows from the start (the measure from `evaluate_walk.py`). Policies that are versioned go in [`policies/`](policies).

Train any clip and get its data, as the server does (the `RobotMotion` can be outside `physics/motions/`):

```bash
uv run --project training python -m training.ppo --task mimic --motion <RobotMotion.json> --run <clip_id> \
  --steps 20000000 --every 2000000 --export-dir <folder> --policy-prefix <clip_id>
uv run --project training python -m training.rollout <folder>/<clip_id>-step-<N>.json --motion <RobotMotion.json> --out <clip_id>.zip
```

`rollout.py` runs the final policy (the ONNX) from the start of the clip in N episodes per world of `physics/worlds/`, with each parameter drawn at random within its range and applied like `applyWorld()` in `physics/src/sim.js`, and saves `meta.json` + `rollouts.npz` in the format of the [contract](../docs/contract.md#data-to-train-robots-2026-10-24).

## Training for hours or days on the work Mac (branch `juan/experimental`)

`ppo.py` takes care of the Mac and does not spend hours on something that stopped learning ([plan v2](../docs/plan-v2.md), section 3):

- **Guard** ([`guard.py`](guard.py)): full speed if nobody is using the Mac; background priority if you are using it (cool and smooth, ~8× slower: ~1,300 against 11,400 steps/s on the M2 Air), or `--shared nice` (all cores at nice 10: fast, warmer); paused if it is on battery, hot (macOS thermal state "serious" or higher) or with memory at the limit. It keeps the Mac awake only while it trains plugged in. `--no-guard` turns it off.
- **Pause by hand:** `uv run --project training python -m training.guard pause` (and `resume`, `status`).
- **Resume:** `latest.pt` every 5 min and when stopping with Ctrl-C; `--resume` continues where it left off (after a restart too).
- **Plateau** ([`plateau.py`](plateau.py)): each checkpoint is evaluated (`evals.csv`); if 3 evaluations in a row do not improve by 2 %, or 10× the steps do not give +10 %, the run stops by itself and writes `plateau.md` with the reason. `--no-plateau-stop` lets it keep going. A long run without `--every` still gets ~20 evaluations.
- **Record:** each finished run adds a line to [`experiments.csv`](experiments.csv) (versioned): commit, steps, minutes, pauses, final and best metric, why it stopped and `--note "what changes and why"`.

```bash
uv run --project training python -m training.ppo --task mimic --motion <clip> --steps 1000000000 --run walk-v5 \
  --note "what changes compared with walk-v4"            # days; stops by itself if it stalls
uv run --project training python -m training.ppo ... --run walk-v5 --resume   # after a stop
```

### Before training long: can this clip be learned?

```bash
uv run --project training python -m training.checks <clip> --only c1,c2   # seconds
uv run --project training python -m training.checks <clip>                # + C3 and C4, minutes
uv run --project training python -m training.failmap <step_N.pt | policy.onnx>  # where it falls
```

- **C1** feasible reference (`diagnose_reference.py`); **C2** feasible physics: motors at the limit with the pelvis held up and the reference's ZMP against the planted feet (is the motion balanced?); **C3** learns the first second in 2 M steps; **C4** 1 M smoke-test steps: episode and reward go up. Report in `training/runs/checks-<clip>/report.md`.
- During training, each imitation evaluation writes the **fall map** (`failmap.csv`, `failmap.txt`: falls per 0.5 s segment, starting at each segment with a 2 s horizon) and each update writes the **health** (KL, clipped fraction, critic explained variance, exploration drift, gradient norm) to `progress.csv`; out of range for 20 updates in a row → warning in `health.txt`. `plateau.md` includes them.

## A clip's delivery

What the customer takes, in one folder: the final policy (`.onnx` + `.json`), the dataset, the `RobotMotion`, the `PoseClip` and the video's scene, plus `delivery.json` (summary per world and per episode, the checkpoint ladder and the files with their size) and `replay.json` (each episode at 25 Hz and always with its last row, to watch it without downloading the dataset). Format in the [contract](../docs/contract.md#the-delivery-of-a-clip-proposed-by-juan-2026-10-24); the server builds it by itself after the dataset ([`data/`](../data/README.md)).

```bash
uv run --project training python -m training.deliver <policy.json> --clip <PoseClip.json> --out <folder> \
  [--motion <RobotMotion.json>] [--scene <scene.json>] [--dataset <dataset.zip>] [--title "Caminar"] [--checkpoints <folder>] [--since <ISO UTC>]
```

- Without `--dataset` it runs `training.rollout` (8 episodes per world) and leaves it in the folder as `dataset.zip`. With `--dataset`, it has to be from this clip and this policy (`clip_id` and `policy_id` in its `meta.json`): if not, it exits without touching the folder.
- `--motion` defaults to `physics/motions/<clip_id>.json`; `--scene`, to `data/scenes/<clip_id>.json` if it exists; `--title`, to the video's name (or "Clip de la cámara").
- `--checkpoints` is the folder of the exported `<prefix>-step-<N>.json`: the ladder takes the ones from this clip that carry `followed_s`. Without it, `checkpoints` stays `[]`. `--since` (the training start time, like the `created_at` of `policy.json`) leaves out the ones left over from an earlier training of the same clip.
- `delivery.json` is deleted at the start and written at the end, whole: if it is there, the rest of the folder is ready. A `scene.json` that no longer belongs is deleted too.
- In `replay.json` row `i` is at (2i + 1)/50 s from the start of the episode; if the dataset's last row fell between two, it is added at the end and is at `seconds` of the episode (where it ended). Its `foot_force` is the peak of the rows it stands for, so that a heel strike (one or two rows of 20 ms) is not lost.

The preloaded walk delivery is in [`data/deliveries/clip_2026-10-23_caminar-perfil_01/`](../data/deliveries/clip_2026-10-23_caminar-perfil_01) (2.4 MB; `replay.json` is 494 KB, 124 KB with gzip):

```bash
uv run --project training python -m training.deliver training/policies/g1-walk.json \
  --clip data/clips/clip_2026-10-23_caminar-perfil_01.json --out data/deliveries/clip_2026-10-23_caminar-perfil_01 --title "Caminar"
```

To regenerate it with the same numbers, without running the 32 episodes again: `--dataset data/deliveries/clip_2026-10-23_caminar-perfil_01/dataset.zip`. The ladder comes from `--checkpoints training/runs/walk-v4` (the exported checkpoints of that run, which are on Pastor's Mac and not versioned): without that folder, the delivery has no ladder.

| World | Episodes | Reach the end (11.85 s) | Seconds: mean (min-max) |
| --- | --- | --- | --- |
| Flat ground | 8 | 0 | 4.1 (3.0-5.0) |
| Stones | 8 | 0 | 3.0 (2.2-5.2) |
| Slippery ground | 8 | 0 | 1.6 (1.2-1.8) |
| Wind | 8 | 0 | 0.9 (0.6-1.2) |

None reaches the end: `g1-walk` follows 3.5 s of the clip from the start and was trained only on flat ground. About 3 of every 4 episodes end because it moved more than 0.6 m away from the person's path, not because it fell (`fell` counts both things, as in training). Its ladder is empty: the `walk-v4` checkpoints were not exported with their `followed_s`.

## The world (`env.py`)

| Piece | What it is | Why |
| --- | --- | --- |
| Model | `physics/models/unitree_g1/scene_mjx.xml`, MuJoCo 3.16.0 | The variant for training (capsules, softer motors), the same version the web runs in WASM |
| Decision | 50 times per second (5 physics steps of 4 ms) | Catches a stumble (a fall lasts ~0.5 s) |
| Action | 29 numbers; each motor's target = standing pose + 0.25 rad × action, within its range | An untrained policy only shakes around the standing pose |
| Reward | Upright 0.4 + height 0.3 + close to the standing pose 0.2 + still 0.1, minus sudden changes | ~1 per step standing; all positive and never below 0, so falling (which ends the episode) is the worst |
| Stillness (`Stance`, off by default) | Quadratic penalty on pelvis turning; penalty on foot speed and reward for keeping them planted, only if there was no push in the last second; weight of the sudden change | `g1-stand` learned to balance by pivoting on one foot at 57°/s because nothing penalized it. A step is how a 250 N push is absorbed (it moves the pelvis at 0.7 m/s, outside the foot): charging for it from step 0 is why `stand-v5` never learned to take it. Quadratic and not `exp`: when saturated it has no gradient |
| Fall | Pelvis below 0.5 m or torso tilted more than 60° | From there the G1 does not get up |
| Pushes | Every 2-4 s (`--push-every`), up to 300 N for 0.1 s, random direction | The web's button pushes 250 N: it is within what was learned. For a still stance, every 4-8 s: with 5-9 pushes per episode it never settles |
| Episode | 20 s, starting from the standing pose ±0.05 rad | It learns to stay up from many poses, not to repeat one |
| Worlds (`--worlds`, [`worlds.py`](worlds.py), off by default) | Each robot lives in a world from `physics/worlds/` (robot i in world i mod n) and on each reset draws friction, mass, motor strength, wind and maximum push within their ranges, with the formulas of the web's `applyWorld()` | A policy that only saw flat ground does not know how to correct itself in wind or on slippery ground (the walk lasts 0.9 s in wind). Pushes come from the world, with `--push-max` as the cap, so it still works as a curriculum |

## To run the policy in the browser (Pastor and César)

`policy.onnx` takes `obs` `[1, 93]` and returns `ctrl` `[1, 29]`: the motor targets, ready for `data.ctrl`. Normalization, scale and ranges are already inside. It has to be called every 20 ms (every 5 physics steps of 4 ms, with `scene_mjx.xml`) and `obs` is built like this, with MuJoCo's `qpos` and `qvel`:

| Indices | Value |
| --- | --- |
| 0-2 | Pelvis angular velocity in its own frame: `qvel[3:6] × 0.25` |
| 3-5 | Gravity seen from the pelvis: `-(2(xz − wy), 2(yz + wx), 1 − 2(x² + y²))` with `qpos[3:7] = (w, x, y, z)` |
| 6-34 | Angles minus the standing pose: `qpos[7:36] − default` |
| 35-63 | Joint velocities: `qvel[6:35] × 0.05` |
| 64-92 | The previous `ctrl` as an action: `(ctrl_anterior − default) / 0.25` (at the start, `ctrl_anterior = default`) |
| 93-95 | With `--sense-velocity` (96 inputs): pelvis linear velocity `(vx, vy, vz)` in the body frame |

`default` is the `ctrl` of the `home` keyframe in `scene_mjx.xml`. The order of the 29 motors is the order of the model's actuators (from the left hip to the right wrist).

## Measured numbers (Mac M2)

| What | Value |
| --- | --- |
| Simulation, 64 robots on 8 cores | 11,400 policy steps per second |
| PPO on CPU vs MPS | 11,200 vs 10,100 steps/s: the network is so small that sending each batch to the GPU costs more than it saves |
| No policy (motors fixed at the standing pose) | Falls in 1 s |
| ONNX vs torch | Same output (max difference 3e-7 rad), 268 KB |
| First training (`stand-v1`, 20 M steps) | 38.5 min |

## Today's policy: `policies/g1-stand.onnx` (Stand v2, 300 M steps)

Trained up to **300 M steps** (`stand-300m`, continuing the line `stand-v1 → stand-v2 → stand-v7b → stand-v7d` with 96-input `--sense-velocity` and the Capture Point term `STANCE_V2`): at 100 M steps it masters flat ground (`4.0 of 4` pushes up to 350 N), and from 100 M to 300 M it trains in the 4 worlds (`plano, piedras, resbaloso, viento`, wind up to 6 m/s and pushes from 50 to 350 N). Evaluated with `evaluate.py`: 5 starts of 20 s, and the web's push (250 N, 0.1 s, on the torso) at 4, 8, 12 and 16 s from the front, left, back and right.

| Policy (`policies/`) | Standing (of 20 s) | 250 N pushes survived (of 4) |
| --- | --- | --- |
| No policy (motors fixed at the standing pose) | 1.1 s | 0 |
| `g1-stand-step-0` (untrained) | 1.1 s | 0 |
| `g1-stand-step-3000000` (v1, 3 M) | 4.2 s | 0 |
| `g1-stand-step-10000000` (10 M) | 11.2 s (20.0 s still) | 1.6 |
| `g1-stand-step-20000768` (v1, 20 M) | 13.4 s | 2.2 |
| `g1-stand-quiet` (`stand-v7b`, 48 M) | 20 s, no turning (0.9°/s) | 3.0 |
| `g1-stand-step-100000000` / `g1-stand-v2` (100 M, `stand-300m`) | **20 s, no turning (0.4°/s), 0.0 steps/s** | **4.0** (4.0 of 4 up to 350 N on flat ground) |
| **`g1-stand-step-300000000` / `g1-stand`** (300 M, 4 worlds) | **20 s, no turning (0.3°/s), 0.0 steps/s** | **4.0** |

With `stand-300m` (`100 M` and `300 M` steps), the G1 no longer has to choose between staying still and taking pushes: thanks to the pelvis linear velocity (`sense_velocity`, 96 inputs) and the Capture Point bonus (`capture=0.05`), it stays planted on both feet (`0.0 steps/s`, `0.3–0.4 °/s` of turning) when calm and takes the exact recovery step when it gets a 250 N push from any of the 4 sides (`4.0 of 4`). Curves: `policies/g1-stand-progress.csv` (v1) and `policies/g1-stand-v2-progress.csv`.
