---
date: 2026-11-26
person: juan
branch: juan/studio-overhaul
area: web
session: 5e968f4c-102c-4c7e-aec4-bda676787578
---

# Standardization of the 3 3D Landings (`/`, `/rovers`, `/industrial`)

## What was done

- **Shared contract and Humanoids (`/`)** (`web/src/screens/home.js`, `web/src/navigation.js`, `web/src/strings-navigation.js`, `web/src/landing/landing.css`):
  - Added `${platformBarHTML({ current: 'humanoids' })}` to the Hero of `/`, matching `/rovers` and `/industrial`.
  - Unified the width of `.hero-caption`, `.capture-caption`, `.gym-caption` and `.policy-caption` with the single token `--card-width: min(36vw, 500px)` in `landing.css` (inherited by the 3 verticals: `500 px` on desktop and `358 px` on mobile).
  - Restored `.closing` ("Hardware is here") with the compact spacing and positioning from `main`, with no extra platform blocks and with a contextual main CTA per vertical (`humanoids` → `/simulations`, `rovers` → `/simulations/luigi_lab4`, `industrial` → `/assembler`) + a secondary `Milestones` CTA.

- **Tridi Rovers (`/rovers`)** (`web/src/landing/rovers/rovers-landing.js`, `rovers-world.js`, `rovers.css`, `strings.js`):
  - Restructured into **Hero + 3 chapters + Closing**:
    1. **Ch. 1 (`#design`) — Design V1 vs V2:** faithful distinction between V1 (`luigi_lab3`, fixed sensors with no rotating SG90 neck) and V2 (`luigi_lab4`, rotating SG90 servo).
    2. **Ch. 2 (`#sensors`) — Physics & Sensors:** fixed the checkpoints bug (`Stage 01 Entry`, `Stage 02 Chicane`, `Stage 03 Exit`) so it travels each real segment; added an interactive `Place Obstacle` / `Clear` button with live avoidance + `LiDAR Ping` and a `V2 · SG90 / V1 · Fixed` toggle.
    3. **Ch. 3 (`#sim2real`) — Tridi Policy & Sim-to-Real:** same `--card-width`, real evidence integrated with no dead space on the right and **only 1 main CTA** (`Simulate v2 →`).
  - Adjusted camera choreography: top-down start → top-down hold → front of the rover → behind the rover → back to top-down at the closing, with the `camTarget`/frustum lock verified on desktop and mobile.

- **Tridi Industrial (`/industrial`)** (`web/src/landing/industrial/industrial-landing.js`, `industrial-world.js`, `industrial.css`, `strings.js`):
  - Restructured into **Hero + 3 chapters + Closing**:
    1. **Ch. 1 (`#stations`) — Plant stations:** tour through the zones of the Giga-Factory campus (silos, main cell, palletizing/AGVs) with camera transitions.
    2. **Ch. 2 (`#validation`) — PLC validation:** `Optical sync · 0% waste` vs `Fixed timer · 28% slip` toggle, `Inject fault` button (`Faulted box en route -> PUSHER-01`) and an ISA-88 recipe selector (`250 g / 500 g / 1 kg`) with a live response.
    3. **Ch. 3 (`#policy`) — Policy & PLC Export:** same `--card-width`, specs and **only 1 main CTA** (`Open Assembler →`).
  - 3D fixes in `industrial-world.js`: optical sensors (`PE-01`, `PE-02`, `PE-03`) physically anchored to the structure/belt (zero floating elements), beams starting at each lens with smooth interpolation, and a continuous belt/arm/boxes cycle with no abrupt reset.
  - Connected `bindNavDropLinking` in `industrial-landing.js`.

## Verification

- `npm --prefix physics run check`: **passed** (`check`, `retarget`, `smplx`, `policy`, `onnx`, `mimic`, `smooth`, `touch`, `gestures`, `fingers`, `hand-hook`, `dex3`, `root`, `worlds`, `scenes`, `assembler`).
- `npm --prefix web run check`: **passed** (16 dictionaries, 985 ES/EN keys, 731 lookups + skeleton + video-overlay).
- `npm --prefix web run build`: **passed** (`vite build` in 852 ms).
- **Headless Chrome (`1440×900` desktop and `390×844` mobile)** on `/`, `/rovers` and `/industrial`:
  - `0` console, runtime and WebGL errors in the 6 route/viewport combinations.
  - `0` horizontal overflow (`scrollWidth === innerWidth`: `1440/1440` and `390/390`).
  - Identical card width in the 3 landings: `500 px` desktop, `358 px` mobile.
  - `.hero-platforms` present with the active vertical marked in the 3 Heroes; 3 chapters + compact `.closing` (`900 px` desktop / `844 px` mobile) with a contextual CTA on the 3 routes.
  - Interactive controls verified live and screenshots reviewed visually (`desktop-home-hero`, `desktop-home-closing`, `desktop-rovers-hero`, `desktop-rovers-ch2`, `mobile-rovers-ch2`, `desktop-rovers-closing`, `desktop-industrial-hero`, `desktop-industrial-ch2`, `mobile-industrial-ch2`).
- **Delta audit (`tridi-craft-audit` + `tridi-parity-audit`):** `0` P0/P1 blockers.

## Git status and next step

- Code checkpoint pushed earlier to `origin/juan/studio-overhaul` in commit `13ce19e` (no deploy and no push to `main`).
- This session log is ready locally on `juan/studio-overhaul` for Juan's review before the final commit or `scripts/ship.sh`.
