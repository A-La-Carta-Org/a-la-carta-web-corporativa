/**
 * Textos de la home que no viven en otra fuente (docs/auditoria/03). Lo que ya tiene fuente
 * propia se lee de allí: familias y productos (`solutions.ts`), puesta en marcha
 * (`onboarding.ts`), momentos (`moments.ts`), sectores (`sectors.ts`), precios y locales
 * fundadores (`pricing.ts`) y preguntas (`faqs.ts`).
 */
import { FOUNDER_SPOTS, FROM_PRICE, SETUP_REMOTE_PRICE, fmtPrice, fromLabel } from './pricing';
import type { MockupKey } from './solutions';
import { ctaHref } from '@/lib/cta';

/* SEO: título ≤ 60 y descripción ≤ 155 (docs/auditoria/03 §5) */
export const homeSeo = {
  title: 'Entremesas · Software para hostelería: TPV y reservas',
  description: `Software de gestión para restaurantes y bares: TPV, cocina, carta QR, reservas, pedidos y almacén. Todo en uno, conectado y sin comisiones. Desde ${fmtPrice(FROM_PRICE)}/mes.`,
};

/* 1 · Hero: el mosaico (fotos y piezas del producto) se pinta en la propia página */
export const hero = {
  title: 'Todo lo que pasa entre mesas',
  text: 'Sala, cocina, reservas, pedidos y caja en un mismo sistema. Con tu marca y sin comisiones.',
  primary: { label: 'Pedir una demo', href: ctaHref({ to: 'demo', origen: 'home-hero' }) },
  /** Baja al simulador de la propia home (no es un paso de conversión: sin `origen`) */
  secondary: { label: 'Probarlo ahora', href: '#simulador' },
  note: `Sin permanencia, ${fromLabel}.`,
};

/* 1b · El servicio, pantalla a pantalla: cada apartado cambia la maqueta de la tableta */
export const service: {
  title: string;
  text: string;
  tabs: { name: string; text: string; mock: MockupKey; link: string; href: string }[];
} = {
  title: 'El camarero lo apunta y la cocina ya lo tiene',
  text: 'Una comanda sale de la mesa, entra en cocina y acaba en la cuenta sin que nadie la copie.',
  tabs: [
    {
      name: 'Sala',
      text: 'El color solo sale cuando una mesa te necesita: un plato listo o una cuenta pedida.',
      mock: 'plano',
      link: 'Ver el TPV',
      href: '/soluciones/tpv',
    },
    {
      name: 'Cocina',
      text: 'Los pedidos entran por orden y con su tiempo. Al marcar un plato, la sala se entera.',
      mock: 'kds',
      link: 'Ver la pantalla de cocina',
      href: '/soluciones/cocina',
    },
    {
      name: 'Reservas',
      text: 'Las que entran desde tu web ocupan su mesa solas, y ves cuánta gente viene en cada turno.',
      mock: 'reservas',
      link: 'Ver las reservas',
      href: '/soluciones/reservas',
    },
    {
      name: 'Pedidos y clientes',
      text: 'Quién pide, qué pide y cada cuánto vuelve. Los datos son tuyos, no de un intermediario.',
      mock: 'clientes',
      link: 'Ver los pedidos online',
      href: '/soluciones/pedidos-online',
    },
    {
      name: 'Caja',
      text: 'La cuenta ya está hecha: divides, cobras y al cerrar te salen los números del día.',
      mock: 'tpv',
      link: 'Ver el cobro en el TPV',
      href: '/soluciones/tpv',
    },
  ],
};

/* 2 · Lo que sustituye (sin marcas ajenas) */
export const replaces = {
  before: [
    'El TPV de un proveedor',
    'La app de reservas que cobra por comensal',
    'La tienda online con comisión',
    'La carta en PDF',
    'El Excel de escandallos',
    'El listado de clientes en una libreta',
    'El teléfono que nadie coge en pleno servicio',
  ],
  after: 'Un sistema, una cuota, un soporte.',
  text: 'Lo que hoy son siete proveedores, siete contraseñas y siete facturas, en un solo sitio y hablando entre sí.',
};

/* 3 · Simulador (D1) */
export const simulator = {
  title: 'Toma una comanda y mira dónde llega',
  text: 'Haces de camarero, de cocina y de caja en La Plaza, un restaurante de ejemplo. Son tres pantallas del mismo sistema: lo que tocas en una aparece en las otras, sin copiar nada.',
};

