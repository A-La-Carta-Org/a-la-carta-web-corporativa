/**
 * Cabeceras de seguridad (INF-761): las mismas en Vercel (vercel.json) y en el nginx de repuesto.
 *
 * La lista y los valores salen de nginx-cabeceras.conf. Falla si falta alguna de las obligatorias,
 * si vercel.json no las pone en todas las rutas con el mismo valor, si nginx.conf no las incluye en
 * el `server` o en un `location` con su propio `add_header` (nginx quitaría las del `server`), o si
 * el Dockerfile no copia el fichero a la ruta que incluye nginx.conf. También, que Vercel sirve las
 * rutas como nginx: URL sin `.html` ni barra final y las mismas redirecciones (INF-770).
 *
 * Se lanza con `npm run check:headers` (en `npm test` y en el CI), que pasa también las pruebas de
 * check-headers.test.mjs.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const OBLIGATORIAS = [
  'Content-Security-Policy',
  'X-Frame-Options',
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
];

/** Las directivas de la CSP sin las que no tiene sentido: el iframe ajeno y los plugins. */
const DIRECTIVAS_CSP = ['default-src', 'frame-ancestors', 'object-src', 'base-uri'];

/** `add_header Nombre "valor" always;` → Map(nombre en minúsculas → { nombre, valor, always }). */
export function leerCabecerasNginx(texto) {
  const cabeceras = new Map();
  const re = /^\s*add_header\s+([\w-]+)\s+"([^"]*)"(\s+always)?\s*;/gm;
  for (const [, nombre, valor, always] of texto.matchAll(re)) {
    cabeceras.set(nombre.toLowerCase(), { nombre, valor, always: Boolean(always) });
  }
  return cabeceras;
}

/** Quita los comentarios (`# …`) sin tocar los `#` dentro de comillas. */
function sinComentarios(texto) {
  return texto
    .split('\n')
    .map((linea) => {
      let comillas = false;
      for (let i = 0; i < linea.length; i++) {
        if (linea[i] === '"') comillas = !comillas;
        else if (linea[i] === '#' && !comillas) return linea.slice(0, i);
      }
      return linea;
    })
    .join('\n');
}

/**
 * Bloques `server` y `location` de un nginx.conf, con sus líneas propias (sin las de los bloques
 * anidados): [{ tipo, cabecera, lineas }].
 */
export function leerBloquesNginx(texto) {
  const bloques = [];
  const pila = [];
  let actual = '';
  let comillas = false;
  for (const caracter of sinComentarios(texto)) {
    // Dentro de comillas, `;` y las llaves son parte del valor (la CSP lleva `;`)
    if (caracter === '"') comillas = !comillas;
    if (comillas || caracter === '"') {
      actual += caracter;
    } else if (caracter === '{') {
      const cabecera = actual.trim();
      const tipo = cabecera.split(/\s+/)[0];
      const bloque = { tipo, cabecera, lineas: [] };
      if (tipo === 'server' || tipo === 'location') bloques.push(bloque);
      pila.push(bloque);
      actual = '';
    } else if (caracter === '}') {
      const bloque = pila.pop();
      if (bloque) bloque.lineas.push(...directivas(actual));
      actual = '';
    } else if (caracter === ';') {
      if (pila.length) pila.at(-1).lineas.push(`${actual.trim()};`);
      actual = '';
    } else {
      actual += caracter;
    }
  }
  return bloques;
}

function directivas(texto) {
  const directiva = texto.trim();
  return directiva ? [`${directiva};`] : [];
}

/** Comprueba el fichero de cabeceras de nginx. Devuelve los errores. */
export function comprobarFicheroCabeceras(cabeceras) {
  const errores = [];
  for (const nombre of OBLIGATORIAS) {
    const cabecera = cabeceras.get(nombre.toLowerCase());
    if (!cabecera) errores.push(`nginx-cabeceras.conf: falta ${nombre}`);
    else if (!cabecera.always)
      errores.push(`nginx-cabeceras.conf: ${nombre} sin «always» (no saldría en los 404)`);
  }
  const csp = cabeceras.get('content-security-policy')?.valor ?? '';
  for (const directiva of DIRECTIVAS_CSP) {
    if (csp && !new RegExp(`(^|;)\\s*${directiva}\\s`).test(csp))
      errores.push(`nginx-cabeceras.conf: la CSP no lleva ${directiva}`);
  }
  return errores;
}

/** vercel.json: las obligatorias, en una regla para todas las rutas y con el mismo valor. */
export function comprobarVercel(vercel, cabeceras) {
  const errores = [];
  const regla = (vercel.headers ?? []).find((r) => r.source === '/(.*)');
  if (!regla) return ['vercel.json: falta la regla de cabeceras con "source": "/(.*)"'];
  const enVercel = new Map((regla.headers ?? []).map((h) => [h.key.toLowerCase(), h.value]));
  for (const nombre of OBLIGATORIAS) {
    const valor = enVercel.get(nombre.toLowerCase());
    const esperado = cabeceras.get(nombre.toLowerCase())?.valor;
    if (valor === undefined) errores.push(`vercel.json: falta ${nombre}`);
    else if (esperado !== undefined && valor !== esperado)
      errores.push(`vercel.json: ${nombre} no coincide con nginx-cabeceras.conf`);
  }
  return errores;
}

