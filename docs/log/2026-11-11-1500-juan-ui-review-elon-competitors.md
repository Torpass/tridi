# 2026-11-11 15:00 · Juan · UI review, Elon on Optimus, and competitors

## What was done

- **Local web server** started (`npm --prefix web run dev -- --host`, http://localhost:5173) so Juan can review the whole UI. The data server (`127.0.0.1:8000`) and the tunnel were already up.
- **UI state map:** a checklist per route with the URL and the steps to reach each state. It stayed as a session artifact, outside the repo, because the UI is going to change.
- **Voices:** new folder [`yc/research/voices/`](../../yc/research/voices/README.md) for transcripts of key figures talking about robots. First entry: Elon Musk on Dwarkesh (Feb 2026), 1:17:22–1:30:21, with the raw transcript (whisper `large-v3-turbo`) and the analysis for Tridi.
- **Competitors:** Labelbox (Terra) was added to [`yc/competitors.md`](../../yc/competitors.md). **It is not YC**, although we thought it was: it has no YC profile and its funding comes from SoftBank, a16z and others. Asimov was checked and has no news since October.

## What worked and what did not

- `yt-dlp --download-sections` returned 403. Downloading the full audio (`-f bestaudio`) and cutting the segment with `ffmpeg` worked.

## Logic findings

- The WebSerial button (`stage.js:584-634`) is not in the markup, so nobody can reach it.
- The config selects in the Train box (steps and pushes) are not sent to the server (`training.js:85`).

## Next

- Juan reviews the UI and sends his improvements.
- In parallel (logic and engine): sim-to-real loop with Luigi's real telemetry, and make the Train box send the config to the server.

---

## Update (2026-11-12 00:40) · UI/UX polish, posture in `#/delivery`, and ZAKA prep

- **Landing (`web/src/landing/landing.css`):** Bigger footer with more presence (`padding: 40px 36px 48px`, wordmark `clamp(72px, 10vw, 136px)`, `foot-specs` at `13px`), keeping `margin-top: clamp(140px, 20vh, 220px)` so it does not collide with the `.tries` cards above.
- **Simulations (`web/src/screens/simulations.js`, `web/src/stage.js`, `web/src/training.js`, `web/src/policies.js`, `web/src/strings-names.js`, `web/src/strings-stage.js`):**
  - Removed the `#show` selector (`Persona y robot / Solo persona / Solo robot`) from `Playback`: human clips always show `Persona y robot` (person and robot) side by side.
  - Removed the `Vereda (Sidewalk)` place from the place selector in `#/simulations`.
  - The `Objetos, agarre y líquidos` (objects, grasping and liquids) section (`#grasp-box`) now only shows when the active place is `Cocina` (kitchen) on the Unitree G1.
  - The `Empujar al robot` (push the robot) button (`.push`) is hidden automatically on custom robots (`luigi_lab3`, `luigi_lab4`, `factory_cell`) and when the mode is `Sin física` (no physics).
  - Hid the config selectors (`Pasos de práctica PPO`, `Empujones`, `4 mundos`) in the `preloaded` view of the training box, so they only appear when training your own recorded or uploaded clip.
  - Renamed *"Robot entrenado con"* (robot trained with) to *"Política activa (cerebro ONNX)"* (active policy, ONNX brain) and clarified the names of `Lab 3` / `Lab 4` to `Rover Luigi v1 (Sensores Fijos)` and `Rover Luigi v2 (Radar Servo SG90)`.
- **Upright G1 posture in `#/delivery` and simulations (`web/src/screens/delivery.js`, `physics/src/policy.js`):** Damped the forward pitch of the pelvis and waist (`pose[4]` and `pose[21]`) in the `#/delivery` replay frames (keeping the real falls in the last `0,35 s`) and strengthened the vertical waist bias in `policy.js`.
- **Guide for the meeting with ZAKA, C.A. ([`docs/zaka-meeting.md`](../zaka-meeting.md)):** Research on ZAKA, C.A. (`zakasys.com`, Ing. José González), the team's stance as allies and the next generation (zero competition, never hint that Tridi replaces ZAKA's work), the link to Elon Musk (Optimus / Sim-to-Real / 24/7 factories), a 3-minute demo, and the 4 hard validation questions.
- **Full cleanup of the Platanus Hack legacy and subfolders in `docs/`:** Fully removed the old, redundant folders (`docs/internal/`, `docs/decisiones/`, `docs/archive/`, `docs/research/`, `docs/preguntas-abiertas.md`, `docs/plan-producto.md`, `docs/plan-v2.md`, `docs/pitch/*.md`, `web/TAREAS.md`), leaving all documents directly in `docs/` ([`docs/zaka-meeting.md`](../zaka-meeting.md), [`docs/luigi-sim2real-case.md`](../luigi-sim2real-case.md), [`docs/architecture-and-sim2real.md`](../architecture-and-sim2real.md), [`docs/infra-and-security.md`](../infra-and-security.md)) and moving `yc-w27-reference.md` to `yc/`.

