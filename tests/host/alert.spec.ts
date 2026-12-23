import { expect, test, type Locator, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { accessibilityTree, clipped, doubleTextSize, findRoles, inChromium, NARROW, reported, WIDE, type TreeNode } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

const message = (page: Page, adapter: Adapter, id: string) => {
  const root = page.locator(`#${adapter}-${id}`);
  return { root, icon: root.locator('> .hw-alert-icon'), title: root.locator('.hw-alert-title'), text: root.locator('.hw-alert-text'), actions: root.locator('.hw-alert-actions'), buttons: root.locator('.hw-alert-actions button'), close: root.locator('> .hw-alert-dismiss') };
};
/** The first line of the text of an element, relative to the viewport. */
const firstLine = (locator: Locator) => locator.evaluate((node) => {
  const words = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), range = document.createRange(); let text = words.nextNode()!;
  while (!text.textContent!.trim()) text = words.nextNode()!;
  range.setStart(text, 0); range.setEnd(text, 1); const { left, right, top, bottom } = range.getBoundingClientRect(); return { left, right, middle: (top + bottom) / 2 };
});
const middle = async (locator: Locator) => { const { top, bottom } = await box(locator); return (top + bottom) / 2; };
const names = (tree: readonly TreeNode[], ...roles: string[]) => findRoles(tree, ...roles).map(({ name }) => name.trim());
/** The names of the controls that Tab reaches from the first of them on. */
const tabStops = async (page: Page, first: Locator, count: number) => {
  const read = () => page.evaluate(() => (document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent)!.trim()); await first.focus(); const stops = [await read()];
  for (let step = 1; step < count; step++) { await page.keyboard.press('Tab'); stops.push(await read()); }
  return stops;
};

qualityCases('alert');
qualityCases('alert-compact');
qualityCases('alert-page');

