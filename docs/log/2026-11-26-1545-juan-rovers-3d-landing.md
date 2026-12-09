---
date: 2026-11-26
person: juan
branch: juan/studio-overhaul
area: web
session: d9cbb30b-5e84-4ff1-88dc-7cd2eddc88cf
---

# Scrollable 3D Landing for Tridi Rovers (`/rovers`)

## What was done
- Created the dedicated scrollable 3D experience for **Tridi Rovers (`/rovers`)** in `web/src/landing/rovers/`, fully isolated from Humanoids (`/`), `header.js`, `home.js` and `milestones.js`:
  - `web/src/landing/rovers/rovers-world.js`: dedicated Three.js scene with the **7 real parametric STL meshes** from `physics/models/luigi_lab4/assets/` assembled with the exact coordinates/joints of `luigi_lab4.xml`, driving through a dark procedural brutalist maze (reusing cached textures from `world-textures.js`, PMREM lighting + `FogExp2`), differential wheels with kinematics synced to scroll, an active `SG90` servo neck (`±62°`) with a real 2D ultrasonic raycast against the maze walls, a LiDAR/ultrasonic fan in `--signal (#c8ff2e)`, a progressively lit trajectory, a calibration ring in the exit arena and a full WebGL `dispose()` when leaving the route.
  - `web/src/landing/rovers/rovers-landing.js`: 3-chapter narrative with Lenis + GSAP ScrollTrigger + shift-lens camera and free mouse orbit on desktop:
    1. **3D Hero (`#home`):** Luigi at the maze entrance, vertical selector, main `--signal` CTA to `/simulations/luigi_lab4` and a live telemetry HUD (`SG90`, `HC-SR04`, `50 Hz`).
    2. **Physics & Sensors (`#sensors`):** low angle following the TPU wheels and the SG90 radar, live tabular telemetry (`cm`, `deg`, `RPM`), `V2 · Radar SG90` vs `V1 · Fijo HC-SR04` selector, LiDAR pulse button/`Space` key and maze checkpoints (`01 Entrada`, `02 Chicane`, `03 Salida`).
    3. **Sim-to-Real & C99 Firmware (`#sim2real`):** 3/4 architectural view of the final arena, specs (`2.3 KB` ONNX, `461 B` SRAM, `50 Hz`, `0` crashes), an editorial strip of real physical evidence with an on-demand video lightbox (`luigi-sim2real.mp4` / `luigi-hardware.mp4`, zero initial download) and CTAs to `/simulations/luigi_lab4`, `/simulations/luigi_lab3` and `/delivery`.
  - `web/src/landing/rovers/rovers.css` and `web/src/landing/rovers/strings.js`: styles scoped under `.rovers-landing` following `docs/design-system.md` and bilingual ES/EN parity registered in `web/scripts/check-i18n.mjs`.
  - `web/src/router.js`: wired `/rovers` with a lazy import (`() => import('./landing/rovers/rovers-landing.js')`).

## What worked
- **Iteration v3 (Juan's feedback on camera, reticles and viewer):**
  - Floor reticles replaced with the **same precision `fwidth`-antialiased shader** from `home.js` (`makeMarks`: calibrated ring + segmented arcs + 15°/90° marks + soft aura), removing `RingGeometry` and the green collision markers.
  - Trajectory reduced to a clean architectural hairline (`1.4 cm`, no blobs or green dots on walls) and the ultrasonic viewer smoothed with exponential `lerp` in glass/cool-slate tones, with no jumps when brushing walls.
  - Multi-angle choreography: **Hero** top-down over the maze (`el: 78°`), **Sensors** with a chase camera behind the rover looking down the corridors (`az: 168°, el: 22°`), **Sim-to-Real** in a low frontal 3/4 shot identical to Humanoids' `#policy` (`az: 22°, el: 12°`) and an open top-down **Closing**.
- **Iteration v2 (Juan's feedback):**
  - Top-down camera / view from above (`el: 74°..84°`, FOV `32°`, fixed north-up orientation so the maze does not rotate in turns) over a **real `11×9` grid maze** with corridors, branches and dead ends, blocks with glowing top edges and cyber-twilight lighting harmonized with `/` (`sunLight 2.25` + `hemiLight 1.35` + `keyLight` + `toneMappingExposure 1.23` + `FogExp2 0x151c29`).
  - Exact parity of position, typography and components with `/` (`landing.css`): `.hero-caption`, `.gym-caption.panel` (with `.steps-meter`, `.axis-track`, `.axis-stops` and `.gym-controls`) and `.policy-caption.panel` (with 2×2 `.specs` and CTAs on 1 line) at `left: var(--gutter)` and `top: var(--card-top)`.
  - `.closing` and `.footer` integrated with the same GSAP `--shade` curtain and `.manifesto` animation from `home.js`, verified in a dedicated screenshot (`desktop-v2-footer.png`).
- `npm --prefix web run check` (17 ES/EN dictionaries, 985 keys, 746 lookups) and `npm --prefix web run build` (`rovers-landing` = `15.63 kB` gzip JS + `1.45 kB` gzip CSS).
- Headless Chrome desktop (`1440×900`) + mobile (`390×844`): `0` console/runtime errors.

## Next step
- Juan's visual review of the desktop/mobile screenshots to adjust any camera, pacing or copy detail before committing on `juan/studio-overhaul`.