---

## Update (2026-11-12 02:25) · Full polish of `#/simulations`, `#/milestones`, source video PiP, and `Running` fix

- **`#/milestones` (`web/src/screens/milestones.js`, `web/src/screens/strings/milestones.js`, `web/src/style.css`):**
  - Updated `48 horas` → `36 horas` (`48 hours` → `36 hours`) in all ES/EN strings.
  - Reduced the size of chips and labels (`.milestone-badge`, `.milestone-photo-tag`, `.milestone-video-head`).
  - Removed the redundant `"Abrir Celda Industrial"` (open industrial cell) CTA from the Case 2 (Luigi) header and left the main CTA going straight to Luigi's robot (`Simular Robot de Luigi (Lab 3) →` / `Probar Lab 4 (Radar SG90) →`).
  - Added a **full-screen Lightbox** modal (`#milestone-lightbox`) when clicking any of the 6 physical architecture photos (with `‹`/`›` navigation, `Escape`/`ArrowLeft`/`ArrowRight` keys, a counter, and `object-fit: cover`).
- **`#/simulations` — Conditions, Playback and custom robots (`web/src/screens/simulations.js`, `web/src/stage.js`, `web/src/training.js`, `web/src/gallery.js`):**
  - Fully hid the `Playback` card (`#playback-group`) when a custom robot is selected (`luigi_lab3`, `luigi_lab4`, `factory_cell`), expanding `Condiciones` (conditions) to full width.
  - In `factory_cell` (`Celda Industrial`), hid the `Mundo` (world) selector (`#world-field`) and the weather sliders (`.tune`), and gave it its own right panel with a clean 2-mode industrial selector (`Política Tridi · Guiada por Barreras Ópticas` vs `PLC Clásico · Timer Fijo`) and its own reset button (`Reiniciar ciclo de celda industrial`), without the Luigi rover controls.
  - Removed the duplicate robot selectors (`#custom-robot-tabs`) and the `"Volver a Unitree G1"` (back to Unitree G1) button (`#luigi-back-g1`) from the right panel, leaving the `Robot` selector in `Condiciones` as the only place to switch.
  - Hid the `#policy-field` selector (`Política activa`) in `#/simulations` to avoid inconsistencies when viewing gallery motions.
  - Restructured the `Entrenar al robot en este movimiento` (train the robot on this motion) box (`.train-actions-stack` + `.train-actions-subrow`) with clean hierarchy and spacing, and removed the repetitive `"Entrenado con física"` (trained with physics) chips from all gallery cards.
- **Source video Picture-in-Picture (PiP) and `Running` fix (`web/src/video-overlay.js`, `web/public/media/clips/*.mp4`, `web/clips/clip_correr-perfil-gvhmr.json`, `training/references/clip_correr-perfil-gvhmr-balanced.json`, `physics/src/policy.js`):**
  - Encoded the 8 lightweight H.264 source videos in `web/public/media/clips/` and added a Picture-in-Picture box (`source-pip-wrap`) in `#human-pane` that shows the real video synced next to the 3D skeleton (click to expand to full screen or minimize).
  - Hid `clip_frente-correr-01-gvhmr` (the source video was a walk while shading from the sun, not running) and fixed the monocular leg swap (`f=36..72`) and arm swing in `clip_correr-perfil-gvhmr` + the balanced G1 reference + actuator response in `physics/src/policy.js` (`0.82 * target + 0.18 * ctrl`).
