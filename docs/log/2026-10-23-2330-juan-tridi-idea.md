---
person: Juan
branch: juan/workflow
session: 3c1c46ec-0668-47fa-87ad-fca493716c81
started: 2026-10-23 23:30
status: in progress
---

# Tridi idea, roles and contract

## Goal

Turn the notebook sketch (capture → simulation → train model → robot) into a written idea, with stack, roles and the data format that connects the 4 of us.

## What was done

- Decision on the idea and the stack: [`../decisiones/2026-10-23-idea-tridi.md`](../decisiones/2026-10-23-idea-tridi.md).
- Draft contract: `PoseClip`, `RobotMotion`, `Policy` and preloaded clips ([`../contract.md`](../contract.md)).
- Roles and folders in `status.md` and in the table in `AGENTS.md`.
- Two open questions: who trains the policy and which robot.
- Platanus marked commit `4e5b8ac` as "Submission Invalid" on Discord: `platanus-hack-project.jsonc` and `project-description.md` still had the template. They were filled in with Tridi and `scripts/check-submission.sh` was added, which `ship.sh` runs before merging.

## What worked

- `check-submission.sh` tested with the template files (it fails with the same errors as the bot) and with the filled-in ones (it passes).

## What did not work

- The first version of the check used `\s` in `sed -E`, which does not exist in macOS sed: it did not detect `<FILL THIS>`. It now uses `[[:space:]]`.

## Decisions

- What gets trained is a small neural policy (imitation + PPO), not an LLM: a text LLM does not learn motor control and the technical jury would notice.
- MuJoCo for physics (Python for training, WASM on the web) and our own render in three.js.
- Training on Macs (PyTorch MPS); the deployed web runs already-trained policies in ONNX.
- `deploy-url` points to the repo until the web deploy exists (the bot requires a valid URL). It must be changed as soon as there is a deploy.
- Subject: automatic (the largest and most central, tracked with ByteTrack) and a click to change it.

## Next

- All 4: review the contract and accept it or change it.
- Decide who trains and which robot.
- Juan: first `PoseClip` from an `.mp4` with several people (YOLO pose + ByteTrack + MediaPipe on the crop).
