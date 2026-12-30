/**
 * Genera los dos PDF comerciales (tarifas y comparativa, un A4 cada uno) con el estilo de la web.
 * Los precios salen de `src/data/pricing.ts`; los de otras marcas, de la tabla de abajo, con su
 * fecha de consulta. No forman parte de la web publicada: se guardan en la carpeta que se indique.
 *
 *   node scripts/build-pdf.mjs <carpeta de salida>
 */
/* global document */
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));

/* El mismo gancho que check-quote.mjs: alias `@/` y extensión `.ts` */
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

const out = resolve(process.argv[2] ?? '.');
const p = await import('@/data/pricing');
const eur = (n) => p.fmtPrice(n).replace(' ', '\u00a0');
const addon = (slug) => p.getAddon(slug).monthly;
const loose = (slug) => p.looseMonthly(slug);
const plan = (id) => p.getPlan(id);

const font = (file) =>
  `url(data:font/woff2;base64,${readFileSync(join(root, 'public/fonts', file)).toString('base64')}) format('woff2')`;
const photo = (name) =>
  `data:image/webp;base64,${readFileSync(join(root, 'src/assets/fotos', `${name}.webp`)).toString('base64')}`;

const css = `
@font-face{font-family:D;src:${font('funnel-display-latin.woff2')};font-weight:300 800}
@font-face{font-family:S;src:${font('funnel-sans-latin.woff2')};font-weight:300 800}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{width:210mm;height:297mm;padding:13mm 15mm 11mm;font:400 9.6pt/1.42 S;color:#3c3c3f;display:flex;flex-direction:column;-webkit-print-color-adjust:exact}
h1,h2,h3,.d{font-family:D;font-weight:500;color:#161616;letter-spacing:-.025em;line-height:1.08}
h1{text-wrap:balance;font-size:31pt;letter-spacing:-.035em}h2{font-size:14.5pt}h3{font-size:12.5pt}
ul{list-style:none}.m{color:#66666a}.num{font-variant-numeric:tabular-nums}
header{display:flex;justify-content:space-between;align-items:center;margin-bottom:9mm}
.logo{display:flex;align-items:center;gap:2.6mm;font:500 15pt D;letter-spacing:-.02em;color:#161616}
.chip{font:600 7.6pt S;padding:.8mm 2mm;border-radius:6px;letter-spacing:0;white-space:nowrap}
.soon{background:#fbf3e2;color:#855a0a}.ink{background:#161616;color:#fff}
footer{margin-top:auto;padding-top:4mm;border-top:1px solid #e2e2e4;font-size:8pt;color:#66666a}`;

const mark = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#161616" stroke-width="2"><rect x="1" y="1" width="10" height="10" rx="3" fill="#f0553f" stroke="none"/><rect x="14" y="2" width="8" height="8" rx="2.2"/><rect x="2" y="14" width="8" height="8" rx="2.2"/><rect x="14" y="14" width="8" height="8" rx="2.2"/></svg>`;
const head = (right) =>
  `<header><div class="logo">${mark}Entremesas</div><span class="m">${right}</span></header>`;
const doc = (title, style, body) =>
  `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${title}</title><style>${css}${style}</style></head><body>${body}</body></html>`;

/* ── Tarifas ───────────────────────────────────────────────────────── */

const check = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#ca3c29" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>`;
const planCard = (id) => {
  const x = plan(id);
  return `<section class="plan ${x.featured ? 'is-main' : ''}">
    <div class="row"><h2>${x.name}</h2>${x.featured ? '<span class="chip ink">Recomendado</span>' : ''}</div>
    <p class="m">${x.claim}</p>
    <p class="price"><b class="d num">${eur(x.monthly)}</b> al mes por local</p>
    <ul>${x.includes.map((i) => `<li>${check}<span>${i}</span></li>`).join('')}</ul>
  </section>`;
};
const line = (name, price, note = '') =>
  `<li><span>${name}${note ? `<small>${note}</small>` : ''}</span><b class="num">${price}</b></li>`;

