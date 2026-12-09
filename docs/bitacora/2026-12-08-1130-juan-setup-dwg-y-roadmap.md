---
persona: Juan
rama: juan/mobile-viewport-and-assembler
sesion: bf0788e0-912f-4f65-be8c-729140b6b238
inicio: 2026-12-08 11:30
estado: en curso
---

# Mac nueva, verificación de la rama, DWG reales de ZAKA y ROADMAP por vertical

## Objetivo

Seguir el handoff de regreso: dejar la Mac nueva lista, transcribir el audio de Pastor, verificar en el navegador lo de la sesión anterior ([`2026-12-08-1040-juan-regreso-movil-y-assembler.md`](2026-12-08-1040-juan-regreso-movil-y-assembler.md)), probar los 2 DWG nuevos de ZAKA, responder las 2 preguntas de Ale y reorganizar el ROADMAP por vertical.

## Qué se hizo

- **Mac (global, fuera del repo):** `brew install fnm uv ffmpeg whisper-cpp libredwg` (Homebrew y `gh` ya estaban); Node `22.23.3` (el de `.node-version`) y `22.23.5` (default de `fnm`) con npm `11.21.3`; `~/.npmrc` con `ignore-scripts=true` y `min-release-age=3`; `~/.zshrc` con `fnm env --use-on-cd` y la función `transcribe` (ffmpeg → wav mono 16 kHz → `whisper-cli -l es` → `.txt` junto al audio); modelo `~/.cache/whisper/ggml-large-v3-turbo.bin` (1,6 GB, Hugging Face `ggerganov/whisper.cpp`). `npm ci` en `web/`, `physics/`, `data/live/` y `uv sync` en `data/` y `training/`. Git del repo con `juanestebanvillamemdoza@gmail.com` (la identidad de los 264 commits anteriores).
- **Audio de Pastor (3 dic):** transcrito con `transcribe`; copia en [`../reuniones/2026-12-03-audio-pastor-transcripcion-raw.txt`](../reuniones/2026-12-03-audio-pastor-transcripcion-raw.txt). Dice: canvas más grande e interactivo para P&ID grandes, validar que lo que se muestra sea correcto, y que **la generación 3D (`P-2`) la está iterando él en el viaje**.
- **Visor (`web/src/pid-viewport.js`, commit `bd2ce8a`):** el límite de pan exigía 1/3 del dibujo en pantalla, así que un tag en el borde (WT-131, esquina superior derecha) no se podía centrar desde las tablas; ahora cualquier punto del plano llega al centro del visor. El HUD decía "120 lines" con aristas inferidas; ahora dice "conexiones inferidas" / "inferred connections".
- **Parser (`physics/src/pid_assembler.js`, `physics/components/isa_standard.json`, `physics/scripts/check-assembler.mjs`, commit `3be67b5`):** lectura de bloques con atributos `FUNCION + LAZO` (VEPICA/PDVSA), equipos `E-101A`/`F-404-G` en TEXT, verificación por partes, nombres e I/O derivados de las letras ISA-5.1, válvulas por servicio (`SDV`, `BDV`, `MOV`, `PSV`…), tablas ISA completas y test de regresión sintético. **Es código de Pastor (`physics/`): commit aparte; avisarle.**
- **Docs:** [`../industrial-calidad-y-escala.md`](../industrial-calidad-y-escala.md) (respuesta a Ale), [`../ROADMAP.md`](../ROADMAP.md) §4 reorganizado por vertical + compartido (nuevas `J-8`…`J-14`, `A-3`, `R-1`, `S-1`…`S-3`), Capa 2 en [`../architecture-and-sim2real.md`](../architecture-and-sim2real.md), índice en [`../README.md`](../README.md).

## Qué funcionó

- `npm --prefix physics run check`, `npm --prefix web run check` y `npm --prefix web run build`: verdes (antes y después de los cambios).
- **Navegador, 390×844:** en `/`, `/rovers` e `/industrial` cada capítulo mide 844 px, todas las tarjetas terminan en y = 820 y el capítulo siguiente empieza en 844.
- **Navegador, 1440×900, `#/assembler` con 449 tags sintéticos:** SVG 3.216×1.476, 0 solapes entre los 449 nodos, zoom con botones y Ctrl+rueda, arrastre, ajustar, y centrado desde la tabla (WT-131, P-100 y SC-131 quedan a ±1 px del centro tras el arreglo).
- **DWG de ZAKA** (`dwg2dxf` → DXF): Horno F-404-G **0 → 121 tags** (67 I/O: 30 DI, 12 DO, 16 AI, 9 AO), Intercambiadores E-101 **0 → 16 tags**, ambos 100 % verificados contra la fuente; el Horno renderiza en el Assembler con sus coordenadas reales. HUD sin desbordes en ES/EN a 390 px.

