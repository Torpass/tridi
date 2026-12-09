---
person: Juan
branch: juan/studio-overhaul
session: 962e8065-f685-4442-bf77-d4c54aed6345
started: 2026-11-26 10:15
status: open
---

# Multi-vertical architecture, unified navigation and clean routes

## Goal

Redesign the product architecture, navigation and routing of `web/` on the `juan/studio-overhaul` branch to present Tridi as a multi-vertical platform on `trytridi.com`: keep `/` opening with Humanoids + a platform selector, create dedicated landings (`/humanoids`, `/rovers`, `/industrial`, `/electronics`), unify the grouping into 2 sections (`Verticales` + `Herramientas de Studio`) in the topbar and the closing section (`Hardware is here`) on both desktop and mobile, and migrate from `#/...` to clean History API routes with redirection from legacy URLs and a native SPA fallback — preserving the "Year 10000" 3D world, `#capture`, `#gym`, `#policy` (`g1-bailar`/`g1-saludar`), the R3 settings, `milestones` and the internal layout of the individual Studio screens, with no deploy, merge or push to `main`.

## What was done

- **M1 — Clean History API routes and SPA base (`R3`):**
  - `web/vite.config.js`: set `base: '/'` and `appType: 'spa'` for clean routes in dev/preview and the native Cloudflare Pages SPA fallback (no `404.html` or `_redirects`, keeping `web/public/_headers`).
  - `web/index.html`, `web/src/video-overlay.js`, `web/src/screens/live.js` (`PHONE_WEB`), `web/src/screens/delivery.js`, `web/src/screens/home.js`: migrated entry paths (`/src/main.js`), media (`/media/...` + `resolveAsset()`) and QR/screen links.
  - `web/src/router.js`: migrated to the History API (`/`, `/humanoids`, `/rovers`, `/industrial`, `/electronics`, `/simulations`, `/live`, `/upload`, `/delivery`, `/assembler`, `/milestones`, `/camera`, `/net`) with `popstate`, `<a>` interception, automatic redirection from `#/...` and Spanish aliases (`OLD_NAMES`) via `history.replaceState` preserving `?api`/`?lang`/`?debug`, smooth scrolling to anchors (`#capture`, `#gym`, `#policy`, `#home`, `#try`) via `tridi:anchor` + `scrollToHash`, and cancellation of fast transitions (`cancelPending()`, a `FADE_MS = 180` guard and the `SLOW_MS` race).
  - `physics/src/policy.js`, `web/src/stage.js`, `physics/scripts/check-assembler.mjs`: fixed the `sr.neckDeg` `TypeError` in `scanWheeledSensors` when opening `/simulations/luigi_lab4`.
- **M2 — Unified navigation, selector on `/` and closing section (`R2` + `R1`):**
  - `web/src/navigation.js` + `web/src/strings-navigation.js` (registered in `web/scripts/check-i18n.mjs`): single extensible source `VERTICALS` (`humanoids`, `rovers`, `industrial`, `electronics`) and `STUDIO_TOOLS` (`simulations`, `live`, `upload`, `delivery`, `assembler`) with an explicit matrix of tools per vertical (`Humanoids`: `simulations`, `live`, `upload`, `delivery`; `Rovers`: `simulations`, `delivery`; `Industrial`: `assembler`, `simulations`, `delivery`; `Electronics`: `"Próximamente"` preview / `tools: []`).
  - `web/src/header.js`, `web/src/screens/home.js`, `web/src/style.css`, `web/src/landing/landing.css`: unified top dropdown with 2 sections (`Verticales` + `Herramientas de Studio`), viewport fitting (`positionNavPanel()`), `inert` on the mobile drawer, synced `Hardware is here` closing section and 4-column footer, and the `.hero-platforms` selector on `/`, keeping the "Year 10000" 3D world, `#capture`, `#gym`, `#policy` (`g1-bailar`/`g1-saludar`) and `milestones` intact.
