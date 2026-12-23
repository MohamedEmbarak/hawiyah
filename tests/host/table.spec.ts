import { expect, test, type Page } from '@playwright/test';
import { NARROW, reported } from './request-parts';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, middleRow, openCase, section, type Adapter } from './support';

const CASES = ['table', 'data-table', 'table-stack', 'data-table-choice'] as const;
// The icon button of Angular writes its shape and an empty value, and a box of Angular is checked without the attribute.
// Authored markup holds the closed details, which the other adapters render when a reader opens them. Angular cannot tell
// whether something is projected above the table, so it keeps an empty toolbar.
for (const id of CASES) qualityCases(id, { prepare: measured, ignoreAttributes: ['data-shape', 'value', 'checked'], leaveOut: ['.hw-table-details[hidden]', '.hw-table-toolbar:not(:has(> :not(:empty)))'] });

const area = (page: Page, adapter: Adapter, index = 0) => section(page, adapter).locator('.hw-table-wrap').nth(index);
/** A framework draws the result of the first measurement a little after the table. Until then every area is a tab stop. */
async function measured(page: Page, adapter: Adapter): Promise<void> {
  for (const wrap of await section(page, adapter).locator('.hw-table-wrap').all()) await expect(wrap).toHaveAttribute('data-overflow');
}
const wide = { width: 900, height: 900 };

/** Where the text of each cell of a column begins and ends, with the one of its heading first. Only the text counts, not the box. */
const textEdges = (page: Page, adapter: Adapter, column: number) => area(page, adapter).evaluate((wrap, position) => [...wrap.querySelectorAll('table > thead > tr, table > tbody > tr:not(.hw-table-details), table > tfoot > tr')].flatMap((row) => {
  const texts = document.createTreeWalker(row.children[position]!, NodeFilter.SHOW_TEXT), range = document.createRange();
  if (!texts.nextNode()) return [];
  range.selectNodeContents(texts.currentNode);
  const { left, right } = range.getBoundingClientRect();
  return right > left ? [{ left: Math.round(left * 2) / 2, right: Math.round(right * 2) / 2 }] : [];
}), column);

