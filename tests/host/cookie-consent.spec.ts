import { expect, test, type Page } from '@playwright/test';
import { wear } from './look';
import { qualityCases } from './quality';
import { accessibilityTree, clipped, doubleTextSize, findRoles, inChromium, NARROW, reported, WIDE } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

const region = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-cookie-consent');
const button = (page: Page, adapter: Adapter, name: string) => region(page, adapter).getByRole('button', { name, exact: true });
const answer = (page: Page, adapter: Adapter, status: 'success' | 'error') => section(page, adapter).locator(`[data-answer="${status}"]`).evaluate((node) => (node as HTMLElement).click());
const message = (page: Page, adapter: Adapter) => region(page, adapter).locator('.hw-cookie-consent-message');
/** In vanilla the page holds the parts of the other view too, hidden. */
const withoutHidden = (page: Page, adapter: Adapter) => region(page, adapter).evaluate((node) => { for (const part of node.querySelectorAll('[hidden]:not(h2)')) part.remove(); });

qualityCases('cookie-consent');
qualityCases('cookie-consent-saving', {
  async prepare(page, adapter) {
    await region(page, adapter).locator('button').first().click(); await answer(page, adapter, 'success');
    await expect(message(page, adapter)).toBeVisible(); await withoutHidden(page, adapter);
  },
});

