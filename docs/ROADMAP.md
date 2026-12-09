# Roadmap Ejecutivo y Estado del Producto — Tridi (Diciembre 2026)

> **Para leer en 3 minutos:** Este es el documento principal de estado de **Tridi (`juanevillam/tridi`)**. Resume cómo funciona nuestro ecosistema sobre **1 motor físico compartido (`MuJoCo` Python + WebAssembly)** y **3 verticales de negocio** (Humanoides, Robots/Mecatrónica y Plantas Industriales P&ID), qué está desplegado hoy en producción (`trytridi.com`) y qué tareas tiene asignadas cada integrante (**Juan, Pastor y Ale**; César dejó el equipo en noviembre de 2026).
> Para detalles de implementación a nivel de código, pines o infraestructura, consulta los manuales de Capa 2 en [`docs/architecture-and-sim2real.md`](architecture-and-sim2real.md) y [`docs/infra-and-security.md`](infra-and-security.md).

---

## 1. Reglas de Oro del Ecosistema y las 3 Verticales de Tridi

1. **Un solo motor físico, tres verticales claramente separadas en producto y UI:**
   - **Vertical 1 · Robótica Humanoide (`Unitree G1` / `H1`):** Su entrada es **video humano** (`#/live` cámara en vivo / teléfono por QR o `#/upload` archivo `.mp4`). Entrega el dataset físico y la política `ONNX` en `#/delivery`.
   - **Vertical 2 · Rovers Autónomos y Mecatrónica (`luigi_lab3` / `luigi_lab4`):** Su entrada son **mallas CAD 3D (`.stl`) + código `.ino`** en `#/assembler`. Audita conflictos de timers/interrupciones (`Timer1` vs `<Servo.h>`, `pulseIn` de `47,1 ms` → `ISR < 4 µs`) y entrega firmware C99 determinista sin memoria dinámica (`training/export_mcu.py`).
   - **Vertical 3 · Plantas Industriales y Celdas PLC (`factory_cell` / `P&ID .dxf & .pdf`):** Validada con el **Ing. José González (ZAKA, C.A. / Rockwell Automation)** ([`docs/reunion-zaka.md`](reunion-zaka.md)). Su entrada es el plano **P&ID de AutoCAD (`.dxf` o `.pdf` vectorial)** en `#/assembler` y entrega en orden estricto de valor industrial: **1. Documentación de Ingeniería `ISA-5.1 / ISA-88` (`FDS` + `.csv` I/O + PDF)**, **2. Simulación 3D interactiva en MuJoCo**, y **3. Archivo plano de bloques tipo "Lego" para PLC** (`Siemens TIA Portal .scl` y `Rockwell Studio 5000 .L5K`).
2. **Principio de Arquitectura (`mus3o`): *"La IA razona la topología; el código determinista ensambla la física y el control"*:**
   - Ningún LLM inventa números flotantes de un XML de MuJoCo ni escribe directo registros críticos de un PLC o Arduino. La IA o el parser lee el input (video, `.stl` o `.dxf`), produce un grafo semántico validado contra nuestros catálogos (`physics/components/catalog.json` e `isa_standard.json`), y nuestros ensambladores deterministas (`assembler.js`, `pid_assembler.js`, `export_mcu.py`, `export_plc.py`) compilan el XML, la documentación `ISA-5.1` y el código de control con paridad numérica comprobada (`max_abs_diff < 1e-5`).
3. **Estándar Visual de Laboratorio (`trytridi.com`):**
   - Todas las simulaciones en `#/simulations` (`Unitree G1`, `Rover Luigi v1`, `Rover Luigi v2`, `Industrial Cell`) corren dentro de entornos 3D de planta/laboratorio con iluminación física, **tags 3D proyectados en tiempo real sobre cada actuador/sensor** y una **barra narradora en vivo de 4 etapas** que explica qué está decidiendo la política en cada instante.
4. **Frontera Estricta de Privacidad (`yc/`):**
   - La carpeta [`yc/`](../yc/README.md) vive exclusivamente en el repositorio privado `juanevillam/tridi` y jamás se sube a ningún mirror público.

---

## 2. Estado Actual de las Superficies y Verticales en Producción

