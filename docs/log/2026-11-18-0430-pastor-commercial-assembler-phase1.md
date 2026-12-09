# Session log: Commercial Simplification of `#/assembler` and P&ID Phase 1 (`.dxf` → FDS + `.csv` I/O + `.scl`/`.L5K`)

- **Person:** Pastor (`@torpass`)
- **Branch:** `pastor/hardware-catalog-and-lab4`
- **Date:** 2026-11-18 04:30

## What was done

1. **P&ID engine in `physics/` ([physics/src/pid_assembler.js](../../physics/src/pid_assembler.js), [physics/src/index.js](../../physics/src/index.js), [physics/scripts/check-assembler.mjs](../../physics/scripts/check-assembler.mjs)):**
   - Extended `parseDxfPid()` to extract `ISA-5.1` tags from real AutoCAD entities (`TEXT`, `MTEXT`, `ATTRIB` in addition to `INSERT`), deduplicate normalized nodes, and generate topological links when a `.dxf` has geometric lines without explicit `from/to` attributes.
   - Added `generatePlcIoCsv(dag)` to export the master input/output table (`PLC I/O Schedule`) as a `.csv` compatible with Excel, `Siemens TIA Portal` and `Rockwell Studio 5000`.
   - Adapted the `ISA-88` narrative in `generateIsaEngineeringDocs()` to tell apart gravimetric mixing cells (`TK`/`WT`) and silo storage/transport lines (`SL`/`SC`/`PK`).
   - Completed the block definitions in `generatePlcFlatFile()`: added `TYPE "UDT_FormatRecipe"` and `DATA_BLOCK "BatchDB"` to the Siemens `.scl`, and added `ADD_ON_INSTRUCTION_DEFINITION FB_Valve_Standard` to the Rockwell `.L5K`.
2. **Simplified Commercial View in `#/assembler` ([web/src/screens/assembler.js](../../web/src/screens/assembler.js), [web/src/screens/assembler.css](../../web/src/screens/assembler.css), [web/src/screens/strings/assembler.js](../../web/src/screens/strings/assembler.js)):**
   - Replaced the cluttered 2-column dashboard with a **2-step commercial flow with *Progressive Disclosure* (Option A)**:
     - **Step 1 (Clean Input View):** a single centered card with a Dropzone to drag or select the `.dxf` file, an optional process goal field, and 2 one-click example buttons (`01_batch_mixer.dxf`, `02_silo_packaging.dxf`).
     - **Step 2 (`ISA-5.1` Engineering Executive Sheet):** shows the full functional specification up front (Goal, `ISA-5.1` Equipment Schedule, `ISA-88` Operating Philosophy and Cause-Effect Matrix) with direct buttons to download the `.md`, download the I/O table as `.csv` (Excel), print/save as PDF (`@media print`), and open the 3D simulation.
     - **Optional Technical Accordion (`<details>` closed by default):** groups the raw PLC address table (`%I0.0`, `%Q0.0`, `%IW64`), the PLC code (`.scl` / `.L5K`), the 2D diagram with fault injection, and the MuJoCo XML, so they only unfold when the user wants to see the technical detail.

## What worked and decisions

- All verification suites (`npm --prefix physics run check`, `npm --prefix web run check` with `605` bilingual ES/EN keys, and `npm --prefix web run build`) passed with `0` errors.
- The 2D simulation ticker now only runs when the user explicitly opens the 2D diagram tab inside the technical accordion, removing visual distractions and unnecessary work while reading the executive documentation.

## Next

- **Update (In-House Engine Option 1 for `.dxf`, `.pdf` and `.jpg/.png` images + `AC1009` 2D Geometry):**
  - Updated the drawings in `data/pid_samples/*.dxf` (`01` to `06`) to the strict **AutoCAD R12 (`AC1009`)** standard with full 2D geometry (`LINE`, `CIRCLE`, `TEXT`, sheet border, title block and `$EXTMIN`/`$EXTMAX`) so they display in external CAD viewers like ShareCAD and LibreCAD.
  - Extended `isa_standard.json` (`AT` pH/Conductivity Analyzer and `FT` Flow Meter) and implemented the normalizer for real plant aliases (`TANK <N>`, `BV<N>`, `PP<N>`, `AOD<N>`, `FILTER PRESS <N>`, `SIR <N>`, and footnotes for level and pH sensors).
  - Implemented `extractTextFromPdfBytes()`, `convertNodesToStrictDxf()` and `extractBlueprintFromUpload()` in `physics/src/pid_assembler.js` to process `.dxf` files and vector `.pdf` files 100 % in the browser with no third-party APIs and no fixed fallbacks (removing `.jpg`/`.png` and showing a clear notice if a `.pdf` is scanned with no selectable CAD text).
  - Fixed the centering and contrast of the main button in `.asm-dropzone` (`web/src/screens/assembler.css`), stopping `.asm-dropzone span` from overriding the `<span class="t">` from `i18n.js` inside `<strong>` and changing the fluorescent green fill to a high-contrast button (`#f1f3ee` with `#08090b` text), and also set `grid-template-columns: minmax(0, 1fr)` on `.asm-drop-card` so long pills with `white-space` never overflow the right edge of the card.
- Phase 2 (`P-6`): modularize `pid_assembler.js` and build the 3D process generator in MuJoCo (real layout from the graph and the 22 silos → 6 packaging machines case).
