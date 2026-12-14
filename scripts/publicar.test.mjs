// Pruebas de scripts/publicar.mjs (`npm run check:publicar`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  FORMATO_TAG,
  PAGINAS_MAX,
  RUTAS_SIN_CI,
  MARCA_WEB_IGUAL,
  buscarTirada,
  esDelCommit,
  sigueIgual,
  sinCi,
  soloSinCi,
  tiradaQueLoPrueba,
} from './publicar.mjs';

const SHA = 'e17f82e0c0ffee0000000000000000000000beef';
const DESDE = '2026-12-09T01:00:00.500Z';

test('los tags que publican: vMAYOR.MENOR y vMAYOR.MENOR.PARCHE', () => {
  for (const tag of ['v1.0', 'v1.1', 'v1.10', 'v1.1.1', 'v2.0', 'v0.9', 'v999.3.12'])
    assert.match(tag, FORMATO_TAG);
  for (const tag of [
    '1.0',
    'v1',
    'v1.0.0',
    'v01.2',
    'v1.02',
    'v1.2.3.4',
    'v1.2-rc',
    'v2026.12.15',
    'v2026.12.15.2',
  ])
    assert.doesNotMatch(tag, FORMATO_TAG);
});

test('con commit, solo vale el del tag', () => {
  assert.equal(esDelCommit({ commit: SHA, construida: '2020-01-01T00:00:00Z' }, SHA, DESDE), true);
  assert.equal(
    esDelCommit({ commit: 'otro', construida: '2030-01-01T00:00:00Z' }, SHA, DESDE),
    false
  );
});

test('sin commit, vale lo construido tras mover la rama', () => {
  assert.equal(esDelCommit({ commit: null, construida: '2026-12-09T01:00:00Z' }, SHA, DESDE), true);
  assert.equal(
    esDelCommit({ commit: null, construida: '2026-12-09T00:59:59Z' }, SHA, DESDE),
    false
  );
  assert.equal(esDelCommit({ commit: null }, SHA, DESDE), false);
});

test('sin respuesta (la web caída, el 404 de antes de /version.json) no vale', () => {
  assert.equal(esDelCommit(null, SHA, DESDE), false);
  assert.equal(esDelCommit('<html>', SHA, DESDE), false);
});

test('sigueIgual: responde, pero con lo construido antes de mover la rama (INF-544)', () => {
  const igual = (r) => sigueIgual(r, SHA, DESDE);
  // El build de Vercel falló o va lento: sigue la web de antes.
  assert.equal(igual({ commit: null, construida: '2026-12-08T23:39:06Z' }), true);
  assert.equal(igual({ commit: 'otro', construida: '2026-12-08T23:39:06Z' }), true);
  // Una nueva que no es la del tag, la del tag, o caída o sin fecha: no es «igual que antes».
  assert.equal(igual({ commit: 'otro', construida: '2026-12-09T01:00:05Z' }), false);
  assert.equal(igual({ commit: SHA, construida: '2026-12-08T23:39:06Z' }), false);
  assert.equal(igual({ commit: null }), false);
  assert.equal(igual(null), false);
  // subidas.py busca esta frase en el log: si cambia aquí, cambia allí (MARCA_WEB_IGUAL).
  assert.equal(MARCA_WEB_IGUAL, 'la web sigue con la imagen de antes');
});

test('RUTAS_SIN_CI son las de paths-ignore del push de ci.yml (INF-144)', () => {
  const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  const linea = /^ {4}paths-ignore: \[(.*)\]$/m.exec(ci)?.[1];
  assert.ok(linea, 'ci.yml sin paths-ignore en una línea');
  assert.deepEqual(
    linea.split(',').map((r) => r.trim().replace(/^'|'$/g, '')),
    RUTAS_SIN_CI
  );
});

test('sinCi: tareas, docs y el README de la raíz; las guías .md de src/content/ se construyen', () => {
  for (const si of ['backlog/tasks/acw-1 - algo.md', 'docs/PUBLICAR.md', 'README.md'])
    assert.equal(sinCi(si), true, si);
  for (const no of [
    'src/content/guias/carta.md',
    'src/pages/index.astro',
    'scripts/publicar.mjs',
    '.github/workflows/ci.yml',
    'docsx/a.ts',
  ])
    assert.equal(sinCi(no), false, no);
});

