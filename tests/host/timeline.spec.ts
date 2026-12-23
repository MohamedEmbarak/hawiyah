import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { clipped, doubleTextSize } from './request-parts';
import { ADAPTERS, box, computed, middleRow, openCase, paintedColour, section, type Adapter } from './support';

qualityCases('timeline');

const list = (page: Page, adapter: Adapter, name = 'history') => section(page, adapter).locator(`[data-look="${name}"]`).getByRole('list');
/** What every entry of a list draws: where the marker, the line and the first line of the title stand, from the start of the list. */
const drawn = (page: Page, adapter: Adapter, name: string) => list(page, adapter, name).getByRole('listitem').evaluateAll((nodes) => nodes.map((node) => {
  const rtl = getComputedStyle(node).direction === 'rtl', own = node.getBoundingClientRect(), from = (x: number) => rtl ? own.right - x : x - own.left;
  const marker = node.querySelector('.hw-timeline-marker')?.getBoundingClientRect(), text = document.createRange(), heading = node.querySelector('h3')!, line = getComputedStyle(node, '::after'), dot = getComputedStyle(node, '::before');
  text.selectNodeContents(heading.firstChild!); const first = text.getClientRects()[0]!;
  return {
    state: (node as HTMLElement).dataset.state, title: { start: from(rtl ? first.right : first.left), middle: (first.top + first.bottom) / 2 - own.top },
    marker: marker && { size: marker.width, middle: from((marker.left + marker.right) / 2), row: (marker.top + marker.bottom) / 2 - own.top, end: from(rtl ? marker.left : marker.right) },
    line: line.content === 'none' ? null : parseFloat(rtl ? line.right : line.left) + parseFloat(line.width) / 2, dot: dot.content === 'none' ? null : { size: parseFloat(dot.width), middle: parseFloat(rtl ? dot.right : dot.left) + parseFloat(dot.width) / 2, row: parseFloat(dot.top) + parseFloat(dot.height) / 2 },
    icon: node.querySelector('.hw-timeline-marker .hw-icon')?.getBoundingClientRect().width ?? null,
  };
}));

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

  test(`timeline ${adapter} [tlh-icons] with an icon in one entry every marker is a circle on the line, level with its title, in both sizes and directions`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'timeline', { adapters: [adapter], lang });
      for (const [name, size, icon] of [['handling', 28, 16], ['small', 24, 14]] as const) {
        const entries = await drawn(page, adapter, name); expect(entries.map((entry) => entry.icon), `${lang} ${name}`).toEqual([icon, icon, icon, icon, null, icon]);
        for (const [index, { marker, line, title, dot }] of entries.entries()) {
          const place = `${lang} ${name} ${index}`; expect(marker!.size, place).toBeCloseTo(size, 1); expect(marker!.middle, place).toBeCloseTo(size / 2, 0); expect(Math.abs(marker!.row - title.middle), `${place}: title`).toBeLessThanOrEqual(1);
          expect(title.start - marker!.end, `${place}: room`).toBeCloseTo(12, 0); expect(dot, `${place}: no second drawing`).toBeNull(); if (line !== null) expect(Math.abs(line - marker!.middle), `${place}: line`).toBeLessThanOrEqual(0.5);
        }
        expect(await computed(list(page, adapter, name).locator('.hw-timeline-marker').nth(4), ['width', 'content'], '::before')).toEqual({ width: '8px', content: '""' });
      }
      const sizes = await Promise.all(['handling', 'small'].map((name) => computed(list(page, adapter, name).getByRole('heading').first(), ['font-size']))); expect(sizes.map((size) => size['font-size'])).toEqual(['16px', '14px']);
    }
  });

  test(`timeline ${adapter} [tlh-tones] without icons a tone changes the colour of a marker, not its shape or its place`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'timeline', { adapters: [adapter], lang });
      const entries = await drawn(page, adapter, 'toned'); expect(entries.map(({ marker }) => marker && Math.round(marker.size)), lang).toEqual([18, 18, 18, 10, undefined]);
      for (const { state, marker, line, title } of entries.slice(0, 4)) { expect(marker!.middle, `${lang} ${state}`).toBeCloseTo(10, 0); expect(Math.abs(marker!.row - title.middle), `${lang} ${state}: title`).toBeLessThanOrEqual(1); expect(Math.abs(line! - marker!.middle), `${lang} ${state}: line`).toBeLessThanOrEqual(0.5); }
      const [first, , , , last] = entries; expect(first!.dot, `${lang}: no second drawing`).toBeNull(); expect(last!.dot).toMatchObject({ size: 10, middle: 10 }); expect(Math.abs(last!.dot!.row - last!.title.middle), `${lang}: a small marker is level with its title`).toBeLessThanOrEqual(1);
      const marks = list(page, adapter, 'toned').locator('.hw-timeline-marker'), checks = await marks.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).maskImage.includes('tick')));
      expect(checks, `${lang}: a rejected paper has no check mark`).toEqual([true, false, false, false]);
    }
  });

  test(`timeline ${adapter} [tlh-byline] who did it and when stand on one line with one space, and what follows begins below them`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'timeline', { adapters: [adapter], lang });
      const entry = list(page, adapter, 'handling').getByRole('listitem').first(), byline = await box(entry.locator('.hw-timeline-byline')), date = await box(entry.locator('time')), text = await box(entry.locator('p')), title = await box(entry.getByRole('heading'));
      expect(Math.abs(date.top - byline.top), lang).toBeLessThanOrEqual(1); expect(lang === 'en' ? date.left - byline.right : byline.left - date.right, `${lang}: a space`).toBeGreaterThan(2); expect(lang === 'en' ? date.left - byline.right : byline.left - date.right, `${lang}: one space`).toBeLessThan(8);
      expect(byline.top, lang).toBeGreaterThanOrEqual(title.bottom); expect(text.top, lang).toBeGreaterThanOrEqual(date.bottom); if (lang === 'en') expect(await entry.innerText()).toMatch(/Sara Alharbi 1 October 2026\s+You received/u);
    }
  });

  test(`timeline ${adapter} [tlh-space] the text stands 4 px below the date, and the list ends with its last entry`, async ({ page }) => {
    await openCase(page, 'timeline', { adapters: [adapter] });
    const first = list(page, adapter).getByRole('listitem').first(), last = list(page, adapter).getByRole('listitem').last();
    expect((await box(first.locator('p'))).top - (await box(first.locator('time'))).bottom).toBeCloseTo(4, 0); expect((await box(list(page, adapter))).bottom).toBeCloseTo((await box(last.locator('time'))).bottom, 0);
  });

  test(`timeline ${adapter} [tlh-state] the title is read with the word of its result, or with the hidden word of its entry`, async ({ page }) => {
    await openCase(page, 'timeline', { adapters: [adapter] });
    const names = ['Request sent Complete', 'Returned for correction Papers missing', 'Sent again Accepted', 'Inspection of the premises Since yesterday', 'Note of the office', 'Licence issued Not started'];
    for (const name of names) await expect(list(page, adapter, 'handling').getByRole('heading', { name, exact: true })).toHaveCount(1);
    await expect(list(page, adapter, 'handling').getByRole('img')).toHaveCount(0);
  });

  test(`timeline ${adapter} [tlh-text] nothing is cut with text twice as large in a narrow window`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) { await openCase(page, 'timeline', { adapters: [adapter], lang, viewport: { width: 320, height: 900 } }); await doubleTextSize(page); expect(await clipped(page, adapter), lang).toEqual([]); }
  });

  test(`timeline ${adapter} [tlh-forced-icons] forced colours give a circle an edge, and its icon and its dot the colour of the text`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active' });
    await openCase(page, 'timeline', { adapters: [adapter] });
    const markers = list(page, adapter, 'handling').locator('.hw-timeline-marker'), text = await markers.first().evaluate((node) => { const probe = document.createElement('i'); probe.style.color = 'CanvasText'; node.append(probe); const { color } = getComputedStyle(probe); probe.remove(); return color; });
    for (const index of [0, 1, 3, 4]) expect(await computed(markers.nth(index), ['border-top-color', 'border-top-style', 'color']), `${index}`).toEqual({ 'border-top-color': text, 'border-top-style': 'solid', color: text });
    expect((await computed(markers.nth(4), ['background-color'], '::before'))['background-color']).toBe(text); expect((await computed(list(page, adapter, 'toned').locator('.hw-timeline-marker').nth(2), ['border-top-color']))['border-top-color']).toBe(text);
  });
}
