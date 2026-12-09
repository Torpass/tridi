# Technical Research R2: Generating Simulatable 3D Environments from Photos with a Local Neural Network (`data/` + `physics/` + `web/`)

> **CONFIDENTIAL / INTERNAL USE (`juanevillam/tridi`)**
> **To:** Juan, Pastor, César and Ale
> **Date:** November 25, 2026
> **Goal:** Evaluate the technical viability of, and propose an executable architecture with, local neural networks (without relying on constant calls to external cloud LLMs) to turn photos of streets (e.g. Street View) or interiors (kitchens, warehouses, workshops) into visually realistic 3D environments (`.glb`) that can be physically simulated in MuJoCo (`<geom>` + `<pair>`).

> **Evidence convention in this document:**
> - **Measured in Tridi:** values inspected in `data/scene.py`, `physics/src/scenes.js`, `g1_mjx.xml`, `web/src/landing/city.js`, `data/server.py`, `data/capture2/README.md` and the local hardware (`sysctl` / `sw_vers`).
> - **Literature / model reference:** published parameter sizes, VRAM and latencies of vision/3D models (`Depth Anything V2`, `UniDepth`, `Metric3D v2`, `DUSt3R`, `MASt3R`, `VGGT`, `YOLO-World`, `Florence-2`, `SAM 2`, `2DGS`, `SuGaR`, `TripoSR`, `TRELLIS.2`, `Hunyuan3D-2`, `CoACD`).
> - **Engineering estimate on M2 16 GB:** latency and memory projections on Tridi's current Apple M2, based on the real constraints seen in `gvhmr_mac.py` and `wilor_mac.py`.

---

## 1. Baseline in Tridi and Simulation and Deployment Constraints

### 1.1 What `data/scene.py` does today and why it does not scale to arbitrary photos (*Measured in Tridi*)

The current scene extractor (`data/scene.py`) was designed only as a geometric proxy around a human walking in a video:
- **Model and input:** it runs `yolo11m.pt` (`MIN_CONFIDENCE = 0.35`, `data/scene.py:34, 38`) only on **frame 0** of the video (`read_frame(video, int(lifted.frame_index[0]))` in `data/scene.py:300`).
- **No depth model (`"plain geometry, no depth model"`, `scene.py:4`):** it estimates the floor plane `(n, d)` by averaging the first `FLOOR_WINDOW_S = 0.5 s` (`scene.py:85, 118-134`) from the subject's foot points (`FEET = (27..32)`) and the torso-hip height of the `PoseClip`.
- **Ray-to-floor projection and a fixed table:** it only recognizes **15 COCO classes** in `KINDS` (`chair`, `couch`, `bed`, `dining table`, `toilet`, `refrigerator`, `oven`, `sink`, `bench`, `potted plant`, `suitcase`, `fire hydrant`, `bicycle`, `motorcycle`, `car`, `scene.py:57-76`) with hardcoded depth (e.g. `chair: 0.5 m`, `refrigerator: 0.7 m`, `car: 1.8 m`) and a tiled-floor heuristic (`TILE_ROOMS = {"refrigerator", "oven", "sink", "toilet"}` → `friction_hint = 0.6`, `scene.py:80-81`). It projects the base of the bounding box up to `MAX_DISTANCE_M = 15.0 m` (`scene.py:101`), discards objects cut off at the bottom edge (`EDGE_PX = 2`, `scene.py:88, 207-209`), does not know the furniture's `yaw`, and clears the human's path using `PATH_CLEARANCE_M = 0.35 m` (`MAX_SHIFT_M = 3.0 m`, `scene.py:96-97, 232-243`).
- **Gap versus Street View and real interiors:** In a Google Street View photo or a photo of an empty kitchen **there is no person in frame**, so `floor_plane()` fails completely. In addition, AABB boxes do not represent concave geometry (open doors, space under tables, L-shaped counters, sidewalks with steps).

### 1.2 Mandatory MuJoCo physics contract (`physics/src/scenes.js` and `g1_mjx.xml`) (*Measured in Tridi*)

