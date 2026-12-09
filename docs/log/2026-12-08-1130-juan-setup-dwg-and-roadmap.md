---
person: Juan
branch: juan/mobile-viewport-and-assembler
session: bf0788e0-912f-4f65-be8c-729140b6b238
started: 2026-12-08 11:30
status: in progress
---

# New Mac, branch verification, real ZAKA DWGs and ROADMAP by vertical

## Goal

Follow the return handoff: get the new Mac ready, transcribe Pastor's audio, verify in the browser the work from the previous session ([`2026-12-08-1040-juan-mobile-return-and-assembler.md`](2026-12-08-1040-juan-mobile-return-and-assembler.md)), test the 2 new ZAKA DWGs, answer Ale's 2 questions and reorganize the ROADMAP by vertical.

## What was done

- **Mac (global, outside the repo):** `brew install fnm uv ffmpeg whisper-cpp libredwg` (Homebrew and `gh` were already there); Node `22.23.3` (the one in `.node-version`) and `22.23.5` (`fnm` default) with npm `11.21.3`; `~/.npmrc` with `ignore-scripts=true` and `min-release-age=3`; `~/.zshrc` with `fnm env --use-on-cd` and the `transcribe` function (ffmpeg → mono 16 kHz wav → `whisper-cli -l es` → `.txt` next to the audio); model `~/.cache/whisper/ggml-large-v3-turbo.bin` (1.6 GB, Hugging Face `ggerganov/whisper.cpp`). `npm ci` in `web/`, `physics/`, `data/live/` and `uv sync` in `data/` and `training/`. Repo git set to `juanestebanvillamemdoza@gmail.com` (the identity of the previous 264 commits).
- **Pastor's audio (Dec 3):** transcribed with `transcribe`; copy in [`../meetings/2026-12-03-pastor-audio-raw-transcript.txt`](../meetings/2026-12-03-pastor-audio-raw-transcript.txt). He says: a bigger, interactive canvas for large P&IDs, validate that what is shown is correct, and that **he is iterating on the 3D generation (`P-2`) during his trip**.
- **Viewer (`web/src/pid-viewport.js`, commit `bd2ce8a`):** the pan limit required 1/3 of the drawing on screen, so a tag at the edge (WT-131, top-right corner) could not be centered from the tables; now any point of the drawing can reach the center of the viewer. The HUD said "120 lines" for inferred edges; now it says "conexiones inferidas" / "inferred connections".
- **Parser (`physics/src/pid_assembler.js`, `physics/components/isa_standard.json`, `physics/scripts/check-assembler.mjs`, commit `3be67b5`):** reading of blocks with `FUNCION + LAZO` attributes (VEPICA/PDVSA), equipment `E-101A`/`F-404-G` in TEXT, verification by parts, names and I/O derived from the ISA-5.1 letters, valves by service (`SDV`, `BDV`, `MOV`, `PSV`…), complete ISA tables and a synthetic regression test. **This is Pastor's code (`physics/`): separate commit; let him know.**
- **Docs:** [`../industrial-quality-and-scale.md`](../industrial-quality-and-scale.md) (answer to Ale), [`../ROADMAP.md`](../ROADMAP.md) §4 reorganized by vertical + shared (new `J-8`…`J-14`, `A-3`, `R-1`, `S-1`…`S-3`), Layer 2 in [`../architecture-and-sim2real.md`](../architecture-and-sim2real.md), index in [`../README.md`](../README.md).

## What worked

- `npm --prefix physics run check`, `npm --prefix web run check` and `npm --prefix web run build`: green (before and after the changes).
- **Browser, 390×844:** on `/`, `/rovers` and `/industrial` each chapter measures 844 px, all cards end at y = 820 and the next chapter starts at 844.
- **Browser, 1440×900, `#/assembler` with 449 synthetic tags:** SVG 3,216×1,476, 0 overlaps among the 449 nodes, zoom with buttons and Ctrl+wheel, drag, fit, and centering from the table (WT-131, P-100 and SC-131 end up within ±1 px of the center after the fix).
- **ZAKA DWGs** (`dwg2dxf` → DXF): Furnace F-404-G **0 → 121 tags** (67 I/O: 30 DI, 12 DO, 16 AI, 9 AO), Exchangers E-101 **0 → 16 tags**, both 100 % verified against the source; the Furnace renders in the Assembler with its real coordinates. HUD with no overflow in ES/EN at 390 px.

