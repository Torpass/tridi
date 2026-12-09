# Tridi's first physical Sim-to-Real case: Luigi's Explorer Robot (`luigi_lab3`)

**Date:** November 7, 2026  
**Place:** Alejandro's house (in-person meeting with Luigi D'Aquaro)  
**Participants:** Juan Villa, Alejandro Hernández, Luigi D'Aquaro  
**Key files in the repo:**
- MuJoCo digital twin and CAD meshes: [`physics/models/luigi_lab3/luigi.xml`](../physics/models/luigi_lab3/luigi.xml), [`scene.xml`](../physics/models/luigi_lab3/scene.xml), [`assets/*.stl`](../physics/models/luigi_lab3/assets)
- Exported ONNX policy: [`training/policies/luigi-lab3.onnx`](../training/policies/luigi-lab3.onnx), [`luigi-lab3.json`](../training/policies/luigi-lab3.json)
- WebSerial USB panel and live twin: [`web/src/screens/simulations.js`](../web/src/screens/simulations.js), [`web/src/stage.js`](../web/src/stage.js)
- Final Arduino UNO firmware (50 Hz inference + sensor drivers in C): [`physics/models/luigi_lab3/firmware/robot_gestures.ino`](../physics/models/luigi_lab3/firmware/robot_gestures.ino)

---

## 1. Why this milestone matters (Product, Sales and YC)

