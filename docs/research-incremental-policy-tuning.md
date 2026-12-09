# Technical Research R1: Incremental and Modular Tuning of Control Policies (`training/` + `physics/`)

> **CONFIDENTIAL / INTERNAL USE (`juanevillam/tridi`)**
> **To:** Juan, Pastor, César and Ale
> **Date:** November 25, 2026
> **Goal:** Find the exact cause of the lateral torso tilt in `g1-stand.onnx` and evaluate the technical viability and the best architecture to fix specific failures in Tridi policies (trunk posture in `stand`, arm/hand motion in `mimic`) incrementally, without retraining from scratch and without breaking the `onnx-lite.js` / `export_mcu.py` runtime.

> **Evidence convention in this document:**
> - **Measured in Tridi:** values inspected directly in code, checkpoints, `training/experiments.csv`, `training/runs/stand-300m/*` or real rollouts in MuJoCo.
> - **Literature / model reference:** mathematical properties or standard practice of PPO / LoRA / residual control.
> - **Engineering estimate on M2 16 GB:** compute-time projections based on the measured throughput of Tridi's `VecEnv` (`~8.725–11.200 steps/s`).

---

## 1. Diagnosis of the Current State and Constraints of Tridi's Stack

Before comparing incremental tuning strategies, we need to pin down the exact constraints of Tridi's training and deployment architecture.

### 1.1 Exact architecture and parameter count of `ActorCritic` (*Measured in Tridi*)

In `training/ppo.py:81-170`, all humanoid policies share the same `ActorCritic` class:
- `self.norm = RunningNorm(obs_dim)` (`ppo.py:81-101`): buffers `mean` `(obs_dim,)`, `var` `(obs_dim,)`, `count` `(1,)`, normalizing with symmetric clipping `torch.clamp(..., -5, 5)`.
- `mlp(inp, out, hidden=(256, 128, 64))` (`ppo.py:104-110`): `Linear(inp, 256) → ELU → Linear(256, 128) → ELU → Linear(128, 64) → ELU → Linear(64, out)`.
- `self.log_std` (`ppo.py:121`): trainable vector of size `nu` initialized to `ln(0.5) ≈ -0.6931` (`INIT_LOG_STD`, `ppo.py:65`).
- `self.ret_norm = RunningNorm(1)` (`ppo.py:126`): return normalization for the critic.

