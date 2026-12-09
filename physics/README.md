# physics/

Tridi's robot in a real physics engine: the **Unitree G1** (29 joints, 33,3 kg) simulated with **MuJoCo** compiled to WebAssembly, and drawn with **three.js**. Everything runs in the browser of whoever opens the page; there is no physics server.

Today the G1 does two things: it holds itself standing with its motors and falls if you push it (it does not have a policy that balances it yet; it will learn that in `training/`), and it **copies your movement from the camera** (retargeting, below).

## How to run it

```bash
cd physics
npm install
npm run dev      # http://localhost:5173: the G1 standing, with "Camera", "Push" and "Reset"
npm run check    # in Node: the physics, the retargeting (synthetic poses and the real walking clip) and the trained policy from training/
npm run build    # static dist/, ready to deploy
```

## For the web (César): `createSimView`

```js
import { createSimView } from 'tridi-physics'; // or '../physics/src/index.js'

const view = await createSimView(canvas, {
  onProgress: ({ done, total, bytes }) => {},     // while MuJoCo and the robot download
  onStats: ({ realtime, pelvisHeight }) => {},    // once per second
  theme: { background, ground, gridMajor, gridMinor }, // optional: scene colors (dark by default)
});
view.pause(); view.play(); view.setSpeed(0.5);
view.reset(); view.push();
view.mimic(pose);   // copy a person, one camera frame per call (see below)
view.playClip(motion); // play a RobotMotion (see "A full clip"); reset() rewinds it
await view.retarget(poseClip, { onProgress }); // compute the RobotMotion of a PoseClip, in batches, without freezing the page
view.clipTime();    // which second it is at, to sync what is drawn next to it
view.stop();        // drop the clip or the camera and go back to the physical robot, standing
await view.loadPolicy(onnxUrl, jsonUrl); // a trained policy (training/policies/): the robot balances on its own
await view.loadPolicy(onnxUrl, jsonUrl, { motion }); // an imitation one: the robot does that clip with physics (see below)
view.clearPolicy(); // remove it and go back to the rigid motors
await view.setWorld(WORLDS[1]); // a world from physics/worlds: floor, grip, wind, masses and motors (see below)
view.dispose(); // on unmount: stops the loop and frees WebGL and MuJoCo's memory
view.viewer;    // the three.js side (camera, controls, targetHeight): for a page that drives the camera (the landing)
```

The web provides the `<canvas>` (with its size in CSS) and the buttons; `physics/` provides the scene, the robot, the physics and the render. `loadClip` and `loadPolicy` arrive when `RobotMotion` and the first `policy.onnx` exist (see [`../docs/contract.md`](../docs/contract.md)).

## Copying a person with the camera (retargeting)

```js
import { createLiveCapture } from 'tridi-live'; // data/live, by Juan

const live = await createLiveCapture(video, { onPose: (pose) => view.mimic(pose) });
// ...
live.stop(); view.reset(); // the robot goes back to physics
```

