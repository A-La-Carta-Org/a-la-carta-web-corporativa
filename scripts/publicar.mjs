// Publicar en producción con un tag (lo usa .github/workflows/publicar.yml; INF-64).
// Cómo se publica y cómo se vuelve atrás: docs/PUBLICAR.md.
//
//   node scripts/publicar.mjs comprobar <tag>     antes de tocar la rama de producción
//   node scripts/publicar.mjs web <tag> <desde>   espera a que la web sea la del tag
//   node scripts/publicar.mjs cual                qué tag hay en producción ahora
//
// `<desde>` es la hora (ISO) de antes de mover la rama. `comprobar` también sirve en local antes
// de empujar el tag (con `GITHUB_TOKEN`, o `gh auth token`, para preguntar por el CI):
//
//   git tag -a v1.1 origin/main -m "…" && GITHUB_TOKEN=$(gh auth token) \
//     GITHUB_REPOSITORY=A-La-Carta-Org/a-la-carta-web-corporativa node scripts/publicar.mjs comprobar v1.1
//
// Qué exige `comprobar`, y por qué:
// 1. El tag es un número de versión: vMAYOR.MENOR por subida (v1.0 → v1.1), o
//    vMAYOR.MENOR.PARCHE para lo urgente que sale suelto (v1.1.1). Nunca la fecha (INF-124).
// 2. El commit está en `main`: lo que se publica ha pasado por la rama de integración.
// 3. El CI de ese código, en un push a `main`, está en verde. `ci.yml` no corre en un push que
//    solo toca tareas, docs o el README de la raíz (RUTAS_SIN_CI): vale entonces la última tirada
//    en verde de un commit anterior desde el que solo ha cambiado eso, porque el build sería el
//    mismo (INF-144, INF-414). La del commit se pide por `head_sha`: también la encuentra para un
//    tag antiguo.
// 4. Vercel publica en producción la cabeza de su «Production Branch», no un commit. Si esa
//    rama es `main` (`VERCEL_RAMA` sin poner), el tag tiene que ser la cabeza de `main`: Vercel
//    ya la publicó al recibir el push. Con `VERCEL_RAMA=produccion`, el workflow mueve esa rama
//    al commit del tag, Vercel la publica, y vale cualquier commit de `main` (también uno
//    anterior, para volver atrás).
//
// Cómo sabe que ya está publicado: la web dice su commit en `/version.json`
// (src/pages/version.json.ts). Si no lo dice (`commit: null`), se conforma con que se haya
// construido después de `<desde>` y avisa.
//
// Deja `sha` en `GITHUB_OUTPUT`.

import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { setTimeout as esperar } from 'node:timers/promises';

// MAYOR, como mucho de 3 cifras: así un tag con la fecha (v2026.12.15, que si no encajaría
// como MAYOR.MENOR.PARCHE) no pasa.
export const FORMATO_TAG = /^v(0|[1-9]\d{0,2})\.(0|[1-9]\d*)(\.[1-9]\d*)?$/;

/**
 * Las de `on.push.paths-ignore` de ci.yml: lo que solo toca esto no lanza el CI. Solo el README de
 * la raíz: las guías de src/content/ son .md y se construyen.
 */
export const RUTAS_SIN_CI = ['backlog/**', 'docs/**', 'README.md'];

const WEB = process.env.PUBLICAR_WEB || 'https://a-la-carta-web-corporativa.vercel.app';
const PLAZO_MIN = Number(process.env.PUBLICAR_PLAZO_MIN ?? 20);
const CADA_S = Number(process.env.PUBLICAR_CADA_S ?? 15);

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function fallar(mensaje) {
  console.error(`::error::${mensaje}`);
  process.exit(1);
}

/**
 * ¿Lo que responde `/version.json` es ya lo del commit? Con commit, tiene que ser ese. Sin él,
 * basta con que `construida` no sea anterior a `desde`: es lo que se construyó tras mover la rama.
 */
export function esDelCommit(respuesta, sha, desde) {
  if (!respuesta || typeof respuesta !== 'object') return false;
  if (respuesta.commit) return respuesta.commit === sha;
  const cuando = Date.parse(respuesta.construida);
  // `construida` va en segundos enteros: `desde` se redondea hacia abajo.
  return Number.isFinite(cuando) && cuando >= Math.floor(Date.parse(desde) / 1000) * 1000;
}