- **More compact and detailed worlds and places (`physics/scenes/cocina.json`, `physics/scenes/deposito.json`, `web/src/props.js`, `web/src/looks/wet.js`, `web/src/looks/rocks.js`, `web/src/looks/meadow.js`):**
  - Bounded `Cocina` (kitchen, 20 objects) and `Depósito` (warehouse, 16 objects) with low perimeter walls (`pared`), plants, benches, shelves and boxes on the floor, and made the `Piso resbaloso` (slippery floor), `Piedras` (rocks) and `Viento` (wind) scenes more compact.
- **Landing footer (`web/src/screens/home.js`):** Updated the team links to the LinkedIn profiles (`pastor-jimenez`, `juanevillam`, `cesarmartinez-dev`, `alehernandezt`).

---

## Update (2026-11-12 03:05) · 2-column layout with no dead space, `0.5×` on 1 line, 3D chair/sink, `Running` at 1.56 Hz, `#/delivery` (9 deliveries + PiP + README), and `PhotoViewer` in `#/milestones`

- **`0.5×` button and 2-column layout (`Playback` + `Conditions`) on all robots (`web/src/style.css`, `web/src/stage.js`):**
  - Added `white-space: nowrap` and `padding: 0 14px` to `.icon-btn.speed` so `0.5×` never breaks into two rows.
  - Kept the 2-column layout (`Playback` on the left + `Conditions` on the right) on all robots (`Unitree G1`, `Unitree H1`, `Rover Luigi v1`, `Rover Luigi v2`, `Celda Industrial`), hiding only `#physics-mode`, `#physics-hint` and `#speed` on custom robots.
  - Added `align-items: start` to `.controls-bar`, `.dl-more` and `.sims-layout`, removing all dead vertical space in `Playback` and `Files you take away`.
  - Redesigned the `Pick a motion` sidebar header (`#pick-heading` and `.gallery-section-head`) with a `--signal` light indicator, a subtle card, and a modern counter, and unified the `.back` and `.dl-back` buttons.
- **Missing source videos + better `Running`, `Sitting down` and `Washing dishes` (`web/public/media/clips/`, `web/src/video-overlay.js`, `web/clips/clip_correr-perfil-gvhmr.json`, `data/clips/clip_2026-10-23_correr-perfil_01.json`, `training/references/clip_correr-perfil-gvhmr-balanced.json`, `web/src/props.js`, `web/src/stage.js`):**
  - Encoded and integrated the missing PiP videos for `Walking away` (`clip_caminar-01-gvhmr.mp4`), `Group dance` (`clip_bailar-grupo-02-gvhmr.mp4`) and `Washing dishes` (`clip_lavar-04-gvhmr.mp4`), and replaced `Running` (`clip_correr-perfil-gvhmr.mp4`) with a clear close-up shot.
  - Fixed the `Running` cadence: before, it had only `1` cycle in `3.84 s` (`0.26 Hz`, unrealistic slow motion); now it runs `6` full athletic stride cycles in `3.84 s` (`1.56 Hz` = `187 pasos/min`, steps per minute) with forward progress of `1.45 m/s`, passing `check-retarget` and `check-mimic` (`3.8 s / 3.8 s`).
  - Replaced the park bench in `Sitting down` with the real chair with a backrest (`furniture/chair.glb`) placed behind the robot (`z = 0.43 m`), and added the `syncWashSink` module (`furniture/kitchenCabinet.glb` + stainless steel basin + soapy water + faucet + dishes) right under the robot's hands when `Washing dishes` is active in `Cocina`.
