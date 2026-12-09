# Tridi Documentation (`juanevillam/tridi`)

> **2-Layer Documentation Standard (November 2026):**
> 1. **Layer 1 — Human Entry Point, Strategy and Executive Status (`docs/README.md`, `docs/ROADMAP.md`, `docs/status.md`):** Made so **Juan, Pastor, César and Ale** can understand in 3 minutes where each Tridi vertical stands in production (`trytridi.com`), how the 4 modules (`data/`, `physics/`, `training/`, `web/`) connect, and what the active task board is.
> 2. **Layer 2 — In-Depth Engineering Manuals (`docs/architecture-and-sim2real.md`, `docs/infra-and-security.md`, `docs/contract.md`):** Exhaustive technical specifications (equations, JSON schemas, hardware pins, the `ONNX → C99` and `P&ID .dxf → ISA-5.1 + 3D + PLC` compilers, DNS/SSL/WAF on Cloudflare, and audits).
> 3. **Meeting Archive, Visual Identity and Raw Sources (`docs/pitch/`, `docs/meetings/`, `docs/log/`):** Permanent backup in the repo of the original general-context files (brand manual made by **José Alejandro**, **Platanus Hack 26** pitch deck, `.m4a` audio recording and full `.txt` transcript of the meeting with **ZAKA**, session logs and past plans) so they are never lost and the whole team has them at hand.

---

## 🟢 1. Active Documents (What you should read today)

