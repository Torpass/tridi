# Tridi

Physical AI that learns from what you already have. Film a motion with a
phone, bring a robot's CAD and firmware, or upload a plant's piping diagram,
and Tridi builds a physics simulation of it and trains a controller that runs
on the real hardware: an `ONNX` policy that decides every 20 ms, compiled to
deterministic C for a microcontroller or to PLC code for a factory line. The
video server keeps only the extracted motion (`PoseClip`), never the video.

One physics engine runs both sides: MuJoCo in Python trains the policies with
PPO, and the same models, compiled to WebAssembly and drawn with Three.js, run
in the browser so anyone can push the robot and watch it recover. The web app
is a bilingual (ES/EN) Vite single-page app on Cloudflare Pages, with one Pages
Function for the AI step of the P&ID reader; the video server is FastAPI on
Juan's Mac behind a Cloudflare tunnel.

- **Web:** [trytridi.com](https://trytridi.com)
- **Studio:** [trytridi.com/simulations](https://trytridi.com/simulations) · **Assembler:** [trytridi.com/assembler](https://trytridi.com/assembler) · **Milestones:** [trytridi.com/milestones](https://trytridi.com/milestones)
- **Demo mirror** (linked from the YC and Vercel X applications): [tridi-alpha.vercel.app](https://tridi-alpha.vercel.app)

## Layout

| path | what it is |
| --- | --- |
| `data/` | video and camera → 3D `PoseClip` (MediaPipe in the browser, GVHMR + WiLoR for Capture 2.0), the phone-as-camera relay, the P&ID `.dxf` parser and the video server (`server.py`) → [README](data/README.md) |
| `physics/` | the MuJoCo models (Unitree G1 and H1, Luigi Lab 3 and Lab 4, `factory_cell`), retargeting, the test worlds and scenes, the hardware catalog and the CAD and P&ID assemblers → [README](physics/README.md) |
| `training/` | PPO and imitation training, the shipped policies (`policies/`), the delivery package and the `ONNX` → C99 / Arduino and PLC (`.scl`, `.L5K`) exporters → [README](training/README.md) |
| `robots/` | one JSON file per humanoid, so the code never depends on a robot's body names → [README](robots/README.md) |
| `web/` | the app at trytridi.com: the three landings (`/`, `/rovers`, `/industrial`), Studio, Live camera, Upload, Delivery, Assembler and Milestones |
| `functions/` | the Cloudflare Pages Function `POST /api/pid-analyze` (OpenRouter, one call per drawing, cached) |
| `docs/` | the roadmap, live status, engineering manuals, the shared contract, design system, meeting notes and one log per work session → [index](docs/README.md) |
| `yc/` | the Y Combinator W27 and Vercel X applications, what is true today, competitors and research → [README](yc/README.md) |
| `scripts/` | machine setup, the `ship.sh` squash-merge, the session hooks and the Cloudflare provisioner |

Tridi was born at **Platanus Hack 26** in Caracas (October 23–25, 2026) and
moved here, history included, the week after; the frozen hackathon repo is
[platanus-hack/platanus-hack-26-ve-team-26](https://github.com/platanus-hack/platanus-hack-26-ve-team-26).

## Develop

```sh
./scripts/setup.sh                       # git hooks, dependencies and your <name>/<topic> branch

npm --prefix physics run check           # physics, retargeting, policies, worlds, scenes and assemblers
npm --prefix web run check               # every ES/EN key translated, placeholders match
npm --prefix web run build               # production bundle into web/dist/
npm --prefix web run dev                 # local web app

uv run --project training python -m training.export_mcu --preset luigi_lab4
uv run --project training python -m training.export_plc --dxf data/pid_samples/01_batch_mixer.dxf --vendor rockwell

./scripts/ship.sh "feat(scope): summary" # squash-merge your branch into main; deploys trytridi.com
```

Nothing secret is committed. The OpenRouter key lives in Cloudflare as a Pages
secret, the mirror's deploy key in a GitHub Actions secret, and the video
server's changing tunnel URL in a public gist that the web app reads (`?api=`
overrides it). `main` deploys to Cloudflare Pages on every push and is synced to
the `Torpass/tridi` mirror that Vercel serves, without `yc/` and
`docs/meetings/` ([`docs/infra-and-security.md`](docs/infra-and-security.md)).

## One physics engine, three verticals

| vertical | input | what Tridi delivers |
| --- | --- | --- |
| **Humanoids** (Unitree G1, H1) | a phone video or the live camera | the motion retargeted to the robot, a policy trained with physics and pushes, and a delivery of `policy.onnx` + `motion.json` + a rollout dataset across four test worlds (flat, rocks, slippery, wind) |
| **Rovers and mechatronics** (Luigi Lab 3, Lab 4) | CAD meshes (`.stl`) and the Arduino sketch (`.ino`) | a MuJoCo model assembled from the parts, checks on the firmware's timers and pins, and the policy compiled to C99 with no heap |
| **Industrial plants** (`factory_cell`, P&ID drawings) | an AutoCAD P&ID (`.dxf`) or a scanned PDF | ISA-5.1 / ISA-88 functional documentation, a 3D twin of the line, and PLC code for Siemens TIA Portal and Rockwell Studio 5000 |

Every vertical goes through the same steps — a simulation built from the
customer's own input, training or deterministic assembly on top of it, and an
artifact that runs on the real machine — and every policy is checked in the
browser and in Python against the same reference. What works today and what
does not yet is kept honest in [`yc/truth-today.md`](yc/truth-today.md).

## Team

- **Pastor Jiménez** ([@torpass](https://github.com/torpass)), CEO — physics engine, retargeting, 3D render, hardware catalog (`physics/`, `training/`)
- **Juan Villa** ([@juanevillam](https://github.com/juanevillam)), CTO — data and video server, training, web, infrastructure and security (`data/`, `training/`, `web/`)
- **Ale Hernández** ([@alehernandezt](https://github.com/alehernandezt)), COO — strategy, industrial verticals, customers and the YC application (`docs/`, `yc/`)

## Standards

[`AGENTS.md`](AGENTS.md) is the working record for people and agents: where
the company stands, the map of the repo, and the rules every change follows.
[`CONTRIBUTING.md`](CONTRIBUTING.md) is the git workflow (never on `main`,
small conventional commits, one session log per session, ship with
`scripts/ship.sh`). UI work follows [`docs/design-system.md`](docs/design-system.md)
and the nine audits in [`docs/audit-playbook.md`](docs/audit-playbook.md).

## License

All rights reserved — see [`LICENSE`](LICENSE). The source is public to read;
it is not licensed for reuse or redistribution. Third-party models and code
keep their own licenses.
