# Tridi: context for agents

Company repo of **Tridi** (`juanevillam/tridi`, public for now): Juan, Pastor and Ale (César left the team in November 2026; the YC W27 application still lists four founders, as submitted). Tridi is for Physical AI: it turns video and CAD hardware designs into physics simulations (MuJoCo) and trained controllers (`ONNX` at 50 Hz + deterministic native C/firmware for real-world Sim-to-Real transfer). Current product roadmap and task board: [`docs/ROADMAP.md`](docs/ROADMAP.md). Write the reason next to every threshold or magic number.

## Where the company stands (read this first)

- **Goal:** **Y Combinator Winter 2027** (application submitted on **2026-11-02**; decisions by Dec 11; batch Jan–Mar 2027 in San Francisco) and real-world physical robot & industrial automation deployments.
- **Everything YC lives in [`yc/`](yc/README.md)** (in English, like the rest of the repo) and the verbatim submitted application lives in [`yc/yc-w27-reference.md`](yc/yc-w27-reference.md).
- **Never state a YC answer, metric or claim that [`yc/truth-today.md`](yc/truth-today.md) does not back.** `TODO(name)` items are facts only that person knows: ask, never invent.
- Quick catch-up for a teammate: the `tridi` skill (`/tridi status`), in [`.claude/skills/tridi/SKILL.md`](.claude/skills/tridi/SKILL.md). Machine setup: `/tridi setup`.

## Map

| Need | Where |
| --- | --- |
| **Product Roadmap, Customer Strategy & Team Task Board** | [`docs/plan-v4-industrial-and-verticals.md`](docs/plan-v4-industrial-and-verticals.md), [`docs/ROADMAP.md`](docs/ROADMAP.md), [`docs/plan-v3-assembler.md`](docs/plan-v3-assembler.md) |
| **Clean index of all `docs/`** | [`docs/README.md`](docs/README.md) |
| **Real-World Cases, Field Meetings & Manuals** | [`docs/zaka-meeting.md`](docs/zaka-meeting.md) (+ raw audio/transcript in [`docs/meetings/`](docs/meetings/)), [`docs/luigi-sim2real-case.md`](docs/luigi-sim2real-case.md), [`docs/architecture-and-sim2real.md`](docs/architecture-and-sim2real.md), [`docs/infra-and-security.md`](docs/infra-and-security.md) |
| What each area does and how to run it | `data/README.md`, `physics/README.md`, `training/README.md`, `web/` |
| Where each part is now | [`docs/status.md`](docs/status.md), newest [`docs/log/`](docs/log) |
| Brand manual (by José Alejandro) & official pitch deck | [`docs/brand.md`](docs/brand.md), [`docs/pitch/tridi-brand-manual.pdf`](docs/pitch/tridi-brand-manual.pdf), [`docs/pitch/tridi-pitch.pdf`](docs/pitch/tridi-pitch.pdf) |
| **UI/UX Design System (Landing & Studio, Desktop & Mobile)** | [`docs/design-system.md`](docs/design-system.md) |
| Shared JSON schemas between areas | [`docs/contract.md`](docs/contract.md) |
| The YC application & industry voices | [`yc/README.md`](yc/README.md), [`yc/competitors.md`](yc/competitors.md), [`yc/research/voices/`](yc/research/voices/README.md) |
| Web & Physics Quality Audit Playbook | [`docs/audit-playbook.md`](docs/audit-playbook.md), [`.claude/skills/tridi-quality/SKILL.md`](.claude/skills/tridi-quality/SKILL.md) |
| Session Handoff Summary | [`CONTEXT.md`](CONTEXT.md) |

## Remotes & Deploy

