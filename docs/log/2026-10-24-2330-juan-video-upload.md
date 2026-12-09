---
person: Juan
branch: juan/movimiento-vivo
session: fadb4492-a99c-43c8-a07a-3424eb9e6e85
started: 2026-10-24 23:30
status: closed
---

# Video upload, turned on again

## Goal

Make the "Sube un video de una persona" ("Upload a video of a person") card stop saying "Próximamente" ("Coming soon") and work with the video server.

## What was done

- `web/src/router.js`: the `#/subir` route comes back.
- `web/src/screens/home.js`: the card is a link ("Elegir un video →" / "Choose a video →").
- `web/src/screens/upload.js`: the links to `#/simulaciones` (deleted screen) go to Live, the delivery and the home page.
- `web/src/screens/live.js`: "Usar el teléfono" ("Use the phone") looks for the server again if it was not there when the page opened (before, it looked only once, on load).
- `data/live/src/api.js`: an `?api=` that no longer answers (tunnel from an old `serve.sh`) stops winning: it moves on to the saved URL and the gist.
- Note in the [decision](../decisiones/2026-10-24-web-solo-en-vivo-y-entrega.md).

## What worked

- `npm run build` passes. `#/subir` loads in the browser; without a server it shows "Subir videos no está disponible ahora" ("Uploading videos is not available right now") with Retry, camera and delivery.

- The new lookup, tested on tridi-alpha with a dead `?api=` and a dead saved URL: it finds the gist's tunnel and `/health` answers.
- On tridi-alpha, "Usar el teléfono" shows the QR code with the server on.

## What did not work

- The web did not find the server Pastor was running: the gist it reads (`78eb7f16…`, Juan's) was at `null`. Only its owner can write it, so someone else's `serve.sh` does not update it.

- The old server was still running from another copy of the repo (`~/Code/platanus-hack-26-ve-team-26`, without the gist): it took port 8000 and the gist stayed at `null`.
- Testing the phone on `localhost:5176` does not work: the server only accepts CORS from `localhost:5173` and `5174`.

## Decisions

- The button was turned off in the code, not because of the server: it is turned on in the code and the server decides whether the screen allows uploading.

## Next

- For the demo: have Juan run `data/serve.sh` (the gist updates itself), or open the web with the `?api=` that Pastor's `serve.sh` prints.