- **`#/delivery` — 9 packaged deliveries, clear version/steps, source video PiP, and `README` with no dead space (`data/deliveries/*`, `web/src/screens/delivery.js`, `web/src/screens/delivery.css`):**
  - Packaged the **9 complete deliveries** in `data/deliveries/` (`Walking · v2 GVHMR · 50M steps`, `Running · v2 GVHMR · 50M steps`, `Walking toward camera · v2 GVHMR · 50M steps`, `Dancing · v2 GVHMR · 50M steps`, `Jumping jacks · v2 GVHMR · 50M steps`, `Sitting down · v2 GVHMR · 50M steps`, `Gestures · v2 GVHMR · 50M steps`, `Counting with fingers · v2 GVHMR · 50M steps`, and `Walking · v1 MediaPipe · 20M steps` to compare v1 vs v2).
  - Added a Picture-in-Picture box (`.dl-source-pip`) with the original synced video inside the 3D viewer of `#/delivery`, and redesigned the `README` section (`.dl-guide-body` and `.dl-formats` in a 2-column card grid) with no horizontal or vertical dead space.
- **`#/milestones` — Full-screen `PhotoViewer` and unified chips (`web/src/screens/milestones.js`, `web/src/screens/strings/milestones.js`, `web/src/style.css`):**
  - Replaced the lightbox with the `<dialog class="photo-viewer">` viewer with a `450ms cubic-bezier(0.22, 1, 0.36, 1)` transition, a `3:2` stage with a blurred `.fill` background, a double `.layer` with cross-fade, and round buttons fixed in the viewport (`.v-close`, `.v-prev`, `.v-next`) that never move between landscape and portrait photos.
  - Unified the `Milestone 01` and `Milestone 02` chips (`.milestone-badge.signal` on a single line) and adjusted the main subtitle so it fits cleanly on one line.
- **UI/UX standards, motion tokens, Liquid Glass and SquashPressable (`docs/audit-playbook.md`, `.claude/skills/tridi-quality/SKILL.md`, `web/src/style.css`, `web/src/screens/delivery.css`):**
  - Added to `:root` and to the audit playbook the quantized timing ladder (`--beat: 600ms`, `--dur-micro: 150ms`, `--dur-quick: 300ms`, `--dur-turn: 450ms`, `--dur-settle: 600ms`, `--ease: cubic-bezier(0.16, 1, 0.3, 1)`, `--hover`), the 4-ink hierarchy (`--ink`, `--ink-body`, `--ink-soft`, `--muted`), the Liquid Glass specular rim (`--lg-blur`, `--lg-rim`) on floating overlays, the `:active` tactile feedback (`scale(0.97)` on cards/pills and `scale(0.92)` on round icon buttons), and the rule of zero references to the personal portfolio inside the Tridi repo.

---

## Update (2026-11-12 03:50) · Zero CLS in `#/delivery` and `#/milestones`, upright walking with physics, scene cleanup, and tighter lightbox

- **`#/delivery` — Zero CLS in the header, visible source video PiP, and stable chevron on hover (`web/src/screens/delivery.js`, `web/src/screens/delivery.css`, `web/src/style.css`):**
  - Fixed the width of `.dl-name` (`240px`, one line with `text-overflow: ellipsis`), `.dl-switcher` (`276px`) and the `.dl-meta` columns (`158px`, `84px`, `132px`, `148px`) to remove any horizontal or vertical jump when switching between long clips (`CONTAR CON LOS DEDOS`, `WALKING TOWARD CAMERA`) and short ones (`CAMINAR`).
  - Fixed the video source in `.dl-source-pip` (`VIDEOS[m.clip_id].video` with `import.meta.env.BASE_URL`, `autoplay` and `.play()` on mount) so the original video plays immediately in `#/delivery`.
  - Changed `background:` to `background-color:` in `select` and `select:hover:not(:disabled)` (`web/src/style.css`) and in `.dl-switcher` so the custom SVG chevron never disappears on hover.
- **Upright walking with physics on the Unitree G1 (`physics/src/sim.js`, `physics/src/policy.js`):**
  - Diagnosed in Node with MuJoCo WASM the cause of the forward lean (the "Michael Jackson step"): in single-leg support the pelvis dropped `5–9 cm` (`0.690 m` vs `0.782 m`), so the swing foot scraped the floor at `t = 1.24 s` and braked the thigh while the pelvis kept moving forward (`pTilt = 9.2°`, `tTilt = 17°–20°`).
  - Increased the vertical support in `_stepMimicBalance()` (`310 * scale + kpZ * (q[2] + 0.014 - qpos[2])` with `kpZ = 2200 * motor`, `kdZ = 145 * motor` and `kpRot = 520 * scale`) and added waist velocity damping (`-0.12 * qvel` on `waist_roll` and `waist_pitch`) in `policy.js`, reducing `pTilt` to `0.4°–1.7°` and `tTilt` to `0.9°–4.8°`.
