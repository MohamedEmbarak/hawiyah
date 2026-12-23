import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { accessibilityTree, findRoles, inChromium } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

qualityCases('indicator');

const look = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-look="${name}"]`);
const mark = (page: Page, adapter: Adapter, name: string) => look(page, adapter, name).locator('.hw-indicator-mark');
const centre = ({ left, right, top, bottom }: { left: number; right: number; top: number; bottom: number }) => ({ x: (left + right) / 2, y: (top + bottom) / 2 });

for (const adapter of ADAPTERS) {
  test(`indicator ${adapter} [ind-place] the mark stands in its corner, on the edge of a circle, and never makes the element larger`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'indicator', { adapters: [adapter], lang });
      const bare = await box(look(page, adapter, 'none').locator('.hw-avatar')), end = lang === 'en' ? 1 : -1;
      for (const name of ['none', 'count', 'many', 'dot', 'top-start']) { const { width, height } = await box(look(page, adapter, name).locator('.hw-indicator')); expect([width, height], `${lang} ${name}`).toEqual([bare.width, bare.height]); }
      // The middle of the mark is as far from the middle of the circle as its edge.
      for (const [name, down] of [['count', -1], ['many', -1], ['dot', 1]] as const) {
        const circle = await box(look(page, adapter, name).locator('.hw-avatar')), at = centre(await box(mark(page, adapter, name))), { x, y } = centre(circle);
        expect(Math.hypot(at.x - x, at.y - y), `${lang} ${name}`).toBeCloseTo(circle.width / 2, 0); expect([Math.sign(at.x - x), Math.sign(at.y - y)], `${lang} ${name}`).toEqual([end, down]);
      }
      // On a square a quarter of the mark stands outside.
      for (const name of ['top-start', 'bottom-start', 'bottom-end', 'button']) {
        const parent = await box(look(page, adapter, name).locator('.hw-indicator')), own = await box(mark(page, adapter, name)), [row, side] = name === 'button' ? ['top', 'end'] : name.split('-') as [string, string];
        const right = (side === 'end') === (lang === 'en');
        expect(right ? own.right - parent.right : parent.left - own.left, `${lang} ${name}: side`).toBeCloseTo(own.width / 4, 0); expect(row === 'top' ? parent.top - own.top : own.bottom - parent.bottom, `${lang} ${name}: row`).toBeCloseTo(own.height / 4, 0);
      }
    }
  });

  test(`indicator ${adapter} [ind-name] the meaning is read after the element, or the number alone in a line, and never both`, async ({ page }) => {
    await openCase(page, 'indicator', { adapters: [adapter] });
    const root = section(page, adapter);
    await expect(root.getByRole('button', { name: 'Messages, 3 new', exact: true })).toHaveCount(1); await expect(root.getByRole('heading', { name: 'Requests 12', exact: true })).toHaveCount(1);
    await expect(look(page, adapter, 'many').locator('.hw-indicator-mark')).toHaveText('99+'); await expect(mark(page, adapter, 'zero')).toHaveText('0'); await expect(mark(page, adapter, 'none')).toHaveCount(0);
    await expect(look(page, adapter, 'empty')).toHaveText(''); expect((await box(look(page, adapter, 'empty'))).width).toBe(0);
    if (!inChromium(page)) return;
    const said = findRoles(await accessibilityTree(page), 'StaticText').map(({ name }) => name.trim()).filter(Boolean);
    expect(said).toEqual(expect.arrayContaining(['3 open requests', 'More than 99 open requests', 'Online', '12', '5 requests', 'New'])); for (const hidden of ['3', '99+', '0', '4+']) expect(said).not.toContain(hidden);
  });

  test(`indicator ${adapter} [ind-line] in a line of text the mark stands in the middle of the line and leaves its height alone`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'indicator', { adapters: [adapter], lang });
      for (const name of ['heading', 'line']) {
        const line = look(page, adapter, name), own = await box(mark(page, adapter, name).first()), before = await box(line);
        expect(Math.abs(centre(own).y - centre(before).y), `${lang} ${name}`).toBeLessThanOrEqual(2.5); expect(await computed(mark(page, adapter, name).first(), ['position', 'transform', 'box-shadow'])).toEqual({ position: 'static', transform: 'none', 'box-shadow': 'none' });
        await line.locator('.hw-indicator').evaluateAll((nodes) => nodes.forEach((node) => { (node as HTMLElement).style.display = 'none'; })); expect(Math.abs((await box(line)).height - before.height), `${lang} ${name}`).toBeLessThanOrEqual(1);
      }
    }
  });

  test(`indicator ${adapter} [ind-forced] forced colours give a mark an edge`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active' });
    await openCase(page, 'indicator', { adapters: [adapter] });
    for (const name of ['count', 'dot', 'heading']) expect(await computed(mark(page, adapter, name), ['border-top-width', 'border-top-style']), name).toEqual({ 'border-top-width': '1px', 'border-top-style': 'solid' });
  });
}
