import { expect, test, type Page } from '@playwright/test';
import { box, computed, openCase } from './support';

/* The rules of foundations.css that several components share (apps/fixture-host/src/cases/shared-rules.ts). */

const adapters = ['vanilla'] as const;
const look = (page: Page, name: string) => page.locator(`[data-look="${name}"]`);
const mark = (page: Page, name: string) => look(page, name).locator('.hw-indicator-mark');
const values = (page: Page, probe: string) => page.locator(`[data-probe="${probe}"]`).evaluate((node) => ['--hw-on-color', '--hw-on-color-hover', '--hw-on-color-pressed'].map((name) => getComputedStyle(node).getPropertyValue(name).trim()));
/** The contrast of the text of a coloured surface at rest and on its two tints, as they are painted. */
const contrast = (page: Page, probe: string) => page.locator(`[data-probe="${probe}"]`).evaluate((node) => {
  const element = node as HTMLElement, canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const paint = (...fills: string[]) => { context.clearRect(0, 0, 1, 1); for (const fill of fills) { context.fillStyle = fill; context.fillRect(0, 0, 1, 1); } return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const luminance = (rgb: number[]) => rgb.map((value) => value / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index]!, 0);
  const surface = getComputedStyle(element.parentElement!).backgroundColor;
  element.style.color = 'var(--hw-on-color)';
  const text = getComputedStyle(element).color;
  return ['transparent', 'var(--hw-on-color-hover)', 'var(--hw-on-color-pressed)'].map((tint) => {
    element.style.backgroundColor = tint;
    const under = getComputedStyle(element).backgroundColor, [low, high] = [luminance(paint(surface, under, text)), luminance(paint(surface, under))].sort((a, b) => a - b);
    return { ratio: (high! + 0.05) / (low! + 0.05), fill: paint(surface, under).join() };
  });
});

for (const dir of ['ltr', 'rtl'] as const)
  test(`shared-rules [mark-place] the mark stands on the upper end corner and never makes its parent larger (${dir})`, async ({ page }) => {
    await openCase(page, 'shared-rules', { lang: dir === 'rtl' ? 'ar' : 'en', adapters });
    const bare = await box(look(page, 'none'));
    const long = (await box(mark(page, 'long'))).width;
    expect(long).toBeGreaterThan(18);
    for (const [name, height, width] of [['count', 18, 18], ['badge', 18, 18], ['long', 18, long], ['badge-long', 18, long], ['dot', 10, 10]] as const) {
      const parent = await box(look(page, name)), own = await box(mark(page, name));
      expect([parent.width, parent.height, parent.top], name).toEqual([bare.width, bare.height, bare.top]);
      expect([own.height, own.width], name).toEqual([height, width]);
      // A quarter of the mark stands outside, above and at the end of the line.
      expect(parent.top - own.top, name).toBeCloseTo(own.height / 4, 0);
      expect(dir === 'ltr' ? own.right - parent.right : parent.left - own.left, name).toBeCloseTo(own.width / 4, 0);
    }
  });

for (const dir of ['ltr', 'rtl'] as const)
  test(`shared-rules [mark-parent] the mark stays with its icon, also in a browser without :has() (${dir})`, async ({ page }) => {
    const place = async (name: string) => {
      const icon = await box(look(page, name).locator('.hw-icon')), own = await box(mark(page, name));
      return { gap: dir === 'ltr' ? own.left - icon.right : icon.left - own.right, middle: own.top + own.height / 2, top: icon.top, bottom: icon.bottom };
    };
    await openCase(page, 'shared-rules', { lang: dir === 'rtl' ? 'ar' : 'en', adapters });
    // On the corner of the link, which is as large as its icon.
    const corner = await place('link');
    expect(corner.gap).toBeLessThan(-10); expect(corner.middle).toBeCloseTo(corner.top + 4.5, 0);
    // The sheet as Firefox 120 reads it, the oldest browser of the library: it drops what it does not know.
    await page.route('**/*.css', async (route) => {
      const response = await route.fetch(), css = await response.text(), old = css.replace(/[^{}]*:has\(> \.hw-indicator-mark\)[^{]*\{[^}]*\}/, '').replace(/@supports not selector\(:has\(\*\)\)/, '@media all');
      await route.fulfill({ response, body: old });
    });
    await page.reload(); await expect(mark(page, 'link')).toBeVisible();
    expect(await computed(look(page, 'link'), ['position'])).toEqual({ position: 'static' });
    const line = await place('link');
    expect(line.gap).toBeGreaterThanOrEqual(0); expect(line.gap).toBeLessThanOrEqual(16);
    expect(line.middle).toBeGreaterThan(line.top); expect(line.middle).toBeLessThan(line.bottom);
    // A button has its place from its own sheet, so its mark stands on the corner in every browser.
    const button = await box(look(page, 'button')), own = await box(mark(page, 'button'));
    expect(button.top - own.top).toBeGreaterThan(0); expect(dir === 'ltr' ? own.right - button.right : button.left - own.left).toBeGreaterThan(0);
  });