| Superficie / Vertical | Estado Hoy (Noviembre 2026) | Manual Técnico (Capa 2) |
| :--- | :--- | :--- |
| **Infraestructura & Dominio (`trytridi.com`)** | **100% Operativo.** Cloudflare Pages (`tridi-18p.pages.dev`) con deploy automático desde `main`, SSL `Full (Strict)`, TLS 1.3, HSTS `max-age=31536000; includeSubDomains; preload`, `SPF -all`, `DMARC p=reject`, Google Search Console verificado y WAF activo. | [`docs/infra-and-security.md`](infra-and-security.md) |
| **Landing, Verticales y Navegación (`/`, `/humanoids`, `/rovers`, `/industrial`, `/electronics`, `/milestones`)** | **100% Operativo** *(en `main`: `#/` + `#/milestones`; en `juan/studio-overhaul` cambios locales completos sin commit/merge, pendiente de revisión de Juan y `scripts/ship.sh`)*. **En `/`:** abre con Humanoides (`Unitree G1` con `g1-stand` recto), selector de plataforma (`.hero-platforms`), entorno 3D procedural "Año 10000" (`world*.js`, cielo abierto y luminarias 3D sin `.glb`), modo **Tridi Gym** *White-Chamber* (`--gym-wash`), piso radial/hexagonal de telemetría, vector de empuje holográfico (`100–500 N`), **Telemetry Redeploy v2** en 4 fases y pose interactiva en `#policy` (`g1-bailar`/`g1-saludar`, SLERP + `dex3.js` diferido). **Landings dedicadas por vertical (`web/src/screens/vertical.js`):** `/humanoids`, `/rovers` (`luigi_lab3`/`luigi_lab4` + galería CAD/hardware), `/industrial` (`factory_cell` + `Assembler`) y `/electronics` (preview `"Próximamente"`). **Navegación unificada y rutas limpias (`web/src/navigation.js`, `web/src/router.js`):** dos secciones explícitas (`Verticales` + `Herramientas de Studio`) en topbar, cierre (`Hardware is here`) y footer; History API con redirección automática desde `#/...`, anclas `#capture`/`#gym`/`#policy` preservadas, fallback SPA nativo en Vite/Cloudflare Pages (`base: '/'`, `appType: 'spa'`) y **167/167 PASS** en E2E headless Chrome (Tiers 1–5) + **Case Studies** (`/milestones`). | [`docs/architecture-and-sim2real.md`](architecture-and-sim2real.md) |
| **Estudio de Simulaciones 3D (`/simulations`)** | **100% Operativo.** Soporta los 4 modelos físicos en orden lógico (`Unitree G1`, `Rover Luigi v1 — Lab 3`, `Rover Luigi v2 — Lab 4`, `Industrial Cell`), todos con entorno 3D de bahía/laboratorio/planta, etiquetas 3D flotantes de telemetría proyectadas desde coordenadas MuJoCo y narrador en vivo de 4 pasos. | [`docs/architecture-and-sim2real.md`](architecture-and-sim2real.md) |
| **Vertical 1: Humanoides (`data/` + `physics/` + `training/`)** | **100% Operativo.** Captura 2.0 (`GVHMR` cuerpo `smplx_*` + `spine` `[3,6,9,12]` + `WiLoR` manos 3D de 21 puntos), retargeting `< 3,2 cm` con lectura directa `smplx_body_pose`/`smplx_global_orient`, overlays 2D (`2×21` manos + cabeza minimalista), toggle **"Manos (+42 pts)"** en `/camera`, hook físico de dedos `createHandActuatorHook` (`Dex3`/`Inspire` `43`/`51` DoF manteniendo `nu = 29`), 9 políticas ONNX (`g1-stand` recto `< 0,5°` y `4/4` empujones `250 N`, `g1-walk`, `g1-run`, `g1-jacks`, `g1-saludar`, `g1-dedos`, `g1-bailar`, `g1-frente`, `g1-sentarse`, `h1-walk`), entrenamiento multi-clip (`training/multiclip.py`) e investigaciones (`docs/investigacion-*.md`). | [`docs/architecture-and-sim2real.md`](architecture-and-sim2real.md) |
| **Vertical 2: Rovers & Mecatrónica (`luigi_lab3` y `luigi_lab4`)** | **100% Operativo.** Catálogo de 14 componentes con escenas 3D aisladas (`physics/components/catalog.json`), gemelos digitales `luigi_lab3` (`nq=9, nu=2`) y `luigi_lab4` (`nq=10, nu=3` con cuello servo SG90 y cono ultrasónico dinámico), política `luigi-lab4.onnx` (`2.353 B`) y compilador `ONNX → C99 / Arduino (.ino)` (`training/export_mcu.py`) con paridad `0.00e+00`. | [`docs/caso-luigi-sim2real.md`](caso-luigi-sim2real.md) |
| **Vertical 3: Plantas Industriales & P&ID (`/assembler`)** | **100% Operativo (Híbrido OpenRouter + PDFs Escaneados + Esquema 2D Interactivo).** Flujo comercial de 2 pasos (*Subir plano → Recibir documento*), catálogo `ISA-5.1` (`isa_standard.json`, 16 clases + alias reales de planta + nombre e I/O derivados de las letras ISA-5.1 para cualquier otro tag + bloques con atributos `FUNCION + LAZO` de los planos VEPICA/PDVSA de ZAKA, leídos desde `.dwg` convertido a `.dxf`), extractor híbrido para `.dxf`, `.pdf` (vectorial y escaneado con rasterizador lazy `pdfjs-dist` + soporte multipágina) e imágenes `.png`/`.jpg`/`.webp` (`functions/api/pid-analyze.js` + `physics/src/pid_schema.js`, 1 llamada `json_schema` a `anthropic/claude-haiku-5.5` con respaldo `google/gemini-3.1-flash-lite` (antes `google/gemini-2.5-flash`, retirado en dic 2026; cifras medidas con ese modelo): **\$0.0085/imagen** en `3.5 s` y **\$0.0030/DXF** en `3.1 s`, fallback offline `\$0` para DXF/PDF), esquema 2D SVG dinámico ANSI/ISA-5.1 (`physics/src/pid_diagram.js`) sincronizado bidireccionalmente con clic de tags en la tabla `I/O Schedule` y exportación de **1. FDS `ISA-5.1 / ISA-88` (PDF + `.csv` I/O)**, **2. Escena 3D MuJoCo** y **3. PLC `.scl` / `.L5K`**. | [`docs/reunion-zaka.md`](reunion-zaka.md) · [`docs/plan-v4-industrial-y-verticales.md`](plan-v4-industrial-y-verticales.md) |