/**
 * nginx.conf: el `server` incluye el fichero de cabeceras, y cada `location` con su propio
 * `add_header` también (o las repite todas). Devuelve los errores y la ruta incluida.
 */
export function comprobarNginx(texto, cabeceras) {
  const errores = [];
  const rutas = new Set();
  const incluye = (bloque) => {
    const include = bloque.lineas.find((l) => /^include\s+\S*cabeceras\S*\.conf;$/.test(l));
    if (include) rutas.add(include.split(/\s+/)[1].replace(/;$/, ''));
    return Boolean(include);
  };
  const repite = (bloque) => {
    const propias = leerCabecerasNginx(bloque.lineas.join('\n'));
    return OBLIGATORIAS.every(
      (n) => propias.get(n.toLowerCase())?.valor === cabeceras.get(n.toLowerCase())?.valor
    );
  };
  const bloques = leerBloquesNginx(texto);
  const servidores = bloques.filter((b) => b.tipo === 'server');
  if (!servidores.length) errores.push('nginx.conf: no hay ningún bloque server');
  for (const bloque of bloques) {
    const conAddHeader = bloque.lineas.some((l) => l.startsWith('add_header'));
    const debe = bloque.tipo === 'server' || conAddHeader;
    if (debe && !incluye(bloque) && !repite(bloque)) {
      errores.push(
        `nginx.conf: «${bloque.cabecera}» no incluye las cabeceras de seguridad` +
          (bloque.tipo === 'location' ? ' (su add_header borra las del server)' : '')
      );
    }
  }
  return { errores, rutas: [...rutas] };
}

/** El Dockerfile copia nginx-cabeceras.conf a la ruta que incluye nginx.conf. */
export function comprobarDockerfile(texto, rutas) {
  const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return rutas
    .filter(
      (ruta) =>
        !new RegExp(`^COPY\\s+nginx-cabeceras\\.conf\\s+${escapar(ruta)}\\s*$`, 'm').test(texto)
    )
    .map((ruta) => `Dockerfile: no copia nginx-cabeceras.conf a ${ruta} (la incluye nginx.conf)`);
}

/**
 * Las rutas (INF-770): Astro genera `/precios.html` (`build.format: 'file'`) y los enlaces van sin
 * `.html` ni barra final. nginx lo resuelve con `try_files $uri.html` y quita la barra; Vercel, con
 * `cleanUrls` y `trailingSlash: false` (sin ellos, todo menos la portada da 404). Las redirecciones
 * `location = /viejo { return 301 /nuevo; }` de nginx.conf, las mismas en `redirects` de vercel.json.
 */
export function comprobarRutas(vercel, textoNginx) {
  const errores = [];
  if (vercel.cleanUrls !== true)
    errores.push('vercel.json: falta "cleanUrls": true (sin él, /precios da 404)');
  if (vercel.trailingSlash !== false)
    errores.push('vercel.json: falta "trailingSlash": false (la URL canónica no lleva barra)');

  const enNginx = new Map();
  for (const bloque of leerBloquesNginx(textoNginx)) {
    const origen = bloque.cabecera.match(/^location\s+=\s+(\S+)$/)?.[1];
    const destino = bloque.lineas.map((l) => l.match(/^return\s+301\s+(\S+);$/)?.[1]).find(Boolean);
    if (origen && destino) enNginx.set(origen, destino);
  }
  const enVercel = new Map();
  for (const r of vercel.redirects ?? []) {
    if (r.statusCode !== 301 && !(r.permanent === true && r.statusCode === undefined)) {
      errores.push(`vercel.json: la redirección de ${r.source} no es permanente (301)`);
    }
    enVercel.set(r.source, r.destination);
  }
  for (const [origen, destino] of enNginx) {
    if (!enVercel.has(origen))
      errores.push(`vercel.json: falta la redirección ${origen} → ${destino}`);
    else if (enVercel.get(origen) !== destino)
      errores.push(`vercel.json: ${origen} no lleva al mismo sitio que en nginx.conf (${destino})`);
  }
  for (const [origen, destino] of enVercel) {
    if (!enNginx.has(origen))
      errores.push(`nginx.conf: falta la redirección ${origen} → ${destino} (está en vercel.json)`);
  }
  return errores;
}

/** Todas las comprobaciones sobre los ficheros del repo. */
export function comprobarRepo(raiz = fileURLToPath(new URL('..', import.meta.url))) {
  const leer = (f) => readFileSync(`${raiz}/${f}`, 'utf8');
  const cabeceras = leerCabecerasNginx(sinComentarios(leer('nginx-cabeceras.conf')));
  const textoNginx = leer('nginx.conf');
  const vercel = JSON.parse(leer('vercel.json'));
  const nginx = comprobarNginx(textoNginx, cabeceras);
  return [
    ...comprobarFicheroCabeceras(cabeceras),
    ...comprobarVercel(vercel, cabeceras),
    ...comprobarRutas(vercel, textoNginx),
    ...nginx.errores,
    ...comprobarDockerfile(leer('Dockerfile'), nginx.rutas),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errores = comprobarRepo();
  if (errores.length) {
    for (const e of errores) console.error(`✗ ${e}`);
    process.exit(1);
  }
  console.log(
    `✓ Cabeceras de seguridad (${OBLIGATORIAS.length}) y rutas iguales en vercel.json y nginx.conf`
  );
}
