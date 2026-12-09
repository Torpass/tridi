# Technical Evaluation R3: Point and Joint Count of Humanoid Tracking in Tridi (`data/` + `physics/` + `web/`)

> **CONFIDENTIAL / INTERNAL USE (`juanevillam/tridi`)**
> **To:** Juan, Pastor, César and Ale
> **Date:** November 25, 2026
> **Goal:** Evaluate technically whether Tridi's current humanoid tracking scheme (rendered 2D video, 3D skeleton `SkeletonView`, and `PoseClip` v1/v2) uses the right number of points and joints compared with human anatomy and with the real degrees of freedom (DoFs) of the humanoid robots (`Unitree G1` and `Unitree H1`).

> **Evidence convention in this document:**
> - **Measured in Tridi:** exact counts, indices, penalties and lines verified in `data/`, `physics/`, `web/` and `docs/contract.md`.
> - **Literature / biomechanics reference:** anatomical degrees of freedom of the human skeleton (Zatsiorsky / Latash) and the standard SMPL-X / MANO parameterization.

---

## 1. Direct Technical Verdict

> **Short answer:** **YES, the raw point count of Capture 2.0 (`33` body points + `2 × 21` hand points = `75` landmarks in `PoseClip` v2) is quantitatively enough** to imitate the physical joints available on the **`Unitree G1` (`29` actuated DoFs + `22` cosmetic Inspire fingers / `14` Dex3)** and on the **`Unitree H1` (`19` actuated DoFs)**.
>
> **However, the current pipeline does NOT use that capacity correctly and needs 4 concrete architectural adjustments** because: (1) it discards 3D rotations and SMPL-X vertebrae when projecting to `33` positions, (2) it shows incompatible counts between 2D overlays (`22` points), the 3D skeleton (`41 + 42` with `8` synthetic points) and the robot (`29`/`19` DoFs), (3) it turns off the `42` hand joints in mobile capture (`#/camera`), and (4) it does not simulate fingers or neck in physics (`0` actuated DoFs).

---

## 2. Full Stage-by-Stage Audit in Tridi (*Measured in Tridi*)

The following table consolidates the exact counts verified at each stage, from the input video to the actuators in MuJoCo:

