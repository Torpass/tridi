---
person: Juan
branch: juan/mobile-viewport-and-assembler
session: session_01K5zk6vsibA4DMd51NHYHXv
started: 2026-12-08 10:40
status: in progress
---

# Back from vacation: landing on mobile and the P&ID canvas

## Goal

Start December (until the 31st) with long sessions: (1) landing on iPhone 15 with the cards floating at mid-screen, (2) the Assembler canvas that stays too small with ZAKA's real drawing (`0713(HAR)-EA-EH-EH-EH00-02D-0-0.A.dwg`, 449 tags · 448 lines), (3) a new Mac without Node or Whisper to transcribe the group's audio messages, (4) phone camera via QR with lag.

## What was done

- **Mobile (`web/src/landing/landing.css`, `rovers/rovers.css`, `industrial/industrial.css`):** on phones each chapter is `100lvh` tall (large viewport, Safari bar hidden) and the `.sticky` frame is `100dvh` tall (visible viewport). Before, both were `100svh`: with the bar collapsed there were ~120 px left over under the card and the next chapter peeked in (Capture, Gym and Policy screenshots). The `.film` canvas was already `100lvh` and does not change: no scroll jumps and no black frame.
- **P&ID canvas (`physics/src/pid_diagram.js`):** the canvas grows with the plant (area ≈ 1 readable cell per tag, keeping the drawing's aspect ratio) instead of a fixed 940 × 660; swimlanes with rows per column ∝ √n and lanes packed by their real width; 28 relaxation passes over 300 tags. SVG with `data-w`/`data-h`.
- **Pan/zoom viewer (`web/src/pid-viewport.js`, new; `screens/assembler.js`, `assembler.css`, `strings/assembler.js`):** drag to move, pinch or Ctrl/Cmd + wheel to zoom (the wheel alone still scrolls the page), + / − / Fit / fullscreen buttons, zoom %, the camera survives re-renders through `innerHTML`, and a tag picked from the tables is centered and zoomed in. A drag that ends on a node does not select it. Printing: no transform. ES/EN.
- **Mac toolchain:** installed globally (Homebrew, Node, local Whisper, LibreDWG), outside the repo; no script stays in `scripts/`.

## What worked

- Layout with synthetic nodes (same generator, before vs. after, counting symbol pairs at < 40 × 34 px): 449 tags with coordinates **1.231 overlaps → 0** (canvas 2.769 × 1.708), 449 without coordinates **3.036 → 0** (3.246 × 1.202), 1.200 tags **9.821 → 0** in 61 ms. 8 and 37 tags with no shape changes (940 × 410 / 1.183 × 660). 0 nodes out of bounds.
- `node --check` of `pid-viewport.js`, `pid_diagram.js` and `assembler.js`.

## What did not work

- No network in the sandboxes (pip, npm, Hugging Face, GitHub: 403 because of the allowlist) and the Mac without Node: `npm --prefix physics run check`, `npm --prefix web run build` and the E2E were not run, and Pastor's audio (`WhatsApp Audio 2026-12-03 at 3.04.01 PM.opus`) was not transcribed. All of that waits until the global toolchain is installed on the Mac.
- ZAKA's new `.dwg` files (`Horno F-404-G 176821.dwg`, `Intercambiadores E-101 A-D 176825.dwg`) are AutoCAD 2018 (`AC1032`): the Assembler only reads `.dxf`/`.pdf`/image; they have to be converted (`dwg2dxf`) or the Assembler has to accept `.dwg` directly.

## Next

- Juan: install the global toolchain; then transcribe Pastor's audio and reorganize the ROADMAP by vertical (Industrial first) + shared.
- Verify in the browser (390 × 844 and desktop) mobile + viewer, run checks and E2E, and `scripts/ship.sh`.
- QR camera: measure the real latency and move the relay from HTTP + long-polling to WebSocket / WebRTC.
- Test the 2 new converted `.dwg` files; accept `.dwg` in the Assembler (LibreDWG WASM).
