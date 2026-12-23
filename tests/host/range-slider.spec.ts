import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, keyboardFocus, openCase, paintedColour, type Adapter } from './support';
import { besideThumb, centre, drag, EDGE, painted, reported, THUMB } from './sliders';

// range-slider: two thumbs on one track. The browser moves a thumb that is pressed; a press anywhere else on the track, and two
// thumbs at the same value, are the work of the package.
const LANGUAGES = ['en', 'ar'] as const;
const thumbs = (page: Page, adapter: Adapter, id: string) => ({ lower: page.locator(`#${adapter}-${id} input`).first(), upper: page.locator(`#${adapter}-${id} input`).last(), track: page.locator(`#${adapter}-${id} .hw-range-slider-track`) });
const values = async (page: Page, adapter: Adapter, id: string) => { const { lower, upper } = thumbs(page, adapter, id); return [Number(await lower.inputValue()), Number(await upper.inputValue())]; };
const commits = async (page: Page, adapter: Adapter, id: string) => (await reported(page, adapter, id)).filter(([kind]) => kind === 'commit').map(([, value]) => value);

// React hands the current value to the attribute too, the other adapters only to the property.
qualityCases('range-slider', { ignoreAttributes: ['value'] });

for (const lang of LANGUAGES) test(`[range-fill] one track is filled between the two thumbs (${lang})`, async ({ page }) => {
  await openCase(page, 'range-slider', { lang });
  for (const adapter of ADAPTERS) {
    const { track, lower, upper } = thumbs(page, adapter, 'price'), { width, height } = await box(track), at = (share: number) => THUMB / 2 + share * (width - THUMB), [start, end] = await painted(page, track);
    expect(Math.abs(start - (at(0.2) - THUMB / 2 - EDGE)), `${adapter} lower thumb at ${start}`).toBeLessThanOrEqual(1.5); expect(Math.abs(end - (at(0.6) + THUMB / 2 + EDGE)), `${adapter} upper thumb at ${end}`).toBeLessThanOrEqual(1.5);
    // Both inputs take the whole track.
    for (const input of [lower, upper]) expect(await box(input), adapter).toEqual(await box(track)); expect(height).toBeGreaterThanOrEqual(24);
  }
});

for (const adapter of ADAPTERS) for (const lang of LANGUAGES) {
  test(`[range-drag] ${adapter}: a dragged thumb stops at the distance, pushes nothing and is reported once (${lang})`, async ({ page }) => {
    await openCase(page, 'range-slider', { lang, adapters: [adapter] });
    const { lower, upper } = thumbs(page, adapter, 'price'); await drag(page, lower, 200, 400, 900); expect(await values(page, adapter, 'price')).toEqual([500, 600]); await expect(lower).toBeFocused(); expect(await commits(page, adapter, 'price')).toEqual([[500, 600]]);
    await drag(page, upper, 600, 1000); await drag(page, upper, 1000, 0); expect(await values(page, adapter, 'price')).toEqual([500, 600]); expect(await commits(page, adapter, 'price')).toEqual([[500, 1000], [500, 600]]);
  });

  test(`[range-press] ${adapter}: a press on the track takes the nearer thumb, which then follows the pointer (${lang})`, async ({ page }) => {
    await openCase(page, 'range-slider', { lang, adapters: [adapter] });
    const { lower, upper } = thumbs(page, adapter, 'price'); await drag(page, lower, 900); expect(await values(page, adapter, 'price')).toEqual([200, 900]); await expect(upper).toBeFocused(); expect(await commits(page, adapter, 'price')).toEqual([[200, 900]]);
    await drag(page, lower, 50, 300, 350); expect(await values(page, adapter, 'price')).toEqual([350, 900]); await expect(lower).toBeFocused(); expect(await commits(page, adapter, 'price')).toEqual([[350, 900]]);
  });

  test(`[range-equal] ${adapter}: two thumbs at one value separate in the direction of the movement (${lang})`, async ({ page }) => {
    await openCase(page, 'range-slider', { lang, adapters: [adapter] });
    const { lower, upper } = thumbs(page, adapter, 'days'); await drag(page, lower, 50, 80); expect(await values(page, adapter, 'days')).toEqual([50, 80]); await expect(upper).toBeFocused();
    await upper.fill('50'); await drag(page, lower, 50, 20); expect(await values(page, adapter, 'days')).toEqual([20, 50]); await expect(lower).toBeFocused();
    // At both ends one of them has no room, and the other one takes the movement.
    await upper.fill('100'); await lower.fill('100'); await drag(page, lower, 100, 60); expect(await values(page, adapter, 'days')).toEqual([60, 100]);
    await lower.fill('0'); await upper.fill('0'); await drag(page, lower, 0, 30); expect(await values(page, adapter, 'days')).toEqual([0, 30]);
  });

  test(`[range-order] ${adapter}: of two thumbs that lie over each other the one with more room is on top (${lang})`, async ({ page }) => {
    await openCase(page, 'range-slider', { lang, adapters: [adapter] });
    const { lower, upper } = thumbs(page, adapter, 'days'); await upper.fill('97'); await lower.fill('96'); await drag(page, lower, 96.5, 60); let [low, high] = await values(page, adapter, 'days'); expect(high).toBe(97); expect(low).toBeLessThan(70);
    await lower.fill('3'); await upper.fill('4'); await drag(page, lower, 3.5, 40); [low, high] = await values(page, adapter, 'days'); expect(low).toBe(3); expect(high).toBeGreaterThan(30);
  });

  test(`[range-stops] ${adapter}: thumbs stop at marks, by pointer, press and key (${lang})`, async ({ page }) => {
    await openCase(page, 'range-slider', { lang, adapters: [adapter] });
    const { lower, upper } = thumbs(page, adapter, 'staff'); await drag(page, lower, 30, 10); expect(await values(page, adapter, 'staff')).toEqual([0, 70]); await drag(page, lower, 90); expect(await values(page, adapter, 'staff')).toEqual([0, 100]);
    await upper.press(lang === 'ar' ? 'ArrowRight' : 'ArrowLeft'); await lower.press('ArrowUp'); expect(await values(page, adapter, 'staff')).toEqual([30, 70]); expect(await commits(page, adapter, 'staff')).toEqual([[0, 70], [0, 100], [0, 70], [30, 70]]);
    await expect(page.locator(`#${adapter}-staff .hw-range-slider-value`)).toHaveText(lang === 'ar' ? 'الفئة 30 إلى 70' : 'Group 30 to 70');
  });
}

