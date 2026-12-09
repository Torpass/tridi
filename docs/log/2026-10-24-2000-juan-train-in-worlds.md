---
person: Juan
branch: juan/camara-telefono
session: bff48bc3-18e3-4671-a686-8a7c2b44ea8f
started: 2026-10-24 20:00
status: closed
---

# Training in the four worlds (ENT-3)

## Goal

Make the robot correct itself faster and hold up longer without falling. Teaching it to get up from the floor was ruled out: it costs 100-500 M steps and does not fit in the hackathon.

## What was done

- `training/worlds.py`: the worlds from `physics/worlds/` in Python (friction, mass, motors, wind, pushes, stones scene), with the formulas from `applyWorld()`. They come out of `rollout.py`, which now imports them.
- `ppo.py --worlds plano,piedras,resbaloso,viento`: each robot lives in one world (robot i → world i mod n) and on every reset draws new values within its ranges. It works for `stand` and for `mimic`. The pushes come from the world, with `--push-max` as a cap (curriculum).
- The checkpoint stores `worlds`, and `export.py` writes it to `policy.json` (the old ones still say `["plano"]`).
- `ppo.py --wind-max`: cap on the wind of all worlds (m/s), to bring it in gradually.
- Run `stand-worlds-v1`: continues `g1-stand-quiet` (`stand-v7b` @ 8 M) with the same stillness terms, 12 M steps in the 4 worlds.

## What worked

- `rollout.py` gives the same as before with `g1-walk` (flat 4.1 s, stones 3.0, slippery 1.6, wind 0.8): the refactor did not change the dataset.
- Smoke test of 40 k steps with `--worlds` in `stand` and `mimic`: it runs, exports, and `policy.json` carries the 4 worlds.
- Baseline of today's policies in the worlds (8 episodes of 20 s with pushes): `g1-stand-quiet` holds 8/8 on flat, 7/8 on stones, 7/8 on slippery and **3/8 with wind** (mean 8.8 s). Wind is the weak spot.

## What did not work

- The walk cannot be retrained with worlds from this Mac: its `.pt` files (`walk-v4`) are on Pastor's, and the ONNX is no good for `--init`.

- `stand-worlds-v1` (25.7 min) does not beat `g1-stand-quiet`. Measured with 16 episodes of 20 s per world, they hold for 20 s:

  | World | `g1-stand-quiet` | v1 @ 10 M | v1 @ 12 M (final) |
  | --- | --- | --- | --- |
  | Flat | 15/16 | 14/16 | 6/16 |
  | Stones | 15/16 | 14/16 | 9/16 |
  | Slippery | 15/16 | 11/16 | 5/16 |
  | Wind | 4/16 (6.9 s) | 5/16 (8.7 s) | 1/16 (2.7 s) |

  The curve rises up to ~1.5 M (20 s episode) and then oscillates and degrades (8-12 M: episodes of 7-12 s). Suspicion: wind of up to 14 m/s (~59 N constant) is almost impossible for a still posture and destabilizes everything else, and `--std 0.3` reopened too much exploration on an already tuned policy. It is not exported.

- `stand-worlds-v2` (in stages, without `--std`): A with wind ≤6 m/s (6 M steps, 11.4 min, from `stand-v7b` @ 8 M) and B with ≤10 m/s (6 M more, from the end of A). It does not win either, with the same measurement:

  | World | `g1-stand-quiet` | v2a @ 4 M | v2a @ 6 M | v2b @ 2 M | v2b @ 6 M |
  | --- | --- | --- | --- | --- | --- |
  | Flat | 15/16 | 12/16 | 12/16 | 11/16 | 8/16 |
  | Stones | 15/16 | 13/16 | 11/16 | 6/16 | 11/16 |
  | Slippery | 15/16 | 12/16 | 12/16 | 12/16 | 12/16 |
  | Wind | 4/16 | 3/16 | 0/16 | 2/16 | 2/16 |

  With mild wind it loses less on the floors than v1, but it always stays below today's policy, and with full wind it gets worse: it practiced with a milder one. Further tuning an already tuned policy with the stillness terms seems to take it apart: even flat drops from 15/16 to 11-12/16 in the first 2 M steps.

## Decisions

- No run is exported: `g1-stand-quiet` remains the standing policy. The code stays (`--worlds`, `--wind-max`), which also works for the walk.

- Each robot stays in one world and draws within it (it does not change world on every reset): the stones scene is a different MuJoCo model, and loading it on every reset would be slow.

## Next

- If we try again: train with worlds from `g1-stand` (without stillness terms) or from scratch (20 M steps, ~40 min), and add the stillness afterward; or lower the learning rate when continuing. The measurement is in the session (8-16 episodes of 20 s per world with `StandInWorld`); it still needs to go into `evaluate.py`.
- Pastor: retrain the walk with `--worlds` and `--push-max 100` from `walk-v4`.
