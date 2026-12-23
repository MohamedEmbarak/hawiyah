import { expect, test, type Page } from '@playwright/test';
import { wear } from './look';
import { ADAPTERS, openCase, section, type Adapter } from './support';

/** The page as wide as the window, as an application shows it. */
async function openPage(page: Page, options: Parameters<typeof openCase>[2] = {}): Promise<void> {
  await openCase(page, 'portal-layout', options);
  await page.locator('#fixture').evaluate((node) => { node.style.padding = '0'; });
}

const PARTS = {
  stamp: '.hw-site-verification summary',
  brand: '.hw-portal-brand',
  secondary: '.hw-secondary-nav li:first-child a > span',
  content: '.hw-portal-layout-main > .hw-page-header, .hw-portal-layout-main > hw-page-header',
  footer: '.hw-portal-footer-main',
} as const;

/** How far each part starts from the edge of the page, and how far those that fill a row end from the other one. */
function edges(page: Page, adapter: Adapter): Promise<{ width: number; start: Record<keyof typeof PARTS, number>; end: Record<'stamp' | 'content' | 'footer', number> }> {
  return section(page, adapter).evaluate((root, parts) => {
    const area = root.getBoundingClientRect(), rtl = getComputedStyle(root).direction === 'rtl', round = (value: number) => Math.round(value);
    const measure = (selector: string) => {
      const box = root.querySelector(selector)!.getBoundingClientRect();
      const left = box.left - area.left, right = area.right - box.right;
      return rtl ? { start: round(right), end: round(left) } : { start: round(left), end: round(right) };
    };
    const all = Object.fromEntries(Object.entries(parts).map(([name, selector]) => [name, measure(selector)]));
    return {
      width: Math.round(area.width),
      start: Object.fromEntries(Object.entries(all).map(([name, { start }]) => [name, start])),
      end: Object.fromEntries((['stamp', 'content', 'footer'] as const).map((name) => [name, all[name]!.end])),
    } as never;
  }, PARTS);
}

for (const lang of ['en', 'ar'] as const)
  test(`portal-layout: every part of the page starts and ends at one edge (${lang})`, async ({ page }) => {
    await openPage(page, { lang });
    for (const [theme, wide, narrow, content] of [['dga', 32, 16, 1280], ['hawiyah', 24, 16, 1248]] as const) {
      await wear(page, theme);
      for (const width of [320, 390, 599, 600, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const gutter = width < 600 ? narrow : wide;
        for (const adapter of ADAPTERS) {
          const { start, end, width: own } = await edges(page, adapter);
          // The header reaches over the whole window. The others keep to the width of the content, in its middle.
          const middle = Math.max(gutter, Math.round((own - content) / 2)), name = `${adapter}, ${theme}, ${width}px`;
          expect.soft(start, name).toEqual({ stamp: middle, brand: gutter, secondary: middle, content: middle, footer: middle });
          expect.soft(end, name).toEqual({ stamp: middle, content: middle, footer: middle });
        }
      }
    }
  });

test('portal-layout: --hw-portal-gutter of the application moves every part', async ({ page }) => {
  await openPage(page, { viewport: { width: 390, height: 900 } });
  await page.locator('#fixture').evaluate((node) => node.style.setProperty('--hw-portal-gutter', '40px'));
  for (const width of [390, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    for (const adapter of ADAPTERS) expect.soft((await edges(page, adapter)).start, `${adapter}, ${width}px`).toEqual({ stamp: 40, brand: 40, secondary: 40, content: 40, footer: 40 });
  }
});
