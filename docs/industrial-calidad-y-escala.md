# Industrial: calidad del FDS y escala de los P&ID (respuesta a Ale, 8 dic 2026)

> Responde las dos preguntas de Ale en el grupo después del plano de ZAKA `0713(HAR)-EA-EH-EH-EH00-02D-0-0.A.dwg` (449 tags):
> 1. ¿Está bien la documentación que genera Tridi?
> 2. ¿Qué tan grande puede ser un P&ID y cómo nos adaptamos a los extensos ("super heavy metal")?
>
> Medido con los dos planos nuevos de ZAKA (`Horno F-404-G 176821.dwg`, `Intercambiadores E-101 A-D 176825.dwg`, AutoCAD 2018 / `AC1032`, convertidos con `dwg2dxf` de LibreDWG 0.15) y con planos sintéticos de 449, 1.200 y 3.000 tags. Los planos de ZAKA **no** se suben al repo: son del cliente.

---

## 0. Lo que pasaba con los DWG nuevos (ya arreglado en `juan/mobile-viewport-and-assembler`)

- Los dos DWG daban **0 tags**. En los planos VEPICA/PDVSA cada instrumento es un bloque con el tag partido en dos atributos: `FUNCION = TI` y `LAZO = 1807G`. El parser leía cada atributo suelto y nunca los unía.
- Ahora (`physics/src/pid_assembler.js`, commit `3be67b5`): une `FUNCION + LAZO` del mismo bloque, solo en `ENTITIES` (las plantillas `ATTDEF` de `BLOCKS` no cuentan), descarta burbujas de sistema (`PLC`, `DCS`) y lazos vacíos, lee equipos en texto (`E-101A`, `F-404-G`) y verifica cada tag compuesto contra sus dos partes en el archivo (sigue en 0 tags inventados).
- Resultado: **Horno 0 → 121 tags** (67 puntos de I/O) y **Intercambiadores 0 → 16 tags** (4 intercambiadores E-101A..D + 12 instrumentos).

## 1. ¿Está bien la documentación? Todavía no. Esto es lo que está bien y lo que no

### Lo que ya es correcto

| Parte del FDS | Estado | Cómo lo sabemos |
| --- | --- | --- |
| Lista de tags (schedule ISA-5.1) | ✅ Cada tag sale del archivo y se verifica contra él | `sourceVerification`: 121/121 y 16/16 |
| Nombre de cada instrumento | ✅ Desde hoy se deriva de las letras ISA-5.1 (`PDT` → *Transmisor de presión diferencial*, `ZSO` → *Interruptor de posición abierta*, `PSHH` → *Interruptor de presión alta alta*) | Test en `check-assembler.mjs`; antes todo lo que no estaba en el catálogo de 16 clases salía como "Elemento de proceso ISA-5.1 (TI)" |
| Conteo de I/O | ✅ Mucho más cercano a la realidad: manómetros y termómetros locales (`PI`, `TI`), elementos (`TE`, `FE`) y alarmas (`TAHH`, `PALL`) ya **no** suman I/O; switches = DI, válvulas on/off = DO, transmisores = AI, controladores = AO; `ZIO/ZIC` no se cuentan dos veces con `ZSO/ZSC` | Horno: antes habría contado 121 AI de 4-20 mA; ahora 67 puntos (30 DI, 12 DO, 16 AI, 9 AO) |

### Lo que está mal o es engañoso (en orden de gravedad)

1. **La narrativa de control y la matriz causa-efecto son una plantilla de batching.** Para el horno F-404-G el FDS dice "tara de báscula y dosificación gravimétrica", "agitación", "descarga a empacadora". Eso es falso para un horno. Esto pasa sin IA (local, o si la llamada falla). En producción la llave ya está activa (`P-1`), así que trytridi.com genera la narrativa con IA, pero esa salida todavía no la validamos con los planos de ZAKA. **Un ingeniero lo descarta en la página 3.** → tarea `J-9`.
2. **Las tuberías son inferidas, no leídas.** Si el dibujo no trae extremos de línea etiquetados (los planos reales nunca los traen), el parser encadena los tags de izquierda a derecha. Antes el HUD decía "120 lines" como si fueran reales; desde hoy dice "conexiones inferidas". Leer la tubería real (unir `LINE`/`LWPOLYLINE` a los símbolos por geometría) es `J-10`.
3. **El schedule no está agrupado por lazo.** Un ingeniero lee por lazo (`TT-1807G`, `TI-1807G`, `TAHH-1807G`, `TIC-1807G` juntos) y por área; hoy salen en el orden en que aparecen en el archivo.
4. **Falta lo que el plano sí dice y no leemos:** número de línea (`8" P 008 001 AA1`), servicio, rangos (`0-300 PSI`, `0-300 °F`), notas, título y número de plano (`PP-002032-011-16201-D0028`). Todo está en el DXF como texto.
5. **Fail-safe genérico** en lo derivado ("N/A" o "según servicio"): correcto como no-afirmación, pero no aporta.

### Validación externa (pedido de Ale)

- Necesitamos un **ingeniero de instrumentación y control independiente de ZAKA** que revise un FDS generado contra su plano, con una rúbrica simple: ¿tags completos?, ¿nombres correctos?, ¿I/O correcto?, ¿narrativa aplicable?, ¿lo firmaría como borrador?
- **Lo que se le muestra:** el Horno F-404-G (121 tags) **después** de `J-9` y `J-10`. Mostrarlo hoy gasta la primera impresión en la plantilla de batching.
- Dueña: Ale (`A-3`). Juan prepara el paquete: PDF del plano, FDS, CSV de I/O y la rúbrica.

## 2. ¿Qué tan grande puede ser un P&ID y cómo escalamos?