/**
 * Lo que dice el error de «Esperar a la web» cuando se acaba el plazo y la web sigue con lo de
 * antes de mover la rama: producción no ha cambiado (el build de Vercel falló o va lento).
 * subidas.py busca esta frase en el log para no parar las demás publicaciones de la noche
 * (infraestructura/servidor/subidas/subidas.py, MARCA_WEB_IGUAL; INF-538, INF-544).
 */
export const MARCA_WEB_IGUAL = 'la web sigue con la imagen de antes';

/**
 * ¿`/version.json` responde, pero con lo construido antes de `desde` (y, si dice su commit, no el
 * del tag)? Es la web de antes: no ha cambiado.
 * @param {unknown} respuesta lo último que dio `/version.json`
 */
export const sigueIgual = (respuesta, sha, desde) =>
  !!respuesta &&
  typeof respuesta === 'object' &&
  !esDelCommit(respuesta, sha, desde) &&
  Date.parse(respuesta.construida) < Math.floor(Date.parse(desde) / 1000) * 1000;

/**
 * ¿El fichero es de los que no lanzan el CI (RUTAS_SIN_CI)?
 * @param {string} fichero
 */
export const sinCi = (fichero) =>
  fichero.startsWith('backlog/') || fichero.startsWith('docs/') || fichero === 'README.md';

/** ¿`a` es antecesor de `b` (o el mismo)? */
const esAncestro = (a, b) => {
  try {
    git('merge-base', '--is-ancestor', a, b);
    return true;
  } catch {
    return false;
  }
};

/**
 * ¿De `a` a `b` solo cambian ficheros que no lanzan el CI? Con `-z`: sin él, git entrecomilla las
 * rutas con acentos o «–» (`"backlog/milestones/m-1 - sprint-0712\342\200\223…"`, los hitos de
 * Backlog) y ya no empiezan por `backlog/`. Con `--no-renames`: un fichero movido de código a docs/
 * sale con sus dos rutas; sin él, solo con la nueva, y parecería «sin CI». `cwd`: el repo (las
 * pruebas).
 */
export const soloSinCi = (a, b, cwd = process.cwd()) => {
  try {
    return execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', a, b], {
      cwd,
      encoding: 'utf8',
    })
      .split('\0')
      .filter(Boolean)
      .every(sinCi);
  } catch {
    return false;
  }
};

/**
 * De las tiradas en verde (la más nueva primero), la que prueba el código de `sha`: la suya o la
 * de un commit anterior desde el que solo han cambiado tareas, docs o el README. Sin ninguna, `null`.
 */
export function tiradaQueLoPrueba(
  tiradas,
  sha,
  { esAncestro: ancestro = esAncestro, soloSinCi: solo = (a, b) => soloSinCi(a, b) } = {}
) {
  return (
    tiradas.find(
      (t) => t.head_sha === sha || (ancestro(t.head_sha, sha) && solo(t.head_sha, sha))
    ) ?? null
  );
}

/** Páginas de tiradas que recorre como mucho: GitHub no da más de 1000 resultados con filtros. */
export const PAGINAS_MAX = 10;

/**
 * La tirada en verde que prueba el código de `sha` (`tiradaQueLoPrueba`), o `null`.
 * Primero pregunta por la del propio commit (`head_sha`), que GitHub encuentra aunque sea antigua
 * (volver a un tag de hace meses). Si no la hay, porque el commit solo tocó tareas o docs, recorre
 * las tiradas página a página, la más nueva primero, hasta dar con la de un commit anterior.
 * `pagina(filtro)` devuelve las tiradas en verde de ci.yml en un push a main con ese filtro extra.
 */
export async function buscarTirada(sha, pagina, opciones) {
  const propia = await pagina({ head_sha: sha, per_page: '1' });
  if (propia.length) return propia[0];
  for (let n = 1; n <= PAGINAS_MAX; n++) {
    const tiradas = await pagina({ per_page: '100', page: String(n) });
    const tirada = tiradaQueLoPrueba(tiradas, sha, opciones);
    if (tirada || tiradas.length < 100) return tirada;
  }
  return null;
}