At **Platanus Hack 26 Caracas** (October 23–25, 2026, Yummy's offices), we built the first version of **Tridi** on a clear premise: *ChatGPT had the whole internet to train on, but robots do not have a massive dataset of physical motion*. During the hackathon we showed the flow in software (video → 3D skeleton → physics simulation in MuJoCo → ONNX policy), but the hardest question any investor or robotics buyer asks was still open:

> **"Does this only look nice in the browser, or can it really move a physical robot in the real world?"**

Although Tridi's main commercial focus is humanoid robots (`Unitree G1`, `Unitree H1`), the first real physical hardware we had direct access to was **Luigi D'Aquaro's Lab 3 differential-drive explorer robot** (a 3D-printed chassis with two yellow TT gear motors, TPU tires, an `L298N` H-bridge, a 2S `18650` `7.4 V` battery, an `HC-SR04` ultrasonic sensor, an `APDS-9960` I2C optical sensor and an `Arduino UNO / ATmega328P` microcontroller).

The goal of the November 7 session was to **run Tridi's full pipeline end to end on Luigi's robot in a single night**:
1. Take the robot's real CAD design and build its **exact physical digital twin in MuJoCo**.
2. Export a **neural policy in ONNX format (`luigi-lab3.onnx`)** that controls its actuators at `50 Hz` (`every 20 ms`).
3. Connect the browser (`Simulations` in Tridi Web) over **WebSerial USB** to the physical robot so the simulation and the real robot move in sync.
4. **Compile and embed Tridi's policy directly inside the robot's microcontroller** so it can be unplugged from the USB cable, put on the floor, switched on, and shown to navigate and avoid real obstacles on its own.

**Result:** The physical robot drove 100 % autonomously for more than 2 continuous minutes on the living-room floor (`IMG_2316.MOV`), running the smooth curves of Tridi's policy at `50 Hz` and avoiding shoes, furniture, sofas and cables in closed loop without a single crash.

---

## 2. How we built each stage (Technical Step by Step)

### Stage 1: From CAD (`build123d` / STL) to the Digital Twin in MuJoCo
- Luigi had the parametric model of his robot in Python (`cad/model.py`) and the **6 real STL parts** he 3D-printed:
  1. `1_chasis_robot.stl` (main chassis in matte black PLA)
  2. `2_soporte_motor_x2.stl` (TT motor mounts)
  3. `3_patin_delantero.stl` (low-friction front support skid)
  4. `4_bandeja_protoboard.stl` (white top tray)
  5. `5_rin_x2.stl` (yellow 5-spoke rims)
  6. `6_llanta_x2_TPU.stl` (black treaded tires in flexible TPU)
- We imported the 6 STL meshes into [`physics/models/luigi_lab3/luigi.xml`](../physics/models/luigi_lab3/luigi.xml) at scale `0.002` (`2x` for a clear view in the scene), placing the real electronic components precisely (green `18650` battery pack at the bottom, blue `Arduino UNO`, red `L298N` with black heatsink, white breadboard with switch and `100 µF` capacitor, `HC-SR04` at the front and purple `APDS-9960` module on top).
- We modeled the two actuators as differential velocity motors (`vel_left_wheel`, `vel_right_wheel`) with the real physical limit of the TT motors (`200 RPM` = `20.94 rad/s`, `ctrlrange="-20.94 20.94"`).

### Stage 2: ONNX Policy (`luigi-lab3.onnx`) and Inference Engine in the Browser
- We exported the policy [`training/policies/luigi-lab3.onnx`](../training/policies/luigi-lab3.onnx) (`obs_dim = 15`, `nu = 2`, `sense_velocity = true`), whose observation reads the chassis orientation, linear/angular velocity and the position/velocity of the two wheels (`theta_L`, `theta_R`).
- We extended our lightweight runtime [`physics/src/onnx-lite.js`](../physics/src/onnx-lite.js) to support the math operators `Tanh`, `Relu`, `Sin`, `Cos`, `Identity` and `MatMul`, and fixed the `byteOffset` alignment in `Float32Array` when reading embedded tensors in Node and in the browser.

### Stage 3: Bidirectional Digital Twin over WebSerial USB (`9600 baud`)
- In [`web/src/screens/simulations.js`](../web/src/screens/simulations.js) and [`web/src/stage.js`](../web/src/stage.js), we added the **Arduino UNO — live USB (`#arduino-box`)** panel, shown when **Luigi's Robot (Lab 3)** is selected.
- Using Chrome's **WebSerial** API at `9600 baud` (`/dev/cu.usbserial-11230`), we got communication in both directions:
  - The web interface buttons (`⬆️ Forward (F)`, `⬇️ Reverse (B)`, `⬅️ Turn Left (L)`, `➡️ Turn Right (R)`, `⏹ Stop (S)`, `🤖 ONNX Patrol`) move the physical robot's wheels and the 3D model in MuJoCo at the same time.
  - The telemetry the Arduino sends over USB (`Dist: ... | ProxIR: ... | Accion: ...`) updates the live status on Tridi's screen.

---

## 3. The 5 Real Sim-to-Real Problems and How We Solved Them

Going from the simulation to the physical robot on the floor uncovered **5 real hardware problems** that never show up in a pure simulator:

### Problem 1: AVR compiler (`avr-g++`) on an Apple Silicon (M2) Mac + busy port
- **Symptom:** Compiling in the Arduino IDE gave `fork/exec .../avr-g++: bad CPU type in executable`, and uploading the code gave `Resource busy` on `/dev/cu.usbserial-11230`.
- **Cause and fix:** Arduino's `avr-gcc` tools are built for `x86_64` and needed **Rosetta 2** on macOS (`softwareupdate --install-rosetta --agree-to-license`). The `Resource busy` error happened because the Chrome tab kept the WebSerial port open; reloading the tab frees the descriptor so `arduino-cli` / Arduino IDE can upload the binary.

### Problem 2: Fitting in 2 KB of RAM (Transpiling ONNX to native C at 50 Hz)
- **Symptom:** An Arduino UNO (`ATmega328P`) has only **2 KB of RAM** and **32 KB of Flash**; loading an `.onnx` interpreter at runtime is impossible.
- **Fix:** We transpiled the math graph of `luigi-lab3.onnx` directly into a C function ([`pasoPolicyTridi()`](../physics/models/luigi_lab3/firmware/robot_gestures.ino)) that runs every `20 ms` (`50 Hz`), integrating the wheel odometry (`thetaL += ctrlL * 0.02f`) and computing the continuous differential velocities while using only **22 % of RAM (`461 bytes`)** and **29 % of Flash (`9.5 KB`)**.

### Problem 3: Static-friction dead zone of the TT motors on the floor
- **Symptom:** In MuJoCo, sending `3 rad/s` turns the wheel smoothly. On the physical robot with the `L298N` H-bridge and `2S` battery, any `PWM < 110` only makes the motor hum without overcoming the static friction of the TPU tires on the ceramic floor.
- **Fix:** We implemented `radsToPwm(float w)`, mapping the policy's useful range (`[1.2 .. 20.94] rad/s`) to the `L298N`'s effective torque range (`PWM [115 .. 200]`), which gives continuous differential curves without any wheel getting stuck.

### Problem 4: The `HC-SR04` ultrasonic sensor's `pulseIn()` blocked the 50 Hz cycle for `47.1 ms`
- **Symptom:** When we measured the `HC-SR04`'s `ECHO` pin (`A1`) with electronic diagnostics, we found that when it gets no echo (or when its `5V` line drops), the sensor holds the `ECHO` pin `HIGH` for exactly **`47,136 µs` (`47.1 ms`)**. Using `pulseIn()` froze the processor for more than twice a neural cycle (`20 ms`), and triggers every `30–50 ms` also collided with the previous pulse that was still `HIGH`.
- **Fix:** We removed `pulseIn()` entirely and programmed the **ATmega328P's pin-change hardware interrupt (`ISR(PCINT1_vect)` on `A1 / PCINT9`)**. The processor measures the pulse width in the background in `0.01 ms` without ever blocking the `50 Hz` loop, and only fires `TRIG` (`A0`) every `70 ms` if `ECHO == LOW`.

### Problem 5 (The key finding): The purple `APDS-9960` sensor was a clone with `Chip ID = 0x9E`
- **Symptom:** In the first floor tests, when someone put a hand in front of it or it got close to a sofa, the robot kept going straight and crashed. Also, in gesture mode, the `apds.readGesture()` function of the `SparkFun_APDS9960` library has an internal `while(1)` that blocked the Arduino while waiting for a hand to finish a gesture.
- **Live diagnosis over USB:** We wrote an I2C scanner that read the sensor's ID register `0x92` at address `0x39`. The chip returned **`0x9E`**. The official SparkFun library only accepts `0xAB` or `0x9C` (and the patch known from forums only added `0xA8`), so **`apds.init()` always returned `false` and silently left the sensor off**.
- **Final fix:**
  1. We removed the dependency on the `SparkFun_APDS9960` library and programmed the `0x9E` chip **directly through I2C registers (`0x39`) with `<Wire.h>`** and a hardware timeout (`Wire.setWireTimeout(3000, true)`).
  2. We configured it as a **continuous non-blocking Infrared Radar at `40 Hz`** (register `PDATA = 0x9C`, `16 µs × 10` pulses, `4X` gain, `100 mA` current), which reads optical proximity in `0.2 ms` without any `while(1)`.
  3. We added **auto-calibration at power-on**: in `setup()`, the robot measures the open-air infrared reflection for `120 ms` (`baseProxIr ≈ 18–20`) and sets the trigger threshold at `baseProxIr + 8` (`~27`).
  4. We programmed a **4-stage closed-loop avoidance maneuver**:
     - **Stage 1 (`0–160 ms`):** Hard active reverse braking (`PWM -230`) to lock the wheels and kill the inertia before touching the hand or the furniture.
     - **Stage 2 (`160–780 ms`):** Reverse (`PWM -195`), backing up `~20 cm`.
     - **Stage 3 (`780–1460 ms`):** A `~90°` turn in place (`PWM ±200`).
     - **Stage 4 (Closed-loop check):** If the sensor still sees an obstacle ahead when the turn ends (`!caminoLibreTrasGiro()`), it extends the turn in the **same direction** until the path is clear, and then resumes the smooth motion of Tridi's policy.

---

## 4. Recorded Videos and Material for the Web (`~/Downloads/vids`)

| File | Duration / Resolution | Content | Recommended use |
| --- | --- | --- | --- |
| `IMG_2316.MOV` | `2:19` (`1920×1440`, `180 MB`) | **Main video of the Sim-to-Real success:** the robot on the floor running Tridi's policy at 50 Hz, stopping dead and avoiding shoes, furniture, the sofa and cables for more than 2 minutes without crashing. | **Main video of Case Study #1 (Sim-to-Real)** in the Progress / Milestones section of the web (compressed to an ~8 MB H.264 MP4 + a short 20 s clip with the best avoidances). |
| `IMG_2312.MOV` | `1:29` (`4K`, `934 MB`) | Close-up shot of the robot on the table showing the 3D-printed chassis, the Arduino UNO, the L298N H-bridge, the sensors and the connection to the laptop. | Hardware B-roll shot ("Inside the robot") to go with the case study. |
| `IMG_2317.MOV` | `0:20` (`4K`, `171 MB`) | Short intermediate floor test before calibrating the `0x9E` IR radar. | Internal process file (no need to publish it). |
| `demo.mp4` | `2:53` (`1080p`, `25 MB`) | **Tridi's official pitch and demo at Platanus Hack 26 Caracas** (with burned-in English subtitles, cut exactly at the judges' applause at minute `2:53`, before the questions). | **Tridi Origin video (Platanus Hack 26)** in the Progress / History section of the web. |
