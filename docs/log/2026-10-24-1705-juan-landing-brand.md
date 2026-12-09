---
person: Juan
branch: juan/movimiento-vivo
session: 9e1e141f-dfbf-4a82-b38f-319ed897e6e3
started: 2026-10-24 17:05
status: in progress
---

# Landing: space bar that advances, less text, new brand and design system

## Goal

Make the space bar advance the landing, make "Probar en vivo" ("Try it live") lead to the ways of trying it, less text in the Gym and the closing, and a brand (logo + wordmark) and design system that stand out more for humanoid teams. Desktop only for now; mobile comes later.

## What was done

- `web/src/screens/home.js`: space in the hero pushes the robot; further down it goes to the next stop (each Gym stage: 0, 10 M, 40 M, 60 M steps; then Policy and the closing). At the end, the browser scrolls normally.
- The header's "Probar en vivo" no longer opens the camera: it scrolls down to `#probar` ("Los robots ya tienen cuerpo..." / "Robots already have a body...") with the four cards right below the manifesto.
- Gym: removed the intro text, the steps explanation, the repeated verdict and the log chart. What is left: the step count, axis, one sentence per stage, two figures and the live status.
- Closing: removed the "la IA aprendió a hablar..." ("AI learned to talk...") sentence, the terrain chips, the card labels and details; the footer on one line. The cards go before the milestones.
- `web/src/brand.js` (new): logo = a cube seen from above (three faces in three shades of lime, the "3D") whose inner edges are a person with arms up, with the chest as a square joint. Wordmark "tridi" in 800 weight with the dots of the i's as lime square joints. Same favicon (`web/index.html`).
- Design system (`web/src/style.css`): cool graphite `#08090b`, lime signal `#c8ff2e` (was orange `#ff4f1a`), straight edges `--r-1` 2 px and `--r-2` 4 px (goodbye pills), 4 px spacing scale `--s-1`..`--s-9`, square keypoints. `landing.css` and `delivery.css` use the tokens; the 3D colors (arrow, ring, telemetry, skeleton, video overlay, flag) move to lime.

## What worked

- Tested in the browser at 1440x900: space goes through Gym 0 → 10 M → 40 M → 60 M → Policy → closing; in the hero it adds pushes; the header button lands with `#probar` 112 px from the edge. `vite build` passes.

## What did not work

- The first logo version (a cube seen from below with legs) read as a joystick; the "Y" pose on the top face reads as a person.

## Decisions

- Lime instead of orange: it cuts through the film's warm street and it is the "live" color in robotics tools. It touches `web/` (César's area): tell him.
- `project-logo.png` (submission file) was not touched: it still needs to be regenerated with the new logo if the team approves it.

## Second pass: simpler background and mobile

- Background of the app screens (`web/src/dots/stage.js`, `style.css`): 600 → 220 dots, gray at 55 %, no push or color change with the cursor; the glow that followed the cursor becomes a fixed, faint lime gradient at the top.
- Landing on mobile (`landing.css`, `max-width: 860px` block, and `home.js`): it is not the squeezed desktop. Per screen, a short title and one thing: hero = title + "Empújalo" ("Push it"); Capture = video and skeleton as two tiles on top + "Del video al robot" ("From video to robot"); Gym = step count, chips for the 4 stages and one sentence; Policy = "Cabe en un correo" ("Fits in an email") + 4 tiles 2x2; closing = manifesto + rows with icon and arrow + one-line milestones; footer without a paragraph. Short titles with `.only-narrow`, long copy with `.only-wide`.
- Tested at 375x812: no horizontal scroll, the header button ("Probar" / "Try") lands on the rows. Desktop unchanged (no `.only-narrow` visible). `vite build` passes.

## Third pass: mobile with more context, and the other screens

- Mobile landing: the cut left too little context. One line per section comes back (hero, Capture, Gym, Policy, closing), the 3 hero steps as short chips, the video and skeleton labels, the Gym figures and the milestones with their proof. The "Probar" rows get a subtitle.
- Policy: "cabe en un correo" ("fits in an email") was not understood. Now "Te llevas el cerebro entrenado del robot" ("You take the robot's trained brain with you") + "Una red neuronal pequeña (la política) que mueve al robot sola. Corre en tu navegador." ("A small neural network (the policy) that moves the robot on its own. It runs in your browser."), also on desktop.
- `.only-wide` / `.only-narrow` move to `style.css` (global, 860 px) to use them on every screen.
- App screens on mobile (`style.css`, 720 px block): header on one line (arrow + title), button bar stuck to the bottom in Live, 16:9 example and buttons in a grid in Upload; in Simulations the clips in a horizontal carousel right below the scene and the physics sliders folded under "Ajustar la física" ("Tune the physics") (`<details>`, open on desktop); notes with a short version (`stage.js`). Delivery (`delivery.css`, 640 px): status in 3 lines, without long notes or format specs or the code example, files in one row with their button.
- Tested at 375x812 on the 5 screens, no horizontal scroll; desktop checked on the landing and Simulations. `vite build` passes.

## Next

- Check `#/camara` (the phone one) and the Upload states with the server on (uploading, processing, ready) on mobile.
- Export the new logo to `project-logo.png` (1000x1000) if it is approved.
- The other screens (`upload`, `live`, `simulations`) inherit tokens but were not reviewed one by one.
