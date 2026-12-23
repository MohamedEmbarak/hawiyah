import { expect, test, type Locator, type Page } from '@playwright/test';
import { ADAPTERS, openCase, section, type Adapter } from './support';

// A finger that pushes a drawer, a sheet or a message over its edge. The browser answers with real layouts, styles and times;
// packages/core/test/swipe.test.ts has the finer cases. The last tests use the touch screen of Chromium, because only a real
// touch shows that the browser leaves the direction of the swipe to the script.
const WIDE = { width: 1280, height: 720 }, NARROW = { width: 360, height: 640 };
type Step = readonly [x: number, y: number, ms: number];
/** `count` even steps over x and y pixels. */
const steps = (x: number, y: number, count: number, ms: number): Step[] => Array.from({ length: count }, () => [x / count, y / count, ms] as const);
/** A finger that stops before it leaves has no speed. The speed is that of the last 100 milliseconds. */
const REST: Step = [0, 0, 160];

/** Puts a finger on the middle of `target`, moves it, and lets go. Returns whether the click that a browser sends then was held back. */
async function finger(target: Locator, path: readonly Step[], end: 'pointerup' | 'pointercancel' = 'pointerup'): Promise<boolean> {
  return target.evaluate(async (node, [moves, last]) => {
    const { left, top, width, height } = node.getBoundingClientRect(); let x = left + width / 2, y = top + height / 2;
    const send = (type: string) => node.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', pointerId: 7, isPrimary: true, button: type === 'pointermove' ? -1 : 0, clientX: x, clientY: y }));
    send('pointerdown');
    for (const [dx, dy, ms] of moves) { await new Promise(resolve => { setTimeout(resolve, ms); }); x += dx; y += dy; send('pointermove'); }
    send(last);
    return last === 'pointerup' && !node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1 }));
  }, [path, end] as const);
}
const offset = (panel: Locator) => panel.evaluate(node => (node as HTMLElement).style.getPropertyValue('--hw-swipe-offset'));
/** Opens a dialog of one of the two cases by the name of its button. */
async function show(root: Locator, name: string): Promise<Locator> {
  await root.getByRole('button', { name, exact: true }).click(); const dialog = root.locator('dialog[open]'); await expect(dialog, name).toBeVisible();
  await dialog.evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished))); return dialog;
}

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) test(`[SWIPE-HOST-01] ${adapter}: a drawer leaves when a finger pushes it far or fast over its edge (${lang})`, async ({ page }) => {
    await openCase(page, 'dialog-closing', { adapters: [adapter], viewport: WIDE, lang }); const root = section(page, adapter), out = lang === 'en' ? 1 : -1, name = lang === 'en' ? 'Open the drawer' : 'فتح الدرج';
    for (const [way, path] of [['far', [...steps(out * 230, 0, 6, 20), REST]], ['fast', steps(out * 70, 0, 5, 14)]] as const) {
      const drawer = await show(root, name); await finger(drawer.getByRole('heading').first(), path);
      await expect(drawer, way).toHaveCount(0); await expect(root.getByRole('button', { name, exact: true }), way).toBeFocused(); await expect(root.locator('output'), way).toHaveText(/request:swipe open:false complete:false$/);
    }
    const drawer = await show(root, name), title = drawer.getByRole('heading').first(), heard = await root.locator('output').textContent();
    for (const [way, path, end] of [
      ['not far enough', [...steps(out * 120, 0, 5, 20), REST], undefined], ['on its way back', [...steps(out * 300, 0, 5, 20), ...steps(out * -60, 0, 10, 14)], undefined],
      ['across', [...steps(0, 40, 3, 14), ...steps(out * 300, 0, 5, 14)], undefined], ['the other way', steps(out * -200, 0, 5, 14), undefined], ['ended by the browser', steps(out * 300, 0, 5, 14), 'pointercancel'],
    ] as Array<[string, Step[], 'pointercancel' | undefined]>) { await finger(title, path, end); await expect.poll(() => offset(drawer), way).toBe(''); await expect(drawer, way).toBeVisible(); await expect(drawer, way).not.toHaveAttribute('data-hw-swiping'); }
    await expect(root.locator('output')).toHaveText(heard!);
  });

  test(`[SWIPE-HOST-02] ${adapter}: a field, an area that scrolls sideways and a refused request keep the drawer, and a link does not open`, async ({ page }) => {
    await openCase(page, 'dialog-closing', { adapters: [adapter], viewport: WIDE }); const root = section(page, adapter), far = [...steps(230, 0, 6, 20), REST], drawer = await show(root, 'Open the drawer'), wide = drawer.locator('[data-wide]');
    await finger(drawer.getByRole('textbox', { name: 'Name' }), far); await expect(drawer, 'from a field').toBeVisible();
    // The area can still scroll the way the finger pulls, and then it cannot.
    await wide.evaluate(node => { node.scrollLeft = 60; }); await finger(wide, far); await expect(drawer, 'from an area that scrolls').toBeVisible();
    await drawer.getByRole('checkbox', { name: 'Keep it open' }).check(); await finger(drawer.getByText('Add the files of the request.'), far); await expect(root.locator('output')).toHaveText(/request:swipe$/); await expect.poll(() => offset(drawer)).toBe(''); await expect(drawer, 'refused').toBeVisible();
    await drawer.getByRole('checkbox', { name: 'Keep it open' }).uncheck();
    expect(await finger(drawer.getByRole('link', { name: 'Rules' }), far), 'the click after a swipe').toBe(true); await expect(drawer).toHaveCount(0); expect(new URL(page.url()).hash).toBe('');
    // A tap on the link is no swipe.
    await show(root, 'Open the drawer'); expect(await finger(drawer.getByRole('link', { name: 'Rules' }), [[2, 1, 30]]), 'a tap').toBe(false); await expect.poll(() => new URL(page.url()).hash).toBe('#rules'); await expect(drawer).toBeVisible();
    await wide.evaluate(node => { node.scrollLeft = 0; }); await finger(wide, far); await expect(drawer, 'from the start of the area').toHaveCount(0);
    // A dialog in the middle of the window has no edge.
    const dialog = await show(root, 'Open the dialog'); for (const [x, y] of [[300, 0], [-300, 0], [0, 300]] as const) await finger(dialog.getByRole('heading').first(), steps(x, y, 5, 14)); await expect(dialog).toBeVisible();
  });

  test(`[SWIPE-HOST-03] ${adapter}: a message leaves at the side of its region, and one without a button stays`, async ({ page }) => {
    for (const [position, out] of [['bottom-end', 1], ['top-start', -1]] as const) {
      await page.goto('about:blank'); await openCase(page, 'toast-swipe', { adapters: [adapter], viewport: NARROW, params: { position } }); const root = section(page, adapter), saved = root.getByText('The draft was saved.'), session = root.getByText('Your session ends in five minutes.');
      await finger(saved, steps(out * -160, 0, 5, 14)); await expect(saved, position).toBeVisible(); await finger(session, steps(out * 200, 0, 5, 14)); await expect(session, position).toBeVisible();
      await finger(saved, [...steps(out * 200, 0, 6, 20), REST]); await expect(root.locator('output'), position).toHaveText('saved'); await expect(saved, position).toBeHidden(); await expect(root.getByText('The request was sent.')).toBeVisible();
    }
  });
}

