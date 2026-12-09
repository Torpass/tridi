---
person: Juan
branch: juan/movimiento-vivo
session: 45c07dd9-7da3-4dcb-89c6-230efa249ae7
started: 2026-10-24 20:19
status: closed
---

# Wordmark, scroll by stops and UI polish

## Goal

- Make the logo text ("tridi") read well in the landing's header and footer.
- Make the landing's desktop scroll not feel long and awkward: with Enter (stop by stop) it felt good, with the wheel or trackpad it did not.

## What was done

- `web/src/style.css` (`.wm`, `.wm-i::after`): weight 800 → 700, tracking -0.06em → -0.015em; square dots of the i's from 0.19em to 0.15em and raised (`top` 0.16em → 0.06em) so they do not touch the stem. Commit `da4979f`.
- `web/src/landing/landing.css` (`.wordmark`, `.wordmark.big`): header at weight 700; footer with tracking -0.075em → -0.03em.

- `web/src/screens/home.js`: `gymGate` becomes `wheelPage` + `wheelStep`. On desktop each wheel or trackpad gesture glides to the next or previous stop (the same ones as Enter and space: Capture, the 4 Gym stages, Policy, Probar); the rest of the burst and the trackpad inertia are ignored. A new gesture is a 200 ms pause, a change of direction or a delta that grows again (1.5x). If a gesture arrives while a Gym stage is holding the scroll, it is queued and advances when it finishes (before, it was lost and you had to swipe twice). Below the last stop the footer scrolls freely. Phones and touch, unchanged. Commit `2c010da`.

- Footer: the big wordmark is now exactly the header's (cube + "tridi"), with logo and spacing in `em` so it scales the same (`landing.css`, `home.js`). Commit `1eaa484`.
- Selects: custom chevron with room on the right (`appearance: none` + SVG), the native one was stuck to the edge (`style.css`). Commit `dfe7187`.
- Live: the "Tu equipo va algo lento" ("Your device is running a bit slow") notice becomes a toast fixed at the top of the screen; it was in the bottom bar and could not be seen. It goes outside `.live-bar` because its `backdrop-filter` traps `position: fixed`. Commit `dfe7187`.

- Lighter Live: the hand model runs every other frame while it tracks a hand (the in-between frames reuse its last answer) and `createLiveCapture` exposes `timing()` (`data/live/src/index.js`, commit `86d8e44`). The Live screen draws the robot at 1.25x with a 1024 px shadow (before 2x and 2048) and restores it on exit; `?debug` adds a line with camera and screen frames/s, and ms for pose, hands and robot (`web/src/screens/live.js`, commit `ad4dfbd`).

- Scrollbar broken after the scroll by stops (reported by Juan once already on `main`): Lenis ignores native scroll while it glides, and with 0.8 s glides dragging the scrollbar did nothing. Now, if during a glide the page is not where Lenis put it, the glide is cancelled and the scrollbar wins (`web/src/screens/home.js`).

## What worked

- I compared variants live in the local preview (24 px and ~110 px). The chosen one reads as "tridi" at both sizes; checked in header and footer.

- Scroll tested in the preview (1024x768) with a real wheel: 0 → 768 (Capture) → 2688 (Gym 1) → … → 6605 (Policy) → 8259 (Probar) → free footer down to 8715; going up, one stop per gesture.

- Footer, Simulations selects and toast checked in the preview.

- Scrollbar: tested at 1280x800 with native scroll during a wheel glide and an Enter glide: it gets where you drag it; the wheel keeps going stop by stop afterward.

## What did not work

- The previous version: with weight 800 and such tight tracking, the dotless ı's stuck to the d, and the big square dot glued to the stem made each i read as an l.
- Testing the scroll with synthetic `wheel` events with the browser panel hidden: rAF pauses and Lenis does not animate, so it looked like it did not move. With the panel visible and a real wheel it works.
- Uppercase ("TRIDI") reads well but loses the brand's joint-dots; discarded.

- Measuring Live's slowness from the preview: with the window in the background the browser pauses the video and rAF, so there are no reliable numbers. It has to be measured on the Mac with the tab in front.

- Measuring the before/after of the optimization in the preview: same limitation (window in the background, 0-1 fps). `web/` build OK, no console errors; the real gain is still to be measured on the Mac.

- Scroll by stops with the wheel: Juan found it too fast (each gesture jumped a whole section). Reverted to the original free scroll with the Gym hold (`gymGate`); the scrollbar fix goes too, since it was only needed because of those long glides. Enter and space still go stop by stop.

