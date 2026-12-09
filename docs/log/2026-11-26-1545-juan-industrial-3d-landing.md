---
person: Juan
branch: juan/studio-overhaul
session: 8218dc4f-4ef9-4d1a-bf92-d5f441a9c4bf
started: 2026-11-26 15:45
status: open
---

# Scrollable 3D visual landing for Tridi Industrial (`/industrial`)

## Goal

Replace the generic `vertical.js` view for `/industrial` with a cinematic scrollable 3D experience in `juan/studio-overhaul` focused on `factory_cell` (conveyor belt + sealing press + diverter piston + 6-axis palletizing robot arm + PLC S7-1200 / PackML cabinet) inside a futuristic dark-monochrome plant environment with `--signal: #c8ff2e` accents, isolated in `web/src/landing/industrial/` with lazy loading in `web/src/router.js` and without touching `/`, `home.js`, `header.js` or `milestones`.

## What was done

- **Dedicated modules in `web/src/landing/industrial/`:**
  - `industrial-world.js`: synchronous procedural Three.js WebGL scene (`0` external `.glb`, no wait for MuJoCo WASM, `FILM_PIXEL_RATIO = 1.5`, architectural PMREM and full `dispose()` of GPU/ResizeObserver/rAF on unmount). It replicates the real geometry and stations of `physics/models/factory_cell/factory_cell.xml` (hopper/weighing `ST-01`, vision + sealing gantry + Andon tower `ST-02/03`, pneumatic piston + reject tray + Euro-pallet `ST-04`, NEMA 12 PLC S7-1200 cabinet + HMI, `PE-01/PE-02/PE-03` optical beams in `--signal`) plus an articulated 6-axis robot arm and a minimalist industrial hall with trusses, linear light fixtures and a holographic focus ring per station.
  - `industrial-landing.js`: 3-chapter narrative + unified closing (`closingSectionHTML` + `footerHTML`), Lenis smooth scroll + interpolated cameras per chapter, interactive 4-station selector in Chapter 2 (`Tridi Assembler`), live PLC mode toggle (`Sync óptico 0,0 % merma` vs `Timer fijo 28,0 % patinaje`) and `ISA-88` recipes (`250 g / 500 g / 1 kg`) in Chapter 3 (`Validación física & PLC / PackML`), unified bottom-right HUD (`PACKML · EXECUTE / FAULT`, cycle, scrap and `PE-01..03` LEDs) and CTAs to `/assembler`, `/simulations/factory_cell` and `/delivery`.
  - `industrial.css`: styles scoped under `.industrial-landing` following `docs/design-system.md` (a single green CTA per chapter, active contrast immunity on `:hover`, mobile layout `<= 860px` with scroll-snap and `.phone-arrows`).
  - `strings.js`: full bilingual ES/EN dictionary registered in `web/scripts/check-i18n.mjs`.
- **Lazy wiring in `web/src/router.js`:** `/industrial` loads `./landing/industrial/industrial-landing.js` as a separate chunk (`39.95 kB` JS / `14.00 kB` gzip; `5.28 kB` CSS / `1.51 kB` gzip).

## What worked

- `npm --prefix web run check`: `17` ES/EN dictionaries (`983` keys), `750` lookups, `check-skeleton` and `check-video-overlay` green.
- `npm --prefix web run build`: Vite `8.3.4` (`411` modules) in `776 ms`, separate `industrial-landing` chunk.
- Visual check in a real browser (`1440×900` desktop and `390×844` mobile) with `0` console/WebGL errors both during load/interaction and when unmounting the route toward `/rovers`.

## What did not work (and was fixed)

- The first pass of screenshots found: (1) the global rule `button:hover:not(:disabled)` overriding the green background of the active station button on hover, (2) a redundant `.eyebrow` next to `.hero-platforms`, (3) a third CTA (`Ver Entregables`) in `#validation` touching the bottom edge at `900 px` height, and (4) a mobile framing that was too tight in the Hero. All fixed and re-verified in v2 screenshots.

## Decisions

- Use a dedicated Three.js scene in `industrial-world.js` (mirroring the real coordinates/stations of `physics/models/factory_cell/factory_cell.xml`) instead of sharing the MuJoCo G1 singleton from `robot-host.js`, to get instant startup, 0 interference with `/` and a deterministic WebGL `dispose()` when changing routes.

- **Iteration v3 (Juan's feedback — scale, density, `world.js` lighting, Hero copy and drag-orbit):**
  - `industrial-world.js`: scaled to a 1:1 mega-factory (main cell `6.0 m`, dosing silo `2.8 m`, sealing gantry `2.45 m`, 6-axis industrial arm `2.4 m`, NEMA 12 Siemens S7-1200 cabinet + canvas-rendered SCADA HMI screen `2.15 m`), added 2 active parallel lines (`z = ±5.8 m`) with moving arms and boxes, a moving overhead crane, 2 autonomous AGVs in the aisles, a raised mezzanine, AS/RS racks, and cyber-twilight lighting identical to `world.js` (`0x151c29`, `Sky` PMREM, PBR floor `world-textures.js`, Fresnel volumetric cones and elliptical pools). Fixed the drag-and-drop direction (`z - sin(az)`, identical to `home.js`).
  - `strings.js` + `industrial.css`: trimmed the Hero to the same copy budget as Humanoids (`Plantas que corren / antes del PLC`), a 2-line lede with no cut on the left, and dynamic orbital focus per station when switching between `ST-01`, `ST-02/03`, `ST-04` and `PLC S7-1200`.

- **Iteration v4 (physical palletizing IK + wide and calm Giga-Factory campus):**
  - `industrial-world.js`: replaced the oscillating motion with **analytic 2-link IK with quintic (minimum-jerk) easing** on the 6-axis arm: the box stops at the buffer end stop (`x = 2.35`), the gripper physically picks it up, traces a smooth arc and stacks it on the Euro-pallet (`2×2×2`, 8 real positions); when the 8 slots are full, the shuttle slides the full pallet along the roller bed while an empty pallet comes in (zero boxes disappearing). In `slip` mode, the piston pushes the box down the inclined ramp, falling by gravity into a walled reject bin.
  - World expanded to a **`140×80 m` Giga-Factory** campus with an architectural shift-lens camera identical to `home.js` (`m[9] = -m[5] * tan(el)` + `Sky` + `FogExp2 0.0135`): 3 distinct zones (central bay + 2 calm parallel lines at `z = ±9.5 m`, a stainless-steel silo wing with overhead piping and a glass-walled control room mezzanine with stairs) and varied props (electric forklift, tugger with pallet, 2 AMRs parked at a charging base, HMI operator stations + tool cabinets, safety bollards and architectural planters with indoor trees).

## Next

- Iterate visually with Juan on `/industrial` in `juan/studio-overhaul` (no deploy and no merge/push to `main`).