test('vale la tirada del commit o la de un antecesor del que solo cambian tareas, docs o .md (INF-414)', () => {
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((x) => x.repeat(40));
  // a ← b ← c: de a a c solo cambian docs; de b a c, código. d no es antecesor de c.
  const opciones = {
    esAncestro: (x, y) => y === c && (x === a || x === b),
    soloSinCi: (x, y) => x === a && y === c,
  };
  const tirada = (sha) => ({ head_sha: sha });
  assert.equal(tiradaQueLoPrueba([tirada(c), tirada(a)], c, opciones)?.head_sha, c);
  assert.equal(tiradaQueLoPrueba([tirada(d), tirada(a)], c, opciones)?.head_sha, a);
  // b es antecesor, pero de b a c cambia el código: su tirada no prueba c.
  assert.equal(tiradaQueLoPrueba([tirada(b)], c, opciones), null);
  assert.equal(tiradaQueLoPrueba([tirada(d)], c, opciones), null);
  assert.equal(tiradaQueLoPrueba([], c, opciones), null);
});

test('buscarTirada: la del commit por head_sha aunque sea antigua, o la de un antecesor en las páginas', async () => {
  const [a, c, x] = ['a', 'c', 'x'].map((l) => l.repeat(40));
  const opciones = {
    esAncestro: (p, q) => p === a && q === c,
    soloSinCi: (p, q) => p === a && q === c,
  };
  const tirada = (sha) => ({ head_sha: sha });
  // Más de 100 tiradas en verde después: la de c ya no está en la primera página.
  const recientes = Array.from({ length: 100 }, () => tirada(x));
  const pedidas = [];
  const github = (lista) => async (filtro) => {
    pedidas.push(filtro);
    if (filtro.head_sha) return lista.filter((t) => t.head_sha === filtro.head_sha);
    const n = Number(filtro.page);
    return lista.slice((n - 1) * 100, n * 100);
  };

  assert.equal((await buscarTirada(c, github([...recientes, tirada(c)]), opciones))?.head_sha, c);
  assert.deepEqual(pedidas, [{ head_sha: c, per_page: '1' }]);

  // c solo tocó tareas y no tuvo tirada (el tag v1.1): vale la de a, en la segunda página.
  pedidas.length = 0;
  assert.equal((await buscarTirada(c, github([...recientes, tirada(a)]), opciones))?.head_sha, a);
  assert.equal(pedidas.length, 3);

  // Sin ninguna, `null`, y no pasa de las páginas que GitHub da.
  pedidas.length = 0;
  const muchas = Array.from({ length: 100 * (PAGINAS_MAX + 2) }, () => tirada(x));
  assert.equal(await buscarTirada(c, github(muchas), opciones), null);
  assert.equal(pedidas.length, 1 + PAGINAS_MAX);
  assert.equal(await buscarTirada(c, github([]), opciones), null);
});

test('soloSinCi con git de verdad, también con rutas con acentos o «–» (los hitos de Backlog)', () => {
  const repo = mkdtempSync(path.join(tmpdir(), 'publicar-'));
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
  const commit = (fichero) => {
    mkdirSync(path.dirname(path.join(repo, fichero)), { recursive: true });
    writeFileSync(path.join(repo, fichero), `${fichero}\n`, { flag: 'a' });
    git('add', '-A');
    git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', fichero);
    return git('rev-parse', 'HEAD');
  };
  try {
    git('init', '-q');
    const a = commit('src/pages/index.astro');
    const b = commit('backlog/milestones/m-1 - sprint-0712–1312.md');
    const c = commit('docs/guía.md');
    const e = commit('src/content/guía.md');
    const d = commit('src/pages/index.astro');
    assert.equal(soloSinCi(a, c, repo), true);
    assert.equal(soloSinCi(b, c, repo), true);
    assert.equal(soloSinCi(a, d, repo), false);
    assert.equal(soloSinCi(c, e, repo), false);
    // Mover código a docs/: sin `--no-renames`, git solo enseña la ruta nueva y parecería «sin CI».
    git('mv', 'src/pages/index.astro', 'docs/index.astro');
    git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'mover');
    assert.equal(soloSinCi(d, git('rev-parse', 'HEAD'), repo), false);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});