### Tamaños (orden de magnitud, no medido por nosotros salvo donde se indica)

- **Una hoja** de P&ID: típicamente decenas a unos cientos de tags. Medido: Intercambiadores 16, Horno 121, `0713(HAR)` de ZAKA 449 (Pastor: "medio tirando a heavy").
- **Una unidad o planta completa:** decenas o cientos de hojas → miles a decenas de miles de instrumentos. Ese es el "super heavy metal": no llega como un plano gigante, llega como **un juego de muchas hojas** que se referencian entre sí (flechas de continuación, "DESDE CABEZAL", "LINEA 2 UP").

### Lo que mide Tridi hoy (Node 22, Mac Apple Silicon, parser + FDS + SVG)

| Plano | Tags | Puntos I/O | Filas de tablas en el FDS | FDS (markdown) | SVG | Tiempo | Páginas aprox.* |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Intercambiadores E-101 (real) | 16 | 2 | 18 | 5 KB | 18 KB | 26 ms | ~4 |
| Horno F-404-G (real) | 121 | 67 | 188 | 29 KB | 127 KB | 130 ms | ~8 |
| Sintético 449 (≈ `0713(HAR)`) | 449 | 672 | 1.121 | 171 KB | 484 KB | 31 ms | ~32 |
| Sintético 1.200 | 1.200 | 1.800 | 3.000 | 453 KB | 1,3 MB | 103 ms | ~78 |
| Sintético 3.000 | 3.000 | 4.500 | 7.500 | 1,1 MB | 3,2 MB | 483 ms | ~191 |

\* 40 filas de tabla por página + 3 de portada y resumen. Los sintéticos usan solo clases del catálogo (1,5 I/O por tag), así que exageran el I/O frente a un plano real (Horno: 0,55 I/O por tag).

**Conclusiones:**

- **El cómputo no es el problema:** 3.000 tags se procesan en medio segundo.
- **Un documento de ~32 páginas para 449 tags es normal**: Pastor recordó que el documento de referencia que nos mostró ZAKA tenía ~36. El problema no es el largo sino que hoy es **una sola tabla plana** que nadie puede navegar.
- **El canvas ya escala** (rama actual): el SVG crece con la planta, 0 símbolos encimados con 449 y 1.200 tags, visor con arrastre, pellizco, Ctrl/Cmd + rueda, ajustar, pantalla completa y centrado del tag elegido (verificado en navegador a 1440×900 y 390×844).

### Cómo nos adaptamos a los extensos (propuesta, en orden)

1. **Documento por capas** (`J-11`): portada + resumen de 1 página (equipos, lazos, conteo de I/O por tipo, lazos críticos con `HH/LL`), luego **un capítulo por lazo**, y las tablas completas como **anexos descargables** (CSV/Excel), no impresas. Para 449 tags: ~6-8 páginas legibles + anexos.
2. **Juego de hojas = proyecto** (`J-12`): subir varias hojas a la vez, unir tags repetidos entre hojas, resolver flechas de continuación y mostrar un índice de hojas. Es como llega una planta real.
3. **Canvas por hoja con minimapa** cuando pasemos de ~1.000 tags en una vista (el SVG de 3.000 tags pesa 3,2 MB: hay que medir el pan/zoom en un teléfono antes de decidir si hace falta virtualizar).
4. **Leer `.dwg` directo** (`J-8`) para que ZAKA no tenga que convertir. Ver la nota de licencia abajo.

## 3. Decisiones pendientes

- **Leer `.dwg` directo (`J-8`). Decidido por Juan (8 dic): sí, convirtiendo en el servidor (opción B).** El usuario sube el `.dwg` y no nota nada distinto: el servidor lo pasa a `.dxf` con `dwg2dxf` (LibreDWG) y el navegador sigue con el parser de siempre.

  | Opción | Legal | Costo | Técnico | Veredicto |
  | --- | --- | --- | --- | --- |
  | **A. LibreDWG en WASM dentro de trytridi.com** | GPL-3.0: al servirla al navegador la *distribuimos*, y el código que se enlaza con ella tendría que publicarse bajo GPL (y ofrecer su fuente). Riesgo real para un producto cerrado. | US$0 | Un WASM de varios MB en el navegador; el plano nunca sale del equipo. | ❌ por la licencia |
  | **B. `dwg2dxf` en el servidor, como programa aparte** | GPL-3.0 (no AGPL): usarla en nuestro servidor no es distribuirla, y llamarla como proceso separado no contagia nuestro código. Solo hay que no modificarla o, si se modifica, no redistribuirla. | US$0 | Endpoint `POST /convert/dwg` en `data/server.py` (tu Mac hoy, nube en 2027). Probado: Horno y Intercambiadores convierten bien (121 y 16 tags). | ✅ **recomendada** |
  | **C. SDK comercial (ODA Drawings SDK / Autodesk RealDWG)** | Licencia limpia para el cliente. | Miles de US$ al año (membresía ODA o licencia RealDWG) | La mejor fidelidad con versiones nuevas de AutoCAD. | ⏳ cuando haya clientes que lo paguen |
  | **D. Pedir `.dxf` o `.pdf`** | Sin riesgo | US$0 | AutoCAD exporta en un clic. | ✅ ya funciona hoy, como respaldo |

  **Implicaciones de B:** el plano sale del navegador hacia nuestro servidor (hoy el `.dxf` se procesa 100 % local): hay que decirlo en pantalla y borrar el archivo al convertir. Depende de que el servidor esté encendido (servicio `data/service.sh` en la Mac de Juan); si no responde, la pantalla pide `.dxf`/`.pdf`. LibreDWG lee bien R2000–R2018; con versiones más nuevas puede perder entidades, por eso el parser sigue verificando cada tag contra el archivo.
