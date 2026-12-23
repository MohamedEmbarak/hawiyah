import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

qualityCases('breadcrumb');

const trail = (page: Page, adapter: Adapter, id: string) => section(page, adapter).locator(`[data-trail="${id}"] .hw-breadcrumb`);
/** The words that show of every trail, in their order. */
const shown = (page: Page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-trail]')].map((place) => [
  (place as HTMLElement).dataset.trail, [...place.querySelectorAll<HTMLElement>('.hw-breadcrumb-back, li > *')].filter((part) => part.checkVisibility()).map((part) => part.textContent!.trim()),
])));
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const long = ['Home', 'Services', 'Commercial licences', 'Branch in Riyadh', 'Closed requests', 'Archive', 'Renewal of a licence'], short = ['Home', '…', 'Renewal of a licence'], medium = ['Home', 'Services', 'Commercial licences', 'Branch in Riyadh', 'Renewal of a licence'];
const wide = { short: ['Home', 'Services', 'Renewal of a licence'], medium, long: short, colour: short, inverse: short, top: ['Archive', 'Renewal of a licence'] };
const phone = { short: ['Back to Services'], medium: ['Back to Branch in Riyadh'], long: ['Back to Branch in Riyadh'], colour: ['Back to Branch in Riyadh'], inverse: ['Back to Branch in Riyadh'], top: ['Archive', 'Renewal of a licence'] };

for (const adapter of ADAPTERS) {
  test(`breadcrumb ${adapter} [breadcrumb-truncation] [breadcrumb-back-link] each width shows one version of the trail, and nothing runs out of the page`, async ({ page }) => {
    await openCase(page, 'breadcrumb', { adapters: [adapter], viewport: { width: 1280, height: 900 } });
    for (const [width, expected] of [[1280, wide], [1024, wide], [1023, { ...wide, medium: short }], [768, { ...wide, medium: short }], [767, phone], [320, phone]] as const) {
      await page.setViewportSize({ width, height: 900 }); expect(await shown(page), `${width} px`).toEqual(expected); expect(await overflow(page), `${width} px`).toBeLessThanOrEqual(0);
    }
    await page.addStyleTag({ content: ':root { font-size: 200%; }' }); for (const width of [1280, 768, 320]) { await page.setViewportSize({ width, height: 900 }); expect(await overflow(page), `${width} px, text 200%`).toBeLessThanOrEqual(0); }
  });

  test(`breadcrumb ${adapter} [breadcrumb-back-link] on a phone the landmark holds one link of 44 px to the page above, and its arrow points back`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'breadcrumb', { adapters: [adapter], lang, viewport: { width: 390, height: 900 } });
      const nav = page.getByRole('navigation', { name: lang === 'en' ? 'Request path' : 'مسار الطلب' }), link = nav.getByRole('link'); await expect(link).toHaveCount(1); await expect(link).toHaveAccessibleName(lang === 'en' ? 'Back to Branch in Riyadh' : 'العودة إلى فرع الرياض'); await expect(link).toHaveAttribute('href', '#branch'); await expect(nav.getByRole('listitem')).toHaveCount(0); await expect(nav.getByRole('button')).toHaveCount(0);
      const { left, right, height } = await box(link), icon = await box(link.locator('.hw-icon')); expect(height).toBe(44); expect(lang === 'ar' ? right - icon.right : icon.left - left).toBeLessThanOrEqual(1); expect([icon.width, icon.height]).toEqual([14, 14]); expect((await computed(link.locator('.hw-icon'), ['transform'])).transform).toBe(lang === 'ar' ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none');
      await page.setViewportSize({ width: 768, height: 900 }); await expect(nav.getByRole('link', { name: lang === 'en' ? 'Back to' : 'العودة إلى' })).toHaveCount(0); await expect(nav.getByRole('listitem')).toHaveCount(3);
    }
  });

  test(`breadcrumb ${adapter} [breadcrumb-truncation] the button shows the hidden pages and hands the focus to the first of them`, async ({ page }) => {
    await openCase(page, 'breadcrumb', { adapters: [adapter], viewport: { width: 1280, height: 900 } });
    const nav = trail(page, adapter, 'long'), more = nav.getByRole('button', { name: 'Show every page of the path' }); await expect(more).toHaveAttribute('aria-expanded', 'false'); const before = await box(more); expect([before.width >= 24, before.height >= 24]).toEqual([true, true]);
    await more.press('Enter'); await expect(nav.getByRole('link', { name: 'Services' })).toBeFocused(); expect((await shown(page)).long).toEqual(long); await expect(nav.getByRole('button')).toHaveCount(0); await expect(nav.locator('[aria-current="page"]')).toHaveText('Renewal of a licence'); await expect(nav.getByRole('link', { name: 'Closed requests' })).toHaveAttribute('aria-disabled', 'true');
    await page.setViewportSize({ width: 800, height: 900 }); expect((await shown(page)).long).toEqual(long); await page.setViewportSize({ width: 390, height: 900 }); expect((await shown(page)).long).toEqual(phone.long);
  });

  test(`breadcrumb ${adapter} [breadcrumb-on-color] a link is underlined at rest and its line grows under the pointer; elsewhere it has a line only there`, async ({ page }) => {
    await openCase(page, 'breadcrumb', { adapters: [adapter], viewport: { width: 1280, height: 900 } });
    const look = async (id: string) => { const link = trail(page, adapter, id).getByRole('link', { name: 'Home' }), read = () => computed(link, ['color', 'text-decoration-line', 'text-decoration-color', 'text-decoration-thickness']); await page.mouse.move(0, 0); const rest = await read(); await link.hover(); return { rest, hover: await read() }; };
    for (const id of ['colour', 'inverse']) { const { rest, hover } = await look(id); expect(rest, id).toEqual({ color: 'rgb(255, 255, 255)', 'text-decoration-line': 'underline', 'text-decoration-color': 'rgb(255, 255, 255)', 'text-decoration-thickness': '1px' }); expect(hover, id).toEqual({ ...rest, 'text-decoration-thickness': '2px' }); }
    const { rest, hover } = await look('short'); expect(rest['text-decoration-color']).toBe('rgba(0, 0, 0, 0)'); expect(hover['text-decoration-color']).not.toBe('rgba(0, 0, 0, 0)'); expect(hover['text-decoration-thickness']).toBe('1px');
    // A page that is off: 60 % of the colour of the surface, and the usual grey elsewhere.
    for (const id of ['colour', 'long']) await trail(page, adapter, id).getByRole('button').click(); const off = (id: string) => computed(trail(page, adapter, id).locator('[aria-disabled="true"]'), ['color']);
    expect((await off('colour')).color).toMatch(/^color\(srgb 1 1 1 \/ 0\.6\)$|^rgba\(255, 255, 255, 0\.6\)$/); const grey = await section(page, adapter).evaluate((node) => { const probe = document.createElement('i'); probe.style.color = 'var(--hw-color-on-disabled)'; node.append(probe); const { color } = getComputedStyle(probe); probe.remove(); return color; }); expect((await off('long')).color).toBe(grey);
  });
}

