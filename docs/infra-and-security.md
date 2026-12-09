# Internal Technical Manual 1: Infrastructure, Domain (`trytridi.com`), Cloudflare Pages, CI/CD and Security

> **CONFIDENTIAL / INTERNAL USE (`juanevillam/tridi`)**
> Complete reference for how **https://trytridi.com** is deployed and protected (Cloudflare Pages + Namecheap + GitHub Actions + video server on a Mac with Cloudflare Tunnel). Copied from Juan's production standard (`juanevillam.com` / `sound-shaper`) without needing Firebase accounts or paid plans.

---

## 1. Map of Production Surfaces and Accounts

| Surface | Production URL | Platform | Project / Identifier | Source |
| :--- | :--- | :--- | :--- | :--- |
| **Main Web (Production)** | **`https://trytridi.com`** (`www.trytridi.com` → `301`) | Cloudflare Pages | Project `tridi` (`tridi-18p.pages.dev`) | `juanevillam/tridi` (`web/dist`) |
| **Legacy Mirror (Hackathon / early YC)** | `https://tridi-alpha.vercel.app` | Vercel | Project `tridi` (Pastor's account, mirror `Torpass/tridi`) | Frozen for compatibility with old links |
| **Video and Training Server** | `https://*.trycloudflare.com` (published automatically to a Gist) | Juan's MacBook Air M2 + Cloudflare Quick Tunnel | `data/serve.sh` → `data/server.py` (`127.0.0.1:8000`) | `juanevillam/tridi` (`data/`, `training/`) |
| **API Discovery Gist** | `https://gist.githubusercontent.com/raw/78eb7f16b9c2d8d21a9abfe6607a98da/tridi-api.json` | GitHub Gist (`juanevillam`) | Gist ID `78eb7f16b9c2d8d21a9abfe6607a98da` | Written by `data/serve.sh`, read by `data/live/src/api.js` |

### Technical Identifiers (Cloudflare & GitHub)
- **Official domain:** `trytridi.com` (bought on Namecheap with *Domain Privacy Protection* on, USD 12/year).
- **Cloudflare Account ID (CTO / Juan):** `3ffb7774e947f05433f775bce098f81f`
- **Cloudflare Zone ID (`trytridi.com`):** `ad0e73bb012d34db1af27f64cbace539`
- **Cloudflare Pages Project:** `tridi` (`id: 04e10026-8bd5-4588-b063-d33987e5559b`, base subdomain `tridi-18p.pages.dev`)
- **GitHub Repository ID (`juanevillam/tridi`):** `1436071808`

---

## 2. Why we moved from Vercel Hobby to Cloudflare Pages + GitHub Actions

1. **No blocking by commit author in private repositories:** On Vercel's free plan (Hobby), when a private GitHub repository has several collaborators (`Juan`, `Pastor`, `César`), Vercel **blocks deployments** whose commits were made by any member who is not the owner of the Vercel account (it requires paying USD 20/month per seat on Vercel Pro).
2. **Free collaborative deployment:** With **Cloudflare Pages** + [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml), any push to `main` (or `juan/experimental`) by **Juan, Pastor or César** first runs the verification suites (`npm --prefix physics run check && npm --prefix web run check && npm --prefix web run build`) and deploys `web/dist` to Cloudflare Pages with no seat limits.
3. **Generous file limits and native SPA fallback:** Cloudflare Pages allows up to **25 MiB per file** and **20,000 files** on the free plan. On `juan/studio-overhaul`, `web/dist` weighs **186.17 MB** (`177.55 MiB`, **288 files** `< 20,000`), where the heaviest file is `media/luigi-hardware.mp4` (**22.45 MiB** `< 25 MiB`), followed by `media/luigi-sim2real.mp4` (**20.29 MiB**), `media/platanus-pitch.mp4` (**17.97 MiB**) and `assets/mujoco-*.wasm` (**10.25 MiB**). With Vite (`base: '/'`, `appType: 'spa'`) and no `404.html` or `_redirects` (keeping `web/public/_headers`), Cloudflare Pages applies its **native SPA fallback**, serving `index.html` with status `200` on all clean routes (`/humanoids`, `/rovers`, `/industrial`, `/electronics`, `/simulations`, `/milestones`, etc.).
4. **DDoS, WAF and Edge Security included for free:** Because the domain is on Cloudflare with the orange cloud (`Proxied`), `trytridi.com` gets unlimited L3/L4/L7 DDoS mitigation, HSTS at the edge, AI Labyrinth, Turnstile and DNSSEC at no cost.

---

## 3. Namecheap Configuration (Registrar)

The domain `trytridi.com` is registered on Namecheap with **Domain Privacy** on (hides personal data in WHOIS) and delegates all DNS authority to Cloudflare:

1. **Nameservers (`Domain List → trytridi.com → Manage → Nameservers → Custom DNS`):**
   - `trace.ns.cloudflare.com`
   - `zara.ns.cloudflare.com`
2. **DNSSEC (`Advanced DNS → DNSSEC`):**
   - Enabled in Cloudflare and linked in Namecheap through the `DS` record:
     - **Key Tag:** `2371`
     - **Algorithm:** `13` (`ECDSAP256SHA256`)
     - **Digest Type:** `2` (`SHA-256`)
     - **Digest:** `1E7D5CD48F748157F3D259DDFFD8BE2B6849D209CC751EF7C4E6BBDD4B869DF0`
   - Check from the terminal:
     ```bash
     dig @1.1.1.1 +short DS trytridi.com
     # 2371 13 2 1E7D5CD48F748157F3D259DDFFD8BE2B6849D209CC751EF7C4E6BBDD 4B869DF0
     ```

---

## 4. DNS and Email Configuration in Cloudflare (`DNS → Records`)

### 4.1 Web Routing (`CNAME`)

| Type | Name | Target / Content | Proxy Status | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `CNAME` | `@` (`trytridi.com`) | `tridi-18p.pages.dev` | **Proxied** (orange cloud) | Serves the production web from the `tridi` Cloudflare Pages project. |
| `CNAME` | `www` | `tridi-18p.pages.dev` | **Proxied** (orange cloud) | Caught at the edge by the Redirect Rule to `301` to `https://trytridi.com`. |

### 4.2 Email Anti-Spoofing Hardening (`SPF`, `DMARC`, `MX`)

We removed the 5 junk `MX` records that Namecheap adds by default (`eforward1..5.registrar-servers.com`) and its permissive `SPF` (`~all`). While no mail server is active on `@trytridi.com`, the domain rejects 100% of spoofing (phishing) attempts:

| Type | Name | Content | Technical reason |
| :--- | :--- | :--- | :--- |
| `TXT` | `@` | `"v=spf1 -all"` | Declares that no server is allowed to send mail from `@trytridi.com`. |
| `TXT` | `@` | `"google-site-verification=Cy_4JLz2S7WS9MCtz35HXpGQw9ViuvfWRDeHVPvr7xc"` | Verifies ownership of the `trytridi.com` domain in **Google Search Console** (`juanesvillamendoza@gmail.com`) and Google Cloud. |
| `TXT` | `_dmarc` | `"v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s;"` | Tells mail providers to reject 100% of forged mail from `@trytridi.com` and its subdomains (`p=reject; sp=reject`). It has no `rua=mailto:...@gmail.com` because RFC 7489 requires a TXT authorization from the external domain and Gmail does not publish it. |
| `MX` | *(none)* | *(empty)* | No MX servers while we do not receive mail. |

### 4.3 How to turn on custom email (`@trytridi.com`) when the team decides to

There are two ready paths for when we want to use `@trytridi.com` (e.g. `founders@trytridi.com`, `juan@trytridi.com`):

1. **Free Option (Cloudflare Email Routing — forwarding to Gmail):**
   - In the Cloudflare Dashboard (`trytridi.com`) → **Email → Email Routing → Get started**.
   - Create the addresses (`founders@trytridi.com`, `juan@trytridi.com`, `pastor@trytridi.com`, `cesar@trytridi.com`, `ale@trytridi.com`) pointing to each person's email and click **Add records and enable** (Cloudflare automatically adds its 3 `MX` `route1..3.mx.cloudflare.net` and changes the `TXT @` to `v=spf1 include:_spf.mx.cloudflare.net ~all`).
2. **Full Corporate Option (Google Workspace — own inbox to send and receive):**
   - Change `TXT @` to: `v=spf1 include:_spf.google.com -all`
   - Change `TXT _dmarc` to: `v=DMARC1; p=quarantine; sp=quarantine; adkim=r; aspf=r; rua=mailto:dmarc@trytridi.com;`
   - Add `TXT google._domainkey` with the DKIM public key from the Google Admin Console.
   - Add `MX @` → `1 SMTP.GOOGLE.COM`.

---

## 5. Security at the Cloudflare Edge (`SSL/TLS`, `Rules`, `Security`, `Turnstile`)

Active configuration in the `trytridi.com` zone (full parity with `juanevillam.com`, **0 alerts in Security Insights**):

1. **`SSL/TLS → Overview`:** **`Full (strict)`** mode.
2. **`SSL/TLS → Edge Certificates`:**
   - **Always Use HTTPS:** `ON` (`http://trytridi.com` answers `301 Moved Permanently` → `https://trytridi.com/`).
   - **Automatic HTTPS Rewrites:** `ON`.
   - **HTTP Strict Transport Security (HSTS):**
     - **Status:** `ON`
     - **Max Age (`max-age`):** `6 months` (`15552000`)
     - **Apply HSTS policy to subdomains (`includeSubDomains`):** `ON`
     - **Preload:** `ON`
     - **No-Sniff Header (`X-Content-Type-Options: nosniff`):** `ON`
     - *Why at the edge as well as in `_headers`:* This way the `301` response from `https://www.trytridi.com` also includes `Strict-Transport-Security` and `nosniff`.
3. **`Rules → Redirect Rules` (`Redirect from WWW to root [Template]`):**
   - **Wildcard pattern:** `*://www.trytridi.com/*` → Target `https://trytridi.com/${1}` with code **`301`** and **`Preserve query string: ON`** (required so we do not lose `?api=...` or `?lang=es`).
4. **`Security → Settings → security.txt` + [`web/public/.well-known/security.txt`](../web/public/.well-known/security.txt):**
   ```text
   Canonical: https://trytridi.com/.well-known/security.txt
   Contact: mailto:juanesvillamendoza@gmail.com
   Expires: 2027-09-11T12:00:00Z
   Preferred-Languages: en, es
   ```
5. **`Security → Bots`:** **AI Labyrinth `ON`** (traps malicious bots and scrapers that ignore `robots.txt` in invisible honeypot links without affecting real users).
6. **Cloudflare Account → `Turnstile`:** Widget for `trytridi.com` in **`Managed (Recommended)`** mode with *Skip future security rule challenges* `OFF`.

---

## 6. Security Headers in the Code and Deploy Pipeline

### 6.1 Headers on Cloudflare Pages ([`web/public/_headers`](../web/public/_headers)) and Vercel ([`vercel.json`](../vercel.json), [`web/vercel.json`](../web/vercel.json))

Both files are kept in sync so that any deployment serves exactly the same security and cache headers. The Vercel project (`tridi-alpha.vercel.app`) builds from `web/`, so **`web/vercel.json` is the file Vercel actually reads**; it also carries the SPA rewrite (`/(.*)` → `/index.html`) that Cloudflare Pages does on its own, without which deep links like `/industrial` return 404 on Vercel:

- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()`
  *(Allows webcam access only on the `trytridi.com` origin itself, for live pose capture, and blocks microphone, geolocation, payments and WebUSB in the browser).*
- `/assets/*`: `Cache-Control: public, max-age=31536000, immutable` (Vite hashed files).
- `/models/*`: `Cache-Control: public, max-age=31536000, immutable` (Kenney `.glb` 3D models in `web/public/models/`).
- `/media/*`: `Cache-Control: public, max-age=604800, stale-while-revalidate=86400` (`.mp4` videos and images for `/milestones` and the vertical landings).
- `/og.png`: Open Graph image (`1200 × 630`, **278 KB**, [`web/public/og.png`](../web/public/og.png)) with the real landing hero (optimized `< 300 KB` for instant previews on WhatsApp, LinkedIn and X), declared in [`web/index.html`](../web/index.html) (`og:image`, `og:image:width`, `og:image:height`, `twitter:image`, `JSON-LD`) together with [`web/public/robots.txt`](../web/public/robots.txt).

### 6.2 How to deploy to `https://trytridi.com`

1. **Automatic through GitHub Actions ([`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml)):**
   - On a push to `main` or `juan/experimental` (when the `CLOUDFLARE_API_TOKEN` secret is set in the repo), GitHub Actions installs dependencies with Node `22.23.3` ([`.node-version`](../.node-version)), runs `npm --prefix physics run check`, `npm --prefix web run check`, builds `web/dist` and runs `wrangler pages deploy web/dist --project-name=tridi`.
2. **Directly from the terminal (any developer with `wrangler login`):**
   ```bash
   npm --prefix physics run check && npm --prefix web run check && npm --prefix web run build
   npx wrangler pages deploy web/dist --project-name=tridi --branch=main --commit-dirty=true
   rm -rf .wrangler
   ```
3. **Re-apply the Cloudflare Zone configuration with a script:**
   - [`scripts/cloudflare-setup.mjs`](../scripts/cloudflare-setup.mjs) automates, through the Cloudflare API, the DNS records (`CNAME`, `SPF`, `DMARC`), TLS/HSTS settings, DNSSEC and the `301` Redirect Rule.

---

## 7. Security and Operation of the Video Server on the Mac ([`data/serve.sh`](../data/serve.sh) + [`data/server.py`](../data/server.py))

The physics (MuJoCo WASM), the pretrained ONNX policies, `/milestones` and `/simulations/luigi_lab3` (with automatic redirect from legacy `#/...` URLs) run **100% in the visitor's browser** without needing the server. The Python server (`data/server.py`) only steps in when someone:
1. Uploads a new video (`POST /uploads`),
2. Queues a new PPO training run (`POST /clips/{id}/train`), or
3. Uses their phone as a camera through a QR code (`POST /live`, WebSocket `/live/{id}/ws`).

### How `https://trytridi.com` connects to the Mac without changing URLs
1. When `./data/serve.sh` runs on Juan's Mac, it starts `uvicorn` on `127.0.0.1:8000` (it never exposes router ports or the home IP) and opens an ephemeral Cloudflare tunnel (`cloudflared tunnel --url http://127.0.0.1:8000`).
2. `data/serve.sh` publishes the `https://*.trycloudflare.com` URL to the Gist `78eb7f16b9c2d8d21a9abfe6607a98da` (`tridi-api.json`).
3. When a user opens `https://trytridi.com`, [`data/live/src/api.js`](../data/live/src/api.js) (`findApiUrl()`) reads that Gist, **first checks with `checkApi(published)` (`GET /health`) that the tunnel is alive**, and only turns it on if it answers `200 OK` (if the server is off, it silently falls back to offline mode with `0` console errors).

### Anti-Abuse Hardening in [`data/server.py`](../data/server.py) (`sound-shaper` model, no Firebase)
- **Strict CORS (`CORS_ORIGINS` + `CORS_ORIGIN_REGEX`):** Only accepts the origins `https://trytridi.com`, `https://www.trytridi.com`, `https://tridi-18p.pages.dev`, `https://tridi-alpha.vercel.app`, `*tridi*.com` domains and `localhost`/`127.0.0.1`.
- **Rate limiting by real IP (`_check_write_rate`):** Reads the client IP from the `CF-Connecting-IP` header injected by the Cloudflare tunnel and limits to **`WRITE_RATE_PER_MIN = 20` write requests per minute per IP** on `POST /uploads`, `POST /clips` and `POST /clips/{id}/train` (returns `429 Too Many Requests` if a script tries to spam).
- **Disk and memory caps:**
  - `MAX_UPLOAD = 60 MB` per video and `MAX_DURATION_S = 30 s`.
  - `MAX_ACTIVE_UPLOADS = 16` unfinished simultaneous uploads (`< 1 GB` maximum on temporary disk).
  - `MAX_PENDING_JOBS = 8` queued video jobs and `TRAIN_WAITING = 3` waiting PPO training runs.
  - Zip-bomb protection (`sum(m.file_size) > MAX_UPLOAD * 4` → `413`).
  - Automatic cleanup every `30 s` (`_janitor`): deletes the original video file 10 minutes after it is processed (`KEEP_VIDEO_S = 600`), keeping only the anonymous `PoseClip` (3D points, never faces or videos).

---

### 7.1 Always-on service on Juan's Mac (`data/service.sh`, Dec 8, 2026)

- `data/service.sh install` creates the `launchd` agent `com.tridi.video-server` (`~/Library/LaunchAgents/`): it runs `data/serve.sh` inside `caffeinate -is`, starts at login, restarts if it crashes (at most every 30 s) and writes to `~/Library/Logs/tridi-video-server.log`. `status`, `restart`, `logs` and `uninstall` do what they say.
- The quick tunnel uses `--protocol http2` (TCP 443): on networks that block QUIC's UDP it did not connect and Cloudflare answered 530.
- Limit: with the lid closed and no external monitor, the Mac still sleeps. Moving to a cloud machine will be evaluated in early 2027.

### 7.2 Public mirror `Torpass/tridi` (`.github/workflows/mirror.yml`)

- On every push to `main`, it copies the tree to the mirror **without** `yc/`, `docs/meetings/` or `.github/workflows/`, and keeps the mirror's own files (Platanus Hack submission). Vercel (`tridi-alpha.vercel.app`) deploys from that mirror.
- Authentication: SSH deploy key with write access to `Torpass/tridi` (added by its admin, Pastor); the private key lives in the `MIRROR_DEPLOY_KEY` secret of `juanevillam/tridi`. Without that secret the job is skipped.

### 7.3 Dependencies

- Dependabot: alerts on; automatic security PRs off in all of Juan's repos. Updates are reviewed and applied by hand.

## 8. Quick Production Check Commands

```bash
# 1. Check HTTP -> HTTPS (301), HSTS, security headers and the www -> apex 301 redirect
curl -sI "http://trytridi.com" | grep -iE "^HTTP/|^location:"
curl -sI "https://trytridi.com" | grep -iE "^HTTP/|strict-transport|x-content-type|x-frame|referrer-policy|permissions-policy"
curl -sI "https://www.trytridi.com/test?lang=es" | grep -iE "^HTTP/|^location:|strict-transport|x-content-type"

# 2. Check the live security.txt
curl -s "https://trytridi.com/.well-known/security.txt"

# 3. Check the security DNS records (SPF, DMARC, empty MX and DNSSEC DS)
dig @1.1.1.1 +short TXT trytridi.com
dig @1.1.1.1 +short TXT _dmarc.trytridi.com
dig @1.1.1.1 +short MX trytridi.com
dig @1.1.1.1 +short DS trytridi.com
```

## 9. OpenRouter cost (`/api/pid-analyze`) and how to test without burning quota

`OPENROUTER_API_KEY` is active in Cloudflare Pages (`tridi`, production). Every call is billed to the OpenRouter account, so tests are planned.

**What triggers a paid call:**

- Every upload of a `.dxf` or vector `.pdf` in `#/assembler` makes **1 text call** (FDS enrichment).
- Every photo (`.png`/`.jpg`/`.webp`) or scanned PDF makes **1 vision call** (image reduced to ≤ 1600 px).
- The Assembler's sample drawings do **not** call the AI (they are parsed in the browser).
- **Uploading the same file again with the same options is free:** the answer is saved in the browser (`localStorage`, keyed by the payload's SHA-256, last 12) and the HUD shows "from cache, no charge" (Spanish UI: "desde caché, sin costo"). An error is never saved.

**What it costs (model `anthropic/claude-haiku-5.5`: US$0.10 per million input tokens, US$0.50 for output; if it is not available, OpenRouter uses `google/gemini-3.1-flash-lite` at US$0.25/1.50):**

- Text: at most 80 tags and 60 lines are sent, and output is capped at 3,000 tokens → **≤ ~US$0.002 per call** with Haiku (≤ ~US$0.005 with the fallback), whether the drawing has 100 or 3,000 tags.
- Vision: output capped at 4,500 tokens → **≤ ~US$0.003 per call** with Haiku (≤ ~US$0.008 with the fallback).
- The real cost of each call shows up in the HUD telemetry (`usage.costUsd`).

**Testing rules:**

1. **Check the key for free:** `curl -s https://trytridi.com/api/pid-analyze` returns `"configured": true` without calling OpenRouter.
2. **Test the parser and the render without AI:** `npm --prefix physics run check` and the sample drawings cost US$0. The AI is only tested when the prompt, the schema or the model changes.
3. **One call per change, not per iteration:** with a small drawing; repeating the upload comes from the cache.
4. **No loops or automated tests against production:** no E2E test or script makes a real `POST /api/pid-analyze` (the tests use a fake `fetch`).

**Defenses against abuse (the endpoint is public):**

| Layer | What it stops | Status |
| --- | --- | --- |
| Allowed origin in `functions/api/pid-analyze.js` (`trytridi.com`, previews `*.tridi-18p.pages.dev`, the mirror `tridi-alpha.vercel.app` —which has no API of its own and calls production's— and `localhost`) | Another website using our quota from its visitors' browsers (403 `origin_not_allowed`) | ✅ in code |
| Payload caps (80 tags, 1,200 characters of notes, 6 MiB image, `max_tokens`) | Expensive calls | ✅ in code |
| Hash cache in the browser | Paying twice for the same thing | ✅ in code |
| Cloudflare *rate limiting* rule for `POST /api/pid-analyze` per IP | Scripts that fake the `Origin` and repeat | ✅ active since Dec 8 (`AI endpoint rate limit`; the 4th request in 10 s gets `1015`) |
| OpenRouter key *credit limit* (Pastor) | Everything else: it is the only hard cap on money | pending (Pastor) |

**Production status (Dec 8, 2026, after ship `8ab2c58`):** allowed origin active (another origin or no origin → 403). The AI had not been working since before, because **OpenRouter retired `google/gemini-2.5-flash`** (404 response "no provider serves this model anymore"), not because of the key. It was switched to `anthropic/claude-haiku-5.5` with a fallback in `models[]`. Cloudflare hides the function's 502s behind its own page; that is why OpenRouter failures now come out as 503 JSON with `upstreamStatus` and are logged in *Workers & Pages → tridi → deployment → Functions → Real-time logs*.

**Rate limiting rule (Free plan, 1 rule; Pro costs ~US$20–25/month per domain and only gives 2):** *trytridi.com → Security → Security rules → Rate limiting rules →* edit "Leaked credential check" (it protects login forms; trytridi.com has none) and set it like this:

- **Name:** `AI endpoint rate limit`.
- **If incoming requests match:** *Custom expression* `(http.request.uri.path eq "/api/pid-analyze" and http.request.method eq "POST")`.
- **With the same characteristics:** IP (fixed on Free).
- **When rate exceeds:** 3 requests per 10 seconds. One person uploads one drawing at a time; a script in a loop stays at ≤ 18 calls per minute per IP.
- **Action:** *Block* for 10 seconds (the maximum on Free).
