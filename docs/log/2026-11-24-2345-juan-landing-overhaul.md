---
person: Juan
branch: juan/studio-overhaul
session: c301e3a8-496f-4f7e-b4aa-4b8ae8913cac
started: 2026-11-24 23:45
status: closed
---

# Landing Overhaul: Boot, Capture, Gym, Policy, Closing and Footer

## Goal

Run a complete, standardized pass over the rest of the Landing (`#/`) on Desktop + Mobile and ES + EN applying `docs/design-system.md`, keeping the Header and Hero frozen as the reference, on the local branch `juan/studio-overhaul` with no push and no changes to `main`.

## What was done

- **Boot loader (`?boot=1`, `web/src/screens/home.js`, `web/src/landing/landing.css`):**
  - Moved out of `.film` as a sibling (`position: fixed; z-index: 15`) so `.film-wash` does not darken it, hidden on load with `.film.ready ~ .boot`.
  - Standardized to a Level 2 surface (`rgb(10 12 16 / 0.84)`, `border: 1px solid var(--line)`, `border-radius: var(--r-card)`, no `backdrop-filter`), aligned to the `.sim-readout` slot (`bottom: 32px; right: var(--gutter)`) on desktop and to `top: calc(var(--topbar-h) + 12px)` on mobile, with a `tabular-nums` counter (`min-width: 5ch`) and a `2px` bar.
- **Tridi Capture (`web/src/screens/home.js`, `web/src/landing/landing.css`, `web/src/landing/strings.js`):**
  - `.capture-media` aligned to the same width as `.capture-caption` (`min(var(--card-width), calc(44svh * 16 / 9))`) to avoid vertical collisions on short laptops; `.frame` with `var(--bg)` background, `var(--line)` border and `var(--r-card)` radius.
  - Bilingual `aria-label` on `<canvas class="skeleton-canvas">` (`capture.skeletonShort`), `capture.textShort` balanced in ES/EN with `\u00A0`, and mobile position `top: calc(var(--topbar-h) + 12px)` + `text-align: left`.
- **Tridi Gym (`web/src/screens/home.js`, `web/src/landing/landing.css`, `web/src/landing/strings.js`):**
  - Fixed the range of the force slider's safe-zone bar (`(maxN - 100) / 400` for `100..500 N`) and added instant `.kick` tactile feedback to `.gym-push`.
  - Stage selector (`10M` / `100M` / `300M`) without nested borders, with `aria-pressed`, hover wrapped in `@media (hover: hover) and (pointer: fine)` and a contrast fix for `.axis-label` inside `.axis-stop.on` on mobile.
  - Telemetry without CLS: `tabular-nums` + fixed `min-width` on `.steps-now b` (`4.8ch`), `[data-gym="up"]` (`4.5ch`), `[data-gym="force"]` (`5ch`) and `\u00A0` in every unit.
- **Tridi Policy (`web/src/screens/home.js`, `web/src/landing/landing.css`, `web/src/landing/strings.js`):**
  - Robot pose refined into a balanced presentation stance (`updatePolicyPose` respecting `reducedMotion`, clean centering at `policyAnchor = { x: 0, y: 0 }`).
  - Padding unified with `.panel`, `2×2` grid of `.specs` as tonal tiles without nested borders (`border: 0`, `border-radius: var(--r-2)`), unbreakable units (`\u00A0`) and the `.policy-data` CTA with natural pill width on desktop and `100%` on mobile.
- **Closing + Footer (`web/src/landing/landing.css`, `web/src/landing/strings.js`):**
  - Removed dead CSS (`.vertical-*`, `.progress-track`, `.milestones`) and the double `backdrop-filter` over WebGL on `.try`.
  - `.try` cards standardized to Level 2 (`rgb(10 12 16 / 0.84)`, `border-radius: var(--r-card)`), icon in a `34×34px` container without border on desktop and a clean `18px` on mobile, `.try-go` turned into a borderless mono label (removes 5 competing green pills), hover wrapped in `@media (hover: hover) and (pointer: fine)` and `grid-column: 1 / -1` for the 5th card at `<= 1160px`, and a `2×2` grid on mobile.
  - Footer aligned to the exact width of `.closing-inner` (`padding: 28px 0 32px` desktop, `24px 0 32px` mobile), `display: grid` fix in `@media (max-width: 960px)` and `.foot-team-grid` in a `2×2` grid on mobile.
