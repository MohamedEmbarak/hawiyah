import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { accessibilityTree, clipped, doubleTextSize, findRoles, inChromium, NARROW, reported, WIDE } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

const region = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-cookie-preferences');
const button = (page: Page, adapter: Adapter, name: string) => region(page, adapter).getByRole('button', { name, exact: true });
const kind = (page: Page, adapter: Adapter, index: number) => region(page, adapter).getByRole('switch').nth(index);
const answer = (page: Page, adapter: Adapter, status: 'success' | 'error') => section(page, adapter).locator(`[data-answer="${status}"]`).evaluate((node) => (node as HTMLElement).click());
const message = (page: Page, adapter: Adapter) => region(page, adapter).locator('.hw-cookie-consent-message');
/** In vanilla the page holds the parts of the other view too, hidden. */
const withoutHidden = (page: Page, adapter: Adapter) => region(page, adapter).evaluate((node) => { for (const part of node.querySelectorAll('[hidden]:not(h2)')) part.remove(); });
const focused = (page: Page) => page.evaluate(() => { const node = document.activeElement as HTMLInputElement; return node.labels?.[0]?.textContent ?? node.textContent; });

// The Switch of React writes its state as an attribute too, that of Vue the value a checkbox has anyway, that of Angular a name.
qualityCases('cookie-preferences', { prepare: withoutHidden, ignoreAttributes: ['checked', 'value', 'name'] });

