# Industrial: FDS quality and P&ID scale (answer to Ale, Dec 8, 2026)

> Answers Ale's two questions in the group after ZAKA's drawing `0713(HAR)-EA-EH-EH-EH00-02D-0-0.A.dwg` (449 tags):
> 1. Is the documentation Tridi generates good?
> 2. How big can a P&ID be, and how do we adapt to the large ones ("super heavy metal")?
>
> Measured with ZAKA's two new drawings (`Horno F-404-G 176821.dwg`, `Intercambiadores E-101 A-D 176825.dwg`, AutoCAD 2018 / `AC1032`, converted with `dwg2dxf` from LibreDWG 0.15) and with synthetic drawings of 449, 1,200 and 3,000 tags. ZAKA's drawings are **not** uploaded to the repo: they belong to the client.

---

## 0. What was happening with the new DWGs (already fixed in `juan/mobile-viewport-and-assembler`)

- Both DWGs gave **0 tags**. In VEPICA/PDVSA drawings each instrument is a block with the tag split into two attributes: `FUNCION = TI` and `LAZO = 1807G`. The parser read each attribute on its own and never joined them.
- Now (`physics/src/pid_assembler.js`, commit `3be67b5`): it joins `FUNCION + LAZO` from the same block, only in `ENTITIES` (the `ATTDEF` templates in `BLOCKS` do not count), drops system bubbles (`PLC`, `DCS`) and empty loops, reads equipment in text (`E-101A`, `F-404-G`) and verifies each composed tag against its two parts in the file (still 0 invented tags).
- Result: **Furnace (Horno) 0 → 121 tags** (67 I/O points) and **Exchangers (Intercambiadores) 0 → 16 tags** (4 exchangers E-101A..D + 12 instruments).

## 1. Is the documentation good? Not yet. This is what is right and what is not

### What is already correct

| Part of the FDS | Status | How we know |
| --- | --- | --- |
| Tag list (ISA-5.1 schedule) | ✅ Each tag comes from the file and is verified against it | `sourceVerification`: 121/121 and 16/16 |
| Name of each instrument | ✅ As of today it is derived from the ISA-5.1 letters (`PDT` → *Transmisor de presión diferencial* / differential pressure transmitter, `ZSO` → *Interruptor de posición abierta* / open position switch, `PSHH` → *Interruptor de presión alta alta* / pressure switch high-high) | Test in `check-assembler.mjs`; before, everything not in the catalog of 16 classes came out as "Elemento de proceso ISA-5.1 (TI)" (ISA-5.1 process element) |
| I/O count | ✅ Much closer to reality: local pressure gauges and thermometers (`PI`, `TI`), elements (`TE`, `FE`) and alarms (`TAHH`, `PALL`) **no longer** add I/O; switches = DI, on/off valves = DO, transmitters = AI, controllers = AO; `ZIO/ZIC` are not counted twice with `ZSO/ZSC` | Furnace: before it would have counted 121 4-20 mA AI; now 67 points (30 DI, 12 DO, 16 AI, 9 AO) |

### What is wrong or misleading (in order of severity)

1. **The control narrative and the cause-and-effect matrix are a batching template.** For furnace F-404-G the FDS says "scale tare and gravimetric dosing", "agitation", "discharge to the bagging machine". That is false for a furnace. This happens without AI (local, or if the call fails). In production the key is already active (`P-1`), so trytridi.com generates the narrative with AI, but we have not yet validated that output with ZAKA's drawings. **An engineer throws it out on page 3.** → task `J-9`.
2. **The piping is inferred, not read.** If the drawing does not have labeled line endpoints (real drawings never do), the parser chains the tags from left to right. Before, the HUD said "120 lines" as if they were real; as of today it says "inferred connections". Reading the real piping (joining `LINE`/`LWPOLYLINE` to the symbols by geometry) is `J-10`.
3. **The schedule is not grouped by loop.** An engineer reads by loop (`TT-1807G`, `TI-1807G`, `TAHH-1807G`, `TIC-1807G` together) and by area; today they come out in the order they appear in the file.
4. **Missing: what the drawing does say and we do not read:** line number (`8" P 008 001 AA1`), service, ranges (`0-300 PSI`, `0-300 °F`), notes, drawing title and number (`PP-002032-011-16201-D0028`). It is all in the DXF as text.
5. **Generic fail-safe** in what is derived ("N/A" or "per service"): correct as a non-claim, but it adds nothing.

### External validation (Ale's request)

- We need an **instrumentation and control engineer independent of ZAKA** to review a generated FDS against its drawing, with a simple rubric: complete tags?, correct names?, correct I/O?, applicable narrative?, would you sign it as a draft?
- **What we show them:** Furnace F-404-G (121 tags) **after** `J-9` and `J-10`. Showing it today spends the first impression on the batching template.
- Owner: Ale (`A-3`). Juan prepares the package: drawing PDF, FDS, I/O CSV and the rubric.

## 2. How big can a P&ID be and how do we scale?

### Sizes (order of magnitude, not measured by us except where noted)

