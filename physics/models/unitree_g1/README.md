# Unitree G1

MJCF model of the Unitree G1 (29 joints, no hands) from [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie/tree/main/unitree_g1), commit `f3b6013` (October 23, 2026), unchanged. BSD-3-Clause license from Unitree Robotics, in [`LICENSE`](LICENSE).

| File | What for |
| --- | --- |
| `scene.xml` + `g1.xml` | What you see today: collisions with the meshes and stiff motors (`kp=500`), which keep the robot standing without a policy |
| `scene_mjx.xml` + `g1_mjx.xml` | For training: collisions with capsules and spheres, 4 ms steps and softer motors (`kp=75` on most joints), meant to be driven by a policy; includes the `home` keyframe |
| `assets/` | The 35 meshes those two models use (the hand meshes were left out) |