A common mistake when thinking about 3D environments from photos is to assume that loading a photogrammetric `.glb` into MuJoCo is enough. Tridi's physics stack explicitly prevents this, for two verified reasons:
1. **Collision through explicit pairs (`physics/models/unitree_g1/g1_mjx.xml:23-24`, `scene_mjx.xml:26-111`):** The G1 model turns off global bitmask collisions (`<geom condim="1" contype="0" conaffinity="0"/>`) and names its physical bodies `*_collision` (`pelvis_collision`, `left_foot_box_collision`, `left_foot1..3_collision`, `torso_collision`, `head_collision`, `left_hand_collision`, etc.).
2. **Injection in `physics/src/scenes.js:6-8, 75-117`:** `collisionGeoms(robotXml)` extracts every `*_collision` and `placeXml()` generates a `<pair geom1="${r}" geom2="${name}" condim="3" friction="${mu} ${mu}"/>` between **each robot geom and each scene geom** (plus pairs against `floor` / `stones` if `movable: true`).
3. **Visual/physical decoupling already validated (`scenes.js:58-70`, `web/src/props.js`):** For the sit-down clip (`SIT_CHAIR_SCENE`), Tridi already separates the visual `.glb` (`furniture/chair.glb`, `11 KB`) from two transparent physical primitives (`silla_asiento` + `silla_respaldo` with `rgba` alpha `0`). Also, MuJoCo wraps any single mesh in its **global convex hull** if it is not decomposed into convex pieces, which would block room interiors or the space under tables.

### 1.3 WebGL, CDN and Local Hardware Budget (*Measured in Tridi*)

- **Render and shadows (`physics/src/viewer.js:38-43`, `web/src/landing/city.js:44-49, 448-455, 575-594`):** `RobotView` already owns the only directional light with a shadow map (`this.sun`, `2048×2048` `PCFShadowMap`). Every new environment must use `castShadow = false` on bulk/distant architecture (or a single shadow on `this.sun`), generate ambient lighting with a single `PMREMGenerator(renderer)`, free geometries/materials/textures in `undress()` and respect the `KEEP_CLEAR` corridors (`x ∈ [-9, 12], z ∈ [-7, 1.6]` and `x ∈ [-2.5, 12], z ∈ [-7, 5.8]` on the landing).
- **Cloudflare Pages limits (`docs/audit-playbook.md:21`, `web/public/_headers:11-12`):** maximum **`25 MiB` per file**; `/models/*` is served with immutable cache (`max-age=31536000, immutable`). The current `23` `.glb` files in `web/public/models/kenney/` weigh `1,59 MB` (`1,6 MB`) in total and range over `5,3 KB–162,5 KB` (`commercial/building-g.glb` = `166.356 B` = `162,5 KB`), while the subset of `10` furniture pieces in `web/public/models/kenney/furniture/` ranges over `5,3 KB–53,1 KB`.
- **Current local hardware and the PyTorch MPS bottleneck (`sysctl`, `data/server.py`, `data/capture2/README.md`):**
  - Verified machine: **`Apple M2`, `8` cores, `16 GB` of unified RAM (`17.179.869.184 B`), `macOS 27.2.1`**.
  - `data/server.py:52-60, 191-193` runs a queue with **a single worker (`work`)** behind a `cloudflared` tunnel (`data/serve.sh`).
  - `data/capture2/gvhmr_mac.py:87-95` and `wilor_mac.py:60-62` document that `torch==2.3.1` on MPS aborts on complex slicing operations (`subRange.start + subRange.length`), forcing heavy transformer heads to run on CPU (`~0,6 s/frame` WiLoR).

---

## 2. Proposed Architecture: Local 4-Stage Neural Pipeline (Zero External LLMs)

To turn **1 to N photos** (panoramic/multi-angle Street View or a residential/industrial interior) into a double package —**a PBR `.glb` mesh optimized for Three.js + a MuJoCo scene (`Scenes` JSON + MJCF convex colliders)**— without relying on cloud LLM APIs, the architecture is split into **4 local, deterministic and neural stages**:

