/**
 * Pasa un SVG por svgo (INF-1158). package.json le impone css-select 7 y css-what 8.1, unas
 * versiones mayores que las que svgo declara: esto avisa si dejan de entenderse. La web aún no
 * optimiza SVG; svgo está en devDependencies para que la prueba no dependa de Astro. Se lanza con `npm run check:svgo`; sobra cuando se quite el
 * override.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { optimize } from 'svgo';

const svg = (contenido) => `<svg xmlns="http://www.w3.org/2000/svg">${contenido}</svg>`;
const optimizar = (contenido, ...plugins) => optimize(svg(contenido), { plugins }).data;

test('inlineStyles lleva cada regla a su elemento (clase, descendiente, id y atributo)', () => {
  const salida = optimizar(
    '<style>.a{fill:red} g > rect{stroke:blue} #c{opacity:.5} [data-x="1"]{stroke-width:2}</style>' +
      '<path class="a"/><g><rect/></g><circle id="c"/><line data-x="1"/>',
    { name: 'inlineStyles', params: { onlyMatchedOnce: false } }
  );

  assert.match(salida, /<path style="fill:red"/);
  assert.match(salida, /<rect style="stroke:#00f"|<rect style="stroke:blue"/);
  assert.match(salida, /<circle[^>]* style="opacity:\.5"/);
  assert.match(salida, /<line[^>]* style="stroke-width:2"/);
});

test('removeAttributesBySelector solo toca lo que casa con el selector', () => {
  const salida = optimizar('<rect fill="red"/><g><rect fill="red"/></g>', {
    name: 'removeAttributesBySelector',
    params: { selector: 'g > rect:first-child', attributes: 'fill' },
  });

  assert.equal(salida, svg('<rect fill="red"/><g><rect/></g>'));
});

test('removeDeprecatedAttrs respeta el atributo que usa un selector', () => {
  const salida = optimizar(
    '<style>[version]{fill:red}</style><rect version="1.1"/>',
    'removeDeprecatedAttrs'
  );

  assert.match(salida, /<rect version="1\.1"\/>/);
});

test('el preset por defecto optimiza un SVG con estilos y degradado', () => {
  const salida = optimizar(
    '<defs><linearGradient id="g"><stop stop-color="red"/></linearGradient></defs>' +
      '<style>.a{fill:url(#g)}</style><rect class="a" width="10" height="10"/>' +
      '<rect width="0" height="10"/>',
    'preset-default',
    'convertOneStopGradients'
  );

  assert.match(salida, /fill:red|fill="red"/);
  assert.doesNotMatch(salida, /linearGradient|width="0"/);
});
