# Executive Roadmap and Product Status — Tridi (December 2026)

> **A 3-minute read:** This is the main status document of **Tridi (`juanevillam/tridi`)**. It summarizes how our ecosystem works on **1 shared physics engine (`MuJoCo` Python + WebAssembly)** and **3 business verticals** (Humanoids, Robots/Mechatronics and P&ID Industrial Plants), what is deployed in production today (`trytridi.com`), and which tasks each team member has (**Juan, Pastor and Ale**; César left the team in November 2026).
> For implementation details at the level of code, pins or infrastructure, see the Layer 2 manuals in [`docs/architecture-and-sim2real.md`](architecture-and-sim2real.md) and [`docs/infra-and-security.md`](infra-and-security.md).

---

## 1. Golden Rules of the Ecosystem and Tridi's 3 Verticals

1. **One physics engine, three verticals clearly separated in product and UI:**
   - **Vertical 1 · Humanoid Robotics (`Unitree G1` / `H1`):** Its input is **human video** (`#/live` live camera / phone via QR, or `#/upload` `.mp4` file). It delivers the physical dataset and the `ONNX` policy in `#/delivery`.
   - **Vertical 2 · Autonomous Rovers and Mechatronics (`luigi_lab3` / `luigi_lab4`):** Its input is **3D CAD meshes (`.stl`) + `.ino` code** in `#/assembler`. It audits timer/interrupt conflicts (`Timer1` vs `<Servo.h>`, `pulseIn` of `47,1 ms` → `ISR < 4 µs`) and delivers deterministic C99 firmware with no dynamic memory (`training/export_mcu.py`).
   - **Vertical 3 · Industrial Plants and PLC Cells (`factory_cell` / `P&ID .dxf & .pdf`):** Validated with **Eng. José González (ZAKA, C.A. / Rockwell Automation)** ([`docs/zaka-meeting.md`](zaka-meeting.md)). Its input is the **AutoCAD P&ID drawing (`.dxf` or vector `.pdf`)** in `#/assembler`, and it delivers in strict order of industrial value: **1. `ISA-5.1 / ISA-88` Engineering Documentation (`FDS` + `.csv` I/O + PDF)**, **2. Interactive 3D simulation in MuJoCo**, and **3. Flat file of "Lego"-style blocks for the PLC** (`Siemens TIA Portal .scl` and `Rockwell Studio 5000 .L5K`).
2. **Architecture Principle (`mus3o`): *"AI reasons about the topology; deterministic code assembles the physics and the control"*:**
   - No LLM invents floating-point numbers for a MuJoCo XML or writes critical registers of a PLC or Arduino directly. The AI or the parser reads the input (video, `.stl` or `.dxf`), produces a semantic graph validated against our catalogs (`physics/components/catalog.json` and `isa_standard.json`), and our deterministic assemblers (`assembler.js`, `pid_assembler.js`, `export_mcu.py`, `export_plc.py`) compile the XML, the `ISA-5.1` documentation and the control code with verified numeric parity (`max_abs_diff < 1e-5`).
3. **Lab Visual Standard (`trytridi.com`):**
   - All simulations in `#/simulations` (`Unitree G1`, `Rover Luigi v1`, `Rover Luigi v2`, `Industrial Cell`) run inside 3D plant/lab environments with physical lighting, **3D tags projected in real time onto each actuator/sensor**, and a **4-stage live narrator bar** that explains what the policy is deciding at each moment.
4. **Strict Privacy Boundary (`yc/`):**
   - The [`yc/`](../yc/README.md) folder is never copied to the `Torpass/tridi` mirror. `juanevillam/tridi` is public for now (see `S-4`), so `yc/` holds nothing that must stay secret.

---

## 2. Current Status of the Surfaces and Verticals in Production