for (const lang of ['en', 'ar'] as const) {
  test(`TABLE-01 the columns have the same width in the four adapters (${lang})`, async ({ page }) => {
    for (const id of ['table', 'data-table'] as const) {
      await openCase(page, id, { lang, viewport: wide });
      const widths = (adapter: Adapter) => section(page, adapter).locator('thead th').evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().width)));
      const reference = await widths('vanilla');
      expect(reference.length).toBeGreaterThan(6);
      for (const adapter of ADAPTERS) expect(await widths(adapter), `${id} ${adapter}`).toEqual(reference);
    }
  });

  for (const adapter of ADAPTERS) {
    test(`TABLE-02 ${adapter}: figures and their heading end at the same right edge, and the arrow stands to their left (${lang})`, async ({ page }) => {
      await openCase(page, 'table', { lang, adapters: [adapter], viewport: wide });
      const plain = await textEdges(page, adapter, 3);
      expect(plain.length).toBe(7);
      // In Arabic the line of the heading stands at this edge and takes a pixel.
      const spread = (edges: { right: number }[]) => Math.max(...edges.map(({ right }) => right)) - Math.min(...edges.map(({ right }) => right));
      expect(spread(plain), JSON.stringify(plain)).toBeLessThanOrEqual(1); expect(spread(plain.slice(1)), JSON.stringify(plain)).toBe(0);
      await openCase(page, 'data-table', { lang, adapters: [adapter], viewport: wide });
      const sorted = await textEdges(page, adapter, 6), arrow = await box(area(page, adapter).locator('[data-hw-sort="fee"] .hw-icon'));
      expect(spread(sorted), JSON.stringify(sorted)).toBeLessThanOrEqual(1); expect(spread(sorted.slice(1)), JSON.stringify(sorted)).toBe(0);
      expect(arrow.right).toBeLessThanOrEqual(sorted[0]!.left);
    });

    test(`TABLE-03 ${adapter}: a table that hides something shows a shadow at that side and is a tab stop only then (${lang})`, async ({ page }) => {
      await openCase(page, 'table', { lang, adapters: [adapter], viewport: NARROW });
      const wrap = area(page, adapter), end = lang === 'ar' ? 'left' : 'right';
      const state = () => wrap.evaluate((node) => [node.dataset.overflow, node.getAttribute('tabindex'), node.getAttribute('role'), document.getElementById(node.getAttribute('aria-labelledby') ?? '')?.textContent ?? null]);
      // The darkest pixel within 6 px of each side, in the middle of a white row.
      const sides = async () => {
        const { left, width } = await box(wrap), row = await box(wrap.locator('tbody tr').nth(2)), y = row.top + 8;
        const pixels = (await middleRow(page, await page.screenshot({ clip: { x: left + 1, y, width: width - 2, height: 3 } }))).map((pixel) => pixel.split(',').slice(0, 3).reduce((total, part) => total + Number(part), 0));
        return { left: Math.min(...pixels.slice(0, 6)) < 740, right: Math.min(...pixels.slice(-6)) < 740 };
      };
      const caption = lang === 'ar' ? 'الطلبات' : 'Requests';
      await expect.poll(state).toEqual(['end', '0', 'region', caption]);
      expect(await sides()).toEqual({ left: end === 'left', right: end === 'right' });
      await wrap.evaluate((node) => { node.scrollLeft = (getComputedStyle(node).direction === 'rtl' ? -1 : 1) * node.scrollWidth; });
      await expect.poll(state).toEqual(['start', '0', 'region', caption]);
      expect(await sides()).toEqual({ left: end === 'right', right: end === 'left' });
      // A tab stop that holds the focus stays, so that the focus is not lost, and goes when the focus has left.
      await wrap.focus();
      await page.setViewportSize(wide);
      await expect.poll(() => wrap.getAttribute('data-overflow')).toBe('none');
      expect(await state()).toEqual(['none', '0', 'region', caption]);
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      await expect.poll(state).toEqual(['none', null, null, null]);
      expect(await sides()).toEqual({ left: false, right: false });
    });
  }
}

test('TABLE-04 the header, the choice and the small table look as the Platforms Code asks for, in both modes', async ({ page }) => {
  const channel = (value: number) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
  const light = (colour: string) => { const [red, green, blue] = colour.match(/[\d.]+/g)!.map(Number); return 0.2126 * channel(red!) + 0.7152 * channel(green!) + 0.0722 * channel(blue!); };
  const ratio = (one: string, other: string) => { const [low, high] = [light(one), light(other)].sort((a, b) => a - b); return (high! + 0.05) / (low! + 0.05); };
  for (const mode of ['light', 'dark'] as const) {
    await openCase(page, 'data-table', { mode, viewport: wide });
    for (const adapter of ADAPTERS) {
      const wrap = area(page, adapter), background = async (selector: string) => (await computed(wrap.locator(selector).first(), ['background-color']))['background-color']!;
      const [head, surface, chosen] = [await background('thead th'), (await computed(wrap, ['background-color']))['background-color']!, await background('tr[data-selected="true"]')];
      expect(ratio(head, surface), `${adapter} ${mode}: header`).toBeGreaterThan(mode === 'dark' ? 1.4 : 1.09);
      expect(ratio(chosen, surface), `${adapter} ${mode}: chosen row`).toBeGreaterThan(mode === 'dark' ? 1.3 : 1.13);
      await wrap.locator('[data-hw-sort="service"]').click();
      const label = (await computed(wrap.locator('th[aria-sort="ascending"] [data-hw-sort]'), ['color']))['color']!;
      expect(ratio(label, head), `${adapter} ${mode}: sorted heading`).toBeGreaterThan(4.5);
    }
    await openCase(page, 'table', { mode, viewport: wide });
    for (const adapter of ADAPTERS) {
      const small = area(page, adapter, 1);
      expect(await computed(small.locator('tbody td').first(), ['font-size', 'height']), `${adapter} ${mode}`).toEqual({ 'font-size': '14px', height: '40px' });
      // The caption begins where the text of the cells begins.
      const start = (locator: string) => area(page, adapter).locator(locator).first().evaluate((node) => { const range = document.createRange(); range.selectNodeContents(node); return Math.round(range.getBoundingClientRect().left); });
      expect(await start('.hw-table-caption-title')).toBe(await start('tbody th'));
    }
  }
});

