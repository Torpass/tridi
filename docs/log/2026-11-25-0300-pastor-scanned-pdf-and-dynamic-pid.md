# Session log: Support for Scanned PDFs + Dynamic 2D P&ID Diagram with Two-Way Tag Highlighting

- **Date:** 2026-11-25
- **Person:** Pastor (`@torpass`)
- **Branch:** `pastor/hardware-catalog-and-lab4`
- **Roadmap tasks:** Item 2 (`P-1`: scanned PDFs → automatic Vision) and Item 3 (`C-1`: dynamic 2D diagram of the uploaded drawing + click on tag)

## What was done

1. **Full support for scanned and multi-page PDFs (`web/src/pdf-render.js`, `physics/src/pid_assembler.js`):**
   - Installed `pdfjs-dist` in `web/` with strictly on-demand loading (`import('../pdf-render.js')`), producing separate chunks (`pdf-render`: `1.38 kB`, `pdf`: `444 kB`, `pdf.worker.min.mjs`: `1.2 MB`) that add **0 bytes to the First Paint** of `#/` and of the vector `.dxf`/`.pdf` flows.
   - When `extractBlueprintFromUpload()` detects that a `.pdf` has `0` selectable CAD labels (scanned drawing or `.shx` fonts traced in AutoCAD), it rasterizes the page into a `<canvas>` on a white background (`<= 1600 px`, JPEG `0.86`) and sends it in `1` single bounded call to `/api/pid-analyze` (`mode: 'vision'`).
   - Added `extractEmbeddedJpegFromPdfBytes()` with no external dependencies in `physics/src/pid_assembler.js` as a fallback for scanned PDFs with `/DCTDecode` streams (also useful in headless Node tests).
   - Added a compact page selector (`PDF Page 1/N`) in `#/assembler` when the uploaded PDF has multiple pages, so page 2..N can be re-analyzed in 1 click if page 1 is a cover page.

2. **Deterministic ANSI/ISA-5.1 2D P&ID Schematic engine (`physics/src/pid_diagram.js`):**
   - Replaced the fixed generic 1-tank SVG with `buildPidDiagramLayout(dag)` + `renderPidSchematicSvg(dag, opts)`.
   - Uses real coordinates from the drawing (DXF or Vision) with deterministic anti-overlap relaxation (48 iterations) and adaptive height (`380..640 px` depending on the number of tags), or a layout of 5 process lanes (left → right *swimlanes*) when the source file has no coordinates (`PID_AUTO`).
   - Draws real ANSI/ISA-5.1 vector symbols per prefix (`TK` tank with heads, `SL` silo with conical hopper, `FV` bowtie valve with actuator, `P` pump with discharge, `M` motor, `SC`/`CV` conveyor, `PK` packing station/filter press, ISA bubbles for `WT`/`LT`/`PT`/`TT`/`FT`/`AT` and `LSH`/`LSL` interlocks) + orthogonal Manhattan piping with direction arrows.

3. **Two-way tag highlighting and PLC Inspector in `#/assembler` (`web/src/screens/assembler.js`, `assembler.css`, `strings/assembler.js`):**
   - The `I/O Schedule` tab now includes the synchronized 2D preview + a **Tag Inspector** card (ISA-5.1 function, PLC block, fail-safe, clickable *Upstream/Downstream* connections and `%I/%Q/%IW` addresses).
   - Clicking a tag in the equipment table, in the `I/O Schedule` table or directly on the SVG (mouse or `Enter`/`Space` keys) highlights the node, lights up its connected pipes in `--signal` (`#c8ff2e`), dims the rest and syncs the matching rows.
   - The `Esquema 2D y Fallas` tab uses the real sequence steps (`aiSpec.plcSequenceSteps` or `controlNarrative`) and the real sensor/motor tags of *this* plant, updating the SVG classes in place without losing keyboard focus and respecting `prefers-reduced-motion: reduce`.

## Verification

- `npm --prefix physics run check` (including new unit tests in `check-assembler.mjs` for a synthetic scanned PDF, coordinate-based layout and swimlanes with 12..37 nodes, and SVG selection/fault marking).
- `npm --prefix web run check` (`717` bilingual ES/EN keys, `481` lookups resolved) and `npm --prefix web run build` (`vite build` green with lazy `pdfjs-dist` chunks).
- `wrangler@3.90.0 pages functions build functions` green.

- **UX adjustment after visual review:** The **Interactive 2D P&ID Schematic + HUD + Tag Inspector + fault buttons** was promoted to the first visible block of Step 2 (right under the top bar and above the executive FDS documentation), removing the duplication in the technical drawer (which keeps 3 clean tabs: I/O, PLC Code and 3D XML). Fixed the vertical spacing in `pid_diagram.js` (`minGapY: 74`) so the upper sensors (`LT`/`LSH`) do not touch the silos (`SL`), and set `min-height: 28px` on `.asm-tag-btn` so it does not inherit the global `52px` of `button` in `style.css`.

## Next steps

- Set `OPENROUTER_API_KEY` in Cloudflare Pages (`tridi`) with Juan + *Retry deployment* to turn on `Vision` (photos + scanned PDFs) at `https://trytridi.com/#/assembler`.
- Item 4 (`P-2`): connect "Ver Celda en 3D" (View Cell in 3D) to the compiled MuJoCo XML of the uploaded drawing + the real layout of 22 silos → 6 packing machines.
