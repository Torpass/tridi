---
person: Juan
branch: juan/pipeline
session: 190d4d14-8b8c-42f0-9d64-5a4056dfc887
started: 2026-10-24 08:10
status: in progress
---

# The landing's city, right behind the robot in every shot

## Goal

César's city (`f7a6baa`) looked far away: buildings at 21 m, the street ran along z and the Capture shot (which looks toward −z) looked down the street into the fog, with nothing behind the robot. Also the robot walked toward +x, crossing the street. Have city close behind the robot in every shot (hero, Capture, Gym, Policy, closing), and improve Gym.

## What was done

- `web/src/landing/city.js` rewritten: the street runs along x (the robot walks on its sidewalk). Facades at 6.2 m from the robot (its side) and at 12.4 m (across), without stretching the models (8 m per Kenney unit: one floor ≈ 3.4 m), with fronts facing the street, towers behind and a row that closes each end (x = ±78). Its own 3D floor: slab sidewalks, a real curb and the roadway 14 cm lower, with parking, a one-way arrow and a crosswalk. Props in code, merged by material (≈ 120 draw calls in total): lamp posts with pools of light, trees, parked cars, a bus stop with a lit poster, a café with an awning, tables and chairs, benches, trash bins, a hydrant, pedestrian traffic lights and neon signs (Café, Farmacia, Panadería, Abierto 24 h, Ferretería, Arepera, Librería). Dusk: walls at 20 % of Kenney's colormap and lit windows with an emissive map over the palette's glass swatch.
- `KEEP_CLEAR` in `city.js`: two rectangles where the robot walks and falls and where the cameras fly (shots and transitions, also on phones); nothing taller than the curb there, so nothing covers the robot or goes through the lens.
- `web/src/screens/home.js`: the landing uses only `dressCity` (the `street.js` floor stays for the Simulations sidewalk). Each push draws an orange arrow from where the force comes (it reads `xfrc_applied` of the torso); in Gym a 1.2 m test ring appears on the floor around the robot. Darker text veil (`landing.css`) and also in the hero, because the background is now full.
- `web/src/landing/street.js`: only the header comment (it is no longer the landing's floor).

## What worked

- Checked in the browser, 1440×900 and 375×812: hero (café, pharmacy and the street into the distance), Capture (taxis, Panadería and facades behind the walking robot), Gym (café behind, ring and arrow), Policy, closing and the transitions. No new errors in the console (the only ones are the `/health` of the video server, which is off).

## What did not work

- Kenney's fronts face −z, not +z as the previous comment said: with the old rotation the robot's row showed its back (walls without doors).
- With the colormap at 42 % the walls were still pastel; at 20 % it reads as dusk.

## Decisions

- No moving cars: the lane passes where the Policy cameras and the phone closing camera are (z = −4.4 to −6.4).

- On `main` as `c336a26` ([PR #78](https://github.com/platanus-hack/platanus-hack-26-ve-team-26/pull/78)), and on the `Torpass/tridi` mirror for the deploy. Shipped from a temporary worktree (`juan/landing-city`): `ship.sh` needs a clean tree and ends in `git reset --hard`, and this checkout had uncommitted changes from another session (delivery, `data/`, `training/`) that were not touched.

### Second pass (Juan's request: header, smoothness, simulation, Gym, contrast)

- **Smoothness** (`home.js`): Lenis with `lerp` 0.15 (0.09 glided twice as long and felt heavy); each Gym stop brakes the scroll only once per visit and for at most 1.2 s (before 2.5 s, always); the chapter positions are measured once and on resize, not every frame (reading `offsetTop` every frame forced a layout recalculation after GSAP and the veil wrote styles); the veil writes only when it changes; the landing canvas at `devicePixelRatio` 1.5 at most (44 % fewer pixels than 2 on retina); no point lights in the city (the pools of light are painted). Measured in the browser: 2160×1350 instead of 2880×1800, full scroll-through at 60 fps.
- **Header**: floats away from the edges, always on dark glass, so the text and the button have contrast over the hero.
- **Hero pill without padding**: `.landing p` (padding reset) beat `.state` on specificity; now `.landing .state`.
- **Hero**: eyebrow, second line of the title in orange, the three steps (video → 3D skeleton → robot that practices) and a stronger veil.
- **That it reads as a simulation** (`landing/telemetry.js`, new): a measurement grid on the floor around the robot with a sensor-like pulse, foot contacts, the line between them and the center of mass (`subtree_com` of the world) projected onto the floor; all read from MuJoCo every frame. Viewfinder corners and a simulation readout at the top right (physics 250 Hz, policy 50 Hz, time, contacts). It turns off in Capture (there the robot is a puppet, without physics) and the center of mass does not show in the hero's close-up.
- **Gym**: dark card with a title, what a step is in one line, the real 0-40 M scale and the three stages as a segmented control, figures as chips. The "Stable" stage answers whether more steps help: it passes the whole test; more practice would help for stronger pushes (with 350 N it holds 1.2 of 4, `training/README.md`). The log hides on screens 940 px tall or less.
- **Policy**: same dark card; the text no longer sits over the café.
- **Skeleton** (`skeleton.js`, also used by Simulations and Live): the 11 face points (nose, eyes, ears, mouth) were drawn as a lump; now a head (a 9 cm sphere between the ears, shifted toward the nose) and a neck from the shoulders.
- On `main` as `271ea6e` ([PR #79](https://github.com/platanus-hack/platanus-hack-26-ve-team-26/pull/79)) and on the mirror. Shipped again from a temporary worktree; the squash also took `c9a377f` (`docs(contract)`: replay rows are shown as they were recorded), which another session had committed on `juan/pipeline` just before. It was 2 lines of `docs/contract.md`, already on `main` inside this commit.

## Next

- César: review the city (it is his `city.js`, rewritten).
