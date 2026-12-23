import { expect, test, type Locator, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, middleRow, openCase, section, type Adapter } from './support';

qualityCases('tabs');
qualityCases('tabs-vertical');

const parts = (page: Page, adapter: Adapter) => {
  const root = section(page, adapter).locator('.hw-tabs');
  return { root, bar: root.locator('.hw-tab-bar'), list: root.getByRole('tablist'), tabs: root.getByRole('tab'), panel: root.getByRole('tabpanel'), more: root.locator('.hw-tab-overflow-trigger'), entries: root.locator('.hw-tab-overflow-item') };
};
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const enlarge = (page: Page, size: string) => page.addStyleTag({ content: `:root { font-size: ${size}; }` });
/** A colour of the theme, as middleRow writes it. */
const colour = (root: Locator, name: string) => root.evaluate((node, variable) => {
  const probe = document.createElement('i'); probe.style.color = `var(--hw-color-${variable})`; node.append(probe);
  const channels = getComputedStyle(probe).color.match(/\d+/g)!; probe.remove(); return `${channels.slice(0, 3).join(',')},255`;
}, name);
/** The boxes of what a tab shows, seen from its inline start: icon, then text. */
const inside = (page: Page, adapter: Adapter, index: number) => parts(page, adapter).tabs.nth(index).evaluate((tab) => {
  const outer = tab.getBoundingClientRect(), rtl = getComputedStyle(tab).direction === 'rtl', icon = tab.querySelector('.hw-icon')?.getBoundingClientRect(), range = document.createRange();
  range.selectNodeContents(tab.querySelector('.hw-tab-label') ?? tab); const text = range.getBoundingClientRect(), from = (rect: DOMRect) => Math.round((rtl ? outer.right - rect.right : rect.left - outer.left) * 10) / 10;
  return { icon: icon && { start: from(icon), width: icon.width, height: icon.height }, text: { start: from(text), middle: text.top + text.height / 2 } };
});
/** Where the pixels of a colour lie at the inline end of an element, on the height of `at`: 0 is the last one inside it, 1 the one before. One
 * pixel of the picture is one of the page, also where the screen has more. */
