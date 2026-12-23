import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { clipped, doubleTextSize, NARROW, reported, WIDE } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

const region = (page: Page, adapter: Adapter) => section(page, adapter).locator('section.hw-notification-list');
const entry = (page: Page, adapter: Adapter, index: number) => region(page, adapter).locator('li').nth(index);
const start = (lang: 'ar' | 'en', { left, right }: { left: number; right: number }) => (lang === 'ar' ? right : left);
const end = (lang: 'ar' | 'en', { left, right }: { left: number; right: number }) => (lang === 'ar' ? left : right);

qualityCases('notification-list');

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const)
    test(`NOTIFICATION-LIST-01 ${adapter}: on a phone the title and the text have the width of the entry, and the close buttons stand in one line (${lang})`, async ({ page }) => {
      await openCase(page, 'notification-list', { lang, adapters: [adapter], viewport: NARROW });
      const row = await box(entry(page, adapter, 1)), title = await box(entry(page, adapter, 1).locator('h3')), text = await box(entry(page, adapter, 1).locator('p')), badge = await box(entry(page, adapter, 1).locator('.hw-badge')), time = await box(entry(page, adapter, 1).locator('time'));
      expect(title.width).toBeGreaterThanOrEqual(200); expect(text.width).toBeGreaterThanOrEqual(row.width - 33);
      // Title, badge, text and date in this order below each other, from one edge.
      expect(badge.top).toBeGreaterThanOrEqual(title.bottom); expect(text.top).toBeGreaterThanOrEqual(badge.bottom); expect(time.top).toBeGreaterThanOrEqual(text.bottom);
      for (const part of [badge, text, time]) expect(start(lang, part)).toBeCloseTo(start(lang, title), 0);
      const closing = await Promise.all([0, 1, 2, 3].map((index) => box(entry(page, adapter, index).locator('[data-hw-dismiss]'))));
      for (const button of closing) { expect([button.width, button.height]).toEqual([40, 40]); expect(end(lang, button)).toBe(end(lang, closing[0]!)); }
      expect(await clipped(page, adapter)).toEqual([]);
    });

  for (const lang of ['en', 'ar'] as const)
    test(`NOTIFICATION-LIST-02 ${adapter}: on a wide page badge and close button stand in the line of the title, and the label of the action begins where the text begins (${lang})`, async ({ page }) => {
      await openCase(page, 'notification-list', { lang, adapters: [adapter], viewport: { width: 760, height: 900 } });
      for (const index of [0, 1]) {
        const parts = entry(page, adapter, index), row = await box(parts), title = await box(parts.locator('h3')), badge = await box(parts.locator('.hw-badge')), close = await box(parts.locator('[data-hw-dismiss]')), text = await box(parts.locator('p'));
        const line = Number.parseFloat((await computed(parts, ['line-height']))['line-height']!), middle = ({ top, bottom }: { top: number; bottom: number }) => (top + bottom) / 2;
        expect(Math.abs(middle(badge) - (title.top + line / 2))).toBeLessThanOrEqual(2); expect(Math.abs(middle(close) - (title.top + line / 2))).toBeLessThanOrEqual(1);
        expect(lang === 'ar' ? title.left >= badge.right && badge.left >= close.right : title.right <= badge.left && badge.right <= close.left).toBe(true);
        // The icon of the close button ends where the text ends.
        const icon = await box(parts.locator('[data-hw-dismiss] .hw-icon')); expect(Math.abs(end(lang, icon) - end(lang, text))).toBeLessThanOrEqual(1);
        const label = await parts.locator('[data-hw-mark-read]').evaluate((node) => { const range = document.createRange(); range.selectNodeContents(node); const { left, right } = range.getBoundingClientRect(); return { left, right }; });
        expect(Math.abs(start(lang, label) - start(lang, text))).toBeLessThanOrEqual(1.5);
        // Not higher than its lines: title, text, date and one row of actions.
        expect(row.height).toBeLessThanOrEqual(title.height + text.height + line + 40 + 32 + 4 * 4 + 4);
      }
    });

  test(`NOTIFICATION-LIST-03 ${adapter}: Tab goes through an entry in the order of its parts, and after an action the focus goes on to the next entry`, async ({ page }) => {
    await openCase(page, 'notification-list', { adapters: [adapter] }); const name = () => page.evaluate(() => document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent);
    await entry(page, adapter, 0).locator('a').focus(); const order = [await name()];
    for (let step = 0; step < 4; step++) { await page.keyboard.press('Tab'); order.push(await name()); }
    expect(order).toEqual(['Request 1042 was approved', 'Mark as read', 'Remove: Request 1042 was approved', 'Mark as read', 'Remove: A document is missing from your request to change the activity of a commercial establishment']);
    await entry(page, adapter, 0).locator('[data-hw-mark-read]').focus(); await page.keyboard.press('Enter'); await expect(entry(page, adapter, 0)).toHaveAttribute('data-state', 'read'); await expect(entry(page, adapter, 1).locator('[data-hw-mark-read]')).toBeFocused();
    await page.keyboard.press('Enter'); await expect(region(page, adapter).locator('[data-hw-mark-read]')).toHaveCount(0); await expect(region(page, adapter)).toBeFocused();
    for (const left of [3, 2, 1, 0]) { await entry(page, adapter, 0).locator('[data-hw-dismiss]').focus(); await page.keyboard.press('Enter'); await expect(region(page, adapter).locator('li')).toHaveCount(left); await expect(left ? entry(page, adapter, 0).locator('[data-hw-dismiss]') : region(page, adapter)).toBeFocused(); }
    await expect(region(page, adapter)).toContainText('No notifications.');
    expect(await reported(page, adapter)).toEqual([{ read: 'approved' }, { read: 'document' }, { dismiss: 'approved' }, { dismiss: 'document' }, { dismiss: 'received' }, { dismiss: 'account' }]);
  });

  for (const lang of ['en', 'ar'] as const)
    test(`NOTIFICATION-LIST-04 ${adapter}: with text of twice the size nothing is cut off (${lang})`, async ({ page }) => {
      await openCase(page, 'notification-list', { lang, adapters: [adapter], viewport: WIDE }); await doubleTextSize(page); expect(await clipped(page, adapter)).toEqual([]);
    });
}
