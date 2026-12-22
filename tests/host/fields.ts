import { expect, type Locator, type Page } from '@playwright/test';
import { box, section, type Adapter } from './support';

// What the specs of the typed fields share: a clipboard without a permission, the data of a submission, an Enter right
// behind the text, a press whose two halves are apart, and a window that loses the focus.

/** Copies the text as a reader does, with the keyboard from another field: no browser asks for a permission then. */
export async function copyText(page: Page, text: string): Promise<void> {
  await page.evaluate((value) => {
    const source = document.getElementById('copy-source') ?? document.body.appendChild(Object.assign(document.createElement('textarea'), { id: 'copy-source' }));
    (source as HTMLTextAreaElement).value = value;
    (source as HTMLTextAreaElement).select();
  }, text);
  await expect(page.locator('#copy-source')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+C');
}

/** Stops the submissions of one adapter's form. The function it returns gives the entries of the last one, or null. */
export async function watchSubmissions(page: Page, adapter: Adapter): Promise<() => Promise<[string, string][] | null>> {
  const form = section(page, adapter).locator('form');
  await form.evaluate((node: HTMLFormElement) => node.addEventListener('submit', (event) => {
    event.preventDefault();
    node.dataset.sent = JSON.stringify([...new FormData(node)]);
  }));
  return async () => JSON.parse((await form.getAttribute('data-sent')) ?? 'null') as [string, string][] | null;
}

/** Writes the text at the caret and submits the form right behind it, as a barcode scanner does whose Enter follows the
 * last character: between two keys a browser runs the microtasks, but maybe no timer and no frame. */
export const typeAndSubmit = (input: Locator, text: string): Promise<void> => input.evaluate(async (node: HTMLInputElement, typed) => {
  document.execCommand('insertText', false, typed);
  await Promise.resolve();
  node.form!.requestSubmit();
}, text);

/** The labels whose required mark stands on another line than the end of the label. */
export const loneMarks = (area: Locator): Promise<string[]> => area.locator('.hw-label > .hw-required-marker').evaluateAll((marks) => marks.filter((mark) => {
  const text = mark.previousSibling as Text, end = text.data.trimEnd().length, letter = document.createRange();
  letter.setStart(text, end - 1);
  letter.setEnd(text, end);
  return Math.abs(letter.getBoundingClientRect().bottom - mark.getBoundingClientRect().bottom) > 2;
}).map((mark) => mark.parentElement!.textContent!));

/** Two frames, in which an adapter would have rendered a change. */
export const rendered = (page: Page): Promise<void> => page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

/** Starts a press at the upper edge of a button and holds it. Returns how far the button has moved under the pointer. */
export async function hold(page: Page, button: Locator): Promise<number> {
  await button.scrollIntoViewIfNeeded();
  const before = await box(button);
  await page.mouse.move((before.left + before.right) / 2, before.top + 4);
  await page.mouse.down();
  await rendered(page);
  return (await box(button)).top - before.top;
}

/** Gives the focus to another window, and back. Playwright keeps every page focused; only the DevTools protocol of
 * Chromium can change that. */
export async function openOtherWindow(page: Page): Promise<{ back(): Promise<void> }> {
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setFocusEmulationEnabled', { enabled: false });
  const other = await page.context().newPage();
  await other.bringToFront();
  await expect.poll(() => page.evaluate(() => document.hasFocus())).toBe(false);
  return { back: async () => { await page.bringToFront(); await expect.poll(() => page.evaluate(() => document.hasFocus())).toBe(true); await other.close(); } };
}
