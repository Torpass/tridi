---
person: Juan
branch: juan/studio-overhaul
session: 2f23e59b-0e11-4250-ba0d-55b49515bf15
started: 2026-11-25 02:24
status: open
---

# Studio Overhaul: Shared shell and every internal screen

## Goal

Bring every internal Tridi Studio screen (`#/simulations`, `#/live`, `#/camera`, `#/upload`, `#/delivery`, `#/assembler`, `#/milestones`, `#/net`) to 100% of the visual, motion, accessibility and responsiveness standard frozen in `docs/design-system.md` (Desktop `1440×900` / `1280×800` + Mobile `390×844` / `375×667`, ES + EN) with atomic local commits on `juan/studio-overhaul`, without `git push`, without touching `main` and without breaking the Landing (`#/`).

## What was done

1. **Shared shell (`web/src/header.js`, `web/src/style.css`):**
   - `.app-topbar` unified with a Level 1 surface in `::before` (`transform: translateZ(0)`, zero double `backdrop-filter` over WebGL), active state with an animated small green bar (`--signal`, `scaleX` on desktop / side `scaleY` on mobile), neutral hover in `@media (hover: hover) and (pointer: fine)` and a clean language dropdown without nested borders.
   - Mobile `<= 1000px`: attached full-width header (`position: fixed; inset: 0 0 auto 0; border-radius: 0`), fullscreen drawer with pure fade (`200ms ease`) and scroll lock (`html.style.overflow = 'hidden'`), collapsible `Studio` group with 18px icons and the language globe to the left of `X` (closes automatically when the language changes).
   - Uniform clearance (`padding-top: calc(var(--topbar-h) + 12px)`) on every mobile screen.
2. **`#/simulations` (`web/src/screens/simulations.js`, `web/src/style.css`):**
   - Progressive disclosure on mobile (`<= 720px`): 3D `#stage` as the main element on top → compact primary bar `#playback-group` below → `#conditions-group` collapsed by default in `<details id="conditions-disclosure">` → horizontal `#gallery`.
   - `touch-action: none` strictly on `.pane canvas`, Level 2 surfaces (`rgb(10 12 16 / 0.84)`) without double `backdrop-filter` over WebGL, tabular telemetry without CLS and a `<select>` fix (`-webkit-appearance: none` + `white-space: nowrap`).
3. **`#/live` and `#/camera` (`web/src/screens/phone.js`, `web/src/style.css`):**
   - `.live-grid` matched to `--studio-stage-h` (`1fr 1fr` on desktop, stacked vertically on mobile `<= 900px`), clean one-row `.live-dock` without double `backdrop-filter` or a `width/padding` transition, a single `--signal` CTA per state.
   - `#/camera` (`phone.js`) updated with `.phone-topbar` (wordmark + language selector), Level 2 `.phone-stage`, readable `.phone-big` and a full-width CTA on mobile.
4. **`#/upload` (`web/src/style.css`):**
   - Level 2 `.upload-panel` without `backdrop-filter`, `.dropzone > span` fixed for dark contrast over the `--signal` CTA, inherited blue accents migrated to `--signal`, mobile with a 16:9 preview on top and a proportional 2-column toggle that does not truncate ES/EN labels.
5. **`#/delivery` (`web/src/screens/delivery.css`, `web/src/scroll-fade.js`):**
   - Sticky toolbar without `backdrop-filter` over WebGL, a single main green CTA (`.dl-jump`) with `.dl-get` buttons in neutral dark-glass, zero nested borders in `.dl-formats > div`, `.dl-code` included in `mountScrollFade`, `touch-action: none` on the 3D canvas, exactly circular `.dl-play` buttons (`34×34`) and full-width `.dl-switcher` on mobile.
6. **`#/assembler` (`web/src/screens/assembler.js`, `web/src/screens/assembler.css`):**
   - 2-step flow and FDS cards unified to Level 2 (`rgb(10 12 16 / 0.84)`), zero nested borders in `.asm-hud-card`, `.asm-narrative-list li` and `.asm-comp-card`, main CTA in `--signal`, compact `P&ID` / `CAD` toggle on mobile (`58px` topbar without overlap) and `.asm-drop-card` left-aligned on mobile.
7. **Secondary screens (`#/milestones`, `#/net` in `web/src/style.css`, `web/src/screens/net.js`):**
   - `#/milestones` migrated to Level 2 without `backdrop-filter`, 4-tier ink (`--ink-body` in prose), zero nested borders in `.milestone-step`, wrapped hover, lightbox with circular buttons and no double blur, `.milestone-card` with `minmax(0, 1fr)` and `.milestone-badge` + `.milestone-tabs` adapted to mobile without clipping.
   - `#/net` integrated into `.app-topbar`. *(Note: `#/docs` and `#/team` do not exist as registered routes in `web/src/router.js`.)*

## What worked

- Visual verification in a real browser (Desktop `1440×900` + Mobile `390×844`, ES + EN) on every block with `0` console errors and `0` horizontal overflow.
- `npm --prefix physics run check` + `npm --prefix web run check` (`719` ES/EN keys) + `npm --prefix web run build` passed with `0` errors.

## Next

- Juan's final review on `npm --prefix web run preview -- --host` on `juan/studio-overhaul` before `scripts/ship.sh`.