| Pipeline Stage | Verified File and Lines | Exact Count and Indices | What Is Discarded or Synthesized |
| :--- | :--- | :--- | :--- |
| **1. 2D detection and tracking** | `data/track.py:1, 33, 58, 87-98` | **`17` COCO keypoints** (`[17, 3]`: `x, y, conf`) with YOLO11-pose + ByteTrack | Person class (`classes=[0]`), `MIN_PRESENCE = 0.2`, *track stitching* (`1,0 s`, `1,0×` height). |
| **2. 3D lifting v1 (Video)** | `data/lift.py:24, 63, 69-70, 183-187, 226-229` | **`12` shared joints** (`COCO_TO_MP`: `{5:11, 6:12, 7:13, 8:14, 9:15, 10:16, 11:23, 12:24, 13:25, 14:26, 15:27, 16:28}`) → **`33` MediaPipe landmarks** (`heavy`) `[F, 33, 4]` + `joints2d [F, 33, 3]` | Face (`0..10`) excluded from `COCO_TO_MP` (`:23`), `MAX_DISAGREEMENT = 0.15` (`:32`), `MIN_VISIBILITY = 0.5` (`:36`), Savitzky-Golay filter `0,4 s / 0,6 s`. |
| **3. Capture 2.0 Body (GVHMR)** | `data/capture2/to_poseclip.py:52-69, 186, 197, 243, 307-312` | SMPL-X produces **`127` joints** `[F, 127, 3]`, `global_orient` (`[F, 3]`, root `1`) + `body_pose` (`[F, 63]` = **`21` joints × 3**) = **`22` body rotations** → mapped to **`33` MediaPipe points** via `MEDIAPIPE_FROM_SMPLX` (`:54-69`) | Collapses eyes (`1-3 → 57`, `4-6 → 56`), mouth (`9-10 → 55`) and **omits** SMPL-X vertebrae (`3, 6, 9`), neck (`12`), head (`15`), clavicles (`13, 14`) and axial twists when filling `joints`. |
| **4. Capture 2.0 Hands (WiLoR)** | `data/capture2/wilor_mac.py:16-18, 69-70, 99-105`; `to_poseclip.py:73-82, 96, 172-232` | **`15` MANO joints per hand** (`[F, 15, 3, 3]`, `2 × 15 = 30`) + wrist orientation + **`21` 3D keypoints per hand** (`2 × 21 = 42`) | Filtered with `MAX_WRIST_IMAGE_DIST = 0.30` (`:96`); they replace the SMPL-X wrists (`20, 21`) and update the MediaPipe tips (`17..22`). |
| **5. `PoseClip` v1 / v2 contract** | `docs/contract.md:45, 53, 59, 63, 86-92, 108-119`; `to_poseclip.py:455-471` | **v1:** `33` MediaPipe points (`[F, 33, 4]`).<br>**v2:** `33 + 2 × 21` = **`75` landmarks** + `foot_contact [F, 2]` + `.npz` with `smplx_betas [10]`, `smplx_transl [F, 3]`, `smplx_global_orient [F, 3]`, `smplx_body_pose [F, 63]`, `smplx_left/right_hand_pose [F, 45]` | A search of the whole repo confirms **0 downstream readers** of the `smplx_*` arrays in `physics/`, `training/` or `web/`. |
| **6. 2D Overlays on Video** | `data/overlay.py:22-25, 65`; `data/live/src/draw.js:4-7, 31`; `web/scripts/make-video-overlay.py:20`; `web/src/video-overlay.js:23-26, 82-87` | **`22` drawn points** (`11..32`: shoulders to toes) and **`18` bones** (`make-video-overlay.py` saves `23` pts `[0, 11..32]`, but `video-overlay.js:83` filters `p < 11`) | No head/neck or spine points, and **0 hand points** (`2 × 21` omitted in the 2D overlay). |
| **7. Live Capture (`#/live` and `#/camera`)** | `web/src/screens/live.js:358-359`; `web/src/screens/phone.js:16-18, 161-162`; `data/live/src/index.js:78, 109-121, 253-266` | **Desktop (`#/live`):** `full` model (`33`) + HandLandmarker (`2 × 21` = `75`, `HAND_TO_WRIST = 0.20`).<br>**Phone (`#/camera`) and small screens (`live.js:359`):** `lite` model (`33`), **`hands: false`** (`480×360`, `24 fps`) | Mobile and small screens fully discard the **42 hand landmarks**. |
| **8. 3D Skeleton Viewer (`SkeletonView`)** | `web/src/skeleton.js:10-35, 114-123, 227-311` | **`41` body points** (`TOTAL_BODY_JOINTS = 41`: `33` MediaPipe + **`8` synthetic trunk points `33..40`** via `mix()`, hiding `11` face points `0..10` and replacing them with `1` head sphere + `1` neck cylinder) + **`42` hand points** (`2 × 21`, wrist `0` hidden); **`39` body bones + `46` hand bones + `1` neck** | The `8` trunk points (`33` sacrum, `34` L3, `35` T8, `36` C7, `37-38` clavicles, `39-40` rib flanks) are linear interpolations (`mix()`) of the hips (`23, 24`) and shoulders (`11, 12`), **not real spine measurements**. |
| **9. Retargeting (`retarget.js`)** | `physics/src/retarget.js:17, 28, 35, 40, 45, 61-75, 80-113, 325-494` | Reads only `33` points + optional `hands` (`2 × 21`). Emits a G1 `qpos` of size **`36`** (`7` floating pelvis + **`29`** joints). Penalties: `JOINT_PENALTY = 0.0005`, `HIP_TWIST = 0.02`, `SHOULDER_TWIST = 0.05` (`0.005` facing front), `WRIST_ROLL = 0.02`, `WAIST_TWIST = 0.2` | Rebuilds every angle with 6-iteration coordinate-descent IK over 3D positions, ignoring `smplx_body_pose`. Line `:17`: no physical head or fingers. |
| **10. Physical Robots and Cosmetic Hands** | `physics/models/unitree_g1/g1_mjx.xml:366-400`; `physics/models/unitree_h1/h1.xml:67-242`; `physics/models/inspire/hands.json:8-238`; `physics/models/dex3/hands.json:17-400`; `physics/src/fingers.js:17-32`; `physics/src/dex3.js:1-117`; `physics/src/index.js:43-49, 306-319` | **Unitree G1:** **`29` actuated DoFs** (`6×2` legs + `3` waist + `7×2` arms), **`0` neck/head**, **`0` toes**, **`0` physical fingers**. Visual cosmetic hands: **Inspire (`2 × 11 = 22` DoFs)** or **Dex3 (`2 × 7 = 14` DoFs)**.<br>**Unitree H1:** **`19` actuated DoFs** (`5×2` legs without `ankle_roll` + `1` torso yaw without `waist_roll/pitch` + `4×2` arms without wrists), **`0` neck/head**, **`0` toes**, **`0` hands**. | `dex3.js:3-4`: `"Only drawn: the physics model and the policies keep the 29 joints without hands"`. The Inspire/Dex3 hands only rotate visual Three.js groups, with no collision or torques in MuJoCo. H1 has no dedicated retargeter. |