## What did not work

- The `curl` download of the Whisper model was cut by HTTP/2 (`exit 92`); it was resumed with `--http1.1 -C -`.
- `preview_start` could not find `npm` (the app does not inherit the `fnm` PATH). `.claude/launch.json` was pointed to `/opt/homebrew/bin/fnm exec --using=22.23.3 npm …` **only locally** (`git update-index --skip-worktree`), because the file is tracked and the absolute path would break it for everyone else.
- Chrome emulation does not reproduce Safari's dynamic toolbar: the `100lvh`/`100dvh` fix is still untested on a real iPhone (`J-14`).

## Decisions

- ZAKA's drawings do **not** go into the repo (they belong to the client); the test uses a synthetic DXF with the same structure.
- The 3D generation (`P-2`) is not touched: Pastor is working on it.
- `J-8` (direct `.dwg`) stays on hold until the license is decided: LibreDWG is GPL-3.0.
- Local indicators, primary elements and alarms do not add I/O; `ZIO/ZIC` do not duplicate `ZSO/ZSC`.

## Next

- Juan: approve and `scripts/ship.sh` the branch; tell Pastor about the change in `pid_assembler.js`; decide the license for `J-8`; `J-9` (narrative per real process) and `J-10` (real piping) before showing the FDS to an independent engineer (`A-3`, Ale).
- Start the video server (`data/serve.sh`) and measure the camera lag via QR (`J-13`).

## Prompt: OPENROUTER_API_KEY is already in Cloudflare (test without burning quota)

- Confirmed for free: `GET https://trytridi.com/api/pid-analyze` → `configured: true`. `P-1` marked as done in the ROADMAP.
- Cost reviewed: each `.dxf`/`.pdf` upload makes 1 text call and each image 1 vision call; there is no per-file cache. Output capped at 4,500 tokens (~US$0.011); a drawing with ~120 tags ≈ US$0.01 and one with 3,000 ≈ US$0.05–0.07.
- Risk found: the endpoint is public (CORS `*`, no rate limit or authentication).
- Wrote the testing rules and the pending mitigations in `infra-and-security.md` §9. Fixed `industrial-quality-and-scale.md`: the batching template is the path without AI; the production AI narrative is not validated with ZAKA yet.
- Next: credit limit on the OpenRouter key (Juan, in the dashboard), rate limiting in Cloudflare, cache by file hash and a single measured call with the Furnace.

## Prompt: close the OpenRouter pending items (code, Cloudflare, message to Pastor)

