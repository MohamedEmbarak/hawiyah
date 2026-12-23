import { expect, test, type Locator, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, middleRow, openCase, section } from './support';

// The vanilla Stepper reads and writes data-active-index on its list, as in step-progress.spec.ts, and reads data-status on a step. The
// control of a step is no higher than its name, but its ::after covers the whole step: [sth-target] measures that.
qualityCases('stepper', { ignoreAttributes: ['data-active-index', 'data-status'], smallTargets: ['.hw-step-trigger'] });

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Where the parts of each step stand, from the start edge and the top of the step: the middle of the marker, the first line of the
 * name, the end of its column, the description, and the line to the next step. */
const parts = (list: Locator) => list.locator(':scope > li').evaluateAll((nodes) => nodes.map((node) => {
  const step = node.getBoundingClientRect(), style = getComputedStyle(node), rtl = style.direction === 'rtl', [marker, line] = ['::before', '::after'].map((pseudo) => getComputedStyle(node, pseudo));
  const place = (rect: { left: number; right: number; top: number; bottom: number }) => ({ start: Math.round((rtl ? step.right - rect.right : rect.left - step.left) * 10) / 10, end: Math.round((rtl ? step.right - rect.left : rect.right - step.left) * 10) / 10, top: rect.top - step.top, bottom: rect.bottom - step.top, middle: (rect.top + rect.bottom) / 2 - step.top });
  // A line with words of both directions has a box for each part of it.
  const text = (element: Element) => { const range = document.createRange(); range.selectNodeContents(element.firstChild!); const boxes = [...range.getClientRects()], line = boxes.filter(({ top }) => Math.abs(top - boxes[0]!.top) < 4); return place({ left: Math.min(...line.map(({ left }) => left)), right: Math.max(...line.map(({ right }) => right)), top: boxes[0]!.top, bottom: boxes[0]!.bottom }); };
  const name = node.firstElementChild!, hint = node.querySelector('p');
  return {
    width: step.width, marker: parseFloat(style.paddingTop) + parseFloat(marker!.marginTop) + parseFloat(marker!.height) / 2, name: text(name), column: place(name.getBoundingClientRect()).end, hint: hint && text(hint),
    line: line!.content === 'none' || line!.display === 'none' ? null : { width: parseFloat(line!.width), height: parseFloat(line!.height), start: parseFloat(rtl ? line!.right : line!.left), top: parseFloat(line!.top), bottom: parseFloat(line!.bottom) },
  };
}));

