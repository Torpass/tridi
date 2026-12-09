# Session log: OPENROUTER_API_KEY in Cloudflare Pages + 405 JSON on GET /api/pid-analyze

- **Date:** 2026-11-25
- **Person:** Juan (`@juanevillam`)
- **Branch:** `juan/pid-analyze-get-405` (isolated worktree on `origin/main` so `juan/studio-overhaul` is not touched)

## What was done

1. **`OPENROUTER_API_KEY` secret in Cloudflare Pages (`tridi` / `production`):**
   - Uploaded via `wrangler@3.90.0 pages secret put OPENROUTER_API_KEY --project-name=tridi`.
   - Verified live against `https://trytridi.com/api/pid-analyze` after deploy `45570399399` (`bc2fb16`): `HTTP 200 ok: true`, `google/gemini-2.5-flash`, `1286 tokens`, `\$0.00149`, `3.02s`.
2. **`onRequestGet` handler in `functions/api/pid-analyze.js`:**
   - Before, a `GET /api/pid-analyze` in the browser fell through to the SPA fallback `index.html` with broken relative paths (`Cargando…Loading…`).
   - Now it responds `405 Method Not Allowed` with `Allow: POST, OPTIONS` and JSON `{ ok: false, errorCode: "method_not_allowed", message, configured }`.

## Verification

- `node --check functions/api/pid-analyze.js` and `wrangler@3.90.0 pages functions build functions` green.
- Work isolated in a worktree without touching `~/Code/tridi` (`juan/studio-overhaul`).