- **One sheet** of P&ID: typically tens to a few hundred tags. Measured: Exchangers 16, Furnace 121, ZAKA's `0713(HAR)` 449 (Pastor: "medium leaning heavy").
- **A complete unit or plant:** tens or hundreds of sheets → thousands to tens of thousands of instruments. That is the "super heavy metal": it does not arrive as one giant drawing, it arrives as **a set of many sheets** that reference each other (continuation arrows, "DESDE CABEZAL", "LINEA 2 UP").

### What Tridi measures today (Node 22, Apple Silicon Mac, parser + FDS + SVG)

| Drawing | Tags | I/O points | Table rows in the FDS | FDS (markdown) | SVG | Time | Approx. pages* |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Exchangers E-101 (real) | 16 | 2 | 18 | 5 KB | 18 KB | 26 ms | ~4 |
| Furnace F-404-G (real) | 121 | 67 | 188 | 29 KB | 127 KB | 130 ms | ~8 |
| Synthetic 449 (≈ `0713(HAR)`) | 449 | 672 | 1,121 | 171 KB | 484 KB | 31 ms | ~32 |
| Synthetic 1,200 | 1,200 | 1,800 | 3,000 | 453 KB | 1.3 MB | 103 ms | ~78 |
| Synthetic 3,000 | 3,000 | 4,500 | 7,500 | 1.1 MB | 3.2 MB | 483 ms | ~191 |

\* 40 table rows per page + 3 for the cover and summary. The synthetic drawings only use catalog classes (1.5 I/O per tag), so they exaggerate the I/O compared with a real drawing (Furnace: 0.55 I/O per tag).

**Conclusions:**

- **Compute is not the problem:** 3,000 tags are processed in half a second.
- **A ~32-page document for 449 tags is normal**: Pastor remembered that the reference document ZAKA showed us had ~36. The problem is not the length but that today it is **a single flat table** that nobody can navigate.
- **The canvas already scales** (current branch): the SVG grows with the plant, 0 overlapping symbols with 449 and 1,200 tags, viewer with drag, pinch, Ctrl/Cmd + wheel, fit, fullscreen and centering on the chosen tag (verified in the browser at 1440×900 and 390×844).

### How we adapt to the large ones (proposal, in order)

1. **Layered document** (`J-11`): cover + 1-page summary (equipment, loops, I/O count by type, critical loops with `HH/LL`), then **one chapter per loop**, and the full tables as **downloadable annexes** (CSV/Excel), not printed. For 449 tags: ~6-8 readable pages + annexes.
2. **Sheet set = project** (`J-12`): upload several sheets at once, merge tags repeated across sheets, resolve continuation arrows and show a sheet index. That is how a real plant arrives.
3. **Per-sheet canvas with a minimap** once we go past ~1,000 tags in one view (the 3,000-tag SVG weighs 3.2 MB: we need to measure pan/zoom on a phone before deciding whether virtualization is needed).
4. **Read `.dwg` directly** (`J-8`) so ZAKA does not have to convert. See the license note below.

## 3. Pending decisions

- **Read `.dwg` directly (`J-8`). Decided by Juan (Dec 8): yes, converting on the server (option B).** The user uploads the `.dwg` and notices nothing different: the server turns it into `.dxf` with `dwg2dxf` (LibreDWG) and the browser continues with the usual parser.

  | Option | Legal | Cost | Technical | Verdict |
  | --- | --- | --- | --- | --- |
  | **A. LibreDWG in WASM inside trytridi.com** | GPL-3.0: by serving it to the browser we *distribute* it, and the code that links with it would have to be published under the GPL (and its source offered). A real risk for a closed product. | US$0 | A WASM of several MB in the browser; the drawing never leaves the machine. | ❌ because of the license |
  | **B. `dwg2dxf` on the server, as a separate program** | GPL-3.0 (not AGPL): using it on our server is not distributing it, and calling it as a separate process does not infect our code. We just must not modify it or, if we modify it, not redistribute it. | US$0 | Endpoint `POST /convert/dwg` in `data/server.py` (your Mac today, cloud in 2027). Tested: Furnace and Exchangers convert correctly (121 and 16 tags). | ✅ **recommended** |
  | **C. Commercial SDK (ODA Drawings SDK / Autodesk RealDWG)** | Clean license for the client. | Thousands of US$ per year (ODA membership or RealDWG license) | The best fidelity with new AutoCAD versions. | ⏳ when there are clients who pay for it |
  | **D. Ask for `.dxf` or `.pdf`** | No risk | US$0 | AutoCAD exports it in one click. | ✅ already works today, as a fallback |

  **Implications of B:** the drawing leaves the browser for our server (today the `.dxf` is processed 100 % locally): we have to say so on screen and delete the file after converting. It depends on the server being on (the `data/service.sh` service on Juan's Mac); if it does not respond, the screen asks for `.dxf`/`.pdf`. LibreDWG reads R2000–R2018 well; with newer versions it can lose entities, which is why the parser keeps verifying each tag against the file.
