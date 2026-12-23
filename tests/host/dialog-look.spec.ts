import { expect, test, type Locator, type Page } from '@playwright/test';
import { ADAPTERS, box, computed, openCase, screenKeyboard, section, type Adapter, type OpenOptions } from './support';

// The case dialog-look in a browser: the width of each size, the sheets of a narrow window, what stays in view while the text
// scrolls, the place of the parts, and the movement.
const WIDE = { width: 1280, height: 800 }, NARROW = { width: 320, height: 640 };
const LANGUAGES = ['en', 'ar'] as const;

/** Opens the page without movement, so that every measure is the final one. */
async function start(page: Page, adapter: Adapter, viewport: OpenOptions['viewport'], lang: 'en' | 'ar' = 'en'): Promise<Locator> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCase(page, 'dialog-look', { adapters: [adapter], viewport, lang });
  return section(page, adapter);
}
async function show(root: Locator, name: string): Promise<Locator> {
  await root.getByRole('button', { name, exact: true }).click();
  const dialog = root.locator('dialog[open]');
  await expect(dialog, name).toBeVisible();
  return dialog;
}
const hide = async (page: Page, dialog: Locator) => { await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); };
const near = (value: number, expected: number, name: string, distance = 1) => expect(Math.abs(value - expected), `${name}: ${value} in place of ${expected}`).toBeLessThanOrEqual(distance);
/** The box of the text itself, without the space that its element may leave beside it. */
const textBox = (element: Locator) => element.evaluate(node => { const range = document.createRange(); range.selectNodeContents(node); const { left, right, top, bottom } = range.getBoundingClientRect(); return { left, right, top, bottom }; });

