# Unitree H1

MJCF model of the Unitree H1 (19 joints, no hands) from [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie/tree/main/unitree_h1), commit `98a70c5` (November 3, 2026), unchanged. BSD-3-Clause license from Unitree Robotics, in [`LICENSE`](LICENSE); the original README is in [`MENAGERIE.md`](MENAGERIE.md).

It is Tridi's second humanoid (plan v2, pillar D): a different size from the G1, so that nothing depends on a single robot. It comes with torque motors; `training/robot.py` turns them into PD servos with the gains from [`robots/h1.json`](../../../robots/h1.json).
