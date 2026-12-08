---
persona: Juan
rama: juan/mobile-viewport-and-assembler
sesion: session_01K5zk6vsibA4DMd51NHYHXv
inicio: 2026-12-08 10:40
estado: en curso
---

# Regreso de vacaciones: móvil del landing y canvas del P&ID

## Objetivo

Arrancar diciembre (hasta el 31) en sesiones largas: (1) landing en iPhone 15 con las tarjetas flotando a media pantalla, (2) canvas del Assembler que se queda chiquito con el plano real de ZAKA (`0713(HAR)-EA-EH-EH-EH00-02D-0-0.A.dwg`, 449 tags · 448 líneas), (3) Mac nueva sin Node ni Whisper para transcribir los audios del grupo, (4) cámara del teléfono por QR con lag.

## Qué se hizo

- **Móvil (`web/src/landing/landing.css`, `rovers/rovers.css`, `industrial/industrial.css`):** en teléfonos cada capítulo mide `100lvh` (viewport grande, barra de Safari escondida) y el marco `.sticky` mide `100dvh` (viewport visible). Antes ambos eran `100svh`: con la barra colapsada sobraban ~120 px bajo la tarjeta y asomaba el capítulo siguiente (capturas de Capture, Gym y Policy). El canvas `.film` ya era `100lvh` y no cambia: sin saltos de scroll ni frame negro.
- **Canvas del P&ID (`physics/src/pid_diagram.js`):** el lienzo crece con la planta (área ≈ 1 celda legible por tag, respetando el aspecto del plano) en vez de 940 × 660 fijo; swimlanes con filas por columna ∝ √n y carriles empaquetados por su ancho real; 28 pasadas de relajación sobre 300 tags. SVG con `data-w`/`data-h`.
- **Visor pan/zoom (`web/src/pid-viewport.js`, nuevo; `screens/assembler.js`, `assembler.css`, `strings/assembler.js`):** arrastrar para moverse, pellizco o Ctrl/Cmd + rueda para zoom (la rueda sola sigue bajando la página), botones + / − / Ajustar / pantalla completa, % de zoom, la cámara sobrevive a los re-render por `innerHTML`, y un tag elegido desde las tablas se centra y hace zoom. Un arrastre que termina sobre un nodo no lo selecciona. Impresión: sin transform. ES/EN.
- **Toolchain de la Mac:** se instala global (Homebrew, Node, Whisper local, LibreDWG), fuera del repo; no queda script en `scripts/`.

## Qué funcionó

- Layout con nodos sintéticos (mismo generador, antes vs. después, contando pares de símbolos a < 40 × 34 px): 449 tags con coordenadas **1.231 solapes → 0** (lienzo 2.769 × 1.708), 449 sin coordenadas **3.036 → 0** (3.246 × 1.202), 1.200 tags **9.821 → 0** en 61 ms. 8 y 37 tags sin cambios de forma (940 × 410 / 1.183 × 660). 0 nodos fuera de límites.
- `node --check` de `pid-viewport.js`, `pid_diagram.js` y `assembler.js`.

## Qué no funcionó

- Sin red en los sandboxes (pip, npm, Hugging Face, GitHub: 403 por allowlist) y la Mac sin Node: no se corrieron `npm --prefix physics run check`, `npm --prefix web run build` ni la E2E, y no se transcribió el audio de Pastor (`WhatsApp Audio 2026-12-03 at 3.04.01 PM.opus`). Todo eso queda para después de instalar el toolchain global en la Mac.
- Los `.dwg` nuevos de ZAKA (`Horno F-404-G 176821.dwg`, `Intercambiadores E-101 A-D 176825.dwg`) son AutoCAD 2018 (`AC1032`): el Assembler solo lee `.dxf`/`.pdf`/imagen; hay que convertirlos (`dwg2dxf`) o aceptar `.dwg` directo.

## Sigue

- Juan: instalar el toolchain global; luego transcribir el audio de Pastor y reorganizar el ROADMAP por vertical (Industrial primero) + compartido.
- Verificar en el navegador (390 × 844 y desktop) móvil + visor, correr checks y E2E, y `scripts/ship.sh`.
- Cámara por QR: medir la latencia real y pasar el relay de HTTP + long-polling a WebSocket / WebRTC.
- Probar los 2 `.dwg` nuevos convertidos; aceptar `.dwg` en el Assembler (LibreDWG WASM).
