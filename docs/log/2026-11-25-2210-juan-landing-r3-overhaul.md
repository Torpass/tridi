---
person: Juan
branch: juan/studio-overhaul
session: 0dde3f2a-7b8c-4203-a1d4-2c9d575fcd5d
started: 2026-11-25 16:38
status: closed
---

# "Year 10000" Overhaul of the Landing, White-Chamber, `#policy` and R3 Adjustments

## Goal

Finish on `juan/studio-overhaul` (keeping the existing local changes and without deploying, merging or pushing to `main`) the 4 pending blocks:
1. "Year 10000" style 3D world for the landing (100% procedural/instanced, `0` `.glb`, `< 50` draw calls, open sky, 5 archetypes, symmetric sidewalks, wedge EVs and 3D street lights without backface culling, keeping `city.js` untouched).
2. Radial/hexagonal telemetry floor, **Tridi Gym** *White-Chamber* mode (`--gym-wash`), holographic push vector (`100–500 N`) and **Redeploy v2**.
3. Interactive `#policy` pose on desktop (left arm toward the card + cursor tracking) and mobile (both index fingers toward the card below) with smooth SLERP.
4. The 4 R3 adjustments from [`docs/research-humanoid-joint-tracking.md`](../research-humanoid-joint-tracking.md) (`smplx_*` + `spine` `[3,6,9,12]`, `2×21` 2D overlays + minimal head, `"Manos (+42 pts)"` toggle in `#/camera` and a hook for physical finger actuators).

## What was done

- **"Year 10000" 3D world (`web/src/landing/world.js`, `world-buildings.js`, `world-textures.js`, `world-foliage.js`):**
  - Cyber-night twilight sky controlled with deep `FogExp2`, a distant mega-skyline with beacons and a faded holographic horizon with no abrupt edges.
  - 5 futuristic archetypes with aerodynamic ribs, skywalks and subtle LED strips; symmetric sidewalks with cantilevered benches and glowing bollards; wedge-shaped EVs; and emissive 3D street lights visible from every angle with a single elliptical pool and a subtle volumetric cone.
  - `dressLandingWorld` with `setGymWash(amount)` (`0..1`), a `canvasCache` texture cache and a full `undress()` (`0` GPU leaks).
- **Telemetry, White-Chamber, Push Vector and Redeploy v2 (`web/src/landing/telemetry.js`, `web/src/push-arrow.js`, `web/src/screens/home.js`, `web/src/landing/landing.css`):**
  - Grid replaced by a precision radial/hexagonal reticle with concentric arcs, degree marks and contrast that adapts under `--gym-wash` (`~600 ms` when entering/leaving `#gym`).
  - `createPushArrow` rebuilt as a holographic vector with an animated chevron + an impact ring on the torso, scaled to `100–500 N` in `--signal` (`#c8ff2e`), backward compatible with `robot-pane.js`.
  - **Redeploy v2** in 4 phases (`1.080 ms`) with a volumetric scan and rebuild particles.
- **Interactive `#policy` pose (`web/src/screens/home.js`, `web/src/landing/landing.css`, `physics/src/{index,dex3}.js`):**
  - Desktop (`> 860px`): `.policy-caption` on the left, robot on the right facing the user and pointing with the left arm/hand + damped tracking when the cursor hovers over `.specs li`.
  - Mobile (`<= 860px`): card at the bottom and a front pose with both index fingers pointing down.
  - SLERP transition (`blendQpos` with the shortest path) with no camera jumps or resets, and lazy loading of `dex3.js` only when entering `#policy`.
- **R3 — 4 tracking and joint adjustments:**
  - **Adjustment 1:** `smplx_body_pose`, `smplx_global_orient` and `spine` (`[3,6,9,12]`) in `data/capture2/to_poseclip.py`, `docs/contract.md`, `web/src/contract.js`, `physics/src/motion.js` → `physics/src/retarget.js` and `web/src/skeleton.js` (42 joints).
  - **Adjustment 2:** `2×21` hands and a minimal head indicator (`0, 7, 8`) in `web/src/video-overlay.js`, `web/scripts/make-video-overlay.py`, `data/live/src/{index,draw,relay}.js`, `data/relay.py` and `data/overlay.py`.
  - **Adjustment 3:** **"Manos (+42 pts)"** toggle (`default: false`, ES/EN) in `web/src/screens/phone.js`, `web/src/screens/strings/phone.js` and `web/src/style.css`.
  - **Adjustment 4:** `createHandActuatorHook` hook in `physics/src/fingers.js` + `physics/src/index.js` (*no-op* at `nu = 29`, active on `Dex3`/`Inspire` `43`/`51` DoF) and a `meta.robot === 'unitree_g1'` gate in `physics/src/policy.js`.
