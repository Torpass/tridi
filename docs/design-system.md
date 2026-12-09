# Tridi Design System & UI Standards (`web/`)

Single source of truth for UI/UX for the **Landing (`#/`)** and the 5 screens of **Tridi Studio (`#/simulations`, `#/live`, `#/upload`, `#/delivery`, `#/assembler`)** on Desktop and Mobile. It combines the visual identity of [`docs/brand.md`](brand.md) with Juan's interface engineering standard (dark-first, zero twin drift, performance over WebGL at 60 fps).

> **Golden rule:** Before styling any surface, popover, button, card or mobile view in Tridi, apply these rules first to get 90% of the quality in a single pass and avoid pixel-by-pixel iterations.

---

## 1. Typography and Hierarchy

| Role | Font | Size / Weight | Use |
| :--- | :--- | :--- | :--- |
| Display / Titles | `Inter Tight` (`--display`) | `600–700`, `tracking: -0.025em` to `-0.04em`, `line-height: 0.94–1.06` | `h1`, `h2`, card titles and primary buttons. |
| Body / Copy | `Inter Tight` (`--display`) | `400`, `14px–18px`, `line-height: 1.45–1.5`, color `--ink-body` | Short paragraphs (max. `56–64ch`). |
| Technical / UI / Nav | `Geist Mono` (`--mono`) | `500–600`, `10px–12px`, `uppercase`, `tracking: 0.04em–0.08em` | Navbar links, control labels, badges, telemetry. |
| Live numbers | `Geist Mono` (`--mono`) | `font-variant-numeric: tabular-nums; white-space: nowrap;` | Clocks (`t`), steps, Hz, forces (`N`), speeds (`0.5×`). |

---

## 2. Elevation and Surfaces (exactly 3 levels)

In dark mode over a 3D canvas (WebGL / MuJoCo), **more elevated = more opaque and dense**, to keep AA contrast without muddying the text with the 3D behind it:

| Level | Surface | Background | Border | Radius | Blur |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Level 0** | Canvas / Background | `var(--bg)` (`#08090b`) | — | — | — |
| **Level 1** | **Persistent chrome** (`.topbar`, `.app-topbar`, `.sim-readout`, floating docks) | `rgb(10 12 16 / 0.78)` (`0.86` when scrolling) | `1px solid var(--line)` | `var(--r-card)` (`14px`) on desktop · `0` if attached on mobile | `var(--lg-blur)` (`blur(16px) saturate(1.8)`) on `::before` with `transform: translateZ(0)` |
| **Level 2** | **Cards / Panels** (`.panel`, Capture/Gym/Policy/Studio cards) | `rgb(10 12 16 / 0.84)` | `1px solid var(--line)` | `var(--r-card)` (`14px`) | None, or a fixed `blur(12px)` that is not animated |
| **Level 3** | **Popovers / Dropdowns / Tooltips** (`.nav-drop-panel`, `.lang-menu`, `.sim-tooltip`) | `rgb(10 12 16 / 0.96)` | `1px solid var(--line-strong)` | `var(--r-card)` (`14px`) | **NO `backdrop-filter`** (at 96% opacity it adds nothing and causes GPU layer flickering over WebGL) |

### Color and accent rule (`--signal: #c8ff2e`)
- **A single green CTA per screen/chapter.** Secondary buttons (`Open Studio` in the topbar, `How it learns`, auxiliary action buttons) are always **neutral dark-glass** (`rgb(241 243 238 / 0.08)`, border `rgb(241 243 238 / 0.24)`, hover `rgb(241 243 238 / 0.14)`).
- **Navbar links and language triggers:** neutral white/glass hover (`color: var(--fg)`, `background: rgb(241 243 238 / 0.08)`), never an extra border or green text on hover.
- **No curved accent borders** on the top of rounded cards (`border-top: 2px solid var(--signal)` is forbidden).

---

## 3. Unified Components (Zero Twin Drift)

1. **Popovers (`Studio`, `Language`, `Tooltip`):**
   - Container: `padding: 0`, `gap: 0`, `border: 1px solid var(--line-strong)`, `border-radius: var(--r-card)`, `background: rgb(10 12 16 / 0.96)`, shadow `0 20px 44px -14px rgb(0 0 0 / 0.85)`.
   - Rows: `border: 0`, edge-to-edge divider `border-bottom: 1px solid var(--line)` (the last one without a border), top radius on `:first-child` and bottom radius on `:last-child`, neutral hover `rgb(241 243 238 / 0.06)`. **Zero nested borders** inside menu items.
   - Selected state (e.g. active language): background `rgb(200 255 46 / 0.12)` + text `var(--signal)` + checkmark `✓`. Pure navigation items (e.g. Studio) have no active state and no icon highlight on click.
   - Icons in the Studio menu: on desktop, a subtle `34×34px` container (`radius: 9px`, `rgb(200 255 46 / 0.08)`, `border: 1px solid rgb(200 255 46 / 0.16)`, icon `var(--signal)`); on mobile, no box, an `18×18px` SVG vertically centered.
