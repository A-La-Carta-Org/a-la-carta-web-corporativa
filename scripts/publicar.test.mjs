// Pruebas de scripts/publicar.mjs (`npm run check:publicar`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORMATO_TAG, esDelCommit } from './publicar.mjs';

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
