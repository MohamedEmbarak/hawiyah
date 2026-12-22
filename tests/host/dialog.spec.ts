import { expect, test, type Locator } from '@playwright/test';
import { ADAPTERS, openCase, section } from './support';

// DIALOG-01: closing a dialog returns focus to the button that opened it, and
// leaves focus where the reader has put it since.
const opener = (root: Locator) => root.getByRole('button', { name: 'Review request' });

for (const adapter of ADAPTERS) {
  test(`DIALOG-01 ${adapter}: Escape and the close button return focus to the button that opened the dialog`, async ({ page }) => {
    await openCase(page, 'DIALOG-01', { adapters: [adapter] });
    const root = section(page, adapter);
    const dialog = root.locator('dialog');
    for (const close of [() => page.keyboard.press('Escape'), () => dialog.getByRole('button', { name: 'Close' }).click()]) {
      await opener(root).click();
      await expect(dialog).toBeVisible();
      await close();
      await expect(dialog).toBeHidden();
      await expect(opener(root)).toBeFocused();
    }
  });

  test(`DIALOG-01 ${adapter}: focus that moves on before the close event arrives stays where it is`, async ({ page }) => {
    await openCase(page, 'DIALOG-01', { adapters: [adapter] });
    const root = section(page, adapter);
    await opener(root).click();
    await expect(root.locator('dialog')).toBeVisible();
    // The dialog closes, the reader enters the field, and only then the browser reports the closing.
    const focused = await root.evaluate(async (node) => {
      const dialog = node.querySelector('dialog')!;
      const field = node.querySelector('input')!;
      const reported = new Promise((resolve) => dialog.addEventListener('close', () => setTimeout(resolve, 50), { once: true }));
      dialog.close();
      field.focus();
      await reported;
      const active = document.activeElement;
      return active === field ? 'the field' : active?.textContent?.trim() || active?.tagName;
    });
    expect(focused).toBe('the field');
  });
}
