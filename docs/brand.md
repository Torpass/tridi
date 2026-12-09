# Brand and Visual Identity Manual — Tridi (November 2026)

> **Full Official PDF (25 pages, designed by José Alejandro):** [`docs/pitch/tridi-brand-manual.pdf`](pitch/tridi-brand-manual.pdf)  
> **Official Pitch Deck (Platanus Hack 26):** [`docs/pitch/tridi-pitch.pdf`](pitch/tridi-pitch.pdf)

Tridi is a deep tech brand for the teams that build and train robots and physical plants. Its visual identity —designed in the original manual by **José Alejandro**— works like a lab instrument: dark, precise, with a single accent color (`Signal #C8FF2E`) and with the live product —the robot or the plant in MuJoCo physics simulation— as the main image.

---

## 1. The Symbol and the Wordmark

- **Concept:** A person turned into 3D data for a robot.
  - The **cube** seen from above in three shades of Signal represents the "3D" in the name.
  - Its **three inner edges** are, at the same time, the raised arms and the spine of a person.
  - The **head** is a circular joint on the top face and the **chest** is a square joint at the central vertex (just like the keypoints that `Capture` extracts from a video).
- **Wordmark (`tridi`):**
  - Always lowercase, **Inter Tight Bold (700)** with tracking `-0.015em` (`-1.5%`).
  - The i's do not use the font's round dot: they use the dotless `ı` (`U+0131`) and a custom `0.15em` square in Signal color (`#C8FF2E` on a dark background, or Signal 3 `#6B8F0E` on a light background).
- **Minimum sizes and clear space:**
  - Free margin around it equal to `x` (the height of the cube's top face).
  - Horizontal: `24 px` tall on screen (`8 mm` printed). Below `24 px`, use only the symbol (`16 px` favicon).

---

## 2. Color Palette (`web/src/style.css`)

**Approximate ratio:** `70% Graphite · 22% Ink · 8% Signal`.

### Brand Colors
| Name | Hex | RGB | CSS Variable | Use |
| :--- | :--- | :--- | :--- | :--- |
| **Graphite** | `#08090B` | `8 · 9 · 11` | `--bg` | Base background for everything |
| **Signal** | `#C8FF2E` | `200 · 255 · 46` | `--signal` | Single accent: primary buttons, keypoints, whatever is touched or live |
| **Signal 2** | `#9FD61C` | `159 · 214 · 28` | `--signal-2` | Left face of the cube |
| **Signal 3** | `#6B8F0E` | `107 · 143 · 14` | `--signal-3` | Right face of the cube and the i dots on a light background |
| **Ink** | `#F1F3EE` | `241 · 243 · 238` | `--ink` | Main text and light backgrounds |

### Interface Colors
| Name | Value | CSS Variable | Use |
| :--- | :--- | :--- | :--- |
| **Deep background** | `#0F1112` | `--bg-deep` | Panels on top of Graphite |
| **Scene** | `#2B3034` | `--scene` | Background of the 3D scenes |
| **Soft ink** | `#A9ADA4` | `--ink-soft` | Secondary text |
| **Muted** | `#7D8279` | `--muted` | Labels and hints |
| **Line** | `Ink at 12%` | `--line` | Borders and dividers |
| **OK** | `#6FCF8A` | `--ok` | Correct states |
| **Error** | `#FF6A5A` | `--error` | Errors and alerts |

---

## 3. Typography

Both families are free (OFL license) and load from `@fontsource-variable`:

1. **Inter Tight** (`Regular 400`, `Medium 500`, `Semibold 600`, `Bold 700`): Compact grotesque for headlines, text and buttons.
   - Headlines: `Inter Tight 600`, uppercase, tracking `-2.5%`, second line in Signal (`#C8FF2E`).
   - Body text: `Inter Tight 400`, `17 px`, line height `1.5`, Soft ink (`#A9ADA4`).
   - Buttons: `Inter Tight 600`, `13 px`, uppercase, tracking `+6%`, square `4 px` corners.
2. **Geist Mono** (`Regular 400`, `Medium 500`): Monospace used only for what is measured: numbers, units (`N`, `cm`, `s`, `Hz`, `fps`), labels and telemetry (`11–12 px`, uppercase, tracking `+6%`).

---

## 4. Visual Principles and Incorrect Uses

1. **A single accent:** A single-tone base, cool grays, and Signal (`#C8FF2E`) only for what is touched or measured. No color gradients.
2. **The product is the image:** The live MuJoCo simulation of the robot replaces any stock photo or illustration. If something moves on screen, it is the robot or the data.
3. **Numbers instead of adjectives:** `"4 out of 4 pushes of 250 N"` instead of `"robust"`. Every figure with its source in the repository.
4. **Square corners:** Radii of `2 px` and `4 px`, never pills (`border-radius: 999px`). Square keypoints.
5. **Forbidden on the logo:** Do not add shadows/glows, do not tilt/rotate, do not invert the symbol–text order, do not change colors, do not use outline only, do not stretch, and never use the `i` with a round dot.