- **Wider `Cocina` and `Depósito` scenes and zero object leaks between routes (`physics/scenes/cocina.json`, `physics/scenes/deposito.json`, `web/src/props.js`, `web/src/stage.js`, `web/src/robot-host.js`):**
  - Widened the perimeters of `Cocina` (`7,4 m × 7,4 m`) and `Depósito` (`7,6 m × 7,6 m`), lowered the perimeter walls to `0,55 m`, and lightened the `pared` (wall) material (`#6e6a63`) so they never block the camera or look black.
  - Added `clearStageProps(view)` with async guards (`wantChair`, `wantSink`), called both in `stage.dispose()` and in `attachRobot()` when not in `#/simulations`, guaranteeing that the `Sitting down` chair or the `Washing dishes` sink never show up on the landing (`#/`) or in `#/live`.
- **Landing navbar, tabs on 1 line, and `PhotoViewer` without black corners in `#/milestones` (`web/src/screens/home.js`, `web/src/landing/landing.css`, `web/src/screens/milestones.js`, `web/src/screens/strings/milestones.js`, `web/src/style.css`):**
  - Separated in the navbar the 3 story anchors (`Capture`, `Gym`, `Policy`) from the app routes (`Simulations`, `Milestones`) with a vertical `.topnav-sep` divider, and pointed the main CTA (`Try it live`) straight to `#/simulations`.
  - Adjusted `.milestone-tabs` (`max-width: 820px`, `white-space: nowrap`) so both tabs always fit on **a single line**, and added a CTA row (`.milestone-cta-row`) in `Milestone 01` to remove the vertical CLS when switching between `Milestone 02` and `Milestone 01`.
  - Adjusted `.photo-viewer .stage` so it hugs the exact edge of each photo with no `3:2` box and no black corners (`.fill { display: none }`), and raised the contrast of `.milestone-photo-tag` and `.photo-viewer figcaption`.

---

## Update (2026-11-12 12:30) · Technical deep dive of `docs/zaka-meeting.md` and 4-Station PackML Industrial Line (`factory_cell`)

- **Technical deep dive of [`docs/zaka-meeting.md`](../zaka-meeting.md) for today's meeting with Ing. José González (ZAKA, C.A.):**
  - Worked out in depth the 4 engineering crossovers with ZAKA's real stack (`Rockwell Studio 5000 / PowerFlex`, `Siemens TIA Portal / Sinamics`, `Wonderware / FactoryTalk`, `Cognex`, `Festo`, `Rice Lake`):
    1. **Retrofit and VFD ramp calculation (`P041/P042` / `p1120/p1121`):** Modeling reflected inertia ($J_{\text{eq}}$), mechanical play (*backlash*) and the S-curve in MuJoCo before powering old motors.
    2. **HMI Recipe Table (`ISA-88` / `PackML` — `UDT_FormatRecipe`):** Pre-calibrated matrix for format changes (`250 g`, `500 g`, `1 kg`) with drive frequency (`Hz`), ramp (`s`), piston stroke (`mm`), press height (`mm`), sealing time (`ms`) and optical debounce (`PE-02`).
    3. **Tridi compiler to `IEC 61131-3 Structured Text` (`SCL` / `ST` — `FB_TridiPackML_Sealer`):** Full example of an auditable deterministic function block with a *Hard Safety Interlock* (`xEStop_OK`) and a 3-level deployment architecture (Offline Recipe CSV, `AOI`/`FB` block, and *Shadow Mode* via `OPC-UA` / `Modbus TCP`).
