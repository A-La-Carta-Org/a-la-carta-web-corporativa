/**
 * Fuente única de los precios de la web. Ninguna cifra de precio se escribe en otro sitio.
 *
 * ESTADO: tarifa de lanzamiento cerrada el 29-12-2026 (INF-1308). La justificación y el mercado
 * consultado están en docs/PRECIOS.md. Sin IVA, por local y mes salvo que se diga otra cosa. Es
 * la misma tarifa que factura la API (`lanzamiento` en src/comun/licencias/modulos.ts): si cambia
 * un precio aquí, allí se añade una tarifa nueva; las usadas no se editan.
 *
 * Modelo:
 * - Suscripción por local, mes a mes. Planes Esencial, Completo y Total, y Grupos a medida.
 * - Esencial lleva TPV, comandero, pantalla de cocina, carta QR de consulta y backoffice, con
 *   hasta 4 dispositivos por local. Puede sumar módulos sueltos.
 * - Completo los lleva todos y no limita los dispositivos.
 * - Total = Completo + Equipo y RRHH + app propia + llamadas con IA + ERP. No se contrata hasta
 *   que estén todas sus piezas (`available: false`).
 * - Lo que está en camino enseña su precio previsto, pero no se cobra ni suma en ninguna cuenta.
 * - No se cobra por dispositivo, por usuario ni por comisión. Sin permanencia ni pago anual.
 * - Hardware y placas QR: sin cifra hasta cerrar proveedor («en tu propuesta»).
 *
 * El configurador «Monta tu Entremesas» calcula con estos datos en src/lib/quote.ts.
 */
import type { SolutionSlug } from './solutions';
import { ctaHref } from '@/lib/cta';

export const CURRENCY = '€';
export const VAT_NOTE = '+ IVA';
export const TRIAL_DAYS = 14;
/** Meses que se mantiene el precio de alta, aunque la tarifa suba */
export const PRICE_LOCK_MONTHS = 24;
/** Dispositivos por local del Esencial: TPV, comanderos y pantallas de cocina, los que sean */
export const ESENCIAL_DEVICES = 4;
export const SETUP_REMOTE_PRICE = 0;
export const ONSITE_TRAINING_FROM = 290;
export const MIN_LOCATIONS_GROUP = 3;

/** Texto para lo que todavía no tiene precio publicado */
export const NO_PRICE_LABEL = 'En tu propuesta';
/** Nota corta que acompaña a las cifras */
export const PRICE_NOTE = `Precios sin IVA, garantizados ${PRICE_LOCK_MONTHS} meses desde el alta.`;

export type PlanId = 'esencial' | 'completo' | 'total' | 'grupos';

/** Lo que puede llevar un plan: los productos con página propia y Almacén, que no la tiene */
export type PlanModule = SolutionSlug | 'almacen';

export interface Plan {
  id: PlanId;
  name: string;
  /** Para quién es, una línea */
  claim: string;
  /** Precio mensual por local. `null` = a medida */
  monthly: number | null;
  featured?: boolean;
  /** Qué incluye, en lenguaje de local */
  includes: string[];
  /** Módulos incluidos (para marcar la tabla) */
  modules: PlanModule[];
  /** Dispositivos incluidos por local (TPV, comanderos y pantallas). `null` = sin límite */
  devices: number | null;
  /** Si se puede contratar hoy. El Total espera a que estén todas sus piezas */
  available: boolean;
  cta: { label: string; href: string };
}

/* ── Complementos (sobre cualquier plan; los cuatro primeros, dentro del Total) ── */

/** Llamadas con IA: minutos incluidos al mes por local. */
export const IA_MINUTES_INCLUDED = 200;
/** Equipo y RRHH: personas incluidas por local y precio de cada persona más */
export const RRHH_PEOPLE_INCLUDED = 20;
export const RRHH_EXTRA_PERSON = 1;
/** Web y presencia en Google: alta, una sola vez */
export const WEB_SETUP = 290;