for (const adapter of ADAPTERS) {
  test(`TABLE-05 ${adapter}: rows under a heading close and open, and the focus stays on the button`, async ({ page }) => {
    await openCase(page, 'table', { adapters: [adapter], viewport: wide });
    const wrap = area(page, adapter, 1), toggle = wrap.locator('.hw-table-group-toggle').first(), rows = wrap.locator('tbody').first().locator('tr:not(.hw-table-group)');
    await expect(rows.filter({ visible: true })).toHaveCount(3);
    await toggle.focus(); await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false'); await expect(toggle).toBeFocused(); await expect(rows.filter({ visible: true })).toHaveCount(0);
    expect(await reported(page, adapter)).toEqual([{ closed: ['Riyadh'] }]);
    await page.keyboard.press('Space');
    await expect(rows.filter({ visible: true })).toHaveCount(3); expect(await reported(page, adapter)).toEqual([{ closed: ['Riyadh'] }, { closed: [] }]);
  });

  test(`TABLE-06 ${adapter}: a header without a height of its own stays at the top of the page, below what the page keeps there`, async ({ page }) => {
    await openCase(page, 'table', { adapters: [adapter], viewport: { width: 900, height: 500 } });
    const wrap = area(page, adapter), head = wrap.locator('thead th').first();
    await expect(wrap).toHaveAttribute('data-overflow', 'none');
    await wrap.locator('table').evaluate((table) => { table.dataset.stickyHeader = 'true'; document.body.style.paddingBlockEnd = '100vh'; });
    const scroll = async (distance: number) => { await page.evaluate((top) => { document.documentElement.scrollTop = top; }, distance); return (await box(head)).top; };
    const from = (await box(wrap)).top;
    // Firefox before 121 has no :has(): the area stays a scrolling one there, and the header goes with the table.
    expect(await scroll(from + 160)).toBe(0);
    await wrap.evaluate((node) => { node.style.setProperty('--hw-table-sticky-offset', '40px'); });
    expect((await box(head)).top).toBe(40);
    // The page keeps the place of its own sticky header free. What leads to a control in a row stops right below both headers.
    await page.evaluate(() => { document.documentElement.style.setProperty('--hw-sticky-offset', '64px'); });
    await wrap.evaluate((node) => { node.style.removeProperty('--hw-table-sticky-offset'); node.querySelector('tbody > tr:nth-child(3) > td')!.insertAdjacentHTML('beforeend', ' <a href="#own">1</a>'); });
    const link = wrap.locator('a[href="#own"]'); await link.evaluate((node) => { node.scrollIntoView({ block: 'start' }); });
    // Firefox leads to the line of the link, which begins a little above it.
    const bar = await box(head), gap = (await box(link)).top - bar.bottom; expect(bar.top).toBe(64); expect(gap).toBeGreaterThanOrEqual(-1); expect(gap).toBeLessThanOrEqual(4);
    await page.evaluate(() => { document.documentElement.style.removeProperty('--hw-sticky-offset'); });
    // It never leaves the table, and in a low window it does not take the room of the rows.
    expect(await scroll(from + 380)).toBeLessThan(0);
    await page.setViewportSize({ width: 900, height: 400 });
    expect(await scroll(from + 160)).toBeLessThan(0);
  });
}
