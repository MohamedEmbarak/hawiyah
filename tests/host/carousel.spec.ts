import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

qualityCases('carousel');

const row = (page: Page, adapter: Adapter, id: string) => section(page, adapter).locator(`[data-row="${id}"] .hw-carousel`);
interface Place { x: number; y: number }
/** The slides that lie in the visible part of the row, by position, with at least a pixel. */
const painted = (page: Page, adapter: Adapter, id: string) => row(page, adapter, id).evaluate((root) => {
  const area = root.querySelector('.hw-carousel-viewport')!.getBoundingClientRect();
  return [...root.querySelectorAll('.hw-carousel-slide')].flatMap((slide, index) => { const { left, right } = slide.getBoundingClientRect(); return getComputedStyle(slide).visibility === 'visible' && right > area.left + 1 && left < area.right - 1 ? [index] : []; });
});
/** Pointer events of a finger, in the page: every browser gets them, but none scrolls or clicks because of them. */
const drag = (page: Page, adapter: Adapter, id: string, distance: number, end = true) => row(page, adapter, id).locator('.hw-carousel-viewport').evaluate(async (area, [distance, end]) => {
  const { left, top, width, height } = area.getBoundingClientRect(), from = left + width / 2, y = top + height / 2;
  const send = (type: string, x: number) => area.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', pointerId: 7, button: 0, clientX: x, clientY: y }));
  send('pointerdown', from); for (let step = 1; step <= 10; step += 1) { send('pointermove', from + (distance as number) * step / 10); await new Promise((done) => { setTimeout(done, 20); }); }
  if (end) send('pointerup', from + (distance as number));
}, [distance, end] as const);

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) test(`carousel ${adapter} [carousel-swipe] the row follows a finger with the slide beside it, and turns in the direction of the text (${lang})`, async ({ page }) => {
    await openCase(page, 'carousel', { adapters: [adapter], lang, viewport: { width: 900, height: 700 } });
    const root = row(page, adapter, 'one'), slides = root.locator('.hw-carousel-slide'), area = root.locator('.hw-carousel-viewport'), status = root.getByRole('status'), sign = lang === 'ar' ? 1 : -1;
    expect(await computed(area, ['touch-action'])).toEqual({ 'touch-action': 'pan-y pinch-zoom' }); expect(await painted(page, adapter, 'one')).toEqual([0]);
    const start = await box(slides.nth(0)); await drag(page, adapter, 'one', sign * 120, false); await expect(root).toHaveAttribute('data-hw-swiping', '');
    expect(Math.abs((await box(slides.nth(0))).left - start.left - sign * 120)).toBeLessThanOrEqual(1); expect(await painted(page, adapter, 'one')).toEqual([0, 1]);
    // The slide beside it shows, and no control in it can be reached.
    await expect(slides.nth(1)).toHaveAttribute('inert', ''); await expect(slides.nth(1)).toHaveAttribute('aria-hidden', 'true'); await page.evaluate(() => document.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 7, pointerType: 'touch' })));
    await expect.poll(async () => (await box(slides.nth(0))).left).toBe(start.left); await expect(status).toHaveText(lang === 'ar' ? 'الشريحة 1 من 4' : 'Slide 1 of 4');
    await drag(page, adapter, 'one', sign * 300); await expect(status).toHaveText(lang === 'ar' ? 'الشريحة 2 من 4' : 'Slide 2 of 4'); await expect.poll(() => painted(page, adapter, 'one')).toEqual([1]); await expect.poll(async () => (await box(slides.nth(1))).left).toBe(start.left);
    await drag(page, adapter, 'one', sign * -300); await expect.poll(() => painted(page, adapter, 'one')).toEqual([0]); await drag(page, adapter, 'one', sign * -300); await expect(status).toHaveText(lang === 'ar' ? 'الشريحة 1 من 4' : 'Slide 1 of 4');
  });

  test(`carousel ${adapter} [carousel-swipe] with reduced motion the row follows the finger and settles at once`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await openCase(page, 'carousel', { adapters: [adapter] });
    const root = row(page, adapter, 'one'), slide = root.locator('.hw-carousel-slide').first(), start = await box(slide);
    await drag(page, adapter, 'one', -100, false); expect(Math.abs((await box(slide)).left - start.left + 100)).toBeLessThanOrEqual(1);
    expect(await root.evaluate(async (node) => { document.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 7, pointerType: 'touch' })); await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }); return Math.round(node.querySelector('.hw-carousel-slide')!.getBoundingClientRect().left * 10) / 10; })).toBe(start.left);
  });
}

test.describe('touch', () => {
  test.use({ hasTouch: true }); test.skip(({ browserName }) => browserName !== 'chromium', 'only Chromium lets a test move a finger');
  /** A finger as the browser gets it from the screen: it decides itself between scrolling, a tap and pointer events. */
  async function swipe(page: Page, from: Place, to: Place): Promise<void> {
    const session = await page.context().newCDPSession(page), send = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: Place[]) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', [from]); for (let step = 1; step <= 8; step += 1) { await send('touchMove', [{ x: from.x + (to.x - from.x) * step / 8, y: from.y + (to.y - from.y) * step / 8 }]); await page.waitForTimeout(16); }
    // The finger rests, because a tap on a page that still moves only stops it.
    await page.waitForTimeout(200); await send('touchEnd', []);
  }

  for (const adapter of ADAPTERS) test(`carousel ${adapter} [carousel-swipe] a finger on a link turns the slide without following it, a tap follows it, and the page still scrolls`, async ({ page }) => {
    await openCase(page, 'carousel', { adapters: [adapter], viewport: { width: 400, height: 600 } }); await page.addStyleTag({ content: 'body { padding-block-end: 100rem; }' });
    const root = row(page, adapter, 'one'), status = root.getByRole('status'), link = await box(root.getByRole('link').first()), at = { x: link.left + 60, y: (link.top + link.bottom) / 2 };
    await swipe(page, { x: at.x + 100, y: at.y }, { x: at.x - 60, y: at.y + 5 }); await expect(status).toHaveText('Slide 2 of 4'); expect(new URL(page.url()).hash).toBe('');
    await expect.poll(() => painted(page, adapter, 'one')).toEqual([1]); await page.touchscreen.tap(at.x, at.y); await expect.poll(() => new URL(page.url()).hash).toBe('#story-2');
    const top = await page.evaluate(() => scrollY); await swipe(page, at, { x: at.x - 10, y: at.y - 120 }); await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top + 50); await expect(status).toHaveText('Slide 2 of 4');
  });
});