const tarifas = doc(
  'Tarifas de Entremesas',
  `.top{display:grid;grid-template-columns:1fr 62mm;gap:8mm;align-items:end;margin-bottom:7mm}
  .top p{font-size:11pt;margin-top:3.5mm;max-width:92mm;text-wrap:balance}.top img{width:62mm;height:34mm;object-fit:cover;border-radius:14px}
  .plans{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-bottom:7mm}
  .plan{border-radius:14px;background:#f5f5f6;padding:5.5mm 6mm}.plan.is-main{background:#fff;box-shadow:inset 0 0 0 1.4px #161616}
  .row{display:flex;justify-content:space-between;align-items:center;margin-bottom:1mm}.row h2{font-size:17pt}
  .price{margin:3.5mm 0 3mm}.price b{font-size:29pt;margin-right:1mm}
  .plan li{display:flex;gap:2mm;align-items:baseline;padding:.65mm 0}.plan li svg{flex:none;position:relative;top:1px}
  .cols{display:grid;grid-template-columns:1fr 1fr;gap:6mm 10mm}
  .list h3{padding-bottom:1.6mm;border-bottom:1.4px solid #161616}.list h3 .chip{margin-left:2mm;vertical-align:1px}
  .list li{display:flex;justify-content:space-between;gap:4mm;padding:1.4mm 0;border-bottom:1px solid #e2e2e4}
  .list small{display:block;font-size:8pt;color:#66666a;line-height:1.3}.list b{font-weight:600;color:#161616;white-space:nowrap}
  .list p{font-size:8pt;margin-top:1.5mm}`,
  `${head('Tarifas, precios sin IVA')}
  <div class="top"><div><h1>Un precio por local, sin comisiones</h1><p>Cuota fija al mes y sin permanencia. Pruébalo ${p.TRIAL_DAYS} días sin tarjeta.</p></div><img src="${photo('pizza-margherita')}" alt=""></div>
  <div class="plans">${planCard('esencial')}${planCard('completo')}</div>
  <div class="cols">
    <section class="list"><h3>Para sumar al Esencial</h3><ul>
      ${line('Pedidos online y en mesa', eur(loose('pedidos-online')))}
      ${line('Reservas', eur(loose('reservas')))}
      ${line('Almacén y escandallos', eur(loose('almacen')))}
      ${line('Clientes y puntos', eur(loose('clientes')))}
    </ul><p class="m">Al mes por local. El Completo ya los lleva todos.</p></section>
    <section class="list"><h3>Próximamente<span class="chip soon">Precio previsto</span></h3><ul>
      ${line('App propia', eur(addon('app-propia')))}
      ${line('Equipo y RRHH', eur(addon('rrhh')), `Hasta ${p.RRHH_PEOPLE_INCLUDED} personas; ${eur(p.RRHH_EXTRA_PERSON)} por cada una más`)}
      ${line('ERP', eur(addon('erp')), 'Por empresa')}
      ${line('Llamadas con IA', eur(addon('llamadas-ia')), `${p.IA_MINUTES_INCLUDED} minutos al mes`)}
      ${line('Plan Total', eur(plan('total').monthly), 'El Completo con estas cuatro piezas')}
    </ul></section>
    <section class="list"><h3>Tu web</h3><ul>
      ${line('Web y presencia en Google', `${eur(addon('web-para-restaurantes'))} al mes`)}
      ${line('Hacerla, una sola vez', eur(p.WEB_SETUP))}
    </ul></section>
    <section class="list"><h3>Para empezar</h3><ul>
      ${line('Puesta en marcha a distancia', 'Incluida')}
      ${line('Formación en tu local', `desde ${eur(p.ONSITE_TRAINING_FROM)}`)}
      ${line(`${p.MIN_LOCATIONS_GROUP} locales o más`, 'A medida')}
    </ul></section>
  </div>
  <footer>0 % de comisión por reserva, pedido o cobro: solo pagas la de tu pasarela. Precio garantizado ${p.PRICE_LOCK_MONTHS} meses desde el alta. Lo que está en «Próximamente» todavía no se puede contratar ni se cobra.</footer>`
);

/* ── Comparativa: tarifas públicas consultadas el 29/12/2026 ───────── */

const SCALE = 240;
/** [pieza, precio nuestro (0 = incluida), desde, hasta, fuentes] */
const today = [
  [
    'TPV y gestión',
    plan('esencial').monthly,
    19,
    119,
    'Mesero, Ágora, Camarero10, Last.app, Qamarero',
  ],
  ['Pantalla de cocina', 0, 15, 35, 'Square, Camarero10, Last.app'],
  ['Carta QR', 0, 4, 20, 'QrCarta, Recafy, Camarero10'],
  ['Pedidos online y en mesa', loose('pedidos-online'), 26, 99, 'Recafy, Last.app, Flipdish'],
  ['Reservas', loose('reservas'), 60, 82, 'Camarero10, Ágora'],
  ['Clientes y puntos', loose('clientes'), 19, 40, 'UpMenu, Square'],
  ['Almacén y escandallos', loose('almacen'), 25, 149, 'Loyverse, Square, tSpoonLab, haddock'],
  ['Todo junto', plan('completo').monthly, 79, 175, 'Mesero, Last.app, Qamarero'],
];
const soon = [
  ['Equipo y RRHH', addon('rrhh'), 30, 71, 'Turnozo, Sesame (15 personas)'],
  ['Llamadas con IA', addon('llamadas-ia'), 49, 119, 'heydiga (según Qamarero), fonio'],
  ['ERP', addon('erp'), 34, 229, 'Holded'],
  ['App propia', addon('app-propia'), 49, 49, 'UpMenu'],
];
const pct = (n) => `${(n / SCALE) * 100}%`;
const bar = ([name, ours, from, to, src]) =>
  `<li class="${name === 'Todo junto' ? 'is-total' : ''}"><div><b>${name}</b><small>${src}</small></div>
   <div class="track"><i style="left:${pct(from)};width:max(2.4mm,${pct(to - from)})"></i><u style="left:${pct(ours)}"></u></div>
   <b class="ours num">${ours ? eur(ours) : 'Incluida'}</b><span class="num">${from === to ? eur(from) : `${from} a ${eur(to)}`}</span></li>`;

