import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

qualityCases('summary-list');

const LISTS = { files: 0, branches: 1 } as const;
const list = (page: Page, adapter: Adapter, name: keyof typeof LISTS) => section(page, adapter).locator('.hw-summary-list').nth(LISTS[name]);
const action = (page: Page, adapter: Adapter, name: string) => section(page, adapter).getByRole('button', { name, exact: true });

/** The links and buttons of a rendering as a screen reader lists them: accessible names in document order. */
async function controls(page: Page, adapter: Adapter): Promise<string[]> {
  const tree = await section(page, adapter).locator('.fixture-root').ariaSnapshot();
  return [...tree.matchAll(/- (?:link|button) "((?:[^"\\]|\\.)*)"/g)].map(([, name]) => name!);
}

const NAMES = {
  en: ['Change all applicant answers', 'Change full name', 'Change commercial registration number', 'Change email address', 'Add mobile number', 'Change description of the activity',
    'lease-contract-2026.pdf', 'Replace lease contract', 'Remove lease contract', 'site-plan.pdf', 'Replace site plan', 'Remove site plan'],
  ar: ['تعديل الكل في بيانات مقدم الطلب والمنشأة', 'تعديل الاسم الكامل', 'تعديل رقم السجل التجاري', 'تعديل البريد الإلكتروني', 'إضافة رقم الجوال', 'تعديل وصف النشاط',
    'lease-contract-2026.pdf', 'استبدال عقد الإيجار', 'حذف عقد الإيجار', 'site-plan.pdf', 'استبدال مخطط الموقع', 'حذف مخطط الموقع'],
} as const;

