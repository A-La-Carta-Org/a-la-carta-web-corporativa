# Despliegue

Pasos para publicar `alacarta.com`. **Hoy** (08/12/2026) la web está en GitHub
(`A-La-Carta-Org/a-la-carta-web-corporativa`) y se publica en **Vercel**
(`a-la-carta-web-corporativa.vercel.app`), sin dominio propio. Se publica **con un tag**:
[PUBLICAR.md](PUBLICAR.md) (cómo publicar y cómo volver atrás). Lo de Coolify, el dominio y el DNS
de abajo sigue sin hacer: queda como plan si se sale de Vercel.

## 1. Repositorio en GitHub

1. Crear la organización `alacarta` (o usar la cuenta existente) y el repositorio privado
   `alacarta-web-corporativa`.
2. En local:
   ```bash
   git remote add origin git@github.com:<org>/alacarta-web-corporativa.git
   git push -u origin main
   ```
3. Proteger `main`: PR obligatoria, CI en verde, sin force-push.
4. Ramas: `main` (producción), `develop` (integración, opcional al principio), ramas cortas
   `feat/*`, `fix/*`, `docs/*`.
5. Activar Dependabot para npm (actualizaciones mensuales agrupadas).

## 2. Integración continua

`.github/workflows/ci.yml`: en cada push y PR ejecuta tipos, lint, formato, las pruebas de
`publicar.mjs`, build y comprobación de enlaces, y sube `dist/` como artefacto. No despliega:
publica `.github/workflows/publicar.yml` al empujar un tag `v*` ([PUBLICAR.md](PUBLICAR.md)).

Opcional más adelante: previsualización por PR (Coolify soporta "preview deployments" desde PR).

## 3. Coolify

1. En Coolify, **nuevo recurso → Aplicación → desde repositorio Git** (GitHub App conectada).
2. Build pack: **Dockerfile** (el del repositorio). Puerto expuesto: `80`.
3. Variables de entorno marcadas como **Build Variable** (se hornean en el bundle):
   - `PUBLIC_FORM_ENDPOINT`
   - `PUBLIC_ANALYTICS_PROVIDER` y `PUBLIC_ANALYTICS_ID` (vacías si no hay analítica)
4. Dominio: `alacarta.com` y `www.alacarta.com` (redirigir `www` al apex en Coolify o en nginx).
5. Sin despliegue automático desde `main`: rama `produccion`, que mueve `publicar.yml` al empujar
   un tag (adaptar `publicar.yml` al webhook de Coolify, como `gestitec-web-corporativa`), y
   **Include Source Commit in Build** activado para que `/version.json` diga el commit.
6. Healthcheck: el Dockerfile ya lo define (`wget` a `/`).
7. Recursos: la web estática necesita muy poco (128 MB de RAM sobran).

Primer despliegue: **staging** en `staging.alacarta.com` con `robots` bloqueado (añadir cabecera
`X-Robots-Tag: noindex` en Coolify o una variante de `nginx.conf`) antes del dominio real.

## 4. Dominio, DNS y SSL

1. Comprobar disponibilidad y registrar `alacarta.com` (y, si es viable, `alacarta.es`, `.app`).
   Si el `.com` no estuviera disponible, decidir alternativa antes de publicar nada (ver TODO).
2. DNS (en el registrador o en Cloudflare):
   - `A alacarta.com → IP del VPS`
   - `CNAME www → alacarta.com`
   - Subdominios futuros: `app`, `api`, `tpv`, `carta`, `pedidos`, `reservas`, `staging`.
   - Correo: `MX`, `SPF`, `DKIM`, `DMARC` del proveedor de correo elegido.
3. SSL: Coolify emite y renueva certificados Let's Encrypt automáticamente al asignar el dominio.
   Forzar HTTPS en el proxy.