- **4-Station PackML Industrial Line in MuJoCo (`physics/models/factory_cell/factory_cell.xml`, `physics/src/policy.js`, `web/src/screens/simulations.js`, `web/src/stage.js`):**
  - Expanded `factory_cell.xml` into a full 4-station industrial line: (1) dosing hopper and dynamic load cell (`PE-01`), (2) pneumatic aligner with a *Festo* manifold and a *Cognex In-Sight* overhead camera, (3) vertical heat-sealing gantry (`PE-02`) with an Andon stack light (`Verde / Ámbar / Rojo`, green / amber / red), and (4) discharge ramp to a Euro pallet with stacked batches (`PE-03`) + side NEMA 12 cabinet (`PLC + VFD + HMI + E-Stop`).
  - Added an interactive **HMI Format Change selector (`250 g` / `500 g` / `1 kg`)** in `#/simulations/factory_cell` that scales the package in 3D, updates the drive setpoints (`58,5 Hz` / `50,0 Hz` / `41,5 Hz`), piston and press in real time, and shows the exported PLC recipe ready for `Studio 5000` / `TIA Portal`.
  - Fixed the live telemetry link of `factoryReadout` in `stage.js` (`Variador VFD + Cinta / Pistón`, `Prensa + Fotoceldas PE1..PE3`, `Lotes OK / Merma`, `Estado PackML + Receta`).




## 2026-11-12 15:48 — Factory I/O 3D Labels, One-Way Flow with No Floating Parts, and Language Selector in Simulations

- **Solid 3D geometry with no floating parts (`physics/models/factory_cell/factory_cell.xml`):** Anchored the hopper (`HOPPER-01`) to the side rails, the vision lens and camera (`CAM-01`) to its arm, the fixed pneumatic cylinder (`sealer_barrel_fixed`) of the **Blue Press (`PRESS-01`)** to the upper orange bridge, the housing of the **Red Piston (`PUSHER-01`)** to the end of the belt (`x = +0.62 m`), the ramp support to the floor, and the pedestal of the `PLC/VFD` cabinet.
- **One-way 4-stage cycle (`physics/src/policy.js`):** Boxes always spawn at the left hopper (`x = -0.62 m`), move to the right without ever going in reverse, stop under the central bridge so the **Blue Press (`PRESS-01`)** seals the lid flush, continue to the end of the black belt (`PE-03`) where the **Red Piston (`PUSHER-01`)** discharges them toward the pallet, and in fault mode (`28% patinaje`, 28% slip) the blue press visibly crushes the out-of-phase box (it flattens and turns red).
- **Factory I/O-style 3D labels + live narrator + language selector (`web/src/stage.js`, `web/src/screens/simulations.js`, `web/src/style.css`):** Real-time 3D projection of the 6 tags (`HOPPER-01`, `CAM-01`, `PRESS-01`, `PUSHER-01`, `PALLET-01`, `PLC/VFD`), a bottom bar explaining the 4 steps live, full removal of horizontal scroll in the right panel, and a `langSwitch` button added in `#/simulations`, `#/live` and `#/upload`.


## 2026-11-12 16:30 — Belt Physics with No Bounce, Progressive Pallet Stacking (1..6), and Side Rejection with the Red Piston

- **Zero table slip and zero viscous bounce (`physics/src/policy.js`, `physics/models/factory_cell/factory_cell.xml`):** Table anchored to the floor (fixed `qpos[0..6]`) and an S-curve kinematic trajectory for the belt, press and piston with no spring oscillations.
- **Flush white seal without crushing the box:** The box comes in from the hopper (`HOPPER-01`) without a white seal, stops centered under the **Blue Press (`PRESS-01`)**, the press comes down exactly until it touches the top face (`95 mm` at `500 g`) without sinking in, and stamps the white seal on top.
- **Collision-free ramp + progressive stacking (`1/6 .. 6/6 cajas`, boxes) on the Pallet (`PALLET-01`):** Good boxes go straight to the end of the black belt, slide and tilt down the ramp to their spot on the pallet, and pile up stacked from `1` to `6` boxes.
- **Red Piston (`PUSHER-01`) + Side Reject Tray (`reject_tray_bed`) for badly sealed boxes:** In Fixed Timer mode (`28 %` slip), the box reaches the blue press late and ends up with the red seal crooked on the edge; when it reaches `PE-03`, it stops in front of the **Red Piston**, which extends in `+Y` and physically pushes the box in that same `+Y` direction through the rail gate into the reject tray.
