# Capture 2.0

From video to a 3D human body anchored to the world, with fingers (block 4 of [`../../docs/plan-v2.md`](../../docs/plan-v2.md)). It replaces MediaPipe + `lift.py` where they fail today: the jitter, forward motion when facing the camera (≈ 0 m/s) and the missing fingers.

| Piece | What for | Status |
| --- | --- | --- |
| [GVHMR](https://github.com/zju3dv/GVHMR) | SMPL-X body in the world, with gravity and a moving camera | Runs on the Mac (`gvhmr_mac.py`) |
| [WiLoR](https://github.com/rolpotamias/WiLoR) | Hands with fingers (MANO), 15 joints per hand | Runs on the Mac (`wilor_mac.py`): fingers look right in `dedos-01`, `saludar-02`, `dedos-02`, `lavar-04` |
| Fusion → `PoseClip` v2 | Body + hands in SMPL-X, with contacts (`docs/contract.md`) | Done (`to_poseclip.py`): joins GVHMR + WiLoR, filters hands by wrist, stores SMPL-X and the 21 points per hand |

## Licenses

SMPL-X, SMPL, MANO and GVHMR are **non-commercial**. Juan decided to use them this way (2026-11-04): Tridi v2 is a testing ground. Before selling: a commercial license (Meshcapade) or an open body model ([`../../docs/plan-v2.md`](../../docs/plan-v2.md), section 10). GVHMR also requires that **modifications to its code be published**: that is why `gvhmr_mac.py` does not touch its code, it imports it and adapts it from the outside.

## Installation (once)

GVHMR lives in `data/thirdparty/GVHMR` (gitignored), with its own environment (it pins torch 2.3 and needs pytorch3d):

```bash
git clone https://github.com/zju3dv/GVHMR data/thirdparty/GVHMR
cd data/thirdparty/GVHMR && uv venv -p 3.10 .venv && . .venv/bin/activate
uv pip install torch==2.3.1 torchvision==0.18.1 timm==0.9.12 lightning==2.3.0 pytorch-lightning==2.3.0 hydra-core==1.3.2 hydra-zen hydra_colorlog rich numpy==1.23.5 matplotlib "setuptools>=68" tensorboardX opencv-python ffmpeg-python scikit-image termcolor einops imageio==2.34.1 av==13.0.0 joblib trimesh smplx pycolmap ultralytics==8.2.42 lapx yacs wis3d "setuptools<70" scipy==1.13.1
CFLAGS=-Wno-invalid-specialization CXXFLAGS=-Wno-invalid-specialization uv pip install --no-build-isolation "git+https://github.com/facebookresearch/pytorch3d.git@V0.7.8"
```

What its `requirements.txt` does not say and was needed on this Mac (macOS 27, M2):
- pytorch3d `CFLAGS`: the new Xcode compiler rejects a torch 2.3 header (`is_arithmetic cannot be specialized`).
- `scipy==1.13.1`: 1.15 does not load on this macOS (`__thread_bss has a zero-fill section type`).
- `setuptools<70` (lightning uses `pkg_resources`), `yacs` and `wis3d` (it imports them without declaring them).

Checked (2026-11-04): it runs end to end on the Mac. GVHMR's final model runs on the CPU: on MPS (torch 2.3) it aborts on a tensor slice.

**By hand (Juan, in the browser):** Google Drive does not allow downloading the large weights by script, and the body models require an account. Third-party mirrors are not used: a `.ckpt` or `.pth` can run code when it is loaded.

1. From the [official GVHMR Drive](https://drive.google.com/drive/folders/1eebJ13FUEXrKBawHpJroW0sNSxLjh9xD), to `data/thirdparty/GVHMR/inputs/checkpoints/`:
   - `gvhmr/gvhmr_siga24_release.ckpt`
   - `hmr2/epoch=10-step=25000.ckpt`
   - `vitpose/vitpose-h-multi-coco.pth`
   - `yolo/yolov8x.pt`
2. With an account at [smpl-x.is.tue.mpg.de](https://smpl-x.is.tue.mpg.de/): `SMPLX_NEUTRAL.npz` (and `MALE`, `FEMALE`) to `inputs/checkpoints/body_models/smplx/`.
3. With an account at [smpl.is.tue.mpg.de](https://smpl.is.tue.mpg.de/): `SMPL_NEUTRAL.pkl` (and `MALE`, `FEMALE`) to `inputs/checkpoints/body_models/smpl/`.
4. For the hands: an account at [mano.is.tue.mpg.de](https://mano.is.tue.mpg.de/), download "Models & Code" (`mano_v1_2.zip`) and copy `mano_v1_2/models/MANO_RIGHT.pkl` to `data/thirdparty/WiLoR/mano_data/`.

## Hands: WiLoR (2026-11-05)

Why WiLoR and not HaMeR: it brings its own hand detector (HaMeR needs ViTPose and a separate detector) and its weights can be downloaded by script from the [official Hugging Face space](https://huggingface.co/spaces/rolpotamias/WiLoR) (HaMeR's go through a script to another server). Weights license: CC BY-NC-ND (non-commercial, no derivatives), plus MANO's: it falls under Juan's decision of 2026-11-04.

```bash
git clone --recursive https://github.com/rolpotamias/WiLoR data/thirdparty/WiLoR
cd data/thirdparty/WiLoR && uv venv -p 3.10 .venv && . .venv/bin/activate
uv pip install torch==2.3.1 torchvision==0.18.1 "numpy<2" opencv-python scikit-image pytorch-lightning==2.3.0 smplx==0.1.28 yacs timm einops hydra-core pyrootutils rich ultralytics==8.1.34 "setuptools<70" scipy==1.13.1 dill pyrender pip wheel picklescan
uv pip install --no-build-isolation "chumpy @ git+https://github.com/mattloper/chumpy"
mkdir -p pretrained_models && cd pretrained_models
curl -LO https://huggingface.co/spaces/rolpotamias/WiLoR/resolve/main/pretrained_models/detector.pt
curl -LO https://huggingface.co/spaces/rolpotamias/WiLoR/resolve/main/pretrained_models/wilor_final.ckpt
```

Checked with `picklescan`: `wilor_final.ckpt` is clean. `detector.pt` flags `getattr`: reviewed by hand, it only does `getattr(Detect, "forward")` (an Ultralytics class) and `dill` rebuilds the `set` type; the rest are torch and Ultralytics modules. Safe.

```bash
data/thirdparty/WiLoR/.venv/bin/python data/capture2/wilor_mac.py <video>.mp4
```

`MANO_RIGHT.pkl` (from `mano_v1_2.zip`, Juan's account) reviewed by hand like the SMPL one: only numpy, scipy, chumpy and `set`. WiLoR imports pyrender (only for drawing) asking for Linux EGL, and its model builds training renderers: `wilor_mac.py` lets the import through with `PYOPENGL_PLATFORM=darwin` and turns those renderers off, without touching its code. The detector runs on the GPU and the WiLoR model on the CPU (on MPS it aborts, like GVHMR's): ~0.6 s per frame. `--max-frames 30` for a quick test.

The output is `<video>.wilor.npz`: per hand (left, right) and frame, the MANO parameters, the 21 3D points in the camera and the confidence (0 if it did not see that hand). `to_poseclip.py` finds it on its own (next to the `.gvhmr.npz` or in `hands/`) and fuses it with the GVHMR body into a `PoseClip` v2: it drops a hand if its wrist in the camera lands more than 0.30 of the image's long side away from the GVHMR wrist, sets the wrist orientation (`R_elbow⁻¹ · R_wrist_wilor`) and the 15 finger angles (`flat_hand_mean=True`) in SMPL-X, and outputs the 21 3D points per hand and the foot contacts in the contract's space.

## First result (2026-11-04)

`bailar-01` (10.5 s, facing the camera, full body), with `data.quality` on the same 33 points (`to_joints.py` maps SMPL-X to MediaPipe's indices):

| Capture | jitter (m/s²) | planted foot sliding (m/s) | foot below the floor (cm) | bones that stretch | height (m) |
| --- | --- | --- | --- | --- | --- |
| MediaPipe (today) | 11.4 | 0.29 | 0.2 | 9.6 % | 1.56 |
| GVHMR | 11.6 | **0.04** | 0.9 | **0.0 %** | **1.64** |

`jacks-01` (11 s, jumping jacks, facing the camera):

| Capture | jitter | sliding | below the floor | bones | height |
| --- | --- | --- | --- | --- | --- |
| MediaPipe (today) | 13.4 | 0.28 | 0.3 | 5.7 % | 1.54 |
| GVHMR | 17.4 | 0.31 | 1.1 | **0.0 %** | 1.74 |

Those two tables compare **raw** GVHMR against **smoothed** MediaPipe (`data/smooth.py`). With the same smoothing (`to_poseclip.py`, 2026-11-05), GVHMR also wins on jitter:

| Clip | Capture | jitter | sliding | below the floor | bones | height |
| --- | --- | --- | --- | --- | --- | --- |
| bailar-01 | MediaPipe | 11.4 | 0.29 | 0.2 | 9.6 % | 1.56 |
| bailar-01 | GVHMR | **7.1** | **0.05** | 1.1 | **0.3 %** | 1.63 |
| jacks-01 | MediaPipe | 13.4 | 0.28 | 0.3 | 5.7 % | 1.54 |
| jacks-01 | GVHMR | **11.7** | 0.25 | 1.2 | **0.3 %** | 1.70 |

The whole set (2026-11-05, same smoothing; jitter in m/s², sliding in m/s):

| Clip | jitter MP → GVHMR | sliding MP → GVHMR | bones MP → GVHMR | note |
| --- | --- | --- | --- | --- |
| walking from the side (the one on the web) | 43.2 → **23.5** | 0.87 → **0.40** | 6.4 % → **0.3 %** | moves forward at 1.06 m/s (MediaPipe 0.76) |
| running from the side | 93.9 → **31.5** | 3.18 → **0.32** | 12.8 % → **0.6 %** | |
| walking away (`caminar-01`) | 11.5 → **4.3** | 0.35 → **0.06** | 4.6 % → **0 %** | moves 5.5 m away (MediaPipe 2.3 m) |
| bailar-02 (handheld camera) | 26.2 → **6.2** | 0.66 → **0.05** | 13.1 % → **0.6 %** | |
| group dance | 39.9 → **11.4** | 0.89 → **0.21** | 14.5 % → **0.2 %** | |
| sentarse-02 | 15.1 → **8.0** | 0.23 → **0.03** | 16.1 % → **0.1 %** | |
| jumps and squats (`caminar-02`) | 44.5 → **33.2** | 0.86 → **0.23** | 11.1 % → **0.8 %** | |
| group jumps | 10.9 → **6.4** | 0.34 → 0.44 | 6.4 % → **0.1 %** | |
| correr-01, escalera-02 | MediaPipe saw the body in 8 % and 22 % of the frames | | | GVHMR gives both in full |

**Facing the camera** (2026-11-05, Pexels videos downloaded for this, `frente-*` in the manifest): MediaPipe barely moves forward and GVHMR does. `frente-04` (walks 18 s toward the camera): MediaPipe 0.3 m, GVHMR 8.1 m. `frente-correr-01` (runs 10 s): MediaPipe 3.0 m, GVHMR 11.9 m. Careful: walking, GVHMR gives 0.27-0.45 m/s, low for a normal walk (~1.2 m/s): it probably attributes part of the forward motion to the camera, which in these videos often moves back with the person. It still needs to be measured with a fixed-camera video and a known distance.

In the half-body videos (`dedos-01`, `saludar-02`, `lavar-*`) GVHMR invents still legs: its near-zero jitter is not a merit. GVHMR's height comes out 1.6-1.97 m (MediaPipe 1.4-1.5); some seem tall, it still needs checking. 4 videos (`caminar-01`, `correr-01`, `escalera-02`, `bailar-grupo-02`) needed `--static`: the SimpleVO odometry finds no features in the background (sea, editing cuts) and crashes; `run_set.sh` already retries that way.

The only thing that gets worse is the foot below the floor (~1 cm): the plan's physical refinement fixes it (feet that neither slide nor go through the floor).

**Time:** `jacks-01` from scratch, 5.5 min for 11 s of video (~30× real time): tracking the person 42 s, ViTPose 2.6 min, the rest is the feature extractor and the odometry. It fits easily in the Mac's budget (24 h per video).

In the dance, the planted foot slides 7 times less and the bones no longer stretch (it is a real skeleton, SMPL-X). The height goes up to 1.64 m: MediaPipe gives 10-20 % less. The jitter stays the same and the foot sinks a bit more (less than 1 cm). It still needs to be measured on the whole test set and facing the camera while walking toward it.

## Usage

```bash
data/thirdparty/GVHMR/.venv/bin/python data/capture2/gvhmr_mac.py data/samples/<video>.mp4 --f-mm 24
data/thirdparty/GVHMR/.venv/bin/python data/capture2/to_poseclip.py data/samples/<video>.gvhmr.npz
```

`--static` if the camera does not move (faster: it does not run the visual odometry). `gvhmr_mac.py` leaves `<video>.gvhmr.npz`: SMPL-X parameters per frame in the world and in the camera. `to_poseclip.py` turns it into a `PoseClip` v1 (`clips/clip_<video>-gvhmr.json` and `.npz`): MediaPipe's 33 points, rotated so z faces the camera (GVHMR's world has gravity right but an arbitrary rotation; in our clips the person faced −z) and smoothed like `data/lift.py`. That way the web, the retargeting and `data.quality` use it without changing the contract. The whole test set in one go (it can be stopped and resumed):

```bash
nohup sh data/capture2/run_set.sh > data/capture2/out/run_set.out 2>&1 &
```

## Try it on the web

On the `juan/experimental` branch, `npm --prefix web run dev` and open `#/simulaciones`: the gallery has each video twice, "MediaPipe (hoy)" and "captura 2.0 (GVHMR)", with the robot imitating each one (`web/clips/`, `web/src/preloaded.json`). The published demo does not change.