test('breadcrumb [breadcrumb-on-color] forced colours give every link LinkText, on a coloured surface too', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours'); await page.emulateMedia({ forcedColors: 'active' }); await openCase(page, 'breadcrumb', { adapters: ['vanilla'], viewport: { width: 1280, height: 900 } });
  const system = await page.evaluate(() => { const probe = document.createElement('i'); probe.style.cssText = 'color: LinkText; forced-color-adjust: none'; document.body.append(probe); const { color } = getComputedStyle(probe); probe.remove(); return color; });
  for (const id of ['long', 'colour', 'inverse']) expect((await computed(trail(page, 'vanilla', id).getByRole('link', { name: 'Home' }), ['color'])).color, id).toBe(system);
});

test('breadcrumb [breadcrumb-truncation] without scripts the whole trail shows, and a phone still has its way back', async ({ page, browser }) => {
  await openCase(page, 'breadcrumb', { adapters: ['react'], viewport: { width: 1280, height: 900 } });
  const served = await page.evaluate(() => { const place = document.querySelector('[data-trail="long"]')!.outerHTML; return `<style>${[...document.styleSheets].flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText)).join('\n')}</style><main>${place}</main>`; });
  const context = await browser.newContext({ javaScriptEnabled: false }), still = await context.newPage(); await still.setViewportSize({ width: 1280, height: 900 }); await still.setContent(served);
  const visible = async () => { const parts = still.locator('.hw-breadcrumb-back, li > *'), words: string[] = []; for (let index = 0; index < await parts.count(); index++) if (await parts.nth(index).isVisible()) words.push((await parts.nth(index).innerText()).trim()); return words; };
  expect(await visible()).toEqual(long); await still.setViewportSize({ width: 390, height: 900 }); expect(await visible()).toEqual(phone.long); await context.close();
});
