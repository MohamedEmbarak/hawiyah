import { defineConfig, devices } from '@playwright/test';

// Package browser tests on the fixture host (apps/fixture-host), which renders
// the built workspace packages with the four adapters on one page. Run
// `pnpm build:packages` first; each run builds the page of the host anew. Locally, pass --output outside the repository.
// Not 4190: browsers that follow the port list of the Fetch standard, such as Firefox, refuse to open it.
const port = Number(process.env.HAWIYAH_HOST_PORT || 4195);
// `pnpm test:host -- --output <dir>` hands the option to Playwright after a
// literal `--`, where Playwright does not read it; honour it here.
const outputFlag = process.argv.lastIndexOf('--output');
// The workers load this file again without the option, so it travels in the environment.
if (outputFlag > 0 && process.argv[outputFlag + 1]) process.env.HAWIYAH_HOST_OUTPUT = process.argv[outputFlag + 1];
const outputDir = process.env.HAWIYAH_HOST_OUTPUT || 'test-results/host';
// The browsers to run in, separated by commas: chromium (the default), firefox, webkit.
const browsers = (process.env.HAWIYAH_HOST_BROWSERS || 'chromium').split(',').map((name) => name.trim());
const known: Record<string, object> = {
  chromium: { ...devices['Desktop Chrome'], launchOptions: { executablePath: process.env.HAWIYAH_CHROMIUM || undefined, args: ['--no-sandbox'] } },
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
};
const unknown = browsers.filter((name) => !Object.hasOwn(known, name));
if (unknown.length) throw new Error(`HAWIYAH_HOST_BROWSERS names ${unknown.join(', ')}; it knows ${Object.keys(known).join(', ')}.`);

export default defineConfig({
  testDir: './tests/host',
  testMatch: '*.spec.ts',
  outputDir,
  fullyParallel: true,
  workers: 2,
  retries: 0,
  // On GitHub each failure is also an annotation, which the page of the run shows without its log.
  reporter: process.env.GITHUB_ACTIONS ? [['line'], ['github']] : 'line',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: browsers.map((name) => ({ name, use: known[name] })),
  webServer: {
    command: 'pnpm --filter @hawiyah/fixture-host run serve',
    env: { HAWIYAH_HOST_PORT: String(port) },
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
