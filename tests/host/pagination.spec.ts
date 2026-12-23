import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

// The vanilla markup keeps its pages in a container of its own, which takes no space. The comparison looks past it. The first
// number of a field is an attribute in two adapters and a property in the others.
qualityCases('pagination', { ignoreAttributes: ['value'], prepare: async (page, adapter) => { if (adapter === 'vanilla') await section(page, adapter).locator('.hw-pagination-items').evaluateAll((nodes) => { for (const node of nodes as HTMLElement[]) { node.removeAttribute('class'); node.style.display = 'contents'; } }); } });

const row = (page: Page, adapter: Adapter, id: string) => section(page, adapter).locator(`[data-pages="${id}"] .hw-pagination`);
/** What shows of a row, in its order. */
const shown = (page: Page, adapter: Adapter, id: string) => row(page, adapter, id).evaluate((nav) => [...nav.querySelectorAll<HTMLElement>('.hw-pagination-arrow, .hw-pagination-status, :not(.hw-pagination-menu) > .hw-pagination-item, .hw-pagination-gap-trigger, .hw-pagination-ellipsis')].filter((part) => part.checkVisibility()).map((part) => (part.matches('.hw-pagination-arrow') ? (part.hasAttribute('data-hw-next') ? '>' : '<') : part.textContent!.trim())).join(' '));
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const middle = ({ left, right }: { left: number; right: number }) => (left + right) / 2;
/** Opens the gaps of some rows one after the other and says where each menu shows. A gap that the status replaces is left out. */
const menus = (page: Page, adapter: Adapter, ids: string[]) => section(page, adapter).evaluate(async (host, rows) => {
  const place = (element: Element) => { const { left, right, top, bottom } = element.getBoundingClientRect(); return { left, right, top, bottom }; }, found = [];
  for (const id of rows) for (const [index, gap] of host.querySelectorAll<HTMLDetailsElement>(`[data-pages="${id}"] details`).entries()) {
    if (!gap.checkVisibility()) continue;
    const toggle = async () => { const told = new Promise((done) => { gap.addEventListener('toggle', done, { once: true }); }); gap.open = !gap.open; await told; }; await toggle();
    const menu = gap.querySelector<HTMLElement>('.hw-pagination-menu')!; found.push({ at: `${id} ${index}`, menu: place(menu), dots: place(gap.querySelector('summary')!), row: place(gap.closest('nav')!), side: menu.dataset.side }); await toggle();
  }
  return found;
}, ids);

