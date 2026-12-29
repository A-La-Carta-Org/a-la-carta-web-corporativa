/**
 * Comprobación mínima de la lógica del configurador (src/lib/quote.ts) sin añadir dependencias:
 * Node ≥ 22.18 ejecuta TypeScript quitando los tipos, y un gancho de resolución traduce el alias
 * `@/` a `src/` y añade la extensión `.ts`. Recalcula casos conocidos con los precios de
 * src/data/pricing.ts y falla si algo no cuadra. Se lanza con `npm run check:quote` (incluido en
 * `npm test`).
 */
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('..', import.meta.url));

registerHooks({
  resolve(specifier, context, nextResolve) {
    let spec = specifier;
    if (spec.startsWith('@/')) spec = pathToFileURL(`${root}src/${spec.slice(2)}`).href;
    const isLocal = spec.startsWith('file:') || spec.startsWith('.');
    if (isLocal && !/\.[cm]?[jt]s$/.test(spec)) {
      const base = spec.startsWith('file:') ? spec : new URL(spec, context.parentURL).href;
      if (existsSync(fileURLToPath(`${base}.ts`))) spec = `${base}.ts`;
    }
    return nextResolve(spec, context);
  },
});

const { quote, encodeConfig, decodeConfig, configFromParams, defaultConfig } =
  await import('@/lib/quote');
const pricing = await import('@/data/pricing');
const { solutions } = await import('@/data/solutions');

let n = 0;
const check = (name, fn) => {
  try {
    fn();
    n += 1;
  } catch (err) {
    console.error(`✗ ${name}\n  ${err.message}`);
    process.exitCode = 1;
  }
};

check('Tarifa: 29, 59 y 99 €; el Total sale más barato que por separado', () => {
  assert.deepEqual(
    pricing.plans.map((p) => p.monthly),
    [29, 59, 99, null]
  );
  assert.equal(pricing.totalAsSeparate, 59 + 15 + 39 + 19 + 29);
});

check('Solo se vende lo disponible: precios y catálogo dicen lo mismo', () => {
  for (const a of pricing.addons) {
    const s = solutions.find((x) => x.slug === a.module);
    assert.equal(a.available, s.status === 'disponible', a.module);
  }
  for (const p of pricing.plans) {
    const soon = pricing.addons.some((a) => !a.available && p.modules.includes(a.module));
    assert.equal(p.available, !soon, `plan ${p.id}`);
  }
});

check('Sin nada marcado: Esencial 29 €, con 4 dispositivos', () => {
  const q = quote({});
  assert.equal(q.plan, 'esencial');
  assert.equal(q.monthly, 29);
  assert.equal(q.yearly, 348);
  assert.equal(q.commissions, 0);
  assert.equal(q.upsell?.extra, 30);
});

check('Esencial + clientes = 38 €', () => {
  assert.equal(quote({ modules: ['clientes'] }).monthly, 38);
});

check('Tres módulos: recomienda Completo y dice el ahorro', () => {
  const q = quote({ modules: ['clientes', 'reservas', 'pedidos-online'] });
  assert.equal(q.plan, 'completo');
  assert.equal(q.monthly, 59);
  assert.equal(q.better?.saving, 29 + 9 + 15 + 19 - 59);
});

check('A igual precio, el plan que lleva más', () => {
  const q = quote({ modules: ['reservas', 'almacen'] });
  assert.equal(q.plan, 'completo');
  assert.equal(q.monthly, 59);
  assert.equal(q.better, undefined);
});

check('Cinco dispositivos: Completo, sin cobrar ninguno aparte', () => {
  const q = quote({ terminales: 2, comanderos: 2, pantallas: 1 });
  assert.equal(q.plan, 'completo');
  assert.equal(q.monthly, 59);
  assert.ok(q.notices.some((t) => t.includes('dispositivos')));
});

check('Lo que está en camino se apunta sin sumar y no lleva al Total', () => {
  const q = quote({ modules: ['app-propia', 'llamadas-ia', 'erp', 'rrhh'] });
  assert.equal(q.plan, 'esencial');
  assert.equal(q.monthly, 29 + 19);
  assert.equal(q.lines.filter((l) => l.text === 'en camino' && l.amount === null).length, 3);
  assert.equal(quote(configFromParams(new URLSearchParams('plan=total'))).plan, 'completo');
});