```text
Input photos (1 monocular image or 2–16 Street View / interior views)
   │
   ▼ [Stage A: Metric Geometry and Floor Plane]
   │  • Multi-view: VGGT (or MASt3R/DUSt3R) → camera poses + dense pointmap
   │  • Monocular: Depth Anything V2 + UniDepth / Metric3D v2 (+ canonical scale)
   │  • RANSAC of the dominant plane + gravity normal → floor z = 0 and height
   │
   ▼ [Stage B: Open-Vocab Semantics + Local Physics Prior (Zero Cloud LLMs)]
   │  • Detection: YOLO-World / Florence-2 (Base 230M)
   │  • Instance masks: SAM 2 (Tiny/Small) projected onto the 3D point cloud
   │  • Local deterministic lookup: class → {friction, mass, density, mobility}
   │
   ▼ [Stage C: Visual Reconstruction and Occlusion Completion]
   │  • Multi-view scene: 2DGS / SuGaR → TSDF/Poisson → decimated PBR .glb
   │  • Occluded/monocular objects: TRELLIS.2 / TripoSR → .glb per instance
   │  • Draco / KTX2 compression (< 5–15 MiB total, Cloudflare limit < 25 MiB)
   │
   ▼ [Stage D: MuJoCo Collision Synthesis and Walkable Corridor]
      • Simple objects (boxes/cylinders/counters): minimal OBB / cylinder fit
      • Concave geometry (gaps, chairs, sidewalks, doors): CoACD → convex hulls
      • Output: Scenes JSON (docs/contract.md) + placeXml() with explicit <pair>
```

### 2.1 Technical detail per stage

#### Stage A — Metric Geometry, Scale and Gravity Alignment (`z = 0`)
- **Multi-view case (2–16 photos, e.g. a kitchen sweep or Street View angles):**
  - **`VGGT` (CVPR 2025, *Literature reference*):** feed-forward transformer that predicts, in a single pass, intrinsic/extrinsic cameras, depth maps and a 3D point cloud (`~0,2–0,5 s` for ~10 images on an A100 with FlashAttention; quadratic $O(N^2)$ scaling, mitigated with windows on `12 GB` GPUs).
  - **Stable alternative on mid-range hardware: `DUSt3R` / `MASt3R` (*Literature reference*):** dense pairwise matching + global alignment (`~9+ s` for ~10 images on GPU), less sensitive to per-frame memory than `VGGT` without chunking.
- **Monocular case (a single Street View or room photo):**
  - **`Depth Anything V2` (*Literature reference*):** ViT-S (`~25M`, `~0,6 GB` VRAM), ViT-B (`~98M`, `~1,2 GB`), ViT-L (`~335M`, `~2,3 GB`). Its standard ViT blocks run well on Apple Silicon MPS/CoreML, although it produces **relative** (affine) depth, not absolute metric depth.
  - **`UniDepth` v1/v2 (`~300M+`, `4–8+ GB` VRAM) or `Metric3D v2` (`200M–600M+`, `4,2–10+ GB` VRAM, *Literature reference*):** predict **metric depth in meters** and camera intrinsics without knowing the focal length beforehand; their cross-attention/canonical-transform blocks are heavier on Apple Silicon MPS than on CUDA.
- **Physical alignment:** A classic geometric step (Open3D / NumPy **RANSAC** over surface normals close to the vertical estimated from vanishing lines / horizon) sets the floor plane at `z = 0`, removing the current dependency of `data/scene.py` on visible human feet.

