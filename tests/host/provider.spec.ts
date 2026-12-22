import { expect, test, type Page } from '@playwright/test';
import { ADAPTERS, openCase, section, type Adapter } from './support';

const part = (page: Page, adapter: Adapter, name: 'page' | 'other') => section(page, adapter).locator(`[data-part="${name}"]`);
const dialog = (page: Page, adapter: Adapter) => section(page, adapter).locator('dialog');

const WORDS = {
  en: {
    pages: ['Previous', 'Page 1', 'Pages 2 to 4', 'Page 2', 'Page 3', 'Page 4', 'Page 5', 'Page 6', 'Page 7', 'Pages 8 to 399', 'Go to page', 'Go', 'Page 400', 'Next'],
    month: 'October 2026',
    months: ['Previous month', 'Next month'],
    close: 'Close the window',
    day: 'Wednesday, 28 October 2026',
    early: 'Friday, 2 October 2026',
  },
  ar: {
    pages: ['السابق', 'الصفحة 1', 'الصفحات من 2 إلى 4', 'الصفحة 2', 'الصفحة 3', 'الصفحة 4', 'الصفحة 5', 'الصفحة 6', 'الصفحة 7', 'الصفحات من 8 إلى 399', 'الانتقال إلى صفحة', 'انتقال', 'الصفحة 400', 'التالي'],
    month: 'جمادى الأولى 1448 هـ',
    months: ['الشهر السابق', 'الشهر التالي'],
    close: 'إغلاق النافذة',
    day: 'الأربعاء، 17 جمادى الأولى 1448 هـ',
    early: 'الجمعة، 21 ربيع الآخر 1448 هـ',
  },
} as const;
type Language = keyof typeof WORDS;
const other = (lang: Language): Language => (lang === 'ar' ? 'en' : 'ar');

/** The texts on the parts of a pagination, in reading order, with those inside its closed gaps. */
const pages = (page: Page, adapter: Adapter, name: 'page' | 'other') =>
  part(page, adapter, name).locator('.hw-pagination').evaluate((root) =>
    [...root.querySelectorAll('button, summary, label')]
      .map((node) => (node.getAttribute('aria-label') ?? node.textContent ?? '').trim())
      .filter((text) => text !== ''));

async function expectLanguage(page: Page, adapter: Adapter, lang: Language) {
  const words = WORDS[lang], root = dialog(page, adapter), calendar = root.locator('.hw-calendar');
  await expect(root.locator('.hw-dialog-header button')).toHaveAccessibleName(words.close);
  await expect(calendar.locator('.hw-calendar-heading [aria-live]')).toHaveText(words.month);
  await expect(calendar.locator('.hw-calendar-prev')).toHaveAccessibleName(words.months[0]);
  await expect(calendar.locator('.hw-calendar-next')).toHaveAccessibleName(words.months[1]);
  await expect(calendar.locator('[aria-selected="true"] button')).toHaveAccessibleName(words.day);
  expect(await pages(page, adapter, 'page')).toEqual(words.pages);
}

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) {
    test(`PROVIDER-01 ${adapter}: a provider names the parts of every component, and a part of the page has its own language (${lang})`, async ({ page }) => {
      const warnings: string[] = [];
      page.on('console', (message) => { if (message.text().startsWith('Hawiyah:')) warnings.push(message.text()); });
      await openCase(page, 'provider', { lang, adapters: [adapter] });
      expect(await pages(page, adapter, 'other')).toEqual(WORDS[other(lang)].pages);
      await part(page, adapter, 'page').locator('[data-open]').click();
      await expectLanguage(page, adapter, lang);
      expect(warnings, 'no text is missing').toEqual([]);
    });
  }

  test(`PROVIDER-02 ${adapter}: a new language reaches an open dialog, which stays open with the focus in place`, async ({ page }) => {
    await openCase(page, 'provider', { lang: 'en', adapters: [adapter] });
    await part(page, adapter, 'page').locator('[data-open]').click();
    await expectLanguage(page, adapter, 'en');
    const change = dialog(page, adapter).locator('[data-change]');
    await dialog(page, adapter).evaluate((node) => { (node as HTMLDialogElement & { kept?: boolean }).kept = true; });
    for (const lang of ['ar', 'en', 'ar'] as const) {
      await change.focus();
      await page.keyboard.press('Enter');
      await expectLanguage(page, adapter, lang);
      await expect(change).toBeFocused();
      expect(await dialog(page, adapter).evaluate((node) => (node as HTMLDialogElement & { kept?: boolean }).kept === true && node.matches(':modal'))).toBe(true);
    }
    // The other part keeps its own language, and the close button closes the same dialog.
    expect(await pages(page, adapter, 'other')).toEqual(WORDS.ar.pages);
    await dialog(page, adapter).locator('.hw-dialog-header button').click();
    await expect(dialog(page, adapter)).toBeHidden();
    await expect(part(page, adapter, 'page').locator('[data-open]')).toBeFocused();
  });

  test(`PROVIDER-03 ${adapter}: a new language leaves the reader on the day of the calendar and on the page of the pagination`, async ({ page }) => {
    await openCase(page, 'provider', { lang: 'en', adapters: [adapter] });
    await part(page, adapter, 'page').locator('[data-open]').click();
    const change = () => dialog(page, adapter).locator('[data-change]').evaluate((node) => (node as HTMLElement).click());
    const focused = () => page.evaluate(() => (document.activeElement?.getAttribute('aria-label') ?? '').trim());
    // The early day is not in the Hijri month of the value, so the calendar shows the month of that day.
    for (const [selector, name] of [['.hw-calendar [aria-selected="true"] button', 'day'], [`.hw-calendar button[aria-label="${WORDS.en.early}"]`, 'early'], ['.hw-pagination [aria-current="page"]', 'page']] as const) {
      const at = (lang: Language) => (name === 'page' ? WORDS[lang].pages[7] : WORDS[lang][name]);
      await dialog(page, adapter).locator(selector).focus();
      await expect.poll(focused).toBe(at('en'));
      await change();
      await expect.poll(focused).toBe(at('ar'));
      await change();
      await expect.poll(focused).toBe(at('en'));
    }
  });
}

test('PROVIDER-04: the four adapters write the same texts in the same places', async ({ page }) => {
  for (const lang of ['en', 'ar'] as const) {
    await openCase(page, 'provider', { lang });
    const texts = await Promise.all(ADAPTERS.map((adapter) => pages(page, adapter, 'other')));
    for (const [index, adapter] of ADAPTERS.entries()) expect(texts[index], adapter).toEqual(WORDS[other(lang)].pages);
  }
});