for (const adapter of ADAPTERS) {
  test(`COOKIE-PREFERENCES-01 ${adapter}: with the keyboard alone: Tab reaches every switch and button, a required kind stays on, the choice is saved, taken back and saved again`, async ({ page }) => {
    await openCase(page, 'cookie-preferences', { adapters: [adapter] });
    await region(page, adapter).getByRole('link').focus(); const order: (string | null)[] = [];
    for (let step = 0; step < 6; step++) { await page.keyboard.press('Tab'); order.push(await focused(page)); }
    expect(order).toEqual(['Necessary cookies', 'Statistics', 'Settings that you chose', 'Save my choice', 'Reject all', 'Accept all']);
    await kind(page, adapter, 0).focus(); await page.keyboard.press('Space'); await expect(kind(page, adapter, 0)).toBeChecked(); expect(await reported(page, adapter)).toEqual([]);
    await page.keyboard.press('Tab'); await page.keyboard.press('Space'); await expect(kind(page, adapter, 1)).toBeChecked();
    await button(page, adapter, 'Save my choice').focus(); await page.keyboard.press('Enter'); await expect(button(page, adapter, 'Save my choice')).toHaveAttribute('aria-busy', 'true'); await expect(button(page, adapter, 'Save my choice')).toBeFocused();
    await expect(page.locator('[data-hw-announcer][role="status"]')).toHaveText('Saving your choice');
    // Nothing changes while the server is asked: neither a switch nor another button.
    await kind(page, adapter, 1).focus(); await page.keyboard.press('Space'); await button(page, adapter, 'Accept all').focus(); await page.keyboard.press('Enter');
    await answer(page, adapter, 'error'); await expect(region(page, adapter).getByRole('alert')).toHaveText('Your choice was not saved. Try again.'); await expect(kind(page, adapter, 1)).toBeChecked();
    await button(page, adapter, 'Reject all').focus(); await page.keyboard.press('Enter'); await answer(page, adapter, 'success');
    await expect(message(page, adapter)).toHaveText('Saved. Cookies that are on: Necessary cookies.'); await expect(message(page, adapter)).toBeFocused();
    await page.keyboard.press('Tab'); await expect(button(page, adapter, 'Undo')).toBeFocused(); await page.keyboard.press('Enter');
    await expect(region(page, adapter).locator('h2')).toBeFocused(); for (const index of [0, 1, 2]) await expect(kind(page, adapter, index)).toBeChecked();
    const all = ['necessary', 'statistics', 'comfort'];
    expect(await reported(page, adapter)).toEqual([{ selected: all }, all, { selected: ['necessary'] }, ['necessary'], { selected: all }, 'undo']);
    await button(page, adapter, 'Save my choice').focus(); await page.keyboard.press('Enter'); await answer(page, adapter, 'success'); await button(page, adapter, 'Hide this message').click();
    await expect(region(page, adapter)).toBeHidden(); await expect(section(page, adapter).locator('[data-after]')).toBeFocused();
  });

  test(`COOKIE-PREFERENCES-02 ${adapter}: a pointer cannot switch off a required kind, and a screen reader hears its state, the word and what it does`, async ({ page }) => {
    await openCase(page, 'cookie-preferences', { adapters: [adapter] }); const required = kind(page, adapter, 0);
    // A press where the reader would press: Playwright itself waits for a switch that can be changed.
    for (const target of [region(page, adapter).locator('label').first(), required]) { const { left, top, width, height } = await box(target); await page.mouse.click(left + width / 2, top + height / 2); await expect(required).toBeChecked(); }
    expect(await reported(page, adapter)).toEqual([]);
    await expect(required).toHaveAccessibleName('Necessary cookies'); await expect(required).toHaveAccessibleDescription('Always on They keep you signed in and protect your data. The service does not work without them.'); await expect(required).toBeDisabled();
    await region(page, adapter).locator('label').nth(1).click(); await expect(kind(page, adapter, 1)).toBeChecked(); await expect(kind(page, adapter, 1)).toBeEnabled();
    if (!inChromium(page)) return;
    const read = findRoles(await accessibilityTree(page), 'region').filter(({ name }) => name === 'Cookie settings').map((node) => findRoles(node.children, 'heading', 'link', 'list', 'switch', 'button').map(({ role, name }) => `${role} ${name}`.trim()));
    expect(read).toEqual([['heading Cookie settings', 'link Cookie policy', 'list', 'switch Necessary cookies', 'switch Statistics', 'switch Settings that you chose', 'button Save my choice', 'button Reject all', 'button Accept all']]);
  });

  for (const lang of ['en', 'ar'] as const)
    test(`COOKIE-PREFERENCES-03 ${adapter}: to reject and to accept have one look and one width; on a phone the buttons stand below each other and nothing is cut off (${lang})`, async ({ page }) => {
      await openCase(page, 'cookie-preferences', { lang, adapters: [adapter], viewport: WIDE });
      const buttons = region(page, adapter).locator('.hw-button-group:not([hidden]) > .hw-button'), look = (index: number) => computed(buttons.nth(index), ['background-color', 'color', 'border-top-color', 'font-weight']);
      const [confirm, reject, accept] = [await box(buttons.nth(0)), await box(buttons.nth(1)), await box(buttons.nth(2))];
      expect(await look(1)).toEqual(await look(2)); expect(await look(0)).not.toEqual(await look(1)); expect(accept.width).toBeCloseTo(reject.width, 0); expect([confirm.top, reject.top]).toEqual([accept.top, accept.top]);
      expect(lang === 'ar' ? confirm.right > reject.right && reject.right > accept.right : confirm.left < reject.left && reject.left < accept.left).toBe(true);
      // The word stands at the end of the row, level with the name of the kind.
      const word = await box(region(page, adapter).locator('.hw-cookie-preferences-required')), row = await box(region(page, adapter).locator('li').first()), name = await box(region(page, adapter).locator('label').first());
      expect(Math.abs((lang === 'ar' ? word.left - row.left : row.right - word.right))).toBeLessThanOrEqual(1); expect(word.top).toBeLessThan(name.bottom);
      await page.setViewportSize(NARROW); const stacked = [await box(buttons.nth(0)), await box(buttons.nth(1)), await box(buttons.nth(2))];
      expect(new Set(stacked.map(({ width }) => Math.round(width))).size).toBe(1); expect(stacked[0]!.bottom).toBeLessThanOrEqual(stacked[1]!.top); expect(stacked[1]!.bottom).toBeLessThanOrEqual(stacked[2]!.top); expect(await clipped(page, adapter)).toEqual([]);
      await page.setViewportSize(WIDE); await doubleTextSize(page); expect(await clipped(page, adapter)).toEqual([]);
    });

  test(`COOKIE-PREFERENCES-04 ${adapter}: in a dialog that the question opens at 320 px: details open, nothing is cut off, a saved choice closes both and the focus goes on in the page`, async ({ page }) => {
    await openCase(page, 'cookie-preferences-dialog', { adapters: [adapter], viewport: NARROW }); const dialog = section(page, adapter).getByRole('dialog', { name: 'Cookie settings' });
    await section(page, adapter).getByRole('button', { name: 'Manage preferences' }).click(); await expect(dialog).toBeVisible(); await expect(region(page, adapter)).toHaveAccessibleName('Cookie settings');
    const details = region(page, adapter).locator('details').nth(1); await details.locator('summary').click(); await expect(details).toHaveAttribute('open'); await expect(details).toContainText('visits: kept for 30 days.');
    expect(await dialog.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); expect(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ html }) => html) }))).toEqual([]);
    await button(page, adapter, 'Reject all').click(); await expect(dialog).toBeHidden(); await expect(section(page, adapter).locator('.hw-cookie-consent')).toBeHidden(); await expect(section(page, adapter).locator('[data-after]')).toBeFocused();
    const seen = await reported(page, adapter); expect(seen.filter((entry) => Array.isArray(entry))).toEqual([['necessary']]);
    // The settings stay within reach. They open with the choice that was made, and the focus returns to the button.
    const link = section(page, adapter).locator('[data-settings]'); await link.focus(); await page.keyboard.press('Enter'); await expect(dialog).toBeVisible(); await expect(kind(page, adapter, 0)).toBeChecked(); await expect(kind(page, adapter, 1)).not.toBeChecked();
    await button(page, adapter, 'Accept all').click(); await expect(dialog).toBeHidden(); await expect(link).toBeFocused();
  });
}