test('[SWIPE-HOST-04] every layout leaves over its own edge, and one at the lower edge by its header alone', async ({ page }) => {
  await openCase(page, 'dialog-look', { adapters: ['vanilla'], viewport: WIDE }); const root = section(page, 'vanilla'), title = (dialog: Locator) => dialog.getByRole('heading').first(), text = (dialog: Locator) => dialog.locator('.hw-dialog-body > p').first();
  for (const [name, viewport, x, y] of [['drawer start', WIDE, -300, 0], ['drawer', NARROW, 250, 0], ['drawer bottom', WIDE, 0, 200], ['sheet', NARROW, 0, 200], ['drawer sheet', NARROW, 0, 200]] as const) {
    await page.setViewportSize(viewport); const dialog = await show(root, name);
    if (y) { await finger(text(dialog), steps(x, y, 5, 14)); await expect(dialog, `${name}, from the text`).toBeVisible(); }
    await finger(title(dialog), steps(x, y, 5, 14)); await expect(dialog, name).toHaveCount(0);
  }
  // What fills a narrow window looks like a page, and a page does not leave.
  for (const name of ['drawer narrow whole', 'narrow whole', 'plain']) { const dialog = await show(root, name); for (const [x, y] of [[250, 0], [-250, 0], [0, 250]] as const) await finger(title(dialog), steps(x, y, 5, 14)); await expect(dialog, name).toBeVisible(); await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); }
});

test.describe('a touch screen', () => {
  test.use({ hasTouch: true });
  test.beforeEach(({ browserName }) => { test.skip(browserName !== 'chromium', 'only Chromium takes a touch from a test'); });
  /** A real touch: the browser itself decides whether it scrolls. */
  async function touch(page: Page, target: Locator, dx: number, dy: number): Promise<void> {
    const { x, y, width, height } = (await target.boundingBox())!, from = { x: x + Math.min(width / 2, 100), y: y + height / 2 }, session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    for (let step = 1; step <= 10; step++) { await page.waitForTimeout(16); await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + dx * step / 10, y: from.y + dy * step / 10 }] }); }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await session.detach();
  }
  test('[SWIPE-HOST-05] the browser keeps the scrolling and leaves the swipe to the drawer', async ({ page }) => {
    await openCase(page, 'dialog-look', { adapters: ['vanilla'], viewport: NARROW }); const root = section(page, 'vanilla'), long = await show(root, 'drawer long'), body = long.locator('.hw-dialog-body'), text = body.locator('p').nth(4);
    await touch(page, text, 0, -120); await expect.poll(() => body.evaluate(node => node.scrollTop)).toBeGreaterThan(60); await expect(long).toBeVisible();
    await touch(page, body.locator('p').nth(12), 200, 6); await expect(long).toHaveCount(0);
    for (const name of ['drawer bottom', 'sheet']) { const sheet = await show(root, name); await touch(page, sheet.getByRole('heading').first(), 4, 160); await expect(sheet, name).toHaveCount(0); }
  });
  for (const adapter of ADAPTERS) test(`[SWIPE-HOST-06] ${adapter}: a message leaves with a finger, and the page behind the region still scrolls`, async ({ page }: { page: Page }) => {
    await openCase(page, 'toast-swipe', { adapters: [adapter as Adapter], viewport: NARROW }); const root = section(page, adapter);
    await touch(page, root.getByText('The draft was saved.'), 180, 4); await expect(root.locator('output')).toHaveText('saved');
    await touch(page, root.getByText('The request was sent.'), 180, 4); await expect(root.locator('output')).toHaveText('saved sent'); await expect(root.getByText('Your session ends in five minutes.')).toBeVisible();
  });
});
