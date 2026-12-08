# Manual Técnico Interno 1: Infraestructura, Dominio (`trytridi.com`), Cloudflare Pages, CI/CD y Seguridad

> **CONFIDENCIAL / USO INTERNO (`juanevillam/tridi`)**
> Referencia completa de cómo está desplegado y protegido **https://trytridi.com** (Cloudflare Pages + Namecheap + GitHub Actions + servidor de video en Mac con Cloudflare Tunnel). Replicado del estándar de producción de Juan (`juanevillam.com` / `sound-shaper`) sin requerir cuentas de Firebase ni planes pagos.

---

## 1. Mapa de Superficies y Cuentas en Producción

| Superficie | URL en Producción | Plataforma | Proyecto / Identificador | Fuente |
| :--- | :--- | :--- | :--- | :--- |
| **Web Principal (Producción)** | **`https://trytridi.com`** (`www.trytridi.com` → `301`) | Cloudflare Pages | Proyecto `tridi` (`tridi-18p.pages.dev`) | `juanevillam/tridi` (`web/dist`) |
| **Mirror Legacy (Hackathon / YC inicial)** | `https://tridi-alpha.vercel.app` | Vercel | Proyecto `tridi` (cuenta de Pastor, espejo `Torpass/tridi`) | Congelado por compatibilidad con links viejos |
| **Servidor de Video y Entrenamiento** | `https://*.trycloudflare.com` (publicado automáticamente en Gist) | MacBook Air M2 de Juan + Cloudflare Quick Tunnel | `data/serve.sh` → `data/server.py` (`127.0.0.1:8000`) | `juanevillam/tridi` (`data/`, `training/`) |
| **Gist de Descubrimiento de API** | `https://gist.githubusercontent.com/raw/78eb7f16b9c2d8d21a9abfe6607a98da/tridi-api.json` | GitHub Gist (`juanevillam`) | Gist ID `78eb7f16b9c2d8d21a9abfe6607a98da` | Escrito por `data/serve.sh`, leído por `data/live/src/api.js` |

### Identificadores Técnicos (Cloudflare & GitHub)
- **Dominio oficial:** `trytridi.com` (comprado en Namecheap con *Domain Privacy Protection* activo, USD 12/año).
- **Cloudflare Account ID (CTO / Juan):** `3ffb7774e947f05433f775bce098f81f`
- **Cloudflare Zone ID (`trytridi.com`):** `ad0e73bb012d34db1af27f64cbace539`
- **Cloudflare Pages Project:** `tridi` (`id: 04e10026-8bd5-4588-b063-d33987e5559b`, subdominio base `tridi-18p.pages.dev`)
- **GitHub Repository ID (`juanevillam/tridi`):** `1436071808`

---

## 2. Por qué migramos de Vercel Hobby a Cloudflare Pages + GitHub Actions

1. **Sin bloqueo por autor de commit en repositorios privados:** En el plan gratuito (Hobby) de Vercel, cuando un repositorio privado de GitHub tiene varios colaboradores (`Juan`, `Pastor`, `César`), Vercel **bloquea los despliegues** cuyos commits hayan sido hechos por cualquier miembro que no sea el dueño de la cuenta de Vercel (exigiendo pagar USD 20/mes por asiento en Vercel Pro).
2. **Despliegue colaborativo gratuito:** Con **Cloudflare Pages** + [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml), cualquier push a `main` (o `juan/experimental`) de **Juan, Pastor o César** corre primero las suites de verificación (`npm --prefix physics run check && npm --prefix web run check && npm --prefix web run build`) y despliega `web/dist` a Cloudflare Pages sin restricciones de asiento.
3. **Límites holgados de archivos y fallback SPA nativo:** Cloudflare Pages permite hasta **25 MiB por archivo** y **20.000 archivos** en el plan gratis. En `juan/studio-overhaul`, `web/dist` pesa **186,17 MB** (`177,55 MiB`, **288 archivos** `< 20.000`), donde el archivo más pesado es `media/luigi-hardware.mp4` (**22,45 MiB** `< 25 MiB`), seguido por `media/luigi-sim2real.mp4` (**20,29 MiB**), `media/platanus-pitch.mp4` (**17,97 MiB**) y `assets/mujoco-*.wasm` (**10,25 MiB**). Con Vite (`base: '/'`, `appType: 'spa'`) y sin `404.html` ni `_redirects` (conservando `web/public/_headers`), Cloudflare Pages aplica su **fallback SPA nativo** sirviendo `index.html` con estado `200` en todas las rutas limpias (`/humanoids`, `/rovers`, `/industrial`, `/electronics`, `/simulations`, `/milestones`, etc.).
4. **DDoS, WAF y Seguridad de Borde incluidos gratis:** Al estar el dominio en Cloudflare con nube naranja (`Proxied`), `trytridi.com` recibe mitigación DDoS L3/L4/L7 ilimitada, HSTS en el borde, AI Labyrinth, Turnstile y DNSSEC sin costo.

