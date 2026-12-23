/**
 * Accesibilidad con axe (INF-1359): inicio, precios y contacto, en móvil y en escritorio, sin
 * fallos `serious` ni `critical` de WCAG 2.1 A y AA. La web no tiene modo oscuro, así que solo
 * hay tema claro. Los fallos menores (`minor`, `moderate`) se imprimen pero no rompen la prueba.
 * Lo que se deja fuera a propósito, con su motivo, está en `EXCLUDED`.
 */
import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test } from '@playwright/test';

const PAGES = [
  { name: 'inicio', url: '/' },
  { name: 'precios', url: '/precios' },
  { name: 'contacto', url: '/contacto' },
];

const VIEWPORTS = [
  { name: 'escritorio', use: { viewport: devices['Desktop Chrome'].viewport } },
  {
    name: 'móvil',
    use: {
      viewport: devices['Pixel 7'].viewport,
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: devices['Pixel 7'].deviceScaleFactor,
    },
  },
];

/** Reglas de axe que no se miran, cada una con su motivo */
const EXCLUDED: { rule: string; why: string }[] = [];

const SEVERE = new Set(['serious', 'critical']);

for (const viewport of VIEWPORTS) {
  test.describe(`axe · ${viewport.name}`, () => {
    // Sin animaciones: axe mediría el contraste de lo que está a medio aparecer
    test.use({ ...viewport.use, reducedMotion: 'reduce' });

    for (const target of PAGES) {
      test(`${target.name} (${target.url}) sin fallos graves`, async ({ page }) => {
        await page.goto(target.url, { waitUntil: 'networkidle' });
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .disableRules(EXCLUDED.map((e) => e.rule))
          .analyze();

        const resumen = (v: (typeof results.violations)[number]) =>
          `${v.impact} · ${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes
            .slice(0, 3)
            .map((n) => n.target.join(' '))
            .join(' | ')}`;
        const minor = results.violations.filter((v) => !SEVERE.has(v.impact ?? ''));
        if (minor.length)
          console.log(`Menores en ${target.url}:\n${minor.map(resumen).join('\n')}`);

        expect(results.violations.filter((v) => SEVERE.has(v.impact ?? '')).map(resumen)).toEqual(
          []
        );
      });
    }
  });
}
