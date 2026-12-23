import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, openCase, section, type Adapter } from './support';

qualityCases('toast-queue');

const region = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-toast-region');
const toast = (page: Page, adapter: Adapter, id: string) => region(page, adapter).locator(`[data-hw-toast="${id}"]`);
const ids = (page: Page, adapter: Adapter) => region(page, adapter).locator('.hw-toast').evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).dataset.hwToast));
const press = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-do="${name}"]`).click();

for (const adapter of ADAPTERS) {
  test(`toast-queue ${adapter} [TOAST-QUEUE-20] three messages are shown besides the urgent one; the next one comes when one goes, and the focus stays among them`, async ({ page }) => {
    await openCase(page, 'toast-queue', { adapters: [adapter] });
    await expect.poll(() => ids(page, adapter)).toEqual(['offline', 'hours', 'sent', 'report']);
    await toast(page, adapter, 'sent').locator('[data-hw-dismiss]').focus(); await page.keyboard.press('Enter');
    await expect.poll(() => ids(page, adapter)).toEqual(['offline', 'waits', 'hours', 'report']); await expect(toast(page, adapter, 'report').locator('[data-hw-dismiss]')).toBeFocused();
    await press(page, adapter, 'add'); await press(page, adapter, 'add'); await expect.poll(() => ids(page, adapter)).toEqual(['offline', 'waits', 'hours', 'report']);
    for (const id of ['report', 'hours']) await toast(page, adapter, id).locator('[data-hw-dismiss]').click();
    await expect.poll(() => ids(page, adapter)).toEqual(['offline', 'draft-2', 'draft-1', 'waits']);
    // The same error again takes the place of the first one.
    await press(page, adapter, 'offline'); await press(page, adapter, 'offline'); await expect(region(page, adapter).getByRole('alert').locator('.hw-toast')).toHaveCount(1);
  });

  test(`toast-queue ${adapter} [TOAST-QUEUE-21] the ring of an upload turns in the place of the icon, and its result takes the same message`, async ({ page }) => {
    await openCase(page, 'toast-queue', { adapters: [adapter] }); for (const id of ['report', 'sent', 'hours', 'waits']) await toast(page, adapter, id).locator('[data-hw-dismiss]').click();
    await press(page, adapter, 'upload'); const upload = toast(page, adapter, 'upload'); await expect(upload).toBeVisible(); const element = await upload.elementHandle();
    const ring = await upload.locator('.hw-toast-icon').evaluate((node) => { const own = node as HTMLElement, words = own.nextElementSibling as HTMLElement; return { name: getComputedStyle(own).animationName, size: [own.offsetWidth, own.offsetHeight], gap: words.offsetLeft - own.offsetLeft - own.offsetWidth }; });
    expect(ring).toEqual({ name: 'hw-spin', size: [20, 20], gap: 12 }); await expect(upload.getByRole('status')).toHaveCount(0);
    await press(page, adapter, 'finish'); await expect(upload.locator('.hw-toast-icon')).toHaveAttribute('data-icon', 'checkmark-circle-02'); await expect(upload.locator('p')).toHaveText('passport.pdf'); expect(await upload.evaluate((node, before) => node === before, element)).toBe(true);
    await press(page, adapter, 'upload'); await expect(upload.locator('.hw-spinner')).toBeVisible(); await press(page, adapter, 'stop'); await expect(region(page, adapter).getByRole('alert').locator('[data-hw-toast="upload"] strong')).toHaveText('File not uploaded'); await expect(upload).toHaveCount(1);
  });

  test(`toast-queue ${adapter} [TOAST-QUEUE-22] a text that looks like markup is read as it is`, async ({ page }) => {
    await openCase(page, 'toast-queue', { adapters: [adapter] }); const title = await page.title(); await toast(page, adapter, 'hours').locator('[data-hw-dismiss]').click(); await toast(page, adapter, 'waits').locator('[data-hw-dismiss]').click();
    await press(page, adapter, 'markup'); await expect(toast(page, adapter, 'markup').locator('strong')).toHaveText('<b>Note</b>'); await expect(toast(page, adapter, 'markup').locator('p')).toContainText('onerror='); await expect(toast(page, adapter, 'markup').locator('img, b')).toHaveCount(0); expect(await page.title()).toBe(title);
  });

  test(`toast-queue ${adapter} [TOAST-KEY-21] F8 leads to the messages, where the outline shows, Tab goes on to the first control, and F8 or Escape leads back`, async ({ page }) => {
    await openCase(page, 'toast-queue', { adapters: [adapter] }); const start = section(page, adapter).locator('[data-do="add"]'); await start.focus(); await page.keyboard.press('F8'); await expect(region(page, adapter)).toBeFocused();
    const outline = await region(page, adapter).evaluate((node) => { const style = getComputedStyle(node); return [style.outlineStyle, style.outlineWidth, style.outlineColor !== getComputedStyle(document.body).backgroundColor]; }); expect(outline).toEqual(['solid', '2px', true]);
    await page.keyboard.press('Tab'); await expect(toast(page, adapter, 'offline').locator('[data-hw-dismiss]')).toBeFocused(); const before = await ids(page, adapter); await page.keyboard.press('Escape'); await expect(start).toBeFocused(); expect(await ids(page, adapter)).toEqual(before);
    await page.keyboard.press('F8'); await page.keyboard.press('F8'); await expect(start).toBeFocused();
  });

  test(`toast-queue ${adapter} [TOAST-KEY-22] after the last message the focus is back in the page, by the key and by a press; the region takes it only when that place has gone`, async ({ page }) => {
    await openCase(page, 'toast-queue', { adapters: [adapter] }); const start = section(page, adapter).locator('[data-do="add"]'); const count = () => region(page, adapter).locator('.hw-toast').count();
    // A message that has waited comes to the top, and the focus goes on to the next one below. So the button that has it says which message goes.
    const focused = () => page.evaluate(() => document.activeElement!.matches('[data-hw-dismiss]') ? document.activeElement!.closest<HTMLElement>('[data-hw-toast]')!.dataset.hwToast! : '');
    const dismissAll = async () => { while (await count()) { await expect.poll(focused).not.toBe(''); const id = await focused(); await page.keyboard.press('Enter'); await expect(toast(page, adapter, id)).toHaveCount(0); } };
    await start.focus(); await page.keyboard.press('F8'); await page.keyboard.press('Tab'); await dismissAll(); await expect(start).toBeFocused();
    // Without a message the key has no meaning here.
    await page.evaluate(() => { window.addEventListener('keydown', (event) => { document.body.dataset.used = String(event.defaultPrevented); }); }); await page.keyboard.press('F8'); await expect(page.locator('body')).toHaveAttribute('data-used', 'false'); await expect(start).toBeFocused();
    await start.click(); await expect(toast(page, adapter, 'draft-1')).toBeVisible(); await start.focus(); await toast(page, adapter, 'draft-1').locator('[data-hw-dismiss]').focus(); await start.evaluate((node) => node.remove()); await page.keyboard.press('Enter'); await expect(toast(page, adapter, 'draft-1')).toHaveCount(0); await expect(region(page, adapter)).toBeFocused();
  });
}
