/**
 * Fotos de comida de la web. Vienen de Unsplash, con su licencia (https://unsplash.com/license:
 * uso gratuito, también comercial, sin obligación de citar). La procedencia de cada una está en
 * `entremesas/api/src/db/demo/CREDITOS.md`, apartados «Empresa demo» y «Café Magnolia y Forno
 * Lucía». Las de Wikimedia de ese mismo archivo no se usan aquí: exigen citar la autoría.
 */
import type { ImageMetadata } from 'astro';
import type { SectorSlug } from './sectors';
import type { MomentSlug } from './moments';
import type { SolutionSlug } from './solutions';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/fotos/*.webp', {
  eager: true,
});

export type FotoName = string;
export const foto = (name: FotoName): ImageMetadata => {
  const file = files[`../assets/fotos/${name}.webp`];
  if (!file) throw new Error(`No existe la foto «${name}» en src/assets/fotos`);
  return file.default;
};

/** Foto de cada tipo de local, con su texto alternativo */
export const sectorFoto: Record<SectorSlug, { name: FotoName; alt: string }> = {
  restaurantes: { name: 'entrecot', alt: 'Entrecot recién hecho en el plato' },
  bares: { name: 'pincho-tortilla', alt: 'Pincho de tortilla de patata' },
  cafeterias: { name: 'capuchino', alt: 'Capuchino recién servido' },
  pizzerias: { name: 'pizza-quesos', alt: 'Pizza de quesos recién hecha' },
  hamburgueserias: { name: 'hamburguesa', alt: 'Hamburguesa con sus ingredientes' },
  cervecerias: { name: 'cana', alt: 'Cerveza recién tirada' },
  'pubs-coctelerias': { name: 'limonada', alt: 'Bebida fría con limón y hielo' },
  'take-away-delivery': { name: 'pizza-pepperoni', alt: 'Pizza de pepperoni' },
  'grupos-y-cadenas': { name: 'menu', alt: 'Plato emplatado sobre la mesa' },
};

/** Foto que acompaña a cada producto en su página (decorativa: sin texto alternativo) */
export const solutionFoto: Record<SolutionSlug, FotoName> = {
  tpv: 'cana',
  comandero: 'secreto',
  cocina: 'costillas',
  'carta-qr': 'ensalada-ventresca',
  reservas: 'tinto',
  'pedidos-online': 'pizza-quesos',
  'app-propia': 'tostada-aguacate',
  'llamadas-ia': 'pasta-gambas',
  clientes: 'capuchino',
  'web-para-restaurantes': 'tarta-queso',
  backoffice: 'ensalada-mixta',
  erp: 'tomate',
  rrhh: 'croissant',
};

export const momentFoto: Record<MomentSlug, FotoName> = {
  'abrir-un-local': 'pizza-margherita',
  'cambiar-de-tpv': 'menu',
  'dejar-las-comisiones': 'pizza-pepperoni',
};
