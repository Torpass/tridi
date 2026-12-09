---
person: Juan
branch: juan/camara-telefono
session: 72ad45c0-d9d4-5b5b-84ca-00072bf307e0
started: 2026-10-24 18:14
status: in progress (continues in a local session)
---

# The phone as the Live camera

## Goal

At the demo, film someone standing without moving the Mac: the Mac shows a QR code, the iPhone scans it, opens a page that asks for its camera and sends the poses to the Mac's session; from then on everything stays the same (the robot copies with `mimic`, Record saves the same `PoseClip`). Optional: the webcam stays the normal path and must not break.

## What was done

Five commits on `juan/camara-telefono` (not shipped: the test with a real iPhone is missing, see "Next").

- **Contract** (`b57ddc9`, `docs/contract.md`, section "The phone as a camera"): `POST /live` → `{ session_id, ttl_s }`; `POST /live/{id}/poses` with the phone's batch (`width`, `height`, `frames[]` with `t`, `world` 33×3 and `image` 33×3; a frame without a body is just `{ t }`); `GET /live/{id}/poses?since=&wait=` with *long polling*; `DELETE /live/{id}`. Each number with its reason (8-letter id from a 31-letter alphabet, 180 s expiration, 150 frames kept, batches of 100 ms and 64 KB, `wait` up to 2 s, 20 sessions, 5 s to consider the phone lost).
- **Server** (`4992c23`): `data/relay.py`, an `APIRouter` that `data/server.py` mounts (and whose `sweep` the janitor runs). Sessions in memory with one `asyncio.Event` per session: the `GET` waits up to `wait` ms for a batch to arrive or the session to end (a single event loop, so no batch slips in between the check and the wait). It validates the shape of each batch and forwards only the contract keys. `data/check_relay.py` tests it without the video models, with `httpx.ASGITransport` in a single loop like uvicorn (the *long poll* wake-up is really tested): 32 checks, they pass.
- **JS client** (`62fb00f`, `c7283f3`, `data/live/src/relay.js`): `createPhoneSender` (the phone: it accumulates what `onPose` gives and sends it every 100 ms; if the network fails, the frames wait for the next attempt, up to 30) and `createPhoneCapture` (the Mac: *long poll* with `since`, and **the same interface as `createLiveCapture`**: `startRecording`, `stopRecording`, `isRecording`, `fps`, `stop`, plus `source`, `size()` and `onStatus`), so the screen, `mimic` and `buildPoseClip` do not know which camera the frames come from. `createLiveCapture` accepts `facingMode` ('environment' for the rear camera) and warns in Spanish when the page is not HTTPS (there is no `navigator.mediaDevices`). `scripts/check-relay.mjs` runs both halves against the real server.
- **Web** (`3094a21`, César's folder, tell him): new screen `web/src/screens/phone.js` at `#/camara/<sesión>` (rear camera, `lite` model, skeleton on top, large status readable at arm's length, frames per second, Wake Lock so the screen does not turn off, "Terminar" ("End"), and it stops on its own if the Mac has not polled for 30 s); in `screens/live.js` the secondary button "Usar el teléfono como cámara" ("Use the phone as the camera"), the QR code in the camera panel (`uqr` 0.1.3, 5 KB), the texts for the phone and the way back to the webcam; `style.css`; `router.js`. The QR URL is `<web>/?api=<túnel>#/camara/<id>`: the `?api=` goes before the hash so `resolveApiUrl` reads it as is; on `localhost` the QR points to the deploy (the phone cannot reach a development server and the camera requires HTTPS).
- **Docs**: `data/README.md`, `data/live/README.md` (usage, states, latency, HTTPS, test), Juan's section in `docs/status.md`, W12.6 in `web/TAREAS.md`.

## What worked

- `python -m data.check_relay`: passes (session, validations, 413, `wait` waiting, wake-up in 204 ms when the batch arrives, 150 frames kept, `wait` cap, `DELETE` wakes the `GET`, expiration, 503 on session 21).
- `npm run check-relay` in `data/live` against real uvicorn: the fake phone sends the synthetic walk for 4 s at 30 fps, the fake Mac replays 120 of 120 frames (the lost ones arrive as `null`), the `PoseClip` comes out with 117 frames, `valid_ratio` 0.983 and **1.20 m/s (expected 1.2)**; when the phone goes silent, the Mac says `lost` after 5 s; `stop()` ends the session on the server.
- `vite build` passes. The Mac screen in headless Chromium (Playwright, compiled web served on the container IP, server on the same IP): the button opens the session, the QR code **is read with jsQR** and decodes to the correct URL, when frames arrive the QR code goes away, the status says "¡Conectado!" ("Connected!"), recording runs, and when the session is closed from the other side the Mac says "El teléfono cerró la sesión" ("The phone closed the session"), saves the clip ("Movimiento guardado: 12 s, 100 %" / "Motion saved: 12 s, 100 %") and returns to the webcam state. Without a server, the button just says why and "Encender la cámara" ("Turn on the camera") stays enabled.