export type AddonSlug = 'app-propia' | 'llamadas-ia' | 'rrhh' | 'erp' | 'web-para-restaurantes';

export interface Addon {
  module: AddonSlug;
  name: string;
  /** Cuota mensual */
  monthly: number;
  /** Por qué se multiplica la cuota */
  per: 'local' | 'empresa' | 'web';
  /** «/mes por local» */
  period: string;
  /** Lo que lleva la cuota («200 minutos al mes») */
  includes: string;
  /** Lo que se paga aparte del uso, si algo se paga */
  extra?: string;
  /** Pago único al empezar */
  setup?: number;
  /** Si va dentro del plan Total */
  inTotal: boolean;
  /** Si se puede contratar hoy. Si no, la cifra es el precio previsto y no se cobra */
  available: boolean;
  /** Una línea, en lenguaje de local */
  text: string;
}

export const addons: Addon[] = [
  {
    module: 'app-propia',
    name: 'App propia',
    monthly: 15,
    per: 'local',
    period: '/mes por local',
    includes: 'Reservas, pedidos y puntos con tu marca',
    inTotal: true,
    available: false,
    text: 'Sin comisión por pedido ni por reserva.',
  },
  {
    module: 'llamadas-ia',
    name: 'Llamadas con IA',
    monthly: 39,
    per: 'local',
    period: '/mes por local',
    includes: `${IA_MINUTES_INCLUDED} minutos al mes`,
    inTotal: true,
    available: false,
    text: 'Pagas minutos, no reservas ni pedidos.',
  },
  {
    module: 'rrhh',
    name: 'Equipo y RRHH',
    monthly: 19,
    per: 'local',
    period: '/mes por local',
    includes: `Hasta ${RRHH_PEOPLE_INCLUDED} personas`,
    extra: `+${RRHH_EXTRA_PERSON} ${CURRENCY}/mes por persona más`,
    inTotal: true,
    available: false,
    text: 'Fichaje, turnos, vacaciones y las horas del mes para la gestoría.',
  },
  {
    module: 'erp',
    name: 'ERP',
    monthly: 29,
    per: 'empresa',
    period: '/mes por empresa',
    includes: 'Una empresa o sociedad',
    inTotal: true,
    available: false,
    text: 'Contabilidad, bancos e impuestos. Las compras y el almacén ya van en el Completo.',
  },
  {
    module: 'web-para-restaurantes',
    name: 'Web y presencia en Google',
    monthly: 15,
    per: 'web',
    period: '/mes',
    includes: 'Mantenimiento y ficha de Google',
    setup: WEB_SETUP,
    inTotal: false,
    available: true,
    text: 'Con la carta del sistema siempre al día. El dominio es tuyo.',
  },
];

export const getAddon = (slug: string) => addons.find((a) => a.module === slug);

/* ── Planes ────────────────────────────────────────────────────────── */

const esencialModules: PlanModule[] = ['tpv', 'comandero', 'cocina', 'carta-qr', 'backoffice'];
const completoModules: PlanModule[] = [
  ...esencialModules,
  'reservas',
  'pedidos-online',
  'clientes',
  'almacen',
];
const totalModules: PlanModule[] = [
  ...completoModules,
  ...addons.filter((a) => a.inTotal).map((a) => a.module),
];