| Document | Who it is for | What you will find inside |
| :--- | :--- | :--- |
| **[`ROADMAP.md`](ROADMAP.md)** | **The whole team (Juan, Pastor, César, Ale)** *(Read first)* | 3-minute executive summary, golden rules of the **3 active verticals on 1 physics engine**, table of production surfaces (`trytridi.com`), ASCII architecture diagram, and task board per team member (`J-*`, `P-*`, `C-*`, `A-*`). |
| **[`plan-vertical-electronics.md`](plan-vertical-electronics.md)** | **Product and Engineering (Archived / Future)** | Full context of the future **Tridi Electronics** vertical (Pastor's Orbe reference, `catalog.json` catalog, electrical solver requirements and the landing's visual standard), kept until we build the electrical engine. |
| **[`status.md`](status.md)** | **The whole team** | What works today in each module (`data/`, `physics/`, `training/`, `web/`), real measured metrics, and quick verification commands. |
| **[`plan-v4-industrial-and-verticals.md`](plan-v4-industrial-and-verticals.md)** | **The whole team** | **Master Plan v4:** How the principle *"AI reasons and code assembles"* (`mus3o`) and the ZAKA conclusions translate into our 3 verticals (Humanoids, Robots/Mechatronics and P&ID Industrial Plants). |
| **[`plan-sales-and-communities.md`](plan-sales-and-communities.md)** | **The whole team (Juan, Pastor, César, Ale)** | **GTM Plan for Sales, Acquisition and Communities ("From less to more"):** 3-step commercial ladder (PLC integrators → OEMs → Sim-to-Real robotics), exact map of communities (`r/PLC`, `r/robotics`, LeRobot/Unitree/PLC Discords, PLCTalk), B2B directories (`CSIA`, `A3`, Siemens/Rockwell Partners), trade shows, and weekly prospecting playbook. |
| **[`architecture-and-sim2real.md`](architecture-and-sim2real.md)** | **Engineering (Juan, Pastor, César) and AI Agents** | **Layer 2 Technical Manual — Product and Sim-to-Real:** Capture 2.0 (`GVHMR + WiLoR`), MuJoCo retargeting, ONNX PPO policies, `ONNX → C99 / Arduino (.ino)` compiler, `P&ID (.dxf) → ISA-5.1 Docs + 3D + PLC (.scl / .L5K)` pipeline, and 3D scenarios with live tags. |
| **[`infra-and-security.md`](infra-and-security.md)** | **CTO (Juan) and AI Agents** | **Layer 2 Technical Manual — Infrastructure and Security:** `trytridi.com` domain (Namecheap + Cloudflare Zone `ad0e73bb012d34db1af27f64cbace539`), DNS, SSL Strict, HSTS, anti-spoofing (`SPF`/`DMARC`), WAF, CI/CD to Cloudflare Pages, and the video server tunnel. |
| **[`contract.md`](contract.md)** | **Engineering (`data/`, `physics/`, `training/`, `web/`)** | **Layer 2 Technical Manual — JSON Contracts:** Schemas shared between modules (`PoseClip` v2, `RobotMotion`, `DeliveryManifest`, `HardwareCatalog` and the `ISA-5.1` graph). |
| **[`audit-playbook.md`](audit-playbook.md)** | **Engineering and AI Agents** | **Quality Playbook:** The 4 automatic terminal checks and the UI/UX and physics invariants that must pass with `0` errors before every `scripts/ship.sh`. |
| **[`design-system.md`](design-system.md)** | **Frontend (`web/`) and AI Agents** | **Design System & UI Standards:** Single source of truth for Landing + Studio (Desktop and Mobile): 3 surface levels, unified popovers, flicker-free GPU/WebGL rules, mobile progressive disclosure, ES/EN copy budget, and forbidden anti-patterns. |
| **[`brand.md`](brand.md)** | **Design, Web and Pitch (The whole team)** | Quick guide to the visual identity in code (palette `--bg #08090B`, `--signal #C8FF2E`, typefaces `Inter Tight` + `Geist Mono`, symbol and wordmark rules), summarized from the original manual by **José Alejandro**. |
| **[`radar-herramientas.md`](radar-herramientas.md)** | **Engineering and Strategy (The whole team)** | **Technical Radar of External Tools:** Evaluated record of complementary open-source repositories (e.g. `orbefab/orbe` for electrical simulation and AVR/ESP32 emulation), licenses, gaps, and possible integration points with Tridi. |
| **[`research-incremental-policy-tuning.md`](research-incremental-policy-tuning.md)** | **Training & Physics (Juan, Pastor)** | **Technical Research R1 — Incremental Policy Tuning:** Diagnosis of the lateral tilt in `g1-stand.onnx` (`waist_roll` + omitted `--worlds` + `ret_norm`), quantitative comparison (KL-PPO, Residual Adapter per Slice, Frozen Trunk, LoRA), and strict compatibility with the 17 ops of `onnx-lite.js` / `export_mcu.py`. |
| **[`research-local-3d-environments-from-photos.md`](research-local-3d-environments-from-photos.md)** | **Data, Physics & Web (Juan, Pastor, César)** | **Technical Research R2 — Simulatable 3D Environments from Photos:** Local 4-stage architecture without external LLMs (`VGGT`/`Depth Anything V2` + `YOLO-World`/`Florence-2`/`SAM 2` + `2DGS`/`TRELLIS.2` + `CoACD`/MJCF `<pair>`), hardware profiles (`Apple M2 16 GB` vs CUDA GPU `12–24 GB`), and 5 critical failure modes. |
| **[`research-humanoid-joint-tracking.md`](research-humanoid-joint-tracking.md)** | **Data, Physics & Web (The whole team)** | **Technical Evaluation R3 — Humanoid Joint Count:** Stage-by-stage audit (`17` COCO → `33` MediaPipe → `127`/`22` SMPL-X → `2×21` WiLoR → `22` 2D overlay / `41+42` `SkeletonView` → `29` G1 / `19` H1), biomechanical comparison (`~244` human DoFs), and verdict with 4 required architectural adjustments. |

---

## 📦 2. Meeting Archive, Visual Identity and Raw Sources (General Context in the Repo)

All master identity files, presentations, field recordings and unedited transcripts live versioned inside `docs/` so no team member depends on loose files on their computer:

### 🎨 Brand Identity and Pitch Deck (`docs/pitch/`)
- **[`pitch/tridi-brand-manual.pdf`](pitch/tridi-brand-manual.pdf)** (`3,8 MB`, 25 pages): **Official Tridi Brand Manual**, designed by **José Alejandro**. It contains the geometric construction of the 3D isotype, the proportions of the `tridi` wordmark with the dotless `ı` (`U+0131`), color palette, typography, and correct/incorrect uses.
- **[`pitch/tridi-pitch.pdf`](pitch/tridi-pitch.pdf)** (`1,1 MB`): **Official Tridi Pitch Deck at Platanus Hack 26** (Caracas, October 2026).