4. Cabeceras de seguridad (CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` y
   `Permissions-Policy`), las mismas en los dos sitios donde se puede servir la web:
   - **Vercel** (hoy): `vercel.json`, regla `"source": "/(.*)"`.
   - **nginx** (repuesto, Coolify): `nginx-cabeceras.conf`, que el `Dockerfile` copia a
     `/etc/nginx/snippets/cabeceras-seguridad.conf`. `nginx.conf` lo incluye en el `server` y en
     cada `location` con su propio `add_header` (si no, nginx quita las del `server`).

   `npm run check:headers` (en `npm test` y en el CI) falla si falta alguna, si los valores de
   `vercel.json` y `nginx-cabeceras.conf` no coinciden o si un `location` con `add_header` no
   incluye el fichero. Al añadir analítica o un servicio externo (scripts, fuentes, iframes), su
   origen se añade a la CSP en los dos ficheros. `Strict-Transport-Security` ya la pone Vercel; en
   nginx, añadirla en el proxy cuando HTTPS esté estable.

5. Rutas: Astro genera `/precios.html` y los enlaces van a `/precios`, sin barra final. nginx lo
   resuelve con `try_files $uri.html` y quita la barra; Vercel, con `"cleanUrls": true` y
   `"trailingSlash": false` en `vercel.json` (sin ellos, todo menos la portada da 404). Las
   redirecciones de slugs antiguos (`location = … { return 301 …; }` en `nginx.conf`) van también en
   `redirects` de `vercel.json`, y `npm run check:headers` falla si los dos ficheros no coinciden.

## 5. Variables de entorno

| Variable                    | Dónde     | Qué hace                                               |
| --------------------------- | --------- | ------------------------------------------------------ |
| `PUBLIC_FORM_ENDPOINT`      | build     | URL que recibe los formularios (POST JSON)             |
| `PUBLIC_ANALYTICS_PROVIDER` | build     | Proveedor de analítica (vacío = ninguno)               |
| `PUBLIC_ANALYTICS_ID`       | build     | Identificador de analítica                             |
| `ASTRO_TELEMETRY_DISABLED`  | build     | Ya fijado a 1 en el Dockerfile                         |

`.env.example` documenta cada una. `.env` nunca se sube.

## 6. Formularios

El formulario envía JSON a `PUBLIC_FORM_ENDPOINT`. Opciones, de más simple a más propia:

1. Servicio de formularios con endpoint JSON y notificación por correo.
2. Función serverless o pequeño servicio en el VPS (Coolify) que valida, guarda y reenvía al
   correo y al CRM.
3. La futura API de alaCarta (`api.alacarta.com/leads`).

Sea cual sea, debe: aceptar CORS desde `alacarta.com`, responder `2xx` en JSON, limitar
frecuencia, y guardar el consentimiento con fecha y origen.

Contrato que ya usa la web (fase 6, `docs/auditoria/11`):

- **Con JavaScript**: `POST` con `Content-Type: application/json`. Demo y llamada
  (`src/components/islands/LeadForm.vue`): `tipo` (`demo|llamada|propuesta|fundador`), datos del
  local, `productos`, contacto, `preferencia`, `franja`, contexto de la URL (`origen`, `motivo`,
  `plan`, `config`, `config_tipo`, `equipo`, `resumen`) y atribución (`entrada`, `referrer`,
  `llegada`, `utm_*`, `demo_completada`). Contacto (`ContactForm.vue`): `tipo: "contacto"`,
  `motivo`, `nombre`, `email`, `empresa`, `mensaje`. Con `2xx`, la web redirige a
  `/gracias?tipo=…`; con error, ofrece el correo.
- **Sin JavaScript**: el mismo formulario hace un `POST` normal (`application/x-www-form-urlencoded`)
  al endpoint, con un campo `redireccion` (`/gracias?tipo=demo` o `/gracias?tipo=contacto`). El
  endpoint debería aceptar los dos formatos y, en el envío sin JS, redirigir a esa ruta.
- **Sin endpoint** (hoy): la web abre el correo con la solicitud ya escrita y lleva a
  `/gracias?…&via=correo`. Sin JS, el formulario se envía a `mailto:` (texto plano).

## 7. Build y release

- Cada publicación es un tag `vMAYOR.MENOR` (`v1.0`, `v1.1`…; `v1.1.1` para lo urgente). El nombre
  del tag es la versión: `package.json` no la repite.
- `publicar.yml` solo publica un commit de `main` con el CI en verde.
- Volver atrás: relanzar la tirada de `publicar` del tag anterior, o Instant Rollback en Vercel.
  Todo en [PUBLICAR.md](PUBLICAR.md).

## 8. Checklist de publicación

Antes del primer despliegue público:

- [ ] Dominio registrado y DNS apuntando al VPS.
- [ ] Textos legales con la sociedad titular, NIF y dirección; revisados por asesor.
- [ ] Correo `hola@` y `soporte@` operativos (y SPF/DKIM/DMARC).
- [ ] `PUBLIC_FORM_ENDPOINT` funcionando y probado con un envío real.
- [ ] Cifras de `src/data/pricing.ts` confirmadas o nota "orientativo" mantenida.
- [ ] `npm test` en verde en CI.
- [ ] Staging revisado en móvil y escritorio.
- [ ] Open Graph comprobado en un validador de previsualizaciones.
- [ ] Search Console verificada y sitemap enviado.
- [ ] Monitorización de disponibilidad activada.
- [ ] Copia de seguridad del repositorio (GitHub ya lo es; tag `v1.0`).

Después del despliegue:

- [ ] Comprobar `curl -I https://alacarta.com/precios` (200, canonical correcto, sin barra final).
- [ ] Comprobar `/404` para una URL inexistente.
- [ ] Comprobar que `/legal/*` lleva `noindex`.
- [ ] Lighthouse en móvil: rendimiento, accesibilidad y SEO por encima de 95.
