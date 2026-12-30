/**
 * Genera los archivos de marca de public/: favicon, iconos de app, logotipo horizontal e imagen
 * para compartir (Open Graph). Se ejecuta con `npm run build:brand` y los resultados se versionan
 * (no hace falta en cada build). El texto se dibuja con Chromium para que salga en Funnel Display.
 */
/* global document */
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const INK = '#161616';
const WHITE = '#ffffff';
const CORAL = '#f0553f';

const mark = (color, x = 0, y = 0, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="2" y="2" width="12.5" height="12.5" rx="3.5" fill="${CORAL}"/><g fill="none" stroke="${color}" stroke-width="2"><rect x="17.5" y="2" width="12.5" height="12.5" rx="3.5"/><rect x="2" y="17.5" width="12.5" height="12.5" rx="3.5"/><rect x="17.5" y="17.5" width="12.5" height="12.5" rx="3.5"/></g></g>`;
const markSvg = (color) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${mark(color)}</svg>\n`;

/* Icono de app: símbolo sobre fondo oscuro (el sistema recorta las esquinas) */
const appIcon = (rx) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64"><rect width="64" height="64" rx="${rx}" fill="${INK}"/>${mark(WHITE, 14, 14, 1.125)}</svg>`;

const font = (name) =>
  `data:font/woff2;base64,${readFileSync(`public/fonts/funnel-${name}-latin.woff2`).toString('base64')}`;
const photo = (name) =>
  `data:image/webp;base64,${readFileSync(`src/assets/fotos/${name}.webp`).toString('base64')}`;
const faces = `@font-face{font-family:FD;font-weight:300 800;src:url(${font('display')})}@font-face{font-family:FS;font-weight:300 800;src:url(${font('sans')})}`;

/* Logotipo horizontal. El SVG lleva la fuente dentro, así se ve igual en cualquier sitio */
const logo = (color, bg = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1010" height="320" viewBox="0 0 1010 320"><style>@font-face{font-family:FD;font-weight:300 800;src:url(${font('display')})}</style>${bg && `<rect width="1010" height="320" fill="${bg}"/>`}${mark(color, 60, 72, 5.5)}<text x="276" y="212" font-family="FD" font-weight="500" font-size="146" letter-spacing="-3" fill="${color}">Entremesas</text></svg>`;

const og = `<!doctype html><style>${faces}*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;display:grid;grid-template-columns:1fr 566px;gap:32px;padding:32px 32px 32px 64px;font-family:FS;color:${INK};background:#fff}
.t{display:flex;flex-direction:column;justify-content:space-between;padding:26px 0}.l{display:flex;align-items:center;gap:14px;font:500 36px FD;letter-spacing:-.02em}.l svg{width:44px}
h1{font:500 74px/1 FD;letter-spacing:-.035em}p{font-size:25px;color:#525256;line-height:1.35}
.g{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:12px;min-height:0}.g>*{border-radius:16px;min-width:0;min-height:0;width:100%;height:100%;object-fit:cover}
.x{padding:18px;display:flex;flex-direction:column;justify-content:space-between;font:500 21px FD}.x b{font:500 34px FD;display:block}.x span{font:500 16px FS}</style>
<div class="t"><div class="l">${markSvg(INK)}Entremesas</div><h1>Todo lo que pasa entre mesas</h1><p>Sala, cocina, reservas, pedidos y caja en un mismo sistema.</p></div>
<div class="g"><img src="${photo('pizza-margherita')}" style="grid-column:1/3;grid-row:1/3"><div class="x" style="background:#f6f6f6">Mesa 4<div><b>80,50 €</b><span style="color:#1f7a4d">Lista para salir</span></div></div><img src="${photo('tinto')}"><div class="x" style="color:#fff;background:radial-gradient(80% 80% at 90% 0%,#ffc2ac 0%,#fb8a72 32%,transparent 72%),linear-gradient(205deg,#f0553f 25%,#c43523 100%)">Reserva<div><b>21:45</b><span>4 personas</span></div></div><img src="${photo('salmorejo')}"><div class="x" style="background:${INK};color:#fff">Cocina<span style="line-height:1.5">2 bravas<br>1 croquetas</span></div></div>`;

mkdirSync('public/brand', { recursive: true });
const icon = (svg, out, size) =>
  sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png().toFile(out);
await Promise.all([
  icon(appIcon(0), 'public/icon-512.png', 512),
  icon(appIcon(0), 'public/icon-192.png', 192),
  icon(appIcon(0), 'public/apple-touch-icon.png', 180),
  icon(appIcon(14), 'public/favicon-32.png', 32),
]);
/* .ico con un PNG de 32 px dentro: cabecera de 6 bytes y una entrada de 16 */
const png32 = readFileSync('public/favicon-32.png');
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(1, 4);
head.set([32, 32, 0, 0], 6);
head.writeUInt16LE(1, 10);
head.writeUInt16LE(32, 12);
head.writeUInt32LE(png32.length, 14);
head.writeUInt32LE(22, 18);
writeFileSync('public/favicon.ico', Buffer.concat([head, png32]));
writeFileSync(
  'public/favicon.svg',
  markSvg(INK).replace(
    '<g transform',
    '<style>@media (prefers-color-scheme:dark){g g{stroke:#fff}}</style><g transform'
  )
);
writeFileSync('public/brand/entremesas-mark.svg', markSvg(INK));
writeFileSync('public/brand/entremesas-logo.svg', logo(INK));

const browser = await chromium.launch();
const shot = async (html, path, width, height, omitBackground = false) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path, omitBackground });
  await page.close();
};
const bare = (svg) => `<!doctype html><style>body{margin:0}svg{display:block}</style>${svg}`;
await shot(og, 'public/og-image.png', 1200, 630);
await shot(bare(logo(INK)), 'public/brand/entremesas-logo.png', 1010, 320, true);
await shot(bare(logo(WHITE, INK)), 'public/brand/entremesas-logo-inverse.png', 1010, 320);
await browser.close();
console.log('✓ public/ y public/brand/');
