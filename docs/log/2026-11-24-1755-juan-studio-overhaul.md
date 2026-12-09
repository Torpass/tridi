---
person: Juan
branch: juan/studio-overhaul
session: a3bf16e0-f171-4c8c-8304-fe92949c7d47
started: 2026-11-24 17:55
status: closed
---

# Studio Product Overhaul (Phases 1 to 6)

## Goal

Run the full overhaul of Tridi Studio (`#/live`, `#/camera`, `#/upload`, `#/simulations`, `#/delivery`, `#/assembler`) on the local branch `juan/studio-overhaul` without touching `main` or pushing: unify the visual shell, fix the mobile/laptop camera, add real physical collision for the chair in MuJoCo and enable 24/7 local video capture in `#/upload`.

## What was done

- **Phase 1 + Phase 4 (`feat(web): unify Studio shell, sticky delivery bar, and playback speed controls`):**
  - Sticky `.app-topbar` with Liquid Glass and active-state hover immunity in `web/src/style.css`; unified radii (circles for icon-only buttons, pills for action buttons, `--r-card: 12px` for panels) and the same 2-pane geometry (`--studio-stage-h`) between `#/live` and `#/upload`.
  - Removed the extra `.screen-toolbar` mini-header from `#/assembler` (`web/src/screens/assembler.js`), moving the P&ID/CAD toggle to the `rightSlot` of `.app-topbar` and tightening the vertical rhythm in `web/src/screens/assembler.css`.
  - `#/delivery`: sticky `.dl-toolbar` under `.app-topbar` on desktop (static on mobile `< 1100px`), `SPEEDS = [0.25, 0.5, 1, 2]`, CSS specificity fix with `:where(.dl button:not(.app-topbar button))` for `.dl-speeds`/`.dl-seg`, and immediate sync of `pipVideo.playbackRate` when the speed changes.
- **Phase 2 + Phase 3 (`feat(live): full-viewport Liquid Glass dock, upper-body mode, and fast pose-only phone camera`):**
  - `#/live` redesigned to full viewport height (`calc(100svh - var(--topbar-h) - 42px)`) with a centered floating Liquid Glass dock and a strict state machine (`idle` / `connecting` / `live` / `saved`) in `web/src/screens/live.js` and `web/src/style.css`.
  - Automatic upper-body mode (`upperBodyOnly`) in `physics/src/retarget.js` and `physics/src/index.js`: locks legs and feet to `standQ` when they are out of frame in live mode and shows a calm `"Modo tren superior"` chip.
  - `#/camera` (`web/src/screens/phone.js`, `data/live/src/index.js`, `data/live/src/relay.js`): `getUserMedia` right on tap before downloading MediaPipe WASM, resolution capped at `480×360` and `24 fps`, `hands: false`, and only pose JSON is sent (~1 KB/frame, no heavy JPEGs every tick).
- **Phase 5 (`feat(simulations): add MuJoCo chair collision, curate clips, clamp feet, and declutter UI`):**
  - Added `SIT_CHAIR_SCENE` in `physics/src/scenes.js` (transparent static boxes for the seat `z = 0..0.42 m` and the backrest `x = -0.46 m`, with explicit contact pairs against the G1), aligned 1:1 with `chair.glb` in `web/src/props.js` and turned on automatically for `clip_sentarse-02-gvhmr` in `web/src/stage.js`.
  - Hid `clip_correr-perfil-gvhmr` and `clip_bailar-grupo-02-gvhmr` from the default showcase in `web/src/screens/simulations.js`.
  - Floor height clamp `Math.max(0, -lowest)` in `physics/src/retarget.js`.
  - Cleaner `#/simulations` UI: advanced `.tune` sliders collapsed by default on desktop and mobile, `360px` sidebar and `.pane-label` as a Liquid Glass pill.
- **Phase 6 (`feat(upload): browser-local MediaPipe video capture with optional GPU server mode`):**
  - Added `extractPoseClipFromVideo` in `data/live/src/index.js` (deterministic seek at `25 fps` with MediaPipe PoseLandmarker + the `createLiveCapture` filters in the browser).
  - `#/upload` (`web/src/screens/upload.js`, `web/src/screens/strings/upload.js`, `web/src/style.css`) opens straight into `pick` with `Navegador (24/7)` mode by default, without blocking if the tunnel to the Mac is off, while keeping the optional `Servidor GPU (3D / RL)` mode when the server responds.
