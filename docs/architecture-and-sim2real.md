# Internal Technical Manual 2: Product Architecture, Capture 2.0, Web and Real Sim-to-Real Case (`luigi_lab3`)

> **CONFIDENTIAL / INTERNAL USE (`juanevillam/tridi`)**
> Full technical reference of Tridi's 4 modules (`data/`, `physics/`, `training/`, `web/`) and of the first physical Sim-to-Real case study on real hardware (`luigi_lab3`).

---

## 1. Overview of the Technical Pipeline

Tridi turns human motion on video (or sensor-guided physics simulation) into **physics-corrected data** and **trained neural policies (`ONNX`)** ready to run both on humanoids (`Unitree G1`, `Unitree H1`) and on embedded physical robots (`luigi_lab3`).

| Stage | Folder | Input | Output | Automatic verification |
| :--- | :--- | :--- | :--- | :--- |
| **1. Capture 2.0 (Video and Camera)** | `data/`, `data/live/`, `data/capture2/` | `.mp4`/`.mov` video or webcam / iPhone via QR (`30 fps`) | `PoseClip` v2 (`.json` + `.npz`): 33 MediaPipe points + SMPL-X body (`GVHMR`) + 21-point 3D hands (`WiLoR`) + foot contact | `npm --prefix data/live run check && npm --prefix data/live run check-relay` |
| **2. Physics, Retargeting and Digital Twins** | `physics/` | `PoseClip` v2 or MJCF model (`.xml` + `.stl` meshes) | `RobotMotion` (`physics/motions/*.json`), MuJoCo WASM simulation at `500 Hz` (`dt = 2 ms`) and Three.js render at `60 fps` | `npm --prefix physics run check` (16 suites) |
| **3. RL Training (PPO) and Delivery** | `training/` | `RobotMotion` + MuJoCo model + 4 worlds with perturbations | `ONNX` policies (`50 Hz`, `< 1 ms`), rollouts (`dataset.zip`) and delivery package (`delivery.json`, `replay.json`) | `uv run --project training python -m training.ppo --help` |
| **4. Interactive Web Application** | `web/` | `ONNX` policies, `RobotMotion`, videos and MuJoCo WASM simulator | Bilingual ES/EN SPA with clean History API routes (`/`, `/humanoids`, `/rovers`, `/industrial`, `/electronics`, `/milestones`, `/simulations`, `/simulations/luigi_lab3`, `/assembler`, `/delivery`, `/live`, `/camera`, `/upload`, `/net` and automatic redirect from `#/...`) | `npm --prefix web run check && npm --prefix web run build` |

---

## 2. Capture 2.0 (`data/`): Full Body in World Coordinates + 5-Finger Hands

1. **3D reconstruction in world coordinates (`data/capture2/gvhmr_mac.py`):**
   - Uses **GVHMR** on Apple Silicon (`mps`/`cpu`) to estimate the SMPL-X pose and the global pelvis trajectory without the subject sliding or losing scale when walking toward the camera or turning.
2. **21-joint 3D hands (`data/capture2/wilor_mac.py`):**
   - Extracts the 21 3D joints of each hand with **WiLoR** and merges them into the `PoseClip` v2 (`data/capture2/to_poseclip.py`).
3. **Live camera and Phone via QR (`data/live/` + `data/relay.py`):**
   - Filters points with the **One Euro Filter**, fixes left/right swaps (`check-facing.mjs`), recovers elbow depth from bone length (`check-bones.mjs`), and streams frames from the phone to the Mac over WebSocket (`/live/{id}/ws`).
4. **Joint audit and local 3D reconstruction from photos:**
   - The evaluation of joint count and degrees of freedom (`33 + 2×21 = 75` landmarks in `PoseClip` v2 versus `29` DoF on the `G1` and `19` on the `H1`, plus 4 architectural adjustments for `smplx_*` and overlays) lives in [`research-humanoid-joint-tracking.md`](research-humanoid-joint-tracking.md); the proposal for reconstructing simulatable 3D environments from photos (Street View and interiors) in 4 stages without external LLMs lives in [`research-local-3d-environments-from-photos.md`](research-local-3d-environments-from-photos.md).

---

## 3. Physics Engine, Retargeting and Policies (`physics/` + `training/`)