export const plans: Plan[] = [
  {
    id: 'esencial',
    name: 'Esencial',
    claim: 'Sala, barra y cocina conectadas, y los números a la vista.',
    monthly: 29,
    includes: [
      'TPV con mesas, cobro y cierre de caja',
      'Comandero en el móvil',
      'Pantalla de cocina',
      'Carta digital QR de consulta',
      'Backoffice, informes y cierre diario',
      `Hasta ${ESENCIAL_DEVICES} dispositivos, los que tú elijas`,
      'Usuarios sin límite',
      'Facturación preparada para VeriFactu',
    ],
    modules: esencialModules,
    devices: ESENCIAL_DEVICES,
    available: true,
    cta: {
      label: 'Empezar con Esencial',
      href: ctaHref({ to: 'demo', plan: 'esencial', origen: 'precios-plan' }),
    },
  },
  {
    id: 'completo',
    name: 'Completo',
    claim: 'Para vender por tus propios canales y controlar el coste.',
    monthly: 59,
    featured: true,
    includes: [
      'Todo lo del plan Esencial',
      'Reservas sin pagar por comensal',
      'Pedidos online, y pedir y pagar en la mesa',
      'Clientes y fidelización',
      'Almacén, escandallos y compras',
      'Dispositivos sin límite',
      'Soporte prioritario',
    ],
    modules: completoModules,
    devices: null,
    available: true,
    cta: {
      label: 'Empezar con Completo',
      href: ctaHref({ to: 'demo', plan: 'completo', origen: 'precios-plan' }),
    },
  },
  {
    id: 'total',
    name: 'Total',
    claim: 'El restaurante entero conectado, también la oficina.',
    monthly: 99,
    includes: [
      'Todo lo del plan Completo',
      `Equipo y RRHH: hasta ${RRHH_PEOPLE_INCLUDED} personas (en camino)`,
      'App propia con tu marca (en camino)',
      `Llamadas con IA: ${IA_MINUTES_INCLUDED} minutos al mes (en camino)`,
      'ERP para 1 empresa (en camino)',
    ],
    modules: totalModules,
    devices: null,
    available: false,
    cta: {
      label: 'Avísame cuando esté',
      href: ctaHref({ to: 'demo', plan: 'total', origen: 'precios-plan' }),
    },
  },
  {
    id: 'grupos',
    name: 'Grupos',
    claim: `Para grupos y cadenas a partir de ${MIN_LOCATIONS_GROUP} locales.`,
    monthly: null,
    includes: [
      'Todo lo del plan Completo en cada local',
      'Carta maestra con variantes por local',
      'Roles y permisos centralizados',
      'Informes comparativos entre locales',
      'Gestor de cuenta y acuerdo de servicio',
    ],
    modules: completoModules,
    devices: null,
    available: true,
    cta: {
      label: 'Hablar con nosotros',
      href: ctaHref({ to: 'demo', plan: 'grupos', origen: 'precios-plan' }),
    },
  },
];

export const getPlan = (id: PlanId) => {
  const found = plans.find((p) => p.id === id);
  if (!found) throw new Error(`Plan desconocido: ${id}`);
  return found;
};
export const basePlan = plans[0]!;
export const featuredPlan = plans.find((p) => p.featured) ?? plans[1]!;
export const totalPlan = getPlan('total');

/** Lo que costarían por separado los complementos que lleva el Total (ancla del plan Total) */
export const totalAsSeparate =
  (getPlan('completo').monthly as number) +
  addons.filter((a) => a.inTotal).reduce((sum, a) => sum + a.monthly, 0);

/** Módulos que el plan Esencial puede añadir por separado (precio por local y mes) */
export interface AddonModule {
  module: 'reservas' | 'pedidos-online' | 'clientes' | 'almacen';
  name: string;
  monthly: number;
  note?: string;
}
export const addonModules: AddonModule[] = [
  { module: 'reservas', name: 'Reservas', monthly: 15, note: 'Sin comisión por comensal' },
  {
    module: 'pedidos-online',
    name: 'Pedidos online y en mesa',
    monthly: 19,
    note: 'Sin comisión por pedido',
  },
  { module: 'clientes', name: 'Clientes y fidelización', monthly: 9 },
  { module: 'almacen', name: 'Almacén y escandallos', monthly: 15 },
];

export const looseMonthly = (m: AddonModule['module']) =>
  addonModules.find((a) => a.module === m)!.monthly;