---

## 3. Configuración en Namecheap (Registrador)

El dominio `trytridi.com` está registrado en Namecheap con **Domain Privacy** activo (oculta datos personales en WHOIS) y delega toda la autoridad DNS a Cloudflare:

1. **Nameservers (`Domain List → trytridi.com → Manage → Nameservers → Custom DNS`):**
   - `trace.ns.cloudflare.com`
   - `zara.ns.cloudflare.com`
2. **DNSSEC (`Advanced DNS → DNSSEC`):**
   - Activado en Cloudflare y vinculado en Namecheap mediante el registro `DS`:
     - **Key Tag:** `2371`
     - **Algorithm:** `13` (`ECDSAP256SHA256`)
     - **Digest Type:** `2` (`SHA-256`)
     - **Digest:** `1E7D5CD48F748157F3D259DDFFD8BE2B6849D209CC751EF7C4E6BBDD4B869DF0`
   - Verificación desde terminal:
     ```bash
     dig @1.1.1.1 +short DS trytridi.com
     # 2371 13 2 1E7D5CD48F748157F3D259DDFFD8BE2B6849D209CC751EF7C4E6BBDD 4B869DF0
     ```

---

## 4. Configuración de DNS y Correo en Cloudflare (`DNS → Records`)

### 4.1 Enrutamiento Web (`CNAME`)

| Type | Name | Target / Content | Proxy Status | Propósito |
| :--- | :--- | :--- | :--- | :--- |
| `CNAME` | `@` (`trytridi.com`) | `tridi-18p.pages.dev` | **Proxied** (nube naranja) | Sirve la web en producción desde el proyecto `tridi` de Cloudflare Pages. |
| `CNAME` | `www` | `tridi-18p.pages.dev` | **Proxied** (nube naranja) | Interceptado en el borde por la Redirect Rule para hacer `301` hacia `https://trytridi.com`. |

### 4.2 Blindaje Anti-Spoofing de Correo (`SPF`, `DMARC`, `MX`)

Se eliminaron los 5 registros `MX` basura que Namecheap pone por defecto (`eforward1..5.registrar-servers.com`) y su `SPF` permisivo (`~all`). Mientras no se active un servidor de correo en `@trytridi.com`, el dominio rechaza el 100% de intentos de suplantación (phishing):

| Type | Name | Content | Razón técnica |
| :--- | :--- | :--- | :--- |
| `TXT` | `@` | `"v=spf1 -all"` | Declara que ningún servidor está autorizado a enviar correo desde `@trytridi.com`. |
| `TXT` | `@` | `"google-site-verification=Cy_4JLz2S7WS9MCtz35HXpGQw9ViuvfWRDeHVPvr7xc"` | Verifica la propiedad del dominio `trytridi.com` en **Google Search Console** (`juanesvillamendoza@gmail.com`) y Google Cloud. |
| `TXT` | `_dmarc` | `"v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s;"` | Ordena a los proveedores de correo rechazar el 100% de correos falsificados de `@trytridi.com` y subdominios (`p=reject; sp=reject`). No lleva `rua=mailto:...@gmail.com` porque RFC 7489 exige autorización TXT del dominio externo y Gmail no la publica. |
| `MX` | *(ninguno)* | *(vacío)* | Sin servidores MX mientras no se reciba correo. |

### 4.3 Cómo activar correos personalizados (`@trytridi.com`) cuando el equipo lo decida

Hay dos caminos listos para cuando queramos usar `@trytridi.com` (ej. `founders@trytridi.com`, `juan@trytridi.com`):