for (const adapter of ADAPTERS) {
  for (const lang of LANGUAGES) test(`[DIALOG-SIZE-01] ${adapter}: every size has its width in a wide, a middle and a narrow window (${lang})`, async ({ page }) => {
    const root = await start(page, adapter, WIDE, lang);
    // The widest that a dialog may be leaves 16px on both sides, a drawer 16px on one.
    const widths: Record<string, [number, number, number]> = {
      'plain': [576, 576, 288], 'small': [384, 384, 288], 'large': [768, 608, 288], 'whole': [1280, 640, 320], 'top': [576, 576, 288],
      'sheet': [576, 576, 320], 'narrow whole': [576, 576, 320], 'notice': [500, 500, 260],
      'drawer': [448, 448, 304], 'drawer start': [448, 448, 304], 'drawer bottom': [1280, 640, 320], 'drawer small': [320, 320, 304], 'drawer large': [640, 624, 304],
      'drawer whole': [1280, 640, 320], 'drawer sheet': [448, 448, 320], 'drawer narrow whole': [448, 448, 320],
    };
    for (const [index, width] of [1280, 640, 320].entries()) {
      await page.setViewportSize({ width, height: 700 });
      for (const [name, expected] of Object.entries(widths)) {
        const dialog = await show(root, name), { left, right, top, bottom, ...at } = await box(dialog), what = `${name} at ${width}px`;
        near(at.width, expected[index]!, what);
        expect(left, what).toBeGreaterThanOrEqual(0); expect(right, what).toBeLessThanOrEqual(width); expect(top, what).toBeGreaterThanOrEqual(0); expect(bottom, what).toBeLessThanOrEqual(700);
        const narrow = width < 640, sheet = narrow && name.endsWith('sheet'), full = name.includes('whole') && (narrow || name === 'whole' || name === 'drawer whole');
        if (sheet || name === 'drawer bottom') { near(bottom, 700, `${what}, lower edge`); expect(top, what).toBeGreaterThan(100); }
        else if (full) { near(at.height, 700, `${what}, height`); near(left, 0, what); }
        else if (name.startsWith('drawer')) { near(at.height, 700, `${what}, height`); near((name === 'drawer start') === (lang === 'en') ? left : width - right, 0, `${what}, its edge`); }
        else if (name !== 'top' || narrow) { near(left, (width - at.width) / 2, `${what}, beside it`); near(top, 700 - bottom, `${what}, above it`); }
        expect(await dialog.evaluate(node => node.scrollWidth - node.clientWidth), `${what}, sideways`).toBe(0);
        await hide(page, dialog);
      }
    }
  });

  test(`[DIALOG-SIZE-02] ${adapter}: a dialog at the top keeps its upper edge while it grows, up to the height of the window`, async ({ page }) => {
    const root = await start(page, adapter, WIDE);
    for (const [name, moves] of [['plain', true], ['top', false]] as const) {
      const dialog = await show(root, name), before = await box(dialog);
      for (let line = 0; line < 4; line++) await dialog.getByRole('button', { name: 'Add a line' }).click();
      const after = await box(dialog); expect(after.height, name).toBeGreaterThan(before.height + 40);
      if (moves) expect(after.top, name).toBeLessThan(before.top - 20); else { near(after.top, before.top, name); near(after.top, 80, `${name}, 10% of the window`); }
      await hide(page, dialog);
    }
    const long = await show(root, 'long top'), { top, bottom } = await box(long); near(top, 80, 'long top'); near(bottom, 720, 'long top');
  });

  test(`[DIALOG-SCROLL-01] ${adapter}: a long body scrolls between the title and the buttons, and the keyboard can scroll it`, async ({ page }) => {
    const root = await start(page, adapter, WIDE);
    for (const name of ['long', 'long notice', 'drawer long']) {
      const dialog = await show(root, name), parts = [dialog.locator('header'), dialog.locator('footer')], body = dialog.locator('.hw-dialog-body');
      const before = await Promise.all(parts.map(box)), frame = await box(dialog);
      expect(frame.height, name).toBeLessThanOrEqual(800); expect(before[1]!.bottom, `${name}: the buttons are in view`).toBeLessThanOrEqual(frame.bottom);
      // The body holds no control, so it is a stop of its own between the close button and the buttons.
      await expect(body, name).toHaveAttribute('tabindex', '0'); await expect(body, name).toHaveAccessibleName('Request details');
      await dialog.getByRole('button', { name: 'Close' }).focus(); await page.keyboard.press('Tab'); await expect(body, name).toBeFocused();
      await page.keyboard.press('End'); await expect.poll(() => body.evaluate(node => node.scrollTop + node.clientHeight >= node.scrollHeight - 1), name).toBe(true);
      expect(await Promise.all(parts.map(box)), `${name}: the title and the buttons stay`).toEqual(before);
      expect(await dialog.evaluate(node => node.scrollTop), `${name}: the dialog itself does not scroll`).toBe(0);
      await page.keyboard.press('Tab'); await expect(dialog.getByRole('button', { name: 'Add a line' }), name).toBeFocused();
      await hide(page, dialog);
    }
    const short = await show(root, 'plain'); await expect(short.locator('.hw-dialog-body')).not.toHaveAttribute('tabindex');
  });

  test(`[DIALOG-SCROLL-02] ${adapter}: in a low window, as with a zoom of 400%, the dialog scrolls as a whole`, async ({ page }) => {
    const root = await start(page, adapter, { width: 320, height: 256 });
    for (const name of ['long', 'long notice', 'drawer long']) {
      const dialog = await show(root, name), title = dialog.getByRole('heading');
      expect(await dialog.locator('.hw-dialog-body').evaluate(node => node.scrollHeight - node.clientHeight), name).toBeLessThanOrEqual(1);
      const top = (await box(title)).top; await dialog.evaluate(node => node.scrollTo(0, node.scrollHeight)); expect((await box(title)).top, name).toBeLessThan(top - 300);
      const send = await box(dialog.getByRole('button', { name: 'Send' })); expect(send.bottom, name).toBeLessThanOrEqual(256); expect(send.top, name).toBeGreaterThanOrEqual(0);
      await hide(page, dialog);
    }
  });

  for (const lang of LANGUAGES) test(`[DIALOG-LOOK-02] ${adapter}: the title, the close button, the text and the buttons of a dialog stand in line (${lang})`, async ({ page }) => {
    const root = await start(page, adapter, WIDE, lang), ltr = lang === 'en', dialog = await show(root, 'plain');
    const [frame, title, close, icon, text, footer, primary] = await Promise.all([box(dialog), textBox(dialog.getByRole('heading')), box(dialog.locator('header > button')), box(dialog.locator('header > button .hw-icon')), textBox(dialog.locator('.hw-dialog-body > p')), box(dialog.locator('footer')), box(dialog.locator('footer button').last())]);
    near(close.width, 40, 'the width of the close button'); near(close.height, 40, 'the height of the close button');
    near((icon.top + icon.bottom) / 2, (title.top + title.bottom) / 2, 'the middle of the icon and of the title', 1.5);
    near(ltr ? frame.right - icon.right : icon.left - frame.left, 25, 'from the edge to the icon'); near(ltr ? frame.right - primary.right : primary.left - frame.left, 25, 'from the edge to the last button');
    near(ltr ? title.left : title.right, ltr ? text.left : text.right, 'the start of the title and of the text');
    const lines = await dialog.evaluate(node => { const [heading, paragraph] = [node.querySelector('h2')!, node.querySelector('.hw-dialog-body > p')!].map(part => part.getBoundingClientRect()); return paragraph!.top - heading!.bottom; });
    near(lines, 12, 'between the title and the text');
    near(footer.bottom, frame.bottom - 1, 'the footer ends with the dialog');
    // The secondary button is grey, so the ground behind it is not.
    const [ground, secondary, behind] = await Promise.all([computed(dialog.locator('footer'), ['background-color']), computed(dialog.locator('footer button').first(), ['background-color']), computed(dialog, ['background-color', 'border-top-left-radius'])]);
    expect(ground['background-color']).toBe(behind['background-color']); expect(secondary['background-color']).not.toBe(ground['background-color']); expect(behind['border-top-left-radius']).toBe('12px');
    await hide(page, dialog);

    const drawer = await show(root, 'drawer'), foot = await box(drawer.locator('footer')); near(foot.bottom, 799, 'the footer of a short drawer stands at its lower edge'); await hide(page, drawer);
    await page.setViewportSize(NARROW);
    for (const name of ['plain', 'drawer', 'sheet', 'drawer bottom']) {
      const narrow = await show(root, name), [heading, paragraph, first, last] = await Promise.all([textBox(narrow.getByRole('heading')), textBox(narrow.locator('.hw-dialog-body > p')), box(narrow.locator('footer button').first()), box(narrow.locator('footer button').last())]);
      near(ltr ? heading.left : heading.right, ltr ? paragraph.left : paragraph.right, `${name}: the title and the text begin at one line`);
      expect(last.bottom, `${name}: the main action stands above the other`).toBeLessThan(first.top); near(last.width, first.width, name); near(last.left, first.left, name);
      await hide(page, narrow);
    }
  });

  test(`[DIALOG-NOTICE-01] ${adapter}: the notification shows one icon, or none and no room for it`, async ({ page }) => {
    const root = await start(page, adapter, WIDE), dialog = await show(root, 'notice'), header = dialog.locator('header');
    for (const pseudo of ['::before', '::after']) expect((await computed(header, ['content'], pseudo))['content'], pseudo).toBe('none');
    const icon = await box(header.locator('.hw-dialog-icon')); near(icon.width, 48, 'the icon'); near(icon.height, 48, 'the icon');
    const [title, frame] = [await textBox(dialog.getByRole('heading')), await box(dialog)]; near(title.left - icon.right, 16, 'beside the icon'); near(icon.left - frame.left, 28, 'before the icon');
    await hide(page, dialog);
    const without = await show(root, 'notice without icon'); await expect(without.locator('.hw-dialog-icon')).toHaveCount(0);
    for (const pseudo of ['::before', '::after']) expect((await computed(without.locator('header'), ['content'], pseudo))['content'], pseudo).toBe('none');
    const [heading, around] = [await textBox(without.getByRole('heading')), await box(without)]; near(heading.left - around.left, 28, 'the title begins where the icon would');
    await hide(page, without);
    // The tone alone gives an icon to a plain dialog too, beside the middle of the title.
    const danger = await show(root, 'danger'), [glyph, line] = [await box(danger.locator('.hw-dialog-icon')), await textBox(danger.getByRole('heading'))]; near((glyph.top + glyph.bottom) / 2, (line.top + line.bottom) / 2, 'the icon and the title', 1.5); await hide(page, danger);
    // The adapters read the kind from an attribute, so the icon has to be seen in forced colours too.
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' }); const forced = await show(root, 'notice'); expect((await computed(forced.locator('.hw-dialog-icon .hw-icon'), ['background-color']))['background-color']).not.toBe((await computed(forced, ['background-color']))['background-color']);
  });
}

