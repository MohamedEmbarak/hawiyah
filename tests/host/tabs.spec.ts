import { expect, test, type Locator, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, middleRow, openCase, section, type Adapter } from './support';

qualityCases('tabs');
qualityCases('tabs-vertical');
qualityCases('tabs-parts');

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
/** One row of tabs-parts and the boxes of its parts, seen from the inline start of the whole component. */
const rowOf = (page: Page, adapter: Adapter, id: string) => section(page, adapter).locator(`[data-row="${id}"]`).first();
const measure = (row: Locator) => row.evaluate((node) => {
  const root = node.querySelector<HTMLElement>('.hw-tabs')!, whole = root.getBoundingClientRect(), rtl = getComputedStyle(root).direction === 'rtl';
  const place = (element: Element | null) => { const { left, right, top, bottom, width, height } = element!.getBoundingClientRect(); return { start: rtl ? whole.right - right : left - whole.left, end: rtl ? whole.right - left : right - whole.left, top: top - whole.top, bottom: bottom - whole.top, width, height }; };
  const list = root.querySelector('.hw-tab-list')!, actions = root.querySelector('.hw-tab-actions');
  return { whole: place(root), list: place(list), bar: place(root.querySelector('.hw-tab-bar')), panel: place(root.querySelector('.hw-tab-panel:not([hidden])')), tabs: [...list.querySelectorAll('[role=tab]')].map(place), actions: actions?.childElementCount ? { ...place(actions), buttons: [...actions.querySelectorAll('button')].map(place) } : undefined, hidden: root.querySelectorAll('.hw-tab-overflow-item').length };
});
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
      for (const size of ['200%', '100%']) {
        await enlarge(page, size); const first = await panel.locator('p').evaluate((node) => { const range = document.createRange(); range.selectNodeContents(node); const { top, height } = range.getClientRects()[0]!; return top + height / 2; });
        expect(Math.abs(first - (await inside(page, adapter, 0)).text.middle), `text ${size}`).toBeLessThanOrEqual(1.5);
      }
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

  test(`tabs ${adapter} [tabs-overflow] a tab is either whole in the row or in the menu, and the first one is always in the row; above 991 px a long row scrolls`, async ({ page }) => {
    await openCase(page, 'tabs', { adapters: [adapter] });
    const { root } = parts(page, adapter);
    for (const size of ['100%', '200%']) {
      await enlarge(page, size);
      for (const width of [1280, 1023, 900, 768, 480, 360, 320]) {
        await page.setViewportSize({ width, height: 900 });
        const read = () => root.evaluate((node) => {
          const bar = node.querySelector('.hw-tab-bar')!, list = bar.querySelector('.hw-tab-list')!, button = bar.querySelector<HTMLElement>('.hw-tabs-overflow')!, end = button.hidden ? bar.getBoundingClientRect().right : button.getBoundingClientRect().left;
          const row = [...list.querySelectorAll<HTMLElement>('[role=tab]')].filter((tab) => tab.checkVisibility({ visibilityProperty: true }));
          return { width: bar.getBoundingClientRect().width, total: row.length + bar.querySelectorAll('.hw-tab-overflow-item').length, first: row[0]!.textContent, cut: row.filter((tab) => tab.getBoundingClientRect().right > end + 1 || tab.scrollWidth > tab.clientWidth + 1).map((tab) => tab.textContent), scrolls: list.scrollWidth > list.clientWidth && getComputedStyle(list).overflowX !== 'hidden', truncated: (bar as HTMLElement).dataset.truncated ?? 'no', menu: !button.hidden };
        });
        await expect.poll(async () => { const { width: room, total, cut, scrolls, menu } = await read(); return room > 991 && scrolls && !menu ? { total, cut: [], scrolls: false } : { total, cut, scrolls }; }, { message: `${width} px, text ${size}` }).toEqual({ total: 5, cut: [], scrolls: false });
        const state = await read(); expect(state.first).toBe('Summary'); expect(state.truncated, `${width} px, text ${size}`).toBe(state.menu ? 'true' : 'no'); if (width <= 480) expect(state.menu).toBe(true);
        expect(await overflow(page), `${width} px, text ${size}`).toBeLessThanOrEqual(0);
      }
    }
  });
}

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) {
    test(`tabs-parts ${adapter} [tabs-fill] the tabs stand in the center, at the end or over the whole width (${lang})`, async ({ page }) => {
      await openCase(page, 'tabs-parts', { adapters: [adapter], lang, viewport: { width: 900, height: 900 } });
      const center = await measure(rowOf(page, adapter, 'center')), end = await measure(rowOf(page, adapter, 'end')), fill = await measure(rowOf(page, adapter, 'fill'));
      for (const { whole, list, hidden } of [center, end, fill]) { expect(list.width).toBeCloseTo(whole.width, 1); expect(hidden).toBe(0); }
      expect(center.tabs[0]!.start).toBeGreaterThan(100); expect(center.tabs[0]!.start).toBeCloseTo(center.whole.width - center.tabs.at(-1)!.end, 0); expect(end.tabs.at(-1)!.end).toBeCloseTo(end.whole.width, 0); expect(end.tabs[0]!.start).toBeGreaterThan(200);
      expect(fill.tabs[0]!.start).toBeCloseTo(0, 0); expect(fill.tabs.at(-1)!.end).toBeCloseTo(fill.whole.width, 0); for (const [index, tab] of center.tabs.entries()) expect(end.tabs[index]!.width).toBeCloseTo(tab.width, 1);
      // Every tab takes the same share of what is free, so a longer label still has the wider tab.
      await rowOf(page, adapter, 'fill').evaluate((node) => { for (const tab of node.querySelectorAll<HTMLElement>('[role=tab]')) tab.style.flexGrow = '0'; });
      const own = (await measure(rowOf(page, adapter, 'fill'))).tabs, shares = fill.tabs.map((tab, index) => tab.width - own[index]!.width); expect(shares[0]).toBeGreaterThan(50); for (const share of shares) expect(share).toBeCloseTo(shares[0]!, 0);
    });

    test(`tabs-parts ${adapter} [tabs-scroll-reveal] a row that scrolls shows the chosen tab and a part of the next one, and the page stands still (${lang})`, async ({ page }) => {
      await openCase(page, 'tabs-parts', { adapters: [adapter], lang, viewport: { width: 500, height: 300 } });
      expect(await page.evaluate(() => scrollY)).toBe(0);
      const row = rowOf(page, adapter, 'months'), tabs = row.getByRole('tab'), seen = async (index: number) => { const { tabs: places, list } = await measure(row); return places[index]!.start >= list.start - 1 && places[index]!.end <= list.end + 1; };
      const { tabs: places, list } = await measure(row); expect(await seen(8)).toBe(true); expect(await seen(0)).toBe(false); expect(list.end - places[9]!.start).toBeGreaterThan(16);
      // The browser itself brings the focused tab into the window, WebKit a moment later.
      await tabs.nth(8).focus(); let top = 0; await expect.poll(async () => { const now = await page.evaluate(() => scrollY), still = now > 0 && now === top; top = now; return still; }).toBe(true);
      for (const [key, index] of [['End', 11], ['Home', 0], ['ArrowRight', lang === 'en' ? 1 : 11], ['ArrowLeft', 0]] as const) {
        await page.keyboard.press(key); await expect(tabs.nth(index)).toBeFocused(); await expect(tabs.nth(index)).toHaveAttribute('aria-selected', 'true'); await expect.poll(() => seen(index), { message: `${key} goes to tab ${index}` }).toBe(true);
      }
      expect(await page.evaluate(() => scrollY)).toBe(top);
    });

    test(`tabs-parts ${adapter} [tabs-bar-actions] actions stand at the end of the row over one rail, and under a column (${lang})`, async ({ page }) => {
      await openCase(page, 'tabs-parts', { adapters: [adapter], lang, viewport: { width: 900, height: 900 } });
      const row = rowOf(page, adapter, 'actions'), root = row.locator('.hw-tabs'), { whole, bar, tabs, actions, panel, hidden } = await measure(row);
      expect(hidden).toBe(0); expect(await row.getByRole('tablist').locator('.hw-tab-actions').count()).toBe(0); expect(actions!.end).toBeCloseTo(whole.width, 0); expect(actions!.start - bar.end).toBeGreaterThanOrEqual(11.5);
      expect((actions!.top + actions!.bottom) / 2).toBeCloseTo((tabs[0]!.top + tabs[0]!.bottom) / 2, 0); expect(panel.top).toBeGreaterThanOrEqual(bar.bottom); expect(panel.start).toBeCloseTo(0, 1); expect(panel.end).toBeCloseTo(whole.width, 1);
      // One rail from edge to edge, which the line of the chosen tab covers. Its corners are round.
      const { x, y } = (await root.boundingBox())!, clip = { x: Math.round(x), y: Math.round(y + bar.bottom) - 3, width: Math.round(whole.width), height: 3 }, pixels = await middleRow(page, await page.screenshot({ clip, scale: 'css' })), from = lang === 'en' ? pixels : pixels.reverse();
      const rail = await colour(root, 'border'), marker = await colour(root, 'primary-text'), at = (start: number, end: number) => new Set(from.slice(Math.ceil(start) + 2, Math.floor(end) - 2));
      expect([...at(tabs.at(-1)!.end, whole.width)]).toEqual([rail]); expect([...at(tabs[0]!.start + 17, tabs[0]!.end - 17)]).toEqual([marker]);
      const column = await measure(rowOf(page, adapter, 'column')); expect(column.actions!.top).toBeGreaterThanOrEqual(column.list.bottom); expect(column.actions!.start).toBeCloseTo(column.list.start, 0); expect(column.actions!.end).toBeLessThanOrEqual(column.panel.start); expect(column.panel.top).toBeCloseTo(0, 1);
    });
  }

  test(`tabs-parts ${adapter} [tabs-fill] stretched tabs leave the menu again as soon as they fit, at widths with fractions`, async ({ page }) => {
    await openCase(page, 'tabs-parts', { adapters: [adapter], viewport: { width: 900, height: 900 } });
    const row = rowOf(page, adapter, 'fill'), set = (width: string) => row.evaluate((node, value) => { (node as HTMLElement).style.inlineSize = value; }, width);
    // What the tabs need without being stretched: their widths in a row that is not, with the space between them.
    const natural = await row.evaluate((node) => { const list = node.querySelector<HTMLElement>('.hw-tab-list')!, tabs = [...list.querySelectorAll<HTMLElement>('[role=tab]')]; for (const tab of tabs) tab.style.flexGrow = '0'; const width = tabs.reduce((sum, tab) => sum + tab.getBoundingClientRect().width, 0) + Number.parseFloat(getComputedStyle(list).columnGap) * (tabs.length - 1); for (const tab of tabs) tab.style.flexGrow = ''; return width; });
    for (const extra of [-3, 0, 0.37, -40, 0.62, -120, 171.35, -3, 0.08]) {
      const width = natural + extra; await set(`${width}px`); await expect.poll(async () => (await measure(row)).hidden > 0, { message: `${width} px` }).toBe(extra < 0);
      const { tabs, whole } = await measure(row); if (extra >= 0) { expect(tabs.at(-1)!.end, `${width} px`).toBeCloseTo(whole.width, 0); expect(await row.locator('.hw-tab-list').evaluate((node) => node.scrollWidth - node.clientWidth), `${width} px`).toBeLessThanOrEqual(1); }
    }
  });

  test(`tabs-parts ${adapter} [tabs-bar-actions] Tab goes from the tabs to the menu, the actions and the panel, and the actions leave the row where it has no room for a first tab`, async ({ page }) => {
    await openCase(page, 'tabs-parts', { adapters: [adapter], viewport: { width: 480, height: 900 } });
    const row = rowOf(page, adapter, 'actions'), chosen = row.getByRole('tab').first(); await expect(row.locator('.hw-tab-overflow-trigger')).toBeVisible(); await chosen.focus();
    const stops: string[] = []; for (let step = 0; step < 4; step++) { await page.keyboard.press('Tab'); stops.push(await page.evaluate(() => { const { className, textContent } = document.activeElement as HTMLElement; return className === 'hw-button' ? textContent! : className; })); }
    expect(stops).toEqual(['hw-tab-overflow-trigger', 'Add document', 'Print', 'hw-tab-panel']);
    for (const size of ['100%', '200%']) {
      await enlarge(page, size);
      for (const width of [1280, 640, 360, 320]) {
        await page.setViewportSize({ width, height: 900 }); const at = `${width} px, text ${size}`; expect(await overflow(page), at).toBeLessThanOrEqual(0);
        const { whole, bar, actions, panel } = await measure(row), beside = width === 1280 || width === 640;
        for (const button of actions!.buttons) { expect(button.start, at).toBeGreaterThanOrEqual(beside ? bar.end : 0); expect(button.end, at).toBeLessThanOrEqual(whole.width + 1); expect(button.height, at).toBeGreaterThanOrEqual(24); }
        // From 40rem half of the row is for the tabs. Below that they have the whole of it when they would lose their first one.
        expect(bar.width, at).toBeGreaterThanOrEqual((beside ? whole.width / 2 : whole.width) - 1); expect(actions!.top, at).toBeGreaterThanOrEqual(beside ? 0 : bar.bottom); expect(panel.top - Math.max(bar.bottom, actions!.bottom), at).toBeCloseTo(24, 0);
        await expect.poll(() => chosen.evaluate((tab) => tab.scrollWidth - tab.clientWidth), { message: `${at}: the first tab is whole` }).toBeLessThanOrEqual(1);
      }
    }
    // A small action stays in the row of a phone.
    await enlarge(page, '100%'); await page.setViewportSize({ width: 360, height: 900 }); await row.locator('.hw-tab-actions button').first().evaluate((button) => { (button as HTMLElement).style.display = 'none'; });
    const { whole, bar, actions } = await measure(row); expect(actions!.buttons[1]!.end).toBeCloseTo(whole.width, 0); expect(actions!.buttons[1]!.start).toBeGreaterThanOrEqual(bar.end + 11); expect((actions!.top + actions!.bottom) / 2).toBeCloseTo((bar.top + bar.bottom) / 2, 0);
  });
}