- **Tier-5 hardening, Delta Audits and 2-layer Auto-Sync:**
  - Fixed `GAP-1..GAP-8` across the adversarial iterations, closing **`GAP-8`** with a shared `toHandPoints(arr)` in `physics/src/motion.js` and `physics/src/index.js` (`copyMotionHands`) plus regression tests in `physics/scripts/check-dex3.mjs` and `physics/scripts/check-smplx-retarget.mjs`.
  - Fixed the `WCAG 2.4.7` finding from the Pre-Commit Delta Audit in `web/src/screens/phone.js:252`: `if (event.detail) handsButton.blur();` to keep `:focus-visible` when activated with the keyboard (`Enter`/`Space`).
  - Synced [`../status.md`](../status.md), [`../ROADMAP.md`](../ROADMAP.md) and [`../architecture-and-sim2real.md`](../architecture-and-sim2real.md).

## What worked

- `npm --prefix physics run check`: **16/16 suites** green (`check-dex3` 4 sections including `playClip + frame` GAP-8, `check-smplx-retarget` 9 sections including `retargetClip` GAP-8, `check-policy` `|waist_roll| ≤ 0,44°`, `|torso_lat| ≤ 0,27°`, `4/4` pushes `150 N`/`250 N`).
- `npm --prefix web run check && npm --prefix web run build`: **`12` dictionaries (`720` ES/EN keys, `501` lookups)**, `check-skeleton`, `check-video-overlay` and a clean build in `1,19 s` (`web/dist` = `116 MB`, `og.png` = `280 KB`, `dex3` in a lazy chunk of `13,81 kB`).
- `npm --prefix data/live run check`: `check`, `check-facing` and `check-bones` green.
- `uv run --project data python -m data.check_relay && uv run --project data python -m data.check_overlay`: HTTP + WS relay (`153` frames and `4404` close) and overlay (`10/10`) green.
- Headless Chrome CDP E2E verification (42/42 assertions on desktop `1440×900` / `1280×800` and mobile `390×844` / `375×667`): `0` GPU leaks (`[0,0,0,0]`), `0` console errors, `0` `.glb` on `#/`, WCAG AA contrast `> 8:1` in `#gym` White-Chamber and `#policy`.

## What did not work / Resolved findings

- The Tier-5 cycle surfaced edge cases with malformed hand payloads (`GAP-7` in `copyFingers` and `GAP-8` in `copyMotionHands`/`retargetSteps` when `left`/`right` carry `null`, `{x,y,z}` objects or non-arrays), and the Delta Audit found an unconditional `handsButton.blur()` in `phone.js:252` that cleared keyboard focus. All of them were resolved and covered by tests.
- No push, merge or deploy to `main`, by explicit restriction of the session.

## Decisions

- Export `toHandPoints` from `physics/src/motion.js` and reuse it in `physics/src/index.js` to keep a single validator for `[x, y, z]` tuples, with no drift between `retargetSteps` and `copyMotionHands`.
- Use `if (event.detail) handsButton.blur()` in `web/src/screens/phone.js` instead of an unconditional `blur()`, in line with `header.js`, `home.js` and `simulations.js`.
- Keep `web/src/landing/city.js` and `physics/models/` untouched and leave the changes ready on `juan/studio-overhaul`.

## Visual refinement after Juan's local review

