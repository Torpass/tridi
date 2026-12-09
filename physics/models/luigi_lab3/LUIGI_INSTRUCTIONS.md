# Autonomous Explorer Robot — Sim-to-Real Integration with Tridi (Lab 3)

**Robot authors:** Luigi D'Aquaro / Jorge Younes  
**Sim-to-Real integration and 50 Hz Policy:** Tridi (`luigi-lab3.onnx`)

---

## 📦 What this folder includes

1. **`robot_gestos/robot_gestures.ino` (THE MAIN FILE):**
   - It is the final code your Arduino UNO already has loaded right now.
   - It includes **Tridi's neural policy running at 50 Hz (every 20 ms)** in native C (`pasoPolicyTridi()`), smooth differential PWM control on both wheels (`L298N`), and closed-loop obstacle avoidance in 4 stages (hard active brake → reverse → 90° turn → clear-path check).
   - **It does not require installing any external library** (it only uses `<Wire.h>` and `<math.h>`, which already come with the Arduino IDE).
2. **`robot_gestos_original/robot_gestures_original.ino`:**
   - Exact backup of your original code before the changes.
3. **`tridi_policy/luigi-lab3.onnx` and `luigi-lab3.json`:**
   - The binary `.onnx` file of the neural network exported by Tridi (`obs_dim = 15`, `nu = 2` motors at `20.94 rad/s = 200 RPM`) and its metadata.
4. **`simulacion_mujoco/` (`luigi.xml`, `scene.xml`, `assets/*.stl`):**
   - The physical digital twin in MuJoCo built from the 6 STL parts of your CAD.

---

## 🔍 Important electronic diagnosis of your physical robot (for your Lab 3 report)

By measuring the pins of your Arduino UNO live over USB we found **2 key hardware details** that explain why the standard libraries failed:

1. **Your `APDS-9960` sensor (purple module) has `Chip ID = 0x9E`:**
   - The official `SparkFun_APDS9960` library only accepts `0xAB` or `0x9C` (and even with the common `0xA8` patch it still rejected it, because your chip answers `0x9E` in register `0x92`). That is why `apds.init()` returned `false` and turned the sensor off.
   - **Implemented solution:** In `robot_gestures.ino` we initialize the `APDS-9960` by writing its I2C registers directly at address `0x39` (`writeApdsReg` / `readApdsReg`) in **continuous Infrared Radar mode (`40 Hz`, no blocking gestures)** and with `Wire.setWireTimeout(3000, true)` so the I2C bus can never freeze the Arduino.
   - When the robot turns on, during the first `150 ms` it automatically measures the infrared reflection of open air (`baseProxIr`, approx. `18–20`) and sets the trigger threshold at `baseProxIr + 8`. As soon as you bring your hand close or it gets close to a piece of furniture/sofa, the value rises above the threshold and triggers the avoidance maneuver.
2. **Non-blocking reading of the `HC-SR04` (`TRIG = A0, ECHO = A1`):**
   - Instead of using `pulseIn()` (which stops the processor for up to `47.1 ms` when there is no nearby echo and freezes motor control), we set up the **ATmega328P pin-change interrupt (`ISR(PCINT1_vect)` on `A1`)**. That way it measures the ultrasonic echoes in the background in `0.01 ms` without ever slowing down the network's `50 Hz` loop.

---

## 🛠️ PART 1: How to load or modify it ON YOUR OWN (Without AI)

### How to upload the code from your computer (Windows or Mac)
1. Open **Arduino IDE**.
2. Go to **File → Open...** and open the file **`robot_gestos/robot_gestures.ino`**.
3. **Turn off the black switch on the breadboard (`O`)** and connect the robot to your computer with a USB cable.
4. In Arduino IDE select:
   - **Tools → Board → Arduino AVR Boards → Arduino Uno**
   - **Tools → Port →** your Arduino's USB port (`COM3`/`COM4` on Windows or `/dev/cu.usbserial-...` on Mac).
5. Click the **Upload (`→`, arrow at the top left)** button and wait until it says **Done uploading**.
6. **Test it on the table before letting it go:** With the USB cable still connected and the switch on `O`, bring your hand to `5–10 cm` in front of the purple sensor: you will see **the orange LED (`L`, pin 13) turn on** on the Arduino UNO board.
7. Disconnect the USB cable, put the robot on the floor and move the black switch to **`I` (on)**:
   - The LED blinks for **2 seconds** while it stays still (to give you time to let it go).
   - Then it starts on its own with Tridi's policy and avoids any obstacle.

