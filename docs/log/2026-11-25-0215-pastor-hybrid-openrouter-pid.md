# Session log: Hybrid P&ID Pipeline with OpenRouter (`Vision` + `Text` + Deterministic Sanitizer)

- **Date:** 2026-11-25
- **Person:** Pastor (`@torpass`)
- **Branch:** `pastor/hardware-catalog-and-lab4`
- **Roadmap task:** `P-1` (P&ID image recognition and smart hybrid local + OpenRouter detection with measured unit economics)

## What was done

1. **Strict Industrial Schema and Sanitizer (`physics/src/pid_schema.js`):**
   - Implemented the *mus3o* pattern ("the AI reasons, deterministic code assembles") with **a single bounded call** to OpenRouter (`google/gemini-2.5-flash`) using `response_format: json_schema` (`strict: true`).
   - Two cost-optimized routes:
     - `mode: 'vision'` for P&ID images (`.png`, `.jpg`, `.jpeg`, `.webp`): local resize in `<canvas>` (`<= 1600 px`, JPEG `0.86`) + extraction of equipment, instruments (including footnotes for pH/level sensors), `ISA-88` narrative, Cause-Effect matrix and `plcSequenceSteps` steps.
     - `mode: 'text'` for vector `.dxf` and `.pdf`: deterministic extraction in the browser at `\$0`, followed by 1 light call that does NOT repeat `nodes[]`/`edges[]` and only generates the specific narrative, C&E matrix and PLC sequence for that plant (with a clean offline fallback if there is no API).
   - `sanitizeAiPidSpec()` normalizes every prefix against the closed catalog of 16 classes (`isa_standard.json`), removes hallucinated connections or tags, normalizes NFD accents for IEC 61131-3 identifiers and guarantees unique ascending PLC steps (`10, 20, 30...`).
   - `estimateOpenRouterCostUsd()` computes the exact cost per run for telemetry and unit economics (`A-2`).

2. **Serverless Backend + Local Middleware (`functions/api/pid-analyze.js`, `web/vite.config.js`, `.env.example`):**
   - Cloudflare Pages Function `POST /api/pid-analyze` with a `6 MiB` cap, `45 s` timeout, honest error handling (`api_not_configured`, `insufficient_credits`, `no_equipment_detected`, `timeout`) and zero fake presets.
   - Local plugin `localPidAnalyzePlugin()` in `web/vite.config.js` that mounts the same `handlePidAnalyzePayload` function in `vite dev`, reading `OPENROUTER_API_KEY` from `.env` at the root (never exposed to the browser or committed).

3. **Integration in Physics and UI (`physics/src/pid_assembler.js`, `web/src/screens/assembler.js`, `assembler.css`, `strings/assembler.js`):**
   - `generateIsaEngineeringDocs(dag, { lang, aiSpec })` and `generatePlcFlatFile(dag, { aiSpec })` consume the narrative, C&E matrix and `CASE` sequence from `aiSpec` to emit an FDS and `.scl` / `.L5K` code specific to each plant.
   - `#/assembler` accepts `.dxf`, `.pdf`, `.png`, `.jpg`, `.jpeg` and `.webp`, shows live progress per stage (`role="status"`, `aria-busy`), a preview of the uploaded drawing inside the FDS document and a tokens/cost/latency telemetry bar (`tabular-nums`) inside the technical drawer.

## What worked and metrics measured live (OpenRouter)

- **Live `Vision` test (real photo `PILOT PLANT ON SCALE P&ID`, `1024×766` JPG):**
  - `HTTP 200`, `48` real nodes detected (`TK-03..TK-13`, `TK-2A/2B`, `PK-01..02`, `P-01..10`, `FV-01..13`, `LT-01..08`, `AT-01..02`), 4 real hydrometallurgical steps (`Carga de ALS`, `Stripping y Regeneración`, `Filtración y Concentración`, `Disposición de Residuos`) and 5 C&E rows.
  - **Latency:** `3.47 s` · **Tokens:** `4,271` (`983` prompt + `3,288` completion) · **Exact cost:** `\$0.00851 USD` (~587 drawings per `\$5`).
- **Live `Text` test (`03_cip_pasteurizer_loop.dxf`):**
  - `HTTP 200`, real pasteurization narrative at `72.5 °C` + flow diversion + CIP cleaning injected into the FDS and into the `CASE` of the `.scl`/`.L5K`.
  - **Latency:** `3.12 s` · **Tokens:** `2,424` (`1,393` prompt + `1,031` completion) · **Exact cost:** `\$0.00300 USD` (~1,669 drawings per `\$5`).
- **Local checks:** `npm --prefix physics run check`, `npm --prefix web run check` and `npm --prefix web run build` green (`exit 0`).

## What failed at first and how it was fixed

- In the first live `Vision` test with `response_format: json_object`, `gemini-2.5-flash` went into a sequential loop (`BV1..BV126`), used up `max_tokens` and truncated the JSON. Fixed by switching to `response_format: json_schema` (`strict: true`), `reasoning: { effort: 'none' }` and an explicit anti-extrapolation rule (`<= 38` main nodes), cutting latency from `30 s` → `3.5 s` and cost from `\$0.021` → `\$0.0085`.
- In the first live output, the `stepNumber` values `1..4` were all clamped to `10` and Spanish accents were stripped (`FILTRACIN`). Fixed by multiplying `1..9` by `10`, enforcing a unique ascending order and applying `.normalize('NFD')` before cleaning IEC 61131-3 identifiers.
- When deploying on GitHub Actions, `cloudflare/wrangler-action@v3` installed `wrangler@3.90.0`, whose esbuild rejected `import ... with { type: 'json' }` in `physics/src/pid_schema.js`. It was replaced by `ISA_TAG_CATALOG` (plain JS, checked to stay in sync with `isa_standard.json` in `check-assembler.mjs`) and validated locally with `npx wrangler@3.90.0 pages functions build functions`.

## Next steps

- Set `OPENROUTER_API_KEY` in Cloudflare Dashboard → Pages → `tridi` → Settings → Variables and Secrets (Juan) to enable `Vision` and enrichment at `https://trytridi.com/api/pid-analyze`.
- Run `scripts/ship.sh` once Pastor approves and validate live with Ing. José González (`A-1`).
