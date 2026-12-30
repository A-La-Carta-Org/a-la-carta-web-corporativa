# Publicar en producción con un tag

Desde el 08/12/2026 (INF-64) la web se publica con un **tag `v*`** empujado a GitHub, que lanza
[`publicar.yml`](../.github/workflows/publicar.yml). `ci.yml` solo prueba. Así se sube por tandas,
como el resto de apps de AJV Group: se juntan varias tareas en `main` y un tag las publica juntas.
Cuándo y quién lo decide: `~/proyectos/auditoria/runner/politica.md`, «Subir a producción».

## Dónde se publica

En **Vercel** (proyecto `a-la-carta-web-corporativa`, GitHub App de Vercel instalada en la org
`A-La-Carta-Org`). Producción: <https://a-la-carta-web-corporativa.vercel.app>. Vercel construye y
publica en producción cada push a su **Production Branch**; las demás ramas solo dan
previsualizaciones. El `Dockerfile` y `nginx.conf` siguen listos por si un día se pasa a Coolify
([DESPLIEGUE.md](DESPLIEGUE.md)).

## El nombre del tag

Número de versión, nunca la fecha (INF-124): `vMAYOR.MENOR` por subida (`v1.0` → `v1.1`) y
`vMAYOR.MENOR.PARCHE` para lo urgente que sale suelto (`v1.1.1`; la siguiente vuelve a `v1.2`).
`MAYOR` sube solo con un cambio grande. El primer tag es `v1.0`. El nombre es la versión: ningún
fichero del repo la repite.

## Qué hace `publicar.yml`

1. **Comprueba el tag** (`node scripts/publicar.mjs comprobar <tag>`): el formato, que el commit
   esté en `main` y que el CI de ese código, en un push a `main`, esté en verde. Si el commit solo
   toca tareas, docs o el `README.md` de la raíz (el `paths-ignore` de `ci.yml`), no tiene tirada
   propia: vale la del último commit anterior con código, porque el build es el mismo (INF-414).
   Si Vercel aún publica `main` (ver abajo), el commit tiene que ser además la cabeza de `main`. Si
   algo no cuadra, para **sin tocar producción**.
2. **Mueve la rama `produccion`** al commit del tag (`git push --force`), si Vercel publica esa
   rama (variable `VERCEL_RAMA=produccion`). Vercel la recibe, la construye y la publica.
3. **Espera**, hasta 20 min, a que `/version.json` de la web dé el commit del tag.

Verde quiere decir **publicado y comprobado**.

Si se acaba el plazo y `/version.json` sigue con lo construido antes de mover la rama, el error lo
dice con «la web sigue con la imagen de antes»: producción no ha cambiado (el build de Vercel falló
o va lento; míralo en Vercel → **Deployments**). `subidas.py` busca esa frase para apuntar la web
como no publicada sin parar las demás de la noche (INF-538, INF-544).

## Publicar

Con el CI de `main` en verde sobre el commit que se va a publicar:

```bash
git fetch origin
git tag -a v1.1 origin/main -m "Entremesas · Web corporativa v1.1: INF-64, INF-162…"
# Opcional: la misma comprobación que hará el workflow, antes de empujar.
GITHUB_TOKEN=$(gh auth token) GITHUB_REPOSITORY=A-La-Carta-Org/a-la-carta-web-corporativa \
  VERCEL_RAMA=produccion node scripts/publicar.mjs comprobar v1.1
git push origin v1.1
gh run watch "$(gh run list -w publicar -L 1 --json databaseId -q '.[0].databaseId')"
```

La nota del tag (y su GitHub Release) lleva las tareas con su ID. De noche lo hace solo
`subidas.py` (infraestructura, `servidor/subidas/`).

## Qué hay en producción

```bash
node scripts/publicar.mjs cual
# la web: e17f82e4d33d6085aff9675c260f98802e7789b7 = v1.0   (ejemplo)
```

O a mano: `curl -s https://a-la-carta-web-corporativa.vercel.app/version.json` da el `commit`
(y `construida`), y `git tag --points-at <commit>` su tag. `/version.json` lo genera
`src/pages/version.json.ts` con el commit que pasa Vercel (`VERCEL_GIT_COMMIT_SHA`) o Coolify
(`SOURCE_COMMIT`).

## Volver al tag anterior

Un tag no se mueve ni se borra nunca. Para volver atrás:

- **Con `VERCEL_RAMA=produccion`** (lo normal): GitHub → Actions → `publicar` → la tirada del tag
  anterior → **Re-run all jobs**. Mueve `produccion` a ese commit, Vercel lo publica y se
  comprueba. Con la CLI: `gh run rerun <id>`.
- **Lo más rápido, o si el tag anterior es de antes de `publicar.yml`** (el primero, `v1.0`):
  Vercel → el proyecto → **Deployments** → el despliegue de producción anterior → **Instant
  Rollback** (o **Promote to Production**). Después, arreglar `main` con un `git revert` y publicar
  un tag nuevo: el siguiente push a `produccion` vuelve a mandar.

## Qué rama publica Vercel

Vercel publica la cabeza de su Production Branch, no un commit. La variable de Actions
`VERCEL_RAMA` dice cuál es:

| `VERCEL_RAMA`        | Vercel publica | Qué pasa al subir a `main`               | Qué tag se puede publicar                                                                   |
| -------------------- | -------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------- |
| sin poner (o `main`) | `main`         | **se publica solo** (lo de antes)        | solo la cabeza de `main`, que ya está publicada: el workflow solo lo comprueba              |
| `produccion`         | `produccion`   | nada: solo una previsualización          | cualquier commit de `main` con el CI en verde; volver atrás es relanzar la tirada del tag   |

**El primer tag, `v1.0`**, va sobre lo que ya está en producción y no publica nada nuevo. Mientras
Vercel publique `main`, lo que hay en producción es la cabeza de `main`: lo pone `subidas.py` la
primera madrugada (o el coordinador con «Publicar»), y `publicar.yml` solo comprueba que
`/version.json` ya es ese commit.

**Pasar a `produccion`** (lo hace Jordi, una vez; tarea INF-163, sale de INF-64):

1. La rama, sobre lo que hay en producción (`node scripts/publicar.mjs cual`; si aún no hay
   `/version.json`, es `e17f82e`). Empujarla no publica nada: Vercel aún publica `main`.
   ```bash
   git fetch origin --tags
   git push origin "$(git rev-parse 'v1.0^{commit}' 2>/dev/null || git rev-parse origin/main):refs/heads/produccion"
   ```
2. Vercel → `a-la-carta-web-corporativa` → **Settings → Environments → Production → Branch
   Tracking** = `produccion`. Guardar, sin redesplegar.
3. `gh variable set VERCEL_RAMA --body produccion -R A-La-Carta-Org/a-la-carta-web-corporativa`.

Desde ahí, subir a `main` ya no publica (solo da una previsualización) y la rama no se toca a mano:
la mueve `publicar.yml`. `despliega.py` (infraestructura, `servidor/loop-backlog/`) mira la
variable `VERCEL_RAMA` para saber que este repo ya no publica al subir. Cuando la web tenga su
dominio (`entremesas.app`), se pone la variable `PUBLICAR_WEB` (sin ella, `publicar.mjs` mira
`https://a-la-carta-web-corporativa.vercel.app`).
