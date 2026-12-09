---
person: Juan
branch: juan/studio-overhaul
session: 0708e4e8-bd13-4906-a26f-4d0ebcfe3bd8
started: 2026-11-26 00:08
status: open
---

# Full redesign of `#/milestones` (futuristic Bento, Custom Player and unified Viewer)

## What was done

- **`web/src/screens/strings/milestones.js`:** Removed old `.ms-rail` and `.ms-facts` keys; added bilingual ES/EN labels for horizontal tabs (`tab.*`), the custom player (`vp.*`) and the unified viewer (`lb.*`), keeping the real links to `Startup Venezuela Summit` and `Platanus Hack 26`.
- **`web/src/screens/milestones.js`:**
  - Top horizontal selector `.ms-bar` with `mountScrollFade` (`data-scroll-fade`) and keyboard navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`), with no sidebar and no counter.
  - Clean editorial header `.ms-hero` (kicker with a `--signal` dot, 1 green CTA + 1 dark-glass CTA, display title in `Inter Tight` uppercase, direct intro with no `.ms-facts` card on the right).
  - Unified 12-column Bento Grid for `Sim-to-Real` (Luigi) and `Platanus Hack 26` (`platanus-pitch.mp4` first, at a contained `span 7` size).
  - Tridi-style custom video player (play/pause, interactive scrubber with `--signal`, `tabular-nums` time, mute/unmute, open-in-viewer button; zero `<video controls>` and zero native fullscreen).
  - Unified viewer `.ms-viewer` (photos + videos in a single fixed `3:2` frame on desktop / full-room on mobile, `var(--line-strong)` border, `.ms-corner` corners, dark Tridi BG grading, 2-layer cross-fade, custom video controls, scroll lock, `close`/`prev`/`next` buttons with a sober neutral hover without `scale(1.06)` or green glow, and a minimal footer `Event · 1 / N`).
- **`web/src/style.css`:** Replaced the whole `#/milestones` and `.photo-viewer` block with styles aligned to `landing.css` and `docs/design-system.md` (`hover: hover` gated, zero `translateY` on hover, zero double `backdrop-filter`, responsive `<= 1000px` / `<= 860px` / `<= 768px` / `<= 640px`).

## What worked

- `npm --prefix physics run check`: 16/16 suites green.
- `npm --prefix web run check && npm --prefix web run build`: i18n, skeleton, overlay and clean build (`659 ms`).
- Visual and DOM check in headless Chrome (`1440×900` and `390×844`, `EN`/`ES`): `0` videos with `controls`, `0` horizontal overflow, fixed `1158×772` (`3:2`) frame identical for video and photo, scroll lock verified when opening/closing the viewer.
- Adjustment after mobile visual inspection: `white-space: nowrap` on `.ms-cta` (avoided a line break in `Abrir Simulaciones →`) and fine-tuned brightness in `.ms-v-fill`.

## Next

- Juan's manual visual review in local preview on `juan/studio-overhaul`.

## Adjustment v2 after Juan's visual review

- **Initial chronological order:** `Platanus Hack 26 Caracas` (`Oct 2026`) first and active by default; `Primer Sim-to-Real físico` (`Nov 2026`) second.
- **Real full-width:** removed `max-width` from `.ms-title` and `.ms-intro` (`1334px` = 100% of the container).
- **Pure gallery without noise:** removed `.ms-corner` (white corners), `.ms-tile-chip`, `.ms-tile-cap`, `.ms-tile-expand` and inline video bars in the grid. Row 1 balanced `50/50` (`ms-span-6` + `ms-span-6`, exactly `661×441`) and Rows 2–3 in `3` uniform `3:2` columns.
- **Ambient blurred BG on photos and videos:** `.ms-bg-fill` on non-`3:2` grid cards and `.ms-v-fill` / `.ms-v-fill-vid` synced in the unified viewer (`blur(32px) saturate(1.25) brightness(0.56)`).
- **Tridi's own controls and visible hovers:** geometric buttons (`border-radius: 10px`), the viewer's video bar as 1 thin line `.ms-v-hud` (`height: 38px`) only inside the viewer, and sober higher-contrast hovers (`rgb(241 243 238 / 0.16)` + `0.52` border).
- Verified `npm --prefix web run check` (`712` keys, `477` lookups), `npm --prefix web run build` (`854 ms`) and Chrome screenshots desktop (`1440×900`) + mobile (`390×844`).