for (const adapter of ADAPTERS) {
  test(`pagination ${adapter} [pagination-compact] below 640 px the status stands in place of the numbers, and in the short form at every width`, async ({ page }) => {
    await openCase(page, 'pagination', { adapters: [adapter], viewport: { width: 1280, height: 900 } });
    const numbers = '< 1 … 10 11 12 … 20 >', nav = row(page, adapter, 'links');
    for (const [width, expected] of [[1280, numbers], [640, numbers], [639, '< Page 11 of 20 >'], [320, '< Page 11 of 20 >']] as const) {
      await page.setViewportSize({ width, height: 900 }); expect(await shown(page, adapter, 'links'), `${width} px`).toBe(expected); expect(await shown(page, adapter, 'compact'), `${width} px`).toBe('< Page 3 of 12 >'); expect(await overflow(page), `${width} px`).toBeLessThanOrEqual(0);
    }
    await expect(nav.getByRole('link')).toHaveCount(2); await expect(nav.getByRole('group')).toHaveCount(0);
    const place = await box(nav), arrows = await Promise.all(['previous', 'next'].map((side) => box(nav.locator(`[data-hw-${side}]`)))), text = await box(nav.locator('.hw-pagination-status'));
    for (const { width, height } of arrows) expect([width, height]).toEqual([44, 44]); expect([arrows[0]!.left - place.left, place.right - arrows[1]!.right]).toEqual([0, 0]); expect(arrows[0]!.top).toBe(arrows[1]!.top); expect(Math.abs(middle(text) - middle(place))).toBeLessThanOrEqual(1);
    await page.addStyleTag({ content: ':root { font-size: 200%; }' }); for (const width of [1280, 640, 320]) { await page.setViewportSize({ width, height: 900 }); expect(await overflow(page), `${width} px, text 200%`).toBeLessThanOrEqual(0); }
  });

  test(`pagination ${adapter} [pagination-links] a router shows the page in place: the focus stays on the arrow, also where it leads nowhere`, async ({ page }) => {
    await openCase(page, 'pagination', { adapters: [adapter], viewport: { width: 1280, height: 900 } });
    const nav = row(page, adapter, 'links'), next = nav.getByRole('link', { name: 'Next page' }), current = nav.locator('[aria-current="page"]'); await next.focus();
    for (let number = 12; number <= 20; number++) { await page.keyboard.press('Enter'); await expect(current).toHaveText(String(number)); await expect(next).toBeFocused(); }
    await expect(next).not.toHaveAttribute('href'); await expect(next).toHaveAttribute('aria-disabled', 'true'); await page.keyboard.press('Enter'); await next.click({ force: true }); await expect(current).toHaveText('20'); expect(new URL(page.url()).hash).toBe('#links-20');
    await page.goBack(); await expect(current).toHaveText('19'); await expect(next).toHaveAttribute('href', '#links-20'); await expect(next).toHaveAttribute('rel', 'next');
  });

  test(`pagination ${adapter} [pagination-links] a page chosen in a gap closes it and has the focus, and "Go" follows the number in the field`, async ({ page }) => {
    await openCase(page, 'pagination', { adapters: [adapter], viewport: { width: 1280, height: 900 } });
    const nav = row(page, adapter, 'links'); await nav.locator('summary').first().press('Enter'); const link = nav.getByRole('link', { name: 'Page 4', exact: true }); await expect(link).toHaveAttribute('href', '#links-4'); await link.press('Enter');
    await expect(nav.locator('[aria-current="page"]')).toHaveText('4'); await expect(nav.locator('[aria-current="page"]')).toBeFocused(); await expect(nav.locator('details[open]')).toHaveCount(0);
    const long = row(page, adapter, 'long'); await long.locator('summary').first().click(); const field = long.getByLabel('Page number').first(), go = long.getByRole('link', { name: 'Go' });
    await field.fill('7000'); await expect(go).not.toHaveAttribute('href'); await field.press('Enter'); await expect(field).toHaveAttribute('aria-invalid', 'true'); await expect(long.locator('[aria-current="page"]')).toHaveText('5000');
    await field.fill('150'); await expect(go).toHaveAttribute('href', '#long-150'); await field.press('Enter'); await expect(long.locator('[aria-current="page"]')).toHaveText('150'); await expect(long.locator('[aria-current="page"]')).toBeFocused(); expect(new URL(page.url()).hash).toBe('#long-150');
  });

  test(`pagination ${adapter} [pagination-arrow-text] the words stand beside their arrow, and on a narrow page only a screen reader gets them`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'pagination', { adapters: [adapter], lang, viewport: { width: 1280, height: 900 } }); const nav = row(page, adapter, 'words'), names = lang === 'en' ? ['Previous page', 'Next page'] : ['الصفحة السابقة', 'الصفحة التالية'];
      const space = async (name: string) => { const button = nav.getByRole('button', { name, exact: true }), around = await box(button), text = await box(button.locator('.hw-pagination-arrow-label')), [start, end] = lang === 'en' ? [text.left - around.left, around.right - text.right] : [around.right - text.right, text.left - around.left]; return { start, end, width: text.width }; };
      const [previous, next] = [await space(names[0]!), await space(names[1]!)]; for (const { width } of [previous, next]) expect(width).toBeGreaterThan(40); expect(previous.start - previous.end, lang).toBeGreaterThan(17); expect(next.end - next.start, lang).toBeGreaterThan(17);
      await page.setViewportSize({ width: 639, height: 900 }); for (const name of names) expect((await space(name)).width).toBe(1); expect((await box(nav.getByRole('button', { name: names[0]!, exact: true }))).width).toBe(40);
      await page.setViewportSize({ width: 320, height: 900 }); const words = await row(page, adapter, 'compact').locator('.hw-pagination-arrow-label').evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width)); for (const width of words) expect(width).toBeGreaterThan(20); expect(await overflow(page)).toBeLessThanOrEqual(0);
    }
  });

  test(`pagination ${adapter} [look-n17] each menu opens at its own dots, on a phone in the middle of the row, and above them at the end of the window`, async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) for (const theme of ['dga', 'hawiyah']) {
      await openCase(page, 'pagination', { adapters: [adapter], dir, viewport: { width: 1280, height: 900 } }); await page.evaluate((name) => { document.documentElement.dataset.hwTheme = name; }, theme);
      for (const width of [1280, 640, 577, 576, 320]) {
        await page.setViewportSize({ width, height: 900 }); const found = await menus(page, adapter, ['words', 'long']); expect(found).toHaveLength(4);
        for (const { menu, dots, row, side, at } of found) { const where = `${dir} ${theme} ${width} px, ${at}`; expect(Math.abs(middle(menu) - middle(width > 576 ? dots : row)), where).toBeLessThanOrEqual(1); expect(menu.left, where).toBeGreaterThanOrEqual(0); expect(menu.right, where).toBeLessThanOrEqual(width); expect([side, Math.round(menu.top - (width > 576 ? dots : row).bottom)], where).toEqual(['bottom', 4]); }
      }
      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 400 }); await row(page, adapter, 'long').evaluate((nav) => nav.scrollIntoView({ block: 'end' })); const found = await menus(page, adapter, ['long']); expect(found).toHaveLength(2);
        for (const { menu, dots, row, side, at } of found) { const where = `${dir} ${theme} ${width} px, at the end, ${at}`; expect([side, Math.round((width > 576 ? dots : row).top - menu.bottom)], where).toEqual(['top', 4]); expect(menu.top, where).toBeGreaterThanOrEqual(0); }
      }
    }
  });
}

