# Plan v3 — Tridi Hardware Assembler & Self-Serve Sim-to-Real

**Date:** November 9, 2026  
**Authors:** Juan Villa, Pastor Jiménez, César Martínez, Alejandro Hernández  
**Origin:** Direct learnings after the first physical Sim-to-Real case (`luigi_lab3`), delivery of the new physical design with a servo neck (`luigi_lab4`) and the team's product strategy session.

---

## 1. The key learning and Tridi's real "Aha! Moment"

When we took Tridi from the browser to the real floor with Luigi's robot ([`docs/luigi-sim2real-case.md`](luigi-sim2real-case.md)), we discovered two fundamental truths about the Physical AI market:

1. **The real pain is in the gap between the physical components and the simulation:**
   - Even a simple mobile robot has dozens of physical details that break textbook code: friction dead zone of the TPU tires (`PWM < 115`), the `47,1 ms` block in `pulseIn()` of the `HC-SR04`, I2C clones (`APDS-9960` with `Chip ID = 0x9E`) and timer conflicts in the microcontroller (in `luigi_lab4`, using `<Servo.h>` hijacks the ATmega328P's `Timer1` and turns off PWM on pins `D9` and `D10`, forcing `ENB` to move to `D6`).
   - Today we did that assembly and calibration by hand for Luigi in one night. **For Tridi to be scalable and sellable to any company or hardware maker, that flow has to happen directly inside the web platform.**
2. **Why Luigi felt that *"it is not how his professor grades it"* (and what it teaches us about the user):**
   - A university student is graded by an academic rubric that expects to see an `if (distancia < 20) girar()` with `delay(350)`. When you hand him a neural network at `50 Hz` with hardware interrupts (`ISR(PCINT1_vect)`) and raw I2C registers, the robot works 10 times better on the floor, but he does not know how to explain it to his professor.
   - **Tridi's "Aha! Moment":** it happens the instant an engineer or builder **uploads their own CAD file (`.zip` / `.stl` / `.step`) + their code (or no code)**, sees their robot come to life with real physics in the browser in under 2 minutes, trains it and downloads a package that **runs on the first try on their real hardware** (with an explainable/modular mode or a pure neural policy, depending on what they need).

---

## 2. What we are going to build: Tridi Hardware Assembler (`#/assembler`)

Turn the handcrafted work we did in `luigi_lab3` into a **self-serve** product inside `trytridi.com`:

### Stage 1 — Hardware Upload (CAD + optional Code)
The user drags in a `.zip` (like the ones Luigi sent us in `LAB3` and `LAB4`) that contains:
- **3D meshes:** `.stl`, `.step`, `.obj` or `URDF`/`MJCF` (e.g. `1_chasis_robot.stl` ... `7_cabeza_sensor_servo.stl`).
- **Code or specification (optional):** an `.ino`, `.py`, `.cpp` file or a description of the components.

### Stage 2 — Part Recognition and Pre-Calibrated Hardware Catalog
The page inspects the 3D parts and the code (if uploaded) and opens an **interactive assembly wizard** that asks or confirms part by part:
- **Chassis and mass distribution:** dimensions, estimated weight, material (`PLA`, `TPU`, aluminum).
- **Actuators and motors:**
  - If it detects differential wheels → motor model (`TT Gearmotor 200 RPM`, `NEMA 17`, `BLDC`), battery voltage (`2S 18650 7.4V`), driver (`L298N`, `TB6612FNG`) and PWM/direction pins.
  - If it detects an extra turret/joint (like `7_cabeza_sensor_servo.stl` in `luigi_lab4`) → servo (`SG90 180°`, `MG996R`), rotation axis and angular range.
  - If it detects a biped/humanoid morphology → automatic mapping of the joints to Tridi's standard skeleton (`G1` / `H1`).
- **Sensors:** location and orientation on the chassis, exact model (`HC-SR04`, `APDS-9960`, `VL53L0X LiDAR`, `CNY70`, IMU) and assigned pins.

### Stage 3 — Automatic Training Inference (With or Without Code)
- **If the user uploaded code (`.ino` / `.py`):** Tridi extracts the pin map, detects hardware bottlenecks (like blocking `pulseIn()`, `delay()` in the control loop or `Timer1` conflicts with `Servo.h`) and trains a policy that meets the code's goal without its blocking.
- **If the user did NOT upload code (only the 3D model):** Tridi infers the training curriculum from the robot's morphology:
  - **Humanoid / Biped:** `1. Standing balance (Stand)` → `2. Push recovery` → `3. Walking / Imitation from video (Tridi Capture)`.
  - **Differential mobile / Explorer (`Lab 3` / `Lab 4`):** `1. Smooth locomotion overcoming static friction` → `2. Active scanning with servo neck (if it has a turret)` → `3. Closed-loop obstacle avoidance`.
  - **Arm / Manipulator:** `1. Joint reach` → `2. Grasping with dry and slippery friction`.

### Stage 4 — Sim-to-Real Compiler and Dual Delivery
When MuJoCo training finishes, `#/delivery` delivers:
1. **MuJoCo Digital Twin (`robot.xml` + `scene.xml`)** ready to test live in the browser or connect over **WebSerial USB**.
2. **Neural policy (`policy.onnx` + `policy.json`)** ready to run at `50 Hz`.
3. **Native Non-Blocking Firmware (`.ino` / `.c` + Calibration Guide):**
   - Clean C/Arduino code, commented line by line (so any engineer or student understands each block and can defend or tune it), with preconfigured hardware interrupts and PWM dead-zone compensation.

---

## 3. First test case for the Assembler: `luigi_lab4` (Explorer Robot with Active Scanning)

We already archived in the repository ([`physics/models/luigi_lab4/`](../physics/models/luigi_lab4)) all the files from Luigi's **Lab 4** to use it as the Assembler's case zero:

- **What changes compared to `luigi_lab3`:**
  - It adds a **7th CAD part** ([`7_cabeza_sensor_servo.stl`](../physics/models/luigi_lab4/assets/7_cabeza_sensor_servo.stl)): a rotating turret driven by an **SG90** micro-servo on pin `D9` (a "neck" that turns from `0°` right to `180°` left, passing through `90°` forward).
  - Since `<Servo.h>` uses `Timer1` (disabling PWM on `D9` and `D10`), the `L298N` H-bridge switches to `ENA=D5, IN1=D7, IN2=D8` (left) and `ENB=D6, IN3=D11, IN4=D12` (right), while the `HC-SR04` moves to `TRIG=D2, ECHO=D3` (both pins with native external interrupt `INT0` / `INT1` on the Arduino UNO).
  - **Perfect opportunity for Tridi:** in the Lab 4 base code ([`LAB4_Autonomous_Explorer_Robot.ino`](../physics/models/luigi_lab4/firmware/LAB4_Autonomous_Explorer_Robot.ino)), the robot has to **stop dead and wait `700 ms` without moving** every time it moves the neck to look to the sides. With a Tridi policy on `luigi_lab4`, the servo can scan continuously while the robot keeps rolling with smooth differential turns and uses `INT1` (`D3`) without stopping the 50 Hz loop.

---

## 4. Proposed execution order (Next Steps on `main`)

| Step | Owner | Deliverable |
| --- | --- | --- |
| **1. Digital twin and policy for `luigi_lab4`** | Pastor + Juan | Build `physics/models/luigi_lab4/luigi_lab4.xml` with the neck's revolute joint (`SG90` + `7_cabeza_sensor_servo.stl`), train `luigi-lab4.onnx` (coordinated control of wheels + neck scan angle) and generate the non-blocking `.ino` with `INT1` on `D3`. |
| **2. Hardware component catalog (`physics/components/`)** | Pastor | Define the JSON schema of reusable parts (DC/TT motors, SG90 servos, `HC-SR04` / `APDS-9960` / `CNY70` sensors, `L298N` drivers, G1/H1 joints) with their masses, inertias, dead zones and pins. |
| **3. `#/assembler` screen (MVP Web Assembler)** | César + Juan | Interface where the user uploads their `.stl` + optional `.ino`, views the parts in 3D, answers the component/pin questions and launches the simulation/training in MuJoCo. |
| **4. First Early Adopters with their own hardware** | Ale + Team | Test the self-serve flow with robotics students/labs and teams that have mobile robots, arms or humanoids, to measure the time from "I upload my CAD" to "it runs on my physical robot". |