---

## 3. Comparison Against Human Anatomy and Robot Degrees of Freedom

| Anatomical / Joint Domain | Human Anatomy (*Literature reference*) | Tracking in Tridi (`PoseClip` v2 / `SkeletonView`) (*Measured in Tridi*) | `Unitree G1` (`g1_mjx.xml` + Inspire) (*Measured in Tridi*) | `Unitree H1` (`h1.xml`) (*Measured in Tridi*) | Real Gap |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Full skeleton (total kinematic DoFs)** | **`~244` DoFs** (147–148 joints; Zatsiorsky / Latash) | `75` landmarks (`33 + 2×21`) / `83` visual nodes (`41 + 42`) | **`29` physical DoFs** + `22` cosmetic | **`19` physical DoFs** | The reduction from `~244 → 29/19` is set by the robot hardware, not by a lack of landmarks. |
| **Functional macro-joints (locomotion + arms)** | **`~40–50` primary DoFs** | `33` body landmarks (`22` rotations in the SMPL-X `.npz`) | **`29` DoFs** (`12` legs + `3` waist + `14` arms) | **`19` DoFs** (`10` legs + `1` torso + `8` arms) | `33` points are enough for `29/19` DoFs if the axial rotations are kept. |
| **Spine and trunk** | `~24` mobile vertebrae (`~50+` micro-DoFs; `3–6` macro DoFs) | `0` vertebrae measured in `joints` (they come from SMPL-X `3,6,9` but are discarded; `SkeletonView` interpolates `8` with `mix()`) | **`3` DoFs** in a single joint (waist `yaw, roll, pitch`) | **`1` DoF** (`torso` yaw only; no pitch or roll) | On G1 it is enough to orient the shoulders relative to the hips; the `8` vertebrae of `SkeletonView` are cosmetic. |
| **Head and neck** | `~7` cervical DoFs (`3` macro: yaw, pitch, roll) | `11` face pts (`0..10` MediaPipe) → `1` head + `1` neck in `SkeletonView`; `0` pts in the 2D overlay (`11..32`) | **`0` DoFs** (rigid head fixed to `torso_link`) | **`0` DoFs** (no neck joint) | The hardware does not move the head (`retarget.js:17`). |
| **Legs and feet** | `~14+` macro DoFs (not counting foot phalanges) | `12` pts (`23..32` + hip/knee/ankle/heel/toe) | **`12` DoFs** (`6×2`: hip `3`, knee `1`, ankle `2`; **`0` toes**) | **`10` DoFs** (`5×2`: no `ankle_roll`; **`0` toes**) | Enough in `PoseClip`; heel+toe (`29..32`) allow detecting `foot_contact`. |
| **Hands and fingers** | **`~20–27` DoFs per hand** (`40–54` both hands) | **`42` landmarks** (`2 × 21` WiLoR / MediaPipe) + **`30` MANO rotations** (`2 × 15`) in the `.npz` | **`0` physical DoFs** (`22` Inspire / `14` Dex3 only visual in Three.js) | **`0` DoFs** (neither physical nor visual) | Enough in Capture 2.0 desktop; **missing in `#/camera`** and **missing in MuJoCo physics**. |