const edge = async (page: Page, element: { left: number; right: number }, at: { top: number; bottom: number }, rtl: boolean, wanted: string) => {
  const row = await middleRow(page, await page.screenshot({ clip: { x: rtl ? Math.round(element.left) - 3 : Math.round(element.right) - 6, y: Math.round((at.top + at.bottom) / 2) - 2, width: 9, height: 4 }, scale: 'css' }));
  return (rtl ? row : row.reverse()).flatMap((pixel, index) => pixel === wanted ? [index - 3] : []);
};

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) {
    test(`tabs-vertical ${adapter} [tabs-vertical-layout] the panel stands beside the column from 640 px and under it below that (${lang})`, async ({ page }) => {
      await openCase(page, 'tabs-vertical', { adapters: [adapter], lang, viewport: { width: 1280, height: 900 } });
      const { root } = parts(page, adapter), rtl = lang === 'ar';
      for (const size of ['100%', '200%']) {
        await enlarge(page, size);
        for (const width of [1280, 768, 640, 639, 320]) {
          await page.setViewportSize({ width, height: 900 });
          const at = `${width} px, text ${size}`, { whole, column, content, gap, labels } = await root.evaluate((node) => {
            const place = (element: Element) => { const { left, right, top, bottom, width, height } = element.getBoundingClientRect(); return { left, right, top, bottom, width, height }; };
            const tabs = [...node.querySelectorAll('[role=tab]')].map((tab) => { const outer = place(tab), first = tab.querySelector('.hw-icon'), range = document.createRange(); range.selectNodeContents(tab); const inner = (first ?? range).getBoundingClientRect(); return { ...outer, start: Math.round(getComputedStyle(tab).direction === 'rtl' ? outer.right - inner.right : inner.left - outer.left) }; });
            return { whole: place(node), column: place(node.querySelector('[role=tablist]')!), content: place(node.querySelector('[role=tabpanel]:not([hidden])')!), gap: Number.parseFloat(getComputedStyle(node).columnGap), labels: tabs };
          });
          expect(await overflow(page), at).toBeLessThanOrEqual(0);
          if (width >= 640) {
            expect(rtl ? column.right : column.left, at).toBeCloseTo(rtl ? whole.right : whole.left, 1); expect(rtl ? content.left : content.right, at).toBeCloseTo(rtl ? whole.left : whole.right, 1);
            expect(rtl ? column.left - content.right : content.left - column.right, at).toBeCloseTo(gap, 0); for (const top of [content.top, column.top]) expect(top, at).toBeCloseTo(whole.top, 1);
            expect(gap, at).toBeGreaterThanOrEqual(24); expect(content.width, `${at}: the panel keeps its room`).toBeGreaterThanOrEqual(whole.width / 2 - gap - 1);
          } else { expect(content.top, at).toBeGreaterThanOrEqual(column.bottom); for (const wide of [column.width, content.width]) expect(wide, at).toBeCloseTo(whole.width, 1); }
          // Every tab is as wide as the column, a full target, and its label begins at the inline start.
          expect(labels).toHaveLength(5);
          for (const [index, tab] of labels.entries()) {
            expect(tab.left, `${at}, tab ${index}`).toBeCloseTo(column.left, 1); expect(tab.right, `${at}, tab ${index}`).toBeCloseTo(column.right, 1); expect(tab.height, `${at}, tab ${index}`).toBeGreaterThanOrEqual(44); expect(tab.width, `${at}, tab ${index}`).toBeGreaterThanOrEqual(120);
            expect(tab.start, `${at}, tab ${index}`).toBe(16);
          }
        }
      }
    });

    test(`tabs-vertical ${adapter} [tabs-vertical-layout] the marker of the selected tab lies on the rail at the inline end (${lang})`, async ({ page }) => {
      await openCase(page, 'tabs-vertical', { adapters: [adapter], lang, viewport: { width: 768, height: 900 } });
      const { root, list, tabs, panel } = parts(page, adapter), rtl = lang === 'ar', column = await box(list);
      const line = async (tab: number, name: string) => edge(page, column, await box(tabs.nth(tab)), rtl, await colour(root, name));
      // Three pixels at the edge, which the browser may round to a neighbour; the marker covers the rail there.
      const rail = await line(1, 'border'); expect(rail).toHaveLength(3); expect(Math.abs(rail[0]!)).toBeLessThanOrEqual(1); expect(await line(0, 'primary-text')).toEqual(rail); expect(await line(0, 'border')).toEqual([]); expect(await line(1, 'primary-text')).toEqual([]);
      // The first line of the panel stands beside the first label.
      const first = await panel.locator('p').evaluate((node) => { const range = document.createRange(); range.selectNodeContents(node); const { top, height } = range.getClientRects()[0]!; return top + height / 2; });
      expect(Math.abs(first - (await inside(page, adapter, 0)).text.middle)).toBeLessThanOrEqual(1.5);
      await tabs.nth(0).press('ArrowDown'); await expect(tabs.nth(1)).toBeFocused(); await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true'); await expect(panel).toHaveText(lang === 'en' ? /^Three documents/ : /^أُرفقت/);
    });

    test(`tabs ${adapter} [tabs-icon] a small icon stands 8 px before the label, in the row and in the menu (${lang})`, async ({ page }) => {
      await openCase(page, 'tabs', { adapters: [adapter], lang, viewport: { width: 600, height: 700 } });
      const { root, more, entries } = parts(page, adapter), first = await inside(page, adapter, 0);
      expect(first.icon).toEqual({ start: 16, width: 14, height: 14 }); expect(first.text.start).toBeCloseTo(38, 0);
      const read = (nodes: Locator) => nodes.evaluateAll((found) => found.map((node) => { const icon = node.querySelector<HTMLElement>('.hw-icon'); return { text: node.textContent, icon: icon?.dataset.icon, width: icon?.getBoundingClientRect().width }; }));
      await more.click(); const inMenu = await read(entries);
      expect(inMenu).toEqual(await read(root.locator('.hw-tab[data-hw-overflow-hidden="true"]'))); expect(inMenu).toContainEqual(lang === 'en' ? { text: 'Establishment and its authorised representative', icon: 'building-03', width: 14 } : { text: 'السجل', icon: 'clock-01', width: 14 });
    });
  }

  test(`tabs ${adapter} [tabs-overflow] at every width a tab is either whole in the row or in the menu, and the first one is always in the row`, async ({ page }) => {
    await openCase(page, 'tabs', { adapters: [adapter] });
    const { root } = parts(page, adapter);
    for (const size of ['100%', '200%']) {
      await enlarge(page, size);
      for (const width of [1280, 1023, 900, 768, 480, 360, 320]) {
        await page.setViewportSize({ width, height: 900 });
        const read = () => root.evaluate((node) => {
          const bar = node.querySelector('.hw-tab-bar')!, list = bar.querySelector('.hw-tab-list')!, button = bar.querySelector<HTMLElement>('.hw-tabs-overflow')!, end = button.hidden ? bar.getBoundingClientRect().right : button.getBoundingClientRect().left;
          const row = [...list.querySelectorAll<HTMLElement>('[role=tab]')].filter((tab) => tab.checkVisibility({ visibilityProperty: true }));
          return { total: row.length + bar.querySelectorAll('.hw-tab-overflow-item').length, first: row[0]!.textContent, cut: row.filter((tab) => tab.getBoundingClientRect().right > end + 1 || tab.scrollWidth > tab.clientWidth + 1).map((tab) => tab.textContent), scrolls: list.scrollWidth > list.clientWidth && getComputedStyle(list).overflowX !== 'hidden', truncated: (bar as HTMLElement).dataset.truncated ?? 'no', menu: !button.hidden };
        });
        await expect.poll(async () => { const { total, cut, scrolls } = await read(); return { total, cut, scrolls }; }, { message: `${width} px, text ${size}` }).toEqual({ total: 5, cut: [], scrolls: false });
        const state = await read(); expect(state.first).toBe('Summary'); expect(state.truncated, `${width} px, text ${size}`).toBe(state.menu ? 'true' : 'no'); if (width <= 480) expect(state.menu).toBe(true);
        expect(await overflow(page), `${width} px, text ${size}`).toBeLessThanOrEqual(0);
      }
    }
  });
}

test('tabs-vertical vanilla [tabs-vertical-layout] HTML without the script has the same column and panel', async ({ page }) => {
  await openCase(page, 'tabs-vertical', { adapters: ['vanilla'], viewport: { width: 1024, height: 900 } });
  const { root, list, tabs, panel } = parts(page, 'vanilla'), read = async () => [await box(list), await box(tabs.nth(0)), await box(tabs.nth(2)), await box(panel)], enhanced = await read();
  await root.evaluate((node) => { const bar = node.querySelector('.hw-tab-bar')!; bar.replaceWith(bar.querySelector('.hw-tab-list')!); }); expect(await root.locator('.hw-tab-bar').count()).toBe(0); expect(await read()).toEqual(enhanced);
});
