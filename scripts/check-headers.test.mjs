/**
 * Pruebas de check-headers.mjs (INF-761): los ficheros del repo pasan, y la comprobación caza lo que
 * tiene que cazar. Se lanzan con `npm run check:headers`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  OBLIGATORIAS,
  comprobarRepo,
  comprobarFicheroCabeceras,
  comprobarVercel,
  comprobarNginx,
  comprobarDockerfile,
  comprobarRutas,
  leerCabecerasNginx,
} from './check-headers.mjs';

const CABECERAS = leerCabecerasNginx(`
add_header Content-Security-Policy "default-src 'self'; frame-ancestors 'self'; base-uri 'self'; object-src 'none'" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=()" always;
`);

const VERCEL = {
  headers: [
    {
      source: '/(.*)',
      headers: [...CABECERAS.values()].map(({ nombre, valor }) => ({ key: nombre, value: valor })),
    },
  ],
};

const INCLUDE = 'include /etc/nginx/snippets/cabeceras-seguridad.conf;';

test('los ficheros del repo pasan', () => {
  assert.deepEqual(comprobarRepo(), []);
});

test('el fichero de cabeceras: todas las obligatorias, con always y una CSP completa', () => {
  assert.deepEqual(comprobarFicheroCabeceras(CABECERAS), []);
  const sinUna = new Map(CABECERAS);
  sinUna.delete('referrer-policy');
  assert.deepEqual(comprobarFicheroCabeceras(sinUna), [
    'nginx-cabeceras.conf: falta Referrer-Policy',
  ]);
  const sinAlways = leerCabecerasNginx('add_header X-Frame-Options "SAMEORIGIN";');
  assert.ok(
    comprobarFicheroCabeceras(sinAlways).some((e) => e.includes('X-Frame-Options sin «always»'))
  );
  const cspCorta = new Map(CABECERAS);
  cspCorta.set('content-security-policy', { valor: "default-src 'self'", always: true });
  assert.ok(comprobarFicheroCabeceras(cspCorta).some((e) => e.includes('frame-ancestors')));
});

test('vercel.json: falta una cabecera, cambia un valor o no hay regla para todo', () => {
  assert.deepEqual(comprobarVercel(VERCEL, CABECERAS), []);
  const regla = VERCEL.headers[0];
  const sinNosniff = {
    headers: [
      { ...regla, headers: regla.headers.filter((h) => h.key !== 'X-Content-Type-Options') },
    ],
  };
  assert.deepEqual(comprobarVercel(sinNosniff, CABECERAS), [
    'vercel.json: falta X-Content-Type-Options',
  ]);
  const otroValor = {
    headers: [
      {
        ...regla,
        headers: regla.headers.map((h) =>
          h.key === 'X-Frame-Options' ? { ...h, value: 'DENY' } : h
        ),
      },
    ],
  };
  assert.deepEqual(comprobarVercel(otroValor, CABECERAS), [
    'vercel.json: X-Frame-Options no coincide con nginx-cabeceras.conf',
  ]);
  assert.equal(comprobarVercel({ headers: [{ ...regla, source: '/' }] }, CABECERAS).length, 1);
  assert.equal(comprobarVercel({}, CABECERAS).length, 1);
});

test('nginx.conf: un location con add_header y sin el include falla', () => {
  const bien = `server {
    ${INCLUDE}
    location /_astro/ {
        add_header Cache-Control "immutable" always;
        ${INCLUDE}
    }
    location = /viejo { return 301 /nuevo; }
  }`;
  const { errores, rutas } = comprobarNginx(bien, CABECERAS);
  assert.deepEqual(errores, []);
  assert.deepEqual(rutas, ['/etc/nginx/snippets/cabeceras-seguridad.conf']);

  const mal = bien.replace(`immutable" always;\n        ${INCLUDE}`, 'immutable" always;');
  assert.deepEqual(comprobarNginx(mal, CABECERAS).errores, [
    'nginx.conf: «location /_astro/» no incluye las cabeceras de seguridad (su add_header borra las del server)',
  ]);

  const sinServer = bien.replace(`server {\n    ${INCLUDE}`, 'server {');
  assert.equal(comprobarNginx(sinServer, CABECERAS).errores.length, 1);

  // El include comentado no cuenta
  const comentado = bien.replace(
    `immutable" always;\n        ${INCLUDE}`,
    `immutable" always;\n        # ${INCLUDE}`
  );
  assert.equal(comprobarNginx(comentado, CABECERAS).errores.length, 1);
});

test('nginx.conf: un location puede repetir las cabeceras a mano en vez del include', () => {
  const aMano = [...CABECERAS.values()]
    .map(({ nombre, valor }) => `add_header ${nombre} "${valor}" always;`)
    .join('\n');
  const conf = `server { ${INCLUDE} location / { add_header Cache-Control "no-cache" always; ${aMano} } }`;
  assert.deepEqual(comprobarNginx(conf, CABECERAS).errores, []);
  assert.equal(OBLIGATORIAS.length, 5);
});

test('Dockerfile: copia el fichero a la ruta que incluye nginx.conf', () => {
  const ruta = '/etc/nginx/snippets/cabeceras-seguridad.conf';
  assert.deepEqual(comprobarDockerfile(`COPY nginx-cabeceras.conf ${ruta}\n`, [ruta]), []);
  assert.equal(
    comprobarDockerfile('COPY nginx.conf /etc/nginx/conf.d/default.conf\n', [ruta]).length,
    1
  );
});

test('rutas: vercel.json sirve sin .html ni barra final y redirige como nginx.conf (INF-770)', () => {
  const nginx = `server {
    location = /soluciones/pedidos { return 301 /soluciones/pedidos-online; }
    location ~ ^(.+)/$ { return 301 $1; }
  }`;
  const redireccion = {
    source: '/soluciones/pedidos',
    destination: '/soluciones/pedidos-online',
    statusCode: 301,
  };
  const bien = { cleanUrls: true, trailingSlash: false, redirects: [redireccion] };
  assert.deepEqual(comprobarRutas(bien, nginx), []);

  assert.deepEqual(comprobarRutas({ ...bien, cleanUrls: undefined }, nginx), [
    'vercel.json: falta "cleanUrls": true (sin él, /precios da 404)',
  ]);
  assert.equal(comprobarRutas({ ...bien, trailingSlash: true }, nginx).length, 1);
  assert.deepEqual(comprobarRutas({ ...bien, redirects: [] }, nginx), [
    'vercel.json: falta la redirección /soluciones/pedidos → /soluciones/pedidos-online',
  ]);
  const otroDestino = { ...bien, redirects: [{ ...redireccion, destination: '/' }] };
  assert.equal(comprobarRutas(otroDestino, nginx).length, 1);
  const temporal = { ...bien, redirects: [{ ...redireccion, statusCode: 302 }] };
  assert.equal(comprobarRutas(temporal, nginx).length, 1);
  const permanent = {
    ...bien,
    redirects: [{ ...redireccion, statusCode: undefined, permanent: true }],
  };
  assert.deepEqual(comprobarRutas(permanent, nginx), []);
  const soloEnVercel = {
    ...bien,
    redirects: [redireccion, { source: '/a', destination: '/b', statusCode: 301 }],
  };
  assert.deepEqual(comprobarRutas(soloEnVercel, nginx), [
    'nginx.conf: falta la redirección /a → /b (está en vercel.json)',
  ]);
});