| Surface / Vertical | Status Today (November 2026) | Technical Manual (Layer 2) |
| :--- | :--- | :--- |
| **Infrastructure & Domain (`trytridi.com`)** | **100% Operational.** Cloudflare Pages (`tridi-18p.pages.dev`) with automatic deploy from `main`, SSL `Full (Strict)`, TLS 1.3, HSTS `max-age=31536000; includeSubDomains; preload`, `SPF -all`, `DMARC p=reject`, Google Search Console verified, and WAF active. | [`docs/infra-and-security.md`](infra-and-security.md) |
| **Landing, Verticals and Navigation (`/`, `/humanoids`, `/rovers`, `/industrial`, `/electronics`, `/milestones`)** | **100% Operational** *(on `main`: `#/` + `#/milestones`; on `juan/studio-overhaul` complete local changes without commit/merge, pending Juan's review and `scripts/ship.sh`)*. **On `/`:** it opens with Humanoids (`Unitree G1` with `g1-stand` upright), platform selector (`.hero-platforms`), procedural "Year 10000" 3D environment (`world*.js`, open sky and 3D light fixtures without `.glb`), **Tridi Gym** *White-Chamber* mode (`--gym-wash`), radial/hexagonal telemetry floor, holographic push vector (`100–500 N`), 4-phase **Telemetry Redeploy v2**, and interactive pose in `#policy` (`g1-bailar`/`g1-saludar`, SLERP + deferred `dex3.js`). **Dedicated landings per vertical (`web/src/screens/vertical.js`):** `/humanoids`, `/rovers` (`luigi_lab3`/`luigi_lab4` + CAD/hardware gallery), `/industrial` (`factory_cell` + `Assembler`) and `/electronics` (`"Coming soon"` preview). **Unified navigation and clean routes (`web/src/navigation.js`, `web/src/router.js`):** two explicit sections (`Verticals` + `Studio Tools`) in the top bar, closing section (`Hardware is here`) and footer; History API with automatic redirect from `#/...`, `#capture`/`#gym`/`#policy` anchors preserved, native SPA fallback on Vite/Cloudflare Pages (`base: '/'`, `appType: 'spa'`), and **167/167 PASS** in headless Chrome E2E (Tiers 1–5) + **Case Studies** (`/milestones`). | [`docs/architecture-and-sim2real.md`](architecture-and-sim2real.md) |
| **3D Simulations Studio (`/simulations`)** | **100% Operational.** It supports the 4 physical models in logical order (`Unitree G1`, `Rover Luigi v1 — Lab 3`, `Rover Luigi v2 — Lab 4`, `Industrial Cell`), all with a 3D bay/lab/plant environment, floating 3D telemetry labels projected from MuJoCo coordinates, and a 4-step live narrator. | [`docs/architecture-and-sim2real.md`](architecture-and-sim2real.md) |
| **Vertical 1: Humanoids (`data/` + `physics/` + `training/`)** | **100% Operational.** Capture 2.0 (`GVHMR` body `smplx_*` + `spine` `[3,6,9,12]` + `WiLoR` 21-point 3D hands), retargeting `< 3,2 cm` reading `smplx_body_pose`/`smplx_global_orient` directly, 2D overlays (`2×21` hands + minimalist head), **"Manos (+42 pts)"** ("Hands (+42 pts)") toggle in `/camera`, physical finger hook `createHandActuatorHook` (`Dex3`/`Inspire` `43`/`51` DoF keeping `nu = 29`), 9 ONNX policies (`g1-stand` upright `< 0,5°` and `4/4` pushes of `250 N`, `g1-walk`, `g1-run`, `g1-jacks`, `g1-saludar`, `g1-dedos`, `g1-bailar`, `g1-frente`, `g1-sentarse`, `h1-walk`), multi-clip training (`training/multiclip.py`), and research (`docs/investigacion-*.md`). | [`docs/architecture-and-sim2real.md`](architecture-and-sim2real.md) |
| **Vertical 2: Rovers & Mechatronics (`luigi_lab3` and `luigi_lab4`)** | **100% Operational.** Catalog of 14 components with isolated 3D scenes (`physics/components/catalog.json`), digital twins `luigi_lab3` (`nq=9, nu=2`) and `luigi_lab4` (`nq=10, nu=3` with SG90 servo neck and dynamic ultrasonic cone), `luigi-lab4.onnx` policy (`2.353 B`), and `ONNX → C99 / Arduino (.ino)` compiler (`training/export_mcu.py`) with parity `0.00e+00`. | [`docs/luigi-sim2real-case.md`](luigi-sim2real-case.md) |
| **Vertical 3: Industrial Plants & P&ID (`/assembler`)** | **100% Operational (Hybrid OpenRouter + Scanned PDFs + Interactive 2D Schematic).** 2-step commercial flow (*Upload drawing → Receive document*), `ISA-5.1` catalog (`isa_standard.json`, 16 classes + real plant aliases + name and I/O derived from the ISA-5.1 letters for any other tag + blocks with `FUNCION + LAZO` attributes from ZAKA's VEPICA/PDVSA drawings, read from `.dwg` converted to `.dxf`), hybrid extractor for `.dxf`, `.pdf` (vector and scanned, with lazy `pdfjs-dist` rasterizer + multipage support) and `.png`/`.jpg`/`.webp` images (`functions/api/pid-analyze.js` + `physics/src/pid_schema.js`, 1 `json_schema` call to `anthropic/claude-haiku-5.5` with fallback `google/gemini-3.1-flash-lite` (previously `google/gemini-2.5-flash`, retired in Dec 2026; figures measured with that model): **\$0.0085/image** in `3.5 s` and **\$0.0030/DXF** in `3.1 s`, offline fallback `\$0` for DXF/PDF), dynamic ANSI/ISA-5.1 SVG 2D schematic (`physics/src/pid_diagram.js`) synced both ways with tag clicks in the `I/O Schedule` table, and export of **1. FDS `ISA-5.1 / ISA-88` (PDF + `.csv` I/O)**, **2. MuJoCo 3D Scene** and **3. PLC `.scl` / `.L5K`**. | [`docs/zaka-meeting.md`](zaka-meeting.md) · [`docs/plan-v4-industrial-and-verticals.md`](plan-v4-industrial-and-verticals.md) |

---

## 3. How the Surfaces and the Physics Engine Connect (ASCII Diagram)

```text
                      ┌──────────────────────────────────────────────────────────┐
                      │               trytridi.com (Cloudflare Pages)            │
                      │     Landing (#/) · Simulations (#/simulations) ·         │
                      │     Factory Assembler (#/assembler) · Case Studies       │
                      └─────────────┬──────────────────────────┬─────────────────┘
                                    │                          │
        ┌───────────────────────────▼──────┐            ┌──────▼───────────────────────────────┐
        │   VERTICAL 1: HUMANOIDS          │            │   VERTICALS 2 & 3: CAD / P&ID        │
        │   (#/live · #/upload · #/delivery)│            │   (#/assembler · Factory Assembler)  │
        │   • Input: Phone video / QR      │            │   • Mode A: P&ID drawings (.dxf)     │
        │   • Capture 2.0 (GVHMR + WiLoR)  │            │     → ISA-5.1 graph (isa_standard)   │
        │   • PoseClip v2 → RobotMotion    │            │   • Mode B: CAD meshes (.stl) + .ino │
        └───────────────────────────┬──────┘            │     → 14-comp. catalog (catalog)     │
                                    │                   └──────┬───────────────────────────────┘
                                    ▼                          ▼
                      ┌──────────────────────────────────────────────────────────┐
                      │        SHARED PHYSICS ENGINE (MuJoCo + PPO RL)           │
                      │   • WebAssembly at 500 Hz in browser + Three.js 60 fps   │
                      │   • 3D Environments with Floating Tags + Live Narrator   │
                      │   • PPO / DeepMimic training at 50 Hz in Python          │
                      └──────┬──────────────────────────┬───────────────────┬────┘
                             │                          │                   │
              ┌──────────────▼─────────┐   ┌────────────▼───────────┐   ┌───▼────────────────────────┐
              │ Humanoid Deliverable   │   │ Mechatronics Deliv.    │   │ Plant / PLC Deliverable    │
              │ • policy.onnx (265 KB) │   │ • export_mcu.py        │   │ • 1. FDS Docs ISA-5.1 (.md)│
              │ • motion.json          │   │ • C99 firmware (.ino)  │   │ • 2. MuJoCo 3D scene (.xml)│
              │ • dataset.zip (#/deliv)│   │ • Parity < 1e-5        │   │ • 3. PLC (.scl / .L5K)     │
              └────────────────────────┘   └────────────────────────┘   └────────────────────────────┘
```

---

## 4. Pending Task Board by Vertical (To-Dos Only)

> Reorganized on **December 8, 2026**: by vertical + shared (it used to be by person). Each task names its owner. Completed tasks live in [`docs/status.md`](status.md) and in [`docs/log/`](log/). **Priority: Industrial** (sale to ZAKA, C.A., Venezuela); the other verticals move forward in parallel.

### 🏭 Industrial (priority) — P&ID → FDS ISA-5.1 + 3D + PLC

- [x] **`J-Ship` · Juan · Shipped (Dec 8, `8ab2c58` → `b1dc640`):** plant-scale P&ID viewer, VEPICA/PDVSA DWGs (Furnace 121 tags, Heat Exchangers 16), OpenRouter cost defenses, and switch to the `anthropic/claude-haiku-5.5` model (the previous one was retired).
- [ ] **`J-9` · Juan · Control narrative and cause-and-effect matrix based on the real process:** with AI (production, Dec 8) the narrative is already about a furnace; without AI (local, or if OpenRouter fails) it falls back to a batching template, which is wrong for a furnace. Derive them from the loops that were read (`TIC` + `TAHH` + `SDV` → furnace steps and trips). Details in [`industrial-quality-and-scale.md`](industrial-quality-and-scale.md) §1.
- [ ] **`J-10` · Juan · Real topology:** join `LINE`/`LWPOLYLINE` to the symbols by geometry instead of chaining tags from left to right (today the HUD labels them as "inferred connections").
- [ ] **`J-11` · Juan · Layered FDS for large drawings:** 1-page summary + one chapter per loop + full tables as CSV/Excel appendices (449 tags today ≈ 32 pages of flat table).
- [ ] **`J-12` · Juan · Sheet set = project:** upload several sheets, merge repeated tags and resolve continuation arrows (this is how a full plant arrives).
- [ ] **`J-8` · Juan · Accept `.dwg` directly in the Assembler — decided (Dec 8): conversion on the server.** `POST /convert/dwg` in `data/server.py` calls `dwg2dxf` (LibreDWG) as a separate program, returns the `.dxf` and deletes the file; the browser keeps using the usual parser. No GPL on the web, US$0. The screen warns that the drawing goes to the server and, if the server does not respond, asks for `.dxf`/`.pdf`. Comparison in §3 of [`industrial-quality-and-scale.md`](industrial-quality-and-scale.md).
- [x] **`P-1` · Pastor + Juan · `OPENROUTER_API_KEY` in Cloudflare Pages (`tridi`)**: active in production (confirmed on Dec 8 with `GET /api/pid-analyze` → `configured: true`, without spending). Rules for testing without burning quota in [`infra-and-security.md`](infra-and-security.md) §9.
- [ ] **`P-3` · Pastor · OpenRouter account:** set a *credit limit* (~US$10) on Tridi's key and check **Activity** for calls that are not ours. (The AI outage on Dec 8 was not the key: OpenRouter retired `google/gemini-2.5-flash`; it was already switched to `anthropic/claude-haiku-5.5` with a fallback.)
- [ ] **`P-4` · Pastor · `sanitizeAiPidSpec` reclassifies real tags:** with the Furnace nodes it returns `ZIC-1806G` as `TK-1806G` and `FV` with `sourceLabel` `XV 1806G`, and in the AI cause-and-effect matrix it puts `FV-1806G` as the tag of every row. It must respect the tag and class the parser already verified.
- [ ] **`P-2` · Pastor · 3D plant from the uploaded drawing + multi-silo scene (22 silos → 6 packing machines):** connect "Open 3D simulation" to the MuJoCo XML compiled from the loaded drawing. *Pastor is iterating on it during his trip (audio from Dec 3).*
- [ ] **`A-1` · Ale · Second session with Eng. José González (ZAKA)** with his real drawings (`0713(HAR)`, Furnace F-404-G, Heat Exchangers E-101) running in `#/assembler`.
- [ ] **`A-3` · Ale (+ Juan prepares the package) · External validation of the FDS by an instrumentation and control engineer independent from ZAKA**, with a rubric (tags, names, I/O, narrative, would they sign it as a draft?). Show it **after** `J-9` and `J-10`.
- [ ] **`A-2` · Ale + Pastor · Unit economics** of AI/VLM recognition per drawing within the *Pay-per-Compute* SaaS model.

### 🤖 Humanoids — video → ONNX policy

- [ ] **`J-13` · Juan · Phone camera lag via QR:** measure first. Unmeasured hypothesis: HTTP every 100 ms through the Cloudflare tunnel + long-polling + a jitter buffer that uses the worst delay of the last 2 s (`data/relay.py`, `data/live/src/relay.js`, `web/src/screens/phone.js`). Then WebSocket, or WebRTC if the phone and the computer are on the same network.
- [ ] **`J-14` · Juan · Landing `/` on a real iPhone:** the `100lvh`/`100dvh` fix is verified in 390×844 emulation (cards end at y = 820, next chapter at 844), but emulation does not reproduce Safari's dynamic bar.

### 🛞 Rovers — CAD + `.ino` → C99 firmware

- [ ] **`R-1` · Pastor + Juan · `luigi_lab4` and the `/rovers` landing:** polish the real Sim-to-Real case ([`luigi-sim2real-case.md`](luigi-sim2real-case.md)) and its landing on mobile.

### 🔗 Shared

- [ ] **`S-1` · Juan (previously with César) · Common system for the landings:** identical cards, mobile and navigation on `/`, `/rovers` and `/industrial`.
- [ ] **`S-2` · Pastor + Juan (previously César) · Reusable 3D object catalog:** the objects on the landings (tanks, conveyors, silos, valves) should be the same ones the industrial simulations use.
- [x] **`S-3a` · Juan · Video server always on on Juan's Mac:** `launchd` service (`data/service.sh install`): it starts at login, restarts if it crashes, and keeps the Mac from sleeping; tunnel forced to HTTP/2 because some networks block QUIC. Cloud (GCP or another) to be evaluated in early 2027.
- [ ] **`S-4` · Juan · `juanevillam/tridi` is public again (Dec 8) while Vercel evaluates the application** (they linked this repo). Exposed today: `yc/` (YC application, equity) and `docs/meetings/` (ZAKA audio). Decide: move those folders to a private repo now, and clean the history once there is an answer. After the Vercel and YC answers: private repo and delete the `Torpass/tridi` mirror.
- [x] **`S-5` · Juan + Pastor · Automatic `Torpass/tridi` mirror:** `.github/workflows/mirror.yml` syncs `main` on every push (without `yc/`, `docs/meetings/` or workflows), with the `MIRROR_DEPLOY_KEY` deploy key Pastor added. Vercel deep links (`/industrial`) work since the rewrite moved to `web/vercel.json` (Dec 9).
- [x] **`S-6` · Juan · Rate limit in Cloudflare (Dec 8):** the free rule is now `AI endpoint rate limit`: `POST /api/pid-analyze`, per IP, 3 requests every 10 s, 10 s block (it replaced "Leaked credential check", useless without login). Tested: the 4th request gets `error code: 1015`. It is approximate (Cloudflare counts per data center). We do not pay for Pro.
- [x] **`S-7` · Juan · Dependabot without automatic PRs:** alerts active in all repos, automatic *security updates* turned off in `tridi` and `platanus-ideas` (like `portfolio`); PR #52 closed. Juan does the updates by hand.
- [ ] **`S-3` · Juan · Audits:** run `/tridi-quality` before every ship.
- [ ] **`J-1` / `J-2` · Juan · Market and communities:** execute [`plan-sales-and-communities.md`](plan-sales-and-communities.md) and the directory of prospects, communities and labs.
