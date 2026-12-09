---
person: Juan
branch: juan/logo-entrega
session: 5c1ba990-e7e0-43d3-bd64-15d1c4b27836
started: 2026-10-25 10:37
status: closed
---

# Tridi logo in the delivery file

## Goal

Make `project-logo.png` (Platanus delivery file) the Tridi logo instead of the generic "PH26 Caracas" one it had since commit `830afcb`. Pending since `2026-10-24-1705-juan-landing-brand.md`.

## What was done

- `project-logo.png`: the mark from `web/src/brand.js` (lime cube with the person on the edges), without the wordmark, on the `--bg` background (#08090b), 1000x1000, 42 KB. Colors copied from `web/src/style.css` (`--signal`, `--signal-2`, `--signal-3`).
- The mark takes 640 px of the 1000 (scale 20 of the 32 viewBox, 180 px margin) so it reads as an icon when Platanus shows it small.

## What worked

- SVG render with Quick Look (`qlmanage -t -s 1000`): there was no rsvg, ImageMagick or cairosvg on the Mac.
- `scripts/check-submission.sh` passes.

## Decisions

- No wordmark: the wordmark uses the Inter Tight font and the dotless i; in a 1000 square the mark alone reads better.

## Next

- Ship with `scripts/ship.sh` when the team approves it.