for (const adapter of ADAPTERS) {
  test(`stepper ${adapter} [sth-across] steps side by side: the name beside the middle of its marker, the description under the name, and the line up to the next step`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) for (const width of [1280, 768]) {
      await openCase(page, 'stepper', { adapters: [adapter], lang, viewport: { width, height: 900 } });
      const list = section(page, adapter).locator('ol').first(), steps = await parts(list), boxes = await Promise.all([0, 1, 2, 3].map((index) => box(list.locator(':scope > li').nth(index))));
      expect(new Set(boxes.map(({ top }) => top)).size, 'one row').toBe(1);
      for (const [index, step] of steps.entries()) {
        expect(Math.abs(step.name.middle - step.marker), `${lang} ${width} ${index}: middle of the first line and of the marker`).toBeLessThanOrEqual(1.5); expect(step.name.start).toBeCloseTo(44, 0);
        if (step.hint) { expect(step.hint.start).toBeCloseTo(step.name.start, 0); expect(step.hint.top).toBeGreaterThanOrEqual(step.name.bottom - 1); }
        // The line fills what the name leaves free, at least 16 px, and ends at the edge of its step; the next one begins 16 px after that.
        if (index < 3) { expect(step.line!.width).toBeCloseTo(step.width - step.column - 12, 0); expect(step.line!.width).toBeGreaterThanOrEqual(15.5); expect(step.line!.height).toBe(2); expect(Math.abs(lang === 'ar' ? boxes[index]!.left - boxes[index + 1]!.right : boxes[index + 1]!.left - boxes[index]!.right)).toBeCloseTo(16, 0); }
      }
      expect(steps.at(-1)!.line, 'none after the last step').toBeNull(); expect(steps.at(-1)!.width, 'no empty space behind the last step').toBeCloseTo(steps.at(-1)!.column, 0); expect(await overflow(page)).toBeLessThanOrEqual(0);
    }
  });

  test(`stepper ${adapter} [sth-narrow] in a narrow place of a wide page the steps go on in a second row, inside the list and without a broken word`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'stepper', { adapters: [adapter], lang }); const list = section(page, adapter).locator('ol').first();
      const found = await list.evaluate((node) => {
        node.style.inlineSize = '420px';
        const words = [...node.querySelectorAll('li > :first-child, li > p')].flatMap((part) => { const text = part.firstChild!; return [...text.nodeValue!.matchAll(/\S+/g)].map(({ 0: word, index }) => { const range = document.createRange(); range.setStart(text, index); range.setEnd(text, index + word.length); return { word, lines: new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size }; }); });
        return { rows: new Set([...node.children].map((step) => step.getBoundingClientRect().top)).size, wider: node.scrollWidth - node.clientWidth, broken: words.filter(({ lines }) => lines > 1), words: words.length };
      });
      expect(found, lang).toEqual({ rows: 2, wider: 0, broken: [], words: expect.any(Number) }); expect(found.words).toBeGreaterThan(10);
    }
  });

  test(`stepper ${adapter} [sth-bottom] names under their markers: steps of one width, one middle for marker, name and description, and a line with the same gap at both ends`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) for (const width of [1280, 768]) {
      await openCase(page, 'stepper', { adapters: [adapter], lang, viewport: { width, height: 900 } });
      const steps = await parts(section(page, adapter).locator('ol').nth(1)); expect(Math.max(...steps.map((step) => step.width)) - Math.min(...steps.map((step) => step.width))).toBeLessThan(1);
      for (const [index, step] of steps.entries()) {
        expect((step.name.start + step.name.end) / 2, `${lang} ${width} ${index}`).toBeCloseTo(step.width / 2, -0.5); expect(step.name.top).toBeGreaterThanOrEqual(32);
        if (step.hint) { expect((step.hint.start + step.hint.end) / 2).toBeCloseTo(step.width / 2, -0.5); expect(step.hint.top).toBeGreaterThanOrEqual(step.name.bottom - 1); }
        // From 8 px after this marker to 8 px before the next one, whose middle is one step and one gap further on.
        if (index < 3) { expect(step.line!.start).toBeCloseTo(step.width / 2 + 24, 0); expect(step.line!.start + step.line!.width).toBeCloseTo(step.width * 1.5 + 16 - 24, 0); expect(step.line!.top).toBe(15); }
      }
      expect(steps.at(-1)!.line).toBeNull();
    }
  });

  test(`stepper ${adapter} [sth-upright] steps below each other: at 320 px in every list, at 1280 px where the list says so, inside the page also with text of twice the size`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) for (const [width, lists] of [[320, [0, 1, 2]], [1280, [2]]] as const) {
      await openCase(page, 'stepper', { adapters: [adapter], lang, viewport: { width, height: 900 } });
      for (const index of lists) for (const [step, { marker, name, hint, line }] of (await parts(section(page, adapter).locator('ol').nth(index))).entries()) {
        const at = `${lang} ${width} list ${index} step ${step}`; expect(marker, at).toBeCloseTo(16, 0); expect(Math.abs(name.middle - marker), at).toBeLessThanOrEqual(1.5); expect(name.start, at).toBeCloseTo(48, 0);
        if (hint) { expect(hint.start, at).toBeCloseTo(48, 0); expect(hint.top, at).toBeGreaterThanOrEqual(name.bottom - 1); }
        // Through the middle of the markers, from the bottom of this one to the top of the next one.
        expect(line, at).toEqual(step === 3 ? null : { width: 2, height: expect.any(Number), start: 15, top: 32, bottom: 0 });
      }
      await page.addStyleTag({ content: ':root { font-size: 200%; }' }); expect(await overflow(page), `${lang} ${width}: text of twice the size`).toBeLessThanOrEqual(0);
    }
  });

  test(`stepper ${adapter} [sth-target] the whole step is the target of its control, marker and description included, and at least 44 px high`, async ({ page }) => {
    for (const width of [1280, 320]) {
      await openCase(page, 'stepper', { adapters: [adapter], viewport: { width, height: 900 } });
      const controls = section(page, adapter).locator('.hw-step-trigger'); await expect(controls).toHaveCount(6);
      for (const control of await controls.all()) expect(parseFloat((await computed(control, ['height'], '::after')).height!), `${width} px`).toBeGreaterThanOrEqual(44);
      const step = section(page, adapter).locator('ol').nth(1).locator('li').first(); await step.scrollIntoViewIfNeeded(); const area = await box(step);
      // The middle of the marker: under the name side by side, at the start edge below each other.
      await page.mouse.click(width === 1280 ? (area.left + area.right) / 2 : area.left + 16, area.top + 16);
      await expect(section(page, adapter).locator('output')).toHaveText('applicant'); await expect(section(page, adapter).getByRole('button', { name: 'Applicant details' })).toHaveAttribute('aria-current', 'step');
    }
  });

  test(`stepper ${adapter} [sth-keys] Tab reaches the steps one after the other, Enter chooses one and the focus stays on it, and the current step does nothing`, async ({ page }) => {
    await openCase(page, 'stepper', { adapters: [adapter] });
    const root = section(page, adapter), button = (name: string) => root.getByRole('button', { name, exact: true }), heard = root.locator('output');
    await page.keyboard.press('Tab'); await expect(button('Applicant details Completed')).toBeFocused(); await page.keyboard.press('Tab'); await expect(button('Business Completed')).toBeFocused();
    await page.keyboard.press('Tab'); await expect(button('Documents')).toBeFocused(); await expect(button('Documents')).toHaveAttribute('aria-current', 'step'); await page.keyboard.press('Enter'); await expect(heard).toHaveText('');
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Space'); await expect(heard).toHaveText('business'); await expect(button('Business')).toBeFocused(); await expect(button('Business')).toHaveAttribute('aria-current', 'step');
    // The steps after the new current one are text again, so the next stop is the first link of the last list.
    await expect(root.getByRole('button')).toHaveCount(2); await page.keyboard.press('Tab'); await expect(root.getByRole('link', { name: 'Applicant details Completed', exact: true })).toBeFocused(); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/#applicant$/);
    // An upcoming step that the application opened has its state in the name too.
    await expect(root.getByRole('link', { name: 'Review and send Not started', exact: true })).toBeVisible(); await expect(root.getByRole('link')).toHaveCount(3);
  });

  test(`stepper ${adapter} [sth-digits] the markers print the digits of the page, and a complete step keeps its tick`, async ({ page }) => {
    await openCase(page, 'stepper', { adapters: [adapter], lang: 'ar' });
    const markers = await section(page, adapter).locator('ol').nth(2).locator('li').evaluateAll((nodes) => nodes.map((node) => { const { content, maskImage } = getComputedStyle(node, '::before'); return { number: node.getAttribute('data-hw-step-number'), content, sign: maskImage !== 'none' }; }));
    expect(markers.map(({ number }) => number)).toEqual(['١', '٢', '٣', '٤']); expect(markers[0]).toMatchObject({ content: '""', sign: true });
    // An engine names the attribute or its text here, but no marker counts by itself.
    for (const { content, sign } of markers.slice(1)) { expect(content).not.toContain('counter'); expect(content).not.toBe('""'); expect(sign).toBe(false); }
  });

  test(`stepper ${adapter} [sth-forced] forced colours draw the discs, their signs and the lines`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await openCase(page, 'stepper', { adapters: [adapter] });
    const steps = section(page, adapter).locator('ol').first().locator('li'), ink = await steps.first().evaluate((node) => { const probe = document.createElement('i'); probe.style.color = 'CanvasText'; node.append(probe); const channels = getComputedStyle(probe).color.match(/\d+/g)!.slice(0, 3); probe.remove(); return `${channels.join(',')},255`; });
    for (const index of [0, 1]) {
      const area = await box(steps.nth(index)), row = await middleRow(page, await page.screenshot({ clip: { x: area.left, y: area.top, width: area.width, height: 32 } }));
      expect([row[4], row[27]], `disc of step ${index}`).toEqual([ink, ink]); expect(row.slice(10, 24).filter((colour) => colour !== ink).length, `sign of step ${index}`).toBeGreaterThan(0); expect(row.slice(-14, -2), `line of step ${index}`).toEqual(Array(12).fill(ink));
    }
  });
}