- **Round 2: Fine polish after Juan's live review (Desktop + Mobile):**
  - **Active navbar:** subtle green `--signal` bottom indicator (`2px`) on `.topnav > .nav-direct.active` (`Capture` / `Gym` / `Policy`) on desktop.
  - **Desktop Gym without 10M ↔ 300M flicker:** added `gymFlight` in `home.js` to pin the target stage during the Lenis glide without triggering the intermediate `100 M` stage.
  - **Compact Gym (Desktop + Mobile):** `.gym-status` moved to the right of `.steps-now` (`.steps-row`, zero dead gap on the right and one less vertical row); stage descriptions on a single line (`stage.0/1/2.text`) and the EN `stage.0.verdict` shortened to `Balance`; on mobile `.gym-controls` in 1 horizontal row (`Push it` on the left + `Force` slider on the right).
  - **Capture (Desktop + Mobile):** removed `max-width: 13em` from `.panel h2` so titles use the real panel width; same `1px solid var(--line-strong)` border on video and skeleton; on mobile stacked at the bottom in logical order (card on top, video+skeleton below) and `narrowShot` lowered (`aim - 0.56`, `el - 4`) + softer `.film-wash` to raise and better center the robot at the top.
  - **Policy (Desktop + Mobile):** `.policy-note` set to `max-width: none; width: 100%; padding-top: 14px;` with timeless copy (`múltiples terrenos` / `multiple terrains`); more compact `.specs` chips on mobile.
  - **Closing + Footer (Desktop + Mobile):** footer as a darker full-width band (`rgb(5 6 8 / 0.96)`) set apart from the `.closing` background; `Team` on mobile in a single vertical column; mobile Closing compacted with its own short copy (`close.textShort` and `try.*SubShort`).
- **Round 3: Polish of animations, mobile and final compaction:**
  - **Animated active navbar + fast direct jump:** animated green `--signal` bar (`scaleX` on desktop, side `scaleY` in the mobile menu `<= 1000px`); faster `scrollTo` (`0.75s`) and `updateWash()` pinned to `navFlight.chapter` so `Capture → Policy` does not light up `Gym` while crossing it.
  - **`.film-hud` corner marks:** removed `visibility: hidden` in `.is-closing` so the corners disappear with the same smooth `0.45s` fade they appear with.
  - **Policy:** removed `.policy-note` and its divider (`home.js`, `strings.js`, `landing.css`).
  - **Capture + mobile camera:** order reversed only on mobile (video + 3D skeleton on top, `Tridi Capture` card below at the same `bottom: var(--s-5)` as Gym/Policy), consistent `--wash-floor` (`0.84`) and `narrowShot` adjusted (`aim - 0.38`, `dist * 1.38`) to show less floor.
  - **Closing + Footer:** on mobile the 5 Studio tools are merged into a single Level 2 panel of 5 compact rows with dividers (no odd 5th card and much less vertical height); `.footer` respects the `.closing-inner` width again (`max-width: 1240px`, dark card `rgb(6 7 9 / 0.94)` with `border-radius: var(--r-card)`) and `Team` on mobile goes in a continuous horizontal row (`flex-wrap: wrap`).