## Adjustment v3 — Symmetry, Tridi circles and asymmetric editorial mosaic

- **Symmetric 1:1:1 spacing:** `--ms-pad: 24px` (`16px` mobile) exactly matches the panel's top padding, the space between the button row and the title (`24px`), and the space to the gallery (`24px`).
- **Tridi shape standard (`docs/design-system.md`):** restored circles (`border-radius: 50%`) on `.ms-v-btn` (`close`, `prev`, `next`), `.ms-vid-badge` and `.ms-hud-btn`, and a pill-type playback bar (`border-radius: 999px`) on `.ms-v-hud`.
- **Varied editorial mosaic (`.ms-bento` with `grid-auto-rows: 176px`):**
  - *Platanus Hack 26:* Row 1 `6+6` balanced; Row 2–3 `3` (vertical `9:16` 3:12 AM) + `5` (focal table photo) + `4` (2 stacked `16:9` clips); Row 4 `8` (wide rehearsal) + `4` (team portrait).
  - *Luigi Sim-to-Real:* Row 1 `6+6` videos with ambient fill; Row 2–3 `8` (panoramic CAD `3:1`) + `4` vertical (real sensors) + `4+4` CAD drawings; Row 4 `6+6` electronics/drivetrain.
- Verified `npm --prefix web run check && npm --prefix web run build` (`556 ms`) + Chrome screenshots (`v3-platanus-mosaic`, `v3-luigi-mosaic`, `v3-viewer`).

- **Updated demo video:** replaced `web/public/media/platanus-pitch.mp4` with `~/Downloads/demo.mp4` transcoded to `1280×720` H.264 + AAC `+faststart` (`18,8 MB`, `2:53`, under the Cloudflare Pages `25 MiB` limit) and filled edge-to-edge in `hero-a`.

## Adjustment v4 — Option A (Video Stage + 4-photo Strip) and Tridi Glass HUD Viewer

- **Separate Videos / Photos architecture (`web/src/screens/milestones.js`, `strings/milestones.js`, `style.css`):**
  - **Block 1 (`.ms-reel`):** a single leading **Video Stage** (`clamp(320px, 38vw, 480px)`) with a compact pill selector below it (`01 Demo en vivo · 02:53` / `02 3:12 AM · 00:10` in Platanus; `01 Prueba en piso · 02:19` / `02 Hardware · 01:29` in Luigi) and automatic ambient blurred fill for vertical clips.
  - **Block 2 (`.ms-photo-row`):** curated strip of 4 clean photos (`repeat(4, 1fr)` on desktop, `2×2` on mobile/tablet), with no mixed-in videos and no text/chips.
- **100% Tridi Fullscreen Viewer (`.ms-viewer`):**
  - **Smoked slate glass** backdrop (`rgb(22 30 42 / 0.72)` → `rgb(11 15 22 / 0.78)` + `backdrop-filter: blur(18px) saturate(1.3)`), bright and with depth.
  - Integrated HUD shell aligned to the `3:2` frame: on top an event pill (left) + an `ESC ×` pill (right); at the bottom a unified dock pill `[ ← · 01 / 06 · → ]` (no loose buttons floating on the edges like `juanevillam.com`).
- Verified `npm --prefix web run check && npm --prefix web run build` and desktop + mobile screenshots.

- **Platanus Hack 26 in pure past tense:** removed the `"What changed from that weekend to today"` block (`m1.evolTitle`, `m1.e1..e3`) so the milestone stays timeless without needing future maintenance.

