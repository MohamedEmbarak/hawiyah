import { expect, test, type Page } from '@playwright/test';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

const region = (page: Page, adapter: Adapter, name: 'page' | 'inside') => section(page, adapter).locator(`.hw-toast-region[data-${name}], [data-${name}] > .hw-toast-region`);
const shown = (page: Page, adapter: Adapter, name: 'page' | 'inside') => region(page, adapter, name).locator('.hw-toast').evaluateAll((nodes) => nodes.map((node) => `${(node as HTMLElement).dataset.hwToast}: ${node.querySelector('p')!.textContent}`));
const dialog = (page: Page, adapter: Adapter) => section(page, adapter).locator('dialog[open]:not([data-ask])');
const open = async (page: Page, adapter: Adapter) => { await section(page, adapter).locator('[data-open]').focus(); await page.keyboard.press('Enter'); await expect(dialog(page, adapter)).toBeVisible(); };
const press = (page: Page, adapter: Adapter, name: string) => dialog(page, adapter).locator(`[data-do="${name}"]`).click();
/** Notes at every message that comes into the region of the page whether the focus was back on the button already. */
const watch = (page: Page, adapter: Adapter) => region(page, adapter, 'page').evaluate((node) => { new MutationObserver((records) => { for (const added of records.flatMap((record) => [...record.addedNodes])) if ((added as Element).matches?.('.hw-toast')) node.dataset.arrived = `${node.dataset.arrived ?? ''}${document.activeElement?.closest('[data-open]') ? 'focus ' : 'early '}`; }).observe(node, { childList: true, subtree: true }); });

for (const adapter of ADAPTERS) {
  test(`toast-while-modal ${adapter} [TOAST-MODAL-20] messages that arrive behind an open dialog are said after it has closed and the focus is back; one of the dialog itself comes at once`, async ({ page }) => {
    await openCase(page, 'toast-while-modal', { adapters: [adapter] }); await expect.poll(() => shown(page, adapter, 'page')).toEqual(['draft: Saved an hour ago.']);
    await open(page, adapter); await press(page, adapter, 'save'); await press(page, adapter, 'copy');
    await expect.poll(() => shown(page, adapter, 'inside')).toEqual(['copied: Link copied']); const [message, button] = [await box(region(page, adapter, 'inside').locator('.hw-toast')), await box(dialog(page, adapter).locator('[data-do="save"]'))]; expect(message.bottom).toBeLessThanOrEqual(button.top);
    expect(await shown(page, adapter, 'page')).toEqual(['draft: Saved an hour ago.']); await watch(page, adapter);
    // The key of the page does not lead behind the dialog.
    await page.keyboard.press('F8'); await expect(dialog(page, adapter).locator('[data-do="copy"]')).toBeFocused();
    await page.keyboard.press('Escape'); await expect(section(page, adapter).locator('[data-open]')).toBeFocused();
    await expect.poll(() => shown(page, adapter, 'page')).toEqual(['failed: Add your passport.', 'saved: You can go on later.', 'draft: Saved just now.']); expect(await region(page, adapter, 'page').getAttribute('data-arrived')).toBe('focus focus ');
  });

  test(`toast-while-modal ${adapter} [TOAST-MODAL-21] a second dialog, which the page opens with its own code, is waited for as well`, async ({ page }) => {
    await openCase(page, 'toast-while-modal', { adapters: [adapter] }); await open(page, adapter); await press(page, adapter, 'remove');
    const ask = section(page, adapter).locator('dialog[data-ask]'); await ask.getByRole('button').click(); await expect(ask).toBeHidden(); await page.waitForTimeout(100); expect(await shown(page, adapter, 'page')).toEqual(['draft: Saved an hour ago.']);
    await dialog(page, adapter).locator('.hw-dialog-header button').click(); await expect.poll(() => shown(page, adapter, 'page')).toEqual(['removed: Request 1042 has no draft any more.', 'draft: Saved an hour ago.']);
    // Without a dialog a message comes at once again.
    await region(page, adapter, 'page').locator('[data-hw-toast="removed"] [data-hw-dismiss]').click(); await expect.poll(() => shown(page, adapter, 'page')).toEqual(['draft: Saved an hour ago.']);
  });
}
