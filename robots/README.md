# Robots: a humanoid is a package

Tridi has to work for any humanoid ([`docs/plan-v2.md`](../docs/plan-v2.md), pillar D). The code does not know a robot by the names of its bodies: each robot is a `robots/<id>.json` file that says where its parts are, next to its MuJoCo model in `physics/models/`.

| Field | What it is |
| --- | --- |
| `mjcf` | The scene that is loaded, relative to `physics/models/` (as `policy.json` names it) |
| `keyframe` | The standing pose |
| `actuators` | `position`: already position servos (G1). `torque`: torque motors, which the loader turns into PD servos with the `pd` gains (by joint name), keeping the motor's torque limit. This way every policy sends target angles the same way on any robot |
| `points` | Pelvis, torso, head, feet and hands: a body (`body`) or a geometry (`geom`), with an optional `offset` in the body frame |
| `feet` | The sole geometries of each foot (names), or a body whose collision geometries are the sole |
| `hands` | The hand and its fingers (pending: block 5) |

`training/robot.py` loads them. To check a new one:

```bash
uv run --project training python -m training.robot g1 h1
```

It checks that the parts exist, that the servos hold the pose with the pelvis held (error < 0.1 rad), that the standing pose puts the soles on the floor (± 2 cm), how long it stays standing with no policy and no help (a data point, not a grade) and how many physics steps per second it runs on one core.

## Robots today (2026-11-03, M2 with a training run going on the side)

| Robot | Joints | Height | Pelvis | Leg | Mass | Servos | Error | Sole | Alone, no policy | Steps/s (1 core) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Unitree G1 | 29 | 1.26 m | 0.78 m | 0.75 m | 33.3 kg | ok | 0.011 rad | -0.1 cm | 1.2 s | ~24,000 |
| Unitree H1 | 19 | 1.66 m | 0.98 m | 0.91 m | 51.4 kg | ok | 0.007 rad | -0.1 cm | 1.3 s | ~40,000 |

The H1 is 40 cm taller, weighs 18 kg more and has no wrists or hands: if something works on both, it does not depend on the G1's size. Neither one stays up without a policy (the G1's training servos are soft on purpose), which is why the check holds the pelvis.

## A motion on another robot

```bash
uv run --project training python -m training.retarget training/references/<clip>-balanced.json --to h1
uv run --project training python -m training.balance training/references/<clip>-h1.json
uv run --project training python -m training.feasible training/references/<clip>-h1-balanced.json
```

1. `training.retarget` copies the G1 motion (already cleaned) to the other package: the body points scaled by leg length, the arms by the direction of each segment, the planted feet pinned where they are, and IK. G1 → H1 walk: feet within 0.4 cm, planted foot slipping 0.011 m/s, hands within 1.5-1.8 cm.
2. `training.balance` balances it with that robot's mass (it reads the package; on the G1 it gives exactly the same result as before). H1: ZMP outside the support 61 % → 2 %.
3. `training.feasible` asks the physical questions of C1 and C2 for any robot (on the G1 it matches `training.checks`).

**Walk on the H1 today:** balanced, with no sunken feet and no out-of-range angles, legs within 0.06 rad with the pelvis held; but the feet touch the floor when the reference says so 76 % of the time (C1 asks for 80 %): in ~24 % of the frames the foot stays 2-4 cm above. Not solved.

**Missing** for a new robot to come in "without touching code": `training/env.py` and `imitate.py` (the training) must read the package instead of the G1 names, and direct retargeting from a person to any robot.