- **Cost correction:** text mode already sends at most 80 tags and 60 lines with `max_tokens: 3000` → ≤ ~US$0.009 per call regardless of the drawing size. My previous estimate (US$0.05–0.07 for 3,000 tags) was wrong. Vision ≈ US$0.012–0.015.
- **Browser cache (`060cace`, `physics/src/pid_assembler.js`, Pastor's code):** `callHybridPidApi` stores good responses in `localStorage` keyed by the SHA-256 of the payload (last 12). Repeating the same file with the same options does not charge; errors are not stored. Test with a fake `fetch` in `check-assembler.mjs`.
- **Allowed origin (`3a6fa44`, `functions/api/pid-analyze.js`):** only `trytridi.com`, `*.tridi-18p.pages.dev` previews and `localhost`; everything else gets 403 `origin_not_allowed`. CORS is no longer `*`. Tested in Node with a foreign origin, no origin and trytridi.com, without a key (US$0). The HUD shows "desde caché, sin costo".
- `infra-and-security.md` §9 rewritten with the corrected costs and the table of defenses.
- Physics and web checks + build: pass. The HUD with cache was not verified in the browser: it needs a real AI response (locally there is no `.env`).
- **Rate limiting in Cloudflare:** `wrangler login` does not grant WAF permissions; it is done from the dashboard in the browser pane. Waiting for Juan to sign in.
- **Pastor:** WhatsApp message to set a *credit limit* on the key in OpenRouter and to tell him about the change in `pid_assembler.js`.

## Prompt: Vercel mirror, one real call with the Furnace, Cloudflare, roadmap

- **Vercel:** `tridi-alpha.vercel.app/api/pid-analyze` returns 404 (Vercel does not run `functions/`), so the AI never worked there. Now on `*.vercel.app` the Assembler calls `https://trytridi.com/api/pid-analyze` and that origin is allowed (`85a6963`).
- **The call with the Furnace failed:** from the local page (fetch redirected to production) and from Node, production returns 502 in 1.3 s. A minimal 1-tag call does the same. In Cloudflare's *Real-time logs* (Juan's Chrome): the function ends "ok" in 46 ms with status 502 → **OpenRouter rejects the key** instantly. Nothing was charged. On Nov 25 it did work (200, US$0.0015). "desde caché" could not be seen on screen because of this.
- Cloudflare hides the function's 502s behind its own page; that is why the reason was not visible. Fixed: OpenRouter failures come out as 503 JSON with `upstreamStatus` and `console.error`. Tested offline with 401/403/429/500.
- **Rate limiting:** the Free plan allows 1 rule and "Leaked credential check" uses it. I did not replace it without Juan's OK.
- Finding in `sanitizeAiPidSpec` (Pastor's code): with the Furnace nodes it turns `ZIC-1806G` into `TK-1806G`. Logged as `P-4`.
- ROADMAP: `P-3` (Pastor checks the key, credit limit, Activity) and `P-4`. The message for Pastor stays as a task; it is not sent.

## Prompt: pull, audit, ship, real test with the Furnace

- **Remote:** `origin/main` was still at `e7b863e` (Nov 26). Pastor did not push anything to `juanevillam/tridi` or to `Torpass/tridi` (last mirror commit: Nov 15). The AI failure was not due to a missing pull.
- **Release audit: GO.** Physics and web checks, clean build (300 files, 202 MB, none > 24 MiB), complete `_headers`, 0 npm vulnerabilities, nothing from `yc/` in the diff, routes `/`, `/rovers`, `/industrial`, `/simulations`, `/assembler`, `/milestones` and `/delivery` mount. The only console errors: the probe to the local video server (`127.0.0.1:8000`), which is off. Warnings: GitHub reports 61 Dependabot alerts (11 moderate, 50 low) on `main`, and dependabot PR #52 (uv) is still open; there is no `apple-touch-icon`.
- **Ship 1 (`8ab2c58`):** deploy OK. Production now blocks other origins or no origin (403) and accepts `tridi-alpha.vercel.app`.
- **Real cause of the AI outage:** OpenRouter retired `google/gemini-2.5-flash` (404 "no provider serves this model anymore"). It was not the key. **Ship 2 (`8b1fc8c`):** model `anthropic/claude-haiku-5.5` (US$0.10/0.50 per million) with fallback `google/gemini-3.1-flash-lite` in `models[]`. Minimal call: 200, US$0.0007.
- **Real Furnace in the Assembler (against production):** 200, 10,715 tokens, **US$0.0016**, 3 s. The narrative is now a furnace one (permissives, purge, burner ignition, temperature, shutdown with blowdown). The cause-and-effect matrix puts `FV-1806G` as the tag on every row: logged in `P-4`.
- **Cache:** the second upload charged again (US$0.0012) because the screen resent the goal the AI had inferred. Fixed: only what the user types is sent. Verified: 2 uploads, 0 calls, "from cache, no charge · $0.0000". Also fixed the label coming out as escaped HTML.
- Total testing spend today: ~US$0.0035.

## Prompt: message for Pastor, automatic mirror, Cloudflare, Dependabot, server, DWG

- **Serious finding:** `juanevillam/tridi` has been **public** since it was created (Oct 27). Without signing in, anyone can read `yc/` and the audio of the ZAKA meeting (`docs/meetings/`, 42 MB). The YC application does not link this repo, so making it private breaks nothing. History reviewed: no secrets. Waiting for Juan's OK (`S-4`).
- **Dependabot (`S-7`):** same as in `portfolio`: alerts on, automatic security PRs off in `tridi` and `platanus-ideas` (the only ones that had them). PR #52 closed.
- **Mirror (`S-5`):** `.github/workflows/mirror.yml` syncs `main` → `Torpass/tridi` without `yc/`, `docs/meetings/` or workflows, keeping the Platanus Hack files. Dry run: 274 files, no private paths. I could not create the deploy key: auto mode blocks creating credentials without Juan's explicit OK. Juan is not an admin of the mirror: Pastor has to add the public key.
- **Video server (`S-3a`):** `data/service.sh` installs a `launchd` agent (starts at login, restarts, `caffeinate`). Installed and running. The tunnel did not connect (530) because this network blocks QUIC: forced `--protocol http2`. `health: ok` from the internet and gist updated. Installed `cloudflared` 2026.12.0 with brew.
- **Cloudflare (`S-6`):** Pro is billed per domain and only goes from 1 to 2 rules; it is not worth it for this. Recommended replacing the free "Leaked credential check" rule (there is no login on trytridi.com). It needs Juan's OK because it turns off a protection.
- **DWG (`J-8`):** recommended converting on the server with `dwg2dxf` as a separate program (no GPL risk, US$0). Table in `industrial-quality-and-scale.md` §3.

## Prompt: private repo, mirror key, Cloudflare, DWG

- Juan made `juanevillam/tridi` private: verified (`yc/README.md` without signing in → 404). The YC application only links GitHub profiles; `yc/legal-and-equity.md` always planned it as private. The public one is the `Torpass/tridi` mirror. `S-4` closed.
- **Cloudflare:** decided to use the free rule (not Pro). I could not apply it: the Chrome extension stopped connecting. Exact steps in `infra-and-security.md` §9 (`S-6`).
- **DWG:** decided to convert on the server (`J-8`), recorded in the ROADMAP and `industrial-quality-and-scale.md`. The implementation is left for the roadmap session.
- Still not shipped: auto mode blocked `scripts/ship.sh` without an explicit OK in the message.

## Prompt: Vercel application, Cloudflare rule from Chrome, mirror key

- **Cloudflare (`S-6`) done** from Juan's Chrome: the free rule changed from "Leaked credential check" to `AI endpoint rate limit` (`POST /api/pid-analyze`, IP, 3 every 10 s, Block 10 s). Tested with a foreign origin (no cost): the 4th request gets `error code: 1015`. The 5th and 6th went through anyway: the count is approximate per data center.
- **Vercel application:** it was not documented anywhere. Added a row with `TODO(juan)` in `yc/applications/README.md`. If `juanevillam/tridi` was linked, it now returns 404: change the link to the `Torpass/tridi` mirror, do not reopen the private repo.

## Prompt: the Vercel application links `juanevillam/tridi`

- Juan made `juanevillam/tridi` public again: the Vercel application linked this repo and the reviewers have to see it until they answer. Verified: without signing in, `yc/yc-w27-reference.md` and the ZAKA audio return 200.
- Juan's plan: when Vercel and YC answer, go back to private and delete the `Torpass/tridi` mirror. Juan will bring the YC info up to date and ask Pastor for the full Vercel application to save it in `yc/applications/`.
- Pending decision: remove `yc/` and `docs/meetings/` from the public repo in the meantime (`S-4`).

## Prompt: YC application from the browser; the repo stays public for now

- Juan decides to keep `juanevillam/tridi` public until YC and Vercel answer; after that, we decide between a public repo for applications and a private one.
- Read the W27 application on `apply.ycombinator.com` (Juan's Chrome). The 23 answers in the Founders, Company, Progress, Idea, Equity and Curious sections match `yc/yc-w27-reference.md` word for word, as do each founder's "hack" and "most impressive" answers.
- Added §2b with what was missing (things built, awards, programs, experience), **without** phone numbers, emails or birth dates, because the repo is public.
- Notes for the interview: the form links `tridi-alpha.vercel.app` as the URL and product, and says *live and open source*: the Vercel mirror must stay up to date and the code open until the decision.

## Prompt: mirror key created, ship, messages to the team

- Juan created the deploy key: `MIRROR_DEPLOY_KEY` is in the secrets (21:01 UTC) and he sent the public key to Pastor.
- **Ship `c7a2dcc`:** video service, mirror workflow, Cloudflare rule and the YC application check. Deploy to Cloudflare OK.
- The first "Sync public mirror" failed with `Permission denied (publickey)`: expected until Pastor adds the key in `Torpass/tridi`. Then: `gh run rerun 48161028993` or "Run workflow" in Actions.
- The repo stays public by Juan's decision; later it will be split into a public one and a private one.
- Messages for Pastor (full Vercel application) and for the team (current roadmap).

## Prompt: the mirror job failed

- The failure in the email (21:04) was because of the key: Pastor had not added it. He has now added it: job rerun, it synced `Torpass/tridi` (`dab45ee`) without `yc/` or `docs/meetings/`. Vercel serves the same bundle as trytridi.com (`index-E4QsA_N9.js`).
- Found: on Vercel, `/industrial` (and any route other than `/`) returned 404 when opened directly or reloaded, because `vercel.json` did not have the SPA rewrite that Cloudflare Pages does on its own. Added `rewrites` → `/index.html` (Vercel serves real files first, so assets do not change).
- The roadmap message is not sent to the team: Juan will do it when he finishes the iterations.

## Prompt: Pastor confirmed the key; the Vercel application was lost

- Pastor confirmed he added the deploy key (already verified with the `dab45ee` sync).
- The Vercel application cannot be recovered: Vercel does not show past applications, there was no email with the content and Pastor has no copy. Noted in `yc/applications/README.md`, with the lesson to save `answers.md` on the same day it is submitted.

## Prompt: the Vercel X application turned up; video scripts; César is no longer on the team

- Juan found in Downloads `vercel_x_answers_en.pdf` (the document the answers were copied from) and the two videos. Audio extracted with ffmpeg and transcribed with whisper.cpp `large-v3-turbo`. The videos and the PDF stay outside the repo.
- New `yc/applications/vercel-x/` (`README.md`, `answers.md` without email, `video-script.md` per person) and `yc/applications/w27/` (`README.md`, `video-script.md`). The Vercel script in the PDF matches the audio sentence by sentence.
- Review of the Vercel claims: "461 bytes of C" is 461 bytes of **RAM** (22 %), not of code; "30-year Rockwell engineer" backed by `zaka-meeting.md` ("casi 30 años"); "largest factories" not backed (`TODO(ale)`); the draft had placeholders (X handle, video link, full-time, how we heard about it): `TODO(pastor)` what was entered.
- César left the team (he dropped out of the Vercel video for lack of time). Founders today: Pastor, Juan and Ale. W27 stays as submitted, with four. Updated AGENTS.md, CONTRIBUTING.md, `docs/status.md`, `docs/ROADMAP.md` (`S-1`, `S-2` without César), `yc/README.md`, `yc/truth-today.md`, `yc/founders.md` and the `tridi` skill. `web/` moves to Juan.
- Pending decision: the web footer (`web/src/navigation.js`) still lists César among the co-founders; it was not touched while YC decides.

## Prompt: ship

- Verified first: `physics` check, `web` check and build OK; `web/dist` = 300 files, 202 MB, none > 24 MiB; the `media/yc-*.mp4` files were already on `main` (they belong to the landing page, not to `yc/`).
- **Ship `2af2102`** (Vercel X, video scripts, three-person team, Vercel SPA rewrite). Deploy to Cloudflare and mirror sync OK (`Torpass/tridi` `7118ef4`, without `yc/`). `trytridi.com/industrial` returns 200.
- **Not solved:** `tridi-alpha.vercel.app/industrial` still returns 404. Vercel marks the `7118ef4` deploy as completed (project `torpass-projects/tridi`) and the domain serves the `vercel.json` headers, but not the rewrite. Most likely `tridi-alpha` points to another project or to an older deploy. Pastor needs to check it in his Vercel account (the project's Domains and which deploy is in Production).

## Prompt: the whole repo in English

- Juan asked for everything in English (docs, old logs, YC research, meeting transcripts, code comments, file names), like his portfolio repos. Product content stays bilingual: every `es:` i18n value and `lang="es"` span is unchanged (checked by diffing them against `2b428ac`: 0 differences).
- **Renames `2b428ac`:** `docs/bitacora` → `docs/log`, `docs/reuniones` → `docs/meetings`, Spanish doc/yc/research/CAD/firmware names → English, with every reference rewritten. Hook keyword `session:` (the old `sesion:` still works).
- **Translation:** a workflow of 59 batches, one agent each. The first run stalled after 15 batches when the session context was reset (nothing moved for two hours); resumed from the journal, all 59 finished.
- **Checks after:** numbers and URLs compared against `2b428ac` with `,`/`.` separators normalized: no real losses (only decimal commas → points, LaTeX `{,}` → `.`). Two docs had the literal ` ` turned into a real non-breaking space; restored. Ten cross-file anchors broke because headings were translated (into `docs/contract.md`, `data/README.md`, `training/README.md`, `yc/research/startups/`); all rewritten. Three files outside the batches still had Spanish dev messages (`data/lift.py`, `data/testset.py`, `training/watch.py`); translated. Link check: 94 broken, the same pre-existing baseline.
- Kept in Spanish on purpose: data ids (clip names, `plano`, `vereda`, `camara`), DXF attribute keys (`FUNCION`, `LAZO`), drawing text, the `what`/`why` text in delivery, scene and world JSON (shown in the Spanish UI), the LATAM outreach script in `plan-sales-and-communities.md` (sent as-is, now with an English gloss) and the CameraError messages.
- Behavior change to know about: `data/server.py`, `data/relay.py`, `data/track.py` and `data/poseclip.js` errors are now English. The web shows some of them to users, so a Spanish-UI user sees an English error from the server.
- Verified: `physics` check OK, `web` check OK, build OK, `py_compile`/`node --check` on every changed file (`training/export_mcu.py` needs 3.12, as before, and passes in `training/.venv`). Changes in `web/` and `physics/` are comments plus the standalone physics lab page (`physics/index.html`, `physics/src/main.js`), which the web does not import.
- Pending: teammates' clones pick up the new paths after syncing; Vercel `/industrial` 404 still needs Pastor; footer still lists César.

## Prompt: remove César from the footer, the Vercel 404, ship

- Footer (`web/src/navigation.js`): César removed from the team column; it now lists Pastor, Juan and Ale (checked in the browser, no console errors). The milestones photo caption ("all four founders") stays: it describes a past photo.
- Vercel `/industrial` 404 solved without Pastor: the Vercel project builds from `web/`, so it reads `web/vercel.json`, not the root `vercel.json` where the rewrite was added on 2026-12-08. That is why the headers applied but the rewrite did not. Added the SPA rewrite to `web/vercel.json`; noted in `docs/infra-and-security.md` §6.1. Confirm `tridi-alpha.vercel.app/industrial` returns 200 after the mirror deploys.
- Release checks before the ship: `physics` check, `web` check and build OK; `web/dist` 300 files, 202 MB, none > 24 MiB, no maps, keys or `yc/` content.

## Prompt: Vercel X answers confirmed by Juan

- Juan confirmed: full-time was **not** marked; Pastor heard about Vercel X on **X (Twitter)**; his X handle is not saved on purpose. "Venezuela's largest factories" is true: ZAKA Systems works with Polar and PDVSA. Recorded in `yc/applications/vercel-x/answers.md` and as a design-partner row in `yc/truth-today.md`.
- Still open, low priority: the unlisted video link and the exact send date (`TODO(pastor)`). No message to Pastor or Ale is needed now.
- Juan gave the last two: Vercel X was sent on 2026-11-26 and the video is <https://youtu.be/n8-JYfCwq2w> (unlisted; saved without the `si=` share-tracking parameter). The YC W27 founder video was uploaded straight to the YC form, so it has no YouTube link. `yc/applications/` has no open TODOs left.

## Prompt: README to the portfolio standard; the repo is public

- `README.md` rewritten to the portfolio's README standard (`~/code/portfolio/AGENTS.md`, modeled on `sound-shaper/README.md`): `# Tridi`, two prose paragraphs (what it does, how it is built), production links, `## Layout` (`| path | what it is |`) with the Platanus Hack origin note, `## Develop` plus where secrets live, one product section (`## One physics engine, three verticals`), and `## Standards` and `## License`. Tridi-specific additions: the demo mirror link and a `## Team` section with the three founders. The logo image and the marketing-style bold headings are gone; claims checked against `yc/truth-today.md` (the four worlds are the rollout dataset, not where the walk was trained).
- New `LICENSE` (all rights reserved, source public to read, like the portfolio repos), held by "the Tridi founders" because there is no company yet (`yc/legal-and-equity.md`). The MuJoCo Menagerie models keep their own licenses.
- Every "private repo" statement about `juanevillam/tridi` now says it is public for now (Juan's decision, Dec 8, while YC and Vercel X evaluate it) and will be split after their answers; the real boundary is the `Torpass/tridi` mirror, which never carries `yc/` or `docs/meetings/`. Updated: AGENTS.md, CONTRIBUTING.md, the tridi skill, the release-audit skill (3 copies), `docs/README.md`, `docs/ROADMAP.md` (`S-5` mirror marked done), `yc/README.md`, `yc/legal-and-equity.md` and the mirror workflow comment.
