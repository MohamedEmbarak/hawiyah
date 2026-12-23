import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { NARROW, reported, WIDE } from './request-parts';
import { ADAPTERS, box, keyboardFocus, openCase, section, type Adapter } from './support';

qualityCases('toast-region');

const region = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-toast-region');
const toasts = (page: Page, adapter: Adapter) => region(page, adapter).locator('.hw-toast:visible');
const ids = (page: Page, adapter: Adapter) => toasts(page, adapter).evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).dataset.hwToast));
/** A message moves while it comes in. */
const settled = (page: Page, adapter: Adapter) => region(page, adapter).evaluate(async (node) => { await Promise.all(node.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined))); });
const place = (page: Page, adapter: Adapter, attributes: Record<string, string>) =>
  region(page, adapter).evaluate((node, values) => { for (const name of ['data-position', 'data-variant']) if (values[name]) node.setAttribute(name, values[name]); else node.removeAttribute(name); }, attributes);

const POSITIONS = ['top-start', 'top-center', 'top-end', 'bottom-start', 'bottom-center', 'bottom-end', 'inline'] as const;
const GUTTER = 20, WIDTH = 400;

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const)
    test(`toast-region ${adapter} [TOAST-PLACE-01] ${lang}: the messages stand at each of the seven positions, at 320 and 1280 px`, async ({ page }) => {
      await openCase(page, 'toast-region-fixed', { adapters: [adapter], lang });
      for (const viewport of [NARROW, WIDE]) {
        await page.setViewportSize(viewport);
        const inner = await page.evaluate(() => document.documentElement.clientWidth);
        for (const position of [undefined, ...POSITIONS]) {
          await place(page, adapter, position ? { 'data-position': position } : {});
          await settled(page, adapter);
          const [first, last] = [await box(toasts(page, adapter).first()), await box(toasts(page, adapter).last())], name = `${viewport.width}: ${position ?? 'without a position'}`;
          if (position === 'inline') {
            expect(await region(page, adapter).evaluate((node) => getComputedStyle(node).position), name).toBe('static');
            const frame = await box(region(page, adapter));
            expect([first.left, first.right, first.top], name).toEqual([frame.left, frame.right, frame.top]);
            continue;
          }
          const [edge = 'top', side = 'end'] = (position ?? 'top-end').split('-');
          expect(first.width, name).toBeCloseTo(Math.min(WIDTH, inner - 2 * GUTTER), 0);
          if (edge === 'top') expect(first.top, name).toBeCloseTo(GUTTER, 0); else expect(viewport.height - last.bottom, name).toBeCloseTo(GUTTER, 0);
          const [left, right] = [first.left, inner - first.right], start = lang === 'ar' ? right : left, end = lang === 'ar' ? left : right;
          if (viewport.width < 576) expect([left, right].map(Math.round), name).toEqual([GUTTER, GUTTER]);
          else if (side === 'center') expect(Math.abs(left - right), name).toBeLessThanOrEqual(1);
          else { expect(side === 'start' ? start : end, name).toBeCloseTo(GUTTER, 0); expect(side === 'start' ? end : start, name).toBeGreaterThan(400); }
        }
      }
    });

  test(`toast-region ${adapter} [TOAST-PLACE-02] the urgent message comes first, also where not all of them fit, and the others keep their order`, async ({ page }) => {
    await openCase(page, 'toast-region-fixed', { adapters: [adapter], viewport: { width: 844, height: 220 } });
    await settled(page, adapter);
    expect(await ids(page, adapter)).toEqual(['failed', 'saved', 'reminder', 'review']);
    for (const position of ['top-end', 'bottom-end']) {
      await place(page, adapter, { 'data-position': position });
      const urgent = await box(toasts(page, adapter).first()), frame = await region(page, adapter).evaluate((node) => ({ top: node.getBoundingClientRect().top, bottom: node.getBoundingClientRect().bottom, scrolls: node.scrollHeight > node.clientHeight, sideways: node.scrollWidth > node.clientWidth }));
      expect(urgent.top, position).toBeGreaterThanOrEqual(0); expect(urgent.bottom, position).toBeLessThanOrEqual(220);
      expect(frame.top, position).toBeGreaterThanOrEqual(0); expect(frame.bottom, position).toBeLessThanOrEqual(220); expect([frame.scrolls, frame.sideways], position).toEqual([true, false]);
    }
  });

  test(`toast-region ${adapter} [TOAST-PLACE-03] a header that stays at the top moves the messages of every fixed variant down, and those at the bottom keep clear of it`, async ({ page }) => {
    await openCase(page, 'toast-region-fixed', { adapters: [adapter], viewport: { width: 1280, height: 400 } });
    const tops: number[] = [];
    for (const offset of ['', '72px']) for (const variant of ['default', 'banner']) {
      await page.evaluate((value) => document.documentElement.style.setProperty('--hw-toast-header-offset', value), offset);
      await place(page, adapter, { 'data-variant': variant });
      await settled(page, adapter);
      tops.push(Math.round((await box(toasts(page, adapter).first())).top));
    }
    expect(tops).toEqual([20, 80, 72, 72]);
    await place(page, adapter, { 'data-position': 'bottom-end' });
    expect((await box(toasts(page, adapter).first())).top).toBeGreaterThanOrEqual(71);
  });

  test(`toast-region ${adapter} [TOAST-PLACE-04] without a message the region covers nothing, so what lies under it can be pressed`, async ({ page }) => {
    await openCase(page, 'toast-region-fixed', { adapters: [adapter], viewport: WIDE });
    while (await toasts(page, adapter).count()) { const left = await toasts(page, adapter).count(); await toasts(page, adapter).first().getByRole('button').click(); await expect(toasts(page, adapter)).toHaveCount(left - 1); }
    for (const position of ['top-end', 'bottom-center']) { await place(page, adapter, { 'data-position': position }); expect((await box(region(page, adapter))).height, position).toBe(0); }
  });

  test(`toast-region ${adapter} [TOAST-PLACE-05] a message comes from its edge of the window, and stands still when the reader wants no movement`, async ({ page }) => {
    await openCase(page, 'toast-region-fixed', { adapters: [adapter], viewport: WIDE });
    const entrance = () => toasts(page, adapter).first().evaluate((node) => {
      const [animation] = node.getAnimations();
      if (!animation) return 'none';
      animation.pause(); animation.currentTime = 0;
      const [, y = '0px'] = getComputedStyle(node).translate.split(' '), opacity = getComputedStyle(node).opacity;
      return `${opacity} ${parseFloat(y) < 0 ? 'from above' : parseFloat(y) > 0 ? 'from below' : 'in place'}`;
    });
    const again = (attributes: Record<string, string>) => region(page, adapter).evaluate((node, values) => { node.style.display = 'none'; node.getBoundingClientRect(); for (const [name, value] of Object.entries(values)) node.setAttribute(name, value); node.style.display = ''; }, attributes);
    for (const [position, expected] of [['top-center', '0 from above'], ['bottom-center', '0 from below'], ['inline', '0 in place']] as const) { await again({ 'data-position': position }); expect(await entrance(), position).toBe(expected); }
    await page.emulateMedia({ reducedMotion: 'reduce' }); await again({ 'data-position': 'top-end' }); expect(await entrance()).toBe('none');
  });

  test(`toast-region ${adapter} [TOAST-ACTION-03] an action stands under the words of its message, and at the end of the line where the message is wide enough`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) for (const viewport of [NARROW, WIDE]) {
      await openCase(page, 'toast-region', { adapters: [adapter], lang, viewport }); await settled(page, adapter);
      const inner = (await box(toasts(page, adapter).first())).width;
      for (const id of ['archived', 'sent']) {
        const toast = region(page, adapter).locator(`[data-hw-toast="${id}"]`), name = `${lang} ${viewport.width} ${id}`;
        const [frame, title, words, action, dismiss] = [await box(toast), await box(toast.locator('strong')), await box(toast.locator('.hw-toast-content')), await box(toast.locator('[data-hw-toast-action]')), await box(toast.locator('[data-hw-dismiss]'))];
        const start = (part: { left: number; right: number }) => lang === 'ar' ? frame.right - part.right : part.left - frame.left, end = (part: { left: number; right: number }) => lang === 'ar' ? frame.right - part.left : part.right - frame.left;
        if (inner < 640) { expect(action.top, name).toBeGreaterThanOrEqual(words.bottom); expect(start(action), name).toBeCloseTo(start(words), 0); }
        else {
          expect(start(action), name).toBeGreaterThan(end(words)); expect(end(action), name).toBeLessThan(start(dismiss));
          expect(Math.abs((action.top + action.bottom) / 2 - (title.top + title.bottom) / 2), name).toBeLessThanOrEqual(1.5);
        }
      }
    }
  });

  test(`toast-region ${adapter} [TOAST-ACTION-04] the recipe: Undo reports the message, the application takes it away and the focus goes on to the next one`, async ({ page }) => {
    await openCase(page, 'toast-region', { adapters: [adapter] });
    const undo = toasts(page, adapter).getByRole('button', { name: 'Undo', exact: true });
    await expect(undo).toHaveAccessibleDescription('Request archived Request 1042 is in the archive.');
    await expect(toasts(page, adapter).getByRole('link', { name: 'View request', exact: true })).toHaveAccessibleDescription('Request sent The answer comes within three working days.');
    await keyboardFocus(page, undo); await page.keyboard.press('Enter');
    await expect.poll(() => ids(page, adapter)).toEqual(['failed', 'sent', 'expires', 'maintenance']);
    expect(await reported(page, adapter)).toEqual([{ action: 'archived' }]);
    await expect(toasts(page, adapter).getByRole('button', { name: 'Dismiss: Request sent', exact: true })).toBeFocused();
  });
}