for (const adapter of ADAPTERS) {
  test(`COOKIE-CONSENT-01 ${adapter}: saving, a failure, the message, undo and hide with the keyboard alone`, async ({ page }) => {
    await openCase(page, 'cookie-consent-saving', { adapters: [adapter] });
    const accept = button(page, adapter, 'Accept all'), reject = button(page, adapter, 'Reject all'), title = region(page, adapter).locator('h2');
    await accept.focus(); await page.keyboard.press('Enter');
    await expect(accept).toHaveAttribute('aria-busy', 'true'); await expect(accept).toBeFocused(); await expect(reject).toHaveAttribute('aria-disabled', 'true'); await expect(reject).not.toHaveAttribute('aria-busy');
    await expect(page.locator('[data-hw-announcer][role="status"]')).toHaveText('Saving your choice');
    await page.keyboard.press('Enter'); await reject.focus(); await page.keyboard.press('Space'); expect(await reported(page, adapter)).toEqual(['accepted']);
    await answer(page, adapter, 'error');
    const alert = region(page, adapter).getByRole('alert'); await expect(alert).toHaveText('Your choice was not saved. Try again.'); expect((await box(alert)).bottom).toBeLessThanOrEqual((await box(accept)).top);
    await expect(accept).not.toHaveAttribute('aria-busy'); await expect(reject).not.toHaveAttribute('aria-disabled'); await expect(reject).toBeFocused();
    for (const words of ['You rejected the optional cookies.', 'You accepted the optional cookies.']) {
      await (words.includes('rejected') ? reject : accept).focus(); await page.keyboard.press('Enter'); await answer(page, adapter, 'success');
      await expect(message(page, adapter)).toHaveText(words); await expect(message(page, adapter)).toBeFocused(); await expect(title).toBeHidden(); await expect(accept).toBeHidden(); await expect(alert).toBeHidden();
      await page.keyboard.press('Tab'); await expect(button(page, adapter, 'Undo')).toBeFocused(); await page.keyboard.press('Enter');
      await expect(title).toBeFocused(); await expect(accept).toBeVisible(); await expect(message(page, adapter)).toBeHidden();
      await page.keyboard.press('Tab'); await expect(accept).toBeFocused();
    }
    await page.keyboard.press('Enter'); await answer(page, adapter, 'success'); await expect(message(page, adapter)).toBeFocused();
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await expect(button(page, adapter, 'Hide this message')).toBeFocused(); await page.keyboard.press('Enter');
    await expect(region(page, adapter)).toBeHidden(); await expect(section(page, adapter).locator('[data-after]')).toBeFocused();
    expect(await reported(page, adapter)).toEqual(['accepted', 'rejected', 'undo', 'accepted', 'undo', 'accepted', { open: false }]);
    // The application holds the choice, so a reload does not ask again.
    await page.reload(); await page.waitForFunction(() => document.body.dataset.fixtureReady === 'true'); await expect(region(page, adapter)).toHaveCount(1); await expect(region(page, adapter)).toBeHidden();
  });

  test(`COOKIE-CONSENT-02 ${adapter}: a screen reader finds the region by its name, then the message and the two buttons`, async ({ page }) => {
    test.skip(!inChromium(page), 'Only Chromium hands out its accessibility tree.');
    await openCase(page, 'cookie-consent-saving', { adapters: [adapter] });
    const read = async () => findRoles(await accessibilityTree(page), 'region').filter(({ name }) => name === 'Cookies on this service').map((node) => findRoles(node.children, 'heading', 'paragraph', 'alert', 'button').map(({ role, name, children }) => `${role} ${name || findRoles(children, 'StaticText').map((text) => text.name).join('')}`));
    expect(await read()).toEqual([['heading Cookies on this service', 'paragraph We use optional cookies to measure how the service is used and to improve it.', 'button Accept all', 'button Reject all']]);
    await button(page, adapter, 'Reject all').click(); await answer(page, adapter, 'success'); await expect(message(page, adapter)).toBeFocused();
    expect(await read()).toEqual([['paragraph You rejected the optional cookies.', 'button Undo', 'button Hide this message']]);
  });

  test(`COOKIE-CONSENT-03 ${adapter}: a pointer sees no frame around the message, the keyboard does, and the error has the colour of an error`, async ({ page }) => {
    await openCase(page, 'cookie-consent-saving', { adapters: [adapter] });
    await button(page, adapter, 'Accept all').click(); await answer(page, adapter, 'error');
    const danger = await region(page, adapter).evaluate((node) => { const probe = document.createElement('i'); probe.style.color = 'var(--hw-color-danger)'; node.append(probe); const { color } = getComputedStyle(probe); probe.remove(); return color; });
    expect(await computed(region(page, adapter).locator('.hw-error'), ['color'])).toEqual({ color: danger });
    await button(page, adapter, 'Accept all').click(); await answer(page, adapter, 'success'); await expect(message(page, adapter)).toBeFocused(); expect(await computed(message(page, adapter), ['outline-style'])).toEqual({ 'outline-style': 'none' });
    // With Tab, not with focus(): Firefox goes by the way in which the focus came last.
    await page.keyboard.press('Tab'); await expect(button(page, adapter, 'Undo')).toBeFocused(); await page.keyboard.press('Enter'); await expect(region(page, adapter).locator('h2')).toBeFocused(); expect(await computed(region(page, adapter).locator('h2'), ['outline-style'])).toEqual({ 'outline-style': 'solid' });
  });

  for (const lang of ['en', 'ar'] as const)
    test(`COOKIE-CONSENT-04 ${adapter}: neither at 320 px nor with text of twice the size is a part cut off (${lang})`, async ({ page }) => {
      await openCase(page, 'cookie-consent-saving', { lang, adapters: [adapter], viewport: NARROW }); const choice = region(page, adapter).locator('button').first();
      expect(await clipped(page, adapter)).toEqual([]); await choice.click(); await answer(page, adapter, 'error'); expect(await clipped(page, adapter)).toEqual([]);
      await choice.click(); await answer(page, adapter, 'success'); await expect(message(page, adapter)).toBeVisible(); expect(await clipped(page, adapter)).toEqual([]);
      await page.setViewportSize(WIDE); await doubleTextSize(page); expect(await clipped(page, adapter)).toEqual([]);
    });

  for (const mode of ['light', 'dark'] as const)
    test(`COOKIE-CONSENT-05 ${adapter}: to accept and to reject have one look and one width in every theme, and the way to the preferences has another look (${mode})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' }); await openCase(page, 'cookie-consent', { mode, adapters: [adapter], viewport: WIDE }); const buttons = region(page, adapter).locator('.hw-button');
      const look = (index: number) => computed(buttons.nth(index), ['background-color', 'color', 'border-top-color', 'border-top-width', 'font-size', 'font-weight', 'box-shadow']);
      for (const theme of ['dga', 'hawiyah', 'custom']) {
        await wear(page, theme); const accept = await look(0); expect(await look(1), theme).toEqual(accept); expect(await look(2), theme).not.toEqual(accept);
        const [first, second, third] = [await box(buttons.nth(0)), await box(buttons.nth(1)), await box(buttons.nth(2))];
        expect(second.width, theme).toBeCloseTo(first.width, 0); expect([second.top, third.top, second.height, third.height], theme).toEqual([first.top, first.top, first.height, first.height]);
      }
    });

  for (const lang of ['en', 'ar'] as const)
    test(`COOKIE-CONSENT-06 ${adapter}: Tab reaches accept, reject and the preferences in this order, Escape answers nothing, and long labels keep one width (${lang})`, async ({ page }) => {
      await openCase(page, 'cookie-consent', { lang, adapters: [adapter], viewport: WIDE }); const buttons = region(page, adapter).locator('.hw-button');
      await region(page, adapter).getByRole('link').focus(); for (const index of [0, 1, 2]) { await page.keyboard.press('Tab'); await expect(buttons.nth(index)).toBeFocused(); }
      await page.keyboard.press('Escape'); await expect(region(page, adapter)).toBeVisible(); expect(await reported(page, adapter)).toEqual([]);
      const long = lang === 'ar' ? ['قبول جميع ملفات تعريف الارتباط الاختيارية', 'رفض جميع ملفات تعريف الارتباط الاختيارية', 'اختيار ملفات تعريف الارتباط بالتفصيل'] : ['Accept all of the optional cookies of this service', 'Reject all', 'Choose the optional cookies one by one'];
      await buttons.evaluateAll((nodes, labels) => nodes.forEach((node, index) => { node.textContent = labels[index]!; }), long);
      const boxes = async () => [await box(buttons.nth(0)), await box(buttons.nth(1)), await box(buttons.nth(2))] as const;
      for (const width of [1280, 660]) {
        await page.setViewportSize({ width, height: 900 }); const [accept, reject, other] = await boxes(); expect(reject.width, `${width}`).toBeCloseTo(accept.width, 0); expect([reject.top, other.top], `${width}`).toEqual([accept.top, accept.top]);
        expect(lang === 'ar' ? accept.left >= reject.right && reject.left >= other.right : accept.right <= reject.left && reject.right <= other.left, `${width}`).toBe(true); expect(await clipped(page, adapter), `${width}`).toEqual([]);
      }
      await page.setViewportSize(NARROW); const [accept, reject, other] = await boxes(); for (const { width } of [reject, other]) expect(width).toBeCloseTo(accept.width, 0);
      expect(accept.bottom).toBeLessThanOrEqual(reject.top); expect(reject.bottom).toBeLessThanOrEqual(other.top); expect(await clipped(page, adapter)).toEqual([]);
    });
}