---

## 3. Cómo se Conectan las Superficies y el Motor Físico (Diagrama ASCII)

```text
                      ┌──────────────────────────────────────────────────────────┐
                      │               trytridi.com (Cloudflare Pages)            │
                      │     Landing (#/) · Simulations (#/simulations) ·         │
                      │     Factory Assembler (#/assembler) · Case Studies       │
                      └─────────────┬──────────────────────────┬─────────────────┘
                                    │                          │
        ┌───────────────────────────▼──────┐            ┌──────▼───────────────────────────────┐
        │   VERTICAL 1: HUMANOIDES         │            │   VERTICALES 2 & 3: CAD / P&ID       │
        │   (#/live · #/upload · #/delivery)│            │   (#/assembler · Factory Assembler)  │
        │   • Input: Video celular / QR    │            │   • Modo A: Planos P&ID (.dxf)       │
        │   • Captura 2.0 (GVHMR + WiLoR)  │            │     → Grafo ISA-5.1 (isa_standard)   │
        │   • PoseClip v2 → RobotMotion    │            │   • Modo B: Mallas CAD (.stl) + .ino │
        └───────────────────────────┬──────┘            │     → Catálogo 14 comp. (catalog)    │
                                    │                   └──────┬───────────────────────────────┘
                                    ▼                          ▼
                      ┌──────────────────────────────────────────────────────────┐
                      │         MOTOR FÍSICO COMPARTIDO (MuJoCo + PPO RL)        │
                      │   • WebAssembly a 500 Hz en navegador + Three.js 60 fps  │
                      │   • Entornos 3D con Tags Flotantes + Narrador en Vivo    │
                      │   • Entrenamiento PPO / DeepMimic a 50 Hz en Python      │
                      └──────┬──────────────────────────┬───────────────────┬────┘
                             │                          │                   │
              ┌──────────────▼─────────┐   ┌────────────▼───────────┐   ┌───▼────────────────────────┐
              │ Entregable Humanoides  │   │ Entregable Mecatrónica │   │ Entregable Planta / PLC    │
              │ • policy.onnx (265 KB) │   │ • export_mcu.py        │   │ • 1. Docs FDS ISA-5.1 (.md)│
              │ • motion.json          │   │ • Firmware C99 (.ino)  │   │ • 2. Escena 3D MuJoCo (.xml│
              │ • dataset.zip (#/deliv)│   │ • Paridad < 1e-5       │   │ • 3. PLC (.scl / .L5K)     │
              └────────────────────────┘   └────────────────────────┘   └────────────────────────────┘
```