- `origin` is `juanevillam/tridi`, **public** for now (Juan's decision, Dec 8, 2026, while YC and Vercel X evaluate it). After their answers it will be split into a public repo and a private one.
- **Production (`https://trytridi.com`):** Deployed automatically from `main` to Cloudflare Pages (`tridi`, `tridi-18p.pages.dev`) via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Full DNS, Cloudflare security, HSTS, DMARC/SPF, and deploy details live in [`docs/infra-and-security.md`](docs/infra-and-security.md).
- **Video server:** `data/server.py` runs on Juan's Mac behind a Cloudflare tunnel (`data/serve.sh`); it writes the tunnel's changing URL to a gist that the web reads (`?api=` still overrides it). It keeps only PoseClips, never videos.

## Start of every session

1. Read [`docs/status.md`](docs/status.md) (where each part is now), [`docs/ROADMAP.md`](docs/ROADMAP.md), and the latest file in [`docs/log/`](docs/log).
2. If the session touches the YC application, also read [`yc/README.md`](yc/README.md) and [`yc/truth-today.md`](yc/truth-today.md).

## Git workflow (mandatory)

Full detail in [`CONTRIBUTING.md`](CONTRIBUTING.md). What an agent must do:

- **Never commit on `main`.** A pre-push hook (`.githooks/pre-push`, enabled by `scripts/setup.sh`) rejects direct pushes to it. Work on the person's branch `<name>/<topic>`; if you are on `main`, create one first.
- **A `sync-main:` message at the start of a prompt** comes from the hook that rebased this branch onto `origin/main`. Read the incoming commits: teammates may have changed code you depend on. If it reports a conflict, resolve it with `git rebase origin/main` before anything else, keeping both sides' intent; if the conflict is in another person's folder, ask before choosing.
- **Commit small and often**, in English with conventional commits and the area as scope: `feat(physics): ...`, `fix(data): ...`, `docs(internal): ...`. One logical change per commit.
- **Ship when something works**: `scripts/ship.sh "<type(scope): title>"` squash-merges the branch into `main` and resets the branch to the new `main`. Only ship code that runs: `main` must always work. Ask the person before shipping if they have not asked you to.
- **Stay in your owner's folder.** If you must touch another area, make it a separate small commit and tell the person so they can warn its owner.
- **Shared contract** (message formats, types, data schema) lives in [`docs/contract.md`](docs/contract.md) and its types file. A contract change is its own commit, shipped before the code that uses it.

## Session log & 2-Layer Documentation Auto-Sync (mandatory)

Rules and template in [`docs/log/README.md`](docs/log/README.md) and [`docs/README.md`](docs/README.md).

- **One file per session in `docs/log/`, updated after every prompt** that changes code, docs or decisions. A `log:` message at the start of each prompt names this session's file, or says there is none yet.
- Create it as `docs/log/YYYY-MM-DD-HHMM-<person>-<topic>.md` with the `session:` id the hook gives you. Only ever edit this session's file.
- Before finishing each reply, update it: what was done, what worked, what did not and why, decisions, what comes next. Commit it with the work (`docs(log): ...` if alone).
- **2-Layer Documentation Auto-Sync (automatic before `scripts/ship.sh` or closing a milestone — never wait to be asked):**
  Whenever a session completes or advances a task in [`docs/ROADMAP.md`](docs/ROADMAP.md) (`J-*`, `P-*`, `C-*`, `A-*`), adds a new physical robot/factory case (`luigi_lab4`, etc.), changes a JSON schema/contract, or modifies infrastructure (`trytridi.com` / Cloudflare / `data/server.py`) or Sim-to-Real architecture, the agent **MUST automatically update in the same branch before shipping**:
  1. **Layer 1 (Human-First):** [`docs/ROADMAP.md`](docs/ROADMAP.md) and this person's section of [`docs/status.md`](docs/status.md) (plus [`docs/README.md`](docs/README.md) if a new active document is created).
  2. **Layer 2 (Technical Manuals):** [`docs/infra-and-security.md`](docs/infra-and-security.md), [`docs/architecture-and-sim2real.md`](docs/architecture-and-sim2real.md), or [`docs/contract.md`](docs/contract.md) depending on the area touched.
- **Mirror Boundary (`Torpass/tridi`):** [`yc/`](yc/README.md) and `docs/meetings/` must **NEVER** reach the `Torpass/tridi` mirror that Vercel serves ([`.github/workflows/mirror.yml`](.github/workflows/mirror.yml) strips them). `juanevillam/tridi` is **public** for now (Juan's decision, Dec 8, 2026, while YC and Vercel X evaluate it), so `yc/` can be read there.

## Team

| Person | GitHub | Area | Folder |
| --- | --- | --- | --- |
| Juan (CTO) | @juanevillam | Data (video and camera → `PoseClip`, video server), training, infra/security, much of the web | `data/`, `training/`, `web/` |
| Pastor (CEO) | @torpass | Physics engine, robot, retargeting, 3D render, hardware catalog, training | `physics/`, `training/` |
| César (left Nov 2026) | @cisorm | Built the web app & Assembler screens; `web/` is now Juan's | — |
| Ale (COO) | @alehernandezt | Strategy, industrial verticals, unit economics, YC application, customer conversations | `docs/`, `yc/` |

Founders today: Pastor, Juan and Ale. The YC W27 application was submitted with four founders and a 25/25/25/25 split and stays as submitted; the exact text lives in [`yc/yc-w27-reference.md`](yc/yc-w27-reference.md).

## Conventions

- **Everything in English:** code, comments, commits, PRs, docs, session logs, YC notes and team texts. The only Spanish in the repo is product content: the `es` side of the bilingual web app's i18n dictionaries, and data ids such as clip names.
- Every long operation shows its progress; main buttons stay visible without scrolling.
- Whenever touching `web/` or `physics/`, follow [`docs/design-system.md`](docs/design-system.md) and [`docs/audit-playbook.md`](docs/audit-playbook.md) (9-command audit system synced with `~/Code/portfolio`) and run `npm --prefix physics run check && npm --prefix web run check && npm --prefix web run build` before finishing.
- **Pre-Commit Delta Audit Rule (mandatory):** After code changes in `web/` or `physics/` are implemented and approved, **before committing**, run a targeted delta pass of the affected `/tridi-*` audit skill(s) on the modified files (`git diff --name-only`) using the File → Skill matrix in [`docs/audit-playbook.md`](docs/audit-playbook.md) §2.5 (e.g. CSS/UI → `craft` + `parity`; transitions/accordions/modals → `motion` + `a11y`; 3D/models/assets → `data` + `cache` + `perf`) so every commit stays up to date with the latest audit baseline. Before `scripts/ship.sh`, run `/tridi-release-audit`.