- "Subir videos no está disponible" ("Uploading videos is not available") with the server up: `data/serve.sh` ran from an old copy of the repo (`~/Code/platanus-hack-26-ve-team-26`, at `114b22e`), whose `serve.sh` does not publish to the gist; the web kept reading the previous tunnel. The new URL was published by hand with `gh gist edit` and the web found it. Also, reading the gist now uses `cache: 'no-store'` and skips a URL already known to be dead (`data/live/src/api.js`): before, the browser could hold on to the old one for up to ~2 min.

- "Error" when training in Simulations with the server up: no `POST /train` reached the server. The page was opened before restarting `serve.sh` and still had the old tunnel URL. Now, on a network error, training looks for the server again (gist) and retries once (`web/src/training.js`); tested locally with a mocked `fetch` (dead URL → gist → live server). The server itself trains fine: a `curl` test accidentally queued a training of `clip_2026-10-24_prueba1_01`, which was cancelled with `DELETE /train/…` after the retargeting.

- The hero robot uses the final policy, `g1-stand` (60 M steps): `data-mode="stand"` loads `FINAL_LEVEL`, and it goes back to it when returning from the Gym.
- Landing keys: space pushes the robot wherever it stands alone (hero, Gym, Policy); the Gym now has its "Empújalo [espacio]" ("Push it [space]") button and its automatic pushes count from a manual one. Enter is the only one that changes section. Build OK and no console errors; the keys could not be tested in the preview (window closed, no animation).

- The hero robot fell much more than the Gym one with the same policy (`g1-stand`) and the same force (250 N). Measured in the page's simulation (Node, `physics/`), pushes at 2, 4 and 6 s in random directions, 30 trials: with 250 N it withstands the first one 43 % of the time and all three 10 %; with 150 N, 93 % and 90 %. In `training/env.py` (40 trials): 250 N 65 % / 32 %, 150 N 100 % / 98 %. Also, the hero allowed pushing as soon as it stood up and with no pause between pushes (with 0.3 s between two, 21 %). Now the hero pushes with 150 N, waits 2 s standing and 2 s between pushes (an early push is queued), commit `4f7a4eb`; `view.push(angle, newtons)` in `physics/` (commit `6f97dcd`, tell Pastor). The Gym stays at 250 N.
- Heads up for the pitch: `check-policy` passes with 250 N from the front, back and sides at 4 s, but in random directions (diagonals) the policy holds up quite a bit less.

- Simulations: "Empujar" ("Push") stopped the clip, stood the robot up and pushed it with 250 N at the same instant (clock at 0), the worst case for the policy: it fell where the hero one holds up. The hero rule moves to `web/src/push.js` (150 N, 2 s standing, 2 s between pushes, an early push is queued) and `robot-pane.js` uses it too. Tested with a simulated clock in Node; build OK; not tested in the browser.

## Decisions

- Hero force: 150 N (decided by Juan among 150, 175, 200 and 250 N with the numbers above). The page says "Empujón de 150 N" ("150 N push") in the hero and 250 N in the Gym.

- The brand idea stays (square i-dots in the signal color, like joints); only the proportions are adjusted.

- Wheel by stops only on desktop (width ≥ 860 px); on phone there are already arrows and the Gym is one screen tall.

- Five fingers: tracking already reads the 21 points of each hand (MediaPipe); the limit is the robot's hand, Unitree's Dex3, which has three fingers (thumb, index and middle; the middle finger follows the middle, ring and pinky together, `physics/src/fingers.js`). Five fingers needs a different hand in the model (e.g. the five-finger Inspire RH56 that Unitree offers for the G1): that is `physics/` work (Pastor).

## Next

- Run `data/serve.sh` from `~/Code/platanus-hack/platanus-hack-26-ve-team-26` (or update the old copy), or the gist does not get updated.

- Tell César: both changes are in `web/`, his folder (the logo is already on `main`, PR #134).
- Test the scroll with a real Mac trackpad (long inertia) and adjust `WHEEL_GAP_MS` / `WHEEL_GROW` if it skips stops or feels slow.
- Measure Live on the Mac with `?debug` (tab in front, camera on): if the screen stays under 30 fps, the next step is to drop the camera to 30 fps or move MediaPipe to a Web Worker.
- Context for the slowness: per frame, the main thread runs the pose (~11 ms on an M2), the hand model (~11 ms) and the robot (physics + render with shadows at 2x). With the camera at 60 fps that saturates the thread and the robot moves in jumps. Options: hands every other frame, camera at 30 fps, robot render at 1.5x without shadows, or MediaPipe in a Web Worker. Measure first with the tab in front.
- Ship when Juan asks for it.