---

## 4. Tablero de Tareas Pendientes por Vertical (Solo To-Dos)

> Reorganizado el **8 de diciembre de 2026**: por vertical + compartido (antes iba por persona). Cada tarea dice su dueño. Las completadas viven en [`docs/estado.md`](estado.md) y en [`docs/bitacora/`](bitacora/). **Prioridad: Industrial** (venta a ZAKA, C.A., Venezuela); las otras verticales avanzan en paralelo.

### 🏭 Industrial (prioridad) — P&ID → FDS ISA-5.1 + 3D + PLC

- [x] **`J-Ship` · Juan · Publicado (8 dic, `8ab2c58` → `b1dc640`):** visor P&ID a escala de planta, DWG VEPICA/PDVSA (Horno 121 tags, Intercambiadores 16), defensas de costo de OpenRouter y cambio al modelo `anthropic/claude-haiku-5.5` (el anterior fue retirado).
- [ ] **`J-9` · Juan · Narrativa de control y matriz causa-efecto según el proceso real:** con IA (producción, 8 dic) la narrativa ya es de horno; sin IA (local o si OpenRouter falla) cae en una plantilla de batching falsa para un horno. Derivarlas de los lazos leídos (`TIC` + `TAHH` + `SDV` → pasos y disparos del horno). Detalle en [`industrial-calidad-y-escala.md`](industrial-calidad-y-escala.md) §1.
- [ ] **`J-10` · Juan · Topología real:** unir `LINE`/`LWPOLYLINE` a los símbolos por geometría en lugar de encadenar tags de izquierda a derecha (hoy el HUD lo declara como "conexiones inferidas").
- [ ] **`J-11` · Juan · FDS por capas para planos grandes:** resumen de 1 página + un capítulo por lazo + tablas completas como anexos CSV/Excel (449 tags hoy ≈ 32 páginas de tabla plana).
- [ ] **`J-12` · Juan · Juego de hojas = proyecto:** subir varias hojas, unir tags repetidos y resolver flechas de continuación (así llega una planta completa).
- [ ] **`J-8` · Juan · Aceptar `.dwg` directo en el Assembler — decidido (8 dic): conversión en el servidor.** `POST /convert/dwg` en `data/server.py` llama a `dwg2dxf` (LibreDWG) como programa aparte, devuelve el `.dxf` y borra el archivo; el navegador sigue con el parser de siempre. Sin GPL en la web, US$0. La pantalla avisa que el plano sale al servidor y, si el servidor no responde, pide `.dxf`/`.pdf`. Comparativa en §3 de [`industrial-calidad-y-escala.md`](industrial-calidad-y-escala.md).
- [x] **`P-1` · Pastor + Juan · `OPENROUTER_API_KEY` en Cloudflare Pages (`tridi`)**: activa en producción (confirmado el 8 dic con `GET /api/pid-analyze` → `configured: true`, sin gastar). Reglas para probar sin quemar cuota en [`infra-and-security.md`](infra-and-security.md) §9.
- [ ] **`P-3` · Pastor · Cuenta de OpenRouter:** ponerle un *credit limit* (~US$10) a la llave de Tridi y revisar **Activity** por llamadas ajenas. (La caída de la IA del 8 dic no era la llave: OpenRouter retiró `google/gemini-2.5-flash`; ya se cambió a `anthropic/claude-haiku-5.5` con respaldo.)
- [ ] **`P-4` · Pastor · `sanitizeAiPidSpec` reclasifica tags reales:** con los nodos del Horno devuelve `ZIC-1806G` como `TK-1806G` y `FV` con `sourceLabel` `XV 1806G`, y en la matriz causa-efecto con IA pone `FV-1806G` como tag de todas las filas. Debe respetar el tag y la clase que ya verificó el parser.
- [ ] **`P-2` · Pastor · Plano en 3D desde el plano subido + escena multi-silo (22 silos → 6 empacadoras):** conectar "Abrir simulación 3D" al XML MuJoCo compilado del plano cargado. *Pastor lo está iterando en su viaje (audio del 3 dic).*
- [ ] **`A-1` · Ale · Segunda sesión con el Ing. José González (ZAKA)** con sus planos reales (`0713(HAR)`, Horno F-404-G, Intercambiadores E-101) corriendo en `#/assembler`.
- [ ] **`A-3` · Ale (+ Juan prepara el paquete) · Validación externa del FDS por un ingeniero de instrumentación y control independiente de ZAKA**, con rúbrica (tags, nombres, I/O, narrativa, ¿lo firmaría como borrador?). Mostrarlo **después** de `J-9` y `J-10`.
- [ ] **`A-2` · Ale + Pastor · Unit economics** del reconocimiento IA/VLM por plano dentro del modelo SaaS *Pay-per-Compute*.