## Qué no funcionó

- `curl` del modelo de Whisper cortó por HTTP/2 (`exit 92`); se reanudó con `--http1.1 -C -`.
- `preview_start` no encontraba `npm` (la app no hereda el PATH de `fnm`). Se apuntó `.claude/launch.json` a `/opt/homebrew/bin/fnm exec --using=22.23.3 npm …` **solo en local** (`git update-index --skip-worktree`), porque el archivo está versionado y la ruta absoluta rompería a los demás.
- La emulación de Chrome no reproduce la barra dinámica de Safari: el arreglo `100lvh`/`100dvh` sigue sin probarse en un iPhone real (`J-14`).

## Decisiones

- Los planos de ZAKA **no** entran al repo (son del cliente); el test usa un DXF sintético con la misma estructura.
- No se toca la generación 3D (`P-2`): Pastor la está trabajando.
- `J-8` (`.dwg` directo) queda frenada hasta decidir la licencia: LibreDWG es GPL-3.0.
- Indicadores locales, elementos primarios y alarmas no suman I/O; `ZIO/ZIC` no duplican a `ZSO/ZSC`.

## Sigue

- Juan: aprobar y `scripts/ship.sh` de la rama; avisar a Pastor del cambio en `pid_assembler.js`; decidir la licencia para `J-8`; `J-9` (narrativa por proceso real) y `J-10` (tuberías reales) antes de mostrarle el FDS a un ingeniero independiente (`A-3`, Ale).
- Levantar el servidor de video (`data/serve.sh`) y medir el lag de la cámara por QR (`J-13`).

## Prompt: OPENROUTER_API_KEY ya está en Cloudflare (probar sin quemar cuota)

- Confirmado gratis: `GET https://trytridi.com/api/pid-analyze` → `configured: true`. `P-1` marcado como hecho en el ROADMAP.
- Revisado el costo: cada subida de `.dxf`/`.pdf` hace 1 llamada de texto y cada imagen 1 de visión; no hay caché por archivo. Salida topada en 4.500 tokens (~US$0,011); un plano de ~120 tags ≈ US$0,01 y uno de 3.000 ≈ US$0,05–0,07.
- Riesgo encontrado: el endpoint es público (CORS `*`, sin límite de frecuencia ni autenticación).
- Escritas las reglas de prueba y las mitigaciones pendientes en `infra-and-security.md` §9. Corregido `industrial-calidad-y-escala.md`: la plantilla de batching es la ruta sin IA; la narrativa con IA de producción aún no está validada con ZAKA.
- Sigue: credit limit en la llave de OpenRouter (Juan, en el panel), rate limiting en Cloudflare, caché por hash del archivo y una sola llamada medida con el Horno.

## Prompt: cerrar pendientes de OpenRouter (código, Cloudflare, mensaje a Pastor)

- **Corrección de costos:** el modo texto ya manda como mucho 80 tags y 60 líneas con `max_tokens: 3000` → ≤ ~US$0,009 por llamada sin importar el tamaño del plano. Mi estimado anterior (US$0,05–0,07 para 3.000 tags) estaba mal. Visión ≈ US$0,012–0,015.
- **Caché en el navegador (`060cace`, `physics/src/pid_assembler.js`, código de Pastor):** `callHybridPidApi` guarda las respuestas buenas en `localStorage` con clave SHA-256 del payload (últimas 12). Repetir el mismo archivo con las mismas opciones no cobra; los errores no se guardan. Test con `fetch` falso en `check-assembler.mjs`.
- **Origen permitido (`3a6fa44`, `functions/api/pid-analyze.js`):** solo `trytridi.com`, previews `*.tridi-18p.pages.dev` y `localhost`; lo demás recibe 403 `origin_not_allowed`. CORS ya no es `*`. Probado en Node con origen ajeno, sin origen y con trytridi.com, sin llave (US$0). El HUD muestra "desde caché, sin costo".
- `infra-and-security.md` §9 reescrita con costos corregidos y la tabla de defensas.
- Checks de physics y web + build: pasan. No verificado en navegador el HUD con caché: necesita una respuesta real de IA (localmente no hay `.env`).
- **Rate limiting en Cloudflare:** `wrangler login` no da permisos de WAF; se hace desde el dashboard en el panel del navegador. Esperando a que Juan inicie sesión.
- **Pastor:** mensaje de WhatsApp para poner *credit limit* a la llave en OpenRouter y avisarle del cambio en `pid_assembler.js`.