- **M3 — Dedicated landings per vertical (`R1`):**
  - `web/src/screens/vertical.js`, `web/src/screens/vertical.css`, `web/src/screens/strings/verticals.js` (registered in `web/scripts/check-i18n.mjs`):
    - `/humanoids`: `unitree_g1` (29 DoF, 33,3 kg) and `unitree_h1` (19 DoF), `/media/caminar.mp4` (`preload="metadata"`), anchors to `/` (`/#capture`, `/#gym`, `/#policy`) and exclusive tools.
    - `/rovers`: `luigi_lab3` and `luigi_lab4` (`5.000.000` steps), lazy video selector (`/media/luigi-sim2real.mp4` ↔ `/media/luigi-hardware.mp4` with pause when off-screen), 6 lazy CAD/hardware images and links to `Simulations` (`luigi_lab3`/`luigi_lab4`) and `Deliveries`.
    - `/industrial`: `factory_cell` (`4,4 s` cycle, `0,0 %` scrap, `ISA-88` `250 g / 500 g / 1 kg`) + `Assembler` (vector `.dxf`/`.pdf`, 16 `ANSI/ISA-5.1` classes, FDS, `.csv` I/O, `.scl`/`.L5K`) and direct links to `Assembler`, `Simulations` (`factory_cell`) and `Deliveries`.
    - `/electronics`: honest `"Próximamente"` / `"Coming soon"` preview based on `physics/components/catalog.json` (`Arduino UNO R3`, `ESP32`, `PLC S7-1200`, `L298N` vs `TB6612FNG`), with no tools and no fake telemetry.
  - Budget preserved: zero internal layout/CSS changes in `live`, `upload`, `simulations`, `delivery`, `assembler` and `milestones`.
- **E2E hardening (Tiers 4–5):**
  - `physics/src/index.js`: `opChain` serialization, `policySeq`/`worldSeq`/`placeSeq` counters and `cancelPending()` in `createSimView` against BFCache/unmount races in `Simulation.puppet()`.
  - `web/src/robot-host.js`, `web/src/stage.js`, `web/src/robot-pane.js`, `web/src/screens/delivery.js`, `web/src/screens/home.js`, `web/src/main.js`, `web/src/i18n.js`: `attachQueue` + `FINAL_LEVEL`/`missingPolicy` recovery, `dispose()` and WebSerial cleanup (`#arduino-connect`), unmount guards in `delivery.js`, `isG1Sim` in `home.js`, skipping `loadRobot()` on `/camera/:id`, `aria-checked` and focus return when pressing `Escape`.
- **Layer 1 and Layer 2 documentation:**
  - Updated `docs/status.md`, `docs/ROADMAP.md`, `docs/infra-and-security.md`, `docs/architecture-and-sim2real.md` and `docs/README.md` (without touching previous session logs or Pastor's, César's or Ale's sections).

## What worked

- `npm --prefix physics run check`: **16/16** suites green (`exit 0`).
- `npm --prefix web run check`: **14** ES/EN dictionaries, **824** keys, **583** lookups, **17** clips + `check-skeleton` + `check-video-overlay` green (`exit 0`).
- `npm --prefix web run build`: Vite `8.3.4`, **399** modules; `web/dist` = **288 files** (`< 20.000`), **186,17 MB** (`177,55 MiB`), largest file `media/luigi-hardware.mp4` = **22,45 MiB** (`< 25 MiB`), `og.png` = **278 KB**, `_headers` intact and no `404.html` or `_redirects`.
- Headless Chrome E2E suite (desktop and mobile, Tiers 1–5): **167/167 PASS** (`Tier 1: 65`, `Tier 2: 65`, `Tier 3: 16`, `Tier 4: 6`, `Tier 5: 15`, `0` failures).

## What did not work

- `sr.neckDeg.toFixed` threw a `TypeError` when entering `/simulations/luigi_lab4` directly (fixed in `physics/src/policy.js` and `web/src/stage.js`).
- Race between `:focus-within:not(.dismissed)` and `bringToFront` when closing the dropdown with `Escape` (fixed with `restoringFocus` and `suppressFocusOpen`).
- Intermittent `RangeError` in `Simulation.puppet()` when navigating fast or coming back via BFCache on `/delivery` (fixed with `opChain`/`cancelPending()` and `attachQueue`).
- `popstate` and anchors out of sync during the `180 ms` fade in `router.js` (fixed with `isTransitioning` + `cancelPending()`).

## Decisions

- Use the native Cloudflare Pages SPA fallback (`base: '/'`, `appType: 'spa'`) without `404.html` or `_redirects` to avoid redirect loops and keep `web/public/_headers`.
- Keep `/` opening with Humanoids next to the platform selector, instead of turning `/` into a static directory with no 3D world.
- Centralize verticals and tools in `web/src/navigation.js` + `web/src/strings-navigation.js` so verticals can be added or removed without touching grids or per-screen CSS.
- Keep the internal layout of the individual Studio screens (`live`, `upload`, `simulations`, `delivery`, `assembler`) and of `milestones` unchanged.

## Next

- Juan's manual visual review in local preview on `juan/studio-overhaul` (all changes are uncommitted and unmerged).
- After Juan's approval: grouped commits and `scripts/ship.sh` (`J-Ship` in `docs/ROADMAP.md`), plus the active tasks `J-1` and `J-2`.
