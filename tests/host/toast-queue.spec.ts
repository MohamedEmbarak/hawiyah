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
    const ring = await upload.locator('.hw-toast-icon').evaluate((node) => { const style = getComputedStyle(node), words = node.nextElementSibling!.getBoundingClientRect(), own = (node as HTMLElement); return { name: style.animationName, size: [own.offsetWidth, own.offsetHeight], gap: Math.round(getComputedStyle(node).direction === 'rtl' ? own.offsetLeft - (words.right - own.offsetParent!.getBoundingClientRect().left) : words.left - own.offsetParent!.getBoundingClientRect().left - own.offsetLeft - own.offsetWidth) }; });
    expect(ring).toEqual({ name: 'hw-spin', size: [20, 20], gap: 12 }); await expect(upload.getByRole('status')).toHaveCount(0);
    await press(page, adapter, 'finish'); await expect(upload.locator('.hw-toast-icon')).toHaveAttribute('data-icon', 'checkmark-circle-02'); await expect(upload.locator('p')).toHaveText('passport.pdf'); expect(await upload.evaluate((node, before) => node === before, element)).toBe(true);
    await press(page, adapter, 'upload'); await expect(upload.locator('.hw-spinner')).toBeVisible(); await press(page, adapter, 'stop'); await expect(region(page, adapter).getByRole('alert').locator('[data-hw-toast="upload"] strong')).toHaveText('File not uploaded'); await expect(upload).toHaveCount(1);
  });

  test(`toast-queue ${adapter} [TOAST-QUEUE-22] a text that looks like markup is read as it is`, async ({ page }) => {
    await openCase(page, 'toast-queue', { adapters: [adapter] }); const title = await page.title(); await toast(page, adapter, 'hours').locator('[data-hw-dismiss]').click(); await toast(page, adapter, 'waits').locator('[data-hw-dismiss]').click();
    await press(page, adapter, 'markup'); await expect(toast(page, adapter, 'markup').locator('strong')).toHaveText('<b>Note</b>'); await expect(toast(page, adapter, 'markup').locator('p')).toContainText('onerror='); await expect(toast(page, adapter, 'markup').locator('img, b')).toHaveCount(0); expect(await page.title()).toBe(title);
  });
}