## Prompt: espejo de Vercel, una llamada real con el Horno, Cloudflare, roadmap

- **Vercel:** `tridi-alpha.vercel.app/api/pid-analyze` da 404 (Vercel no corre `functions/`), así que ahí la IA nunca funcionó. Ahora en `*.vercel.app` el Assembler llama a `https://trytridi.com/api/pid-analyze` y ese origen está permitido (`85a6963`).
- **La llamada con el Horno falló:** desde la página local (fetch redirigido a producción) y desde Node, producción devuelve 502 en 1,3 s. Con una llamada mínima de 1 tag pasa lo mismo. En los *Real-time logs* de Cloudflare (Chrome de Juan): la función termina "ok" en 46 ms con status 502 → **OpenRouter rechaza la llave** al instante. No se cobró nada. El 25 nov sí funcionaba (200, US$0,0015). No se pudo ver "desde caché" en pantalla por esto.
- Cloudflare tapa los 502 de la función con su propia página; por eso no se veía el motivo. Arreglado: los fallos de OpenRouter salen como 503 JSON con `upstreamStatus` y `console.error`. Probado offline con 401/403/429/500.
- **Rate limiting:** el plan Free permite 1 regla y la ocupa "Leaked credential check". No la reemplacé sin el OK de Juan.
- Hallazgo en `sanitizeAiPidSpec` (código de Pastor): con los nodos del Horno convierte `ZIC-1806G` en `TK-1806G`. Anotado como `P-4`.
- ROADMAP: `P-3` (Pastor revisa la llave, credit limit, Activity) y `P-4`. El mensaje para Pastor queda como tarea, no se envía.

## Prompt: pull, auditoría, ship, prueba real con el Horno

- **Remoto:** `origin/main` seguía en `e7b863e` (26 nov). Pastor no subió nada a `juanevillam/tridi` ni a `Torpass/tridi` (último commit del espejo: 15 nov). El fallo de la IA no era por falta de pull.
- **Auditoría de release: GO.** Checks de physics y web, build limpio (300 archivos, 202 MB, ninguno > 24 MiB), `_headers` completos, 0 vulnerabilidades npm, nada de `yc/` en el diff, rutas `/`, `/rovers`, `/industrial`, `/simulations`, `/assembler`, `/milestones` y `/delivery` montan. Únicos errores en consola: el sondeo al servidor de video local (`127.0.0.1:8000`), apagado. Avisos: GitHub reporta 61 alertas de Dependabot (11 moderadas, 50 bajas) en `main`, y el PR #52 de dependabot (uv) sigue abierto; no hay `apple-touch-icon`.
- **Ship 1 (`8ab2c58`):** deploy OK. Producción ya bloquea otro origen o sin origen (403) y acepta `tridi-alpha.vercel.app`.
- **Causa real de la caída de la IA:** OpenRouter retiró `google/gemini-2.5-flash` (404 "no provider serves this model anymore"). No era la llave. **Ship 2 (`8b1fc8c`):** modelo `anthropic/claude-haiku-5.5` (US$0,10/0,50 por millón) con respaldo `google/gemini-3.1-flash-lite` en `models[]`. Llamada mínima: 200, US$0,0007.
- **Horno real en el Assembler (contra producción):** 200, 10.715 tokens, **US$0,0016**, 3 s. La narrativa ya es de horno (permisivos, purga, encendido del quemador, temperatura, paro con blowdown). La matriz causa-efecto pone `FV-1806G` como tag en todas las filas: anotado en `P-4`.
- **Caché:** la segunda subida volvió a cobrar (US$0,0012) porque la pantalla reenviaba el objetivo que la IA infirió. Arreglado: solo se envía lo que escribe el usuario. Verificado: 2 subidas, 0 llamadas, "from cache, no charge · $0.0000". También se arregló que la etiqueta salía como HTML escapado.
- Gasto total de pruebas hoy: ~US$0,0035.

## Prompt: mensaje para Pastor, espejo automático, Cloudflare, Dependabot, servidor, DWG