## What did not work

- `data/server.py` **is not stdlib** as the request said: it is FastAPI + uvicorn. Better: the *long polling* came out with `asyncio.Event`, without threads or WebSockets.
- The phone page could not be fully tested in this sandbox: the container proxy blocks the browser's downloads (WASM from jsDelivr and Google's model: `ERR_TUNNEL_CONNECTION_FAILED`), and the web served over http on a network IP is not a secure context, so there is no `navigator.mediaDevices` (hence the new HTTPS warning). A last run was tried serving the WASM from `node_modules`, the `lite` model downloaded with curl, the video `web/public/media/caminar.mp4` as a fake camera and the origin marked as secure; its result stays in the local session's log if it is repeated (`scratchpad/pwtest/smoke.cjs` is not in the repo).
- Not tested: real iPhone, Safari, the Cloudflare tunnel and the real person-to-robot latency (the expected one, 150 to 300 ms, is written down; it still needs to be measured).

## Decisions

- **The One Euro filter runs only once, on the phone.** The Mac replays the frames as they are; filtering twice would only add delay.
- **Playback on schedule on the Mac.** Batches arrive ~3 frames at a time every 100 ms; playing them on arrival would move the robot in 10 Hz jumps. `createPhoneCapture` plays each frame at its phone `t` plus the largest delay seen in the last 2 s (+20 ms): 30 fps in exchange for ~100 ms more latency.
- **The server does not store anything from the relay** (neither video nor poses): only the last 5 s of frames per session, in memory. Consistent with "only PoseClips are stored".
- **Push also turns off the phone camera** (it closes the session): same behavior as the webcam. You have to scan again; it is rare in Live (Push lives in Simulations).
- **Recording starts with the phone's first frame**, not when the QR code is shown, so the 30 s are of motion.
- **If the phone is lost** (5 s without frames) or closes the session: the Mac saves what was recorded, says so in a note that is not overwritten every second and, if the webcam was on before switching to the phone, turns it back on.
- **The pitch's "what is true today" table was not touched**: only once it works with a real iPhone.

- **The push from the cloud session failed** (`403`, also through the GitHub API: Claude's GitHub app is not installed in the `platanus-hack` organization, and writing to the repo needs it). The 6 commits left the session as a patch (`git format-patch`), to be applied locally with `git am`. For a cloud session to be able to push, an owner of the organization installs the app from https://claude.ai/connect-github.
- The last Playwright run with the http origin marked as secure did not change anything: headless Chromium still had no `mediaDevices` and the phone page showed the new HTTPS warning (at least that path got tested). The Mac side passed entirely again.

## Next

- **Juan, locally:** create the branch from `main` and apply the patch: `git switch -c juan/camara-telefono origin/main && git am juan-camara-telefono.patch` (it comes from the cloud session; if pushing already worked, `git fetch origin juan/camara-telefono && git switch juan/camara-telefono`). Then `cd web && npm install` (adds `uqr`). Test end to end: `data/serve.sh`, open the link with `?api=`, Live → "Usar el teléfono como cámara" → scan with the iPhone (the phone page has to be the HTTPS deploy, so **the `#/camara` screen exists in production only after the ship**: to test before the ship, ship or point `PHONE_WEB` in `live.js` to a preview). Measure the person → robot latency and write it down in `data/live/README.md`. Then `scripts/ship.sh "feat: the phone as the live camera"`, update the camera row in the pitch table, and tell César (W12.6, his folder) and Pastor (nothing new in `physics/`: `mimic` receives the same thing).
- If Safari on iPhone asks for a gesture for `video.play()`: there is already a button ("Usar la cámara" / "Use the camera"), so it should be enough; if not, move `createLiveCapture` inside the same click (it already is).
- Idea for later: `sendBeacon` on the phone's `pagehide` if `fetch keepalive` does not manage to go out on Safari (today the Mac notices anyway after 5 s).
