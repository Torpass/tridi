# Session log: Sync of audit skills from the portfolio + ZAKA P&ID strategy

- **Person:** Juan (`@juanevillam`)
- **Branch:** `juan/sync-portfolio-skills`
- **Date:** 2026-11-24 17:07

## What was done

1. **Local sync with `origin/main`:** Fast-forward of `main` (`aaedfbd..5671dc3`), bringing in Pastor's 2-step commercial flow for `#/assembler` (`.dxf` + vector `.pdf`, 6 `AC1009` samples in `data/pid_samples/`, FDS + `.csv` I/O + `.scl`/`.L5K`) and the updated `ROADMAP.md`.
2. **Update of the Tridi audit suite from `~/Code/portfolio` (post-freeze Nov 2026):**
   - New skill **`tridi-motion-audit`** (ported from `portfolio-motion-audit`): Frame-0 stalls, hidden `backdrop-filter`/`blur()` layers, non-composited properties, `rAF`/`ResizeObserver`, and `prefers-reduced-motion`.
   - **`tridi-a11y-audit`**: added `inert` + `aria-hidden="true"` on covered layers/modals, strict `Escape` order, and `aria-busy="true"` + `role="status"` on long processes (P&ID / video / WASM).
   - **`tridi-release-audit`**: added checks for favicons/Search Console/`security.txt` and a gate for pending delta audits.
   - **`tridi-quality`**, **`docs/audit-playbook.md`** and **`AGENTS.md`**: updated to the **9-command** system and added the **Mandatory Pre-Commit Delta Audit Rule** (File → Skill matrix to re-run only the delta of the affected skills over `git diff --name-only` before each commit after approved changes).
   - Mirrored byte-for-byte in `.agents/skills/`, `.claude/skills/` and `.claude/commands/`.

3. **Ship of the skills (`PR #42`) and Delta Audit on `#/assembler` (`juan/assembler-delta-audit`):**
   - Merged `PR #42` into `main` via `scripts/ship.sh`.
   - Applied Batches 1 + 2 + 3 of the delta audit (`craft` + `motion` + `parity` + `a11y`) to `web/src/screens/assembler.js`, `assembler.css` and `strings/assembler.js`:
     - Keyboard accessibility on the dropzone and the `.stl`/`.ino` uploads (`.asm-sr-input` + `:focus-within`), `aria-busy="true"` + `try/catch` in `loadFile`, `role="tab"` + bilingual `aria-label` on tablists/SVGs/`<select>`, and a Copy button with automatic restore that does not break i18n.
     - Optimized 2D ticker: reuses the cached `currentDag` (zero re-parsing of the `.dxf` every 900 ms) and pauses on `document.hidden` or `prefers-reduced-motion: reduce`.
     - CSS tokens migrated to `--ink`/`--ink-soft`/`--muted`/`--bg`/`--hover`/`--dur-micro`, rotating chevron on `<details>`, mobile padding `< 600px`, a `@media (prefers-reduced-motion: reduce)` block, ES/EN parity in CAD Mode, and cleanup of 18 orphan i18n keys (`assembler.js` `41.91 kB` → `40.79 kB`).
   - Verified: `npm --prefix web run check` (`697` keys, `469` lookups OK) and `npm --prefix web run build` (`799 ms`).

## Next

- Confirm whether we run `scripts/ship.sh` from `juan/assembler-delta-audit` to `main`.
- Decide with Juan which product screen to improve first (`#/simulations`, `#/assembler`, `#/live`, `#/upload` or `#/delivery`).
