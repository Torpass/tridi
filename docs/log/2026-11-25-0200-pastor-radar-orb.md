---
person: Pastor
branch: pastor/hardware-catalog-and-lab4
session: manual
started: 2026-11-25 02:00
status: closed
---

# Technical radar: evaluation and fork of orbefab/orbe

## Goal

Evaluate whether the open-source circuit and microcontroller simulator `orbefab/orbe` competes with or complements Tridi, document it in the repo's technical radar and keep a fork on the personal GitHub account (`Torpass`).

## What was done

- Audited the `orbefab/orbe` repository (`v0.3.0`, pure Rust, `MIT OR Apache-2.0`, instruction-by-instruction emulation of `ATmega328P` and `ESP32-S3`, DC/transient electrical solver, WASM build and a catalog of ~96 parts) and compared it against `physics/src/assembler.js` and `physics/components/catalog.json`.
- Created the fork on Pastor's personal account: `https://github.com/Torpass/orbe`.
- Created [`docs/radar-herramientas.md`](../radar-herramientas.md) with the technical analysis, differences from Tridi's Vertical 2, current limitations (`L298N`, `HC-SR04`, TT motors still missing in `v0.3.0`) and a path for gradual adoption.
- Registered the new active document in [`docs/README.md`](../README.md).

## What worked

- Fork created and verified via `gh repo fork orbefab/orbe --clone=false` under the active `Torpass` account.
- Documentation integrated following the 2-layer standard in `docs/`.

## What did not work

- No issues.

## Decisions

- **Classification:** `orbefab/orbe` is a direct complement to Vertical 2 (electronics + `.hex` execution), not a competitor to MuJoCo/RL, Humanoids or P&ID/PLC Plants.
- **Priority:** Keep it on the radar without pulling focus from the current `P-1` (P&ID image recognition / VLM) or the validation with ZAKA (`A-1`). In the short term, only consider CLI smoke tests on the `.ino` files from `training/export_mcu.py` and a possible community contact (`J-1`).

## Next

- Confirm whether to run `scripts/ship.sh` for the branch or batch it with the next `P-1` block.
