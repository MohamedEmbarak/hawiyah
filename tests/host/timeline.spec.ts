import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, middleRow, openCase, paintedColour, section, type Adapter } from './support';

qualityCases('timeline');

const list = (page: Page, adapter: Adapter, name = 'history') => section(page, adapter).locator(`[data-look="${name}"]`).getByRole('list');

for (const adapter of ADAPTERS) {
  test(`timeline ${adapter} [tlh-words] a screen reader hears a list, its name and the state of each entry in words`, async ({ page }) => {
    await openCase(page, 'timeline', { adapters: [adapter] });
    const history = section(page, adapter).getByRole('list', { name: 'History of the licence request' });
    await expect(history.getByRole('listitem')).toHaveCount(5);
    for (const name of ['Request sent Complete', 'Documents checked by the municipality and the civil defence Complete', 'Inspection of the premises', 'Licence issued Not started', 'Fee paid Not started'])
      await expect(history.getByRole('heading', { name, exact: true, level: 3 })).toHaveCount(1);
    await expect(history.locator('[aria-current="step"]')).toHaveCount(1);
    // The words are for a screen reader: the drawing says the same to the eye.
    expect((await box(history.locator('[data-hw-timeline-status]').first())).width).toBeLessThanOrEqual(1);
  });

  test(`timeline ${adapter} [tlh-marks] a complete, a current and an upcoming entry have three shapes on one line, in both directions`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'timeline', { adapters: [adapter], lang });
      const entries = await list(page, adapter).getByRole('listitem').evaluateAll((nodes) => nodes.map((node) => {
        const side = getComputedStyle(node).direction === 'rtl' ? 'right' : 'left', marker = getComputedStyle(node, '::before'), line = getComputedStyle(node, '::after');
        const middle = (style: CSSStyleDeclaration) => parseFloat(style[side]) + parseFloat(style.width) / 2;
        return { state: (node as HTMLElement).dataset.state, size: marker.width, mask: marker.maskImage.includes('svg'), border: marker.borderTopWidth, middle: middle(marker), line: line.content === 'none' ? null : middle(line) };
      }));
      expect(entries.map(({ state, size, mask, border }) => [state, size, mask, border])).toEqual([['complete', '18px', true, '0px'], ['complete', '18px', true, '0px'], ['current', '18px', false, '5px'], ['upcoming', '10px', false, '2px'], ['upcoming', '10px', false, '2px']]);
      for (const { state, middle, line } of entries) { expect(middle, `${lang}: ${state}`).toBe(10); if (line !== null) expect(Math.abs(line - middle), `${lang}: line of ${state}`).toBeLessThanOrEqual(0.5); }
      expect(entries.at(-1)!.line).toBeNull();
    }
  });

  test(`timeline ${adapter} [tlh-forced] forced colours keep the check mark, the ring and the line`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await openCase(page, 'timeline', { adapters: [adapter] });
    const ink = await paintedColour(page, 'CanvasText'), entries = list(page, adapter).getByRole('listitem');
    const row = async (index: number, top: number, height: number) => { const area = await box(entries.nth(index)); return middleRow(page, await page.screenshot({ clip: { x: area.left, y: area.top + top, width: 20, height } })); };
    // The disc stands at 1 to 19 px; the check mark is cut out of its middle.
    const disc = await row(0, 3, 18), ring = await row(2, 3, 18), line = await row(0, 30, 10);
    expect([disc[3], disc[17]], 'the disc').toEqual([ink, ink]); expect(disc.slice(6, 14).filter((colour) => colour !== ink).length, 'the check mark in it').toBeGreaterThan(0);
    expect([ring[3], ring[17]], 'the ring').toEqual([ink, ink]); expect(ring[10], 'its empty middle').not.toBe(ink);
    expect(line.flatMap((colour, index) => colour === ink ? [index] : []), 'the line').toEqual([9]);
  });

  test(`timeline ${adapter} [tlh-print] paper keeps the markers, the check mark and the line`, async ({ page }) => {
    await openCase(page, 'timeline', { adapters: [adapter] });
    const complete = list(page, adapter).getByRole('listitem').first();
    expect((await computed(complete, ['mask-composite'], '::before'))['mask-composite']).toContain('exclude');
    await page.emulateMedia({ media: 'print' });
    // Without this the browser leaves out backgrounds, and all of these are backgrounds.
    for (const pseudo of ['::before', '::after']) expect((await computed(complete, ['print-color-adjust'], pseudo))['print-color-adjust'], pseudo).toBe('exact');
    // Chromium prints no mask that excludes a shape: the check mark would be missing.
    expect((await computed(complete, ['mask-composite'], '::before'))['mask-composite']).not.toContain('exclude');
  });
}