### 3.1 Humanoids (`Unitree G1` and `Unitree H1`)
- **Kinematic Retargeting (`physics/src/retarget.js`, `physics/src/ik.js`):**
  - Converts the `PoseClip` to the 29 joints of the `Unitree G1` with `< 3,2 cm` median error, support-foot planting without sliding (`physics/src/root.js`), minimum separation between hands (`HANDS_APART_M = 0.145 m` in `physics/src/clearance.js`), and 5-finger Inspire dexterous hands (`physics/models/inspire/hands.json`, `< 2 cm` error at fingertips).
- **Physical Finger Actuator Hook (`Dex3` / `Inspire` in `physics/src/fingers.js` + `physics/src/index.js`):**
  - `createHandActuatorHook(mujoco, model, handSpec)` detects by joint name (`actuator_trntype` / `actuator_trnid` + `jnt_qposadr`, without assuming `7 + a` because of the order swap `right_hand_middle_*` vs `right_hand_index_*` in `dex3/g1_with_hands.xml`) the physical finger actuators in `Dex3` (`14` DoF, `nu = 43`) and `Inspire` (`22` DoF, `nu = 51`) models, returning a safe *no-op* when `nu = 29` to keep the current `29` DoF MJCFs and policies untouched.
  - When the hook is active (`handHook.active`), `index.js` hides the cosmetic meshes of `dex3.js`, remaps the 29 body DoF by name in puppet mode if `nq > 36`, and drives `applyCtrl`/`applyQpos` both from camera/clips (`copyFingers`) and when grasping (`holdObject`/`dropObject`); in `physics/src/policy.js`, the waist damping (`index 12..14`) now checks `meta.robot === 'unitree_g1'` instead of `nu === 29`.
  - **MJCF requirements for future physical grasping (`43`/`51` DoF):** `<position>` actuators with joint names identical to `hands.json`, phalanx geometries named `*_collision`, explicit `<contact><pair condim="3" friction="0.8 0.005 0.0001"/>` pairs (required because `g1_mjx.xml` disables implicit collisions with `contype="0" conaffinity="0"`), and matching order between `<worldbody>` and `<actuator>` for future `43`/`51` DoF ONNX policies.
- **Upright Posture and Stability (`physics/src/sim.js`, `physics/src/policy.js`):**
  - Pelvis orientation tracking stiffness `kpRot = 420`, `kdRot = 48`, and isolation of `waist_pitch_joint` (`index 14`) from out-of-distribution residuals, keeping torso tilt while walking `< 9°` and passing the 9 checks of `check-mimic.mjs`.
- **9 Pretrained ONNX Policies (`training/policies/`):**
  - Balance `g1-stand` (`obs_dim = 96`, `nu = 29`, 4 worlds: `plano`, `piedras`, `resbaloso`, `viento` (flat, stones, slippery, wind); withstands pushes of `250–350 N` from all 4 sides): original `300 M` base retrained with the `STANCE_STRAIGHT` preset (`training/env.py:114-117`: `waist_roll=10.0, waist_yaw=2.0, torso_upright=0.25` on `waist_roll_joint` / `torso_link` in `G1Env.reward()` `env.py:332-341`; flag `--reward straight` in `training/ppo.py:638`) during the `stand-straight-v1` run (checkpoint `training/runs/stand-straight-v1/step_1000000.pt`, row 50 of `training/experiments.csv`). Regression guardrail in `physics/scripts/check-policy.mjs:14, 35-39, 63-77` (`MAX_TILT_DEG = 1.0`: `|waist_roll_joint| ≤ 0,44°` and `|torso_lateral_tilt| ≤ 0,27°` over `0..20 s`, `4/4` pushes of `250 N`). Incremental tuning methodology (`KL-PPO`, `ret_norm` and residual adapters compatible with the 17 ops of `onnx-lite.js` / `export_mcu.py`) in [`research-incremental-policy-tuning.md`](research-incremental-policy-tuning.md).
  - Imitation: `g1-walk`, `g1-run`, `g1-jacks`, `g1-saludar`, `g1-dedos`, `g1-bailar`, `g1-frente`, `g1-sentarse` and `h1-walk`.

