/**
 * e2e de accesibilidad (`npm run test:a11y`, INF-1359): `tests/e2e/`, contra el `dist/` ya
 * compilado (`npm run build`) servido con `astro preview`. Nunca contra producción.
 * Solo Chromium: axe mira el DOM y los estilos calculados, iguales en los tres motores.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 4377;
const CI = !!process.env.CI;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  // Runner compartido (vps-comun-codigo-01): 2 workers como mucho
  workers: 2,
  reporter: CI ? [['list'], ['github']] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx astro preview --port ${PORT} --host 127.0.0.1 --ignore-lock`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !CI,
    timeout: 60_000,
  },
});