test('pagination [look-n17] with text of twice the size, and in a narrow card at the edge of the window, the menu stays inside the window', async ({ page }) => {
  for (const theme of ['dga', 'hawiyah']) for (const dir of ['ltr', 'rtl'] as const) for (const narrow of [false, true]) {
    await openCase(page, 'pagination', { adapters: ['react'], dir, viewport: { width: 1280, height: 900 } }); await page.evaluate((name) => { document.documentElement.dataset.hwTheme = name; }, theme);
    await page.addStyleTag({ content: narrow ? '#fixture { padding: 0; } [data-pages="long"] { inline-size: 200px; }' : ':root { font-size: 200%; }' });
    for (const width of narrow ? [1280] : [1280, 768, 577, 400, 320]) {
      await page.setViewportSize({ width, height: 900 }); const found = await menus(page, 'react', narrow ? ['long'] : ['links', 'words', 'long']); expect(found.length).toBeGreaterThanOrEqual(2);
      for (const { menu, at } of found) { const where = `${theme} ${dir} ${width} px, ${at}${narrow ? ', narrow' : ''}`; expect.soft(menu.left, where).toBeGreaterThanOrEqual(0); expect.soft(menu.right, where).toBeLessThanOrEqual(width); }
    }
  }
});

test('pagination [pagination-links] without scripts every page can be reached', async ({ page, browser }) => {
  await openCase(page, 'pagination', { adapters: ['react'], viewport: { width: 1280, height: 900 } });
  const served = await page.evaluate(() => `<style>${[...document.styleSheets].flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText)).join('\n')}</style><main>${document.querySelector('[data-pages="links"]')!.outerHTML}</main>`);
  const context = await browser.newContext({ javaScriptEnabled: false }), still = await context.newPage(); await still.setViewportSize({ width: 1280, height: 900 }); await still.setContent(served);
  await still.locator('summary').first().click(); for (const name of ['Page 4', 'Page 12', 'Page 20']) { await expect(still.getByRole('link', { name, exact: true })).toBeVisible(); await expect(still.getByRole('link', { name, exact: true })).toHaveAttribute('href', `#links-${name.slice(5)}`); } await context.close();
});