check('Equipo y RRHH: 20 personas dentro y 1 € por cada una más', () => {
  assert.equal(quote({ modules: ['rrhh'], personas: 20 }).monthly, 29 + 19);
  assert.equal(quote({ modules: ['rrhh'], personas: 25 }).monthly, 29 + 19 + 5);
});

check('Varios locales y aviso de Grupos', () => {
  const q = quote({ locales: 3 });
  assert.equal(q.monthly, 29 * 3);
  assert.ok(q.notices.some((t) => t.includes('Grupos')));
});

check('Ya tengo TPV: solo RRHH y web, sin plan', () => {
  const q = quote({ sinTpv: true, modules: ['rrhh', 'web-para-restaurantes', 'reservas'] });
  assert.equal(q.plan, 'ninguno');
  assert.equal(q.monthly, 19 + 15);
  assert.ok(q.notices.length > 0, 'avisa de lo que necesita plan');
});

check('Web: cuota y alta; presencial «desde»; fundador la incluye', () => {
  const q = quote({ modules: ['web-para-restaurantes'], presencial: true });
  assert.equal(q.monthly, 29 + 15);
  assert.equal(q.onceTotal, pricing.WEB_SETUP + pricing.ONSITE_TRAINING_FROM);
  assert.ok(q.onceFrom);
  const f = quote({ fundador: true });
  assert.equal(f.onceTotal, 0);
  assert.ok(f.once.some((l) => l.id === 'once-presencial' && l.amount === 0));
});

check('Hardware y placas: sin cifra, «en tu propuesta»', () => {
  const q = quote({ hardware: true, placas: true });
  assert.deepEqual(q.pending, ['Hardware', 'Placas QR']);
  assert.ok(
    q.once.filter((l) => l.amount === null).every((l) => l.text === pricing.NO_PRICE_LABEL)
  );
});

check('URL: ida y vuelta, y lo por defecto no se escribe', () => {
  assert.equal(encodeConfig(defaultConfig()), '');
  const c = {
    ...defaultConfig(),
    modules: ['reservas', 'almacen', 'rrhh'],
    locales: 2,
    terminales: 2,
    pantallas: 0,
    personas: 25,
    fundador: true,
    hardware: true,
  };
  const s = encodeConfig(c);
  assert.equal(s, 're.al.rh_l2_t2_k0_e25_h_f');
  assert.deepEqual(decodeConfig(s), c);
  assert.ok(/^[a-z0-9._]*$/.test(s), 'solo caracteres seguros en URL');
});

check('URL: los enlaces viejos y las entradas raras no rompen nada', () => {
  const c = decodeConfig('zz.co.kd.re_l999_t-3_<script>_k99_a');
  assert.deepEqual(c.modules, ['reservas']);
  assert.equal(c.locales, 20);
  assert.equal(c.pantallas, 6);
});

check('?add=rrhh preselecciona Equipo; ?plan=completo marca sus módulos', () => {
  const a = configFromParams(new URLSearchParams('add=rrhh'));
  assert.deepEqual(a.modules, ['rrhh']);
  const p = configFromParams(new URLSearchParams('plan=completo'));
  assert.equal(quote(p).plan, 'completo');
  assert.equal(configFromParams(new URLSearchParams('origen=x')), null);
  assert.ok(configFromParams(new URLSearchParams('add=hardware')).hardware);
});

check('solutionPricing: todos con cifra; solo lo disponible va al JSON-LD', () => {
  for (const s of solutions) {
    const sp = pricing.solutionPricing(s.slug);
    assert.ok(sp.amount, `${s.slug} sin cifra`);
    assert.equal(typeof sp.monthly === 'number', s.status === 'disponible', s.slug);
  }
});

if (process.exitCode) {
  console.error('\nLa lógica del configurador no cuadra.');
} else {
  console.log(`✓ Configurador: ${n} comprobaciones correctas.`);
}
