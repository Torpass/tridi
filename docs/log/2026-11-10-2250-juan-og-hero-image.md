# 2026-11-10 22:50 — Juan — Open Graph image of the hero (`og.png`) on `trytridi.com`

- **Person:** Juan (@juanevillam)
- **Branch:** `juan/og-hero-image`
- **Tasks:** Open Graph image (`og:image` / `twitter:image`) with the real landing hero for links on LinkedIn and social networks.

## What was done

1. **Live capture of the Hero (`web/public/og.png`, `1200 × 627`):**
   - Rendered the landing hero in English (`?lang=en`) with the Unitree G1 standing in MuJoCo WASM on the 3D street, the headline `ROBOTS THAT LEARN FROM ANY VIDEO`, live telemetry (`MuJoCo · physics 250 Hz · policy 50 Hz`) and the top bar.
   - Added `web/scripts/render-og.sh` to regenerate `web/public/og.png` with headless Chrome (`2x` downsampled to `1200 × 627` via `sips`) when the hero changes.

2. **Open Graph and Twitter Card metadata (`web/index.html`):**
   - Added `og:image` (`https://trytridi.com/og.png`), `og:image:width` (`1200`), `og:image:height` (`627`), `og:image:alt` and `twitter:image` in `web/index.html`.

## Verification

- `npm --prefix physics run check` → 100 % green.
- `npm --prefix web run check && npm --prefix web run build` → 100 % green (`web/dist/og.png` exported).
- Deployed on Cloudflare Pages (`https://trytridi.com/og.png`).
