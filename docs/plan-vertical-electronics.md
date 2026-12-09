# Future Vertical Plan — Tridi Electronics (Archived until the electrical engine is built)

> **Status (November 26, 2026):** Temporarily removed from public navigation (`trytridi.com` shows only the 3 verticals with documented real cases: **Humanoids**, **Rovers** and **Industrial**). This document keeps all the product context, the reference sent by **Pastor** and the visual standards agreed with **Juan**, so we can pick the vertical back up without repeating explanations.

---

## 1. Vision and Pastor's Reference (`Orbe`)

Pastor shared the **Orbe** reference (Alejandro Wurts) as the north star for what **Tridi Electronics** should do:

- **Reference links:**
  - Web: `https://orbefab.com/orbe`
  - Open-source repo: `https://github.com/orbefab/orbe`
  - LinkedIn post: `https://www.linkedin.com/feed/update/urn:li:activity:7530655129960804352/`
  - Screenshot saved in the repo: [`referencias/ref-orbe-electronics.jpg`](referencias/ref-orbe-electronics.jpg)
- **Core proposal (reference quote, translated from Spanish):**
  > *"Open source simulator for digital circuits and electronics, designed for your favorite AI to use from the terminal. It builds the circuit, tests it and tells you if something is going to fail before you build it. It calculates real voltages and currents, and warns you about things like 'careful, this LED is going to burn out'. Every part comes with its 3D model and its limits. It supports Arduino Nano and Uno, ESP32 is coming soon. Your agent tests it first, and you build it once you know it works."*
- **How it fits in Tridi:**
  - It extends Tridi's deterministic principle (*"AI reasons about the topology; deterministic code validates the physics and the control"*) to the electrical layer before compiling MuJoCo twins and C99/PLC firmware.
  - It connects directly with **Rovers** (`Luigi Lab 3/4`) and **Industrial** (`PLC S7-1200`), closing the loop: **Valid electrical circuit → 3D MuJoCo physics → Deterministic firmware**.

---

## 2. Deterministic Base that ALREADY Exists Today in the Repo

Before building the circuit/voltage solver, we already have:

- **`physics/components/catalog.json`** (P-1 catalog with 14 3D MuJoCo scenes):
  - **MCUs:** `Arduino UNO R3 (ATmega328P)` (`5.0 V`, `2048 B` SRAM, `Timer1` conflict on `D9/D10` with `<Servo.h>`, `INT0/INT1` vs `PCINT`), `ESP32 DevKit V1` (`3.3 V`, `LEDC PWM`, `I2C 21/22`), `PLC S7-1200` (`24.0 V DC`).
  - **Drivers:** `L298N` (`1.4 V` drop, `2.0 A` max) vs `TB6612FNG` (`0.2 V` drop, `1.2 A` max).
  - **Actuators and sensors:** `TT Gearmotor` (`deadzone_pwm: 115`), `SG90 Servo`, `NEMA 17`, `HC-SR04` (`pulseIn` `47.1 ms` vs `ISR`), `APDS-9960` (`0x39` / clones `0x9E`), `CNY70`.
- **Active validation today:** `validateHardwarePinout` and the `.ino` parser in `physics/src/assembler.js`.

---

## 3. What to Build Before Publishing `/electronics` Again

Do not publish the vertical in the navbar again until we have at least 1 documented real case and the real electrical solver:

1. **Real electrical solver (CLI / agent + browser):**
   - Deterministic netlist graph (nodes, sources, resistors, LEDs, buttons, MCU pins) with real calculation of voltages and currents per branch (nodal / lightweight SPICE).
   - Automatic check of limits per component (LED max current `20 mA`, H-bridge drop, logic levels `3.3 V / 5 V / 24 V`, brownout budget and thermal derating).
   - Interface designed for agents from the terminal (structured CLI/JSON with clear diagnostics like `"LED_RED: 68 mA > 20 mA max"`).
2. **Documented physical case (equivalent to `luigi-sim2real-case.md`):**
   - At least 1 real circuit built on Arduino UNO / Nano or ESP32, validated first in the simulator and then on a physical breadboard.

---

## 4. Visual Standard and Checklist for the Future `/electronics` Landing (Juan's Exact Feedback)

When `/electronics` is reactivated, these decisions validated by Juan are mandatory (in `web/src/landing/electronics/`):

- **Clear, readable 3D scene in the Orbe style:**
  - Bright 3-point studio lighting over a graphite grid (`#13171e`), **never** a dark scene where the board gets lost in shadows.
  - Recognizable blue **Arduino UNO R3** (USB-B, DC jack, DIP-28 ATmega328P, headers, silkscreen) + **white 400-point breadboard** + **curved 3D jumper wires** with DuPont connectors + **dome LEDs** in a live sequence + **axial resistors** + pressable **tactile button `@btn1`** with a projected label.
- **Truly interactive hero (zero passive scroll buttons):**
  - Primary button `.btn.btn-signal.hero-push` (`Pulsar @btn1 [ESPACIO]`) that physically presses the button in 3D.
  - Secondary button `.btn.btn-ghost` (`Simular fallo LED` / `Restaurar 220 Ω`, the Spanish UI labels for "Simulate LED failure" / "Restore 220 Ω") that triggers the overload alert live (`68 mA > 20 mA max`) + compact terminal (`car: RED | walk: GO`).
- **1:1 parity with `/` (`landing.css` + `style.css` — zero duplicated components):**
  - Use `<div class="landing el-landing">` to inherit exactly `.film`, `.film-hud`, `.sim-readout` (same component with `ⓘ` and the `t` clock), `.btn` / `.btn-signal` / `.btn-ghost` (same button typography) and `.panel`.
  - Chapter cards anchored at the top at `--card-top` (same locket as Capture/Gym/Policy on `/`), never vertically centered.
  - Last item of technical lists without a bottom divider (`border-bottom: 0`).
  - Reconnect in `web/src/navigation.js` (`VERTICALS` + `VERTICAL_COPY`), `web/src/strings-navigation.js`, `web/src/router.js` (`ROUTES` + `LANDING_ROUTES`) and `web/scripts/check-i18n.mjs`.