#### Stage B — Local Open-Vocab Semantics and Deterministic Physics Table (No External LLMs)
To assign **mass, friction, restitution and mobility** without querying an LLM for each photo:
1. **Local open detection:** **`YOLO-World`** (`~10M–100M+` params, `2–6 GB` VRAM, `50–120+ FPS` on GPU) or **`Florence-2-base`** (`230M`, `~1–1,5 GB` VRAM, `~200–650 ms`/image on GPU) detect classes beyond the 15 COCO ones (e.g. `curb`, `sidewalk`, `cabinet`, `kitchen island`, `stairs`, `tree trunk`, `bollard`, `cardboard box`, `pallet`).
2. **Precise segmentation:** **`SAM 2`** (`Tiny 38,9M` or `Small 46M`, `4–8 GB` VRAM; `Base+ 80,8M`; `Large 224,4M` `12–16+ GB` VRAM) cuts the exact mask of each object so only its 3D depth pixels are projected, avoiding contaminating the point cloud with the background.
3. **Local deterministic physics-property engine (zero tokens, 0 ms of network):** a local structured dictionary (a direct extension of `KINDS` and `TILE_ROOMS` in `data/scene.py:57-81`) maps `(semantic_label, measured_3D_volume)` to MuJoCo parameters:
   - **Friction (`mu`):** asphalt/concrete `0,90–1,0`; dry wood `0,75`; tile/ceramic (`TILE_ROOMS`) `0,60`; painted metal `0,45`; puddle/ice `0,25–0,35`.
   - **Mass and mobility:** structural objects (`wall`, `counter`, `island`, `refrigerator`, `curb`, `lamp_post`, `tree`) are marked `movable: false`; furniture/loads (`chair`, `box`, `suitcase`, `trash_bin`) compute mass as $\max(m_{\min},\, \rho_{\text{class}} \cdot V_{\text{occ}})$ with a `freejoint`.

#### Stage C — Visual Reconstruction and Occlusion Completion (`.glb`)
- **Full scene (multi-view):** **`2DGS`** (2D Gaussian Splatting) or **`SuGaR`** (*Literature reference*) align the splats to flat/curved surfaces and extract an explicit mesh via TSDF fusion / Marching Cubes / Poisson (`minutes` per scene on `12–24 GB` CUDA VRAM), textured in PBR and decimated for Three.js.
- **Completion of occluded objects (monocular, or the unseen back side):**
  - **`TripoSR`** (*Literature reference*): `~6 GB` VRAM, `< 0,5 s` on an A100 / `~2–5 s` on a consumer GPU; generates a fast mesh with vertex colors/basic texture (no full PBR).
  - **`TRELLIS` / `TRELLIS.2`** (*Literature reference*, MIT license): generation through structured voxels (`O-Voxel`); `TRELLIS` ~`16 GB` VRAM, `TRELLIS.2` (`4B`) recommends `24 GB` (`8–12 GB` with *offloading*/slicing), `~45–120 s` on an RTX 4090 (`~3–60 s` on an H100), exports **native PBR `.glb`**.
  - **`Hunyuan3D-2 / 2.1`** (*Literature reference*): shape DiT (`~10 GB` VRAM) + multi-view PBR painting (`~21 GB` VRAM, up to `~29 GB` combined without offloading), `~2–5 min` per object and a restrictive community license.
- **Mandatory post-processing for `web/`:** decimation (`quadric edge collapse`), `KTX2`/`WebP` texture packing and Draco geometry, keeping the per-scene bundle well below the `25 MiB` Cloudflare Pages limit (`docs/audit-playbook.md:21`) and compatible with `PMREMGenerator` + the single `this.sun` light of `RobotView`.

#### Stage D — MuJoCo Collision Synthesis (`CoACD` + `scenes.js`)
1. **Geometric classification:** Simple convex objects (straight counter, box, post, refrigerator) are fitted with an **OBB** (Oriented Bounding Box) or a **minimal cylinder** — exact, fast and with $O(1)$ cost in the contact solver.
2. **Convex decomposition (`CoACD`):** For concave geometry (chairs with a backrest and legs, tables you can pass under, steps, L-shaped walls or sidewalks with a drop), **`CoACD`** (*Collision-Aware Concave Decomposition*, available via `coacd` + `obj2mjcf`) splits the mesh into a minimal set of **non-self-intersecting convex hulls**.
3. **Output compatible with `g1_mjx.xml`:** The generator emits the pieces in the `Scenes` format (`docs/contract.md:433-470`) or as invisible `<geom type="mesh" ... rgba="... 0"/>` aligned with the visual `.glb` (the same pattern validated in `SIT_CHAIR_SCENE`), registering the explicit `<pair>` entries in `scenes.js:87-117` and checking clear zones equivalent to `KEEP_CLEAR` (`city.js:44-47`) or `PATH_CLEARANCE_M` (`scene.py:96`).