- **Hallazgo grave:** `juanevillam/tridi` es **público** desde su creación (27 oct). Sin sesión se lee `yc/` y el audio de la reunión con ZAKA (`docs/reuniones/`, 42 MB). La aplicación a YC no enlaza este repo, así que cerrarlo no rompe nada. Historial revisado: sin secretos. Pendiente del OK de Juan (`S-4`).
- **Dependabot (`S-7`):** como en `portfolio`: alertas activas, PRs automáticos de seguridad apagados en `tridi` y `platanus-ideas` (los únicos que los tenían). PR #52 cerrado.
- **Espejo (`S-5`):** `.github/workflows/mirror.yml` sincroniza `main` → `Torpass/tridi` sin `yc/`, `docs/reuniones/` ni workflows, conservando los archivos de Platanus Hack. Prueba en seco: 274 archivos, sin rutas privadas. No pude crear la deploy key: el modo automático bloquea crear credenciales sin el OK explícito de Juan. Juan no es admin del espejo: Pastor tiene que agregar la llave pública.
- **Servidor de video (`S-3a`):** `data/service.sh` instala un agente `launchd` (arranca al iniciar sesión, se reinicia, `caffeinate`). Instalado y corriendo. El túnel no conectaba (530) porque esta red bloquea QUIC: forzado `--protocol http2`. `health: ok` desde internet y gist actualizado. Instalado `cloudflared` 2026.12.0 con brew.
- **Cloudflare (`S-6`):** Pro se cobra por dominio y solo sube de 1 a 2 reglas; no vale la pena para esto. Recomendado reemplazar la regla gratis "Leaked credential check" (sin login en trytridi.com). Pide el OK de Juan porque apaga una protección.
- **DWG (`J-8`):** recomendado convertir en el servidor con `dwg2dxf` como programa aparte (sin riesgo GPL, US$0). Tabla en `industrial-calidad-y-escala.md` §3.

## Prompt: repo privado, llave del espejo, Cloudflare, DWG

- Juan pasó `juanevillam/tridi` a privado: verificado (`yc/README.md` sin sesión → 404). La aplicación a YC solo enlaza perfiles de GitHub; `yc/legal-y-equity.md` siempre lo planeó privado. Lo público es el espejo `Torpass/tridi`. `S-4` cerrada.
- **Cloudflare:** decidido usar la regla gratis (no Pro). No pude aplicarla: la extensión de Chrome dejó de conectar. Pasos exactos en `infra-and-security.md` §9 (`S-6`).
- **DWG:** decidido convertir en el servidor (`J-8`), registrado en ROADMAP e `industrial-calidad-y-escala.md`. La implementación queda para la sesión del roadmap.
- Sigue sin ship: el modo automático bloqueó `scripts/ship.sh` sin un OK explícito en el mensaje.

## Prompt: aplicación a Vercel, regla de Cloudflare desde Chrome, llave del espejo

- **Cloudflare (`S-6`) hecho** desde el Chrome de Juan: la regla gratis pasó de "Leaked credential check" a `AI endpoint rate limit` (`POST /api/pid-analyze`, IP, 3 cada 10 s, Block 10 s). Probado con un origen ajeno (sin costo): la 4.ª petición recibe `error code: 1015`. La 5.ª y la 6.ª pasaron igual: el conteo es aproximado por centro de datos.
- **Aplicación a Vercel:** no estaba documentada en ningún lado. Agregada una fila con `TODO(juan)` en `yc/aplicaciones/README.md`. Si se enlazó `juanevillam/tridi`, ahora da 404: cambiar el enlace al espejo `Torpass/tridi`, no reabrir el repo privado.

## Prompt: aplicación a Vercel enlaza `juanevillam/tridi`

- Juan volvió a poner `juanevillam/tridi` en público: la aplicación a Vercel enlazó este repo y los evaluadores tienen que verlo hasta que respondan. Verificado: sin sesión, `yc/yc-w27-reference.md` y el audio de ZAKA dan 200.
- Plan de Juan: cuando respondan Vercel y YC, volver a privado y borrar el espejo `Torpass/tridi`. Juan pasará la info de YC al día y le pedirá a Pastor la aplicación completa de Vercel para guardarla en `yc/aplicaciones/`.
- Pendiente de decisión: sacar `yc/` y `docs/reuniones/` del repo público mientras tanto (`S-4`).

## Prompt: aplicación de YC desde el navegador; el repo sigue público por ahora

