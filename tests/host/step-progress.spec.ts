import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, knownGap, middleRow, openCase, paintedColour, section, type Adapter } from './support';

// The vanilla Stepper reads and writes data-active-index on its list: with it an HTML author states the current step
// (docs/components/stepper.md). React, Vue and Angular take the same number as activeIndex and write no attribute.
const ignoreAttributes = ['data-active-index'];
qualityCases('step-progress', { ignoreAttributes });
qualityCases('step-progress-views', { ignoreAttributes });

/** The views that every progress of one adapter displays. */
const shown = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-stepper-responsive').evaluateAll((roots) => roots.map((root) =>
  [root.querySelector('ol')!.checkVisibility() ? 'list' : '', root.querySelector('.hw-stepper-mobile')!.checkVisibility() ? 'ring' : ''].filter(Boolean).join(' and ')));
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Contrast of two colours of middleRow, as WCAG 2.2 defines it. */
const contrast = (one: string, other: string) => {
  const light = (colour: string) => {
    const [red, green, blue] = colour.split(',').map((channel) => Number(channel) / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
    return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue! + 0.05;
  };
  return Math.max(light(one), light(other)) / Math.min(light(one), light(other));
};

for (const adapter of ADAPTERS) {
  test(`step-progress ${adapter} [sph-one-view] one view is displayed and named at every width: the list from 960 px, the ring below it, and always the same one when display is fixed`, async ({ page }) => {
    await openCase(page, 'step-progress', { adapters: [adapter] });
    for (const [width, view, role] of [[1280, 'list', 'list'], [960, 'list', 'list'], [959, 'ring', 'group'], [320, 'ring', 'group']] as const) {
      await page.setViewportSize({ width, height: 900 });
      expect(await shown(page, adapter), `${width} px`).toEqual([view]);
      const tree = await section(page, adapter).locator('.fixture-root').ariaSnapshot();
      expect(tree.match(/Progress of the licence request/g), `${width} px: ${tree}`).toHaveLength(1);
      await expect(section(page, adapter).getByRole(role, { name: 'Progress of the licence request' })).toBeVisible();
    }
    await openCase(page, 'step-progress-views', { adapters: [adapter] });
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await shown(page, adapter), `${width} px`).toEqual(['ring', 'ring', 'list', 'list']);
    }
  });

  test(`step-progress ${adapter} [sph-move] Continue moves the current step in both views and keeps focus, and the progress is no tab stop`, async ({ page }) => {
    await openCase(page, 'step-progress', { adapters: [adapter] });
    const root = section(page, adapter), next = root.getByRole('button', { name: 'Continue' }), steps = root.getByRole('listitem');
    await page.keyboard.press('Tab');
    await expect(root.getByRole('button', { name: 'Back' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(next).toBeFocused();
    expect(await root.locator('.hw-stepper-responsive').evaluate((node) => node.querySelectorAll('a[href], button, input, select, textarea, [tabindex]').length)).toBe(0);
    await expect(root.locator('[aria-current="step"]')).toContainText('Documents');
    await page.keyboard.press('Enter');
    await expect(root.locator('[aria-current="step"]')).toHaveCount(1);
    await expect(root.locator('[aria-current="step"]')).toContainText('Review of the answers');
    // The state is a text too: the check mark and the colour are not the only signs.
    await expect(steps.nth(2)).toContainText('Complete');
    await expect(steps.nth(4)).toContainText('Not started');
    await expect(next).toBeFocused();
    await page.setViewportSize({ width: 320, height: 900 });
    const group = root.getByRole('group', { name: 'Progress of the licence request' });
    await expect(group).toHaveText(/^\s*4\/5\s*Step 4 of 5\s*Review of the answers\s*Next: Send\s*$/);
    await page.keyboard.press('Enter');
    // The last step has no next one.
    await expect(group).toHaveText(/^\s*5\/5\s*Step 5 of 5\s*Send\s*$/);
    await expect(next).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    await expect(group).toContainText('Step 4 of 5');
  });

  test(`step-progress-views ${adapter} [sph-ring] the ring fills clockwise from the top in both directions, in the colour of its tone`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'step-progress-views', { adapters: [adapter], lang });
      const rings = section(page, adapter).locator('.hw-stepper-ring');
      const colour = (index: number, name: string) => rings.nth(index).evaluate((node, variable) => {
        const probe = document.createElement('i'); probe.style.color = `var(${variable})`; node.append(probe);
        const channels = getComputedStyle(probe).color.match(/\d+/g)!.slice(0, 3); probe.remove(); return `${channels.join(',')},255`;
      }, name);
      // Two of five steps fill 144 degrees: the right side is filled, the left side is not.
      const part = await middleRow(page, await rings.nth(0).screenshot());
      expect([part.at(-3), part[2]], `${lang}: right and left of the ring at step 2 of 5`).toEqual([await colour(0, '--hw-color-primary'), await colour(0, '--hw-color-border')]);
      const full = await middleRow(page, await rings.nth(1).screenshot());
      expect([full.at(-3), full[2]], `${lang}: right and left of the complete ring`).toEqual([await colour(1, '--hw-color-inverse'), await colour(1, '--hw-color-inverse')]);
    }
  });

  test(`step-progress-views ${adapter} [sph-ring-contrast] the filled part of the ring stands out from the rest by 3:1, in light and dark mode and in both tones`, async ({ page }) => {
    for (const mode of ['light', 'dark'] as const) {
      await openCase(page, 'step-progress-views', { adapters: [adapter], mode });
      const progress = section(page, adapter).locator('.hw-stepper-responsive').first();
      for (const tone of ['primary', 'neutral']) {
        await progress.evaluate((node: HTMLElement, value) => { node.dataset.tone = value; }, tone);
        const row = await middleRow(page, await progress.locator('.hw-stepper-ring').screenshot());
        expect(contrast(row.at(-3)!, row[2]!), `${mode}, ${tone}: ${row.at(-3)} and ${row[2]}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  test(`step-progress-views ${adapter} [sph-line] the list alone joins its markers by a line through their middle at 320 px, in both directions`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'step-progress-views', { adapters: [adapter], lang, viewport: { width: 320, height: 900 } });
      const steps = section(page, adapter).locator('.hw-stepper-responsive[data-display="list"]').first().locator('.hw-step');
      await expect(steps).toHaveCount(5);
      const lines = await steps.evaluateAll((nodes) => nodes.map((node) => {
        const line = getComputedStyle(node, '::after'), marker = getComputedStyle(node, '::before'), side = getComputedStyle(node).direction === 'rtl' ? line.right : line.left;
        return line.display === 'none' || line.content === 'none' ? null : { middle: parseFloat(side) + parseFloat(line.width) / 2, top: parseFloat(line.top), bottom: parseFloat(line.bottom), marker: parseFloat(marker.width) };
      }));
      expect(lines).toEqual([...Array.from({ length: 4 }, () => ({ middle: 16, top: 32, bottom: 0, marker: 32 })), null]);
    }
  });

  test(`step-progress ${adapter} [sph-text-size] with text of twice the size the summary moves below the ring and stays inside at 320 px`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'step-progress', { adapters: [adapter], lang, viewport: { width: 320, height: 900 } });
      const ring = section(page, adapter).locator('.hw-stepper-ring'), summary = section(page, adapter).locator('.hw-stepper-summary');
      expect((await box(summary)).top, `${lang}: beside the ring`).toBeLessThan((await box(ring)).bottom);
      await page.addStyleTag({ content: ':root { font-size: 200%; }' });
      expect((await box(summary)).top, `${lang}: below the ring`).toBeGreaterThanOrEqual((await box(ring)).bottom);
      expect(await overflow(page), `${lang}: sideways overflow`).toBeLessThanOrEqual(0);
    }
  });

  test(`step-progress-views ${adapter} [sph-forced] forced colours keep the check mark of a complete step and the lines between the markers`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await openCase(page, 'step-progress-views', { adapters: [adapter], lang: 'ar' });
    const step = section(page, adapter).locator('.hw-stepper-responsive[data-display="list"] .hw-step[data-state="complete"]').first(), ink = await step.evaluate((node) => {
      const probe = document.createElement('i'); probe.style.color = 'CanvasText'; node.append(probe); const channels = getComputedStyle(probe).color.match(/\d+/g)!.slice(0, 3); probe.remove(); return `${channels.join(',')},255`;
    });
    // The marker is 32 px wide and high, at the start edge of the step; its line runs below it.
    const area = await box(step), row = async (top: number, height: number) => middleRow(page, await page.screenshot({ clip: { x: area.right - 32, y: area.top + top, width: 32, height } }));
    const marker = await row(0, 32), line = await row(36, 16);
    expect([marker[4], marker[27]], 'the disc').toEqual([ink, ink]);
    expect(marker.slice(10, 24).filter((colour) => colour !== ink).length, 'the check mark in it').toBeGreaterThan(0);
    expect(line.flatMap((colour, index) => colour === ink ? [index] : []), 'the line').toEqual([15, 16]);
  });

  test(`step-progress-views ${adapter} [sph-forced-ring] forced colours fill the ring up to the current step, inside a thin circle`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await openCase(page, 'step-progress-views', { adapters: [adapter] });
    const rings = section(page, adapter).locator('.hw-stepper-ring');
    const [filled, empty] = [await paintedColour(page, 'Highlight'), await paintedColour(page, 'Canvas')];
    // Two steps of rounding can differ by one in a colour with opacity.
    const near = (one: string, other: string) => one.split(',').every((channel, index) => Math.abs(Number(channel) - Number(other.split(',')[index])) <= 2);
    const named = (row: string[]) => [row[2]!, row.at(-3)!].map((colour) => near(colour, filled) ? 'filled' : near(colour, empty) ? 'empty' : colour);
    const [part, full] = [await middleRow(page, await rings.nth(0).screenshot()), await middleRow(page, await rings.nth(1).screenshot())];
    // Step 2 of 5 fills the right side; the circle at the edge is there on both sides.
    expect(named(part), `step 2 of 5, ${filled} on ${empty}`).toEqual(['empty', 'filled']); expect(named(full), 'complete').toEqual(['filled', 'filled']);
    for (const edge of [part[0], part.at(-1), full[0], full.at(-1)]) expect(contrast(edge!, empty), `circle ${edge}`).toBeGreaterThanOrEqual(3);
  });

  test(`step-progress-views ${adapter} [sph-print] paper keeps the ring, the markers, the check mark and the lines`, async ({ page }) => {
    await openCase(page, 'step-progress-views', { adapters: [adapter] });
    const root = section(page, adapter), complete = root.locator('.hw-step[data-state="complete"]').first();
    expect((await computed(complete, ['mask-composite'], '::before'))['mask-composite']).toContain('exclude');
    await page.emulateMedia({ media: 'print' });
    // Without this the browser leaves out backgrounds, and all of these are backgrounds.
    for (const [selector, pseudo] of [['.hw-stepper-ring', '::before'], ['.hw-step', '::before'], ['.hw-step', '::after']] as const)
      expect((await computed(root.locator(selector).first(), ['print-color-adjust'], pseudo))['print-color-adjust'], `${selector}${pseudo}`).toBe('exact');
    // Chromium prints no mask that excludes a shape: the check mark would be missing.
    const mask = await computed(complete, ['mask-composite', 'mask-image'], '::before');
    expect(mask['mask-composite']).not.toContain('exclude'); expect(mask['mask-image']).toMatch(/^url\(.*svg.*\), radial-gradient\(/);
    expect(await computed(root.locator('.hw-step').first(), ['break-inside'])).toEqual({ 'break-inside': 'avoid' });
  });
}

test('step-progress [sph-text-size-list] with text of twice the size the list stays inside the page in every adapter, at 1280 px and alone at 320 px', async ({ page }) => {
  // Stepper lays the description of a step beside its label, so the two need the width of both.
  test.fail(true, knownGap('GAP-step-progress-all').observed);
  for (const [id, width] of [['step-progress', 1280], ['step-progress-views', 320]] as const) {
    await openCase(page, id, { viewport: { width, height: 900 } });
    await page.addStyleTag({ content: ':root { font-size: 200%; }' });
    expect.soft(await overflow(page), `${id} at ${width} px`).toBeLessThanOrEqual(0);
  }
});