---

## 3. Honest Hardware Analysis: 2 Operating Profiles and Real Viability

Separating what runs today on Juan's hardware from what needs a dedicated CUDA GPU is critical to avoid promising unrealistic latencies.

| Dimension | Profile 1: Fast Local Proxy on **Apple M2 (16 GB RAM)** *(Tridi's current hardware)* | Profile 2: Local Workstation / Node with a **CUDA GPU (12–24 GB VRAM, e.g. RTX 3090/4090)** |
| :--- | :--- | :--- |
| **Stage A (Geometry)** | `Depth Anything V2 Small/Base` (`~25M–98M`, `0,6–1,2 GB`) + scale calibration from priors + RANSAC `z=0` | `VGGT` (`~10` views) or `MASt3R` + `UniDepth v2` / `Metric3D v2` (`4–10 GB` VRAM) |
| **Stage B (Semantics)** | `YOLO-World` or `Florence-2-base` (`230M`, `~1–1,5 GB`) + `SAM 2 Tiny/Small` (`39M–46M`, `4–8 GB`) + local physics table | `Florence-2-large` (`770M`) + `SAM 2 Base+/Large` (`8–16 GB` VRAM) + local physics table |
| **Stage C (Visual Mesh)** | **No heavy neural reconstruction:** texture projection onto primitives/heightfield or reusable local `.glb` assets (Kenney style) | `2DGS` / `SuGaR` for the scene mesh + `TRELLIS.2` (MIT, PBR `.glb`, `16–24 GB` VRAM) or `TripoSR` (`6 GB` VRAM) for objects |
| **Stage D (MuJoCo Physics)** | RANSAC plane + OBB/cylinder fit + fast `CoACD` on a proxy mesh (`CPU 8 cores`) | High-resolution `CoACD` on concave pieces + `<geom>`/`<pair>` in `scenes.js` |
| **Peak memory** | `~6–10 GB` unified (fits in `16 GB` while keeping the `data/server.py` server running) | `12–24 GB` VRAM (with sequential per-stage offloading if VRAM = `12 GB`) |
| **Latency per scene** | **`~2–8 s` per scene** *(Engineering estimate on M2 16 GB)* | **`~30 s–4 min` per scene** *(Literature/model reference; dominated by `2DGS` and `TRELLIS.2`)* |
| **Viability** | **VIABLE TODAY** as a better replacement for `data/scene.py` (works with no human in frame, estimates depth and floor). | **VIABLE ON A DEDICATED WORKSTATION** for photorealistic PBR reconstruction from photos. |
| **What is NOT viable here** | **`2DGS`, `TRELLIS.2` (`4B`) and `Hunyuan3D-2.1` (`~21–29 GB` VRAM)** exceed `16 GB` of unified memory and suffer PyTorch MPS CPU fallbacks (`wilor_mac.py`, `gvhmr_mac.py`). | `Hunyuan3D-2.1` without *offloading* (`~29 GB` peak) exceeds `24 GB` GPUs; its license is also less permissive than `TRELLIS.2` (MIT). |

---

## 4. The 5 Critical Failure Modes (and How to Mitigate Them)

Even with state-of-the-art local neural models, turning arbitrary photos into physical contact simulators has five structural failures that must be handled explicitly in code:

1. **Transparent glass, glass doors and mirrors:**
   - *Failure:* `Depth Anything V2`, `UniDepth` and `VGGT` all estimate the depth of the object *behind* the glass or of the *virtual* reflection inside the mirror, creating walkable gaps where there is solid glass, or ghost walls behind a wall.
   - *Mitigation:* Explicit detection of reflective/transparent classes (`window`, `glass_door`, `mirror`) in Stage B (`Florence-2` + `SAM 2`); when found, fit a plane coplanar with the adjacent frame (`RANSAC` on the mask edge) and emit a flat colliding wall in MuJoCo.
2. **Thin chair/table legs, thin posts and cables (`< 3–4 cm`):**
   - *Failure:* Depth networks with ViT patches (e.g. `518×518` px) smooth out or erase thin legs, and `CoACD` with a loose concavity threshold merges legs into solid blocks or leaves tabletops floating. The G1's feet catch on or go through supports that do not exist.
   - *Mitigation:* A hybrid rule in Stage D: if `SAM 2` classifies `chair` or `dining table` with high confidence, synthesize a compound collision (top + minimal `4 cm` legs down to `z = 0`, like `SIT_CHAIR_SCENE` in `scenes.js:63-70`) instead of blindly trusting `CoACD` on a noisy point cloud.
3. **Hard cast shadows and dynamic lighting (outdoor Street View):**
   - *Failure:* Shadows of trees, buildings or posts on the sidewalk/road confuse both detectors and monocular depth estimators, producing false curbs or level changes at `z = 0` (the same risk that `data/scene.py:36-37` already documents for `conf < 0.35`).
   - *Mitigation:* Strict planar `RANSAC` filtering over the semantic mask of `sidewalk`/`road`/`floor` (forcing local flatness $z = 0$ in continuous floor regions regardless of luminance changes) and discarding obstacles whose 3D height above the plane does not exceed `0,04 m` unless they belong to the `curb` or `step` class.
4. **Monocular metric scale ambiguity in Street View (no human in frame):**
   - *Failure:* In a single photo with no person and no stereo baseline, the unknown field of view (`HFOV`) introduces global scale drift of `±15–35 %`: a `15 cm` curb or a `2,05 m` door can be reconstructed at `0,7×` or `1,3×` scale, changing the stepping physics of the G1 (`1,3 m` tall).
   - *Mitigation:* Fuse the intrinsics prediction of `UniDepth`/`Metric3D v2` with **canonical metric anchors** from objects detected in Stage B (standard door height `2,05 m`, kitchen counter `0,90 m`, lane/vehicle width `1,80 m`, curb `0,15 m`) through a robust fit (weighted median of the global scale factor).
5. **Moving vehicles and pedestrians (multi-view ghosts and false obstacles):**
   - *Failure:* In Street View sequences or casual video, cars or pedestrians that change position between frames leave trails ("ghost geometry") in `VGGT`/`2DGS`, or solid walls in the middle of the path where the robot must walk.
   - *Mitigation:* Dynamic masking before 3D fusion: filter out the `SAM 2` masks of moving classes (`person`, `pedestrian`, `bicycle`, `dog`, and `car`/`bus` with disparity inconsistent with the `VGGT` poses) **before** `2DGS`/`CoACD`, and finally validate walkability with the `KEEP_CLEAR` / `PATH_CLEARANCE_M` corridors.

---

## 5. Conclusion and Recommended Roadmap for Tridi

1. **Viability confirmed without external LLMs:** All the semantic and physical reasoning needed for MuJoCo simulation can be solved locally by combining open-vocab vision (`YOLO-World` / `Florence-2` + `SAM 2`) with a **deterministic physics-property table** (extending `KINDS` and `TILE_ROOMS` in `data/scene.py`).
2. **Deployment in two profiles depending on hardware:**
   - **Short term (on the current Apple M2 16 GB):** implement **Profile 1 (`~2–8 s/scene`)** with `Depth Anything V2` + `YOLO-World`/`Florence-2` + `SAM 2 Tiny` + `RANSAC` + OBB/cylinder/`CoACD` to remove the current limit of `data/scene.py` (work with no human in frame and in real interiors/streets).
   - **Medium term (once a local/dedicated 12–24 GB VRAM CUDA GPU is available):** connect **Profile 2** (`VGGT`/`MASt3R` + `2DGS` + `TRELLIS.2` MIT) to generate full PBR `.glb` meshes (`< 25 MiB` for Cloudflare Pages) paired with `CoACD` collisions + explicit `<pair>` entries from `scenes.js`.