test('[range-fixed] read-only thumbs stay where they are', async ({ page }) => {
  await openCase(page, 'range-slider');
  for (const adapter of ADAPTERS) {
    const { lower, upper } = thumbs(page, adapter, 'fixed'); await drag(page, lower, 8, 12); await drag(page, lower, 22); await upper.focus(); await page.keyboard.press('ArrowRight');
    expect(await values(page, adapter, 'fixed'), adapter).toEqual([8, 16]); expect(await reported(page, adapter, 'fixed'), adapter).toEqual([]);
  }
});

for (const lang of LANGUAGES) test(`[range-ring] the focus ring lies around the thumb that the keys move, also over the other one (${lang})`, async ({ page }) => {
  await openCase(page, 'range-slider', { lang });
  for (const adapter of ADAPTERS) {
    const { lower, upper } = thumbs(page, adapter, 'days'), ring = await paintedColour(page, await lower.evaluate((node) => getComputedStyle(node).getPropertyValue('--hw-color-focus-contrast').trim()));
    for (const input of [lower, upper]) { await keyboardFocus(page, input); expect(await besideThumb(page, input, THUMB / 2 + EDGE + 3), adapter).toEqual([ring, ring]); }
    await keyboardFocus(page, lower); await page.keyboard.press('Home'); expect(await besideThumb(page, lower, THUMB / 2 + EDGE + 3), `${adapter} at the start`).toEqual([ring, ring]); expect(await besideThumb(page, upper, THUMB / 2 + EDGE + 3), `${adapter} other thumb`).not.toContain(ring);
  }
});

test('[range-plain] without a script each input keeps a track of its own', async ({ page }) => {
  await openCase(page, 'range-slider', { adapters: ['vanilla'] });
  const { lower, upper, track } = thumbs(page, 'vanilla', 'price'); await track.evaluate((node) => { node.outerHTML = node.outerHTML.replace(/ (data-joined|style)="[^"]*"/g, ''); });
  const [first, second] = [await box(lower), await box(upper)]; expect(second.top).toBeGreaterThanOrEqual(first.bottom); await drag(page, lower, 200, 800); expect(await values(page, 'vanilla', 'price')).toEqual([800, 600]);
});

test.describe('with a finger', () => {
  test.use({ hasTouch: true });
  for (const adapter of ADAPTERS) test(`[range-touch] ${adapter}: a tap on the track takes the nearer thumb`, async ({ page, browserName }) => {
    test.skip(browserName === 'firefox', 'Playwright has no touch screen for Firefox.');
    await openCase(page, 'range-slider', { adapters: [adapter] });
    const { lower, upper } = thumbs(page, adapter, 'price'), { x, y } = await centre(lower, 850); await page.touchscreen.tap(x, y); await expect(upper).toHaveValue('850'); expect(await commits(page, adapter, 'price')).toEqual([[200, 850]]);
  });
});
