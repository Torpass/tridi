# Unitree Dex3-1 (G1 hands)

The three-finger hands of the G1 from [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie/tree/main/unitree_g1), commit `f3b6013`, the same one as the G1 in `../unitree_g1`. BSD-3-Clause license from Unitree Robotics, in [`LICENSE`](LICENSE).

They are only drawn: in Live they replace the rubber hands while the robot copies a person (`src/dex3.js`), with the fingers taken from the person's (`src/fingers.js`). The physics model and the policies stay with the 29 joints without hands.

| File | What it is |
| --- | --- |
| `g1_with_hands.xml` | The Menagerie MJCF, unchanged: where the chains come from |
| `hands.json` | Per hand, the palm and the 7 finger bodies (position, orientation, axis and range of each joint, mesh), generated with `python -I scripts/make_dex3_hands.py` |
| `assets/` | The 16 hand meshes (palm, thumb ×3, index ×2, middle ×2, per side), simplified to one fifth with `scripts/decimate_meshes.py models/dex3/assets`: 16,3 → 3,3 MB |

Three fingers per hand: thumb, index and middle. The middle finger follows the person's middle, ring and little fingers together.