---

## 4. The 4 Architectural Gaps and the Concrete Adjustments Required

Although the nominal count `33 + 2 × 21 = 75` points is **correct and enough** in order of magnitude, the real data in the repository reveal **four misalignments** that explain why some gestures (arm/waist twists, side views, mobile capture and contact manipulation) lose fidelity:

### 4.1 Loss of SMPL-X rotations and spine when projecting to `33` points (`to_poseclip.py` → `retarget.js`)
- **Finding (*Measured in Tridi*):** `GVHMR + WiLoR` compute the real 3D angles precisely in `smplx_body_pose` (`[F, 63]` = 21 joints × 3 axes) and `smplx_global_orient` (`[F, 3]`), including vertebrae (`3, 6, 9`), neck (`12`), head (`15`), clavicles (`13, 14`) and the axial twists of humerus/femur/forearm. However, `data/capture2/to_poseclip.py:54-69` projects those results to `33` Cartesian positions (`MEDIAPIPE_FROM_SMPLX`), and **`grep` over the whole repository confirms `0` readers of `smplx_*` in `physics/`, `training/` and `web/`**.
- **Consequence:** `physics/src/retarget.js` has to re-invent the axial twists from points in space using heuristic penalties (`WAIST_TWIST_PENALTY = 0.2`, `SHOULDER_TWIST_PENALTY = 0.05`, `HIP_TWIST_PENALTY = 0.02`), which degrades fast wrist/arm turns and trunk twists. In addition, `SkeletonView` (`web/src/skeleton.js:243-252`) builds `8` trunk points (`33..40`) by linear interpolation `mix()`, showing a visually rigid lumbar/thoracic curve instead of using the real SMPL-X vertebrae.
- **Recommended adjustment:** Add a direct rotational retargeting path in `retarget.js` when the clip contains `smplx_body_pose` / `smplx_global_orient` (mapping the SMPL-X rotations of shoulders, elbows, wrists, hips and waist directly to the G1 axes before the IK refinement), and fill the trunk points (`33..36`) of `SkeletonView` with the real SMPL-X nodes `3, 6, 9, 12` when they exist in v2.

### 4.2 Visual mismatch between 2D Overlays (`22` pts), `SkeletonView` (`41 + 42`) and Robot (`29`/`19` DoFs)
- **Finding (*Measured in Tridi*):** The 2D overlays on the video (`data/overlay.py:22-25`, `data/live/src/draw.js:4-7`, `web/src/video-overlay.js:82-87`) draw only **`22` points (`11..32`) and `18` bones** (omitting head/eyes/mouth and the `42` hand joints), while the 3D panel next to it (`SkeletonView`) draws **`41 + 42 = 83` nodes (`39 + 46 + 1 = 86` bones)** with a multi-segment torso, articulated head/neck and full fingers.
- **Consequence:** The user sees that the 2D capture "has no hands or head", that the 3D skeleton "does have a multi-vertebra spine and neck", and then sees that the G1 in MuJoCo does not turn its head or bend its back in parts (`3` DoFs in the waist, `0` in the neck).
- **Recommended adjustment:** Also draw the hand landmarks (`2 × 21`) and a minimal head marker (`nose` `0` + `ears` `7,8`) in the 2D overlays when they are present in the clip (`hands !== null`), and clearly document/label in Studio the synthetic or cosmetic degrees versus the robot's actuated degrees.

