import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { clipped, expectFocus, focusedPart, NARROW, tabOrder, WIDE } from './request-parts';
import { ADAPTERS, openCase, section, type Adapter } from './support';

const CASE = 'request-list';
const PANEL = ['group 1', 'review', 'documents', 'approved', 'rejected', 'group 2', 'number', 'region', 'apply', 'clear'];
const PAGES = ['page previous', 'page 1', 'page 2', 'page 3', 'page next'];
// The area of the table is a tab stop only while it hides something: at 320 px, not at 1280 px.
const RESULTS = ['sort', 'page size', ...PAGES], NARROW_RESULTS = ['sort', 'page size', 'table', ...PAGES];

const view = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-results');
const status = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-results-status');
const rows = (page: Page, adapter: Adapter) => section(page, adapter).locator('tbody th').allTextContents();
const chips = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-chip');
const current = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-pagination [aria-current="page"]');

/** Moves focus as a reader does, with Tab or Shift+Tab. */
async function tabTo(page: Page, part: string, key: 'Tab' | 'Shift+Tab' = 'Tab'): Promise<void> {
  for (let step = 0; step < 40; step++) {
    await page.keyboard.press(key);
    if (await focusedPart(page) === part) return;
  }
  throw new Error(`${key} does not reach "${part}".`);
}