const comparativa = doc(
  'Comparativa de precios de Entremesas',
  `h1{max-width:150mm}.lead{font-size:11pt;margin:3.5mm 0 6mm;max-width:140mm}
  .chart li,.legend{display:grid;grid-template-columns:52mm 1fr 19mm 25mm;gap:4mm;align-items:center}
  .legend{font-size:8.4pt;font-weight:600;color:#161616;padding-bottom:1.6mm;border-bottom:1.4px solid #161616}
  .legend .key{display:flex;gap:5mm;font-weight:400;color:#66666a}.legend .key span{display:flex;align-items:center;gap:1.6mm}
  .legend i{width:7mm;height:2.6mm;border-radius:3px;background:#cfcfd2}.legend u{width:3.4mm;height:3.4mm;border-radius:50%;background:#f0553f}
  .chart li{padding:1.5mm 0;border-bottom:1px solid #e2e2e4}.chart b{font-weight:600;color:#161616}
  .chart small{display:block;font-size:7.6pt;line-height:1.25;color:#66666a}.chart .ours{color:#ad3221}
  .legend>:nth-child(n+3),.chart li>:nth-child(n+3){text-align:right;white-space:nowrap}
  .track{position:relative;height:5mm;border-radius:4px;background:#f5f5f6}
  .track i{position:absolute;top:1.2mm;height:2.6mm;border-radius:3px;background:#cfcfd2}
  .track u{position:absolute;top:.7mm;width:3.6mm;height:3.6mm;margin-left:-1.8mm;border-radius:50%;background:#f0553f;box-shadow:0 0 0 1.5px #fff}
  .is-total{font-size:11pt}.is-total .ours{font-size:13pt}
  h3{margin:5mm 0 1.4mm}h3 .chip{margin-left:2mm;vertical-align:1px}
  .chart.is-soon{border-top:1px solid #e2e2e4}
  .start{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:5.5mm}
  .start div{background:#f5f5f6;border-radius:12px;padding:4mm 5mm}.start .d{font-size:17pt;margin:.8mm 0}
  footer b{color:#161616}`,
  `${head('Comparativa, precios al mes sin IVA')}
  <h1>Todo junto cuesta menos que por piezas</h1>
  <p class="lead">Lo que cobramos por cada pieza y lo que piden otras marcas por algo parecido.</p>
  <div class="legend"><span>Pieza</span><span class="key"><span><u></u>Entremesas</span><span><i></i>Otras marcas</span></span><span>Entremesas</span><span>Otras marcas</span></div>
  <ul class="chart">${today.map(bar).join('')}</ul>
  <h3>Próximamente<span class="chip soon">Precio previsto, aún no se contrata</span></h3>
  <ul class="chart is-soon">${soon.map(bar).join('')}</ul>
  <div class="start">
    <div>Alta y puesta en marcha<p class="d">Gratis a distancia</p><span class="m">Otras marcas: hasta 600 €</span></div>
    <div>Hacerte la web, una sola vez<p class="d">${eur(p.WEB_SETUP)}</p><span class="m">Y ${eur(addon('web-para-restaurantes'))} al mes de mantenimiento. Otras marcas: desde 250 €</span></div>
  </div>
  <footer><b>Cómo leerlo.</b> Tarifas públicas consultadas el 29/12/2026, redondeadas al euro. No todos los planes incluyen lo mismo ni con las mismas condiciones, y algunos precios exigen pago anual. No entran los planes gratuitos: suelen ser limitados o cobrar comisión, como Square, Loyverse o Tableo. Los precios en dólares (Clientes y App) se dibujan como euros. En almacén, los más caros son programas especializados. En llamadas con IA cambian los minutos incluidos: ${p.IA_MINUTES_INCLUDED} en Entremesas, hasta 1.000 en el más caro. Pedidos, Reservas, Clientes y Almacén se suman al plan Esencial.</footer>`
);

const browser = await chromium.launch();
for (const [name, html] of [
  ['tarifas-entremesas', tarifas],
  ['comparativa-entremesas', comparativa],
]) {
  const page = await browser.newPage();
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const over = await page.evaluate(() => document.body.scrollHeight - document.body.offsetHeight);
  if (over > 0) throw new Error(`${name} no cabe en una página: sobran ${over} px`);
  await page.pdf({
    path: join(out, `${name}.pdf`),
    preferCSSPageSize: true,
    printBackground: true,
  });
  await page.close();
  console.log(join(out, `${name}.pdf`));
}
await browser.close();