/** Servicios de puesta en marcha */
export const services = [
  {
    name: 'Puesta en marcha remota',
    price: 'Incluida',
    text: 'Configuración de carta, mesas, impresoras y usuarios por videollamada. Importación de tu carta actual.',
  },
  {
    name: 'Formación presencial',
    price: `desde ${ONSITE_TRAINING_FROM} ${CURRENCY}`,
    text: 'Una jornada en tu local con tu equipo, antes de la apertura o del cambio. Desplazamiento aparte.',
  },
  {
    name: 'Migración de datos',
    price: 'A medida',
    text: 'Traspaso de productos, clientes e histórico desde tu sistema actual.',
  },
] as const;

/* ── Locales fundadores (decisión de Jordi, 16-11-2026) ────────────── */

/** Plazas reales del programa. Sin cuenta atrás ni «quedan X»: se cambia aquí y en ningún otro sitio. */
export const FOUNDER_SPOTS = 20;
export const founderPerks: { title: string; text: string }[] = [
  {
    title: 'Precio bloqueado',
    text: 'La cuota con la que empiezas se mantiene mientras sigas con la suscripción, aunque la tarifa suba después.',
  },
  {
    title: 'Puesta en marcha presencial incluida',
    text: `Vamos a tu local a dejarlo todo funcionando y a formar a tu equipo. Lo que normalmente cuesta desde ${ONSITE_TRAINING_FROM} ${CURRENCY}, sin coste.`,
  },
  {
    title: 'Línea directa con producto',
    text: 'Hablas con quien diseña el sistema. Lo que echas en falta en tu día a día pesa en lo que construimos después.',
  },
];

/* ── Cálculos ──────────────────────────────────────────────────────── */

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** «29 €», «0,12 €», «1.428 €» */
export const fmtPrice = (n: number) => {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
  return `${s.replace(/^(\d+)/, (m) => m.replace(/\B(?=(\d{3})+(?!\d))/g, '.'))} ${CURRENCY}`;
};

/** El «desde» de toda la web */
export const FROM_PRICE = basePlan.monthly as number;
export const fromLabel = `desde ${fmtPrice(FROM_PRICE)}/mes por local`;

/* ── Precio de cada producto (plantilla de producto y hub) ─────────── */

/**
 * Lectura ÚNICA del precio de un producto para la web: la mini-tarjeta del hero, la banda de
 * precio de cada página de producto y el JSON-LD salen de aquí. Para cambiar un precio basta con
 * tocar los datos de arriba: las páginas no se tocan.
 */
export interface SolutionPricing {
  /** Línea principal: «Incluido en todos los planes», «Incluido en el plan Total», «Complemento» */
  label: string;
  /** Cifra principal ya formateada («29 €», «59 €») o `null` si no hay tarifa publicada */
  amount: string | null;
  /** Unidad de la cifra: «/mes por local» */
  period: string;
  /** Alternativa: «o +15 €/mes por local sobre el Esencial» */
  alt?: string;
  /** Cómo se cobra cuando todavía no hay cifra («Cuota mensual más minutos de llamada») */
  unit?: string;
  /** Todavía no se puede contratar: la cifra es el precio previsto */
  soon?: boolean;
  /** Planes que lo incluyen, en orden */
  plans: Plan[];
  /** Plan con el que se suele empezar para tenerlo (preselección del formulario) */
  plan?: PlanId;
  /** Precio mensual para el JSON-LD (solo si se puede contratar hoy) */
  monthly?: number;
  /** Texto para el JSON-LD (`Offer.description`) */
  offerNote?: string;
}

/**
 * Cómo se cobra cada complemento, en una línea. Se enseña junto a la cifra para que se entienda
 * la forma de pago.
 */
export const addonUnits: Partial<Record<SolutionSlug, string>> = {
  'app-propia': 'Cuota fija por local, sin comisión por pedido ni por reserva.',
  'llamadas-ia': `Cuota con ${IA_MINUTES_INCLUDED} minutos al mes. Nunca por reserva ni por pedido.`,
  'web-para-restaurantes': `${WEB_SETUP} ${CURRENCY} de alta, una sola vez, y cuota mensual con el mantenimiento incluido.`,
  erp: 'Cuota mensual por empresa o sociedad, tengas los locales que tengas.',
  rrhh: `Cuota por local hasta ${RRHH_PEOPLE_INCLUDED} personas; +${RRHH_EXTRA_PERSON} ${CURRENCY}/mes por cada persona más.`,
};