- **Round 4: Desktop Closing icons, navbar-width Footer and mobile Policy strip:**
  - **Desktop Closing:** removed the repeated `Open →` / `Upload →` texts (`strings.js`, `home.js`), replaced by a minimalist `.try-arrow` (`→`) with a shift animation + `--signal` color on hover; `.try-icon-wrap` icons enlarged to `44×44px` (`22×22px` SVG) and descriptions balanced to exactly 2 lines in ES and EN.
  - **Footer at the exact width of `.topbar`:** on desktop `width: min(1680px, calc(100% - var(--frame-x) * 2))` with `.foot-bar` aligned to `1240px`; on mobile attached full-width (`border-radius: 0`) and `Team` on a single continuous line (`flex-wrap: nowrap; justify-content: space-between; font-size: clamp(10.5px, 2.85vw, 12.5px)`).
  - **Mobile Policy:** 4 metrics compacted into a single horizontal strip of 4 columns (`repeat(4, minmax(0, 1fr))`) with vertical dividers and 1-word labels (`ONNX` / `Motores` / `Ciclo` / `Latencia`), removing all empty space on the right and cutting vertical height.
- **Round 5: Closing cards without arrows, 1240px Footer and 3 columns on mobile:**
  - Removed `.try-arrow` on desktop and mobile; mobile Closing restored to individual Level 2 cards with the icon in a `34×34px` container (different from the Studio dropdown).
  - Desktop footer back to `max-width: 1240px` (no empty gap in the middle) and mobile footer compacted to 3 symmetric columns (`Studio` | `Producto` | `Equipo`).
- **Round 6: Interactive Tridi Policy (29 live motors), symmetric Footer with dividers and dropdown/accordion transitions:**
  - **Tridi Policy (`home.js`, `strings.js`, `landing.css`):** now runs real ONNX policies live (`Equilibrio` `g1-stand`, `Saludar` `g1-saludar`, `Caminar` `g1-walk` loaded on demand) with a 3-button selector + a compact real-time monitor of the 29 actuators (`<canvas class="policy-bars">` reading `view.sim.data.ctrl` at 20 Hz + tabular peak `%`) on desktop (`28px`) and mobile (`20px`).
  - **Footer (`landing.css`):** symmetric horizontal padding (`28px 36px`) and vertical dividers `border-left: 1px solid var(--line)` between `Studio | Product | Team` on desktop and mobile; on mobile the `Tridi` logo and `© 2026 TRIDI` sit on the same row aligned to the baseline.
  - **Dropdowns and mobile accordion (`style.css`, `landing.css`, `home.js`):** smooth GPU transition (`translateY(-6px) scale(0.98)` + `opacity`, `220ms var(--ease)`) on `.nav-drop-panel` (Studio) and `.lang-menu` (Language); the Studio mobile accordion wrapped in `.nav-drop-inner` with `grid-template-rows: 0fr → 1fr` (`260ms var(--ease)`) instead of `display: none`.
- **Round 7: Landing wrap-up before the autonomous Studio overhaul:**
  - Temporarily reverted the interactive 29-motor monitor in Tridi Policy (it will be picked up again later with more time).
  - Footer dividers replaced by short centered vertical separators (`::before`, `height: 56%` desktop / `60%` mobile, `.topnav-sep` style) in the center of the gap between columns; on mobile `© 2026 TRIDI` sits right next to the logo (`justify-content: flex-start; gap: 10px`).

## What worked

- Pre-Commit Delta Audit (`craft` + `parity` + `motion` + `a11y`): 0 double `backdrop-filter` in the touched sections, 100% of hovers wrapped in `@media (hover: hover) and (pointer: fine)`, 0 nested borders.
- `npm --prefix web run check` passed (`716` ES/EN keys, `494` lookups).
- `npm --prefix web run build` built `web/dist` in `675ms` with 0 errors.

## Next

- Next autonomous chat (`/caveman` + `/goal`, 30–60 min) applying exactly the same Design System (`docs/design-system.md`) and audits (`docs/audit-playbook.md`) to ALL Tridi Studio screens (`#/simulations`, `#/live`, `#/camera`, `#/upload`, `#/delivery`, `#/assembler`, `#/milestones`, `#/docs`, `#/team`) on desktop and mobile with visual verification in the browser, on `juan/studio-overhaul` with no push and without touching `main`.