### 3.2 First Physical Sim-to-Real Case Study: Differential Explorer Robot (`luigi_lab3`)

Documented in detail in [`docs/luigi-sim2real-case.md`](luigi-sim2real-case.md) and deployed at `/milestones` and `/simulations/luigi_lab3`:

1. **Real Physical Hardware (Luigi D'Aquaro):**
   - 3D-printed differential chassis (6 CAD STL parts in `physics/models/luigi_lab3/meshes/`), **Arduino UNO (ATmega328P, 16 MHz, 2 KB SRAM)** microcontroller, **L298N** H-bridge, 2 TT 200 RPM motors with TPU tires, 2S 18650 batteries (`7,4–8,4 V`), **HC-SR04** ultrasonic sensor (`TRIG D9`, `ECHO A1`), and **APDS-9960** I2C optical sensor (`0x39`, clone with Chip ID `0x9E`).
2. **MuJoCo Digital Twin (`physics/models/luigi_lab3/{luigi.xml,scene.xml}`):**
   - Includes the 6 real STL meshes, 18650 batteries, L298N heat sink, HC-SR04 cylinders, APDS-9960 PCB, 3D Dupont wire harness, and a closed **3,4 m × 3,4 m** arena with solid obstacles.
   - Simulates in real time (`physics/src/policy.js`, `physics/src/viewer.js`) the fan of **7 ultrasonic/IR rays** (±24°, rendered in 3D in lime green → amber → red by distance) and the 4-phase avoidance state machine.
3. **ONNX Policy Transpiled to Native C (`entregable-luigi/robot_tridi_autonomo/robot_tridi_autonomo.ino`):**
   - The `luigi-lab3.onnx` network (`obs[7] → Dense(7→16, tanh) → Dense(16→16, tanh) → Dense(16→2, tanh)`) runs directly on the ATmega328P at **50 Hz (`dt = 20 ms`)** using only **461 bytes of RAM (22 %)** and **8.516 bytes of Flash (26 %)**.
   - **Two real hardware findings solved in the field:**
     - **Freeze caused by `pulseIn()` (`47,1 ms`):** Replaced with a hardware pin-change interrupt (`ISR(PCINT1_vect)` on `A1/PCINT9`), cutting CPU blocking from `47.100 µs` to **`< 4 µs`**.
     - **`APDS-9960` clone with `Chip ID = 0x9E`:** The official SparkFun library rejected the sensor because it required `0xAB`; we wrote a direct-register I2C driver (`0x80 ENABLE`, `0x8F CONTROL`, `0x9C PDATA`) at `40 Hz` as a secondary IR proximity radar.

---

## 4. Web Architecture (`web/`), Main Routes and 3D Scenarios with Live Tags

Built with modular JavaScript + Three.js + MuJoCo WASM + Vite (`web/`), with instant internationalization without reload (`html[data-lang="en"|"es"]`, verified by `web/scripts/check-i18n.mjs` over **824 keys** in 14 dictionaries and `583` lookups):

| Route | Main File | What it shows and how it works |
| :--- | :--- | :--- |
| **`/` (Humanoids Landing + Platform)** | `web/src/screens/home.js` | Exclusive 3D scene `dressLandingWorld` (`web/src/landing/world*.js`, plaza/street at dusk decoupled from `city.js`, respecting `KEEP_CLEAR`/`STAGE_CLEAR` and with no extra shadow-casting lights), unified navigation in 2 sections (`Verticals` + `Studio Tools`) from `web/src/navigation.js`, `.hero-platforms` selector toward the dedicated landings (`/humanoids`, `/rovers`, `/industrial`, `/electronics`), camera and pose continuity in a single shot (`snapOnTeleport = false` in `physics/src/viewer.js`, `blendPose` in `physics/src/index.js`, stages `10M/100M/300M` without reset), 4-phase post-fall recovery animation **Telemetry Redeploy** (`web/src/landing/telemetry.js`), push slider (`100–500 N`), closing section `Hardware is here` + 4-column footer, and reference to environments from photos in [`research-local-3d-environments-from-photos.md`](research-local-3d-environments-from-photos.md). |
| **`/humanoids`, `/rovers`, `/industrial`, `/electronics` (Verticals)** | `web/src/screens/vertical.js` | Dedicated, concise landings per vertical (`web/src/screens/vertical.css`, `web/src/screens/strings/verticals.js`) that reuse real assets (`unitree_g1`/`unitree_h1` + `caminar.mp4`, `luigi_lab3`/`luigi_lab4` + videos/CAD, `factory_cell` + `Assembler`, and a `"Coming soon"` preview for electronics on top of `catalog.json`) and link directly to their applicable Studio tools. |
| **`/milestones` (`Case Studies`)** | `web/src/screens/milestones.js` | Real Sim-to-Real cases: **Case 01 · Rover Luigi v1 & v2 (Arduino UNO + SG90 Servo Radar)** (real videos `luigi-sim2real.mp4` and `luigi-hardware.mp4`, CAD vs. real photos gallery with `PhotoViewer`, and launch to `/simulations/luigi_lab3` or `/simulations/luigi_lab4`), **Case 02 · Industrial Cell and ZAKA (`P&ID .dxf → ISA-5.1 + 3D + PLC`)** and **Milestone 00 · Origin at Platanus Hack 26** (`platanus-pitch.mp4`). |
| **`/simulations`** | `web/src/screens/simulations.js` | Unified 3D studio: physical model selector grouped by vertical in logical order (`Unitree G1`, `Rover Luigi v1 — Lab 3`, `Rover Luigi v2 — Lab 4`, `Industrial Cell`), **3D bay/lab/plant environment in every simulation** (`web/src/looks/index.js`), **floating 3D tags projected in real time from MuJoCo**, and a **4-step live narrator bar** (`web/src/stage.js`, `web/src/strings-stage.js`). |
| **`/assembler` (`Factory Assembler`)** | `web/src/screens/assembler.js` | 2-channel self-serve tool for **P&ID Industrial Plants (`.dxf`)** and **Robots/Mechatronics (`.stl + .ino`)**: 2-step commercial flow (*Progressive Disclosure*: clean `.dxf` Dropzone → Engineering Executive Sheet `FDS ISA-5.1 / ISA-88` with `.md` download, I/O table as `.csv` for Excel, PDF printing, and a collapsible technical accordion with the PLC address table, `.scl` / `.L5K` blocks, 2D schematic and MuJoCo 3D scene `.xml`), 1-click presets, and direct opening in `/simulations`. |
| **`/delivery/<clip_id>`** | `web/src/screens/delivery.js` | Delivery panel for **Humanoids and MCU**: learning curve per checkpoint, policy visualization in the 4 worlds, and direct download of `policy.onnx`, `motion.json`, `poseclip.json`, `dataset.zip` and deterministic C99 firmware (`.ino`), with a direct link to `Factory Assembler` (`/assembler`) for industrial PLC deliveries. |

### 4.1 3D Plant/Lab Map, Floating 3D Tags and Live Narrator (`web/src/looks/index.js`, `web/src/stage.js`)
- **Unified 3D environments (`web/src/looks/index.js`):**
  - `factory_cell` as well as `luigi_lab3`, `luigi_lab4` and `Unitree G1` (`empty`) have 3D lab/plant architecture in Three.js (structural H columns, roof trusses with industrial LED fixtures, perimeter rails with yellow/signal safety stripes, and a telemetry bay).
- **Real-Time 3D Tag Projection (`web/src/stage.js`):**
  - The `.factory-3d-tags` container mounts on top of `#robot` for **all 4 physical models** and projects on every frame (`requestAnimationFrame`) the 3D position of the MuJoCo bodies (`xpos`) to 2D screen coordinates (`Vector3.project(camera)`), with no CSS transition on `transform` to avoid lag when rotating the camera:
    - **`factory_cell`:** `[CV-101] Conveyor`, `[CYL-201] Diverter`, `[PRS-301] Sealer`, `[PE-101..103] Optical Sensors`, `[PKG] Boxes`.
    - **`luigi_lab3` / `luigi_lab4`:** `[MCU] Arduino UNO · 50 Hz`, `[SR04] Ultrasonic Radar` (with distance in `cm` and `SG90` servo angle in `v2`), `[L298N] Left Wheel (D5)` and `[L298N] Right Wheel (D6)`.
    - **`Unitree G1`:** `[G1-IMU] Torso · Pitch`, `[ONNX] Policy 50 Hz`, `[MANO-I] Inspire 5-DoF`, `[MANO-D] Inspire 5-DoF`, `[PIE-I] Contact` and `[PIE-D] Contact` (`MANO`/`PIE` = hand/foot, `I`/`D` = left/right).
  - Also, when `attachStage()` receives a `sim` whose MuJoCo model finished loading before the DOM was mounted, it immediately triggers `syncRobotMode()` to guarantee that the tags and the narrator bar appear on 100 % of navigations.

---

## 5. Quality Playbook and Mandatory Audit before every Merge/Deploy

Documented in [`docs/audit-playbook.md`](audit-playbook.md) and in the skill [`.claude/skills/tridi-quality/SKILL.md`](../.claude/skills/tridi-quality/SKILL.md):

1. **Automatic terminal checks (0 failures allowed):**
   ```bash
   npm --prefix physics run check
   npm --prefix data/live run check && npm --prefix data/live run check-relay
   npm --prefix web run check
   npm --prefix web run build
   ```
2. **Visual and physics invariants (`/tridi-craft-audit` and `/tridi-release-audit`):**
   - `0` console errors and `0` page errors when navigating `/` → `/milestones` → `/simulations` → `/simulations/luigi_lab3` → `/` (as well as `/humanoids`, `/rovers`, `/industrial`, `/electronics` and redirects from `#/...`).
   - `CLS = 0 px` on telemetry cards (`.luigi-tel-card` with fixed height `62px` and `font-variant-numeric: tabular-nums`) and the speed pill (`#speed` `68px`).
   - Column heights aligned to the pixel at both `100 %` and `67 %` zoom.
   - Every interactive 3D `<canvas>` with `cursor: grab !important` at rest and `cursor: grabbing !important` while dragging.

---

## 6. Automatic `ONNX → C / Arduino (.ino)` Compiler (`training/export_mcu.py`, Task `J-3`)

- **Running it:**
  ```bash
  uv run --project training python -m training.export_mcu --preset luigi_lab4
  uv run --project training python -m training.export_mcu --preset luigi_lab3
  ```
- **What it does internally:**
  1. Reads any Tridi `.onnx` graph (`Identity`, `Constant`, `Gemm`, `MatMul`, `Add`, `Sub`, `Mul`, `Div`, `Max`, `Min`, `Tanh`, `Relu`, `Elu`, `Sin`, `Cos`, `Clip`, `Slice`), extracts its tensors as `static const float` arrays, and emits `tridi_policy_forward(const float* obs, float* ctrl)` in C99 with no dynamic memory (`O(1)` SRAM).
  2. **Verified numeric parity:** before writing the `.ino`, it evaluates the compiled graph against `onnxruntime` on random inputs and checks `max_abs_diff < 1e-5` (tested with `clang -O2`: `0.00e+00` on `luigi-lab3.onnx`, `1.19e-06` on `g1-stand.onnx` and `5.96e-07` on `g1-walk.onnx`).
  3. **Automatic hardware guardrails (`validate_hardware`):**
     - **`Timer1` conflict (`<Servo.h>` vs `D9/D10`):** on the ATmega328P (`arduino_uno`), `<Servo.h>` takes over `Timer1` and disables `analogWrite()` on `D9` and `D10`. If `servo_pin` is active and `ENA` or `ENB` uses `D9`/`D10`, it aborts with an explicit error and requires moving `ENA/ENB` to `D5/D6` (`Timer0`), as the `luigi_lab4` preset does (`ENA=5, ENB=6, SERVO=9`).
     - **Ultrasonic via hardware interrupt (zero `pulseIn()`):** if `ECHO` is on `D2/D3` (`luigi_lab4`, `ECHO=3`), it emits `attachInterrupt(digitalPinToInterrupt(PIN_ECHO), echoISR, CHANGE)` (`INT1`); if it is on `A0..A5` (`luigi_lab3`, `ECHO=A1`), it emits `ISR(PCINT1_vect)`.
     - **Asynchronous radar sweep of the SG90 servo (`luigi_lab4`):** replaces `myServo.write(ang); delay(350);` with a `50 Hz` state machine (`RADAR_ANGLES = {90, 25, 90, 155}` every `180 ms`) that updates `clearanceLeftCm`, `clearanceCenterCm` and `clearanceRightCm` while the robot keeps running the neural network every `20 ms`.

---

## 7. Multi-Video Training + Edge Cases and Cloud GPU (`training/multiclip.py`, Task `J-2`)

- **Quick verification and launch:**
  ```bash
  uv run --project training python -m training.multiclip --verify --clips all-walks
  ./training/cloud_gpu.sh walk-multiclip-v1 all-walks 50000000
  ```
- **Capabilities in `G1Env` (`training/env.py`) and `MimicEnv` (`training/imitate.py`):**
  1. **Multi-clip resolution and sampling (`resolve_clips` + `clip_fail_ema`):** accepts an alias (`all-walks` with the 5 balanced walking clips, `all-g1`), a comma-separated list (`caminar,frente,saludar`) or a folder of `.json` files. It keeps an exponential moving average of failures per clip (`clip_fail_ema`) and samples each episode with probability $p_i \propto 0{,}30/N + 0{,}70 \cdot \text{fail\_ema}_i$ to focus GPU steps on the clips where the robot still falls.
  2. **Partial actuator fault injection (`--fault-prob`, e.g. `0.25`):** at the start of an episode, with probability `fault_prob`, it picks a random leg motor (`hip`, `knee`, `ankle`, `wheel`) and degrades its gain and maximum torque (`actuator_gainprm`, `actuator_biasprm`, `actuator_forcerange`) by a uniform factor in `[0.35, 0.75]`.
  3. **Emergency stop for an obstacle (`--sudden-stop-prob`, e.g. `0.20`):** schedules a random moment within the episode where the reference time `self.t` freezes for `50–100 steps` (`1,0–2,0 s` at `50 Hz`) and the reference requires zero linear/angular velocity and an upright posture before walking resumes.

---

## 8. Hardware Catalog (`P-1`), `luigi_lab4` Twin (`P-2`), Assembler Engine (`P-3`) and Industrial Cell (`P-4`)

1. **Hardware Component Catalog (`physics/components/catalog.json` + `physics/components/index.js`):**
   - Joins into a single source of truth the MuJoCo physical parameters (`mujoco`: `joint_type`, `damping`, `armature`, `kp`/`kv`, `ctrlrange`, `forcerange`, `mass_kg`, ray cones) and the microcontroller's electrical constraints (`mcu`: `deadzone_pwm: 115`, the `<Servo.h>` `Timer1` conflict that disables PWM on `D9/D10` on the ATmega328P, and external interrupts `INT0/INT1` on `D2/D3` vs `PCINT`).
   - Exposes runtime CRUD (`listComponents`, `getComponent`, `getPreset`, `registerComponent`, `removeComponent`, `validateHardwarePinout`) and REST endpoints `GET /components` and `POST /components` in `data/server.py`.
2. **`luigi_lab4` Digital Twin (`physics/models/luigi_lab4/luigi_lab4.xml` and `scene.xml`):**
   - MuJoCo model (`nq = 10`, `nu = 3`) with the 7 `.stl` meshes from Lab IV.
   - Joint order aligned with `<actuator>`: `qpos[7]` = `left_wheel_joint` (`ctrl[0]`), `qpos[8]` = `right_wheel_joint` (`ctrl[1]`), `qpos[9]` = `neck_servo_joint` (`ctrl[2]`, range `[-1.5708, 1.5708] rad`).
   - In `physics/src/policy.js`, `scanWheeledSensors()` adds `qpos[9]` to the sweep angle of the ultrasonic cone so the 7 rays of `RobotView` turn live together with the head `7_cabeza_sensor_servo.stl`.
3. **`Tridi Assembler` Engine (`physics/src/assembler.js`):**
   - `parseArduinoSketch(code)` deterministically extracts pins (`ENA`, `ENB`, `IN1..IN4`, `TRIG`, `ECHO`, `SERVO`), peripherals (`<Servo.h>`, `HC-SR04`, `APDS-9960`) and blocking bottlenecks (`pulseIn` of `47,1 ms` and `delay()`).
   - `classifyStlMeshes(files)` and `generateMujocoXml(config)` generate `robotXml` and `sceneXml` ready to load in MuJoCo WASM (`sim.files`).
4. **Industrial Packaging Cell (`physics/models/factory_cell/factory_cell.xml`, `scene.xml` and `training/policies/factory-cell.onnx`):**
   - Industrial scene in MuJoCo (`nq = 10`, `nu = 3`) with a conveyor belt (`conveyor_feed_joint`), pneumatic diverter cylinder (`pusher_slide_joint`), vertical sealing head (`sealer_press_joint`) and line optical sensors (`sensorEntry`, `sensorSealer`, `sensorExit`).
   - Closed-loop policy `training/policies/factory-cell.onnx` (`obs_dim = 18, nu = 3, robot = "factory_cell"`) and `sim.factoryReadout` instrumentation in `physics/src/policy.js`, with an interactive comparison mode (`sim._factoryFixedTimerMode`) that contrasts a traditional fixed-timer PLC (which crushes boxes when the belt slips) with the Tridi policy synchronized by optical sensors (`0 %` waste).
5. **14 Isolated 3D Component Scenes (`physics/models/components/*.xml`):**
   - All 14 catalog components (`arduino_uno`, `esp32_devkit_v1`, `plc_s7_1200`, `l298n`, `tb6612fng`, `tt_gearmotor_200rpm`, `sg90_servo`, `nema17_stepper`, `pneumatic_pusher_linear`, `hcsr04_ultrasonic`, `apds9960_optical`, `cny70_ir_reflective`, `wheel_tt_65mm_tpu`, `caster_front_patin`) have their own interactive 3D model (`nq = 1, nu = 1`) in MuJoCo WASM, connected both in the Hardware Studio (`physics/src/main.js`) and in `web/` (`/simulations/luigi_lab4`, `/simulations/factory_cell`).
6. **Training of `luigi-lab4.onnx` (`J-4` — `training/luigi_lab4_env.py`, `training/policies/luigi-lab4.onnx`):**
   - 50 Hz MuJoCo environment (`obs_dim = 18`, `nu = 3`) and ONNX policy (`2.353 bytes`, `max_diff = 0.00e+00` vs PyTorch/ONNXRuntime) that coordinates the 2 differential wheels and the active sweep of the SG90 servo neck (`96,06°` of amplitude while moving), compiled into `physics/models/luigi_lab4/firmware/LAB4_Tridi_Autonomous.ino` via `training/export_mcu.py --preset luigi_lab4`.
7. **Hybrid Industrial Pipeline `P&ID (.dxf / vector and scanned .pdf / .png / .jpg) → FDS ISA-5.1 Documentation + Interactive 2D Schematic + MuJoCo 3D Scene + PLC Code (.scl / .L5K)` (`physics/src/pid_assembler.js`, `physics/src/pid_schema.js`, `physics/src/pid_diagram.js`, `web/src/pdf-render.js`, `functions/api/pid-analyze.js`, `data/pid_parser.py`, `training/export_plc.py`):**
   - **Deterministic catalog, local parser and scanned PDFs:** Closed `ISA-5.1` catalog (`physics/components/isa_standard.json`: 16 classes `FV`, `WT`, `LT`, `LSH`, `LSL`, `PT`, `TT`, `FT`, `AT`, `M`, `P`, `TK`, `SL`, `SC`, `CV`, `PK`), in-browser extractor for `.dxf` (`AC1009`) and vector `.pdf` (`parseDxfPid`, `extractTextFromPdfBytes`, `extractBlueprintFromUpload`, `convertNodesToStrictDxf` with real aliases `TANK`, `BV`, `PP`, `AOD`, `FILTER PRESS`, `SIR`, and 6 `.dxf` drawings in `data/pid_samples/`). If a `.pdf` has no selectable CAD text (scanned, or traced `.shx` fonts), `web/src/pdf-render.js` loads `pdfjs-dist` on demand (`0 bytes` at First Paint), renders the page to a `<canvas>` on a white background (`<= 1600 px`, JPEG `0.86`, multipage support) and routes it automatically to `mode: 'vision'` (with a dependency-free fallback `extractEmbeddedJpegFromPdfBytes` for `/DCTDecode` streams).
   - **Hybrid OpenRouter Layer (`POST /api/pid-analyze`):** Cloudflare Pages Function (`functions/api/pid-analyze.js`) shared with a local development middleware (`web/vite.config.js`, reads `OPENROUTER_API_KEY` from `.env` without exposing it to the client). It makes **exactly 1 bounded call** to `anthropic/claude-haiku-5.5` (automatic fallback `google/gemini-3.1-flash-lite` via OpenRouter's `models[]`; `google/gemini-2.5-flash` was retired in Dec 2026) with `response_format: json_schema` (`strict: true`) and `sanitizeAiPidSpec()`:
     - `mode: 'vision'` (`.png`/`.jpg`/`.webp` and scanned `.pdf`, resized via `<canvas>` to `<= 1600 px`): extracts nodes, `ISA-88` narrative, Cause-and-Effect matrix and `plcSequenceSteps` (measured live: `3.47 s`, `4,271` tokens, `\$0.0085 USD` on a real 48-tag pilot plant; zero fake presets on error).
     - `mode: 'text'` (`.dxf` / vector `.pdf`): sends only the summary of verified tags and receives the narrative + a specific PLC sequence (`3.12 s`, `2,424` tokens, `\$0.0030 USD`; offline deterministic fallback `\$0` if the endpoint is not configured).
   - **Real VEPICA/PDVSA drawings (ZAKA, AutoCAD 2018 `AC1032`) and derived ISA classes (Dec 8, 2026):** `.dwg` is converted with `dwg2dxf` (LibreDWG, GPL-3.0, local only for now). `parseDxfPid` joins instrument blocks whose tag is split across attributes (`FUNCION = TI` + `LAZO = 1807G` → `TI-1807G`; also `FUNCTION`/`LOOP`/`TAG_NO`…) only inside `ENTITIES`, discards system bubbles (`PLC`, `DCS`) and empty loops, reads equipment in `TEXT` (`E-101A`, `F-404-G` → passive equipment classes `E`/`F`/`V`/`K` with no I/O) and verifies each composite tag by its parts (`sourceParts`). Any prefix outside the catalog gets an ES/EN name and I/O derived from its letters (`deriveIsaClassFromLetters` + full `firstLetters`/`succeedingLetters`/`variableModifiers` tables in `isa_standard.json`): local indicators, primary elements and alarms → no I/O; `…T` → AI; `…C` → AO; `…V`/`…Y` → DO; `…S` → DI (`ZIO/ZIC` do not duplicate `ZSO/ZSC`); valves by service (`SDV`, `BDV`, `MOV`, `PSV`…). When there are no labeled pipe ends, the edges are `PID_INFERRED_TOPO` and the HUD says so ("inferred connections"). Measurements and limits in [`industrial-quality-and-scale.md`](industrial-quality-and-scale.md).
   - **Pan/zoom viewer (`web/src/pid-viewport.js`):** the SVG is as large as the plant needs (no 940×660 cap) and the viewer allows dragging, pinching, Ctrl/Cmd + wheel, fit, full screen, and centering the tag chosen from the tables (any point of the drawing can reach the center of the viewer).
   - **Dynamic, interactive 2D P&ID schematic (`physics/src/pid_diagram.js`):** `buildPidDiagramLayout(dag)` + `renderPidSchematicSvg(dag, opts)` draw real ANSI/ISA-5.1 vector symbols and orthogonal Manhattan pipes directly from `dag.nodes`/`dag.edges` (real coordinates with anti-overlap relaxation, or *swimlanes* by flow), with two-way highlighting of tags, connected pipes, and a PLC inspector synced with the equipment table and the `I/O Schedule` table in `/assembler`.
   - **Deterministic downstream compilers:** `generateIsaEngineeringDocs(dag, { lang, aiSpec })` (+ `.csv` I/O `generatePlcIoCsv`), `generatePidMujocoXml(dag)` and `generatePlcFlatFile(dag, { aiSpec })` (`Siemens TIA Portal .scl` and `Rockwell Studio 5000 .L5K`), integrated in `/assembler` (`web/src/screens/assembler.js`) with live token/cost telemetry. For production on `trytridi.com`, set the `OPENROUTER_API_KEY` secret in Cloudflare Pages → `tridi` → *Settings → Variables and Secrets*.