test('[DIALOG-KEYBOARD-01] every layout stands with its buttons in the part of the window that the on-screen keyboard leaves free', async ({ page }) => {
  const root = await start(page, 'vanilla', NARROW);
  for (const name of ['plain', 'long', 'notice', 'long notice', 'sheet', 'long sheet', 'narrow whole', 'drawer', 'drawer long', 'drawer bottom', 'drawer sheet', 'drawer narrow whole']) {
    const dialog = await show(root, name), before = await box(dialog); await screenKeyboard(page, 340);
    await expect.poll(async () => (await box(dialog)).bottom, name).toBeLessThanOrEqual(341);
    const { top, bottom } = await box(dialog); expect(top, name).toBeGreaterThanOrEqual(0); expect((await box(dialog.getByRole('button', { name: 'Send' }))).bottom, `${name}: the buttons`).toBeLessThanOrEqual(341);
    if (name === 'plain' || name === 'notice') near(top, 340 - bottom, `${name}: in the middle of what is left`, 2); if (name === 'sheet' || name === 'drawer bottom') near(bottom, 340, `${name}: on the keyboard`);
    await screenKeyboard(page, null); await expect.poll(() => box(dialog), `${name}, afterwards`).toEqual(before);
    // The browser reports the closing in a later task.
    await hide(page, dialog); await expect.poll(() => root.locator('dialog').evaluateAll(nodes => nodes.filter(node => (node as HTMLElement).style.length).length), `${name}: nothing stays on it`).toBe(0);
  }
});

