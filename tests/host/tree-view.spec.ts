import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, middleRow, openCase, section, type Adapter } from './support';

const services = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-tree-view').first();
const guide = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-tree-view').last();
const row = (page: Page, adapter: Adapter, name: string) => section(page, adapter).getByRole('treeitem', { name, exact: true });
/** The request of the application comes back, with an error the first time. */
const answer = (page: Page) => page.evaluate(() => { document.dispatchEvent(new Event('fixture:answer')); });
const failure = { en: 'The services could not be loaded. Try again', ar: 'تعذر تحميل الخدمات. إعادة المحاولة' }, loading = { en: 'Loading the services', ar: 'جارٍ تحميل الخدمات' };

// The archive has failed to load, so that a row for another try is there as well as one that loads.
qualityCases('tree-view', { prepare: async (page, adapter) => { await services(page, adapter).locator('.hw-tree-toggle').last().click(); await answer(page); await expect(services(page, adapter).locator('.hw-tree-retry')).toBeVisible(); } });

for (const adapter of ADAPTERS) {
  test(`tree-view ${adapter} [tree-multiple-selection] Tab enters at the first checked row, and Space, Enter, Shift and Control check rows`, async ({ page }) => {
    await openCase(page, 'tree-view', { adapters: [adapter] }); const is = (name: string, checked: 'true' | 'false' | 'mixed') => expect(row(page, adapter, name)).toHaveAttribute('aria-checked', checked);
    await page.keyboard.press('Tab'); await expect(row(page, adapter, 'Commercial licence')).toBeFocused(); await is('Business services', 'mixed'); await is('Licences', 'mixed');
    await page.keyboard.press('Shift+ArrowDown'); await expect(row(page, adapter, 'Health permit')).toBeFocused(); await is('Health permit', 'true');
    // The closed service is passed over, keeps its state and does not hold the branch back.
    await is('Licences', 'true'); await is('Street trading', 'false'); await page.keyboard.press('ArrowDown'); await expect(row(page, adapter, 'Payments and invoices of the entities that your organisation works with')).toBeFocused(); await is('Business services', 'mixed');
    await page.keyboard.press('Space'); await is('Business services', 'true'); await page.keyboard.press('Enter'); await is('Business services', 'mixed');
    await page.keyboard.press('ControlOrMeta+a'); for (const name of ['Business services', 'Housing support', 'Drafts', 'Archive']) await is(name, 'true'); expect(await page.evaluate(() => getSelection()!.toString())).toBe('');
    await page.keyboard.press('ControlOrMeta+a'); for (const name of ['Business services', 'Commercial licence', 'Housing support']) await is(name, 'false');
    // One stop: the next one is the search below the tree, and the way back leads to the row that had the focus.
    await page.keyboard.press('Tab'); await expect(section(page, adapter).getByRole('searchbox')).toBeFocused(); await page.keyboard.press('Shift+Tab'); await expect(row(page, adapter, 'Payments and invoices of the entities that your organisation works with')).toBeFocused();
  });

  test(`tree-view ${adapter} [tree-multiple-selection] the box of a checked and of a mixed row holds a mark, and a click beside it checks the row`, async ({ page }) => {
    await openCase(page, 'tree-view', { adapters: [adapter] }); const boxOf = (name: string) => row(page, adapter, name).locator(':scope > .hw-tree-checkbox');
    /** The colours of the middle line of the box, inside its edge. */
    const inside = async (name: string) => { const shot = await boxOf(name).screenshot(), colours = await middleRow(page, shot); return new Set(colours.slice(2, -2)).size; };
    const { width, height } = await box(boxOf('Commercial licence')); expect([width, height]).toEqual([20, 20]); expect(await inside('Commercial licence')).toBeGreaterThan(1); expect(await inside('Licences')).toBeGreaterThan(1); expect(await inside('Health permit')).toBe(1);
    const look = (name: string) => computed(boxOf(name), ['background-color', 'border-top-color']), checked = await look('Commercial licence'); expect(await look('Licences')).toEqual(checked); expect(await look('Health permit')).not.toEqual(checked);
    await row(page, adapter, 'Health permit').click({ position: { x: 250, y: 20 } }); await expect(row(page, adapter, 'Health permit')).toHaveAttribute('aria-checked', 'true'); await expect.poll(() => look('Health permit')).toEqual(checked); await expect(row(page, adapter, 'Health permit')).toBeFocused();
    await row(page, adapter, 'Street trading').click({ force: true }); await expect(row(page, adapter, 'Street trading')).toHaveAttribute('aria-checked', 'false');
  });

  test(`tree-view ${adapter} [tree-node-selectable] a node that only groups has no box and opens and closes with a press`, async ({ page }) => {
    await openCase(page, 'tree-view', { adapters: [adapter] }); const group = row(page, adapter, 'For individuals'); await expect(group.locator('.hw-tree-checkbox')).toHaveCount(0); expect(await group.evaluate((node) => ['aria-checked', 'aria-selected', 'aria-disabled'].some((name) => node.hasAttribute(name)))).toBe(false);
    await group.click(); await expect(group).toHaveAttribute('aria-expanded', 'false'); await expect(row(page, adapter, 'Housing support')).toBeHidden(); await page.keyboard.press('Enter'); await expect(row(page, adapter, 'Housing support')).toBeVisible(); await expect(group).toBeFocused();
  });

  for (const lang of ['en', 'ar'] as const) test(`tree-view ${adapter} [tree-async-children] a branch opens at once, says that it loads, and offers another try after an error (${lang})`, async ({ page }) => {
    await openCase(page, 'tree-view', { adapters: [adapter], lang }); const archive = services(page, adapter).getByRole('treeitem', { name: lang === 'ar' ? 'الأرشيف' : 'Archive', exact: true }), status = services(page, adapter).locator('.hw-tree-status').last();
    await archive.focus(); await page.keyboard.press(lang === 'ar' ? 'ArrowLeft' : 'ArrowRight'); await expect(archive).toHaveAttribute('aria-expanded', 'true'); await expect(archive).toHaveAttribute('aria-busy', 'true'); await expect(status).toHaveText(loading[lang]);
    // The ring turns where a child has its toggle, and the text starts where the label of a child starts.
    const edge = async (part: ReturnType<typeof row>) => { const { left, right } = await box(part); return lang === 'ar' ? -right : left; }, housing = services(page, adapter).getByRole('treeitem', { name: lang === 'ar' ? 'الدعم السكني' : 'Housing support' });
    const label = await edge(status.locator('.hw-tree-label')), ring = await box(status.locator('.hw-spinner')); expect(label - await edge(housing)).toBe(64); expect(label - await edge(status.locator('.hw-spinner'))).toBe(32); expect(ring.width).toBe(20); expect((await box(status)).height).toBe(40);

    await answer(page); await expect(status).toHaveText(failure[lang]); await expect(archive).not.toHaveAttribute('aria-busy', 'true'); await expect(archive).toBeFocused();
    await page.keyboard.press('ArrowDown'); await expect(status).toBeFocused(); await page.keyboard.press('Enter'); await expect(status).toHaveText(loading[lang]); await expect(archive).toBeFocused();
    await answer(page); const child = services(page, adapter).getByRole('treeitem', { name: lang === 'ar' ? 'الطلبات المغلقة' : 'Closed requests' }); await expect(child).toBeVisible(); await expect(child).toHaveAttribute('aria-level', '2'); await expect(archive).toBeFocused(); await page.keyboard.press('ArrowDown'); await expect(child).toBeFocused();
  });

  test(`tree-view ${adapter} [tree-filtering] a search leaves the matches in their branches, and the text of an empty tree stands in the same list`, async ({ page }) => {
    await openCase(page, 'tree-view', { adapters: [adapter] }); const list = guide(page, adapter), search = section(page, adapter).getByRole('searchbox'), rows = list.getByRole('treeitem'), count = section(page, adapter).getByRole('status').last();
    await list.evaluate((node) => { (node as HTMLElement).dataset.testSame = 'yes'; }); await expect(rows).toHaveText(['Before the request', 'Terms', 'Documents', 'The request', 'Form', 'Fees']);
    await search.fill('FORM'); await expect(rows).toHaveText(['The request', 'Form']); await expect(count).toHaveText('Matches: 1'); await row(page, adapter, 'Form').click(); await expect(row(page, adapter, 'Form')).toHaveAttribute('aria-selected', 'true');
    await search.fill('nothing'); await expect(rows).toHaveCount(0); await expect(list).toHaveText('No section matches the search.'); expect(await list.evaluate((node) => [node.getAttribute('role'), (node as HTMLElement).dataset.testSame, node.querySelectorAll('[tabindex="0"]').length])).toEqual([null, 'yes', 0]); await expect(count).toHaveText('Matches: 0');
    // The choice of the search stays, and Tab enters there.
    await search.fill(''); await expect(rows).toHaveCount(6); await expect(row(page, adapter, 'Form')).toHaveAttribute('aria-selected', 'true'); await page.keyboard.press('Tab'); await expect(row(page, adapter, 'Form')).toBeFocused();
  });
}
