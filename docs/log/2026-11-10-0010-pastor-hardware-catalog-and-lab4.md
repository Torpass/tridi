# Session log: Hardware Catalog (`P-1`), `luigi_lab4` Twin (`P-2`), Assembler Engine (`P-3`) and Industrial Cell (`P-4`)

- **Person:** Pastor (`@torpass`)
- **Branch:** `pastor/hardware-catalog-and-lab4`
- **Date:** 2026-11-10 00:10

## What was done

1. **`P-1` — Hardware Component Catalog (`physics/components/catalog.json` and `physics/components/index.js`):**
   - Designed and implemented the deterministic hardware component catalog, combining sources of pins/electronic metadata (Wokwi/Fritzing style) with MuJoCo physical parameters (`damping`, `armature`, `kp`/`kv`, `ctrlrange`, `forcerange`, masses, inertias and ray cones) and the real Sim-to-Real calibrations measured on the floor (`deadzone_pwm: 115`, `<Servo.h>` `Timer1` conflict on `D9/D10`, `INT0/INT1` vs `PCINT` interrupts).
   - Implemented the CRUD API in `physics/components/index.js` (`listComponents`, `getComponent`, `getPreset`, `registerComponent`, `removeComponent`, `validateHardwarePinout`) and the REST endpoints `GET /components` and `POST /components` in `data/server.py`.
2. **`P-2` — MuJoCo Digital Twin of `luigi_lab4` (`physics/models/luigi_lab4/luigi_lab4.xml` and `scene.xml`):**
   - Inspected the exact dimensions of the 7 `.stl` meshes in `physics/models/luigi_lab4/assets/` (chassis extended to `180 mm` with the `SG90` servo slot centered at `X = 165 mm` = `0.330 m` in the CAD frame, and `7_cabeza_sensor_servo.stl` with its origin on the servo axis).
   - Built `luigi_lab4.xml` (`nq = 10, nu = 3`) keeping the joint order the same as `<actuator>` (`qpos[7]` = left wheel, `qpos[8]` = right wheel, `qpos[9]` = `neck_servo_joint`) and connected it in `physics/src/load.js`, `physics/src/policy.js` (where the ultrasonic cone rotates with `qpos[9]`) and `physics/src/index.js`.
3. **`P-3` — `Assembler` Engine (`physics/src/assembler.js`):**
   - Implemented `parseArduinoSketch()` to extract pins (`ENA`, `ENB`, `IN1..IN4`, `TRIG`, `ECHO`, `SERVO`), peripherals and blocking calls (`pulseIn` and `delay()`) directly from real `.ino` files (verified against `LAB4_Autonomous_Explorer_Robot.ino`).
   - Implemented `classifyStlMeshes()` and `generateMujocoXml()` to generate valid `robot.xml` and `scene.xml` for MuJoCo WASM from `.stl` parts + a selection of components from the `P-1` catalog.
4. **`P-4` — Industrial Cell / Packaging Scene (`physics/models/factory_cell/factory_cell.xml` and `scene.xml`):**
   - Built an industrial cell in MuJoCo (`nq = 10, nu = 3`) with a conveyor belt (`conveyor_feed_joint`), a pneumatic diverter cylinder (`pusher_slide_joint`), a timed vertical sealing press (`sealer_press_joint`) and optical line sensors.
5. **Automatic verification (`physics/scripts/check-assembler.mjs`) and local viewer (`physics/index.html`):**
   - Added `check-assembler.mjs` to `npm --prefix physics run check` and ran all the checks (`npm --prefix physics run check && npm --prefix web run check && npm --prefix web run build`), passing with 0 errors.
   - Updated the `physics/` development sandbox (`physics/index.html`, `physics/src/main.js`, `physics/src/style.css`) with a live selector between `Unitree G1`, `Luigi Lab 4 (P-2)`, `Celda Industrial (P-4)` and `Luigi Lab 3`, plus an interactive drawer to test the catalog CRUD (`P-1`) and the `.ino + .stl -> MuJoCo XML` compilation (`P-3`).

## What worked and what was adjusted

- When `check-assembler.mjs` first ran in MuJoCo WASM, we found that if `head_neck_link` was declared before `left_wheel_link` in `<worldbody>`, the neck ended up at `qpos[7]` while its actuator was at `ctrl[2]`. Moving `head_neck_link` after `right_wheel_link` aligned `qpos[7..9]` with `ctrl[0..2]`, both for direct control and for `observeStand()` in `policy.js`.
- After reviewing the first version of the local viewer, Pastor pointed out that seeing the components only as text cards inside the G1 viewer did not make the catalog or the Assembler understandable. We built `physics/scripts/sync-hardware-catalog.py` (which syncs the pin maps from `wokwi/wokwi-elements` and generates 8 isolated 3D scenes in `physics/models/components/*.xml`) and redesigned `physics/index.html` as **Tridi Hardware Studio** with **3 dedicated tabs**:
  1. **3D Component Catalog (`P-1`):** shows each component isolated in 3D with control of its axis/ultrasonic cone, real Wokwi pins, MuJoCo parameters and a CRUD form.
  2. **Step-by-Step Assembler (`P-3`):** shows the 7 `.stl` meshes of Luigi Lab 4 with a **3D Exploded View slider (`0%–100%`)**, individual highlighting of parts in 3D and a deterministic analysis of `LAB4_Autonomous_Explorer_Robot.ino`.
  3. **Arena Simulator (`P-2 / P-4`):** lets you switch between autonomous mode and manual control with sliders for each actuator in `Luigi Lab 4` and `Celda Industrial`.

## Next

- **Update (`J-4` completed in the same session):** after running `scripts/ship.sh` for `P-1..P-4` into `main`, we built `training/luigi_lab4_env.py`, trained and exported `training/policies/luigi-lab4.onnx` (`obs_dim=18, nu=3`, 2,353 bytes, `neck_sweep_span_deg = 96.06°`), verified it in `physics/scripts/check-assembler.mjs` with `onnx-lite.js` and compiled it into `physics/models/luigi_lab4/firmware/LAB4_Tridi_Autonomous.ino` with `training/export_mcu.py --preset luigi_lab4`.
- César can now import `HARDWARE_CATALOG`, `listComponents`, `registerComponent`, `validateHardwarePinout`, `parseArduinoSketch`, `generateMujocoXml` and `luigi-lab4.onnx` to build the `#/assembler` screen (`C-1`), the dual download in `#/delivery` (`C-2`) and the verticals selector (`C-3`).