- **World lighting (`world.js`, `world-buildings.js`, `world-foliage.js`, `home.js`):** sun raised to `+4,5°` (bright blue hour), `FogExp2` (`0x222e42`, density `0,0115`), PMREM (`0,96`), `sunLight` (`2,45`), `hemiLight` (`1,45`) and exposure (`1,30`); architectural, sidewalk and foliage albedos raised for a sharp read at normal screen brightness.
- **No green side lines (`world.js`):** removed the `corridor-calibration-lines` to the left and right of the robot.
- **Tridi Gym — Dark Smoked-Slate Lab Chamber (`world.js`, `telemetry.js`, `home.js`, `landing.css`):** replaced the white White-Chamber (harsh flash) with a smoked slate-gray lab chamber (`#131922`) with a smooth `850 ms` transition, keeping `--signal` (`#c8ff2e`) bright and with no brightness shock when entering/leaving.
- **High-contrast 360° Push Arrow (`push-arrow.js`):** added a dark halo/casing (`#090c12`), a 3D conical tip + bright core (`#f2ffba`) and a radial impact reticle on the torso for full legibility even on direct frontal pushes.
- **Autonomous `#policy` section with real physics (`home.js`):** replaced the static/pointing pose with a continuous sequence using the real ONNX policies from `#/simulations` (`g1-bailar` → `g1-saludar` in a loop, preloaded when idle), with automatic recovery after a fall and a SLERP transition when entering/leaving.
- **More organic variety in the world (`world.js`, `world-foliage.js`):** 4 tree species (broad canopy, columnar cypress, multi-trunk birch, tiered Japanese maple), 3 bench styles (cantilevered wood, monolithic basalt block, seat with backrest), warm amber pedestrian light totems and 3 futuristic vehicle silhouettes (Wedge Coupe, Aero-SUV, Autonomous Urban Pod) in varied metallic finishes, keeping everything static except the robot, with checks/build green (`physics` 16/16, `web` check + build `761 ms`, visual verification in headless Chrome with no console errors).

- **Fine-tuned lighting, unified shaders and framing (`world.js`, `world-buildings.js`, `push-arrow.js`, `home.js`):**
  - Middle point for the twilight lighting: sun `+1,8°`, fog `0x151c29` (`0,0145`), PMREM `0,76`, `sunLight 2,18`, `hemiLight 1,20`, exposure `1,23`.
  - GLSL `fwidth` language unified with Redeploy v2 both in the `#gym` perimeter ring (counter-rotating arcs + fine ticks + soft halo in 1 draw call) and in `createPushArrow` (holographic beam + animated chevrons + impact reticle with arcs/radial cross in 2 draw calls).
  - More zoom in `#policy` (`dist: 2,25` desktop / `3,05` mobile) and a new heroic 3/4 front shot in the `#teams` closing (`az: -32, el: 4, dist: 4,4, aim: 1,05`). Build `758 ms`, 0 errors in headless Chrome.

- **Visual cohesion in `#gym` (`home.js`, `telemetry.js`, `push-arrow.js`):** perimeter ring fully static (no rotation); hip markers (translucent Fresnel node), feet (`footReticleMaterial`), CoM projection X (`comFloorReticleMaterial`) and support/fall lines unified in the same `fwidth` + soft halo style; and the push arrow simplified to a cylinder + minimal Fresnel cone + a single clean impact ring on the torso. Build `801 ms`, 0 errors in headless Chrome.

- **Luxury glass, pure arrow, centered specs on mobile and scalable 3D Studio Deck (`push-arrow.js`, `world-buildings.js`, `home.js`, `landing.css`, `strings.js`):**
  - `createPushArrow` reduced to a pure 3D Fresnel arrow (no extra ring/flat lines).
  - Nearby glass facades (`tridi-curtain-wall-luxury-v4`) upgraded to dark luxury mirror glass (`roughness 0,045`, `metalness 0,68`, `envMapIntensity 2,35`), a per-panel normal micro-tilt (`cwTiltX/Y`), ultra-thin anodized frames and grazing Fresnel shine.
  - On mobile (`<= 860px`), the 4 `#policy` specs are centered (`text-align: center; justify-items: center`).
  - `#teams` closing section redesigned as a scalable **3D Orbital Studio Deck** with filters by vertical (`Todo Studio`, `Humanoides`, `Rovers`, `Industrial`), vertical badges on each module, a 3D carousel with `perspective` + `rotateY`/`translateZ`, circular `←`/`→` navigation and touch swipe on mobile (`web check` `728` keys / `522` lookups, build `811 ms`, 6 desktop + mobile screenshots verified with `0` errors).

- **Mobile polish in `#policy` and the footer (`home.js`, `landing.css`):** reinforced centering of the 4 specs in `#policy` (`place-items: center`), aligned `© 2026 TRIDI` to the vertical center of the `tridi` logo and to the right (`align-items: center; justify-content: space-between`), and symmetrically centered the vertical dividers between `Studio | Product | Team` with an evenly spaced flex `.foot-sep`. Build `760 ms`, mobile screenshots verified with no errors.

## Next

- Juan's manual local review of `juan/studio-overhaul` (`npm --prefix web run preview -- --host`) before running `/tridi-release-audit` and `scripts/ship.sh`.
