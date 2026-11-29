import type { Page } from '@playwright/test';
import { test, expect, hydrated, markDocument, sameDocument } from '../support/fixtures';
import { available } from '../support/routes';

const unknown = ['en/no-such-page/', 'ar/components/no-such-component/', 'fr/components/', 'deeply/nested/missing/path'];

for (const path of unknown) {
  test(`unknown path ${path} answers 404 and hydrates the bilingual page`, async ({ page, guard }) => {
    guard.allowDocument404(new RegExp(`/hawiyah/${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await hydrated(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1 [lang="ar"]')).toHaveText('الصفحة غير موجودة');
    await expect(page.locator('h1 [lang="en"]')).toHaveText('Page not found');
    await expect(page.locator('header')).toHaveCount(0);
    await expect(page.locator('img.nic-logo')).toHaveCount(1);
    expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).not.toMatch(/^"?Times/);
    await expect(page).toHaveTitle('الصفحة غير موجودة · Page not found · هوية · Hawiyah');
  });
}

test('at 390 px each language of the 404 heading is on its own line', async ({ page, guard }) => {
  guard.allowDocument404(/\/en\/no-such-page\/$/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('en/no-such-page/');
  await hydrated(page);
  const ar = await page.locator('h1 [lang="ar"]').boundingBox();
  const en = await page.locator('h1 [lang="en"]').boundingBox();
  expect(en!.y).toBeGreaterThanOrEqual(ar!.y + ar!.height - 1);
  expect(await page.locator('h1 [lang="en"]').evaluate((span) => span.getClientRects().length)).toBe(1);
  await expect(page.locator('h1 > span[aria-hidden="true"]')).toBeHidden();
});

/** The wordmark link and the two lists of destinations, one per language, as prerendered. */
async function expectDestinations(page: Page) {
  const home = page.locator('.not-found > a.home');
  await expect(home).toHaveAccessibleName('هوية، الصفحة الرئيسية');
  await expect(home).toHaveAttribute('href', 'ar/');
  const lists = page.locator('.not-found > ul');
  await expect(lists).toHaveCount(2);
  for (const [index, lang, dir, homeName, componentsName] of [
    [0, 'ar', 'rtl', 'الصفحة الرئيسية للدليل', 'المكوّنات'],
    [1, 'en', 'ltr', 'Guide home page', 'Components'],
  ] as const) {
    const links = lists.nth(index).getByRole('link');
    await expect(links).toHaveCount(2);
    for (const [link, name, href] of [
      [links.nth(0), homeName, `${lang}/`],
      [links.nth(1), componentsName, `${lang}/components/`],
    ] as const) {
      await expect(link).toHaveAccessibleName(name);
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('hreflang', lang);
      await expect(link).toHaveAttribute('lang', lang);
      await expect(link).toHaveAttribute('dir', dir);
    }
  }
}

test('the 404 page names its destinations in each language and links the wordmark', async ({ page, guard }) => {
  guard.allowDocument404(/\/en\/no-such-page\/$/);
  await page.goto('en/no-such-page/');
  await hydrated(page);
  await expectDestinations(page);
});

test('the Components link of the 404 page navigates within the application', async ({ page, guard }) => {
  guard.allowDocument404(/\/ar\/no-such-page\/$/);
  await page.goto('ar/no-such-page/');
  await hydrated(page);
  await markDocument(page);
  await page.getByRole('link', { name: 'المكوّنات', exact: true }).click();
  await expect(page).toHaveURL(/\/hawiyah\/ar\/components\/?$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  expect(await sameDocument(page)).toBe(true);
});

test('the English home link of the 404 page navigates within the application', async ({ page, guard }) => {
  guard.allowDocument404(/\/en\/no-such-page\/$/);
  await page.goto('en/no-such-page/');
  await hydrated(page);
  await markDocument(page);
  await page.getByRole('link', { name: 'Guide home page' }).click();
  await expect(page).toHaveURL(available.landing ? /\/hawiyah\/en\/?$/ : /\/hawiyah\/en\/components\/?$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('header .hw-portal-notice')).toHaveCount(1);
  expect(await sameDocument(page)).toBe(true);
});

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false });

  test('the 404 document is readable in both languages', async ({ page, guard }) => {
    guard.allowDocument404(/\/en\/no-such-page\/$/);
    const response = await page.goto('en/no-such-page/');
    expect(response?.status()).toBe(404);
    await expect(page.locator('h1')).toContainText('الصفحة غير موجودة');
    await expect(page.locator('h1')).toContainText('Page not found');
    await expect(page.locator('p[lang="ar"]', { hasText: 'لا يطابق العنوان' })).toHaveCount(1);
    await expect(page.locator('p[lang="en"]', { hasText: 'The address does not match' })).toHaveCount(1);
    await expect(page).toHaveTitle(/Hawiyah/);
    await expectDestinations(page);
    const stylesheet = await page.evaluate(() => Array.from(document.styleSheets).some((sheet) => sheet.cssRules.length > 0));
    expect(stylesheet).toBe(true);
  });
});