export const plansIncluding = (slug: SolutionSlug) => plans.filter((p) => p.modules.includes(slug));

export const solutionPricing = (slug: SolutionSlug): SolutionPricing => {
  const including = plansIncluding(slug);
  const loose = addonModules.find((a) => a.module === slug);
  const addon = getAddon(slug);
  const period = '/mes por local';
  const first = including.find((p) => p.monthly !== null && p.available);

  if (basePlan.modules.includes(slug)) {
    return {
      label: 'Incluido en todos los planes',
      amount: `desde ${fmtPrice(FROM_PRICE)}`,
      period,
      alt: `Con el plan ${basePlan.name}, sin comisiones.`,
      plans: including,
      plan: basePlan.id,
      monthly: FROM_PRICE,
      offerNote: `Incluido desde el plan ${basePlan.name}. Precio por local y mes, sin IVA.`,
    };
  }
  // En camino: se enseña el precio previsto, pero no se vende ni va al JSON-LD
  if (addon && !addon.available) {
    return {
      label: 'Precio previsto',
      amount: fmtPrice(addon.monthly),
      period: addon.period,
      alt: `${addonUnits[slug]} Hoy no se cobra: irá como complemento y dentro del plan ${totalPlan.name}.`,
      soon: true,
      plans: including,
    };
  }
  if (first) {
    return {
      label: `Incluido en el plan ${first.name}`,
      amount: fmtPrice(first.monthly as number),
      period,
      alt: loose
        ? `o +${fmtPrice(loose.monthly)}/mes por local sobre el ${basePlan.name}.`
        : undefined,
      plans: including,
      plan: first.id,
      monthly: first.monthly as number,
      offerNote: `Incluido en el plan ${first.name}. Precio por local y mes, sin IVA.`,
    };
  }
  if (addon) {
    return {
      label: 'Complemento para cualquier plan',
      amount: fmtPrice(addon.monthly),
      period: addon.period,
      alt: addonUnits[slug],
      plans: including,
      monthly: addon.monthly,
      offerNote: `Complemento: ${fmtPrice(addon.monthly)}${addon.period}${addon.setup ? ` y ${fmtPrice(addon.setup)} de alta` : ''}. Precio sin IVA.`,
    };
  }
  return {
    label: 'Complemento para cualquier plan',
    amount: null,
    period,
    unit: addonUnits[slug],
    plans: including,
  };
};

/**
 * «Elige por dónde empezar» (hub de soluciones y portada): los dos planes que se pueden contratar
 * hoy y el Total, marcado como «en camino».
 */
export interface StartingPath {
  id: string;
  name: string;
  claim: string;
  /** Precio ya formateado o `null` */
  amount: string | null;
  includes: string[];
  plan?: PlanId;
  featured?: boolean;
  /** Todavía no se puede contratar */
  soon?: boolean;
}

export const startingPaths = (): StartingPath[] => {
  const completo = getPlan('completo');
  return [
    {
      id: basePlan.id,
      name: basePlan.name,
      claim: 'Sala, barra y cocina conectadas.',
      amount: fmtPrice(basePlan.monthly as number),
      includes: [
        'TPV, comandero y pantalla de cocina',
        'Carta digital QR',
        'Backoffice e informes',
      ],
      plan: basePlan.id,
    },
    {
      id: completo.id,
      name: completo.name,
      claim: 'Tus propios canales y el coste, bajo control.',
      amount: fmtPrice(completo.monthly as number),
      includes: [
        `Todo lo del ${basePlan.name}`,
        'Reservas, pedidos online y clientes',
        'Almacén y escandallos',
      ],
      plan: completo.id,
      featured: true,
    },
    {
      id: 'ecosistema',
      name: `Todo el ecosistema: plan ${totalPlan.name}`,
      claim: 'El restaurante entero, también la oficina.',
      amount: fmtPrice(totalPlan.monthly as number),
      includes: [
        `Todo lo del ${completo.name}`,
        'App propia y llamadas con IA',
        'Equipo y RRHH, y ERP',
      ],
      plan: totalPlan.id,
      soon: !totalPlan.available,
    },
  ];
};