## Adjustment v5 — Highest-quality 3×2 grid and midpoint backdrop

- **Platanus Hack 26 (`3×2` HD):** Row 1 = 3 HD `16:9` videos (`platanus-pitch.mp4`, `platanus-huddle.mp4`, `platanus-floor.mp4`); Row 2 = 3 HD `3:2` photos (`platanus-stage.jpg`, `platanus-desk.jpg`, `platanus-rehearsal.jpg`). Removed the vertical clip `3am-sim` and the selfie `team.jpg`.
- **Luigi Sim-to-Real (`3×2`):** the same 6 best items (2 videos + 4 CAD/hardware photos) in the same clean `3×2` grid.
- **Midpoint fullscreen backdrop:** `rgb(16 22 32 / 0.85)` → `rgb(9 12 18 / 0.90)` + `blur(20px) saturate(1.25)` + a pill on `.ms-v-title` for perfect readability.

## Adjustment v6 — Dual Sliders (Videos | Photos), darker navbar, bigger backdrop and HUD

- **Side-by-side Dual Sliders (`.ms-decks`):** Videos on the left (`01/03` Platanus, `01/02` Luigi) and Photos on the right (`01/03` Platanus, `01/04` Luigi), with a dock pill `[ ← · 01 / 03 · → ]`, touch swipe and direct opening into the unified viewer.
- **Authentic Platanus Hack 26 copy:** updated in ES/EN to reflect the 36 hard/fun hours, the learning, and not winning but leaving with Tridi's solid base.
- **Accessibility and contrast:** `.app-topbar::before` raised to `rgb(10 12 16 / 0.92)` to avoid reading text underneath while scrolling; `.ms-vid-badge` play button opaque and high-contrast at rest and on hover (`rgb(18 22 28 / 0.96)` + white border); fullscreen backdrop raised one level (`0.90` → `0.93` + `blur(22px)`); fullscreen video controls `.ms-v-hud` enlarged (`52px` tall, `38×38px` buttons, `18×18px` icons, `5px` scrubber).

## Adjustment v7 — 2-column editorial split, Autoplay Deck with inline Mute and side arrows in Fullscreen

- **2-column Split layout (`.ms-split`):** text, CTAs and technical notes on the left (`.ms-col-text`); fixed (`position: sticky`) Media Deck(s) on the right (`.ms-col-media`).
  - *Platanus Hack 26:* 1 single Live Media Deck (`6` items alternating video/photo).
  - *First physical Sim-to-Real:* 2 Decks separated by scope (`Hardware real`: 2 videos + 2 photos; `Planos CAD`: 3 CAD drawings) so the physical demo is never mixed with CAD.
- **Autoplay + inline Mute + discreet controls on hover:**
  - Deck videos run with `autoplay muted playsinline` and smooth automatic advance (paused on hover, on unmute, when opening the viewer or with `prefers-reduced-motion`).
  - Circular `.ms-deck-mute` button in the bottom-right corner when the active slide is a video (unmutes in place and pauses auto-advance; opening fullscreen transfers `currentTime`).
  - `←`/`→` arrows and the `01 / 06` counter dim at rest (`opacity: 0.36` / `0.65`) and sharp on hover.
- **Refined Tridi Fullscreen Viewer:** blue-slate backdrop one step darker (`rgb(15 21 32 / 0.94)` → `rgb(7 10 15 / 0.96)` + `blur(24px)`), 3-slot top bar (`• Event` | `01 / 06` | `ESC ×`) and `←`/`→` arrows at the sides of the frame on desktop (below on mobile), without clashing with the `52px` video bar.

## Adjustment v8 — Zero-scroll viewport, Glass Scope Switcher, mute/focus fix and unified EN subtitles

