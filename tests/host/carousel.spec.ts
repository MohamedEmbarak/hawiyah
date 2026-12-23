import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

// The empty header and footer of an Angular card, which the stylesheet hides, are no difference.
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

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) test(`carousel ${adapter} [carousel-slides-per-view] as many slides stand side by side as there is room for, and the pages start at 0, 3 and 4 (${lang})`, async ({ page }) => {
    await openCase(page, 'carousel', { adapters: [adapter], lang, viewport: { width: 1280, height: 900 } });
    const root = row(page, adapter, 'many'), slides = root.locator('.hw-carousel-slide'), area = root.locator('.hw-carousel-viewport'), next = root.locator('[data-hw-next]'), status = root.getByRole('status'), name = (at: number, pages: number) => lang === 'ar' ? `الصفحة ${at} من ${pages}` : `Page ${at} of ${pages}`;
    const usable = () => slides.evaluateAll((items) => items.flatMap((item, index) => (item as HTMLElement).inert ? [] : [index])), shown = () => painted(page, adapter, 'many');
    /** The slides in view stand in the row from its start to its end, a gap apart, and are as wide and as high as each other. */
    const laid = async (first: number, count: number) => {
      // One reading of all boxes, and again until it is right: a slide still moves, and a window can take its new size in steps.
      await expect.poll(() => area.evaluate((node, [first, count]) => {
        const near = (one: number, other: number) => Math.abs(one - other) <= 0.5, edge = node.getBoundingClientRect(), row = [...node.querySelectorAll('.hw-carousel-slide')].slice(first, first! + count!), boxes = row.map((slide) => slide.getBoundingClientRect());
        const rtl = getComputedStyle(node).direction === 'rtl', left = boxes.at(rtl ? -1 : 0)!, right = boxes.at(rtl ? 0 : -1)!, heights = (of: Element[]) => new Set(of.map((element) => Math.round(element.getBoundingClientRect().height * 10))).size;
        return { left: near(left.left, edge.left), right: near(right.right, edge.right), widths: boxes.every(({ width }) => near(width, (edge.width - 16 * (count! - 1)) / count!)), heights: heights(row), cards: heights(row.map((slide) => slide.querySelector('.hw-card')!)) };
      }, [first, count])).toEqual({ left: true, right: true, widths: true, heights: 1, cards: 1 });
    };
    await expect(status).toHaveText(name(1, 3)); expect(await usable()).toEqual([0, 1, 2]); expect(await shown()).toEqual([0, 1, 2]); await laid(0, 3);
    await next.click(); await expect(status).toHaveText(name(2, 3)); await laid(3, 3); expect(await usable()).toEqual([3, 4, 5]); await expect.poll(shown).toEqual([3, 4, 5]); await next.click(); await expect(status).toHaveText(name(3, 3)); await laid(4, 3); expect(await usable()).toEqual([4, 5, 6]); await expect(next).toHaveAttribute('aria-disabled', 'true');
    // The page becomes narrow and wide again: the first slide in view stays.
    await page.setViewportSize({ width: 800, height: 900 }); await expect(status).toHaveText(name(3, 4)); await laid(4, 2); await page.setViewportSize({ width: 500, height: 900 }); await expect(status).toHaveText(lang === 'ar' ? 'الشريحة 5 من 7' : 'Slide 5 of 7'); await laid(4, 1); await expect(root.locator('.hw-carousel-dot:not([hidden])')).toHaveCount(7);
    await next.click(); await next.click(); await expect.poll(usable).toEqual([6]); await page.setViewportSize({ width: 1280, height: 900 }); await expect(status).toHaveText(name(3, 3)); await laid(4, 3); expect(await usable()).toEqual([4, 5, 6]);
    // The pages turn under a finger too, and where every slide has room nothing turns at all.
    await drag(page, adapter, 'many', lang === 'ar' ? -400 : 400); await expect(status).toHaveText(name(2, 3)); await expect(row(page, adapter, 'fits').locator('.hw-carousel-controls')).toBeHidden(); expect(await painted(page, adapter, 'fits')).toEqual([0, 1]);
    await page.setViewportSize({ width: 500, height: 900 }); await expect(row(page, adapter, 'fits').locator('.hw-carousel-controls')).toBeVisible(); await expect.poll(() => painted(page, adapter, 'fits')).toEqual([0]);
  });

  for (const lang of ['en', 'ar'] as const) test(`carousel ${adapter} [carousel-slides-per-view] the start of the next slide shows at the end of the row, and a press on it turns a page (${lang})`, async ({ page }) => {
    await openCase(page, 'carousel', { adapters: [adapter], lang, viewport: { width: 900, height: 900 } });
    const root = row(page, adapter, 'peek'), slides = root.locator('.hw-carousel-slide'), area = await box(root.locator('.hw-carousel-viewport')), status = root.getByRole('status'), name = (at: number) => lang === 'ar' ? `الصفحة ${at} من 3` : `Page ${at} of 3`;
    /** How much of a slide lies in the row. */
    const part = async (index: number) => { const { left, right } = await box(slides.nth(index)); return Math.round(Math.min(right, area.right) - Math.max(left, area.left)); };
    expect(await painted(page, adapter, 'peek')).toEqual([0, 1, 2]); expect(await part(2)).toBe(24); await expect(slides.nth(2)).toHaveAttribute('inert', ''); await expect(slides.nth(2)).toHaveAttribute('aria-hidden', 'true');
    const strip = { x: lang === 'ar' ? area.left + 12 : area.right - 12, y: (area.top + area.bottom) / 2 }; await page.mouse.click(strip.x, strip.y); await expect(status).toHaveText(name(2)); await expect.poll(() => painted(page, adapter, 'peek')).toEqual([2, 3, 4]); await expect.poll(() => part(4)).toBe(24);
    // After the last page nothing stands there, and a press does nothing.
    await page.mouse.click(strip.x, strip.y); await expect(status).toHaveText(name(3)); await expect.poll(() => painted(page, adapter, 'peek')).toEqual([4, 5]); await page.mouse.click(strip.x, strip.y); await expect(status).toHaveText(name(3));
  });
}

test('[carousel-slides-per-view] where no script runs the row has the same layout', async ({ page, browser, baseURL }) => {
  await openCase(page, 'carousel', { viewport: { width: 1280, height: 900 } }); const source = await page.content();
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL }), still = await context.newPage(); await still.route('**/still.html', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: source })); await still.goto('/still.html');
  for (const [width, count] of [[1280, 3], [800, 2], [500, 1]] as const) {
    await still.setViewportSize({ width, height: 900 });
    for (const adapter of ADAPTERS) { const area = await box(row(still, adapter, 'many').locator('.hw-carousel-viewport')), slide = await box(row(still, adapter, 'many').locator('.hw-carousel-slide').first()); expect.soft(Math.abs(slide.width - (area.width - 16 * (count - 1)) / count), `${adapter} ${width}`).toBeLessThanOrEqual(0.5); expect.soft(slide.left, `${adapter} ${width}`).toBe(area.left); await expect.soft(row(still, adapter, 'fits').locator('.hw-carousel-controls'), `${adapter} ${width}`).toBeVisible({ visible: count === 1 }); }
  }
  await context.close();
});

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