### Parameters you can easily adjust at the top of `robot_gestures.ino` (lines 29–49)
If you want it to detect obstacles from farther away, turn more degrees or go faster/slower, just change these numbers at the start of the file and press **Upload** again:

- **Front sensor sensitivity (line 149):**
  ```cpp
  umbralProxPeligro = baseProxIr + 8;
  ```
  - If you want it to detect the hand/furniture **from farther away** (more sensitive), change it to `baseProxIr + 5`.
  - If in a very bright room it avoids on its own with nothing in front, change it to `baseProxIr + 12`.
- **Duration of the reverse and the turn when avoiding (lines 45–47):**
  ```cpp
  const unsigned long T_FRENO_SECO = 160;   // ms of hard reverse braking
  const unsigned long T_FIN_RETRO  = 780;   // total ms until it finishes reversing
  const unsigned long T_FIN_GIRO   = 1460;  // total ms until it finishes turning (~90°)
  ```
  - If on the university floor you want it to **turn a wider angle** when avoiding, raise `T_FIN_GIRO` from `1460` to `1650`.
  - If you want it to **reverse a longer distance**, raise `T_FIN_RETRO` from `780` to `1000` (and `T_FIN_GIRO` to `1680`).

---

## 🤖 PART 2: Ready-to-use prompt WITH AI (Claude / ChatGPT / Cursor)

If you want to ask an AI (Claude, ChatGPT, etc.) to add new features or change the robot's behavior **without breaking what already works**, copy and paste exactly this prompt together with the `robot_gestures.ino` file:

```text
Act as an expert engineer in embedded systems (Arduino UNO / ATmega328P) and Sim-to-Real mobile robotics.

Here is the `robot_gestures.ino` file that currently runs and works perfectly on my physical two-wheel differential robot.

CRITICAL HARDWARE CONTEXT THAT YOU MUST NOT BREAK:
1. L298N H-bridge pins:
   - Left motor:  ENA = D5 (PWM), IN1 = D7, IN2 = D8
   - Right motor: ENB = D6 (PWM), IN3 = D9, IN4 = D10
   - Yellow TT gear motors (200 RPM = 20.94 rad/s max). Their dead zone from static friction on the floor is PWM < 115, so `radsToPwm()` maps [1.2 .. 20.94] rad/s to the effective PWM range [115 .. 200].
2. Front I2C sensor APDS-9960 (SDA = A4, SCL = A5, I2C address = 0x39):
   - VERY IMPORTANT!: My physical APDS-9960 module has Chip ID = 0x9E (register 0x92). Do NOT use the `SparkFun_APDS9960` library, because its `.init()` rejects ID 0x9E and also `readGesture()` has a blocking `while(1)`.
   - Always keep the direct I2C register initialization and reading (`writeApdsReg` / `readApdsReg` on 0x39) with `Wire.setWireTimeout(3000, true)` and reading of the `PDATA` register (0x9C) every 25 ms with auto-calibration of `baseProxIr` at startup.
3. HC-SR04 ultrasonic sensor (TRIG = A0, ECHO = A1):
   - It is read in a NON-blocking way through the `ISR(PCINT1_vect)` interrupt on `A1` (`PCINT9`), firing `TRIG` every 70 ms only when `ECHO == LOW` (because when there is no echo its internal timeout lasts 47.1 ms; never use blocking `pulseIn()`).
4. Autonomous brain (`pasoPolicyTridi()` at 50 Hz = every 20 ms):
   - It runs Tridi's exported policy (`luigi-lab3.onnx`): it integrates the `thetaL` and `thetaR` odometry, evaluates the smooth differential oscillator `phase = 0.11 * (thetaL + thetaR)` and, when `hayObstaculo()` triggers (by IR or by ultrasound), runs the closed-loop 4-stage avoidance maneuver (hard active brake -230 PWM -> reverse -> turn in place -> clearance check `caminoLibreTrasGiro()`).

Keeping these hardware rules intact, help me make the following change in `robot_gestures.ino`:
[WRITE HERE WHAT YOU WANT TO CHANGE OR ADD]
```
