/**
 * `/version.json`: qué commit es la web publicada (INF-64).
 *
 * `scripts/publicar.mjs` lo lee tras empujar un tag para saber que la web ya es la del tag, y
 * `node scripts/publicar.mjs cual` lo traduce a su tag. El commit sale de la plataforma que
 * construye: Vercel pasa `VERCEL_GIT_COMMIT_SHA` y Coolify `SOURCE_COMMIT` (Dockerfile). Sin
 * ninguno de los dos (build en local), `commit` es null. Ver docs/PUBLICAR.md.
 */
import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA || process.env.SOURCE_COMMIT || null;
  const cuerpo = {
    commit,
    // En segundos enteros: lo compara publicar.mjs si no hay commit.
    construida: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  };
  return new Response(JSON.stringify(cuerpo), {
    headers: { 'content-type': 'application/json' },
  });
};