2. **Buttons — Circle vs Pill:**
   - A single icon (`×`, globe, play/pause, reset): **circle** (`border-radius: 50%`, width = height, min. `36px`).
   - Button with text: **pill** (`border-radius: 999px`, `white-space: nowrap`).
3. **Landing Desktop Framing (1× / 2× Cadence):**
   - Above the `.topbar`: `--nav-top: 12px`.
   - Between the `.topbar` and the viewfinder corners (`.corner.tl/tr`), below `.corner.bl/br` and on the left/right (`--frame-x`): `--frame-gap: 24px` (exactly 2×).
   - `.corner` corners: sharp 90° (`14×14px`, `1px solid rgb(241 243 238 / 0.36)`), aligned to the same `--frame-x` as the `.topbar`.

---

## 4. Mobile Rules and Dense Screens (`<= 860px` / `<= 1000px`)

1. **Attached full-width mobile header:**
   - `inset: 0 0 auto 0`, `border-radius: 0`, `padding: 10px var(--gutter)`, the same color `rgb(10 12 16 / 0.78)` as desktop, only `border-bottom: 1px solid var(--line)`.
   - Fullscreen drawer: **pure fade (`200ms ease`)**, no `translateY`, no header flash.
   - When the drawer opens: **scroll lock is mandatory** (`lenis?.stop()` + `html.style.overflow = 'hidden'`). When the language changes: close the menu automatically.
   - Language on mobile: it appears to the left of the `X` button when the menu is open.
   - Left alignment (`text-align: left`) on mobile; do not center editorial blocks over 3D.
2. **Progressive Disclosure on complex Studio screens (`Simulations`, `Live`, `Upload`, `Delivery`, `Assembler`):**
   - **The 3D viewport rules:** on mobile, the 3D canvas takes the top visible area without scrolling; below it goes **1 single compact primary bar** (Play/Pause + main selector or CTA).
   - **Secondary controls (physics sliders, terrains, camera, metadata) collapsed** inside `<details>` or an on-demand bottom-sheet/drawer. Never stack > 2 rows of visible controls at once on mobile.
   - **Touch vs 3D:** on the Landing (3D background with scroll), disable touch orbit (`if (narrow() || e.pointerType === 'touch') return`). On Studio screens (where the canvas is interactive), limit `touch-action: none` strictly to the `<canvas>` so the rest of the page scrolls normally.
3. **Hover on touch screens:**
   - Every `:hover` on links, tabs and accordions goes inside `@media (hover: hover) and (pointer: fine)` + `btn.blur()` when collapsing accordions, to avoid "stuck" states after a tap.

---

## 5. Animation, GPU Compositing and Zero CLS

- **Zero nested or animated `backdrop-filter` over WebGL:** it causes GPU layer re-promotion and flickering in neighboring links. Keep `backdrop-filter` only on the fixed `::before` pseudo-element of the navbar (`transform: translateZ(0)`).
- **Instant touch feedback (0 ms delay):** fire click animations (`Push it`, buttons) at the instant of the event, using `::after` with `transform + opacity` (GPU-only) without touching the button's base `box-shadow`.
- **Standard durations:** `120ms–150ms ease` (hover, tooltips, dropdowns), `200ms ease` (drawer/modal fades), `300ms var(--ease)` (panel changes).
- **Zero CLS in numbers, natural width in text:** set `min-width` in `ch` + `tabular-nums` on counters (`t`, `contacts`, `speed`), but **DO NOT** set large rigid `min-width` values on pills with variable text (they create artificial gaps).

---

## 6. Multi-Language Copy (ES / EN)

- **Copy budget per language:** write ES and EN with equivalent lengths (not a literal translation).
- **Unbreakable units:** use `\u00A0` (`250\u00A0Hz`, `4\u00A0ms`, `50\u00A0Hz`, `20\u00A0ms`) so a number and its unit never split across lines.
- **Clean wrapping:** use `max-width` in `ch` + `text-wrap: balance` only on short 2-line headlines/ledes; **never** `text-wrap: balance` on tooltips or paragraphs of 4+ lines (it leaves irregular empty space on the right).
- **Avoid per-language CSS (`html[data-lang='...']`):** only acceptable as a one-off exception on the mobile Hero display `h1`; never generalize it to Studio components.

---

## 7. Forbidden Anti-Patterns

- ❌ Two overlapping `backdrop-filter`s animating over a WebGL `<canvas>`.
- ❌ Borders inside borders in dropdowns (e.g. items with a box/border inside a panel with a border).
- ❌ Multiple green `--signal` CTAs competing in the same view.
- ❌ Animating `box-shadow` on buttons that already have a base shadow/glow (causes flicker when it ends).
- ❌ Leaving the background scroll active when a mobile drawer/modal is open.
- ❌ Putting 5+ controls/sliders open by default on Studio screens on mobile.
