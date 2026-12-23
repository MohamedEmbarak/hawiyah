import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { accessibilityTree, clipped, doubleTextSize, findRoles, inChromium } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

qualityCases('stat');

const stat = (page: Page, adapter: Adapter, look: string) => section(page, adapter).locator(`[data-look="${look}"] > .hw-stat, #${adapter}-${look}`);
const part = (page: Page, adapter: Adapter, look: string, name: string) => stat(page, adapter, look).locator(`.hw-stat-${name}`);
const middle = ({ top, bottom }: { top: number; bottom: number }) => (top + bottom) / 2;

for (const adapter of ADAPTERS) {
  test(`stat ${adapter} [stt-chart] a small chart stands at the end beside the value, and below the trend where there is little room`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'stat', { adapters: [adapter], lang });
      const root = await box(stat(page, adapter, 'wide')), chart = await box(part(page, adapter, 'wide', 'chart')), value = await box(part(page, adapter, 'wide', 'value')), trend = await box(part(page, adapter, 'wide', 'trend')), actions = await box(part(page, adapter, 'wide', 'actions'));
      // Beside the lines from the value to the trend, in a half of its own.
      expect(chart.top, `${lang} top`).toBeGreaterThanOrEqual(value.top - 1); expect(chart.bottom, `${lang} bottom`).toBeLessThanOrEqual(trend.bottom + 1); expect(actions.top, `${lang} actions`).toBeGreaterThanOrEqual(Math.max(chart.bottom, trend.bottom));
      if (lang === 'en') { expect(chart.left).toBeGreaterThanOrEqual(trend.right + 15); expect(chart.right).toBeCloseTo(root.right - 17, 0); }
      else { expect(chart.right).toBeLessThanOrEqual(trend.left - 15); expect(chart.left).toBeCloseTo(root.left + 17, 0); }
      const small = await box(part(page, adapter, 'narrow', 'chart')), above = await box(part(page, adapter, 'narrow', 'trend')), below = await box(part(page, adapter, 'narrow', 'actions')), label = await box(part(page, adapter, 'narrow', 'value'));
      expect(small.top, `${lang} narrow`).toBeGreaterThanOrEqual(above.bottom); expect(small.bottom, `${lang} narrow`).toBeLessThanOrEqual(below.top); expect(above.width, `${lang} narrow: the whole row`).toBeCloseTo(small.width, 0); expect(label.width).toBeCloseTo(small.width, 0);
      // The large chart has the whole width of a wide stat, below everything.
      const large = await box(part(page, adapter, 'bottom', 'chart')), line = await box(part(page, adapter, 'bottom', 'trend')); expect(large.top, `${lang} bottom chart`).toBeGreaterThanOrEqual(line.bottom); expect(large.width).toBeCloseTo((await box(stat(page, adapter, 'bottom'))).width - 34, 0);
    }
  });

  test(`stat ${adapter} [stt-tall] a chart higher than the text leaves the lines together`, async ({ page }) => {
    await openCase(page, 'stat', { adapters: [adapter] });
    const of = (look: string, name: string) => box(part(page, adapter, look, name));
    for (const look of ['tall', 'bottom']) {
      const value = await of(look, 'value'), description = await of(look, 'description'), trend = await of(look, 'trend');
      expect(description.top - value.bottom, `${look}: value to description`).toBeCloseTo(4, 0); expect(trend.top - description.bottom, `${look}: description to trend`).toBeCloseTo(8, 0);
    }
    const chart = await of('tall', 'chart'); expect(chart.height).toBeGreaterThan(200); expect(chart.top).toBeCloseTo((await of('tall', 'value')).top, 0);
  });

  test(`stat ${adapter} [stt-label] the first line of a label is level with its icon and its help, and begins below the icon in a very narrow stat`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'stat', { adapters: [adapter], lang });
      for (const look of ['wide', 'narrow', 'bottom', 'fit', 'tile']) {
        const icon = await box(stat(page, adapter, look).locator('.hw-icon-background')), label = await box(part(page, adapter, look, 'label')), help = await box(part(page, adapter, look, 'label-end')), value = await box(part(page, adapter, look, 'value'));
        const [top, line, start, lines] = await part(page, adapter, look, 'label').evaluate((node) => { const style = getComputedStyle(node), text = document.createRange(); text.selectNodeContents(node); const all = text.getClientRects(), [first] = all; return [first!.top, first!.height, style.direction === 'rtl' ? first!.right : first!.left, all.length]; }) as [number, number, number, number];
        expect(icon.width, `${lang} ${look}`).toBe(32); expect(Math.abs(middle(help) - middle(icon)), `${lang} ${look}: help`).toBeLessThanOrEqual(1);
        if (look === 'tile') { expect(top, `${lang}: below the icon`).toBeGreaterThanOrEqual(icon.bottom); expect(Math.abs(start - (lang === 'en' ? icon.left : icon.right)), `${lang}: at its start`).toBeLessThanOrEqual(1); }
        else { expect(Math.abs(top + line / 2 - middle(icon)), `${lang} ${look}: first line`).toBeLessThanOrEqual(1.5); expect(lang === 'en' ? start - icon.right : icon.left - start, `${lang} ${look}: 8 px after the icon`).toBeCloseTo(8, 0); }
        // A stat as wide as its content asks for the room of the icon too.
        if (look === 'fit') expect(lines, `${lang}: one line`).toBe(1);
        expect(value.top, `${lang} ${look}`).toBeGreaterThanOrEqual(Math.max(icon.bottom, label.bottom, help.bottom)); expect(lang === 'en' ? help.left >= label.right - 1 : help.right <= label.left + 1, `${lang} ${look}: beside`).toBe(true);
      }
      const label = await box(part(page, adapter, 'help', 'label')), help = await box(part(page, adapter, 'help', 'label-end')); expect(Math.abs(middle(help) - middle(label)), `${lang}: help without an icon`).toBeLessThanOrEqual(1); expect(lang === 'en' ? help.left >= label.right : help.right <= label.left, lang).toBe(true);
    }
  });

  test(`stat ${adapter} [stt-row] in a row of stats each trend stays below its own value`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'stat', { adapters: [adapter], lang });
      for (const look of ['time', 'complaints', 'same']) {
        const value = await box(part(page, adapter, look, 'value')), trend = await box(part(page, adapter, look, 'trend')); expect(trend.top - value.bottom, `${lang} ${look}`).toBeCloseTo(8, 0);
        if (look === 'same') { await expect(part(page, adapter, look, 'trend').locator('.hw-icon')).toHaveCount(0); continue; }
        const icon = await box(part(page, adapter, look, 'trend').locator('.hw-icon')); expect(icon.width, `${lang} ${look}`).toBe(16); expect(Math.abs(middle(icon) - middle(trend)), `${lang} ${look}: arrow`).toBeLessThanOrEqual(2); expect(lang === 'en' ? icon.left - trend.left : trend.right - icon.right).toBeCloseTo(0, 0);
      }
      const [value, unit] = [await box(part(page, adapter, 'fee', 'value').locator('bdi')), await box(part(page, adapter, 'fee', 'unit'))]; expect(lang === 'en' ? unit.right < value.left : unit.left > value.right, `${lang}: unit first`).toBe(true);
    }
  });

  test(`stat ${adapter} [stt-read] a reader hears label, number with its unit, direction and the result of the chart, in this order`, async ({ page }) => {
    await openCase(page, 'stat', { adapters: [adapter] });
    await expect(part(page, adapter, 'time', 'value')).toHaveText('4 days'); await expect(part(page, adapter, 'time', 'trend')).toHaveText('Down: 1 day'); await expect(part(page, adapter, 'fee', 'value')).toHaveText('SAR 120');
    await expect(stat(page, adapter, 'wide').getByRole('img', { name: 'Requests rose from 200 in January to 1,240 in June', exact: true })).toHaveCount(1); await expect(section(page, adapter).locator('[role="img"]')).toHaveCount(4);
    if (!inChromium(page)) return;
    expect(findRoles(await accessibilityTree(page), 'StaticText').map(({ name }) => name.trim()).filter(Boolean).slice(1, 8), 'after the title of the section').toEqual(['Requests that wait for a decision of the municipality', '1,240', 'requests', 'Since the start of January', 'Up:', '12% more than in the same months of last year', 'All requests']);
  });

  test(`stat ${adapter} [stt-text] nothing is cut with text twice as large in a narrow window`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'stat', { adapters: [adapter], lang, viewport: { width: 320, height: 900 } }); await doubleTextSize(page);
      expect(await clipped(page, adapter), lang).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), lang).toBeLessThanOrEqual(0);
    }
  });

  test(`stat ${adapter} [stt-forced] forced colours keep the arrow and the edge of a stat`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active' });
    await openCase(page, 'stat', { adapters: [adapter] });
    expect(await computed(stat(page, adapter, 'time'), ['border-top-style', 'border-top-width'])).toEqual({ 'border-top-style': 'solid', 'border-top-width': '1px' });
    const arrow = part(page, adapter, 'time', 'trend').locator('.hw-icon'), text = await computed(part(page, adapter, 'time', 'trend'), ['color']); expect(await arrow.evaluate((node) => getComputedStyle(node).backgroundColor)).toBe(text.color);
  });
}