/** Every text the status takes, in order, as a screen reader hears it. */
const listen = (page: Page, adapter: Adapter) => status(page, adapter).evaluate((node) => {
  const live = node as HTMLElement & { heard: string[] };
  live.heard = [];
  new MutationObserver(() => live.heard.push(live.textContent!)).observe(live, { childList: true, characterData: true, subtree: true });
});
const heard = (page: Page, adapter: Adapter) => status(page, adapter).evaluate((node) => (node as HTMLElement & { heard: string[] }).heard.splice(0));
/** Runs `act`, which makes the application load, and waits for the answer. The server holds it until `look` has read the loading list. */
async function load(page: Page, adapter: Adapter, act: () => Promise<unknown>, { end = 'ready', look }: { end?: 'ready' | 'empty' | 'error'; look?: () => Promise<unknown> } = {}): Promise<void> {
  await page.evaluate(() => { document.body.dataset.hold = ''; });
  await act();
  await expect(view(page, adapter)).toHaveAttribute('data-status', 'loading');
  await look?.();
  await page.evaluate(() => { delete document.body.dataset.hold; });
  await expect(view(page, adapter)).toHaveAttribute('data-status', end);
}

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) {
    const t = (en: string, ar: string) => (lang === 'ar' ? ar : en);
    const loading = t('Loading the requests', 'جارٍ تحميل الطلبات');

    test(`REQUEST-LIST-01 ${adapter}: a reader filters, sorts and pages with the keyboard alone at 1280 px (${lang})`, async ({ page }) => {
      test.slow();
      await openCase(page, CASE, { lang, adapters: [adapter], viewport: WIDE });
      expect(await tabOrder(page)).toEqual([...PANEL, ...RESULTS]);
      await listen(page, adapter);
      const all = await rows(page, adapter);

      // Filter: the old rows stay, marked as busy, until the new ones are there. Focus stays on the button.
      await page.locator('summary').first().focus();
      await tabTo(page, 'review');
      await page.keyboard.press('Space');
      await tabTo(page, 'apply');
      const content = view(page, adapter).locator('.hw-results-content');
      await load(page, adapter, () => page.keyboard.press('Enter'), { look: async () => {
        await expect(content).toHaveAttribute('aria-busy', 'true');
        expect(await rows(page, adapter)).toEqual(all);
      } });
      await expect(content).not.toHaveAttribute('aria-busy', /./);
      await expect(section(page, adapter).locator('tbody td:nth-of-type(3)')).toHaveText(Array(10).fill(t('Under review', 'قيد المراجعة')) as string[]);
      expect(await heard(page, adapter)).toEqual([loading, t('11 requests', '11 طلبًا')]);
      await expect(chips(page, adapter)).toHaveText([t('Status: Under review', 'الحالة: قيد المراجعة')]);
      await expectFocus(page, 'apply');

      // Sort and page size: the select keeps focus, and the first page shows.
      await tabTo(page, 'sort');
      await load(page, adapter, () => page.keyboard.press('ArrowDown'));
      await expectFocus(page, 'sort');
      expect((await rows(page, adapter))[0]).toBe('REQ-1176');
      await tabTo(page, 'page size');
      await load(page, adapter, () => page.keyboard.press('ArrowUp'));
      await expect(section(page, adapter).locator('tbody tr')).toHaveCount(5);
      await expectFocus(page, 'page size');
      expect(await heard(page, adapter)).toEqual([loading, t('11 requests', '11 طلبًا'), loading, t('11 requests', '11 طلبًا')]);

      // Page: the heading takes focus, and the reader goes on from there.
      await tabTo(page, 'page 2');
      await load(page, adapter, () => page.keyboard.press('Enter'), { look: () => expectFocus(page, 'title') });
      await expect(current(page, adapter)).toHaveText('2');
      await expectFocus(page, 'title');
      await page.keyboard.press('Tab');
      await expectFocus(page, 'sort');

      // The last chip leaves with its filter: focus goes to the panel, whose checkbox is off again.
      await page.keyboard.press('Shift+Tab');
      await expectFocus(page, 'chip 1');
      await load(page, adapter, () => page.keyboard.press('Enter'));
      await expectFocus(page, 'review');
      await expect(section(page, adapter).locator('[value="review"]')).not.toBeChecked();
      await expect(status(page, adapter)).toHaveText(t('28 requests', '28 طلبًا'));
      await expect(current(page, adapter)).toHaveText('1');

      // A page behind the dots, chosen from their list.
      await tabTo(page, 'page 2');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await tabTo(page, 'page 4');
      await load(page, adapter, () => page.keyboard.press('Enter'));
      await expect(current(page, adapter)).toHaveText('4');
      await expectFocus(page, 'title');
    });

    test(`REQUEST-LIST-02 ${adapter}: at 320 px the panel opens, filters, counts and closes with the keyboard alone (${lang})`, async ({ page }) => {
      test.slow();
      await openCase(page, CASE, { lang, adapters: [adapter], viewport: NARROW });
      const toggle = section(page, adapter).locator('.hw-filter-panel-toggle'), label = t('Filter', 'تصفية');
      // The panel folds in the first frame after it has been measured: before that, Tab would enter a filter that is about to go.
      await expect(toggle).toBeVisible();
      expect(await tabOrder(page)).toEqual(['toggle', ...NARROW_RESULTS]);
      await tabTo(page, 'toggle');
      await page.keyboard.press('Enter');
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      expect(await tabOrder(page)).toEqual(['toggle', ...PANEL, ...NARROW_RESULTS]);
      await toggle.focus();
      await tabTo(page, 'approved');
      await page.keyboard.press('Space');
      await tabTo(page, 'region');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Tab');
      await load(page, adapter, () => page.keyboard.press('Enter'));
      await expectFocus(page, 'toggle');
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(toggle).toHaveText(`${label} ${t('2 applied', 'عاملان')}`);
      await expect(chips(page, adapter)).toHaveCount(2);
      expect(await clipped(page, adapter)).toEqual([]);

      // Focus: the next chip, then the toggle, because the panel is closed.
      await tabTo(page, 'chip 1');
      await load(page, adapter, () => page.keyboard.press('Enter'));
      await expect(chips(page, adapter)).toHaveCount(1);
      await expectFocus(page, 'chip 1');
      await load(page, adapter, () => page.keyboard.press('Enter'));
      await expectFocus(page, 'toggle');
      await expect(toggle).toHaveText(label);
      await expect(status(page, adapter)).toHaveText(t('28 requests', '28 طلبًا'));
    });
  }

  test(`REQUEST-LIST-03 ${adapter}: a failed request keeps the rows and focus, and a retry leads to the heading`, async ({ page, context }) => {
    test.slow();
    await openCase(page, CASE, { adapters: [adapter], viewport: WIDE });
    await listen(page, adapter);
    const all = await rows(page, adapter), alert = view(page, adapter).getByRole('alert');
    await context.setOffline(true);
    await section(page, adapter).locator('.hw-results-controls select').first().focus();
    await load(page, adapter, () => page.keyboard.press('ArrowDown'), { end: 'error' });
    await expect(alert).toContainText('The requests could not be loaded.');
    await expectFocus(page, 'sort');
    expect(await rows(page, adapter)).toEqual(all);
    // The status is silent, because the alert speaks.
    expect(await heard(page, adapter)).toEqual(['Loading the requests', '']);

    // Still offline: the alert goes, and comes back with the button.
    const loading = async () => { await expect(alert).toBeHidden(); await expectFocus(page, 'title'); };
    await tabTo(page, 'retry');
    await load(page, adapter, () => page.keyboard.press('Enter'), { end: 'error', look: loading });
    await expectFocus(page, 'title');
    await context.setOffline(false);
    await tabTo(page, 'retry');
    await load(page, adapter, () => page.keyboard.press('Enter'), { look: loading });
    await expectFocus(page, 'title');
    await expect(alert).toBeHidden();
    expect((await rows(page, adapter))[0]).toBe('REQ-1190');
    expect(await heard(page, adapter)).toEqual(['Loading the requests', '', 'Loading the requests', '28 requests']);
  });

  test(`REQUEST-LIST-04 ${adapter}: without a match only the empty message shows, and its button brings the list back`, async ({ page }) => {
    test.slow();
    await openCase(page, CASE, { adapters: [adapter], viewport: WIDE });
    await listen(page, adapter);
    await section(page, adapter).locator('input[name="number"]').focus();
    await page.keyboard.type('REQ-9998');
    await load(page, adapter, () => page.keyboard.press('Enter'), { end: 'empty' });
    await expectFocus(page, 'number');
    expect(await heard(page, adapter)).toEqual(['Loading the requests', 'No request matches the filters']);
    await expect(section(page, adapter).locator('table')).toBeHidden();
    await expect(section(page, adapter).locator('.hw-pagination'), 'no pages of an empty list').toBeHidden();
    expect(await tabOrder(page)).toEqual([...PANEL, 'chip 1', 'sort', 'page size', 'empty action']);
    await section(page, adapter).locator('.hw-results-controls select').first().focus();
    await tabTo(page, 'empty action');
    await load(page, adapter, () => page.keyboard.press('Enter'));
    await expectFocus(page, 'title');
    await expect(section(page, adapter).locator('tbody tr')).toHaveCount(10);
    await expect(section(page, adapter).locator('input[name="number"]')).toHaveValue('');
    await expect(chips(page, adapter)).toHaveCount(0);
  });

  for (const [lang, mode, viewport] of [['ar', 'light', NARROW], ['en', 'dark', WIDE]] as const)
    test(`REQUEST-LIST-05 ${adapter}: no accessibility violation while the list is filtered, empty, busy and failed (${lang}, ${mode}, ${viewport.width} px)`, async ({ page, context }) => {
      test.slow();
      await openCase(page, CASE, { lang, mode, adapters: [adapter], viewport });
      const check = async (state: string) => {
        const { violations } = await new AxeBuilder({ page }).include('#fixture').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(violations.map((rule) => ({ rule: rule.id, nodes: rule.nodes.map((node) => `${node.target.join(' ')} ${node.failureSummary}`) })), state).toEqual([]);
        expect(await clipped(page, adapter), state).toEqual([]);
      };
      const toggle = section(page, adapter).locator('.hw-filter-panel-toggle');
      if (await toggle.isVisible()) await toggle.click();
      await section(page, adapter).locator('[value="review"]').check();
      await section(page, adapter).locator('[value="documents"]').check();
      await section(page, adapter).locator('select[name="region"]').selectOption('eastern');
      await load(page, adapter, () => section(page, adapter).locator('.hw-filter-panel [type="submit"]').click(), { look: () => check('loading') });
      await check('filtered');
      await context.setOffline(true);
      await load(page, adapter, () => section(page, adapter).locator('.hw-results-controls select').first().selectOption('number'), { end: 'error' });
      await check('failed');
      await context.setOffline(false);
      if (await toggle.isVisible()) await toggle.click();
      await section(page, adapter).locator('input[name="number"]').fill('REQ-9998');
      await load(page, adapter, () => page.keyboard.press('Enter'), { end: 'empty' });
      await check('empty');
    });
}
