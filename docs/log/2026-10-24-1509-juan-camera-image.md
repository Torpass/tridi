---
person: Juan
branch: juan/camara-telefono
session: df7aea61-7e34-4d3a-a1b7-8fe84de6e50f
started: 2026-10-24 15:09
status: in progress
---

# The phone image in Live, and the web without ?api=

## Goal

The Mac should show what the phone sees, with the skeleton drawn on top, just like with the webcam: that way you understand what is going on.

## What was done

- Brought the 6 commits from the cloud session to local (`juan-camara-telefono.bundle`), pushed them and shipped them (#92).
- Tested with the real iPhone through the tunnel: it works quite well, but on the Mac you only saw the skeleton on an empty background.
- **Contract:** each frame can carry `jpeg` (the camera image, base64). Batch up to 256 KB; the server keeps the image only in the last 30 frames.
- **`data/`:** `createImageGrabber` on the phone (15 fps, 480 px on the long side, JPEG at 60 %, ~20 KB); `createPhoneSender` sends it in the frame of its pose and retries without old images; `createPhoneCapture` fires `onImage` right before the `onPose` of the same frame.
- **`web/` (César's folder, tell him):** Live puts the image in the camera panel, under the skeleton, not mirrored (the rear camera films someone else).

- **The web finds the server on its own** (Juan's request: the web URL must not change). `data/serve.sh` writes the quick tunnel URL to a secret gist of Juan's ([78eb7f16…](https://gist.github.com/juanevillam/78eb7f16b9c2d8d21a9abfe6607a98da)) on start and `null` on stop; `findApiUrl` in `data/live/src/api.js` looks for `?api=`, then the last saved URL if it responds, then the gist (GitHub API, and the raw file if the API is exhausted). `web/src/api.js` uses it; the messages no longer ask for the link with `?api=`.

## What worked and what did not

- `check_relay.py` (35 checks) and `check-relay.mjs` with real-size images through the server: 58 of 58 images, in order. `vite build` passes.
- In the browser, with a fake phone through a tunnel: the image shows and the skeleton lands right on the points drawn in it.
- Gist: the GitHub API reflects a change in ~15 s; the raw file took more than 30 s (cache of up to 5 min, `?t=` does not skip it). That is why the API goes first.
- Tested the real `serve.sh` on another port: it published the URL; the web on `localhost` without `?api=` and with an old saved URL found the new one and opened the phone session. Ctrl+C left the gist at `null`.
- Not tested yet with the real iPhone: still need to measure whether 300 KB/s through the tunnel adds lag.

## Decisions

- JPEG inside the frames and not WebRTC: it goes through the same tunnel that already works, without NAT or STUN (event wifi often blocks P2P), and the image stays attached to its pose, so they never drift apart.

- Gist and not a named tunnel: we do not have a domain on Cloudflare. Risk: 60 reads per hour per IP to the API without a token; mitigated by reading the gist only when the saved URL does not respond, plus the raw file as a fallback.

## Next

- Ship, restart `data/serve.sh` (the old server does not accept `jpeg` or publish to the gist) and test with the iPhone opening the normal web.
- If it is slow, drop to 10 fps or 360 px (`IMAGE_FPS`, `IMAGE_LONG_SIDE` in `data/live/src/relay.js`).
- Tell César about the change in `web/src/screens/live.js` and `style.css`.