/** Una página de tiradas en verde de ci.yml en un push a main, la más nueva primero. */
async function paginaDeTiradas(extra) {
  const {
    GITHUB_API_URL = 'https://api.github.com',
    GITHUB_REPOSITORY,
    GITHUB_TOKEN,
  } = process.env;
  if (!GITHUB_REPOSITORY || !GITHUB_TOKEN)
    fallar('Faltan GITHUB_REPOSITORY y GITHUB_TOKEN para mirar el CI.');
  const filtro = new URLSearchParams({
    event: 'push',
    branch: 'main',
    status: 'success',
    ...extra,
  });
  const r = await fetch(
    `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/actions/workflows/ci.yml/runs?${filtro}`,
    { headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json' } }
  );
  if (!r.ok) fallar(`GitHub responde ${r.status} al buscar las tiradas de ci.yml.`);
  return (await r.json()).workflow_runs ?? [];
}

async function comprobar(tag) {
  if (!FORMATO_TAG.test(tag))
    fallar(`El tag ${tag} no es vMAYOR.MENOR (v1.1) ni vMAYOR.MENOR.PARCHE (v1.1.1).`);

  const sha = git('rev-parse', `${tag}^{commit}`);
  git('fetch', '--quiet', 'origin', 'main');
  const main = git('rev-parse', 'origin/main');
  try {
    git('merge-base', '--is-ancestor', sha, main);
  } catch {
    fallar(`${tag} (${sha}) no está en main. Solo se publica lo que ha entrado en main.`);
  }

  const tirada = await buscarTirada(sha, paginaDeTiradas);
  if (!tirada)
    fallar(
      `No hay una tirada de ci.yml en verde, en un push a main, que pruebe el código de ${sha} ` +
        '(o aún no ha acabado). Espera y relanza.'
    );

  const rama = process.env.VERCEL_RAMA || 'main';
  if (rama === 'main' && sha !== main)
    fallar(
      `Vercel publica la cabeza de main (${main}), no ${sha}. Etiqueta la cabeza de main, ` +
        'o pon a Vercel a publicar la rama produccion (docs/PUBLICAR.md).'
    );

  console.log(`✓ ${tag}: ${sha}, CI en verde (${tirada.html_url}), Vercel publica ${rama}.`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `sha=${sha}\n`);
}

async function leer(url) {
  try {
    const r = await fetch(url, { headers: { 'cache-control': 'no-cache' } });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

async function web(tag, desde) {
  if (!Number.isFinite(Date.parse(desde))) fallar(`<desde> no es una fecha: ${desde}`);
  const sha = git('rev-parse', `${tag}^{commit}`);
  const url = `${WEB}/version.json`;
  const fin = Date.now() + PLAZO_MIN * 60_000;
  let ultimo;
  while (Date.now() < fin) {
    ultimo = await leer(`${url}?t=${Date.now()}`);
    if (esDelCommit(ultimo, sha, desde)) {
      if (!ultimo.commit)
        console.log(
          `::warning::${url} no dice su commit (Vercel no pasó VERCEL_GIT_COMMIT_SHA). Se da por ` +
            `bueno porque se construyó después de ${desde}.`
        );
      return console.log(`✓ la web es ${sha} (${tag})`);
    }
    await esperar(CADA_S * 1000);
  }
  if (sigueIgual(ultimo, sha, desde))
    fallar(
      `${PLAZO_MIN} min y ${MARCA_WEB_IGUAL} (${JSON.stringify(ultimo)}, construida antes de ` +
        `${desde}): producción no ha cambiado, pero no es ${sha}. Mira en Vercel → Deployments si el ` +
        'build falló o sigue en marcha (docs/PUBLICAR.md).'
    );
  fallar(
    `${PLAZO_MIN} min y la web no es ${sha} (lo último: ${JSON.stringify(ultimo)}). ` +
      'Mira Vercel → Deployments (docs/PUBLICAR.md).'
  );
}

async function cual() {
  const { commit } = (await leer(`${WEB}/version.json?t=${Date.now()}`)) ?? {};
  const tags = commit
    ? git('tag', '--points-at', commit, '--sort=-v:refname')
        .split('\n')
        .filter((t) => FORMATO_TAG.test(t))
    : [];
  console.log(
    `la web: ${commit ?? 'no dice su commit'}${tags.length ? ` = ${tags.join(', ')}` : ''}`
  );
}

const ordenes = { comprobar, web, cual };
if (import.meta.url === `file://${process.argv[1]}`) {
  const [orden, tag, desde] = process.argv.slice(2);
  if (!ordenes[orden] || (orden !== 'cual' && !tag))
    fallar('Uso: node scripts/publicar.mjs comprobar <tag> | web <tag> <desde> | cual');
  await ordenes[orden](tag, desde);
}