| Configuration (`Unitree G1`, `nu = 29`) | Layer `L0` (`inp → 256`) | Hidden layers (`256 → 128 → 64`) | Head `L6` (`64 → 29`) | Actor params | Critic params (`64 → 1`) | Total trainable (+ `log_std` = `29`) | Buffers (`norm` + `ret_norm`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`stand` base (`obs_dim = 93`)** | `24.064` | `41.152` (`32.896 + 8.256`) | `1.885` | **`67.101`** | `65.281` | **`132.411`** | `187 + 3 = 190` |
| **`stand` + `--sense-velocity` (`obs_dim = 96`)** | `24.832` | `41.152` (`32.896 + 8.256`) | `1.885` | **`67.869`** | `66.049` | **`133.947`** | `193 + 3 = 196` |
| **`mimic` base (`obs_dim = 190`)** | `48.896` | `41.152` (`32.896 + 8.256`) | `1.885` | **`91.933`** | `90.113` | **`182.075`** | `381 + 3 = 384` |
| **`mimic` + `--sense-velocity` (`obs_dim = 193`)** | `49.664` | `41.152` (`32.896 + 8.256`) | `1.885` | **`92.701`** | `90.881` | **`183.611`** | `387 (norm) + 3 (ret_norm) = 390` (`+6` versus `384` at `obs=190`) |

### 1.2 Actuator map of the `Unitree G1` (`nu = 29`) (*Measured in Tridi*)

According to `physics/models/unitree_g1/g1_mjx.xml:52-60, 366-400`, the 29 position actuators follow this strict order:
- **`0..5` Left leg:** `left_hip_pitch_joint`, `left_hip_roll_joint`, `left_hip_yaw_joint`, `left_knee_joint`, `left_ankle_pitch_joint`, `left_ankle_roll_joint`.
- **`6..11` Right leg:** `right_hip_pitch_joint`, `right_hip_roll_joint`, `right_hip_yaw_joint`, `right_knee_joint`, `right_ankle_pitch_joint`, `right_ankle_roll_joint`.
- **`12..14` Waist (`kp=75, kv=2`):** `waist_yaw_joint` `[12]` (`±2,618 rad`, `±88 N·m`), `waist_roll_joint` `[13]` (`±0,52 rad`, `±50 N·m`), `waist_pitch_joint` `[14]` (`±0,52 rad`, `±50 N·m`).
- **`15..21` Left arm and wrist:** `left_shoulder_pitch` `[15]`, `left_shoulder_roll` `[16]`, `left_shoulder_yaw` `[17]`, `left_elbow` `[18]`, `left_wrist_roll` `[19]`, `left_wrist_pitch` `[20]`, `left_wrist_yaw` `[21]`.
- **`22..28` Right arm and wrist:** `right_shoulder_pitch` `[22]`, `right_shoulder_roll` `[23]`, `right_shoulder_yaw` `[24]`, `right_elbow` `[25]`, `right_wrist_roll` `[26]`, `right_wrist_pitch` `[27]`, `right_wrist_yaw` `[28]`.

### 1.3 Verified causes of the current failures in `stand` and `mimic` (*Measured in Tridi*)

#### A. Lateral torso tilt in `training/policies/g1-stand.onnx`
When evaluating `g1-stand.onnx` (`274.751 B`, `obs_dim=96`, MD5 `c136c04575fa48cc0e7ff1bb9d7fde7c`) from `home_qpos` without noise in `G1Env`, the robot reaches `waist_roll = +1,28°` (`torso_lat = -0,84°`) at `t = 3 s`, and between `t = 5–10 s` it settles at **`waist_roll = +5,31°`**, `waist_yaw = +7,74°` and **`torso_lat = -5,17°`**. Four facts explain this behavior:

1. **Gap in `G1Env.reward()` (`training/env.py:298-307`):**
   - The `"upright"` term (`0.4 * exp(-(g[0]**2 + g[1]**2) / 0.04)`) only measures the tilt of the **pelvis** (`qpos[3:7]`), not that of `torso_link`.
   - The `"pose"` term (`0.2 * exp(-sum((qpos[7:] - default)**2) / 1.0)`) is isotropic over the 29 joints: a permanent bias of `0,09 rad` (`~5,2°`) in `waist_roll_joint` (`[13]`) adds only `0,0081` inside `sum(dq^2)` (`exp(-0,0081) = 0,991933`), lowering `"pose"` from `0,200000` to `0,198387` (`Δpose = -0,001613`, that is, a **relative reduction of `0,81 %` in `"pose"`** and `~0,16 %` of the total per-step reward `~1,0`). The policy can shift the torso's center of mass sideways to compensate for step/push asymmetries at almost zero cost.
2. **`--worlds` omitted in the final `290M → 300M` tuning (`training/experiments.csv:48-49`):**
   - Stage 3 (`100M → 300M`, `experiments.csv:48`) trained with `--worlds plano,piedras,resbaloso,viento --wind-max 6 --std 0.20`, reaching `20.00/20.00 s` and `waist_roll = +2,07°` (`torso_lat = -2,38°`) in `stand-300m-step-300000000.onnx` (MD5 `347825a3755a12364bc611d852b49d36`).
   - Stage 4 (`290M → 300M`, `experiments.csv:49`) ran `--resume ... --reward ...rate=0.005 --push-min 100 --push-max 360 --std 0.25 --no-export` **without `--worlds`**. In `ppo.py:243` (`meta["worlds"] = list(worlds) or ["plano"]`), that confined the last 10 M steps to `"plano"` only, reopened `--std` to `0.25` (after it had decayed to `0.1009` at `290M`) and cut the `rate` penalty from `0.01` to `0.005`. The episode average dropped from `20,00 s` to `17,607 s` at `292M` before ending at `19,689 s` (`300M`), locking in the `+5,31°` asymmetry, overwriting `training/runs/stand-300m/step_300000000.pt` with `worlds=['plano']` weights identical to `g1-stand.onnx` (`diff = 0.000000`), and downgrading `g1-stand.json` to `"worlds": ["plano"]` (the last intact 4-world `.pt` on disk is `training/runs/stand-300m/step_280000000.pt`).
3. **`ret_norm` bug, disabled for `stand` (`training/ppo.py:380-382`):**
   - `if task != "stand": model.ret_norm.update(...)` keeps `ret_norm` fixed at `(mean=0, var=1)` for all of `stand-300m`. With discounted returns of `~50–100` in 20 s episodes, the critic loss dominates the gradients and pushes `grad_norm` to **`15,96–171,33`** (`health.txt:45` records `15.96`) versus `MAX_GRAD_NORM = 1.0` (`training/runs/stand-300m/health.txt:28-78`; `65,65` at the end of `progress.csv`), which makes any later fine-tuning imprecise.

#### B. Ad-hoc patch in `mimic` and export constraints (`policy.js`, `onnx-lite.js`, `export_mcu.py`)
1. **Evidence of a runtime patch (`physics/src/policy.js:678-698`):** When `mimic && sim._inAdvance && !sim.pushUntil`, `act()` already intercepts waist indices `12..14` (`0.85*refJ - 0.08*jv`, `0.45*refJ - 0.12*jv`, `min(0.08, 0.55*refJ) - 0.02 - 0.12*jv`) and blends the other joints with a `reflex` of `0.05..0.22`, because the pure ONNX policy (`g1-walk.onnx` `375.352 B`, `g1-run.onnx` `372.256 B`) carries out-of-distribution posture biases.
2. **Strict 17-ONNX-operator constraint:** Both the light browser runtime (`physics/src/onnx-lite.js:205-227`) and the embedded C99 compiler (`training/export_mcu.py:213-395`) support **exactly 17 ops**: `Add`, `Sub`, `Mul`, `Div`, `Max`, `Min`, `Clip`, `Elu`, `Tanh`, `Relu`, `Sin`, `Cos`, `Identity`, `MatMul`, `Gemm`, `Constant`, `Slice` (`Slice` only 2D with `step === 1` in `onnx-lite.js:194-196`). **There is no `Concat`, `ScatterND`, `ScatterElements`, `Pad` or `Reshape`.** Any incremental architecture must compile using only those 17 operators.
3. **Historical evidence on `Adaptive KL LR`, `widen` and abrupt curricula (`training/experiments.csv`):**
   - **Fixed LR vs `Adaptive KL LR`:** with a fixed `LR = 3e-4` (`walk-nudge-v1`, `experiments.csv:7-10`), as `std` narrowed the KL rose to `0,10` (55 % of the batch clipped) and the gait collapsed (`11,86 s → 1,08 s`). With `KL_TARGET = 0.01`, `LR_STEP = 1.5` and `LR_RANGE = (1e-6, 1e-2)` (`ppo.py:70-74`), `walk-nudge-v2-seed0` held `11,86 s`.
   - **`ActorCritic.widen` (`ppo.py:145-155`):** adding 3 velocity inputs with zero weights on top of an already converged walk (`probe-velocity`, `experiments.csv:26-27`) stalled at `0,475` and learned **`~10x` slower** than training from scratch (`walk-vel-seed0`: `10M` steps, `43,7 min`, `11,86 s`).
   - **Real throughput (`stand-300m/progress.csv`, `ppo.py:617`, `training/README.md:144-145`):** On Apple M2 (8 cores, 16 GB), the `VecEnv` reaches a median of **`8.725 steps/s`** in `shared` mode (`84.294` updates) and a median of **`10.363 steps/s`** in `full` (`1.595` updates; up to `11.200 steps/s` without shared CPU load vs `10.100 steps/s` on MPS, `~10 %` slower on GPU because of host-device transfer).

---

## 2. Comparative Evaluation of the 4 Incremental Tuning Architectures

The following table compares the four evaluated strategies quantitatively on Tridi's exact networks (`stand` `96 → 256 → 128 → 64 → 29`, `67.869` actor params; `mimic` `193 → 256 → 128 → 64 → 29`, `92.701` actor params):

| Approach | Trainable parameters (Actor `stand 96` / `mimic 193`) | Compatibility with `RunningNorm`, `onnx-lite.js` and `export_mcu.py` | Preservation of base skills (legs / pushes) | Estimated compute cost on M2 CPU (`~10k steps/s`) | Best use case in Tridi |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **(a) Reward Surgery + KL-PPO (`L_KL = β·KL(π_new \|\| π_old)`) + Adaptive KL LR** | `67.869` (`100 %`) / `92.701` (`100 %`) *(+ critic)* | **100 % native.** Identical 17-op graph (`274.751 B` / `375.352 B`), no changes in `export.py`. | **High** if `β ∈ [0.05, 0.2]`, `RunningNorm` frozen (or low EMA), moderate `std` (`0.12–0.15`) and all 4 worlds active. Risk of forgetting if `--worlds` is omitted. | `5M–15M` steps (`~8–25 min` vs `~9,45 h` for `300M` from scratch: **92–97 % savings**). | **Coupled whole-body failures:** `waist_roll` tilt in `stand` + push recovery at `250–350 N`. |
| **(b) Residual Policy / Joint-Slice Adapters** (`obs → h_res → k`, zero-pad to `29`) | `h_res=32, k=3` (waist): `3.203` (`4,7 %`) / `6.307` (`6,8 %`)<br>`h_res=32, k=14` (arms): `3.566` (`5,3 %`) / `6.670` (`7,2 %`) | **100 % native with static zero-padding in the last `Gemm`** (`Gemm → Elu → Gemm → Add`, no `Concat`/`ScatterND`); **0 extra ops** if linear (`64 → k` folded into `L6`). | **Exact mathematical preservation (100 %)** in the non-target joints (`0..11` legs frozen); zero initial output (`W_out = 0, b_out = 0`). | `2M–6M` steps (`~3–10 min`). Requires retraining the critic because the reward changes. | **Decoupled corrections per joint group:** arm swing in `mimic` (`15..28`) or waist trim (`12..14`) without touching the gait. |
| **(c) Frozen Trunk + Selective Head Tuning (`L6`)** (freeze `L0, L2, L4` + `RunningNorm`) | Full `L6`: `1.885` (`2,78 %` / `2,03 %`)<br>Waist only (`12..14`): `195` (`0,29 %` / `0,21 %`)<br>Arms only (`15..28`): `910` (`1,34 %` / `0,98 %`) | **100 % native.** Zero graph or size changes (`274.751 B` / `375.352 B`). | Keeps the previous representations, but **cannot learn new non-linear dependencies** that the `64`-dim trunk already filtered out. | `1M–3M` steps (`~2–5 min`), but it quickly hits an **expressivity ceiling** (similar to the `widen` failure). | **Only static offset/linear gain adjustments** when the error is already linearly separable at the `64` layer. |
| **(d) LoRA (`W' = W + (α/r)·B·A`) on linear layers** | `r=4` (4 layers): `4.084` (`6,0 %`) / `4.472` (`4,8 %`)<br>`r=8` (4 layers): `8.168` (`12,0 %`) / `8.944` (`9,6 %`)<br>`r=8` intermediate only (`256×128`, `128×64`): `4.608` (`6,8 %` / `5,0 %`) | **Native only after algebraic folding at export** (`W' = W + (α/r)BA`). Without folding it duplicates the `Gemm`/`MatMul` nodes and grows the `.onnx`. | **No guarantee on its own:** each update changes all 29 outputs at once unless rows in `L6` are masked or an extra `L_KL` is added. | Practically the **same wall-clock** as (a): `>95 %` of the time per update is spent in MuJoCo CPU physics, not in PyTorch backward. | **Not recommended** for MLPs of `~68k–93k` parameters in CPU-bound simulators. |

### 2.1 In-depth analysis by approach

#### (a) Reward Surgery + KL-Regularized PPO (`L_KL`) + Adaptive KL LR
- **Mechanism:** Load the converged checkpoint (`--init`), fix the reward function (adding explicit terms on `waist_roll` / `torso_link`) and add an explicit anchor to the frozen reference policy `π_old` in the PPO loss (`ppo.py:400`):
  $$\mathcal{L}_{\text{total}} = \mathcal{L}_{\text{clip}} + c_v \mathcal{L}_v - c_e \mathcal{H}(\pi_\theta) + \beta \, D_{\text{KL}}\big(\pi_{\text{old}}(\cdot \mid s) \,\|\, \pi_\theta(\cdot \mid s)\big)$$
  where, for PPO's diagonal Gaussian distributions, $D_{\text{KL}}$ has a closed analytical form that is differentiable with respect to $\mu_\theta$ and $\sigma_\theta$.
- **Key difference from the current `Adaptive KL LR`:** Today `ppo.py:405-413` adjusts `lr` by looking at the KL *between the minibatch and the current rollout* (`KL(π_t || π_{t+1})`), which slows abrupt jumps per iteration, but **does not prevent the accumulated drift** after 1.000 updates relative to the initial checkpoint `π_0`. The explicit term $\beta \, D_{\text{KL}}(\pi_0 \| \pi_\theta)$ anchors the base leg and balance policy against pushes, while the new reward moves only the joints needed to straighten the torso.
- **Mandatory conditions in Tridi:**
  1. **Enable `ret_norm` (or pre-calibrate it with an initial rollout):** remove the `if task != "stand"` exception in `ppo.py:380` to bring `grad_norm` down from `15,96–171,33` to the `< 2` range.
  2. **Freeze `RunningNorm` (`model.norm`):** after 300 M steps the input statistics are already stable; unfreezing them with a high `--std` or different worlds changes the normalized space seen by the deep layers.
  3. **Keep full world coverage and a contained `std`:** always include `--worlds plano,piedras,resbaloso,viento` and reopen `std` only to `0.12–0.15` (not `0.25`).

#### (b) Residual Policy / Joint-Slice Adapters (`obs → h_res → k`)
- **Mechanism:** Freeze the base actor $\pi_{\text{base}}(s) \in \mathbb{R}^{29}$ and train a small residual MLP $r_\phi(s) \in \mathbb{R}^{k}$ with the last layer initialized to zero (`W_{\text{out}} = 0, b_{\text{out}} = 0`), applied only to a subset of indices $\mathcal{I}$ (for example, waist `12..14` with $k=3$, or arms `15..28` with $k=14$):
  $$a(s) = \pi_{\text{base}}(s) + S_{\mathcal{I}}\, r_\phi(s)$$
  where $S_{\mathcal{I}} \in \{0,1\}^{29 \times k}$ is a constant selection matrix.
- **Exact compatibility with `onnx-lite.js` and `export_mcu.py` (no `Concat` or `ScatterND`):**
  - Instead of inserting `ScatterND` or `Concat` when exporting to ONNX, the matrix $W_{\text{out}} \in \mathbb{R}^{k \times h_{\text{res}}}$ and the bias $b_{\text{out}} \in \mathbb{R}^{k}$ are statically expanded at export time to $\tilde{W}_{\text{out}} = S_{\mathcal{I}} W_{\text{out}} \in \mathbb{R}^{29 \times h_{\text{res}}}$ and $\tilde{b}_{\text{out}} = S_{\mathcal{I}} b_{\text{out}} \in \mathbb{R}^{29}$ (the rows outside $\mathcal{I}$ are exactly `0`).
  - The resulting residual subgraph in ONNX is simply **`Gemm → Elu → Gemm → Add`** added to the output of the base actor — **100 % compatible with the 17 operators** of `onnx-lite.js` and `export_mcu.py`.
  - If the residual correction does not need its own non-linearity but only a linear combination of the base actor's `64` features, it can be folded algebraically into layer `L6` with **0 additional operators** and the exact same size (`274.751 B` / `375.352 B`).
- **Structural advantage in `mimic`:** In `g1-walk`, `g1-run` or `g1-frente`, the leg controller (`0..11`) is usually fragile under gradient perturbations. The per-slice residual adapter guarantees mathematically that `Δa[0..11] ≡ 0` at step 0 and throughout fine-tuning, removing the need for rigid JavaScript rules like `policy.js:688-694`.
- **Limitation for `stand`:** If the torso tilt in `stand` requires adjusting stance width or hip/ankle compensation (`0..11`) at the same time when receiving `250–350 N` pushes, isolating only `12..14` prevents that leg-waist re-coordination.

#### (c) Frozen Trunk + Selective Head Tuning (`L6`: `64 → 29`)
- **Mechanism:** Freeze `RunningNorm`, `L0`, `L2` and `L4`, and update only the weights and biases of `L6` (`1.885` total parameters, or `195` columns for the waist / `910` columns for the arms).
- **Why it has an expressivity ceiling:** Layer `L6` can only form linear combinations of the 64 neurons of `L4`. When the original reward function never rewarded fine correction of `waist_roll` nor distinguished a small torso tilt error from a lateral perturbation, the `L4` activations compress or discard that signal. The `probe-velocity` / `walk-vel-seed0` experiment (`experiments.csv:26-27`) already showed in Tridi that when the early layers under-represent a new or suppressed signal, tuning limited to the final layers converges `~10x` slower or stalls.
- **Valid use:** Only to remove a constant *offset* or a small linear gain when activation analysis shows that the error is already linearly predictable from `L4`.

#### (d) LoRA (Low-Rank Adaptation) — Why it gives negligible savings in Tridi
- **Exact parameter arithmetic:** LoRA replaces $W \in \mathbb{R}^{d_{\text{out}} \times d_{\text{in}}}$ with $W + \frac{\alpha}{r} B A$ where $A \in \mathbb{R}^{r \times d_{\text{in}}}, B \in \mathbb{R}^{d_{\text{out}} \times r}$. In an LLM ($d = 4096$), rank $r = 8$ is $16 / 4096 = 0{,}39\ \%$ of the parameters. In Tridi's MLP:
  - Layer `256 → 128`: `32.768` base weights; with $r = 8$, LoRA needs $8 \times (256 + 128) = 3.072$ weights (**`9,4 %`**).
  - Layer `128 → 64`: `8.192` base weights; with $r = 8$, it needs $8 \times (128 + 64) = 1.536$ (**`18,8 %`**).
  - Layer `64 → 29`: `1.856` base weights; with $r = 8$, it needs $8 \times (64 + 29) = 744$ (**`40,1 %`**, and at $r = 16$ it rises to `80,2 %`).
  - Adding up the 4 linear layers of the `stand` actor (`96 → 256 → 128 → 64 → 29`): $r = 4$ trains **`4.084` (`6,0 %`)** and $r = 8$ trains **`8.168` (`12,0 %`)**; in `mimic` (`193 → ...`): $r = 4$ trains **`4.472` (`4,8 %`)** and $r = 8$ trains **`8.944` (`9,6 %`)**.
- **Physical bottleneck (why it does not save real time):** In `training/ppo.py:341-404`, each iteration of `4.096` transitions runs `20.480` MuJoCo physics steps on 8 CPU cores (`~0,40 s` at `~10.300 steps/s`), while 5 epochs × 4 minibatches of forward/backward over an MLP of `~68k–93k` parameters take **`< 5 %`** of the total update time (that is also why training on the MPS GPU was `~10 %` slower than on CPU: `10,1k` vs `11,2k steps/s`). Reducing the actor parameters with LoRA **saves practically zero wall-clock time**, introduces a rank bottleneck, and forces folding $W' = W + \frac{\alpha}{r} B A$ before export so `Gemm` is not duplicated in `onnx-lite.js`.

---

## 3. Recommended Architecture Proposal for Tridi (Per Pipeline)

There is no single winning technique for every case: the architecture must match how physically coupled the failure is.

```text
Failure found in evaluation / web
   │
   ├── Coupled to global balance / legs? (e.g. waist_roll tilt in stand + 250–350 N pushes)
   │      └──► Phase A: Reward Surgery + KL-PPO (β·KL(π_0 || π_θ)) + Adaptive KL LR
   │           • Base: training/runs/stand-300m/step_280000000.pt (last intact 4-world .pt)
   │           • Enable ret_norm, freeze RunningNorm, 4 worlds, std 0.12–0.15
   │           • Estimated cost: 5M–15M steps (~8–25 min on M2 CPU)
   │
   └── Localized in a joint subset? (e.g. arm swing in mimic 15..28 or waist trim 12..14)
          └──► Phase B: Residual Joint-Slice Adapter (obs → h_res=32 → k)
               • Frozen base actor (0..11 legs untouched by construction)
               • Exported with zero-padding in W_out (Gemm → Elu → Gemm → Add)
               • Estimated cost: 2M–6M steps (~3–10 min on M2 CPU)
```

### 3.1 `stand` pipeline (`g1-stand.onnx`, `obs_dim = 96`): Immediate fix for the lateral tilt

1. **Starting point:** resume from `training/runs/stand-300m/step_280000000.pt` (last intact 4-world `.pt` checkpoint on disk, `worlds=['plano', 'piedras', 'resbaloso', 'viento']`) with an explicit `--worlds plano,piedras,resbaloso,viento`:
   ```bash
   uv run --project training python -m training.ppo \
     --task stand --init training/runs/stand-300m/step_280000000.pt \
     --worlds plano,piedras,resbaloso,viento --sense-velocity --std 0.15
   ```
   - **Critical distinction between artifacts (`step_300000000.pt` vs `step_280000000.pt` vs `stand-300m-step-300000000.onnx`):** Stage 4 (`experiments.csv:49`, `--steps 300000000 --no-export` without `--worlds`) **overwrote** `training/runs/stand-300m/step_300000000.pt` with `worlds=['plano']` weights identical to `g1-stand.onnx` (`diff = 0.000000`). Meanwhile, `training/runs/stand-300m/stand-300m-step-300000000.onnx`/`.json` (`worlds=["plano","piedras","resbaloso","viento"]`) survived only as the exported ONNX of stage 3 (not loadable as a `.pt` checkpoint in `ppo.py`). Do not use `step_300000000.pt` as a base assuming a 4-world initialization.
2. **Reward surgery in `training/env.py` (`G1Env.reward()`):**
   - Add a specific penalty on waist roll and on `torso_link` verticality (not only the pelvis): e.g. a multiplicative or additive exponential component over `qpos[7 + 13]` (`waist_roll_joint`) and the lateral projection of gravity in the `torso_link` body (`env.py:298-307`), keeping the file's positive/bounded design rule.
3. **PPO stabilization (`training/ppo.py`):**
   - Enable `ret_norm.update()` for `task == "stand"` (removing the `if task != "stand"` skip in `ppo.py:380`, or pre-filling `ret_norm` for 1–2 rollouts before updating weights) to bring `grad_norm` down from `15,96–171,33` to `< 2`.
   - Freeze `model.norm` (`RunningNorm`) during fine-tuning.
   - Add an explicit `beta * kl_to_init` term (`β ≈ 0.05–0.15`) relative to `π_0` together with `Adaptive KL LR` (`KL_TARGET = 0.01`), opening `--std 0.12–0.15`.
4. **Acceptance criterion (*Measured in Tridi*):**
   - `|waist_roll_joint| < 1,0°` and `|torso_lateral_tilt| < 1,0°` at rest `0..20 s` from `home_qpos`, keeping `4/4` recoveries from `250 N` pushes and the declared coverage `"worlds": ["plano", "piedras", "resbaloso", "viento"]` in `g1-stand.json`.

### 3.2 `mimic` pipeline (`190/193`-dim): Arm/hand fix and replacement of the JS patch

1. **Problem to solve:** avoid retraining full locomotion or dance policies from scratch (`10M–30M` steps) every time `g1-run` or `g1-walk` shows stiff arm swing or waist drift, and eventually remove the manual overrides in `physics/src/policy.js:688-694`.
2. **Recommended architecture (Residual Joint-Slice Adapter):**
   - Keep `base_actor` and `RunningNorm` frozen.
   - Create a residual `ResidualSliceHead(obs_dim, h_res=32, indices=[15..28])` (or `[12..14]` for the waist, `[12..28]` for the full upper body) with `nn.init.zeros_` on its final projection.
   - Train only the residual (+ the `critic` and `ret_norm`) using the corrected arm/waist posture reward on `MimicEnv`. In **2M–6M steps (`~3–10 min` on M2 CPU)**, the legs (`0..11`) keep 100 % of their stability against pushes and uneven terrain.
3. **ONNX export compatible with browser and MCU:**
   - When exporting in `training/export.py`, statically expand `W_out` (`14 × 32 → 29 × 32`) and `b_out` (`14 → 29`) with zero rows for the frozen indices, and add it to the base `actor` before multiplying by `ACTION_SCALE = 0.25`. The resulting graph uses only `Gemm`, `Elu` and `Add`, and runs unchanged both in `physics/src/onnx-lite.js` (`< 1 ms` in the browser) and in `training/export_mcu.py` (`C99` without heap).

---

## 4. Executive Conclusion

1. **It is fully viable** to fix specific policy failures in Tridi incrementally, with an estimated **85–97 % compute saving** compared with retraining from scratch (`~8–25 min` vs `~9,45 h`).
2. **For `stand` (`waist_roll` tilt), the best solution is Reward Surgery + KL-PPO (`L_KL`) + Adaptive KL LR**, fixing the `ret_norm` bug in `ppo.py:380` and keeping the 4 worlds.
3. **For `mimic` (arms/hands and waist), the best solution is a Residual Joint-Slice Adapter** with static zero-padding in the ONNX export, guaranteeing exact leg preservation and 100 % compatibility with the 17 operators of `onnx-lite.js` and `export_mcu.py`.
4. **LoRA and a pure Frozen Trunk are ruled out** as main strategies: the first because of unfavorable arithmetic in small MLPs (`~68k–93k` params) whose run time is dominated (`> 95 %`) by MuJoCo on CPU, and the second because of its expressivity ceiling shown in the `widen` case (`~10x` slower).