### 🤖 Humanoides — video → política ONNX

- [ ] **`J-13` · Juan · Lag de la cámara del teléfono por QR:** medir primero. Hipótesis sin medir: HTTP cada 100 ms por el túnel de Cloudflare + long-polling + un jitter buffer que usa el peor retraso de los últimos 2 s (`data/relay.py`, `data/live/src/relay.js`, `web/src/screens/phone.js`). Luego WebSocket, o WebRTC si el teléfono y la computadora están en la misma red.
- [ ] **`J-14` · Juan · Landing `/` en un iPhone real:** el arreglo de `100lvh`/`100dvh` está verificado en emulación 390×844 (tarjetas terminan en y = 820, siguiente capítulo en 844), pero la emulación no reproduce la barra dinámica de Safari.

### 🛞 Rovers — CAD + `.ino` → firmware C99

- [ ] **`R-1` · Pastor + Juan · `luigi_lab4` y la landing `/rovers`:** pulir el caso real Sim-to-Real ([`caso-luigi-sim2real.md`](caso-luigi-sim2real.md)) y su landing en móvil.

### 🔗 Compartido

- [ ] **`S-1` · Juan (antes con César) · Sistema común de las landings:** tarjetas, móvil y navegación iguales en `/`, `/rovers` e `/industrial`.
- [ ] **`S-2` · Pastor + Juan (antes César) · Catálogo de objetos 3D reutilizable:** que los objetos de las landings (tanques, cintas, silos, válvulas) sean los mismos que usan las simulaciones industriales.
- [x] **`S-3a` · Juan · Servidor de video siempre encendido en la Mac de Juan:** servicio `launchd` (`data/service.sh install`): arranca al iniciar sesión, se reinicia si se cae y evita que la Mac se duerma; túnel forzado a HTTP/2 porque algunas redes bloquean QUIC. Nube (GCP u otra) a evaluar a inicios de 2027.
- [ ] **`S-4` · Juan · `juanevillam/tridi` vuelve a ser público (8 dic) mientras Vercel evalúa la aplicación** (enlazaron este repo). Expuesto hoy: `yc/` (aplicación YC, equity) y `docs/reuniones/` (audio de ZAKA). Decidir: sacar esas carpetas a un repo privado ya, y limpiar el historial cuando haya respuesta. Tras las respuestas de Vercel y YC: repo privado y borrar el espejo `Torpass/tridi`.
- [ ] **`S-5` · Juan + Pastor · Espejo `Torpass/tridi` automático:** `.github/workflows/mirror.yml` sincroniza `main` en cada push (sin `yc/`, `docs/reuniones/` ni workflows). Falta: Juan crea la deploy key y la guarda como secreto `MIRROR_DEPLOY_KEY`; Pastor (admin del espejo) agrega la llave pública con permiso de escritura.
- [x] **`S-6` · Juan · Límite de frecuencia en Cloudflare (8 dic):** la regla gratis ahora es `AI endpoint rate limit`: `POST /api/pid-analyze`, por IP, 3 peticiones cada 10 s, bloqueo 10 s (reemplazó "Leaked credential check", inútil sin login). Probado: la 4.ª petición recibe `error code: 1015`. Es aproximado (Cloudflare cuenta por centro de datos). No se paga Pro.
- [x] **`S-7` · Juan · Dependabot sin PRs automáticos:** alertas activas en todos los repos, *security updates* automáticas apagadas en `tridi` y `platanus-ideas` (como `portfolio`); PR #52 cerrado. Las actualizaciones las hace Juan a mano.
- [ ] **`S-3` · Juan · Auditorías:** correr `/tridi-quality` antes de cada ship.
- [ ] **`J-1` / `J-2` · Juan · Mercado y comunidades:** ejecutar [`plan-ventas-y-comunidades.md`](plan-ventas-y-comunidades.md) y el directorio de prospectos, comunidades y labs.
