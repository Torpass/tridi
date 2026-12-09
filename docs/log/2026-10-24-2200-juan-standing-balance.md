---
person: Juan
branch: juan/camara-telefono
session: ed253965-bbbd-4468-a3ca-c76cf89ee36e
started: 2026-10-24 22:00
status: closed
---

# Why the standing balance looks worse than before

## Goal

Juan noticed that the web's standing robot holds up less than an earlier version and did not know why.

## What was done

- Cause: `6b9bb38` changed `g1-stand` from v2 (40 M) to `stand-v7d` (60 M in total), the still posture. Measured with `training.evaluate`, out of 4 pushes of 250 N:

  | Policy | Pushes | Turning while still | Steps/s |
  | --- | --- | --- | --- |
  | v2 (40 M, no longer in `policies/`) | 4.0 | 55°/s | 3.9 |
  | `g1-stand` (`stand-v7d`) | 3.6 | 1.6°/s | 0.2 |
  | `g1-stand-quiet` (`stand-v7b`) | 3.0 | 0.9°/s | 0.3 |

- `web/src/policies.js`: `g1-stand` said "40 millones de pasos" ("40 million steps") and now says "60 millones de pasos" ("60 million steps"). It goes after `g1-stand-quiet` (48 M) so the staircase stays in order.
- `web/src/screens/home.js`: removed `data-level="g1-stand-quiet"` from Policy and the closing. Nobody read it (`modeAt()` only looks at `data-mode`), so the landing already used `g1-stand`. Checked in the browser: it loads `g1-stand.onnx`.
- `training/README.md`: the table of today's policy said that `g1-stand` is v2 and that it holds 4 of 4.

## Decisions

- `stand-v7d` stays as `g1-stand`: it withstands more pushes than `g1-stand-quiet` and looks just as still. v2 withstood all the pushes, but it pivoted and stomped.

## Next

- Old claims remain on the landing (César's folder): the Gym shows `g1-stand` with 40 M steps and "4 de 4" ("4 of 4"); Policy says "La de pie aguanta 4 de 4 empujones de 250 N" ("The standing one withstands 4 of 4 pushes of 250 N"); the hero proof says "4 de 4 empujones" ("4 of 4 pushes"); the notice on falling says "1 de cada 15" ("1 in 15"), and with v7d it is roughly 1 in 4. Also the pitch's "what is true today" table.
