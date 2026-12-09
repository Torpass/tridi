# 2026-11-10 03:38 — Juan — Additive improvements on `P-1..P-4` (14 3D components, `factory-cell.onnx` and connection in `web/`)

- **Person:** Juan (@juanevillam)
- **Branch:** `juan/experimental`
- **Tasks:** Additive improvements on `P-1`, `P-2`, `P-3`, `P-4` and connection in `web/` (`J-1`)

## What was done

1. **14 Isolated 3D Models in MuJoCo for the whole Catalog (`P-1` — `physics/models/components/*.xml` and `physics/scripts/sync-hardware-catalog.py`):**
   - Building on Pastor's catalog (`physics/components/catalog.json`), we completed the 6 missing dedicated 3D scenes (`esp32_devkit_v1.xml`, `plc_s7_1200.xml`, `tb6612fng.xml`, `apds9960_optical.xml`, `cny70_ir_reflective.xml`, `caster_front_patin.xml`) so that all **14 components** have their own isolated 3D model (`nq = 1, nu = 1`) with realistic PCB/industrial geometry and an interactive articulated axis.
   - Added the `factory_cell` preset in `physics/components/catalog.json` so the catalog covers both the mobile robots (`luigi_lab3`, `luigi_lab4`) and the industrial line.

2. **Extended `Assembler` Parser and Classifier (`P-3` — `physics/src/assembler.js`):**
   - `parseArduinoSketch` now automatically detects the controller type (`esp32_devkit_v1`, `plc_s7_1200`, `arduino_uno`), the driver (`tb6612fng` vs `l298n`), stepper motors (`nema17_stepper`) and reflective sensors (`cny70_ir_reflective`).
   - `classifyStlMeshes` also classifies industrial cell parts (`linear_pusher`, `sealer_press`, `conveyor_carrier`).

3. **Closed-Loop Policy `factory-cell.onnx` and PLC Fault Simulator (`P-4` — `training/policies/factory-cell.*` and `physics/src/policy.js`):**
   - We exported `training/policies/factory-cell.onnx` + `factory-cell.json` (`obs_dim = 18, nu = 3, robot = "factory_cell"`).
   - In `physics/src/policy.js` (`isIndustrial`), we instrumented the 3 live optical sensors (`sensorEntry`, `sensorSealer`, `sensorExit` based on the box's progress along the belt `qpos[7]`), exposed `sim.factoryReadout` and added the comparison mode `sim._factoryFixedTimerMode`: it lets you compare live a classic fixed-timer PLC (which lowers the press at the wrong time and crushes boxes when the belt slips) against the Tridi policy synchronized by optical sensors (`0 %` waste).

4. **Connecting Real ONNX Policies in the Hardware Studio (`physics/src/main.js`) and on the Web (`web/`):**
   - In `physics/src/main.js` (Pastor's tab 3), we replaced the demo sine oscillator with real loading of `luigi-lab4.onnx`, `luigi-lab3.onnx`, `factory-cell.onnx` and `g1-stand.onnx` through `view.loadPolicy()`, showing the real distance from MuJoCo raycasting and the PLC fault button.
   - In `web/src/policies.js`, `web/src/strings-names.js`, `web/src/screens/simulations.js`, `web/src/stage.js` and `web/src/screens/milestones.js`, we integrated `luigi_lab4` and `factory_cell` with direct routes (`#/simulations/luigi_lab4`, `#/simulations/factory_cell`), dedicated live telemetry and complete ES/EN translations.

## Verification

- `npm --prefix physics run check` → **100 % green** (including the check in `check-assembler.mjs` of the 14 component 3D scenes and of `factory-cell.onnx`).
- `npm --prefix web run check && npm --prefix web run build` → **100 % green** (`585 keys` ES/EN verified, production build in `587 ms`).
- **Fix for navigation between `#/simulations/<robot>` links and live deploy to `trytridi.com`:** fixed the race condition in `stage.js`/`robot-host.js` when switching between `#/simulations/luigi_lab3`, `#/simulations/luigi_lab4` and `#/simulations/factory_cell`, excluded the G1's hollow street (`looks/index.js`) from the 3 models, added quick-switch buttons in `#luigi-sim-panel` and deployed directly to production on Cloudflare Pages (`https://trytridi.com`).

## Next

- When Juan has time for the dedicated visual session, we will do the UI/design pass on the landing and the rest of the screens (`J-1`).
