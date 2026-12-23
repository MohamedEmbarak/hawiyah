import { expect, test, type Locator, type Page } from '@playwright/test';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

// The case dialog-closing in a browser: which part takes an Escape, what a refused request leaves as it was, what the page
// behind the dialog does meanwhile, and where the focus is afterwards.
const KINDS = ['dialog', 'drawer'] as const;
type Kind = (typeof KINDS)[number];

async function start(page: Page, adapter: Adapter): Promise<Locator> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCase(page, 'dialog-closing', { adapters: [adapter], viewport: { width: 1280, height: 720 } });
  return section(page, adapter);
}
const opener = (root: Locator, kind: Kind) => root.getByRole('button', { name: `Open the ${kind}` });
async function open(root: Locator, kind: Kind): Promise<Locator> {
  await opener(root, kind).click();
  const dialog = root.locator('dialog[open]'); await expect(dialog).toBeVisible(); return dialog;
}
/** Compares what the application has heard since the last comparison. */
function listen(root: Locator): (expected: string, name?: string) => Promise<void> {
  let heard = '';
  return async (expected, name) => { heard = `${heard} ${expected}`.trim(); await expect(root.locator('output'), name).toHaveText(heard); };
}
/** Two frames later the page has done what it was going to do. */
const settled = (page: Page) => page.evaluate(() => new Promise(resolve => { requestAnimationFrame(() => requestAnimationFrame(resolve)); }));

for (const adapter of ADAPTERS) {
  test(`[DIALOG-REQUEST-03] ${adapter}: a refused Escape leaves the dialog open, however often the key is pressed`, async ({ page }) => {
    const root = await start(page, adapter), hears = listen(root);
    for (const kind of KINDS) {
      const dialog = await open(root, kind), keep = dialog.getByRole('checkbox', { name: 'Keep it open' }); await hears('open:true complete:true', kind);
      await keep.check(); const name = dialog.getByRole('textbox', { name: 'Name' }); await name.fill('Plan');
      for (let press = 0; press < 3; press++) { await page.keyboard.press('Escape'); await hears('request:escape', `${kind}, press ${press + 1}`); await expect(dialog).toBeVisible(); await expect(name).toBeFocused(); }
      await dialog.getByRole('button', { name: 'Close' }).click(); await hears('request:close-button', kind); await page.mouse.click(8, 700); await hears('request:backdrop', kind);
      // A search field hands its Escape on to the dialog, which asks once.
      const search = dialog.getByRole('searchbox', { name: 'Search' }); await search.fill('Plan'); await search.press('Escape'); await hears('request:escape', `${kind}, from the search`); await expect(search).toHaveValue('Plan');
      await expect(dialog).toBeVisible(); await expect(name).toHaveValue('Plan');
      await keep.uncheck(); await page.keyboard.press('Escape'); await hears('request:escape open:false complete:false', kind); await expect(dialog).toHaveCount(0); await expect(opener(root, kind)).toBeFocused();
    }
  });

  test(`[DIALOG-ESCAPE-01] ${adapter}: Escape closes what is open inside the dialog first, and then the dialog`, async ({ page }) => {
    const root = await start(page, adapter), hears = listen(root);
    for (const kind of KINDS) {
      const dialog = await open(root, kind); await hears('open:true complete:true', kind);
      const inner: Array<[name: string, use: () => Promise<void>, shown: Locator]> = [
        ['menu', () => dialog.getByRole('button', { name: 'Actions' }).click(), dialog.getByRole('menuitem', { name: 'Rename' })],
        // The pointer rests on the button while the focus is on a field.
        ['tooltip', async () => { await dialog.getByRole('textbox', { name: 'Name' }).focus(); await dialog.getByRole('button', { name: 'Help' }).hover(); }, dialog.getByText('PDF up to 5 MB')],
        ['popover of the browser', () => dialog.getByRole('button', { name: 'More' }).click(), dialog.getByText('Files are checked first.')],
      ];
      for (const [name, use, shown] of inner) {
        await use(); await expect(shown, name).toBeVisible();
        await page.keyboard.press('Escape'); await expect(shown, name).toBeHidden(); await expect(dialog.first(), name).toBeVisible();
      }
      await dialog.getByRole('button', { name: 'Remove' }).click(); await expect(dialog).toHaveCount(2); await expect(dialog.last()).toHaveAccessibleName('Remove the file?');
      // Only the dialog in front darkens the page.
      expect([(await computed(dialog.first(), ['opacity'], '::backdrop'))['opacity'], (await computed(dialog.last(), ['opacity'], '::backdrop'))['opacity']], `${kind}, the backdrops`).toEqual(['0', '1']);
      await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(1); await expect(dialog.getByRole('button', { name: 'Remove' })).toBeFocused(); expect((await computed(dialog, ['opacity'], '::backdrop'))['opacity']).toBe('1');
      // A file dialog that was canceled is no wish to leave.
      await dialog.locator('input[type="file"]').evaluate(input => input.dispatchEvent(new Event('cancel', { bubbles: true }))); await settled(page); await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape'); await hears('request:escape open:false complete:false', kind); await expect(dialog).toHaveCount(0);
    }
  });

  test(`[DIALOG-LOCK-02] ${adapter}: the page behind it neither scrolls nor moves, and the focus returns after every way out`, async ({ page, browserName }) => {
    const root = await start(page, adapter), hears = listen(root); await page.evaluate(() => scrollTo(0, 40));
    const place = () => page.evaluate(() => [scrollY, document.querySelector('.fixture-root')!.getBoundingClientRect().left, document.querySelector('.fixture-root')!.getBoundingClientRect().right].map(Math.round));
    for (const kind of KINDS) {
      const ways: Array<[words: string, use: (dialog: Locator) => Promise<void>]> = [
        ['request:escape open:false complete:false', () => page.keyboard.press('Escape')],
        ['request:close-button open:false complete:false', dialog => dialog.getByRole('button', { name: 'Close' }).click()],
        ['request:backdrop open:false complete:false', () => page.mouse.click(8, 700)],
        // A form with method="dialog" is a decision of the application.
        ['open:false complete:false', dialog => dialog.getByRole('button', { name: 'Save' }).click()],
      ];
      const before = await place();
      for (const [words, use] of ways) {
        const dialog = await open(root, kind); await hears('open:true complete:true', words); expect(await place(), words).toEqual(before);
        // Firefox moves the wheel in a task of its own, so every browser gets the same time.
        await page.mouse.move(8, 700); await page.mouse.wheel(0, 300); await page.waitForTimeout(browserName === 'firefox' ? 200 : 100); expect(await place(), `${words}: the wheel beside it`).toEqual(before);
        await use(dialog); await hears(words); await expect(dialog, words).toHaveCount(0); await expect(opener(root, kind), words).toBeFocused(); expect(await place(), words).toEqual(before);
      }
    }
    await page.mouse.move(8, 700); await page.mouse.wheel(0, 300); await expect.poll(async () => (await place())[0], 'afterwards the page scrolls again').toBeGreaterThan(100);
  });

  test(`[DIALOG-LOCK-03] ${adapter}: a dialog that is taken away while it is open leaves the page usable`, async ({ page }) => {
    const root = await start(page, adapter), dialog = await open(root, 'dialog');
    await dialog.getByRole('button', { name: 'Take it away' }).click(); await expect(root.locator('dialog[open]')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-hw-scroll-locked'); await page.mouse.move(8, 700); await page.mouse.wheel(0, 300); await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
    await opener(root, 'drawer').click(); const drawer = root.locator('dialog[open]'); await expect(drawer).toBeVisible(); expect((await box(drawer)).right).toBe(1280);
  });
}
