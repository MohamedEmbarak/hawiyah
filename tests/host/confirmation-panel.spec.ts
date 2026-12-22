import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

qualityCases('confirmation-panel');
qualityCases('confirmation-panel-tones');

const REFERENCE = 'HW-2026-004512', LONG_REFERENCE = 'COMMERCIAL-LICENCE-RIYADH-2026-0000451200';
const title = (page: Page, adapter: Adapter) => section(page, adapter).getByRole('heading', { level: 1 });
const copy = (page: Page, adapter: Adapter, name = 'Copy the request number') => section(page, adapter).getByRole('button', { name, exact: true });

test('confirmation-panel [cph-no-focus] the panel takes no focus by itself in any adapter', async ({ page }) => {
  await openCase(page, 'confirmation-panel');
  for (const adapter of ADAPTERS) await expect(title(page, adapter)).toHaveAttribute('tabindex', '-1');
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  // The heading is no tab stop: the first Tab reaches the copy button.
  await page.keyboard.press('Tab');
  await expect(copy(page, 'vanilla')).toBeFocused();
});

for (const adapter of ADAPTERS) {
  test(`confirmation-panel-form ${adapter} [cph-form] after a submission by keyboard focus is on the heading, with a frame, and Tab goes on into the panel`, async ({ page }) => {
    await openCase(page, 'confirmation-panel-form', { adapters: [adapter] });
    const root = section(page, adapter), field = root.getByRole('textbox', { name: 'Business name' });
    await field.focus();
    // The browser stops an empty form: no panel, and focus stays on the field.
    await page.keyboard.press('Enter');
    await expect(field).toBeFocused();
    expect(await field.evaluate((node: HTMLInputElement) => node.validity.valueMissing)).toBe(true);
    await expect(root.getByRole('region')).toHaveCount(0);
    await page.keyboard.type('Rawabi Trading');
    await page.keyboard.press('Enter');
    const heading = root.getByRole('heading', { level: 1, name: 'Your licence request was sent' });
    await expect(heading).toBeFocused();
    await expect(root.locator('form')).toHaveCount(0);
    await expect(root.getByRole('region', { name: 'Your licence request was sent' })).toContainText('Business name: Rawabi Trading');
    expect(await computed(heading, ['outline-style', 'outline-width'])).toEqual({ 'outline-style': 'solid', 'outline-width': '2px' });
    await page.keyboard.press('Tab');
    await expect(copy(page, adapter)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(root.getByRole('button', { name: 'Send another request' })).toBeFocused();
    // A second round: the form is back and empty, and the panel that follows takes focus again.
    await page.keyboard.press('Enter');
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('');
    await page.keyboard.type('Second request');
    await page.keyboard.press('Enter');
    await expect(heading).toBeFocused();
    await expect(root.getByRole('region')).toContainText('Business name: Second request');
  });

  test(`confirmation-panel-form ${adapter} [cph-form-pointer] after a click on the submit button focus is on the heading without a frame, and the heading is in view`, async ({ page }) => {
    await openCase(page, 'confirmation-panel-form', { adapters: [adapter], lang: 'ar', viewport: { width: 320, height: 480 } });
    const root = section(page, adapter);
    await root.getByRole('textbox', { name: 'اسم المنشأة' }).fill('روابي التجارية');
    await root.getByRole('button', { name: 'إرسال الطلب' }).click();
    const heading = root.getByRole('heading', { level: 1, name: 'أُرسل طلب الرخصة' });
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport({ ratio: 1 });
    expect(await computed(heading, ['outline-style'])).toEqual({ 'outline-style': 'none' });
    await expect(root.getByRole('region')).toContainText('روابي التجارية');
  });

  test(`confirmation-panel ${adapter} [cph-copy] the copy button writes the reference to the clipboard, says so and keeps focus`, async ({ page, context, browserName }) => {
    // Firefox and WebKit let a page write after a key or a click, and know no permission of this name.
    if (browserName === 'chromium') await context.grantPermissions(['clipboard-write']);
    // The text counts once the browser has taken it: no engine lets a page read the clipboard without asking the reader.
    await page.addInitScript(() => {
      const write = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = async (text) => { await write(text); document.documentElement.dataset.copied = text; };
    });
    await openCase(page, 'confirmation-panel', { adapters: [adapter] });
    const button = copy(page, adapter), message = section(page, adapter).locator('.hw-copy-message');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(message).toHaveText('Request number copied');
    await expect(page.locator('html')).toHaveAttribute('data-copied', REFERENCE);
    await expect(button).toBeFocused();
    await expect(button.locator('.hw-icon')).toHaveAttribute('data-icon', 'tick-02');
    // The message is announced and not shown, so the panel does not move.
    expect((await box(message)).width).toBeLessThanOrEqual(1);
    await expect(message).toHaveText('', { timeout: 6000 });
    await expect(button.locator('.hw-icon')).toHaveAttribute('data-icon', 'copy-01');
  });

  test(`confirmation-panel ${adapter} [cph-copy-denied] a refused copy shows its message inside the panel at 320 px, below the reference and its button, and the reference can be selected by hand`, async ({ page, browserName }) => {
    await page.addInitScript(() => { navigator.clipboard.writeText = () => Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError')); });
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'confirmation-panel', { adapters: [adapter], lang, viewport: { width: 320, height: 800 } });
      const root = section(page, adapter), button = copy(page, adapter, lang === 'en' ? 'Copy the request number' : 'نسخ رقم الطلب');
      await button.click();
      const message = root.getByText(lang === 'en' ? 'The number was not copied. Select it and copy it yourself.' : 'لم يُنسخ الرقم. حدّده ثم انسخه بنفسك.');
      await expect(message).toBeVisible();
      const [outer, inner] = [await box(root.locator('.hw-confirmation-reference')), await box(message)];
      expect(inner.left).toBeGreaterThanOrEqual(outer.left); expect(inner.right).toBeLessThanOrEqual(outer.right); expect(inner.bottom).toBeLessThanOrEqual(outer.bottom);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${lang}: sideways overflow`).toBeLessThanOrEqual(0);
      // Safari does not focus a button that is clicked.
      if (browserName !== 'webkit') await expect(button).toBeFocused();
      const value = root.locator('.hw-confirmation-reference-value');
      // The button stays in the line of the reference, and the message stands in the middle below both.
      const [number, control] = [await box(value), await box(button)];
      expect(Math.abs((number.top + number.bottom) / 2 - (control.top + control.bottom) / 2), `${lang}: one line`).toBeLessThanOrEqual(2);
      expect(inner.top).toBeGreaterThanOrEqual(control.bottom); expect(Math.abs((inner.left + inner.right) / 2 - (outer.left + outer.right) / 2), `${lang}: middle`).toBeLessThanOrEqual(1);
      // With space for one line, the label and the message stand alike from the two ends of the box.
      await page.setViewportSize({ width: 1280, height: 800 });
      const [wide, label, end] = [await box(root.locator('.hw-confirmation-reference')), await box(root.locator('.hw-confirmation-reference > span').first()), await box(message)];
      const ends = lang === 'ar' ? [wide.right - label.right, end.left - wide.left] : [label.left - wide.left, wide.right - end.right];
      expect(Math.abs(ends[0]! - ends[1]!), `${lang}: ${ends}`).toBeLessThanOrEqual(1);
      await value.dblclick({ position: { x: 4, y: 8 } });
      await page.keyboard.press('Shift+End');
      expect(await page.evaluate(() => getSelection()!.toString().length)).toBeGreaterThan(0);
      expect(await value.evaluate((node) => { getSelection()!.selectAllChildren(node); return getSelection()!.toString(); })).toBe(REFERENCE);
      expect((await computed(value, ['user-select']))['user-select']).not.toBe('none');
    }
  });

  test(`confirmation-panel ${adapter} [cph-layout] icon, heading and reference are centred, the content starts at the start edge and its heading ranks below the title, at 1280 and 320 px`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'confirmation-panel', { adapters: [adapter], lang });
      const panel = section(page, adapter).locator('.hw-confirmation'), middle = (area: { left: number; right: number }) => (area.left + area.right) / 2;
      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 900 });
        for (const part of ['.hw-confirmation-icon', '.hw-confirmation-title', '.hw-confirmation-description', '.hw-confirmation-reference', '.hw-confirmation-content', '.hw-confirmation-actions'])
          expect(Math.abs(middle(await box(panel.locator(part))) - middle(await box(panel))), `${lang} ${width} ${part}`).toBeLessThan(1);
        const size = async (level: 1 | 2) => parseFloat((await computed(panel.getByRole('heading', { level }), ['font-size']))['font-size']!);
        expect(await size(2), `${lang} ${width}: heading of the content`).toBeLessThan(await size(1));
        // In one line, the label and the icon of the copy button stand alike from the two ends of their box.
        if (width === 1280) {
          const [frame, label, icon] = [await box(panel.locator('.hw-confirmation-reference')), await box(panel.locator('.hw-confirmation-reference > span').first()), await box(panel.locator('.hw-copy .hw-icon'))];
          const gaps = lang === 'ar' ? [frame.right - label.right, icon.left - frame.left] : [label.left - frame.left, frame.right - icon.right];
          expect(Math.abs(gaps[0]! - gaps[1]!), `${lang}: ${gaps}`).toBeLessThanOrEqual(3);
        }
        // The first character of the content heading stands at the start edge of the content.
        const edge = await panel.locator('.hw-confirmation-content').evaluate((node) => {
          const range = document.createRange(), text = node.querySelector('h2')!.firstChild!; range.setStart(text, 0); range.setEnd(text, 1);
          const letter = range.getBoundingClientRect(), frame = node.getBoundingClientRect();
          return getComputedStyle(node).direction === 'rtl' ? frame.right - letter.right : letter.left - frame.left;
        });
        expect(Math.abs(edge), `${lang} ${width}: start edge`).toBeLessThan(4);
      }
    }
  });

  test(`confirmation-panel ${adapter} [cph-content] the panel alone sets the space around the content, whatever margins its first and last element bring`, async ({ page }) => {
    // A heading and a list in the first case, one paragraph in the second.
    for (const id of ['confirmation-panel', 'confirmation-panel-tones']) {
      await openCase(page, id, { adapters: [adapter] });
      expect(await section(page, adapter).locator('.hw-confirmation-content').last().evaluate((node) => {
        const frame = node.getBoundingClientRect();
        return [node.firstElementChild!.getBoundingClientRect().top - frame.top, frame.bottom - node.lastElementChild!.getBoundingClientRect().bottom].map((gap) => Math.abs(Math.round(gap)));
      }), id).toEqual([0, 0]);
    }
  });

  test(`confirmation-panel ${adapter} [cph-reference] the box of the reference is visible in light and dark, and a long reference breaks inside it and stays left to right`, async ({ page }) => {
    for (const mode of ['light', 'dark'] as const) {
      await openCase(page, 'confirmation-panel-tones', { adapters: [adapter], lang: 'ar', mode, viewport: { width: 320, height: 900 } });
      const root = section(page, adapter), reference = root.locator('.hw-confirmation-reference'), value = root.locator('.hw-confirmation-reference-value');
      const frame = await computed(reference, ['border-top-style', 'border-top-width', 'border-top-color']), surface = await computed(root.locator('.hw-confirmation').last(), ['background-color']);
      expect([frame['border-top-style'], frame['border-top-width']]).toEqual(['solid', '1px']);
      expect(frame['border-top-color']).not.toBe(surface['background-color']);
      await expect(value).toHaveText(LONG_REFERENCE);
      const [outer, inner] = [await box(reference), await box(value)];
      expect(inner.left).toBeGreaterThanOrEqual(outer.left); expect(inner.right).toBeLessThanOrEqual(outer.right);
      // Letter by letter: to the right of the one before it, or on the next line.
      expect(await value.evaluate((node) => {
        const text = node.firstChild!, range = document.createRange(), letters = [...text.textContent!].map((_, index) => { range.setStart(text, index); range.setEnd(text, index + 1); return range.getBoundingClientRect(); });
        return letters.every((letter, index) => { const before = letters[index - 1]; return !before || letter.top > before.top + 4 || letter.left > before.left; }) && letters.at(-1)!.top > letters[0]!.top + 4;
      })).toBe(true);
    }
  });

  test(`confirmation-panel ${adapter} [cph-text-size] text of twice the size stays inside the panel, at 1280 and 320 px`, async ({ page }) => {
    for (const [id, lang] of [['confirmation-panel', 'ar'], ['confirmation-panel-tones', 'en']] as const) {
      await openCase(page, id, { adapters: [adapter], lang });
      await page.addStyleTag({ content: ':root { font-size: 200%; }' });
      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${id} ${width}: sideways overflow`).toBeLessThanOrEqual(0);
        const outside = await section(page, adapter).locator('.hw-confirmation').evaluateAll((panels) => panels.flatMap((panel) => {
          const frame = panel.getBoundingClientRect();
          return [...panel.querySelectorAll('*')].filter((part) => part.checkVisibility() && !part.matches('.hw-copy-message')).filter((part) => { const area = part.getBoundingClientRect(); return area.left < frame.left || area.right > frame.right || area.bottom > frame.bottom; }).map((part) => part.className || part.localName);
        }));
        expect(outside, `${id} ${width}: parts that leave the panel`).toEqual([]);
      }
    }
  });

  test(`confirmation-panel ${adapter} [cph-print] paper keeps the mark, the heading, the reference and the next steps, and leaves out the copy button and the actions`, async ({ page }) => {
    await openCase(page, 'confirmation-panel', { adapters: [adapter], viewport: { width: 794, height: 1123 } });
    const root = section(page, adapter), reference = root.locator('.hw-confirmation-reference');
    await page.emulateMedia({ media: 'print' });
    // Without this the browser leaves out backgrounds, and the icon is one.
    for (const part of ['.hw-confirmation-icon', '.hw-confirmation-icon .hw-icon']) expect((await computed(root.locator(part), ['print-color-adjust']))['print-color-adjust']).toBe('exact');
    await expect(title(page, adapter)).toBeVisible(); await expect(root.getByText(REFERENCE)).toBeVisible(); await expect(root.getByRole('listitem')).toHaveCount(3);
    await expect(copy(page, adapter)).toBeHidden(); await expect(root.locator('.hw-confirmation-actions')).toBeHidden();
    // The label and the number fill the box evenly: nothing is left of the button.
    const [frame, label, value] = [await box(reference), await box(reference.locator('> span').first()), await box(reference.locator('bdi'))];
    expect(Math.abs((label.left - frame.left) - (frame.right - value.right))).toBeLessThan(1);
  });
}
