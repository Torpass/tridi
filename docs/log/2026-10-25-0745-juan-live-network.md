---
person: Juan
branch: juan/red-en-vivo
session: c710b8bb-10e9-4db0-bb92-5b31bc116514
started: 2026-10-25 07:45
status: open
---

# The policy network, in 3D while it trains

## Goal

A training run takes ~30 min on the Mac, and the Train box only showed steps and a bar. For the demo: watch the policy's neural network while it trains, the real one, in 3D.

## What was done

- `training/netlive.py` (new): every 2 s, `training.ppo` runs the current actor on a robot's last 16 observations and writes `training/runs/<run>/net.json`: activations of the 667 neurons (190 → 256 → 128 → 64 → 29), the 500 strongest connections per layer, how much each layer changed, the exploration, and the curve of reward and of seconds without falling. If something fails there, it warns once and training continues.
- `training/ppo.py`: 4 lines that call it after each update.
- `data/server.py`: `GET /train/{id}/net`, with gzip (83 KB → 24 KB through the tunnel).
- `web/src/netview.js` (new): three.js. Each sphere is a real neuron, colored by what it did (lime positive, blue negative); the lines are the strongest connections and glow with weight × activity; sparks run along the ones that carry the most signal. The camera sways, you can rotate it, and there is full screen. On top: step, curves and weight change.
- `web/src/training.js`: the Train box mounts the view in the practice stage; without WebGL it stays as before.
- `docs/contract.md`: the endpoint and its JSON.

## What worked

- End-to-end test with a separate local server (port 8011, 600 k steps, temporary folder): the box shows the live network, and the reward goes up on the curve.
- `data.check_training`: all good. `npm run build` of `web/` with no errors.

## What did not and why

- The training run already going on the Mac (started 23:16, `clip_2026-10-24_camara_03`) started with the old `ppo.py`: it does not write `net.json`. Only new training runs show it. The server was not touched or restarted.

## Next

- Restart `data/serve.sh` on the Mac so it serves `GET /train/{id}/net` (after the current training run finishes).
- Ship to `main` so the deployed web shows it.

## Server restart without waiting for the gist

- When restarting `data/serve.sh`, the web took ~60 s to see the server (not even a hard refresh helped): each restart created a tunnel with a new URL, and the GitHub API serves the gist with `cache-control: max-age=60` (the raw one up to 5 min). The cache is at GitHub, not in the browser.
- First attempt: always copy the `?api=` link. Discarded: the demo has to work with the normal URL.
- `data/serve.sh`: the tunnel outlives the script (its own process group + `nohup`, pid and URL in `data/server_data/tunnel-<port>.*`). Ctrl+C stops only the server; the next run reuses the same tunnel, so the URL does not change and the gist is already correct. `data/serve.sh stop` shuts down the tunnel and writes `null`. It also publishes only when the local `/health` responds.
- `data/live/src/api.js`: `findApiUrl` first tries the local development server (`127.0.0.1:8000`, only with `npm run dev`).
- Tested on port 8011 without the gist: it starts, Ctrl+C, restarts in 3 s with the same URL, and the public `/health` responds; `stop` shuts down the tunnel.
- The two running training runs were killed (`clip_2026-10-24_camara_03` and `clip_2026-10-25_camara_01`), at Juan's request.
- Another session shipped the branch in the meantime, and the new `serve.sh` and the README were left out of the squash: they go in this commit.
- For the demo: the `serve.sh` that was running is the old one; restart it once with the new one (that restart does change the URL: wait ~1 min), and from then on restarts are instant.

## The box did not show up on tridi-alpha

- Cause: the deployed web is `main`, and this branch had not been shipped. The Mac server (restarted 08:04 on this branch) was already serving the network: the 08:06 training run writes `net.json` and `GET /train/{id}/net` returns 200.
- The box only lives in the tab that started the training; reloading loses it. New route `#/red/<train id>` (`web/src/screens/net.js`): the network of any training run on a big screen, linked from the box ("Ver la red en pantalla grande ↗", "See the network full screen ↗"). Tested with a separate local server.
- The orphan training run from 23:16 (`clip_2026-10-24_camara_03`) is still running: the server restart did not stop it, and it takes CPU from the 08:06 one.

## Cancel from the web, and training runs that survive a restart

- Request: cancel a training run from the web (so it does not keep spending CPU), and keep the long training run for the demo video going no matter what, even if the server restarts or the code is iterated on.
- `data/server.py`: each training run saves `train/<id>/state.json` (status, stage, pid). On startup, the server loads those states: it re-queues the ones that were waiting, and it adopts the one that was running if its process is still alive (ppo runs in its own session and outlives the server): it follows its progress and builds the dataset and delivery when it finishes. If it finished while the server was off, it builds the delivery when it comes back; if it died, it stays `failed` and the clip can be trained again. `DELETE` also stops an adopted process and deletes its state.
- Web: a "Cancelar el entrenamiento" ("Cancel training") button in the Train box (goes back to "Entrenar al robot", "Train the robot") and in `#/red/<id>`, which now also shows the progress, the error, or the link to the delivery. That link works even if the page is reloaded or the server restarts.
- Tested with a separate server (port 8011): train → kill the server (ppo keeps going) → restart (it picks it up again: `running`, steps going up, network 200) → cancel from `#/red` (ppo dies, 404). Finish with the server off → when it comes back, `done` with the delivery. Cancel from the box: it goes back to idle and the server returns 404. `data.check_training`: all good.
- Auto-cancelling training runs that nobody is watching was not done: it would clash with the one for the demo video, which has to keep going on its own.
- The real server (`serve.sh` + tunnel) was found off at ~08:20; this session did not stop it. It has to be started with this code before launching the demo training run.

## The Simulations controls go back to their height

- The Train box with the network (440 px) made the right column taller; the grid row stretched and `.sims-main` split that height between the scene and the controls: Playback and Conditions moved down ~320 px and you had to scroll.
- `align-items: start` on `.sims-grid` and `align-content: start` on `.sims-main`: the controls sit 14 px from the scene, as before (measured with a 1600 px column: 323 px without the fix, 14 with it). In that column the network is 260 px tall and has no curves; "Ver la red en pantalla grande" ("See the network full screen") opens the full view.