test('shared-rules [mark-forced] forced colours give the mark an edge and keep its size', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
  await page.emulateMedia({ forcedColors: 'active' });
  await openCase(page, 'shared-rules', { adapters });
  for (const [name, side] of [['count', 18], ['badge', 18], ['dot', 10]] as const) {
    expect(await computed(mark(page, name), ['border-top-width', 'border-top-style']), name).toEqual({ 'border-top-width': '1px', 'border-top-style': 'solid' });
    expect((await box(mark(page, name))).height, name).toBe(side);
  }
});

for (const mode of ['light', 'dark'] as const)
  test(`shared-rules [on-color] a coloured surface and the footer colour what stands on them, a light card and a menu take it back (${mode})`, async ({ page }) => {
    await openCase(page, 'shared-rules', { mode, adapters });
    for (const name of ['card', 'menu', 'footer-hawiyah']) expect(await values(page, name), name).toEqual(['', '', '']);
    for (const name of ['surface', 'footer']) {
      expect((await values(page, name)).every(Boolean), name).toBe(true);
      const states = await contrast(page, name);
      for (const [index, { ratio }] of states.entries()) expect(ratio, `${name} ${['at rest', 'under the pointer', 'pressed'][index]}`).toBeGreaterThanOrEqual(4.5);
      // Each state is a colour of its own.
      expect(new Set(states.map(({ fill }) => fill)).size, name).toBe(3);
    }
  });

test('shared-rules [edges] what stays at the edges of the window does not cover the heading of a link or the control in focus', async ({ page }) => {
  await openCase(page, 'shared-rules', { adapters, viewport: { width: 1000, height: 600 } });
  const root = page.locator('html');
  expect(await computed(root, ['scroll-padding-top', 'scroll-padding-bottom'])).toEqual({ 'scroll-padding-top': '0px', 'scroll-padding-bottom': '0px' });
  await page.evaluate(() => { for (const [name, size] of [['--hw-sticky-offset', '64px'], ['--hw-floating-offset', '40px'], ['--hw-cookie-consent-size', '120px'], ['--hw-floating-block-size', '56px']] as const) document.documentElement.style.setProperty(name, size); });
  // At the bottom the larger of the two bars counts, and the floating button stands above it.
  expect(await computed(root, ['scroll-padding-top', 'scroll-padding-bottom'])).toEqual({ 'scroll-padding-top': '64px', 'scroll-padding-bottom': '176px' });
  await page.evaluate(() => { location.hash = '#below'; });
  await expect.poll(async () => (await box(page.locator('#below'))).top).toBeCloseTo(64, 0);
  await page.locator('#next').evaluate((link) => { window.scrollTo(0, 0); link.scrollIntoView({ block: 'end' }); });
  expect((await box(page.locator('#next'))).bottom).toBeCloseTo(600 - 176, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('#next').focus();
  const focused = await box(page.locator('#next'));
  // One pixel for the fractions of a scroll position.
  expect(focused.top).toBeGreaterThanOrEqual(63); expect(focused.bottom).toBeLessThanOrEqual(600 - 176 + 1);
});

test('shared-rules [page-behind] the page behind a dialog stands still on the screen and is whole on paper', async ({ page }) => {
  await openCase(page, 'shared-rules', { adapters });
  const root = page.locator('html'), overflow = async () => (await computed(root, ['overflow-y']))['overflow-y'];
  expect(await overflow()).toBe('visible');
  await root.evaluate((node) => node.setAttribute('data-hw-scroll-locked', ''));
  expect(await computed(root, ['overflow-y', 'scrollbar-gutter'])).toEqual({ 'overflow-y': 'hidden', 'scrollbar-gutter': 'auto' });
  await root.evaluate((node) => node.setAttribute('data-hw-scroll-locked', 'gutter'));
  expect(await computed(root, ['overflow-y', 'scrollbar-gutter'])).toEqual({ 'overflow-y': 'hidden', 'scrollbar-gutter': 'stable' });
  await page.emulateMedia({ media: 'print' });
  expect(await overflow()).toBe('visible');
});
