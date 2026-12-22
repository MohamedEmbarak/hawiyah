// The header of the guide page "Content policy", on one page of each adapter: nothing is refused. Without style attributes
// a page keeps everything but the layout values that the server wrote into them. The pages are built for production,
// because the development servers of the frameworks add style elements and scripts of their own.
import '@angular/compiler';
import { provideZonelessChangeDetection } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { renderToString } from 'react-dom/server';
import { build, type Plugin } from 'vite';
import { createSSRApp } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';
import { render } from '../../apps/fixture-host/src/policy/angular';
import { page as reactPage } from '../../apps/fixture-host/src/policy/react';
import { page as vanillaPage } from '../../apps/fixture-host/src/policy/vanilla';
import { page as vuePage } from '../../apps/fixture-host/src/policy/vue';
import { CONTENT_POLICY, POLICY_WITHOUT_ATTRIBUTES, serve, watch } from './serve';
import { ADAPTERS, type Adapter } from './support';

const root = new URL('../../', import.meta.url), styles = new URL('packages/styles/dist/', root);
const html = (adapter: Adapter, content = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Requests</title><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/page.css"></head><body><main>${content}</main><script type="module" src="/${adapter}.js"></script></body></html>`;
/** Each page as a server writes it. */
const rendered: Record<Adapter, () => string | Promise<string>> = {
  vanilla: () => html('vanilla', vanillaPage),
  react: () => html('react', renderToString(reactPage)),
  vue: async () => html('vue', await renderVue(createSSRApp(vuePage))),
  angular: () => renderApplication(async (context) => {
    const app = await createApplication({ providers: [provideServerRendering(), provideZonelessChangeDetection()] }, context);
    render(app);
    return app;
  }, { document: html('angular'), url: 'http://localhost/', allowedHosts: ['localhost'] }),
};

/** The packages of Angular are published for a later compilation, which a build of an application does with this plugin. */
function linker(): Plugin {
  const compiler = createRequire(import.meta.url).resolve('@angular/compiler-cli/package.json');
  const { transformAsync } = createRequire(compiler)('@babel/core') as { transformAsync: (code: string, options: object) => Promise<{ code: string }> };
  return {
    name: 'angular-linker',
    async transform(code, id) {
      if (!code.includes('ɵɵngDeclare')) return undefined;
      const { default: plugin } = await import('@angular/compiler-cli/linker/babel');
      return { code: (await transformAsync(code, { filename: id, plugins: [plugin], compact: false, configFile: false, babelrc: false })).code, map: null };
    },
  };
}

// One build for the whole file: its tests stay in one worker.
test.describe.configure({ mode: 'default' });
let server: Awaited<ReturnType<typeof serve>>;
const files = new Map<string, string | Uint8Array>([['page.css', '.request-cards { --hw-layout-columns: 3; }']]);
const find = (name: string) => files.get(name) ?? (existsSync(new URL(name, styles)) ? readFileSync(new URL(name, styles)) : undefined);
test.beforeAll(async () => {
  test.setTimeout(180_000);
  const host = fileURLToPath(new URL('apps/fixture-host/', root));
  const output = await build({
    configFile: false, root: host, logLevel: 'error', plugins: [linker()], define: { ngDevMode: 'false', ngJitMode: 'false' },
    build: { write: false, modulePreload: false, rolldownOptions: { input: Object.fromEntries(ADAPTERS.map((adapter) => [adapter, `${host}src/policy/${adapter}.ts`])), output: { entryFileNames: '[name].js', chunkFileNames: '[name]-[hash].js' } } },
  });
  for (const file of (output as { output: { fileName: string; type: string; code?: string }[] }).output) files.set(file.fileName, file.code!);
  for (const adapter of ADAPTERS) {
    files.set(`${adapter}/server`, await rendered[adapter]());
    files.set(`${adapter}/browser`, html(adapter));
  }
  server = await serve((path) => find(path.slice(1).replace(/^(?:guide|strict)\//u, '')), (path): Record<string, string> => path.startsWith('/guide/') ? { 'content-security-policy': CONTENT_POLICY } : path.startsWith('/strict/') ? { 'content-security-policy': POLICY_WITHOUT_ATTRIBUTES } : {});
});
test.afterAll(() => server.close());

async function open(page: Page, path: string): Promise<() => Promise<string[]>> {
  const problems = await watch(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  // The carousel stands at its item at once.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${server.address}/${path}`);
  return problems;
}

/** What the page shows of the values that a style attribute carries on the server. */
const values = (page: Page) => page.evaluate(() => {
  const style = (selector: string) => getComputedStyle(document.querySelector(selector)!), columns = (selector: string) => style(selector).gridTemplateColumns.split(' ').length;
  const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect(), star = box('.hw-rating-star:nth-child(4)').width;
  return {
    columns: columns('.hw-grid:not(.request-cards)'), ownColumns: columns('.request-cards'), fourthStar: Math.round(box('.hw-rating-star:nth-child(4) .hw-rating-fill').width / star * 100) / 100,
    ring: Math.round(parseFloat(style('.hw-stepper-ring').getPropertyValue('--hw-step-progress'))), level: style('.hw-tree-item[aria-level="2"]').getPropertyValue('--hw-tree-depth').trim(),
    slide: Math.round(box('.hw-carousel-slide:not([aria-hidden="true"])').left - box('.hw-carousel-viewport').left),
  };
});
const every = { columns: 3, ownColumns: 3, fourthStar: 0.5, ring: 67, level: '1', slide: 0 };

/** Uses each component that opens, moves or measures something. */
async function use(page: Page): Promise<void> {
  await page.locator('summary', { hasText: 'Which documents are needed' }).click();
  await expect(page.getByText('Attach a copy of the identity document.')).toBeVisible();
  await page.getByRole('button', { name: 'New request' }).click();
  await expect(page.getByRole('dialog', { name: 'New request' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'New request' })).toBeHidden();
  await page.getByRole('button', { name: 'Actions' }).click();
  await expect(page.getByRole('menuitem', { name: 'Print' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', { name: 'City' }).fill('jed');
  await page.getByRole('option', { name: 'Jeddah' }).click();
  await expect(page.getByRole('combobox', { name: 'City' })).toHaveValue('Jeddah');
  await page.getByRole('button', { name: 'Open the calendar' }).click();
  await page.getByRole('gridcell').getByRole('button', { name: /\b15\b/u }).click();
  await expect(page.getByRole('textbox', { name: 'Appointment' })).toHaveValue(/\b15\b/u);
  await page.getByRole('button', { name: 'Next item' }).click();
  await expect(page.getByText('Holiday')).toBeInViewport();
}

for (const adapter of ADAPTERS) {
  test(`CONTENT-POLICY-01 ${adapter}: the header of the guide refuses nothing on a page that the server has rendered`, async ({ page }) => {
    const styled = [...String(files.get(`${adapter}/server`)).matchAll(/ style="([^"]*)"/gu)].flatMap(([, style]) => style!.split(';')).filter((declaration) => declaration.trim());
    expect(styled.length).toBeGreaterThan(5);
    expect(styled.filter((declaration) => !/^\s*--hw-[\w-]+:/u.test(declaration)), 'only custom properties in a style attribute').toEqual([]);
    const problems = await open(page, `guide/${adapter}/server`);
    await expect.poll(() => values(page)).toEqual(every);
    await use(page);
    expect(await page.locator('style').count(), 'style elements').toBe(0);
    expect(await problems()).toEqual([]);
  });

  test(`CONTENT-POLICY-02 ${adapter}: without style attributes a page of the server keeps everything but its layout values`, async ({ page }) => {
    const problems = await open(page, `strict/${adapter}/server`);
    // Angular writes the layout values again as soon as it starts. The stars of a page without a framework are plain markup.
    await expect.poll(() => values(page)).toEqual({ ...every, ...(adapter !== 'angular' && { columns: 1 }), ...(adapter === 'vanilla' && { fourthStar: 0 }) });
    await use(page);
    const refused = await problems();
    expect(refused.length).toBeGreaterThan(5);
    expect(refused.filter((problem) => !problem.startsWith('refused by style-src-attr'))).toEqual([]);
  });

  test(`CONTENT-POLICY-03 ${adapter}: without style attributes nothing is missing on a page that is made in the browser`, async ({ page }) => {
    const problems = await open(page, `strict/${adapter}/browser`);
    await expect(page.locator('main > *').first()).toBeAttached();
    await expect.poll(() => values(page)).toEqual(every);
    await use(page);
    expect(await problems()).toEqual([]);
  });
}

test('CONTENT-POLICY-04 vanilla: every controller starts under the policy without style attributes', async ({ page }) => {
  const problems = await open(page, 'strict/vanilla/browser#hooks');
  await expect(page.locator('.hw-calendar-day').first()).toBeAttached();
  expect(await page.locator('[data-hw]').count()).toBeGreaterThan(45);
  expect(await problems()).toEqual([]);
});

test('CONTENT-POLICY-07: files from another host need its name in the header, and its permission for the icons and the fonts', async ({ page }) => {
  let permission = '';
  const assets = await serve((path) => find(path.slice(1)), () => ({ 'access-control-allow-origin': permission, 'cache-control': 'no-store' }));
  const policy = CONTENT_POLICY.replaceAll("-src 'self'", `-src 'self' ${assets.address}`);
  const site = await serve(() => html('vanilla', vanillaPage).replace(/ (href|src)="\//gu, ` $1="${assets.address}/`), () => ({ 'content-security-policy': policy }));
  try {
    permission = site.address;
    const problems = await watch(page), arrived: string[] = [], refused: string[] = [];
    page.on('requestfinished', (request) => arrived.push(request.url()));
    page.on('requestfailed', (request) => refused.push(request.url()));
    const kinds = (addresses: string[]) => ['icons', 'fonts'].filter((kind) => addresses.some((address) => address.startsWith(`${assets.address}/assets/${kind}/`)));
    await page.goto(site.address);
    await use(page);
    await expect.poll(() => kinds(arrived)).toEqual(['icons', 'fonts']);
    expect(refused).toEqual([]);
    expect(await problems()).toEqual([]);
    permission = 'https://example.sa';
    await page.reload();
    await expect.poll(() => kinds(refused)).toEqual(['icons', 'fonts']);
  } finally {
    await site.close();
    await assets.close();
  }
});
