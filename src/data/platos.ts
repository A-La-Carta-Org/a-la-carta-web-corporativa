/**
 * Miniaturas (200 px) de los platos de La Plaza para las islas, por id de `demo.ts`. Salen de
 * `src/assets/fotos` (misma licencia, ver `fotos.ts`). El plato que no tiene foto no la lleva.
 */
const files = import.meta.glob<{ default: { src: string } }>('../assets/platos/*.webp', {
  eager: true,
});

export const plato = (id: string): string | undefined =>
  files[`../assets/platos/${id}.webp`]?.default.src;
