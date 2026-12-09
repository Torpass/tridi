---
session: 2026-11-18-0145-juan-roadmap-todos-y-estrategia-mercado
person: juan
date: 2026-11-18
branch: juan/roadmap-y-mercado
---

# Session log — Cleanup of `ROADMAP.md` (To-Dos Only) and Market Strategy Review (`plan-sales-and-communities.md`)

## What was done

1. **Sync with `origin/main`:**
   - Your local copy of `main` was 4 commits behind `origin/main` (it was missing the merge of `juan/zaka-industrial-plan` with the 3 final verticals, the P&ID Assembler and [`docs/plan-sales-and-communities.md`](../plan-sales-and-communities.md)). Ran `git pull --ff-only origin main` and created the branch `juan/roadmap-y-mercado`.
2. **Update of [`docs/ROADMAP.md`](../ROADMAP.md) and [`docs/status.md`](../status.md):**
   - Kept the **3 verticals in production**:
     - **Vertical 1:** Humanoid Robotics (`Unitree G1` / `H1`).
     - **Vertical 2:** Autonomous Rovers and Mechatronics (`luigi_lab3` / `luigi_lab4`).
     - **Vertical 3:** Industrial Plants and PLC Cells (`factory_cell` / `P&ID .dxf`).
   - Removed all completed tasks (`[x]`) from [`docs/ROADMAP.md`](../ROADMAP.md), leaving **only the active to-dos**, aligned with the team's agreement:
     - **Juan (`J-1`, `J-2`):** Iterate on and run the market strategy, communities (Venezuela and global), Tridi's LinkedIn, and outreach to robotics labs and industrial integrators.
     - **Pastor (`P-1`, `P-2`):** Redesign the `Tridi Assembler` interface (`#/assembler`) to make it less technical, the way he imagines it + multi-silo simulation (22 silos → 6 packaging machines).
     - **César (`C-1`):** Visual editor for ISA tags 2D ↔ 3D in `#/assembler`.
     - **Ale (`A-1`, `A-2`):** Second live session with Ing. José González (ZAKA) + weekly B2B prospecting.

## Next

- Iterate with Juan on the changes and concrete actions in [`docs/plan-sales-and-communities.md`](../plan-sales-and-communities.md) (communities in Venezuela, Tridi's LinkedIn, automation engineer forums, and emails to robotics labs).
- **Update (08:22) — Sync with Pastor's commercial redesign of `#/assembler` (`origin/main` `aaedfbd`) and transcription of the 2 WhatsApp audios:**
  1. **Rebase onto `origin/main` (`aaedfbd`):** Brought in Pastor's 5 commits (2-step commercial flow *"Upload drawing → Get document"* in `#/assembler` with PDF printing, I/O table download as an Excel `.csv`, a technical accordion that folds out below, support for `.dxf` `AC1009` + vector `.pdf`, 16 `ISA-5.1` classes, and a flexible normalizer for non-strict aliases like `TANK`, `BV`, `PP`, `AOD`, `FILTER PRESS`, `SIR`, `MT`/`M`).
  2. **Local Whisper transcription (`~/.local/bin/transcribir`) of Pastor's 2 audios in `~/Downloads/Transcripciones/`:**
     - `WhatsApp Ptt 2026-11-18 at 8.02.16 AM.txt`: He explains that he focused on recognizing `.dxf` and `.pdf` against our catalog of structures to generate the document of what each part does and the installation process; since he saw that many real drawings on the internet do not follow the ISO/ISA standard 100 % (unlike how strict Mr. José said it was), he made the catalog more flexible to recognize variations (e.g. whether a motor comes as `MTO`, `MT`, `M` or `HK`). His next step when he gets back from work is **to do the same with images (`.png`/`.jpg`)**.
     - `WhatsApp Ptt 2026-11-18 at 8.03.38 AM.txt`: He lays out the next technical and business challenge: besides reading images, add **hybrid smart detection (vision model + language model via API / OpenRouter)**, where part is processed internally and part through the API, to build the documentation PDF in an even more dynamic way, and from there get the 3D model and the PLC code (Rockwell, etc.). He stresses that **we must calculate very carefully the cost and number of model calls per drawing** before adding it.
  3. **Sync of [`docs/ROADMAP.md`](../ROADMAP.md), [`docs/status.md`](../status.md) and [`CONTEXT.md`](../../CONTEXT.md):** Updated Pastor's `P-1` in `ROADMAP.md` with the images challenge + cost-bounded VLM/LLM smart detection, leaving `docs/plan-sales-and-communities.md` untouched in `main` until Juan finishes reviewing and iterating on it.
