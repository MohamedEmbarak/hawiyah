// density: `data-hw-density="auto"` has the sizes of "comfortable", and those of "mobile" for a finger or in a window of
// less than 640px. The browser chooses between them, without a script. A part of the page with a density of its own keeps it.
import { expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { densities } from '../../packages/tokens/src/generated';
import { wear } from './look';
import { serve } from './serve';
import { ADAPTERS, openCase, type Adapter } from './support';

type Density = keyof typeof densities;
const px = (value: string) => parseFloat(value) * (value.endsWith('rem') ? 16 : 1);

/** The sizes in the table of the tokens. `text` is what a field of the smallest size has at least. */
function sizes(name: Density, text = 14) {
  const { control, switch: toggle } = densities[name], heights = [control['height-sm'], control.height, control['height-lg']].map(px), field = (height: number) => Math.max(height, px(control['field-min-height']));
  return { fields: heights.map(field), select: field(heights[0]!), buttons: heights, switch: [px(toggle.width), px(toggle.height)], text: [text, 16, 16, text, text] };
}
const wide = sizes('comfortable'), phone = sizes('mobile', 16);

/** The sizes that the browser gives to one part of the case. */
const measured = (page: Page, adapter: Adapter, part = 'page') => page.locator(`[data-adapter="${adapter}"] [data-part="${part}"]`).evaluate((root) => {
  const round = (value: number) => Math.round(value * 10) / 10, boxes = (selector: string) => [...root.querySelectorAll(selector)].map((node) => node.getBoundingClientRect());
  const heights = (selector: string) => boxes(selector).map((rect) => round(rect.height)), [toggle] = boxes('.hw-switch');
  return {
    fields: heights('.hw-input'), select: heights('.hw-select')[0], buttons: heights('.hw-button'), switch: [round(toggle!.width), round(toggle!.height)],
    text: [...root.querySelectorAll('.hw-input, .hw-textarea, .hw-select')].map((node) => parseFloat(getComputedStyle(node).fontSize)),
  };
});
const cell = (page: Page, adapter: Adapter, part: string) => page.locator(`[data-adapter="${adapter}"] [data-part="${part}"] td`).first().evaluate((node) => parseFloat(getComputedStyle(node).paddingBlockStart));

for (const touch of [false, true]) {
  test.describe(touch ? 'with a finger' : 'with a mouse', () => {
    test.use({ hasTouch: touch });
    for (const adapter of ADAPTERS) {
      test(`[density] ${adapter}: "auto" has the sizes for phones ${touch ? 'at every width' : 'below 640px, and those of "comfortable" from there'}`, async ({ page }) => {
        await openCase(page, 'density', { adapters: [adapter], density: 'auto' });
        for (const width of [320, 639, 640, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'the finger that the test emulates').toBe(touch);
          expect(await measured(page, adapter), `${width}px`).toEqual(touch || width < 640 ? phone : wide);
        }
      });

      test(`[density-inner] ${adapter}: a part of an automatic page keeps the density it has, on every screen`, async ({ page }) => {
        await openCase(page, 'density', { adapters: [adapter], density: 'auto' });
        for (const width of [320, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          for (const density of ['compact', 'comfortable', 'mobile'] as const) expect(await measured(page, adapter, density), `${density} at ${width}px`).toEqual(sizes(density));
        }
        // The rows of a table have a height of their own in the DGA theme; elsewhere the density sets the space of a cell.
        await wear(page, 'hawiyah', 'auto');
        for (const [part, density] of [['page', 'comfortable'], ['compact', 'compact']] as const) expect(await cell(page, adapter, part), part).toBe(px(densities[density].density['cell-padding']));
      });
    }
  });
}

test('[density-same] a page without the attribute, or with another value, has the same sizes on every screen', async ({ page }) => {
  await openCase(page, 'density', { adapters: ['vanilla'] });
  for (const [density, width] of [['comfortable', 320], ['comfortable', 1280], ['compact', 320], ['mobile', 1280], [undefined, 320]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator('section[data-adapter]').evaluate((node, value) => { if (value) node.setAttribute('data-hw-density', value); else node.removeAttribute('data-hw-density'); }, density);
    expect(await measured(page, 'vanilla'), `${density} at ${width}px`).toEqual(sizes(density ?? 'comfortable'));
  }
});

test('[density-change] the sizes change with the window and with the pointer, while the page is open', async ({ page, browserName }) => {
  await openCase(page, 'density', { adapters: ['vanilla'], density: 'auto', viewport: { width: 1280, height: 900 } });
  expect(await measured(page, 'vanilla')).toEqual(wide);
  await page.setViewportSize({ width: 500, height: 900 });
  expect(await measured(page, 'vanilla')).toEqual(phone);
  await page.setViewportSize({ width: 1280, height: 900 });
  expect(await measured(page, 'vanilla')).toEqual(wide);
  // Only Chromium lets a test change the pointer of an open page.
  if (browserName !== 'chromium') return;
  const session = await page.context().newCDPSession(page);
  for (const [enabled, expected] of [[true, phone], [false, wide]] as const) {
    await session.send('Emulation.setTouchEmulationEnabled', { enabled });
    await expect.poll(() => measured(page, 'vanilla'), enabled ? 'a finger' : 'a mouse again').toEqual(expected);
  }
});

test('[density-script] the attribute on the root element needs no script: a page of a server has the sizes at once', async ({ page, browser }) => {
  await openCase(page, 'density', { density: 'auto' });
  const markup = (await page.locator('#fixture').innerHTML()).replaceAll('data-hw-density="auto"', ''), styles = new URL('../../packages/styles/dist/', import.meta.url);
  const server = await serve((path) => {
    if (path === '/') return `<!doctype html><html lang="en" data-hw-density="auto"><head><meta charset="utf-8"><title>Density</title><link rel="stylesheet" href="/styles.css"></head><body>${markup}</body></html>`;
    const file = new URL(path.slice(1), styles);
    return existsSync(file) ? readFileSync(file) : undefined;
  });
  try {
    for (const [width, expected] of [[320, phone], [1280, wide]] as const) {
      const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height: 900 } }), plain = await context.newPage();
      await plain.goto(server.address);
      for (const adapter of ADAPTERS) expect(await measured(plain, adapter), `${adapter} at ${width}px`).toEqual(expected);
      await context.close();
    }
  } finally { await server.close(); }
});

// The page of LOOK-02 has every field of the package, that of field-size those that have other fields inside, in each size.
for (const id of ['LOOK-02', 'field-size']) test(`[density-fields] every field on a phone is at least 44px high and has a text of at least 16px (${id})`, async ({ page }) => {
  await openCase(page, id, { density: 'auto', viewport: { width: 320, height: 900 } });
  const found = await page.locator('#fixture').evaluate((root) => [...root.querySelectorAll<HTMLElement>('input:not([type="checkbox"], [type="radio"], [type="hidden"], [type="file"]), textarea, select')].filter((node) => node.checkVisibility()).map((node) => ({
    // The frame of a tag field is the field, its input is one of the things inside.
    field: `${node.closest('[data-adapter]')!.getAttribute('data-adapter')} ${node.closest('[data-look]')?.getAttribute('data-look') ?? node.id}`, height: Math.round((node.closest('.hw-tag-input') ?? node).getBoundingClientRect().height), text: parseFloat(getComputedStyle(node).fontSize),
  })));
  expect(found.length).toBeGreaterThan(50);
  expect(found.filter(({ height, text }) => height < 44 || text < 16)).toEqual([]);
});