/* 4 · Familias */
export const ecosystemIntro = {
  title: 'Cuatro familias, un mismo sistema',
  text: 'Empieza por lo que necesitas hoy y añade el resto cuando el local lo pida. Todo comparte carta, mesas, clientes y datos.',
};

/* 5 · Un cambio, todos los canales (D2) */
export const oneSystem = {
  title: 'Un cambio, todos los canales',
  text: 'Sube un precio o marca un plato como agotado y míralo cambiar a la vez en el TPV, la carta QR, la tienda online y la app.',
  points: [
    {
      title: 'Una carta para todos los canales',
      text: 'Cambias un precio o marcas un agotado y lo ven el TPV, el comandero, la carta QR y la tienda online al momento.',
    },
    {
      title: 'Un dato para cada decisión',
      text: 'Ventas, tiempos, ocupación y margen salen del mismo registro. No hay que cruzar exportaciones.',
    },
    {
      title: 'Un cambio para todos los locales',
      text: 'La carta maestra se publica en los locales que elijas, con sus excepciones. El grupo se ve en una pantalla.',
    },
  ],
};

/* 6 · Puesta en marcha */
export const setup = {
  title: 'Te lo dejamos funcionando',
  text: 'Cargamos tu carta, configuramos el equipo y formamos a tu gente. Tú llegas al primer servicio con todo listo.',
  note: 'Plazos orientativos para un local; la fecha concreta va por escrito en tu propuesta.',
};

/* 7 · Sectores y momentos */
export const forYou = {
  title: 'Tu tipo de local y tu momento',
  text: 'Es el mismo sistema, configurado para lo que haces y para lo que te está pasando ahora.',
  sectorsTitle: 'Para tu tipo de local',
  momentsTitle: 'Para tu momento',
};

/* 8 · Precio claro */
export const priceIntro = {
  title: 'Lo que cuesta, a la vista',
  text: 'Cuota fija por local, sin permanencia y sin pagar por cada reserva, pedido o cobro en la mesa.',
  figures: [
    { pre: 'desde', value: fmtPrice(FROM_PRICE), label: 'al mes por local, sin IVA' },
    { pre: 'comisión', value: '0 %', label: 'por reserva, pedido o pago en la mesa' },
    {
      pre: 'alta',
      value: fmtPrice(SETUP_REMOTE_PRICE),
      label: 'la puesta en marcha remota va incluida',
    },
  ],
};

/* 9 · Por qué (banda oscura) */
export const why = {
  title: 'Menos piezas, menos fricción',
  items: [
    {
      title: 'Un solo proveedor',
      text: 'Sala, cocina, canales y gestión con una cuota, un soporte y una factura. Si algo falla, sabes a quién llamar.',
    },
    {
      title: 'Un solo dato',
      text: 'La carta, las mesas, los clientes y las ventas se apuntan una vez y llegan a todas partes. Nada de integraciones que se rompen.',
    },
    {
      title: 'Sin comisiones',
      text: 'Ni por reserva, ni por pedido online, ni por cobro en la mesa. Tus clientes son tuyos y tu margen también.',
    },
    {
      title: 'Tu equipo o el nuestro',
      text: 'Funciona en tablets, móviles y equipos táctiles con navegador. Si te falta algo, te lo mandamos configurado.',
    },
  ],
};

/* 10 · Locales fundadores */
export const founders = {
  title: 'Estamos eligiendo los primeros locales',
  text: `Buscamos ${FOUNDER_SPOTS} locales que usen Entremesas en su servicio y nos cuenten qué falla. Son ${FOUNDER_SPOTS} plazas de verdad: las que podemos acompañar en persona. Sin cuenta atrás.`,
  cta: {
    label: 'Quiero ser local fundador',
    href: ctaHref({ to: 'demo', motivo: 'fundador', origen: 'home-fundadores' }),
  },
};

/* 11 · Confianza */
export const trust = {
  items: [
    {
      icon: 'shield',
      title: 'Preparado para VeriFactu',
      text: 'Diseñado según los requisitos de los sistemas de facturación de la normativa española.',
    },
    {
      icon: 'wifi-off',
      title: 'Si se corta internet, sigues apuntando',
      text: 'Las comandas se guardan y salen a cocina al volver la red. Para cobrar sí hace falta conexión.',
    },
    {
      icon: 'lock',
      title: 'Datos en la Unión Europea',
      text: 'Alojamiento europeo, copias diarias y exportación de tus datos cuando quieras.',
    },
    {
      icon: 'users',
      title: 'Te atienden personas',
      text: 'Quien te lo instala es quien te coge el teléfono si algo falla en pleno servicio.',
    },
  ] as const,
};