for (const adapter of ADAPTERS) {
  test(`alert ${adapter} [ALERT-20] the icon and the close button stand on the first line of the text, and neither makes a message of one line higher`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'alert', { adapters: [adapter], lang }); const rtl = lang === 'ar';
      for (const id of ['line', 'line-close', 'heading', 'actions-close', 'danger-outline', 'danger-minimal']) {
        const { root, icon, text, close } = message(page, adapter, id), line = await firstLine(text), glyph = await box(icon), whole = await box(root);
        expect(Math.abs(await middle(icon) - line.middle), `${lang} ${id}: the icon on the line`).toBeLessThanOrEqual(1.5); expect([glyph.width], `${lang} ${id}`).toEqual([20]);
        expect(rtl ? glyph.left - line.right : line.left - glyph.right, `${lang} ${id}: the icon before the text`).toBeGreaterThanOrEqual(8);
        if (await close.count()) { expect(Math.abs(await middle(close) - line.middle), `${lang} ${id}: the close button on the line`).toBeLessThanOrEqual(1.5); const button = await box(close); expect([button.width, button.height], `${lang} ${id}`).toEqual([40, 40]); expect(rtl ? button.left - whole.left : whole.right - button.right, `${lang} ${id}: at the end`).toBeLessThanOrEqual(12); }
      }
      expect((await box(message(page, adapter, 'line-close').root)).height, lang).toBeCloseTo((await box(message(page, adapter, 'line').root)).height, 0);
      expect(await message(page, adapter, 'no-icon').icon.count(), lang).toBe(0);
    }
  });

  test(`alert ${adapter} [ALERT-21] a title is a line of its own, of the same height as a heading or as none, and copied text keeps both lines`, async ({ page }) => {
    await openCase(page, 'alert', { adapters: [adapter] });
    const [heading, paragraph] = ['heading', 'paragraph'].map((id) => message(page, adapter, id)); expect((await box(heading!.root)).height).toBeCloseTo((await box(paragraph!.root)).height, 0);
    expect(await Promise.all([heading!, paragraph!].map(({ title }) => title.evaluate((node) => node.localName)))).toEqual(['h3', 'p']); expect(await computed(heading!.title, ['font-size', 'line-height', 'color'])).toEqual(await computed(paragraph!.title, ['font-size', 'line-height', 'color']));
    for (const { text } of [heading!, paragraph!]) expect(await text.evaluate((node) => { getSelection()!.selectAllChildren(node); return String(getSelection()); })).toMatch(/^Request HW-1024 was returned\s*\n\s*Add the missing page of the contract\.\s*$/);
  });

  test(`alert ${adapter} [ALERT-22] what a screen reader finds: the word for the tone, the title, the message and its buttons, and headings only where one is asked for`, async ({ page }) => {
    test.skip(!inChromium(page), 'only Chromium hands out its accessibility tree');
    await openCase(page, 'alert', { adapters: [adapter] }); const tree = await accessibilityTree(page);
    const found = findRoles(tree, 'alert', 'status').find((node) => names([node], 'button').length === 3)!; expect(found.role).toBe('alert'); expect(names([found], 'StaticText').slice(0, 2)).toEqual(['Your request was not sent', 'The connection was lost.']);
    expect(findRoles([found], 'link', 'button').map(({ role, name }) => `${role} ${name}`)).toEqual(['link Read the details', 'button Send the request again', 'button Save it as a draft', 'button Close']);
    const word = findRoles(tree, 'status').find((node) => names([node], 'StaticText').includes('Warning:'))!; expect(names([word], 'StaticText')).toEqual(['Warning:', 'The service stops at 22:00']);
    expect(findRoles(tree, 'image')).toEqual([]); expect(names(tree, 'heading').filter((name) => name.includes('HW-1024'))).toHaveLength(1);
  });

  test(`alert ${adapter} [ALERT-23] the buttons stand below the text and in line with it, are reached after its links and before the close button, and stay whole on a small screen with large text`, async ({ page }) => {
    await openCase(page, 'alert', { adapters: [adapter] });
    expect(await tabStops(page, message(page, adapter, 'actions').root.locator('a'), 4)).toEqual(['Read the details', 'Send the request again', 'Save it as a draft', 'Read the details']);
    expect(await tabStops(page, message(page, adapter, 'actions-close').root.locator('a'), 4)).toEqual(['Read the details', 'Send the request again', 'Save it as a draft', 'Close']);
    for (const lang of ['ar', 'en'] as const) for (const large of [false, true]) {
      await openCase(page, 'alert', { adapters: [adapter], lang, viewport: NARROW }); if (large) await doubleTextSize(page);
      expect(await clipped(page, adapter), `${lang} ${large}`).toEqual([]);
      for (const id of ['actions', 'actions-close']) { const { text, actions, buttons } = message(page, adapter, id), above = await box(text), region = await box(actions), first = await box(buttons.first()); expect(region.top, `${lang} ${large} ${id}`).toBeGreaterThanOrEqual(above.bottom); expect(Math.abs(lang === 'ar' ? first.right - above.right : first.left - above.left), `${lang} ${large} ${id}`).toBeLessThanOrEqual(1); }
    }
  });

  test(`alert ${adapter} [ALERT-06] [ALERT-07] a message that goes away after a press in it gives the focus to the heading of the list, with the keyboard and with the mouse, unless the reader has moved on`, async ({ page }) => {
    for (const [id, control] of [['now', 'close'], ['later', 'close'], ['now', 'action'], ['later', 'action']] as const) for (const way of ['keyboard', 'mouse']) {
      await openCase(page, 'alert', { adapters: [adapter] }); const { root, close, buttons } = message(page, adapter, id), pressed = control === 'close' ? close : buttons, heading = page.locator(`#${adapter}-list`), name = `${id} ${control} ${way}`;
      if (way === 'keyboard') { await pressed.focus(); await page.keyboard.press(control === 'close' ? 'Enter' : 'Space'); } else await pressed.click();
      if (id === 'later') await expect(root, name).toBeVisible();
      await expect(root, name).toHaveCount(0); await expect(heading, name).toBeFocused(); expect(await reported(page, adapter), name).toEqual(control === 'close' ? [{ dismissed: id }] : []);
      // The next stop is the first control after the heading.
      await page.keyboard.press('Tab'); await expect(message(page, adapter, id === 'now' ? 'later' : 'now').buttons, name).toBeFocused(); await expect(heading, name).not.toHaveAttribute('tabindex', /.*/);
    }
    await openCase(page, 'alert', { adapters: [adapter] }); const later = message(page, adapter, 'later'), field = page.locator(`#${adapter}-search`);
    await later.close.focus(); await page.keyboard.press('Enter'); await field.focus(); await expect(later.root).toHaveCount(0); await expect(field).toBeFocused();
    // Without a place for the focus the application places it, and the message does nothing.
    const own = message(page, adapter, 'own'); await own.close.focus(); await page.keyboard.press('Enter'); await expect(own.root).toHaveCount(0); await expect(page.locator('body')).toBeFocused();
  });

  test(`alert ${adapter} [ALERT-24] in forced colours the icon has the colour of the text and every message has an edge; printed pages show no buttons`, async ({ page }) => {
    await openCase(page, 'alert', { adapters: [adapter] }); const { root, icon, close, buttons, text } = message(page, adapter, 'actions-close');
    await page.emulateMedia({ media: 'print' }); await expect(text).toBeVisible(); for (const part of [close, buttons.first()]) await expect(part).toBeHidden(); await page.emulateMedia({ media: null });
    await page.emulateMedia({ forcedColors: 'active' }); test.skip(!(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)), 'this engine has no forced colours');
    const line = await computed(root, ['color', 'border-top-width', 'border-top-style', 'border-top-color', 'border-inline-start-width', 'background-color']);
    expect((await computed(icon, ['background-color']))['background-color']).toBe(line['color']); expect([line['border-top-width'], line['border-top-style'], line['border-inline-start-width']]).toEqual(['1px', 'solid', '1px']); expect(line['border-top-color']).not.toBe(line['background-color']);
  });

  test(`alert-page ${adapter} [ALERT-25] the notice reaches both edges, its text and its close button stand where a Container stands, and it scrolls away while the header stays`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) for (const viewport of [NARROW, { width: 700, height: 800 }, WIDE, { width: 1800, height: 900 }]) {
      await openCase(page, 'alert-page', { adapters: [adapter], lang, viewport }); const { root, icon, text, actions, close } = message(page, adapter, 'notice'), trial = message(page, adapter, 'trial'), name = `${lang} ${viewport.width}`, rtl = lang === 'ar';
      const [strip, small, place, container] = [await box(root), await box(trial.root), await box(section(page, adapter).locator('.fixture-root')), await box(section(page, adapter).locator('.fixture-sticky > .hw-container'))];
      for (const { left, right } of [strip, small]) expect([left, right], name).toEqual([place.left, place.right]); expect(strip.bottom, name).toBeCloseTo(small.top, 0);
      const [glyph, words, button, buttons] = [await box(icon), await firstLine(trial.text.locator('.hw-badge')), await box(close), await box(actions)], start = rtl ? container.right : container.left;
      expect(Math.abs((rtl ? glyph.right : glyph.left) - start), `${name}: the icon where the page begins`).toBeLessThanOrEqual(1); expect(Math.abs((rtl ? words.right : words.left) - start), `${name}: the trial where the page begins`).toBeLessThanOrEqual(10);
      expect(Math.abs(rtl ? button.left + 8 - container.left : container.right - (button.right - 8)), `${name}: the close button where the page ends`).toBeLessThanOrEqual(1);
      // From 40rem of its own width on the button stands at the end of the first row, below that under the text.
      const said = await box(text); if (viewport.width > 1000) { expect(buttons.top, name).toBeLessThan(said.top + 12); expect(rtl ? buttons.right <= said.left : buttons.left >= said.right, name).toBe(true); } else if (viewport.width < 600) expect(buttons.top, name).toBeGreaterThanOrEqual(said.bottom);
      expect(await clipped(page, adapter), name).toEqual([]);
    }
    await page.mouse.wheel(0, 900); const { root } = message(page, adapter, 'notice'); await expect(root).not.toBeInViewport(); await expect(section(page, adapter).locator('.fixture-sticky')).toBeInViewport();
  });

  test(`alert-page ${adapter} [ALERT-26] a notice with a title is a region with a heading, the notice of a trial is neither, and nothing of both is announced`, async ({ page }) => {
    await openCase(page, 'alert-page', { adapters: [adapter] }); const { root } = message(page, adapter, 'notice'), trial = message(page, adapter, 'trial').root;
    await expect(root).toHaveRole('region'); await expect(root).toHaveAccessibleName('The service stops on Thursday at 22:00'); await expect(root.getByRole('heading', { level: 2 })).toHaveText('The service stops on Thursday at 22:00');
    for (const attribute of ['role', 'aria-label', 'aria-labelledby', 'aria-live']) await expect(trial, attribute).not.toHaveAttribute(attribute, /.*/); await expect(trial.getByRole('heading')).toHaveCount(0); await expect(trial.locator('.hw-alert-title:visible')).toHaveCount(0);
    await expect(section(page, adapter).locator('[role="alert"], [role="status"], [aria-live]')).toHaveCount(0); await expect(page.locator('[data-hw-announcer]')).toHaveCount(0);
  });

  test(`alert-page ${adapter} [ALERT-27] with a cookie banner and a header that stays: every part is reached in the order of the page, and closing the notice moves the focus to the content`, async ({ page }) => {
    for (const viewport of [NARROW, WIDE]) {
      await openCase(page, 'alert-page', { adapters: [adapter], viewport }); await section(page, adapter).locator('.hw-cookie-consent').evaluate((node) => { (node as HTMLElement).dataset.variant = 'banner'; });
      expect(await tabStops(page, section(page, adapter).locator('.hw-skip-link'), 9)).toEqual(['Skip to the content', 'An official government website', 'Accept', 'Reject', 'Planned maintenance', 'Remind me', 'Close', 'Tell us what you think', 'Licences']);
      const { root, close, title } = message(page, adapter, 'notice'); await close.scrollIntoViewIfNeeded(); expect(await title.evaluate((node) => { const { left, top, width, height } = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(left + width / 2, top + height / 2)); })).toBe(true);
      await close.focus(); await page.keyboard.press('Enter'); await expect(root).toHaveCount(0); await expect(page.locator(`#${adapter}-content`)).toBeFocused(); await expect(message(page, adapter, 'trial').root).toBeVisible();
    }
  });

  test(`alert-compact ${adapter} [ALERT-28] a small message has one height with and without a close button, in a card, in a cell of a table and in a dialog, and its button stands at the end of a wide line`, async ({ page }) => {
    for (const lang of ['ar', 'en'] as const) for (const viewport of [WIDE, NARROW]) {
      await openCase(page, 'alert-compact', { adapters: [adapter], lang, viewport }); const name = `${lang} ${viewport.width}`, wide = viewport === WIDE, rtl = lang === 'ar';
      const [card, cell, closable] = [await box(message(page, adapter, 'card').root), await box(message(page, adapter, 'cell').root), await box(message(page, adapter, 'cell-close').root)]; if (wide) { expect(card.height, name).toBeCloseTo(cell.height, 0); expect(closable.height, name).toBeCloseTo(cell.height, 0); expect(cell.height, name).toBeLessThanOrEqual(42); }
      expect((await box(message(page, adapter, 'cell').icon)).width, name).toBe(16);
      for (const id of ['message', 'titled', 'normal']) { const { text, actions } = message(page, adapter, id), said = await box(text), end = await box(actions); if (wide && id !== 'normal') { expect(end.top, `${name} ${id}`).toBeLessThan(said.top + 12); expect(rtl ? end.right <= said.left : end.left >= said.right, `${name} ${id}`).toBe(true); } else expect(end.top, `${name} ${id}`).toBeGreaterThanOrEqual(said.bottom); }
      await page.locator(`#${adapter}-dialog`).evaluate((node) => (node as HTMLDialogElement).showModal()); const inside = message(page, adapter, 'dialog-message'), dialog = await box(page.locator(`#${adapter}-dialog`)), whole = await box(inside.root);
      expect(whole.left >= dialog.left && whole.right <= dialog.right, name).toBe(true); expect(await inside.root.evaluate((node) => node.scrollWidth <= node.clientWidth), name).toBe(true); await expect(inside.close).toBeVisible();
      expect(await clipped(page, adapter), name).toEqual([]);
    }
  });
}