- **Zero-scroll layout on desktop (`> 1000px`):** `.ms-panel` takes the exact viewport height (`clamp(500px, calc(100svh - var(--topbar-h) - 102px), 780px)`), the left column `.ms-col-text` has an internal `scroll-fade` when notes are long (Luigi), and the right column `.ms-col-media` has a single full-height Media Deck preserving the real aspect ratio (`object-fit: contain`) over an ambient blurred BG.
- **Glass Scope Switcher (`.ms-scope-bar`):** floating `#/live`-style pill in the top-right corner of Luigi's stage (`Physical hardware` | `CAD blueprints`) with no second stacked deck and no scroll.
- **Mute sync and focus/hover state fix:**
  - Opening fullscreen keeps the deck video's current `muted` state (if it was muted, it opens muted; if it had sound, it opens with sound) and hides the audio control on `luigi-hardware.mp4` (silent).
  - Replaced `:focus-within` with `:focus-visible` / `:has(:focus-visible)` + `if (e.detail) btn.blur()` on all buttons, and mouse close without forcing focus back to the stage (zero "stuck" states when closing or removing hover).
- **Burned-in EN subtitles in the `platanus-pitch.mp4` style (`whisper-cli` + Pillow + `ffmpeg overlay`):**
  - `platanus-huddle.mp4` (`3,41 MB`, 6 cues translated from Pastor/César's real conversation).
  - `platanus-floor.mp4` (`2,50 MB`, `♪ Music ♪`).
  - `luigi-sim2real.mp4` (`11,50 MB`, 16 cues translated from the real floor test).

## Adjustment v9 — 6×4 ambient color field, smooth cross-fade, Platanus story and 1:1 subtitles

- **Smart color-only ambient BG (`paintAmbient`, `<canvas class="ms-ambient" width="6" height="4">`):** samples the top 86% of the frame once (cropping tickers/subtitles) into a `6×4` matrix with `blur(46px) saturate(1.4) brightness(0.55)` — zero dancing tickers, zero silhouettes/chairs moving at the bottom, and it removes the second `<video>` decoding in parallel.
- **Fluid cross-fade transition (`420ms var(--ease)` + `scale(1.015 → 1)`):** waits for `loadeddata`/`onload` before swapping `.is-on`, both in manual navigation (`←`/`→`) and in autoplay.
- **Full past-tense story of Platanus Hack 26:** added 3 editorial cards (`m1.notesTitle`, `m1.n1..n3`) in the left column with smooth internal scroll, matching Luigi's rhythm.
- **1:1 EN subtitles with `platanus-pitch.mp4`:** re-burned with `Helvetica Neue Medium`, straight `0px` rectangles with no gap between lines (`line_gap = 0`, `rgba(0,0,0,200)`), identical to Pastor's frame.

## Adjustment v10 — Real Platanus Hack 26 story (zero repetition), mentor/sketch media and breathing room in cards

- **Real story in ES/EN (`strings/milestones.js`):** concise intro (2 lines) + 4 past-tense cards with no repetition: *From Real Steel to physics simulation*, *The standing wobble and 60 M steps on two Macs*, *Mentorship with Sebastián Alcalá (co-founder of Wink)* and *Why we kept going after Sunday*.
- **Expanded media in Platanus (`8` items):** imported `platanus-mentor.mp4` (`1,0 MB`, silent → `silent: true`) and `platanus-sketch.jpg` (`83 KB`) from `~/Code/portfolio`.
- **UI polish (`.ms-notes`, `.ms-step`):** removed the `01..04` numbers from all cards (Platanus and Luigi) and increased the breathing room around the divider and subtitle (`margin-top: 12px; padding-top: 22px; gap: 16px`).

- **Platanus reduced to 3 cards:** removed the mentorship card (`m1.n3`), leaving 3 clean beats (*From Real Steel to physics simulation*, *The standing wobble and 60 M steps*, *Why we kept going after Sunday*).

- **High-quality mentorship media (`Platanus Hack 26`):** added the photo `platanus-mentor-photo.jpg` (`1600×1066`, `365 KB`, converted from `~/Downloads/platanus-hack/1-25.png`) and replaced `platanus-mentor.mp4` with `IMG_2574.MOV` (`4K` → `1280×720` H.264 + AAC `+faststart`, `6,13 MB`, `30,4 s`, with the subtitle `[Mentorship session]`).

## Adjustment v11 — Luigi Sim-to-Real: 3 videos with 1:1 subtitles, CAD v1 + v2 and copy without repetition

- **3 videos from `~/Downloads/sim-to-real/` transcoded to H.264 30 fps with 1:1 EN subtitles (`Helvetica Neue Medium`, `0px` box `rgba(0,0,0,200)`):**
  - `luigi-sim2real.mp4` (`IMG_2316.MOV` → `720×960`, `18,41 MiB`, 16 subtitles).
  - `luigi-hardware.mp4` (`IMG_2312.MOV` → `1280×720`, `20,94 MiB`, 11 subtitles of Luigi explaining the APDS-9960, Arduino UNO, HC-SR04, L298N, 200 RPM motors, 3.7 V batteries and 100 µF capacitor; real audio enabled by removing `silent: true`).
  - `luigi-calibration.mp4` (`IMG_2317.MOV` → `720×1280`, `5,35 MiB`, 3 subtitles from the floor sprint).
- **Lab 3 (v1) + Lab 4 (v2) CAD drawings:** added `luigi-v2-robot.png` (`279 KB`) and `luigi-v2-chasis.png` (`147 KB`) from `physics/models/luigi_lab4/renders/` to Luigi's `CAD blueprints` scope (`5` drawings in total: 3 from v1 + 2 from v2).
- **Luigi's story without repetition (`web/src/screens/strings/milestones.js`):** rewrote `m2.intro` in past tense, telling how Ale connected with his friend Luigi D’Aquaro (Lab 3) to test Sim-to-Real on real metal in one night and lay the base for Lab 4 (v2), leaving the technical detail to the 4 cards (`m2.s1..s4`).
- **Verification:** visually inspected the frames of the 3 videos, sizes `< 25 MiB` (Cloudflare Pages) and `npm --prefix web run check && npm --prefix web run build` green (`828` keys, `583` lookups).

## Adjustment v12 — Hardware videos only, vertical rotation of `IMG_2312`, standardized subtitles and CAD regenerated from `.step`

- **Physical hardware (`web/src/screens/milestones.js`):** removed the 2 photos (`luigi-real-sensores.jpg`, `luigi-real-cables.jpg`); the scope now holds only Luigi's 3 videos.
- **Vertical rotation + subtitle standardization (`platanus-pitch.mp4` style):**
  - `luigi-hardware.mp4` (`IMG_2312.MOV`) rotated with `transpose=2` to vertical `720×1280` (`22,55 MiB`, 11 cues).
  - Re-burned the 3 videos (`luigi-sim2real.mp4` `20,34 MiB`, `luigi-hardware.mp4` `22,55 MiB`, `luigi-calibration.mp4` `5,35 MiB`) with a unified style: `Helvetica Neue Medium`, `4px` rounded box `rgba(0,0,0,195)`, `line_gap = 2px`, proportional size (`22px` at `720×960` / `24px` at `720×1280`) and wide margins identical to Platanus.
- **4 dark-studio CAD drawings regenerated from scratch from the `.step` files in `~/Downloads/` (`Laboratorio3_Robot_Gestos_sin_nombres_2.2.zip` + `LAB4.zip` via `cascadio` + `trimesh` + `matplotlib` + `PIL`):**
  - `luigi-cad-v1-iso.png` (`343 KB`) and `luigi-cad-v1-ortho.png` (`256 KB`) — Lab 3 (v1).
  - `luigi-cad-v2-iso.png` (`288 KB`) and `luigi-cad-v2-ortho.png` (`218 KB`) — Lab 4 (v2, with radar servo head).
- **Verification:** the 3 video frames and the 4 CAD drawings visually inspected; `npm --prefix web run check && npm --prefix web run build` green.

## Adjustment v13 — Subtitles 100% identical to Platanus Hack / Pastor in Luigi's 3 videos

- Re-burned the 3 `First physical Sim-to-Real` videos using the exact Platanus Hack function (`Helvetica Neue Medium` `index=10`, straight `0px` rectangle, `line_gap = 0`, `pad_x = 0.28×fs`, `pad_y = 0.16×fs`, `rgba(0,0,0,200)`, `margin_bottom = 7.8%` of the height) with the size scaled to the same effective on-screen size (`fs = 28` at `720×960` and `fs = 34` at `720×1280` = `17px` effective in the deck, identical to Platanus) and balanced auto-wrap at `84%` of the width:
  - `luigi-sim2real.mp4` (`20,29 MiB`, 16 cues).
  - `luigi-hardware.mp4` (`22,45 MiB`, 11 cues, vertical `720×1280`).
  - `luigi-calibration.mp4` (`5,34 MiB`, 3 cues, vertical `720×1280`).
- **Fix for invisible photos in the fullscreen viewer (`web/src/style.css`):** removed the orphan rule `.ms-v-photo:not(.is-loaded) { opacity: 0; }` (now `.ms-v-layer` controls the cross-fade via `.is-on` after `onload`) and rebuilt `web/dist/` (`vite build`) so `vite preview` serves the newly generated videos and the fixed CSS.
- **Accessibility fix for the fullscreen video HUD (`web/src/screens/milestones.js`, `web/src/style.css`):** moved the `.ms-v-hud` bar out of `.ms-v-stage` into a dedicated `.ms-v-hud-slot` (`52px`) below the video frame (`100dvh - 168px`), removing any overlap between player controls and subtitles on vertical and horizontal videos.
- **Pre-Commit Delta Audit (`craft` / `data` / `motion` / `a11y`):** `0` files `> 25 MiB`, `0` `translateY` on hover, `0` `:focus-within`, `0` nested `backdrop-filter`, `4/4` counters with `tabular-nums`, `16/16` assets resolved on disk; removed `4` orphan files with no references (`luigi-v2-chasis.png`, `luigi-v2-robot.png`, `platanus-3am-sim.mp4`, `platanus-team.jpg`) and verified `npm --prefix web run check && npm --prefix web run build` green.
- **Luigi's original CAD drawings (`Lab 3 v1` + `Lab 4 v2`) with a version badge:** replaced our own renders with Luigi's 5 clean original PNGs (`luigi-cad-planta.png`, `luigi-cad-chasis.png`, `luigi-cad-frente.png`, `luigi-cad-wheel.png` from Lab 3 + `luigi-v2-chasis.png` from Lab 4, leaving out both `render_robot.png` files with z-fighting) and added a bilingual pill `.ms-deck-badge` / `.ms-v-badge` in the top-left corner (`Lab 3 (v1)` vs `Lab 4 (v2)`) so the user can tell each version apart without ambiguity.
- **Symmetry of 3 cards and unified badges in Luigi:** reduced Luigi's technical cards to 3 (`m2.s1..s3`, merging the `HC-SR04` + `APDS-9960` drivers), also added descriptive badges to the 3 `Physical hardware` videos (`hw.v1.run`, `hw.v1.walk`, `hw.v1.sprint`), and aligned `.ms-deck-badge` 1:1 in height (`40px`), `top: 14px`, `11px` uppercase type and glass rim with `.ms-scope-bar`.
- **Visual decompression (minimal UI over media):** removed the floating `.ms-deck-badge` and `.ms-v-badge`; in `CAD blueprints` the version (`Lab 3 (v1)` / `Lab 4 (v2)`) merges inline into the existing counter (`01 / 05 · Lab 3 (v1)`), leaving the top edge free only for the switcher, and the `Physical hardware` videos completely clean.
- **Left column simplification:** removed the repetitive date chip `.ms-kicker` (the date already lives in the top selector), balanced `m1.intro` and `m2.intro` to 3 full lines (~255 characters each) and reduced the CTA to 1 single primary button per milestone (`Abrir Simulaciones →` / `Simular Lab 3 →`).
