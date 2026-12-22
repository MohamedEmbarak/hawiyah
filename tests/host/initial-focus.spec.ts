import { expect, test } from '@playwright/test';
import { ADAPTERS, openCase, section } from './support';

// INITIAL-FOCUS-01 (browser half), the focusing steps of showModal() in Chromium: the
// marked control of the content takes the first focus on every opening and focus does
// not visit the close button on the way; Escape returns it to the opener.
for (const adapter of ADAPTERS) {
  test(`INITIAL-FOCUS-01 ${adapter}: the marked control takes the first focus on every opening`, async ({ page }) => {
    await openCase(page, 'INITIAL-FOCUS-01', { adapters: [adapter] });
    const opener = section(page, adapter).getByRole('button', { name: 'Edit details', exact: true });
    const dialog = section(page, adapter).getByRole('dialog', { name: 'Contact details' });
    await page.evaluate(() => {
      const visited: string[] = [];
      Object.assign(window, { visited });
      document.addEventListener('focusin', ({ target }) => {
        if (target instanceof HTMLElement && target.closest('dialog')) visited.push(target.getAttribute('name') ?? target.localName);
      });
    });
    for (const opening of ['first', 'second']) {
      await opener.click();
      await expect(dialog, `${opening} opening`).toBeVisible();
      await expect(dialog.getByRole('textbox', { name: 'Mobile number' }), `${opening} opening`).toBeFocused();
      expect(await page.evaluate(() => (window as unknown as { visited: string[] }).visited.splice(0)), `${opening} opening`).toEqual(['phone']);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    }
  });
}