- **Round 2: Desktop + Mobile polish on 3 core screens (`#/`, `#/simulations`, `#/live`):**
  - **Landing (`#/`, `fix(landing): ...`):** Removed the curved green top border on `.panel`, removed `.scroll-cue` and `.phone-arrows`, `.topbar` and `.btn` unified with Studio (`--r-card: 12px`, pills), circular mobile menu (`36×36 px`), `Open Studio` moved inside the mobile menu with the Studio accordion closed by default, mobile Hero on 2 lines without step pills, Gym force in steps of `100..500 N`, robot waves (`clip_saludar-02-gvhmr`) in Tridi Policy, footer no longer overlapping `.tries` and team in a `2×2` grid on mobile.
  - **Simulations (`#/simulations`, `fix(simulations): ...`):** Zoom and the vertical foot line matched 1:1 between human and robot + `Reset view` button and automatic alignment to the video angle, forces `100 / 300 / 500 N`, fixed-width `#speed` (`72px`, zero CLS), concentric `.mode` (`999px`), uniform compact PiP (`138×104 px`) with consistent labels (`Clic para ampliar` / `Clic para minimizar`), `Sitting down` keeps the normal world (`sceneId !== 'silla'`), `Stones` without an artificial square border, wind paused when the simulation is paused, `World`/`Place`/`Tune` hidden in `Without physics`, sliders in a `2×2` grid and `clip_lavar-04-gvhmr` hidden from the showcase.
  - **Live Camera (`#/live`, `fix(live): ...`):** One-row dock with no CLS, removed the duplicate button (`Stop & save` + `×` discard), copy without apologies about limitations, `Vista fija` / `Cámara libre` toggle (unlocks automatically when the 3D view is dragged), larger QR with 3D style and no session text, and mobile `.app-topnav` as a single-line horizontal strip on every Studio screen.

- **Interactive polish of Landing + Simulations + Live (desktop and mobile):**
  - Unified header: neutral white/glass hover on `Capture`, `Gym`, `Policy`, `Studio ▾`, `Milestones` and the language selector (`.lang-trigger`); the `How it learns` button matched to `Open Studio` in surface and hover.
  - Edge-to-edge fullscreen mobile menu with the language selector at the top left, full-bleed divider lines with inner padding and a `52px` `Open Studio` aligned at the exact same vertical position as `Push it`.
  - Desktop Hero with a closer 3/4 camera (`dist: 1.52`, `aim: 1.02`) and mobile Hero with a single row of 3 chips + free orbit turned off on touch/mobile screens.
  - Technical note recorded: the slight sideways lean of the torso at rest after ~3 s comes from the balance learned by the `g1-stand.onnx` (300M) checkpoint; to make it 100% straight in physics, `g1-stand` needs to be retrained with a higher `waist_roll` penalty.

- **Design System standardization (`docs/design-system.md`):**
  - Documented the rules frozen after the Header + Hero polish (3 surface levels over WebGL, unified popovers without nested borders, GPU compositing without flickering, attached mobile navbar with scroll lock and pure fade, ES/EN copy budget and progressive disclosure for dense Studio screens). Linked in `docs/README.md` and `AGENTS.md` so any future agent follows it automatically.

## What worked

- `npm --prefix data/live run check` passed green.
- `npm --prefix physics run check` passed all 13 suites (including `0.0e+0` parity in retargeting, scenes, worlds and assembler).
- `npm --prefix web run check` passed with 100% ES/EN parity and every lookup resolved.
- `npm --prefix web run build` built `web/dist` cleanly with 0 errors in every phase.

## What did not work

- No blocking failures. One detail caught and fixed in time: `.dl button:not(.app-topbar button)` in `delivery.css` had specificity `(0,2,2)`, which overrode `.dl-speeds button` `(0,1,1)`; solved by wrapping the reset in `:where(...)`.

## Decisions

- `juan/studio-overhaul` was rebased onto `origin/main` (leaving local `main` untouched) to bring in rule §2.5 of `audit-playbook.md` and the earlier delta audit of `#/assembler`.
- In `#/camera` only pose JSON is sent (no JPEG) to cut >95% of bandwidth through the Cloudflare tunnel; `#/live` renders the clean skeleton over the panel's dark background.
- The clips `clip_correr-perfil-gvhmr` and `clip_bailar-grupo-02-gvhmr` stay in `preloaded.json` so `#/delivery` does not break, but they are hidden from the default gallery in `#/simulations`.

## Next

- Juan manually tests the production build locally (`npm --prefix web run preview -- --host`) on the 5 screens + phone (`#/camera`).
- After Juan's manual approval, run `scripts/ship.sh` and push when he says so.