/** Where a dialog stands at the first moment of its opening, and what moves then. */
const firstMoment = (dialog: Locator) => dialog.evaluate(node => {
  const animation = node.getAnimations().find(entry => (entry as CSSAnimation).animationName === 'hw-dialog-in');
  if (!animation) return null;
  animation.pause(); animation.currentTime = 0;
  const { left, right, top, bottom } = node.getBoundingClientRect(); const { duration } = animation.effect!.getComputedTiming();
  animation.finish();
  return { left, right, top, bottom, duration };
});

test.describe('the movement', () => {
  for (const lang of LANGUAGES) test(`[DIALOG-MOTION-02] a drawer comes in from the edge at which it stands (${lang})`, async ({ page }) => {
    await openCase(page, 'dialog-look', { adapters: ['vanilla'], viewport: WIDE, lang }); const root = section(page, 'vanilla'), start = lang === 'en' ? 'left' : 'right';
    for (const [name, edge, viewport] of [['drawer', start === 'left' ? 'right' : 'left', WIDE], ['drawer start', start, WIDE], ['drawer bottom', 'bottom', WIDE], ['sheet', 'bottom', NARROW], ['drawer sheet', 'bottom', NARROW], ['drawer narrow whole', 'bottom', NARROW]] as const) {
      await page.setViewportSize(viewport); const dialog = await show(root, name), at = (await firstMoment(dialog))!;
      if (edge === 'left') expect(at.right, name).toBeLessThanOrEqual(1); else if (edge === 'right') expect(at.left, name).toBeGreaterThanOrEqual(viewport.width - 1); else expect(at.top, name).toBeGreaterThanOrEqual(viewport.height - 2);
      expect(at.duration, name).toBe(280); await hide(page, dialog);
    }
    await page.setViewportSize(WIDE); const plain = await show(root, 'plain'), rest = await box(plain), at = (await firstMoment(plain))!; expect(at.duration).toBe(180); expect(Math.abs(at.top - rest.top), 'a dialog moves a little').toBeLessThan(16); await hide(page, plain);
  });

  test('[DIALOG-MOTION-03] a drawer leaves as it came, no longer takes a press meanwhile, and turns back when it opens again', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'only a browser that keeps a closed dialog in front for a moment shows the way out');
    await openCase(page, 'dialog-look', { adapters: ['vanilla'], viewport: WIDE }); const root = section(page, 'vanilla'), dialog = root.locator('dialog').filter({ hasText: 'Request details' }).and(root.locator('[data-side="end"]:not([data-size], [data-narrow-layout], [data-surface])')).first();
    const opener = root.getByRole('button', { name: 'drawer', exact: true });
    await opener.click(); await expect(dialog).toBeVisible(); await dialog.evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished)));
    // Everything is asked within one task, because the way out takes 180 milliseconds.
    const leaving = await dialog.evaluate(async node => {
      const frame = () => new Promise(resolve => { requestAnimationFrame(resolve); });
      (node as HTMLDialogElement).close(); await frame(); await frame(); await frame();
      const half = { open: (node as HTMLDialogElement).open, display: getComputedStyle(node).display, overlay: getComputedStyle(node).getPropertyValue('overlay'), events: getComputedStyle(node).pointerEvents, left: node.getBoundingClientRect().left };
      (node as HTMLDialogElement).showModal(); await Promise.all(node.getAnimations().map(animation => animation.finished));
      const back = node.getBoundingClientRect().left;
      (node as HTMLDialogElement).close(); await frame(); await Promise.all(node.getAnimations().map(animation => animation.finished)); await frame();
      return { half, back, end: getComputedStyle(node).display };
    });
    expect(leaving.half).toMatchObject({ open: false, display: 'flex', overlay: 'auto', events: 'none' }); expect(leaving.half.left).toBeGreaterThan(832); expect(leaving.back).toBe(832); expect(leaving.end).toBe('none');
  });

  test('[DIALOG-MOTION-04] nothing moves for a reader who asked for less motion', async ({ page }) => {
    const root = await start(page, 'vanilla', WIDE);
    for (const name of ['plain', 'drawer', 'notice']) {
      await root.getByRole('button', { name, exact: true }).click(); const dialog = root.locator('dialog[open]');
      expect(await dialog.evaluate(node => node.getAnimations({ subtree: true }).length), name).toBe(0);
      expect(await dialog.evaluate(async node => { (node as HTMLDialogElement).close(); await new Promise(resolve => { requestAnimationFrame(resolve); }); return [node.getAnimations().length, getComputedStyle(node).display]; }), name).toEqual([0, 'none']);
    }
  });
});
