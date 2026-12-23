import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, middleRow, openCase, section, type Adapter } from './support';

qualityCases('badge');

const look = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-look="${name}"] .hw-badge`);

for (const adapter of ADAPTERS) {
  test(`badge ${adapter} [bdg-size] the styles take the same place, and an icon changes no height`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'badge', { adapters: [adapter], lang });
      const sizes = async (name: string) => look(page, adapter, name).evaluateAll((nodes) => nodes.map((node) => { const { width, height } = node.getBoundingClientRect(); return [Math.round(width * 10) / 10, height]; }));
      const soft = await sizes('soft'); expect(new Set(soft.map(([, height]) => height))).toEqual(new Set([20]));
      for (const name of ['neutral', 'outline', 'inverted', 'ghost']) expect(await sizes(name), `${lang} ${name}`).toEqual(soft);
      expect((await sizes('icons')).map(([, height]) => height), lang).toEqual([20, 20]);
      const [icon, text] = await look(page, adapter, 'icons').first().evaluate((node) => { const range = document.createRange(); range.selectNodeContents([...node.childNodes].find((child) => child.nodeType === 3 && child.textContent!.trim())!); return [node.querySelector('.hw-icon')!, range].map((part) => { const { left, right, width } = part.getBoundingClientRect(); return { left, right, width }; }); });
      expect(icon!.width).toBe(16); expect(lang === 'en' ? text!.left - icon!.right : icon!.left - text!.right, `${lang}: from the text`).toBeCloseTo(4, 0);
    }
  });

  test(`badge ${adapter} [bdg-long] a long text wraps between its icons and stays inside a narrow place`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'badge', { adapters: [adapter], lang });
      const long = look(page, adapter, 'long'), { width, height } = await box(long);
      expect(width, lang).toBeLessThanOrEqual(180); expect(height, lang).toBeGreaterThan(36); expect(await long.evaluate((node) => node.scrollWidth <= node.clientWidth), lang).toBe(true);
      for (const icon of await long.locator('.hw-icon').all()) expect((await box(icon)).width, lang).toBe(16);
    }
  });

  test(`badge ${adapter} [bdg-forced] forced colours give every style an edge`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active' });
    await openCase(page, 'badge', { adapters: [adapter] });
    for (const name of ['soft', 'neutral', 'outline', 'inverted', 'ghost']) {
      const one = look(page, adapter, name).last(), { left, top, width, height } = await box(one);
      const row = await middleRow(page, await page.screenshot({ clip: { x: Math.floor(left) - 3, y: top + height / 2, width: Math.ceil(width) + 6, height: 1 } }));
      expect(new Set(row.slice(0, 6)).size, `${name}: an edge beside the page`).toBeGreaterThan(1); expect(await computed(one, ['border-top-style']), name).toEqual({ 'border-top-style': 'solid' });
    }
  });
}