1. **Opción Gratuita (Cloudflare Email Routing — reenvío a Gmail):**
   - En Cloudflare Dashboard (`trytridi.com`) → **Email → Email Routing → Get started**.
   - Crear las direcciones (`founders@trytridi.com`, `juan@trytridi.com`, `pastor@trytridi.com`, `cesar@trytridi.com`, `ale@trytridi.com`) apuntando al correo de cada uno y hacer clic en **Add records and enable** (Cloudflare agrega automáticamente sus 3 `MX` `route1..3.mx.cloudflare.net` y cambia el `TXT @` a `v=spf1 include:_spf.mx.cloudflare.net ~all`).
2. **Opción Corporativa Completa (Google Workspace — bandeja propia para enviar y recibir):**
   - Cambiar `TXT @` a: `v=spf1 include:_spf.google.com -all`
   - Cambiar `TXT _dmarc` a: `v=DMARC1; p=quarantine; sp=quarantine; adkim=r; aspf=r; rua=mailto:dmarc@trytridi.com;`
   - Agregar `TXT google._domainkey` con la llave pública DKIM de Google Admin Console.
   - Agregar `MX @` → `1 SMTP.GOOGLE.COM`.

---

## 5. Seguridad en el Borde de Cloudflare (`SSL/TLS`, `Rules`, `Security`, `Turnstile`)

Configuración activa en la zona `trytridi.com` (paridad total con `juanevillam.com`, **0 alertas en Security Insights**):

1. **`SSL/TLS → Overview`:** Modo **`Full (strict)`**.
2. **`SSL/TLS → Edge Certificates`:**
   - **Always Use HTTPS:** `ON` (`http://trytridi.com` responde `301 Moved Permanently` → `https://trytridi.com/`).
   - **Automatic HTTPS Rewrites:** `ON`.
   - **HTTP Strict Transport Security (HSTS):**
     - **Status:** `ON`
     - **Max Age (`max-age`):** `6 months` (`15552000`)
     - **Apply HSTS policy to subdomains (`includeSubDomains`):** `ON`
     - **Preload:** `ON`
     - **No-Sniff Header (`X-Content-Type-Options: nosniff`):** `ON`
     - *Por qué en el borde además de `_headers`:* Así la respuesta `301` de `https://www.trytridi.com` también incluye `Strict-Transport-Security` y `nosniff`.
3. **`Rules → Redirect Rules` (`Redirect from WWW to root [Template]`):**
   - **Wildcard pattern:** `*://www.trytridi.com/*` → Target `https://trytridi.com/${1}` con código **`301`** y **`Preserve query string: ON`** (indispensable para no perder `?api=...` ni `?lang=es`).
4. **`Security → Settings → security.txt` + [`web/public/.well-known/security.txt`](../web/public/.well-known/security.txt):**
   ```text
   Canonical: https://trytridi.com/.well-known/security.txt
   Contact: mailto:juanesvillamendoza@gmail.com
   Expires: 2027-09-11T12:00:00Z
   Preferred-Languages: en, es
   ```
5. **`Security → Bots`:** **AI Labyrinth `ON`** (atrapa bots y scrapers maliciosos que ignoran `robots.txt` en enlaces honeypot invisibles sin afectar usuarios reales).
6. **Cuenta Cloudflare → `Turnstile`:** Widget para `trytridi.com` en modo **`Managed (Recommended)`** con *Skip future security rule challenges* en `OFF`.

---

## 6. Cabeceras de Seguridad en el Código y Pipeline de Deploy

### 6.1 Cabeceras en Cloudflare Pages ([`web/public/_headers`](../web/public/_headers)) y Vercel ([`vercel.json`](../vercel.json), [`web/vercel.json`](../web/vercel.json))

Ambos archivos están sincronizados para que cualquier despliegue sirva exactamente las mismas cabeceras de seguridad y caché:

- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()`
  *(Permite únicamente el acceso a la cámara web en el propio origen `trytridi.com` para la captura de pose en vivo, y bloquea en el navegador micrófono, geolocalización, pagos y WebUSB).*
- `/assets/*`: `Cache-Control: public, max-age=31536000, immutable` (archivos con hash de Vite).
- `/models/*`: `Cache-Control: public, max-age=31536000, immutable` (modelos 3D `.glb` de Kenney en `web/public/models/`).
- `/media/*`: `Cache-Control: public, max-age=604800, stale-while-revalidate=86400` (videos `.mp4` e imágenes de `/milestones` y las landings de verticales).
- `/og.png`: imagen Open Graph (`1200 × 630`, **278 KB**, [`web/public/og.png`](../web/public/og.png)) con el hero real de la landing (optimizada `< 300 KB` para preview instantáneo en WhatsApp, LinkedIn y X), declarada en [`web/index.html`](../web/index.html) (`og:image`, `og:image:width`, `og:image:height`, `twitter:image`, `JSON-LD`) junto con [`web/public/robots.txt`](../web/public/robots.txt).

### 6.2 Cómo desplegar a `https://trytridi.com`

1. **Automático por GitHub Actions ([`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml)):**
   - Al hacer push a `main` o `juan/experimental` (cuando el secreto `CLOUDFLARE_API_TOKEN` está configurado en el repo), GitHub Actions instala dependencias con Node `22.23.3` ([`.node-version`](../.node-version)), corre `npm --prefix physics run check`, `npm --prefix web run check`, construye `web/dist` y ejecuta `wrangler pages deploy web/dist --project-name=tridi`.
2. **Directo desde terminal (cualquier desarrollador con `wrangler login`):**
   ```bash
   npm --prefix physics run check && npm --prefix web run check && npm --prefix web run build
   npx wrangler pages deploy web/dist --project-name=tridi --branch=main --commit-dirty=true
   rm -rf .wrangler
   ```
3. **Re-aplicar configuración de Zona Cloudflare por script:**
   - [`scripts/cloudflare-setup.mjs`](../scripts/cloudflare-setup.mjs) automatiza vía API de Cloudflare los récords DNS (`CNAME`, `SPF`, `DMARC`), ajustes TLS/HSTS, DNSSEC y Redirect Rule `301`.

---

## 7. Seguridad y Operación del Servidor de Video en la Mac ([`data/serve.sh`](../data/serve.sh) + [`data/server.py`](../data/server.py))

La física (MuJoCo WASM), las políticas ONNX preentrenadas, `/milestones` y `/simulations/luigi_lab3` (con redirección automática desde URLs legadas `#/...`) corren **100% en el navegador del visitante** sin necesitar el servidor. El servidor de Python (`data/server.py`) solo interviene cuando alguien:
1. Sube un video nuevo (`POST /uploads`),
2. Lanza un entrenamiento PPO nuevo en cola (`POST /clips/{id}/train`), o
3. Usa el teléfono como cámara por QR (`POST /live`, WebSocket `/live/{id}/ws`).

### Cómo se conecta `https://trytridi.com` con la Mac sin cambiar URLs
1. Al ejecutar `./data/serve.sh` en la Mac de Juan, levanta `uvicorn` en `127.0.0.1:8000` (nunca expone puertos del router ni la IP residencial) y abre un túnel efímero de Cloudflare (`cloudflared tunnel --url http://127.0.0.1:8000`).
2. `data/serve.sh` publica la URL `https://*.trycloudflare.com` en el Gist `78eb7f16b9c2d8d21a9abfe6607a98da` (`tridi-api.json`).
3. Cuando un usuario abre `https://trytridi.com`, [`data/live/src/api.js`](../data/live/src/api.js) (`findApiUrl()`) lee ese Gist, **verifica primero con `checkApi(published)` (`GET /health`) que el túnel esté vivo**, y solo si responde `200 OK` lo activa (si el servidor está apagado, cae silenciosamente a modo offline con `0` errores en consola).

### Blindaje Anti-Abuso en [`data/server.py`](../data/server.py) (modelo `sound-shaper`, sin Firebase)
- **CORS estricto (`CORS_ORIGINS` + `CORS_ORIGIN_REGEX`):** Solo acepta orígenes `https://trytridi.com`, `https://www.trytridi.com`, `https://tridi-18p.pages.dev`, `https://tridi-alpha.vercel.app`, dominios `*tridi*.com` y `localhost`/`127.0.0.1`.
- **Rate Limiting por IP real (`_check_write_rate`):** Lee la IP del cliente desde la cabecera `CF-Connecting-IP` inyectada por el túnel de Cloudflare y limita a **`WRITE_RATE_PER_MIN = 20` peticiones de escritura por minuto por IP** en `POST /uploads`, `POST /clips` y `POST /clips/{id}/train` (devuelve `429 Too Many Requests` si un script intenta spamear).
- **Topes de disco y memoria:**
  - `MAX_UPLOAD = 60 MB` por video y `MAX_DURATION_S = 30 s`.
  - `MAX_ACTIVE_UPLOADS = 16` subidas simultáneas sin completar (`< 1 GB` máximo en disco temporal).
  - `MAX_PENDING_JOBS = 8` trabajos de video en cola y `TRAIN_WAITING = 3` entrenamientos PPO en espera.
  - Protección contra zip-bombs (`sum(m.file_size) > MAX_UPLOAD * 4` → `413`).
  - Limpieza automática cada `30 s` (`_janitor`): borra el archivo de video original a los 10 minutos de procesarse (`KEEP_VIDEO_S = 600`) conservando únicamente el `PoseClip` anónimo (puntos 3D, nunca caras ni videos).

---

### 7.1 Servicio permanente en la Mac de Juan (`data/service.sh`, 8 dic 2026)

- `data/service.sh install` crea el agente `launchd` `com.tridi.video-server` (`~/Library/LaunchAgents/`): corre `data/serve.sh` dentro de `caffeinate -is`, arranca al iniciar sesión, se reinicia si se cae (cada 30 s como mucho) y escribe en `~/Library/Logs/tridi-video-server.log`. `status`, `restart`, `logs` y `uninstall` hacen lo que dicen.
- El túnel rápido usa `--protocol http2` (TCP 443): en redes que bloquean el UDP de QUIC no conectaba y Cloudflare respondía 530.
- Límite: con la tapa cerrada y sin monitor externo la Mac duerme igual. Migrar a una máquina en la nube se evalúa a inicios de 2027.

### 7.2 Espejo público `Torpass/tridi` (`.github/workflows/mirror.yml`)

- En cada push a `main`, copia el árbol al espejo **sin** `yc/`, `docs/reuniones/` ni `.github/workflows/`, y conserva los archivos propios del espejo (entrega de Platanus Hack). Vercel (`tridi-alpha.vercel.app`) se despliega desde ese espejo.
- Autenticación: deploy key SSH con escritura en `Torpass/tridi` (la agrega su admin, Pastor); la privada vive en el secreto `MIRROR_DEPLOY_KEY` de `juanevillam/tridi`. Sin ese secreto el job se salta.

### 7.3 Dependencias

- Dependabot: alertas activas; PRs automáticos de seguridad apagados en todos los repos de Juan. Las actualizaciones se revisan y aplican a mano.

## 8. Comandos de Verificación Rápida de Producción

```bash
# 1. Verificar HTTP -> HTTPS (301), HSTS, cabeceras de seguridad y redirect 301 de www -> apex
curl -sI "http://trytridi.com" | grep -iE "^HTTP/|^location:"
curl -sI "https://trytridi.com" | grep -iE "^HTTP/|strict-transport|x-content-type|x-frame|referrer-policy|permissions-policy"
curl -sI "https://www.trytridi.com/test?lang=es" | grep -iE "^HTTP/|^location:|strict-transport|x-content-type"

# 2. Verificar security.txt en vivo
curl -s "https://trytridi.com/.well-known/security.txt"

# 3. Verificar registros DNS de seguridad (SPF, DMARC, MX vacío y DNSSEC DS)
dig @1.1.1.1 +short TXT trytridi.com
dig @1.1.1.1 +short TXT _dmarc.trytridi.com
dig @1.1.1.1 +short MX trytridi.com
dig @1.1.1.1 +short DS trytridi.com
```

## 9. Costo de OpenRouter (`/api/pid-analyze`) y cómo probar sin quemar cuota

`OPENROUTER_API_KEY` está activa en Cloudflare Pages (`tridi`, producción). Cada llamada se cobra en la cuenta de OpenRouter, así que las pruebas se planean.

**Qué dispara una llamada pagada:**

- Cada subida de `.dxf` o `.pdf` vectorial en `#/assembler` hace **1 llamada de texto** (enriquecimiento del FDS).
- Cada foto (`.png`/`.jpg`/`.webp`) o PDF escaneado hace **1 llamada de visión** (imagen reducida a ≤ 1600 px).
- Los planos de ejemplo del Assembler **no** llaman a la IA (se parsean en el navegador).
- **Subir otra vez el mismo archivo con las mismas opciones no cobra:** la respuesta se guarda en el navegador (`localStorage`, clave SHA-256 del payload, últimas 12) y el HUD muestra "desde caché, sin costo". Un error nunca se guarda.

**Cuánto cuesta (modelo `anthropic/claude-haiku-5.5`: US$0,10 por millón de tokens de entrada, US$0,50 de salida; si no está disponible, OpenRouter usa `google/gemini-3.1-flash-lite` a US$0,25/1,50):**

- Texto: se envían como mucho 80 tags y 60 líneas, y la salida está topada en 3.000 tokens → **≤ ~US$0,002 por llamada** con Haiku (≤ ~US$0,005 con el respaldo), sin importar si el plano tiene 100 o 3.000 tags.
- Visión: salida topada en 4.500 tokens → **≤ ~US$0,003 por llamada** con Haiku (≤ ~US$0,008 con el respaldo).
- El costo real de cada llamada sale en la telemetría del HUD (`usage.costUsd`).

**Reglas para probar:**

1. **Comprobar la llave gratis:** `curl -s https://trytridi.com/api/pid-analyze` devuelve `"configured": true` sin llamar a OpenRouter.
2. **Probar el parser y el render sin IA:** `npm --prefix physics run check` y los planos de ejemplo cuestan US$0. La IA solo se prueba cuando cambia el prompt, el esquema o el modelo.
3. **Una llamada por cambio, no por iteración:** con un plano chico; repetir la subida sale de caché.
4. **Nada de loops ni pruebas automáticas contra producción:** ningún E2E ni script hace `POST /api/pid-analyze` real (los tests usan un `fetch` falso).

**Defensas contra abuso (el endpoint es público):**

| Capa | Qué frena | Estado |
| --- | --- | --- |
| Origen permitido en `functions/api/pid-analyze.js` (`trytridi.com`, previews `*.tridi-18p.pages.dev`, el espejo `tridi-alpha.vercel.app` —que no tiene API propia y llama a la de producción— y `localhost`) | Que otra web use nuestra cuota desde el navegador de sus visitantes (403 `origin_not_allowed`) | ✅ en código |
| Topes de payload (80 tags, 1.200 caracteres de notas, 6 MiB de imagen, `max_tokens`) | Llamadas caras | ✅ en código |
| Caché por hash en el navegador | Pagar dos veces lo mismo | ✅ en código |
| Regla de *rate limiting* de Cloudflare para `POST /api/pid-analyze` por IP | Scripts que falsifican el `Origin` y repiten | ✅ activa desde el 8 dic (`AI endpoint rate limit`; la 4.ª petición en 10 s recibe `1015`) |
| *Credit limit* de la llave en OpenRouter (Pastor) | Todo lo demás: es el único tope duro de dinero | pendiente (Pastor) |

**Estado en producción (8 dic 2026, tras el ship `8ab2c58`):** origen permitido activo (otro origen o sin origen → 403). La IA no funcionaba desde antes porque **OpenRouter retiró `google/gemini-2.5-flash`** (respuesta 404 "no provider serves this model anymore"), no por la llave. Se cambió a `anthropic/claude-haiku-5.5` con respaldo en `models[]`. Cloudflare tapa los 502 de la función con su propia página; por eso los fallos de OpenRouter ahora salen como 503 JSON con `upstreamStatus` y quedan en *Workers & Pages → tridi → deployment → Functions → Real-time logs*.

**Regla de rate limiting (plan Free, 1 regla; Pro cuesta ~US$20–25/mes por dominio y solo da 2):** *trytridi.com → Security → Security rules → Rate limiting rules →* editar "Leaked credential check" (protege formularios de login; trytridi.com no tiene) y dejarla así:

- **Nombre:** `AI endpoint rate limit`.
- **Si la petición coincide:** *Custom expression* `(http.request.uri.path eq "/api/pid-analyze" and http.request.method eq "POST")`.
- **Con las mismas características:** IP (fija en Free).
- **Cuando la tasa supera:** 3 peticiones por 10 segundos. Una persona sube un plano a la vez; un script en bucle queda en ≤ 18 llamadas por minuto por IP.
- **Acción:** *Block* durante 10 segundos (lo máximo en Free).