### 4.3 Physical ceiling of the hardware: `0` physical DoFs for fingers, neck and toes, plus the `H1` gap
- **Finding (*Measured in Tridi*):**
  - The **`Unitree G1`** in `g1_mjx.xml` has **`0` neck/head DoFs**, **`0` toe DoFs** and **`0` actuated finger DoFs in physics** (`fingers.js` and `dex3.js` only move visual Three.js meshes; the contact simulator sees a single rigid palm capsule/sphere).
  - The **`Unitree H1`** (`h1.xml`) has only **`19` DoFs**: it lacks `ankle_roll` (`2` DoFs), `waist_roll` and `waist_pitch` (`2` DoFs), and the **6 wrist joints** (`3 × 2`), and it also has no retargeter of its own and no visual hands.
- **Consequence:** No increase in the number of points of the human tracker will make the G1 move its head or physically grasp an object with its fingers if the bodies/actuators do not exist in the MJCF.
- **Recommended adjustment:** For **locomotion and open gestures**, `29` DoFs + cosmetic Inspire hands (`22` visual DoFs) is the right combination. When Tridi moves to **fine-contact manipulation policies (grasping cups, tools or knobs)**, it will be mandatory to enable the physical `Inspire` or `Dex3` joints inside the MuJoCo XML with explicit friction `<pair>` entries on the phalanges — at that point the `2 × 21 = 42` `WiLoR` points already captured by `PoseClip` v2 will start feeding real physical control.

### 4.4 Mobile blind spot (`#/camera`) and scale errors in v1 (`MediaPipe` only)
- **Finding (*Measured in Tridi*):** In remote phone capture (`web/src/screens/phone.js:161-162`) and on small screens (`web/src/screens/live.js:359`), Tridi sets `model: 'lite'` (`480×360`, `24 fps`) and **`hands: false`** to save bandwidth and compute. At the same time, v1 capture (`data/lift.py`) with plain MediaPipe suffers global scale errors of `10–20 %` (`data/README.md:99`) and depth collapse in frontal shots (`data/README.md:97`).
- **Consequence:** Any session recorded from `#/camera` sends only `33` points (`0` hand/finger joints), degrading wrist quality and leaving the `22` cosmetic Inspire DoFs idle.
- **Recommended adjustment:** Keep `hands: false` by default in `#/camera` for smooth `24 fps` locomotion, but add an explicit **"Hands / Manipulation (`+42` pts)"** toggle when the user records close-range upper-body tasks; and prefer `Capture 2.0` (`GVHMR + WiLoR`) over `lift.py` v1 whenever a GPU server is available.

---

## 5. Final Conclusion

| Question | Technical Verdict |
| :--- | :--- |
| **Does Tridi use the right number of points/joints today?** | **YES in raw count (`33` body + `2 × 21` hands = `75` points in `PoseClip` v2)** against the `29` actuated DoFs (+ `22` visual fingers) of the `Unitree G1` and the `19` DoFs of the `Unitree H1`. Adding more Cartesian body keypoints (e.g. 60+ optical markers) would not unlock more joints on G1/H1. |
| **What is missing for full fidelity?** | **4 wiring and fidelity adjustments, not point-count ones:** (1) read `smplx_body_pose` / `smplx_global_orient` directly in `retarget.js` and use real vertebrae in `SkeletonView`; (2) align the 2D overlays (`22` pts) with head/hands when they exist; (3) add physical finger actuators (`Dex3`/`Inspire`) to the MJCF when grasping tasks are trained; and (4) enable an optional `hands: true` mode in `#/camera` for close-range manipulation. |
