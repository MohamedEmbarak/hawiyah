import { expect, test, type Locator, type Page } from '@playwright/test';
import { ADAPTERS, openCase, section, type Adapter } from './support';

// The case dialog-nested in a browser: a question inside a dialog. Which one is in front, where the focus goes, and that a
// question that nobody sees any more keeps nobody from the page.
async function start(page: Page, adapter: Adapter) {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await openCase(page, 'dialog-nested', { adapters: [adapter], viewport: { width: 1280, height: 720 } });
  const root = section(page, adapter); let heard = '';
  return {
    root, dialogs: root.locator('dialog[open]'), question: root.getByRole('alertdialog', { name: 'Discard the changes?' }), street: root.getByRole('textbox', { name: 'Street' }), button: (name: string) => root.getByRole('button', { name, exact: true }),
    /** What the application has heard of the question. */
    closed: async () => { heard = `${heard} closed`.trim(); await expect(root.locator('output')).toHaveText(heard); },
  };
}
/** Whether the middle of the element is what the reader sees there. */
const inFront = (element: Locator) => element.evaluate(node => { const { left, top, width, height } = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(left + width / 2, top + height / 2)); });

for (const adapter of ADAPTERS) {
  test(`[DIALOG-NEST-01] ${adapter}: a question closes with the dialog around it, and the page is free again`, async ({ page }) => {
    const { root, dialogs, question, street, button, closed } = await start(page, adapter);
    await button('Edit the address').click(); await expect(street).toBeFocused(); await street.fill('King Road');
    await page.keyboard.press('Escape'); await expect(question).toBeVisible(); expect(await inFront(question)).toBe(true); await expect(dialogs).toHaveCount(2);
    await button('Go on editing').click(); await closed(); await expect(dialogs).toHaveCount(1); await expect(street).toBeFocused(); await expect(street).toHaveValue('King Road');
    await button('Close').click(); await expect(question).toBeVisible();
    // The answer closes the form. Nobody closes the question.
    await button('Discard').click(); await closed(); await expect(dialogs).toHaveCount(0); await expect(button('Edit the address')).toBeFocused(); await expect(page.locator('html')).not.toHaveAttribute('data-hw-scroll-locked');
    await button('Edit the address').click(); await expect(dialogs).toHaveCount(1); await expect(question).toBeHidden(); await expect(street).toBeFocused();
    await expect(root.locator('output')).toHaveText('closed closed');
  });

  test(`[DIALOG-NEST-02] ${adapter}: two that open in one change stand one behind the other, and the focus goes back step by step`, async ({ page }) => {
    const { dialogs, question, street, button, closed } = await start(page, adapter);
    await button('Go on where you stopped').click(); await expect(dialogs).toHaveCount(2); await expect(question).toBeVisible(); expect(await inFront(question)).toBe(true); await expect(button('Discard')).toBeFocused();
    // Both wait for the same key. It closes the question alone.
    await page.keyboard.press('Escape'); await closed(); await expect(dialogs).toHaveCount(1); await expect(street).toBeFocused();
    await page.keyboard.press('Escape'); await expect(question).toBeVisible(); await button('Discard').click(); await closed(); await expect(dialogs).toHaveCount(0); await expect(button('Go on where you stopped')).toBeFocused();
  });
}