test('tabs-parts vanilla [tabs-fill][tabs-scroll-reveal] a row that is too long for its place begins at its first tab', async ({ page }) => {
  await openCase(page, 'tabs-parts', { adapters: ['vanilla'], viewport: { width: 500, height: 900 } });
  const row = rowOf(page, 'vanilla', 'months');
  for (const align of ['center', 'end', 'fill']) { await row.evaluate((node, value) => { node.querySelector<HTMLElement>('.hw-tabs')!.dataset.align = value; node.querySelector('.hw-tab-list')!.scrollLeft = 0; }, align); const { tabs, list } = await measure(row); expect(tabs[0]!.start, align).toBeCloseTo(list.start, 0); }
});

for (const lang of ['en', 'ar'] as const) test(`tabs-parts vanilla [tabs-scroll-reveal] a row fades out only at an edge behind which it goes on (${lang})`, async ({ page }) => {
  await openCase(page, 'tabs-parts', { adapters: ['vanilla'], lang, viewport: { width: 420, height: 900 } });
  test.skip(!(await page.evaluate(() => CSS.supports('animation-timeline: scroll()'))), 'This browser has no scroll timelines: the row ends at its edge.');
  // Black tabs without space between them: what is light at an edge has faded.
  await page.addStyleTag({ content: '[data-row="months"] .hw-tab-list { gap: 0; } [data-row="months"] .hw-tab { background: black !important; color: black !important; }' });
  const list = rowOf(page, 'vanilla', 'months').getByRole('tablist'), scroll = (share: number) => list.evaluate((node, value) => { node.scrollLeft = (getComputedStyle(node).direction === 'rtl' ? -1 : 1) * value * (node.scrollWidth - node.clientWidth); }, share);
  const faded = async () => { const { left, right, top, bottom } = await box(list), row = await middleRow(page, await page.screenshot({ clip: { x: Math.ceil(left), y: Math.round((top + bottom) / 2) - 1, width: Math.floor(right) - Math.ceil(left), height: 2 }, scale: 'css' })), light = (pixel: string) => Number(pixel.split(',')[0]) > 150, edges = [light(row[2]!), light(row.at(-3)!)]; return lang === 'en' ? edges : edges.reverse(); };
  for (const [share, edges] of [[0, [false, true]], [0.5, [true, true]], [1, [true, false]], [0, [false, true]], [1, [true, false]]] as const) { await scroll(share); await expect.poll(faded, { message: `${share * 100} % of the way` }).toEqual(edges); }
  // The row fits again, from the position at its end.
  await page.setViewportSize({ width: 1280, height: 900 }); await expect.poll(async () => (await faded())[0]).toBe(false); expect(await list.evaluate((node) => getComputedStyle(node).maskImage)).toBe('none');
});

test('tabs-vertical vanilla [tabs-vertical-layout] HTML without the script has the same column and panel', async ({ page }) => {
  await openCase(page, 'tabs-vertical', { adapters: ['vanilla'], viewport: { width: 1024, height: 900 } });
  const { root, list, tabs, panel } = parts(page, 'vanilla'), read = async () => [await box(list), await box(tabs.nth(0)), await box(tabs.nth(2)), await box(panel)], enhanced = await read();
  await root.evaluate((node) => { const bar = node.querySelector('.hw-tab-bar')!; bar.replaceWith(bar.querySelector('.hw-tab-list')!); }); expect(await root.locator('.hw-tab-bar').count()).toBe(0); expect(await read()).toEqual(enhanced);
});