/** The three parts of one row, by the text of its term. */
const parts = async (page: Page, adapter: Adapter, term: string) => {
  const row = section(page, adapter).locator('.hw-summary-row').filter({ has: page.locator('dt', { hasText: term }) });
  const [name, value, actions] = [await box(row.locator('.hw-summary-term')), await box(row.locator('.hw-summary-value')), await box(row.locator('.hw-summary-actions'))];
  return { row: await box(row), name, value, actions };
};

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const)
    test(`summary-list ${adapter} [slh-names] ${lang}: every action has a name of its own that tells its row, and Tab takes them in reading order`, async ({ page }) => {
      await openCase(page, 'summary-list', { adapters: [adapter], lang });
      const names = await controls(page, adapter);
      expect(names).toEqual(NAMES[lang]);
      expect(new Set(names).size).toBe(names.length);
      const seen: { name: string | null; x: number; y: number }[] = [];
      for (let step = 0; step < names.length; step++) {
        await page.keyboard.press('Tab');
        seen.push(await page.evaluate(() => {
          const node = document.activeElement!, { x, y } = node.getBoundingClientRect();
          return { name: node.getAttribute('aria-label') ?? node.textContent, x: x + scrollX, y: y + scrollY };
        }));
      }
      // The lists themselves are no tab stop, although the list with buttons can take focus.
      expect(seen.map(({ name }) => name)).toEqual(NAMES[lang]);
      for (const [index, { x, y }] of seen.entries()) {
        const before = seen[index - 1];
        if (!before) continue;
        expect(y, `${seen[index]!.name} is not above ${before.name}`).toBeGreaterThan(before.y - 8);
        // Beside each other: after it in the direction of the page.
        if (Math.abs(y - before.y) < 8) expect(Math.sign(x - before.x), `${seen[index]!.name} follows ${before.name}`).toBe(lang === 'ar' ? -1 : 1);
      }
    });

  test(`summary-list ${adapter} [slh-columns] the columns line up across the rows at 1280 px in both directions and stack at the start edge at 320 px`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      const terms = lang === 'en' ? ['Full name', 'Mobile number', 'Description of the activity'] : ['الاسم الكامل', 'رقم الجوال', 'وصف النشاط'];
      await openCase(page, 'summary-list', { adapters: [adapter], lang, viewport: { width: 1280, height: 900 } });
      const start = (area: { left: number; right: number }) => (lang === 'en' ? area.left : -area.right), end = (area: { left: number; right: number }) => (lang === 'en' ? area.right : -area.left);
      const wide = await Promise.all(terms.map((term) => parts(page, adapter, term)));
      for (const { row, name, value, actions } of wide) {
        expect(start(name)).toBeCloseTo(start(row), 0); expect(start(value)).toBeCloseTo(start(wide[0]!.value), 0); expect(end(actions)).toBeCloseTo(end(row), 0);
        expect(end(name)).toBeLessThan(start(value)); expect(end(value)).toBeLessThan(start(actions));
        // The first lines of the three parts stand side by side.
        expect(Math.abs(name.top - value.top)).toBeLessThan(8); expect(Math.abs(actions.top - value.top)).toBeLessThan(8);
      }
      await page.setViewportSize({ width: 320, height: 900 });
      for (const { row, name, value, actions } of await Promise.all(terms.map((term) => parts(page, adapter, term)))) {
        expect([start(name), start(value)]).toEqual([start(row), start(row)]);
        expect(value.top).toBeGreaterThanOrEqual(name.bottom); expect(actions.top).toBeGreaterThanOrEqual(value.bottom);
      }
      const link = section(page, adapter).getByRole('link', { name: NAMES[lang][1], exact: true });
      expect(start(await box(link))).toBeCloseTo(start((await parts(page, adapter, terms[0]!)).row), 0);
    }
  });

  test(`summary-list ${adapter} [slh-one-look] a link in the header of the card looks like the actions of the rows`, async ({ page }) => {
    await openCase(page, 'summary-list', { adapters: [adapter] });
    const look = (name: string) => section(page, adapter).getByRole('link', { name, exact: true }).evaluate((node) => { const { fontSize, fontWeight, lineHeight, color, minHeight } = getComputedStyle(node); return { fontSize, fontWeight, lineHeight, color, minHeight }; });
    expect(await look('Change all applicant answers')).toEqual(await look('Change full name'));
  });

  test(`summary-list ${adapter} [slh-text-size] text of twice the size stays inside its row, at 1280 and 320 px`, async ({ page }) => {
    await openCase(page, 'summary-list', { adapters: [adapter], lang: 'ar' });
    await page.addStyleTag({ content: ':root { font-size: 200%; }' });
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}: sideways overflow`).toBeLessThanOrEqual(0);
      const outside = await section(page, adapter).locator('.hw-summary-row, .hw-summary-card-header').evaluateAll((rows) => rows.flatMap((row) => {
        const shown = (part: Element) => part.checkVisibility(), frame = row.getBoundingClientRect(), areas = [...row.children].filter(shown).map((part) => part.getBoundingClientRect());
        const leaves = [...row.querySelectorAll('*')].filter(shown).some((part) => { const area = part.getBoundingClientRect(); return area.left < frame.left - 1 || area.right > frame.right + 1; });
        const covers = areas.some((one, index) => areas.slice(index + 1).some((other) => one.left < other.right - 1 && other.left < one.right - 1 && one.top < other.bottom - 1 && other.top < one.bottom - 1));
        return leaves || covers ? [row.textContent] : [];
      }));
      expect(outside, `${width}: rows whose parts leave the row or cover each other`).toEqual([]);
    }
  });

  test(`summary-list ${adapter} [slh-print] paper shows every answer without the actions, which leaves their space to the answers`, async ({ page }) => {
    // An A4 page is 794 px wide.
    await openCase(page, 'summary-list', { adapters: [adapter], viewport: { width: 794, height: 1123 } });
    const answers = () => section(page, adapter).locator('.hw-summary-term, .hw-summary-value').evaluateAll((nodes) => nodes.map((node) => node.checkVisibility()));
    const value = section(page, adapter).locator('.hw-summary-value').first(), actions = section(page, adapter).locator('.hw-summary-actions a, .hw-summary-actions button, .hw-summary-card-actions a');
    const screen = await box(value); expect(await actions.first().isVisible()).toBe(true);
    await page.emulateMedia({ media: 'print' });
    expect(await answers()).toEqual(Array.from({ length: 20 }, () => true));
    expect(await actions.evaluateAll((nodes) => nodes.filter((node) => node.checkVisibility()).length)).toBe(0);
    expect((await box(value)).width).toBeGreaterThan(screen.width * 1.2);
  });

  test(`summary-list-remove ${adapter} [slh-remove-next] focus moves to the same action of the next row that has it, then to the previous one`, async ({ page }) => {
    await openCase(page, 'summary-list-remove', { adapters: [adapter] });
    await action(page, adapter, 'Remove lease contract').focus();
    await page.keyboard.press('Enter');
    // The site plan is required and has no such action.
    await expect(action(page, adapter, 'Remove photo of the front')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(action(page, adapter, 'Remove approval of the owner')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(list(page, adapter, 'files')).toBeFocused();
    // The frame stays clear of the text, which starts at the edge of the list.
    expect(await computed(list(page, adapter, 'files'), ['outline-style', 'outline-width', 'outline-offset'])).toEqual({ 'outline-style': 'solid', 'outline-width': '2px', 'outline-offset': '4px' });
    await expect(list(page, adapter, 'files').locator('.hw-summary-row')).toHaveCount(1);
    // The next Tab goes on from the list.
    await page.keyboard.press('Tab');
    await expect(section(page, adapter).getByRole('link', { name: 'Replace site plan' })).toBeFocused();
  });

  test(`summary-list-remove ${adapter} [slh-remove-dialog] focus moves on after a dialog confirmed the removal and closed in the same turn`, async ({ page }) => {
    await openCase(page, 'summary-list-remove', { adapters: [adapter] });
    const dialog = page.getByRole('dialog');
    const remove = async (name: string) => {
      await action(page, adapter, name).focus();
      await page.keyboard.press('Enter');
      await dialog.getByRole('button', { name: 'Remove the branch' }).focus();
      // The browser reports the closing with the next frame; focus is settled after that.
      await dialog.evaluate((node) => { delete document.body.dataset.closed; node.addEventListener('close', () => { document.body.dataset.closed = 'true'; }, { once: true }); });
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.body.dataset.closed === 'true');
      await expect(dialog).toHaveCount(0);
    };
    await remove('Remove north branch');
    await expect(action(page, adapter, 'Remove south branch')).toBeFocused();
    await remove('Remove south branch');
    await expect(list(page, adapter, 'branches').locator('.hw-summary-row')).toHaveCount(0);
    await expect(list(page, adapter, 'branches')).toBeFocused();
  });

  test(`summary-list-remove ${adapter} [slh-remove-cancel] focus returns to the action when the reader keeps the row`, async ({ page }) => {
    await openCase(page, 'summary-list-remove', { adapters: [adapter] });
    await action(page, adapter, 'Remove north branch').focus();
    await page.keyboard.press('Enter');
    await page.getByRole('dialog').getByRole('button', { name: 'Keep the branch' }).focus();
    await page.keyboard.press('Enter');
    await expect(action(page, adapter, 'Remove north branch')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(action(page, adapter, 'Remove north branch')).toBeFocused();
    await expect(list(page, adapter, 'branches').locator('.hw-summary-row')).toHaveCount(2);
  });

  test(`summary-list-remove ${adapter} [slh-remove-click] after a click focus moves as it does after a key, also where the browser does not focus a clicked button`, async ({ page }) => {
    await openCase(page, 'summary-list-remove', { adapters: [adapter] });
    // Safari does not focus a button that is clicked. Without the default action of the press, no browser does.
    await page.evaluate(() => document.addEventListener('mousedown', (event) => event.preventDefault()));
    await action(page, adapter, 'Remove lease contract').click();
    await expect(action(page, adapter, 'Remove photo of the front')).toBeFocused();
    const dialog = page.getByRole('dialog');
    await action(page, adapter, 'Remove north branch').click();
    await dialog.getByRole('button', { name: 'Keep the branch' }).click();
    await expect(action(page, adapter, 'Remove north branch')).toBeFocused();
    await action(page, adapter, 'Remove north branch').click();
    await dialog.getByRole('button', { name: 'Remove the branch' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(action(page, adapter, 'Remove south branch')).toBeFocused();
  });
}