`mimic` receives exactly what `onPose` delivers (MediaPipe's 33 `world` points, in meters and centered on the hips) and puts the G1 in that pose. Inside, on each frame: `pose.js` filters the points and decides which ones are visible → `retarget.js` turns them into the G1's 36 `qpos` values (the `RobotMotion` row of [`../docs/contract.md`](../docs/contract.md)) → `sim.puppet(qpos)` places the robot there, with no dynamics.

The method is Sombra's (`real-steel/src/robot.js` in `platanus-ideas`): body axes from shoulders and hips, and inverse kinematics by coordinate descent over the robot's real chain, instead of closed-form formulas. What changes is that the chain is the MuJoCo model itself (`mj_kinematics` on a copy), so the angles are those of this G1 and not of a copy in three.js.

| What is copied | How |
| --- | --- |
| Pelvis heading | From the hip axis (from the shoulders if the hips are not visible). The robot stays upright |
| Waist (3 joints) | Twist and tilt of the torso relative to the hips |
| Arms and legs (4 joints each) | Direction of the upper and lower segment, measured in the torso frame (arms) or the hip frame (legs) |
| Feet | Flat on the floor; the pelvis goes down until the lowest point of a foot touches it |
| Fingers (optional, camera and clips) | `src/fingers.js` + `src/dex3.js`: 5-finger Inspire hands drawn on top of `nu=29`, or physical actuators via `createHandActuatorHook` in `Dex3`/`Inspire` models |
| **Not** copied | Head (the G1 has no neck; it only orients the reference gaze) |

### Physical finger actuators (`createHandActuatorHook`)

`createHandActuatorHook(mujoco, model, handSpec)` (`src/fingers.js`, wired in `src/index.js`) detects by joint name (`actuator_trntype` / `actuator_trnid` + `jnt_qposadr`, without assuming `7 + a`, to tolerate different orders between `<worldbody>` and `<actuator>`) whether the loaded MJCF has physical actuators for `Dex3` (`14` DoF, `nu = 43` in `models/dex3/g1_with_hands.xml`) or `Inspire` (`22` DoF, `nu = 51`). In the current `29` DoF models (`nu = 29`) it returns a safe *no-op* and keeps the cosmetic render of `src/dex3.js` and the current ONNX policies intact; also, `src/policy.js` enables waist damping (`index 12..14`) by `meta.robot === 'unitree_g1'` without depending on `nu === 29`.

To enable real physical grasping in future MJCFs (`43`/`51` DoF) you need: `<position>` actuators with the joint names from `models/dex3/hands.json` or `models/inspire/hands.json`, phalanx geometries named `*_collision`, and explicit pairs `<contact><pair condim="3" friction="0.8 0.005 0.0001"/>` (required because `g1_mjx.xml` disables implicit collisions with `contype="0" conaffinity="0"`).

What the camera does not see stays in the standing pose: a person sitting in front of the laptop moves waist and arms and the robot keeps its legs.

**Mirror.** By default the robot moves like your reflection: you raise your right hand and the arm on the same side of the screen goes up, which is the robot's left (and the camera preview is mirrored too). With `createSimView(canvas, { mirror: false })` the robot copies side to side, which is what clips will want.

**Axes.** MediaPipe: x to the right of the image, y down, z away from the camera. Robot (MuJoCo): x forward, y to its left, z up. A person facing the camera looks toward the robot's +x. This was verified with the real walking clip from `data/`: the heading comes out at 90° (toward where it moves) and the arm on the side the camera sees is the one that moves.

## A trained policy: `view.loadPolicy`

```js
await view.loadPolicy('/policies/g1-stand.onnx', '/policies/g1-stand.json'); // or the bytes and the object
view.push(); // the robot wobbles and recovers, or not
view.reset(); // standing again
```

`training/` (Juan) leaves in [`../training/policies/`](../training/policies) one `.onnx` and its `.json` per checkpoint. `loadPolicy` runs them with onnxruntime-web: **every 20 ms** (5 physics steps of 4 ms) it builds the 93-number observation, asks the network and writes its 29 outputs into `data.ctrl`. To show the pitch's ladder it is enough to load another checkpoint (the same robot untrained, half-trained and trained).

| File | What it does |
| --- | --- |
| `src/policy.js` | Builds the observation like `training/env.py` (`observe`) and applies the output. It uses nothing from the browser: it receives `ort`, and that is why `npm run check` tests it in Node |
| `src/ort.js` | Loads onnxruntime-web **only when a policy is requested**, with its WebAssembly (14 MB, 3,7 MB compressed) served by our build and with a single thread (several threads need isolation headers that Vercel does not send; the network is 265 KB and decides in less than a millisecond) |

**The policy needs its own G1 model.** It was trained on `scene_mjx.xml` (soft motors, 4 ms step) and on the rigid model shown by default it would fall. `loadPolicy` reads `mjcf` from `policy.json` and switches the robot to that scene; `clearPolicy()` goes back to the rigid one. That made `sim.advance` **asynchronous** (onnxruntime-web inference always returns a promise), and gave the viewer a `rebuild()`.

**How we verified that the observation is built correctly:** if it were wrong, the network would receive meaningless numbers and the robot would fall even though everything "ran". `npm run check` loads the policies from `training/policies/` in Node, with the same MuJoCo WASM and the same onnxruntime-web, and checks what Juan measured in Python:

| Test | Result |
| --- | --- |
| `g1-stand` (v2, 40 M steps) without pushes | Holds the full 20 s, pelvis at 0,78 m |
| 150 N push (front, left, back and right) | Withstands all four |
| 250 N push, the button's | Withstands all four (Juan: all four; with v1 it was 2,2 of 4) |
| `g1-stand-step-0`, untrained | Falls at 1,2 s (Juan: 1,1 s): the test can indeed fail |

In the browser, with v1: 150 N withstood from all four sides.

**The Push button (250 N) is withstood, with one exception.** From the four test directions it withstands everything, and tested from 60 directions spread around the robot it withstands 56 (93 %): the 4 that fail are consecutive, from 186° to 204° (a sector of about 20° from behind), so the button, which pushes in any direction, knocks the robot down roughly 1 in 15 times. It is the `g1-stand` policy, the policy Juan trained in two rounds (the first one only withstood 2,2 of 4: it is the 20 M step of the ladder). With 300 N it withstands 3,2 of 4 and with 350 N, 1,2.

### An imitation policy: the robot does a clip with physics

```js
await view.loadPolicy('/policies/g1-walk.onnx', '/policies/g1-walk.json', { motion: '/motions/clip_2026-10-23_caminar-perfil_01.json' });
view.clipTime(); // which second of the clip it is at, to move the person's skeleton next to it
view.push();     // it can also be pushed
```

A policy with `task: "mimic"` (from `training/imitate.py`) learned to do **one** clip with its motors, not to stay standing. `loadPolicy` also needs that clip's `RobotMotion` (`policy.json` says which one in `motion`, and refuses if given another). The robot starts in the clip's first pose, does it with physics and starts again when it finishes it, or 1 s after falling (the training's fall: pelvis below 0,5 m or torso tilted more than 60°), so it does not stay on the floor for the rest of the clip.

| File | What it does |
| --- | --- |
| `src/reference.js` | The reference the policy follows: the `RobotMotion` cleaned up for the training model (joints smoothed 0,1 s, pelvis smoothed 0,3 s in the floor plane, one foot planted on the floor frame by frame with the foot capsules) and sampled at any instant. It is Python's `imitate.Motion`, number for number |
| `src/policy.js` | The 190-number observation of `MimicEnv.observe()`: the 93 of the standing policy, the reference 20 ms ahead and, for each `lookahead_s` value, the reference at that instant |
| `scripts/check-mimic.mjs` | Puts the robot in 40 states recorded by Python (`training/browser_fixture.py` → `training/policies/g1-walk.fixture.json`) and requires the same observation and the same motor targets |

| Test (`npm run check`) | Result |
| --- | --- |
| Browser observation against Python's, in 40 states | Equal: max difference 3e-8 |
| Motor targets | Equal: 3e-7 rad |
| With the cleanup broken on purpose (joints smoothed 0,2 s instead of 0,1) | Fails: 0,21 difference. The test can indeed fail |
| From the first pose, with the browser's physics | Follows the clip 1,3 s out of 11,8, the same as Python measures: `g1-walk` does not walk yet (see `training/`) |

## Places: `view.setScene(scene)`

```js
import { SCENES } from 'tridi-physics'; // kitchen, warehouse, sidewalk (physics/scenes/*.json)
await view.setScene(SCENES.find((s) => s.id === 'cocina')); // null removes it
```

A place is a list of objects (boxes and cylinders with size, position, heading and whether they can move; format in [`../docs/contract.md`](../docs/contract.md), "Scenes"). `src/scenes.js` generates the MJCF on top of the current scene: the furniture is solid geometry and the loose objects are free bodies that fall, get pushed and tip over. Since the robot only collides through explicit contact pairs, each object gets a pair with each robot part that has collision, and the loose ones also with the floor. It combines with the worlds (kitchen with slippery floor) and with any policy; the model is rebuilt in a moment and the policy comes back on its own.

The furniture in the preloaded places stays out of the corridor the clips' pelvis goes through (x from −1,4 to 2,4 m, y from −0,5 to 8,5 m): replaying a clip the robot is a puppet and does not collide.

| Test (`scripts/check-scenes.mjs`) | Result |
| --- | --- |
| Each place loads on top of the policy's scene | 36 robot values plus 7 per loose object |
| The robot stays standing with `g1-stand` | Pelvis at 0,78 m after 2 s, in all three |
| Loose objects rest on the floor | Within 1 mm of their rest height |
| Pushed toward a wall at 0,4 m | Touches it instead of going through it |
| Pushed toward a 2 kg box at its feet | Moves it 81 cm |

## A full clip: `RobotMotion`

```bash
npm run retarget -- ../data/clips/clip_2026-10-23_caminar-perfil_01.json   # -> motions/<clip_id>.json
npm run retarget -- <PoseClip.json> --out <folder>                         # -> <folder>/<clip_id>.json
```

With `--out` the `RobotMotion` goes to another folder: that way the video server stores the ones for user clips without touching `motions/`, which is versioned.

`src/motion.js` (`retargetClip`) does the same as the camera on each frame, and adds what only a whole clip has: the pelvis **path** and **heading**. The `RobotMotion`s of the preloaded clips are in [`motions/`](motions) and `training/` uses them as the imitation reference.

| What | How |
| --- | --- |
| Pelvis position | The clip's hip path, **scaled by the G1's leg length** over the person's (×0,83 in the walk and ×0,85 in the run: the robot's legs measure 64 cm and the person's about 75 to 77). Without scaling, the robot would take steps shorter than its forward motion and would slide |
| Pelvis heading | Toward where it moves (net displacement over a 3 s window), only if it moves faster than 0,25 m/s and agrees with what the hips say (within 90°). Otherwise, the hips' heading. With a 1 s window the heading oscillated ±16° in the walk; with 3 s, ±10° |
| When the forward heading is adopted | The person's reference frame is also turned by the same angle, so the legs are not twisted relative to the path |
| Pelvis height | Adjusted each frame so the lowest point of a foot touches the floor |

### Computing it in the browser: `view.retarget(poseClip)`

The preloaded clips already have their `RobotMotion` saved in `motions/` (the web uses it and starts instantly). For any other one (the synthetic clip, a video uploaded by the public) `view.retarget(poseClip, { onProgress })` computes it in the browser, **in 8 ms batches** that let the page breathe, and returns `{ motion, stats }` (or `null` if the view was destroyed in the meantime). It takes about 2 ms per frame: the 72-frame synthetic clip takes 0,14 s, with the page at 60 frames per second and its worst stutter at 25 ms.

It computes on its **own G1 model without meshes** (`models/unitree_g1/g1_kinematics.xml`, generated by `npm run make-kinematic-model` from `g1.xml`): retargeting only needs the kinematic chain and the foot spheres, and loading the 35 meshes takes 3 s in a browser. `npm run check` requires it to give exactly the same motion as the full model, and the saved `motions/` to be up to date with the clips in `data/clips/`. Since it does not depend on which model the simulation shows, it works the same with a policy loaded.

### No jitter: what is shown on screen

The video brings MediaPipe's frame-to-frame jitter, and the robot copied it: it looked unstable even though it did not fall. Now it is cleaned up on the two paths that draw the robot as a puppet:

| Path | What is done | Real walk from `data/clips/`, raw → now |
| --- | --- | --- |
| `playClip` | `smoothForDisplay` (`src/motion.js`): the clean training reference (`reference.js`) and the pelvis height smoothed 0,2 s | Pelvis vertical acceleration 24,4 → 3,2 m/s² (p95; a person walks with 2 to 5), knee 191 → 77 rad/s², feet within 2 cm of the floor in 95 % of frames. Since the smoothing in `data/`, the clips already arrive with 11,5 and 95 |
| `mimic` (camera) | `createRobotPoseFilter` (`src/filters.js`): One Euro on the height, the heading and the robot's 29 joints | Pelvis 22,2 → 3,0 m/s², knee 166 → 60 rad/s², at the cost of 33 ms of delay (one camera frame). With the `data/live` filter the camera already arrives with 12,6 and 75 |

`scripts/check-smooth.mjs` requires it in `npm run check`. Training still uses the reference without the extra height smoothing: a policy's feet have to really be on the floor.

**The planted foot slid.** The pelvis path (the person's, scaled to the G1's legs) gives 7,5 m in the walk, but the robot's stride gives 9,8 m: the foot carrying the weight slid backward at 0,35 m/s (median), like on a treadmill, and the walk looked like a *moonwalk*. `playClip(motion, { plantFeet: true })` rebuilds the horizontal path from the lowest foot (how much that foot moves relative to the pelvis is the pelvis moving the opposite way, as `data/lift.py` does with the person) and smooths it 0,2 s: the foot drops to 0,13 m/s (`motion.js`, `plantFeet`, with the measurement of the alternatives). It is optional because it only works for walking: in a run the lowest foot is in the air during flight (the run went from 8,8 m to 0,5 m) and in *jumping jacks* the feet opening would rock the pelvis. The landing uses it in Capture; `check-smooth.mjs` measures it.

### Playing it: `view.playClip(motion)`

```js
const motion = await (await fetch('/motions/clip_2026-10-23_caminar-perfil_01.json')).json();
view.playClip(motion);               // looping; { loop: false } holds the last frame
view.playClip(motion, { plantFeet: true }); // a walking clip: the planted foot does not slide (see above)
```

No dynamics, like `mimic`: the G1 is placed in each pose. It uses the same controls as the simulation: `pause()`, `play()` and `setSpeed()` apply to the clip, and `reset()` rewinds it. Like the web's skeleton, it advances with `real time × speed`, so the two stay together; to lock onto the exact second there are `clipTime()` and `seek(s)`. A clip at 24 to 30 frames per second is shown at 60 by blending neighboring frames (`sampleMotion`). **Push** during a clip drops it and goes back to the physical robot, which is the one that falls. It rejects a `RobotMotion` from another robot.

### Quality measured with Juan's clips

| Clip | Frames | Tracked | Reach (≤ 8 cm) | Heading | Planted foot, sliding* |
| --- | --- | --- | --- | --- | --- |
| Side walk | 356 | 100 % | 100 % | 89° to 108° (the path goes at 98°) | **0,31** of the pelvis speed; the person in the data: 0,41 |
| Side run | 92 | 97 % | 97 % | 68° to 87° | 0,91 (person: 0,84): there are flight phases, with no planted foot |

\* At each instant the slowest foot is the planted one; its speed over a 0,3 s window, divided by the pelvis's (0 would be a nailed-down foot). It is measured over a window and not frame by frame because MediaPipe's jitter inflates the speed: frame by frame the human pelvis came out at 1,19 m/s when the real forward speed is 0,71.

**The robot does not add sliding: it slides less than the person in the data.** What remains comes from MediaPipe's depth, which is what it measures worst. For `training/`, a foot that slides at 30 % of the speed is not a problem with the reference: the imitation reward follows it approximately.

### What was measured

| What | Value |
| --- | --- |
| Time per frame (IK of waist, 4 limbs and 2 feet) | 1,7 ms, in Node with the WASM; a camera frame lasts 33 ms |
| Reach error, synthetic poses | 2,0 to 2,7 cm (there is a 2 cm bias on purpose: `JOINT_PENALTY`, to prefer natural postures) |
| Real walking clip (356 frames) | All 356 tracked, median error 3,2 cm and max 4,9 cm, knee between 0 and 1,3 rad |
| G1 arm reach | 30 cm from shoulder to wrist: it is short, the robot does not reach where a person reaches |

### Legs that do not cross

From the side, the sideways position of each leg comes from MediaPipe's depth, which is what it measures worst, and the leg IK only fixes knee and ankle: with the leg straight, the hip twist is left free. In the walk that twisted the left hip between 27° and 71°, closed both legs against their limit and **crossed the feet in 12 % of frames**. `retarget.js` now:

- penalizes hip twist more (`HIP_TWIST_PENALTY`) and closing the leg inward (`HIP_INWARD_PENALTY`), not opening it (jumping jacks open it);
- does not let a leg segment point more than 5° toward the other leg, measured in the hip frame (`MAX_LEG_INWARD`).

| Clip from `data/clips/` | Crossed feet (before → now) | Hip twist p95 | Reach (≤ 8 cm) |
| --- | --- | --- | --- |
| Walk | 12 % → 0 % | 68° → 19° | 100 % |
| Run | 7 % → 0 % | 48° → 9° | 97 % |
| Jumping jacks | 0 % → 0 % (opens the legs 24°, same as before) | 39° → 11° | 98 % |

`check-retarget` requires it for each clip in `data/clips/`. It also applies to the live camera (it is the same retargeting).

**Torso and arms, for the same reason.** From the side the shoulder line is also depth: the waist twisted ±20° and the shoulder twist reached ±40° in the run. Now they cost more (`SHOULDER_TWIST_PENALTY`, `WAIST_TWIST_PENALTY`): waist −12° to +7° in the walk, shoulders ±3° in the run. **The back arm**, which the camera does not see from the side, stayed frozen in the standing pose while the other moved: now it swings mirroring the visible one and out of phase, like when walking (both move 42°). And the walk has no spike at all (a joint that jumps and comes back on the next frame).

**When a clip repeats.** It jumped from the last pose back to the first: 72° in one joint in the run (every 3,8 s), 144° in the jumping jacks. Now `sampleLoopStart` (`src/motion.js`) goes from the last pose to the clip's in 0,3 s: at most 9° and 12° per screen frame, less than the fastest 1 % of the clip itself (`check-smooth`). The `RobotMotion`s in `motions/` were regenerated: **imitation policies trained before follow the old reference** and must be retrained.

### Retargeting limits

- **Not tested with a real camera yet.** It was tested with synthetic poses, with Juan's real clip and with the page in a browser (`view.mimic` with an injected pose), but not with a live webcam.
- **The heading is noisy from the side.** The hip axis goes along the depth, which is what MediaPipe measures worst: in the run clip from `data/` the heading oscillates between 24° and 101°. Facing the camera, which is the live mode, it does not happen. For clips it will be taken from the person's displacement.
- **No live displacement.** The pelvis stays at the origin: live there is no trajectory. Clips do have one (see above).
- **The G1's waist turns little** (about 30° of tilt), so crouching is not fully copied.
- **One person.** `mimic` follows whichever one MediaPipe chooses.

## Worlds: `view.setWorld(world)`

The worlds where the robot trains and is shown (SIM-3 of the [product plan](../docs/plan-producto.md)). One file per world in [`worlds/`](worlds), in the contract format, read by training and by the web, so that what is shown is what was trained. Each parameter is a range `[min, max]`: training draws one value per episode; the web shows the middle one.

```js
import { WORLDS } from 'tridi-physics'; // all four, in order: flat, stones, slippery, wind
await view.setWorld(WORLDS[1]);          // stops a clip or the camera; with another scene, reloads the model and the policy
view.world();                            // the current world, or null
view.setConditions({ friction: 0.4, wind_mps: 8 }); // by hand, on top of the current world; survives a change of place
view.conditions();                       // { friction, wind_mps, mass_scale, motor_scale, wind_newtons }
```

| World | Scene | Floor friction | Wind (m/s, from the side) | Masses | Motors | Training pushes (N) |
| --- | --- | --- | --- | --- | --- | --- |
| `plano` | `scene_mjx.xml` | 1 | 0 | ×1 | ×1 | 0–300 |
| `piedras` | `scene_mjx_stones.xml` | 0,8–1,2 | 0 | ×0,95–1,05 | ×0,9–1,1 | 0–300 |
| `resbaloso` | `scene_mjx.xml` | 0,25–0,45 | 0 | ×0,95–1,05 | ×0,9–1,1 | 0–200 |
| `viento` | `scene_mjx.xml` | 0,9–1,1 | 6–14 | ×0,9–1,1 | ×0,85–1,15 | 0–300 |

The format is the one in "Worlds" in [`../docs/contract.md`](../docs/contract.md) (`title`, `scene`, `friction`, `wind_mps`, `mass_scale`, `motor_scale`, `push_n`), and each file gives the reason for its values in `why`.

- **How it is applied** (`sim.applyWorld`): friction, in the contact pairs with the floor (and with the stones), which override the geometries' friction; masses, in `body_mass` and `body_inertia`, and then `mj_setConst`; motors, in each actuator's `kp` and `kv` and in each joint's torque limit; wind, as a force on the torso that adds to the pushes: ½·ρ·Cd·A·v² with air at 1,2 kg/m³ and Cd·A ≈ 0,5 m² (a standing person), so 10 m/s is about 30 N (`src/worlds.js`). It always starts from the model's values, so changing worlds does not accumulate.
- **The stones** are a heightmap of 161×161 cells of 5 cm over 8×8 m, with a fixed seed: always the same terrain. It is generated by `npm run make-stones-scene` from `scene_mjx.xml` (the robot and the contacts do not change; the feet also have pairs with the stones). It must be regenerated if `scene_mjx.xml` changes.
- **`npm run check`** includes `check-worlds`: each world loads and its parameters reach MuJoCo. It reports, without requiring it, how long today's policy (trained only on flat ground) stays standing: with the middle values it holds the full 10 s in all four worlds. The range extremes and the worlds it has not seen are the real test (SIM-5); with 40 N of wind, for example, it falls at 3,5 s. Measuring real robustness is SIM-5, with a policy trained in these worlds.
- **Missing in Python:** the `worlds/` reader for `training/env.py` (ENT-3) has to apply the same as `applyWorld`, with the same fields.

## How it works

| File | What it does |
| --- | --- |
| `src/sim.js` | Loads the MJCF from memory, starts in the `stand` keyframe, holds the pose and advances the physics at the clock's pace. It uses nothing from the browser, that is why `npm run check` tests it in Node |
| `src/load.js` | Downloads MuJoCo's WASM and the G1's 39 files, with progress |
| `src/viewer.js` | One three.js object per visible MuJoCo geometry, moved each frame to the pose MuJoCo computed. It knows nothing about the G1: it works for any MJCF |
| `src/pose.js` | MediaPipe points → points in the robot's axes, filtered (One Euro) and with visibility hysteresis. From Sombra |
| `src/filters.js` | The One Euro filter. From Sombra |
| `src/retarget.js` | Pose → G1 `qpos`: Sombra's IK over MuJoCo's kinematics |
| `src/fingers.js` | `createFingerSolver` (finger IK for `Dex3` / `Inspire`) and `createHandActuatorHook` (detection of physical actuators `nu=43`/`51`, safe *no-op* at `nu=29`) |
| `src/dex3.js` | Cosmetic `Dex3`/`Inspire` hand meshes mounted on `wrist_yaw_link` when the physical model is `29` DoF |
| `src/motion.js` | A full `PoseClip` → `RobotMotion`, with the pelvis path and heading; also in batches (`retargetClipAsync`) |
| `scripts/retarget-clip.mjs` | `npm run retarget`: the above on files |
| `motions/` | The `RobotMotion`s of the clips in `data/clips/` |
| `models/unitree_g1/g1_kinematics.xml` | The G1 without meshes, for retargeting (generated) |
| `src/policy.js`, `src/ort.js` | The trained policy (above) |
| `src/index.js` | `createSimView`: loading, physics and drawing loop, controls, `mimic`, `playClip` and `loadPolicy` |
| `src/main.js`, `index.html` | The development page, with the camera button (uses `data/live`) |
| `scripts/check.mjs`, `check-retarget.mjs`, `check-policy.mjs`, `check-hand-hook.mjs` | Tests without a browser using the same WASM: the physics; the retargeting with synthetic poses and the real walking clip; the trained policy; and the physical finger hook (`29`/`43`/`51` DoF + G1 waist) |
| `models/unitree_g1/` | The G1 from MuJoCo Menagerie, unchanged ([README](models/unitree_g1/README.md)) |

- **Standing without a policy:** the G1's actuators are position actuators (`kp=500` in `g1.xml`): each motor takes its joint to the angle `ctrl` says. Setting `ctrl` equal to the `stand` pose makes the robot hold it, like a rigid statue. It does not balance: with a push it falls.
- **Real time:** the physics advances in fixed 2 ms steps (500 per second) until it catches up with the clock. If a frame takes longer than 1/30 s (hidden tab, shader compilation), that delay is not recovered: the robot goes slower for a moment instead of freezing the page.
- **Push:** 250 N for 0,1 s on the torso, in a random direction: about 0,75 m/s for 33 kg, enough to knock it over.
- **Axes:** MuJoCo uses z up and three.js y up; everything simulated hangs from a group rotated -90° in x, so poses are copied as they are.

## Measured numbers (Mac M5, October 23)

| What | Value |
| --- | --- |
| G1 in WASM (Node), one core | 25.000 steps/s, 50 times faster than real time |
| Native G1 (Python), one core | 44.700 steps/s with `g1.xml`, 60.000 with `g1_mjx.xml` (capsules) |
| In the browser | 500 steps/s at x1,00 of real time, 60 frames per second |
| Download | 30 MB: WASM 10,7 MB (2,7 MB compressed) and meshes 19 MB; and only if a policy is loaded, 14 MB more of onnxruntime-web (3,7 MB compressed) |

## Known limits

- **No balance:** the G1 holds a fixed pose; walking or recovering from a push is the policy's job.
- **Two model variants:** `scene.xml` (meshes, rigid motors) is the one shown today. `scene_mjx.xml` (capsules, softer motors) is the one that will be used for training; without a policy it falls, because its motors are softer. A policy only works on the model it was trained with, so the web will load `scene_mjx.xml` when there is a policy. Details in [`../docs/decisiones/2026-10-23-robot-g1.md`](../docs/decisiones/2026-10-23-robot-g1.md).
- **Two copies of MediaPipe in the build:** the page imports `tridi-live` (`../data/live`), which has no `node_modules` in the deploy; `vite.config.js` makes `@mediapipe/tasks-vision` resolve from this package. Whoever imports `tridi-live` from another folder (`web/`) needs the same alias.
- **Download weight:** 30 MB on the first visit; if it is heavy on phones, the meshes can be simplified.