### 🏭 Industrial Meetings, Raw Audio and Transcripts (`docs/zaka-meeting.md` + `docs/meetings/`)
- **[`zaka-meeting.md`](zaka-meeting.md)**: **Structured document of the meeting with Eng. José González (ZAKA, C.A. / Rockwell Automation)** on November 12, 2026 — executive conclusions, the 3 priorities of the industrial product (`P&ID .dxf → 1. ISA-5.1 Docs → 2. 3D Simulation → 3. PLC flat file`), industrial dictionary, and an 8-block summary of the 2-hour session.
- **[`meetings/2026-11-12-zaka-meeting-audio.m4a`](meetings/2026-11-12-zaka-meeting-audio.m4a)** (`42 MB`, 2 hours): **Full audio recording (raw)** of the in-person meeting in Barquisimeto with Eng. José González (ZAKA, C.A.).
- **[`meetings/2026-11-12-zaka-meeting-raw-transcript.txt`](meetings/2026-11-12-zaka-meeting-raw-transcript.txt)** (`96 KB`, full text): **Full uncut transcript (raw Whisper)** of the 2-hour meeting with Eng. José González, kept word for word for checking technical details or exact quotes.
- **[`meetings/2026-12-03-pastor-audio-raw-transcript.txt`](meetings/2026-12-03-pastor-audio-raw-transcript.txt)** (raw Whisper `large-v3-turbo`): Pastor's voice note from December 3, 2026 about the P&ID canvas, validating that what is shown is correct, and his progress on 3D generation (`P-2`).
- **[`industrial-quality-and-scale.md`](industrial-quality-and-scale.md)**: **Answer to Ale's 2 questions** (Dec 8, 2026): what is right and what is wrong in the FDS that Tridi generates, how to validate it with an independent engineer, how large P&IDs are, and how we scale (measured with ZAKA's real DWGs and synthetic drawings of up to 3.000 tags).

### 🤖 Physical Case Studies, Past Plans and Session Log
- **[`luigi-sim2real-case.md`](luigi-sim2real-case.md)**: Full technical log of **Case 01 (Luigi Differential Rover — Lab 3 and Lab 4)**: STL meshes, real failures on the Arduino UNO (`pulseIn` of `47,1 ms` → `ISR < 4 µs`, `APDS-9960` I2C clone with `Chip ID = 0x9E`, `Timer1` conflict between `<Servo.h>` and `D9/D10` on the `L298N`), and Sim-to-Real validation at `50 Hz`.
- **[`plan-v3-assembler.md`](plan-v3-assembler.md)**: Historical specification of the v3 sprint (`Tridi Assembler` for Arduino carts and the first industrial cell `factory_cell`), whose deliverables are already integrated in production.
- **[`log/`](log/README.md)**: Chronological history of each team member's work sessions (`YYYY-MM-DD-HHMM-<person>-<topic>.md`).
- **[`../yc/`](../yc/README.md)** *(never copied to the `Torpass/tridi` mirror; readable in `juanevillam/tridi` while it is public)*: Official application submitted to **Y Combinator Winter 2027** ([`yc/yc-w27-reference.md`](../yc/yc-w27-reference.md)), audited metrics ([`yc/truth-today.md`](../yc/truth-today.md)), and competitor research ([`yc/competitors.md`](../yc/competitors.md)).

---

## 🔄 Documentation Auto-Sync Rule (Mandatory for Agents)

Every time a session completes or advances a task from [`ROADMAP.md`](ROADMAP.md), adds a new physical or industrial case, changes a JSON contract, or modifies the `trytridi.com` infrastructure, the agent **must automatically update, in the same commit/branch, before `scripts/ship.sh`**:
1. **Layer 1 (Human):** [`docs/ROADMAP.md`](ROADMAP.md) and [`docs/status.md`](status.md) (plus the session's log in `docs/log/`).
2. **Layer 2 (Technical Manuals):** [`docs/architecture-and-sim2real.md`](architecture-and-sim2real.md), [`docs/infra-and-security.md`](infra-and-security.md) or [`docs/contract.md`](contract.md) depending on the area touched.