/* ── Comparativa «herramientas sueltas» (consultado el 29-12-2026) ── */

/**
 * Lo que cuesta cada pieza contratada por separado, en RANGOS de precios PÚBLICOS con su
 * fuente. Solo tarifas publicadas; sin valoraciones de nadie. Fuentes y URL en docs/PRECIOS.md.
 */
export const COMPARISON_CHECKED = '29-12-2026';

/**
 * Rango habitual de comisión de los agregadores por pedido (calculadora D6). Fuente en
 * docs/investigacion/mercado-y-seo.md: recopilación de un proveedor del sector, no contrastada
 * con las tarifas oficiales. Pendiente (Jordi): sustituirla por las tarifas públicas de cada
 * plataforma cuando se puedan citar.
 */
export const COMMISSION_RANGE = {
  min: 14,
  max: 30,
  source: `recopilación publicada por un proveedor de software de hostelería, consultada el 16-11-2026; no contrastada con las tarifas oficiales de cada plataforma`,
};
export interface ComparisonRow {
  piece: string;
  /** Rango de mercado, ya escrito */
  market: string;
  /** Fuente pública del rango */
  source: string;
  /** Cómo va en Entremesas */
  entremesas: string;
}
export const comparisonRows: ComparisonRow[] = [
  {
    piece: 'TPV y gestión',
    market: '34–119 €/mes por local',
    source: 'Tarifas públicas de Ágora, Last.app, Camarero10 y Qamarero',
    entremesas: `Desde ${fmtPrice(FROM_PRICE)}/mes, con carta QR, backoffice e informes`,
  },
  {
    piece: 'Pantalla de cocina, cuando se cobra aparte',
    market: '15–35 €/mes',
    source: 'Tarifas públicas de Square, Camarero10 y Last.app',
    entremesas: 'Incluida en todos los planes',
  },
  {
    piece: 'Reservas',
    market: '59,90–82 €/mes',
    source: 'Tarifas públicas de Camarero10 y Ágora Bookings',
    entremesas: `Incluidas en Completo, o ${fmtPrice(looseMonthly('reservas'))}/mes sobre el Esencial. Sin comisión por comensal`,
  },
  {
    piece: 'Pedidos online y pago con QR',
    market: 'Hasta 65 €/mes y 4 % + 0,20 € por venta',
    source: 'Tabla pública de Last.app',
    entremesas: `Incluidos en Completo, o ${fmtPrice(looseMonthly('pedidos-online'))}/mes. 0 % de comisión: solo la de tu pasarela`,
  },
  {
    piece: 'Stock y escandallos',
    market: '89–149 €/mes',
    source: 'Tarifas públicas de Square y haddock',
    entremesas: `Incluidos en Completo, o ${fmtPrice(looseMonthly('almacen'))}/mes sobre el Esencial`,
  },
  {
    piece: 'Fichaje y turnos',
    market: '1,99–4,75 €/mes por persona',
    source: 'Tarifas públicas de Turnozo y Sesame',
    entremesas: `${fmtPrice(getAddon('rrhh')!.monthly)}/mes por local hasta ${RRHH_PEOPLE_INCLUDED} personas. En camino: precio previsto`,
  },
  {
    piece: 'Instalación y puesta en marcha',
    market: '275–600 € al empezar',
    source: 'Tarifas públicas de Camarero10 y Last.app',
    entremesas: `Remota incluida; presencial desde ${fmtPrice(ONSITE_TRAINING_FROM)}`,
  },
];