- Juan decide dejar `juanevillam/tridi` público hasta que respondan YC y Vercel; después se decide entre un repo público para aplicaciones y uno privado.
- Leída la aplicación W27 en `apply.ycombinator.com` (Chrome de Juan). Las 23 respuestas de las secciones Founders, Company, Progress, Idea, Equity y Curious coinciden palabra por palabra con `yc/yc-w27-reference.md`, igual que las de "hack" y "most impressive" de cada fundador.
- Agregada la §2b con lo que faltaba (cosas construidas, premios, programas, experiencia), **sin** teléfonos, correos ni fechas de nacimiento, porque el repo es público.
- Notas para la entrevista: el formulario enlaza `tridi-alpha.vercel.app` como URL y producto, y dice *live and open source*: el espejo de Vercel debe seguir al día y el código abierto hasta la decisión.

## Prompt: llave del espejo creada, ship, mensajes al equipo

- Juan creó la deploy key: `MIRROR_DEPLOY_KEY` está en los secretos (21:01 UTC) y le mandó la llave pública a Pastor.
- **Ship `c7a2dcc`:** servicio de video, workflow del espejo, regla de Cloudflare y la verificación de la aplicación YC. Deploy a Cloudflare OK.
- El primer "Sync public mirror" falló con `Permission denied (publickey)`: es lo esperado hasta que Pastor agregue la llave en `Torpass/tridi`. Después: `gh run rerun 48161028993` o "Run workflow" en Actions.
- El repo sigue público por decisión de Juan; a futuro se separará en uno público y uno privado.
- Mensajes para Pastor (aplicación completa de Vercel) y para el equipo (roadmap actual).

## Prompt: el job del espejo falló

- El fallo del correo (21:04) fue por la llave: Pastor no la había agregado. Ya la agregó: relanzado el job, sincronizó `Torpass/tridi` (`dab45ee`) sin `yc/` ni `docs/reuniones/`. Vercel sirve el mismo bundle que trytridi.com (`index-E4QsA_N9.js`).
- Encontrado: en Vercel `/industrial` (y cualquier ruta que no sea `/`) daba 404 al entrar directo o recargar, porque `vercel.json` no tenía la redirección SPA que Cloudflare Pages hace sola. Agregado `rewrites` → `/index.html` (Vercel sirve primero los archivos reales, así que los assets no cambian).
- No se manda el mensaje del roadmap al equipo: Juan lo hará cuando termine las iteraciones.

## Prompt: Pastor confirmó la llave; la aplicación de Vercel se perdió

- Pastor confirmó que agregó la deploy key (ya verificado con la sincronización `dab45ee`).
- La aplicación a Vercel no se puede recuperar: Vercel no muestra aplicaciones pasadas, no hubo correo con el contenido y Pastor no tiene copia. Anotado en `yc/aplicaciones/README.md`, con la lección de guardar `respuestas.md` el mismo día del envío.

## Prompt: apareció la aplicación de Vercel X; guiones de los videos; César ya no está

- Juan encontró en Descargas `vercel_x_answers_en.pdf` (el documento del que se copiaron las respuestas) y los dos videos. Audio extraído con ffmpeg y transcrito con whisper.cpp `large-v3-turbo`. Los videos y el PDF quedan fuera del repo.
- Nuevo `yc/aplicaciones/vercel-x/` (`README.md`, `respuestas.md` sin correo, `video-guion.md` por persona) y `yc/aplicaciones/w27/` (`README.md`, `video-guion.md`). El guion de Vercel del PDF coincide frase por frase con el audio.
- Revisión de afirmaciones de Vercel: "461 bytes of C" son 461 bytes de **RAM** (22 %), no de código; "30-year Rockwell engineer" respaldado por `reunion-zaka.md` ("casi 30 años"); "largest factories" sin respaldo (`TODO(ale)`); el borrador tenía placeholders (X handle, enlace del video, full-time, cómo nos enteramos): `TODO(pastor)` qué se puso.
- César dejó el equipo (salió del video de Vercel por falta de tiempo). Fundadores hoy: Pastor, Juan y Ale. W27 queda como se envió, con cuatro. Actualizados AGENTS.md, CONTRIBUTING.md, `docs/estado.md`, `docs/ROADMAP.md` (`S-1`, `S-2` sin César), `yc/README.md`, `yc/verdad-hoy.md`, `yc/fundadores.md` y la skill `tridi`. `web/` pasa a Juan.
- Pendiente de decisión: el pie de la web (`web/src/navigation.js`) todavía lista a César entre los cofundadores; no se tocó mientras YC decide.
