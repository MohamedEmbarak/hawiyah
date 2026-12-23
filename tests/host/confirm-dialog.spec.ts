import { expect, test, type Locator, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, keyboardFocus, openCase, section, type Adapter } from './support';

// The case confirm-dialog in a browser: where the focus begins, what a reader can still do while the application works, and what
// the application hears.
const opener = (root: Locator, name: string) => root.getByRole('button', { name, exact: true });

qualityCases('confirm-dialog', {
  prepare: async (page, adapter) => {
    const root = section(page, adapter); await root.getByRole('button', { name: /^(Reject the request|رفض الطلب)$/ }).click(); await expect(root.locator('dialog[open]')).toBeVisible();
  },
  modal: true,
});

async function start(page: Page, adapter: Adapter, params?: Record<string, string>) {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await openCase(page, 'confirm-dialog', { adapters: [adapter], viewport: { width: 1280, height: 720 }, params });
  const root = section(page, adapter); let heard = '';
  return {
    root, dialog: root.locator('dialog[open]'),
    ask: async (name: string) => { await keyboardFocus(page, opener(root, name)); await page.keyboard.press('Enter'); const dialog = root.getByRole('alertdialog'); await expect(dialog).toBeVisible(); return dialog; },
    hears: async (words: string) => { heard = `${heard} ${words}`.trim(); await expect(root.locator('output')).toHaveText(heard); },
  };
}

for (const adapter of ADAPTERS) {
  test(`[CONFIRM-WAY-01] ${adapter}: a destructive question begins on the safe answer, and nothing closes it while the application works`, async ({ page }) => {
    const { root, dialog, ask, hears } = await start(page, adapter), question = await ask('Delete the file');
    await expect(question).toHaveAccessibleName('Delete the file?'); await expect(question).toHaveAccessibleDescription('It cannot be restored.');
    const [keep, remove] = [question.getByRole('button', { name: 'Keep it' }), question.getByRole('button', { name: 'Delete' })]; await expect(keep).toBeFocused();
    // An answer has to be given, so a press beside it does nothing.
    await page.mouse.click(8, 700); await expect(question).toBeVisible();
    await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); await expect(opener(root, 'Delete the file')).toBeFocused();
    await ask('Delete the file'); await page.keyboard.press('Enter'); await expect(dialog).toHaveCount(0); await expect(root.locator('output')).toBeEmpty();

    await ask('Delete the file'); await page.keyboard.press('Tab'); await expect(remove).toBeFocused(); const size = await remove.boundingBox();
    await page.keyboard.press('Enter'); await hears('confirmed'); await expect(remove).toHaveAttribute('aria-busy', 'true'); await expect(remove).toHaveAttribute('aria-disabled', 'true');
    // What is announced stands inside the open dialog, because everything beside it is inert.
    await expect(question.getByText('Deleting the file')).toHaveCount(1);
    for (const key of ['Enter', 'Space', 'Escape', 'Escape']) await page.keyboard.press(key);
    await keep.click({ force: true }); await page.mouse.click(8, 700); await remove.focus();
    await expect(question).toBeVisible(); await expect(remove).toBeFocused(); expect(await remove.boundingBox()).toEqual(size); await hears('');
    await page.evaluate(() => { window.dispatchEvent(new Event('finish')); }); await hears('deleted'); await expect(dialog).toHaveCount(0); await expect(opener(root, 'Delete the file')).toBeFocused();
    await ask('Delete the file'); await expect(remove).not.toHaveAttribute('aria-busy'); await expect(keep).toBeFocused();
  });

  test(`[CONFIRM-WAY-02] ${adapter}: a message has one button, and a question with a field sends it with the answer`, async ({ page }) => {
    const { root, dialog, ask, hears } = await start(page, adapter), message = await ask('About the deadline');
    await expect(message.getByRole('button')).toHaveCount(1); await expect(message.getByRole('button', { name: 'Understood' })).toBeFocused();
    await page.keyboard.press('Enter'); await hears('noted'); await expect(dialog).toHaveCount(0); await expect(opener(root, 'About the deadline')).toBeFocused();

    const question = await ask('Reject the request'), reason = question.getByRole('textbox', { name: 'Reason' }), reject = question.getByRole('button', { name: 'Reject' }); await expect(reject).toBeFocused();
    // The field is required, so the browser keeps the form until it is filled in.
    await page.keyboard.press('Enter'); await expect(question).toBeVisible(); await expect(reason).toBeFocused();
    await reason.fill('incomplete'); await page.keyboard.press('Enter'); await hears('rejected:incomplete'); await expect(dialog).toHaveCount(0); await expect(opener(root, 'Reject the request')).toBeFocused();
  });

  test(`[CONFIRM-WAY-03] ${adapter}: a question from code answers with yes or no, and gives the focus back`, async ({ page }) => {
    const { root, dialog, ask, hears } = await start(page, adapter, { ask: '' });
    for (const [answer, use] of [['left', (question: Locator) => question.getByRole('button', { name: 'Leave' }).click()], ['stayed', (question: Locator) => question.getByRole('button', { name: 'Stay' }).click()], ['stayed', () => page.keyboard.press('Escape')]] as const) {
      const question = await ask('Leave the page'); await expect(question).toHaveAccessibleName('Leave the page?'); await expect(question).toHaveAccessibleDescription('Your changes are not saved.');
      await use(question); await hears(answer); await expect(dialog).toHaveCount(0); await expect(opener(root, 'Leave the page')).toBeFocused();
    }
  });
}
