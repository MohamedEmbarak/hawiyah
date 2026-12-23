import { expect, test, type Locator, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, openCase, screenKeyboard, section, type Adapter } from './support';

// A form around the body and the footer of a dialog, which only the parts can build.
const opener = (page: Page, adapter: Adapter) => section(page, adapter).getByRole('button', { name: /^(Change the address|تغيير العنوان)$/ });
async function open(page: Page, adapter: Adapter): Promise<Locator> {
  await opener(page, adapter).click();
  const dialog = section(page, adapter).locator('dialog[open]');
  await expect(dialog).toBeVisible(); return dialog;
}

qualityCases('dialog-parts', { prepare: async (page, adapter) => { await open(page, adapter); }, modal: true });

for (const adapter of ADAPTERS) {
  test(`[DIALOG-PARTS-02] ${adapter}: the fields scroll between the title and the buttons, and the last button sends the form`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCase(page, 'dialog-parts', { adapters: [adapter], viewport: { width: 320, height: 500 } });
    const dialog = await open(page, adapter), title = dialog.getByRole('heading', { name: 'Delivery address' }), save = dialog.getByRole('button', { name: 'Save the address' }), result = section(page, adapter).locator('output');
    await expect(dialog).toHaveAccessibleName('Delivery address'); await expect(dialog).toHaveAccessibleDescription('The card is sent to this address.');
    // Safari scrolls a field into view a moment after it has the focus.
    const inView = (part: Locator) => expect.poll(async () => { const { top, bottom } = await box(part); return top >= 0 && bottom <= 500; }).toBe(true);
    const body = dialog.locator('.hw-dialog-body'), before = await Promise.all([box(title), box(save)]);
    expect(await body.evaluate(node => node.scrollHeight - node.clientHeight)).toBeGreaterThan(100); await inView(title); await inView(save);
    // Tab reaches the fields, so the body itself is no stop.
    await expect(body).not.toHaveAttribute('tabindex'); await expect(body).not.toHaveAttribute('role');
    const last = dialog.getByRole('textbox', { name: 'Unit number' }); await last.focus(); await inView(last); expect(await body.evaluate(node => node.scrollTop)).toBeGreaterThan(100);
    expect(await Promise.all([box(title), box(save)])).toEqual(before); expect(await dialog.evaluate(node => node.scrollTop)).toBe(0);
    // The browser checks the form: the first field is required.
    await save.click(); await expect(dialog).toBeVisible(); const name = dialog.getByRole('textbox', { name: 'Name of the recipient' }); await expect(name).toBeFocused(); await inView(name);
    await name.fill('Sara'); await last.fill('12'); await last.press('Enter');
    await expect(dialog).toHaveCount(0); await expect(result).toHaveText('Sara, 12'); await expect(opener(page, adapter)).toBeFocused();
  });
  test(`[DIALOG-KEYBOARD-02] ${adapter}: the field with the focus comes back into view when the on-screen keyboard covers it`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await openCase(page, 'dialog-parts', { adapters: [adapter], viewport: { width: 360, height: 640 } });
    const dialog = await open(page, adapter), last = dialog.getByRole('textbox', { name: 'Unit number' }), above = (part: Locator) => expect.poll(async () => { const { top, bottom } = await box(part); return top >= 0 && bottom <= 340; }).toBe(true);
    await last.focus(); await expect.poll(async () => (await box(last)).bottom).toBeLessThanOrEqual(640); expect((await box(last)).bottom).toBeGreaterThan(340);
    await screenKeyboard(page, 340); await above(last); await above(dialog.getByRole('button', { name: 'Save the address' })); await above(dialog.getByRole('heading')); await expect(last).toBeFocused();
  });
  test(`[DIALOG-PARTS-03] ${adapter}: the buttons that close it keep what was typed, and send nothing`, async ({ page }) => {
    await openCase(page, 'dialog-parts', { adapters: [adapter] }); const result = section(page, adapter).locator('output');
    for (const name of ['Cancel', 'Close']) {
      const dialog = await open(page, adapter), field = dialog.getByRole('textbox', { name: 'City' }); if (name === 'Close') await expect(field).toHaveValue('Riyadh'); else await field.fill('Riyadh');
      await dialog.getByRole('button', { name, exact: true }).click(); await expect(dialog).toHaveCount(0); await expect(opener(page, adapter)).toBeFocused();
    }
    await expect(result).toBeEmpty();
  });
}
