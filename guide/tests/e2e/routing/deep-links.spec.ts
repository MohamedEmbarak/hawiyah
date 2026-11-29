import { test, expect, hydrated } from '../support/fixtures';
import { available, languagePages } from '../support/routes';

// The language root shows the landing page when the landing feature is built,
// and leads to the component catalogue otherwise.
const languageRoot = (lang: 'ar' | 'en'): RegExp =>
  new RegExp(available.landing ? `/hawiyah/${lang}/?$` : `/hawiyah/${lang}/components/?$`);

for (const target of languagePages) {
  test(`deep link ${target.href}`, async ({ page }) => {
    const response = await page.goto(target.href);
    expect(response?.status()).toBe(200);
    await hydrated(page);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', target.lang);
    await expect(html).toHaveAttribute('dir', target.lang === 'ar' ? 'rtl' : 'ltr');
    await expect(page.locator('base')).toHaveAttribute('href', '/hawiyah/');
    await expect(page.locator('h1')).toHaveCount(1);
    const reload = await page.reload();
    expect(reload?.status()).toBe(200);
    await hydrated(page);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(html).toHaveAttribute('lang', target.lang);
  });

  test(`deep link without trailing slash ${target.route}`, async ({ page }) => {
    const response = await page.goto(target.route);
    expect(response?.status()).toBe(200);
    expect(response?.request().redirectedFrom()?.url()).toMatch(new RegExp(`/${target.route}$`));
    await expect(page).toHaveURL(new RegExp(`/${target.route}/?$`));
    await hydrated(page);
  });
}

for (const lang of ['ar', 'en'] as const) {
  test(`language root ${lang}/ shows the landing page or leads to the components page`, async ({ page }) => {
    await page.goto(`${lang}/`);
    await expect(page).toHaveURL(languageRoot(lang));
    await hydrated(page);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
  });

  test(`catalogue head and content (${lang})`, async ({ page }) => {
    await page.goto(`${lang}/components/`);
    await hydrated(page);
    await expect(page).toHaveTitle(lang === 'ar' ? 'المكوّنات · هوية' : 'Components · Hawiyah');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://mohamedembarak.github.io/hawiyah/${lang}/components/`);
    for (const alt of ['ar', 'en']) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${alt}"]`)).toHaveAttribute(
        'href',
        `https://mohamedembarak.github.io/hawiyah/${alt}/components/`,
      );
    }
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', 'https://mohamedembarak.github.io/hawiyah/');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
    await expect(page.locator('h1')).toHaveText(lang === 'ar' ? 'المكوّنات' : 'Components');
  });

  test(`Open Graph tags follow a client navigation (${lang})`, async ({ page }) => {
    const site = 'https://mohamedembarak.github.io/hawiyah/';
    const og = (property: string) => page.locator(`meta[property="${property}"]`);
    await page.goto(`${lang}/components/`);
    await hydrated(page);
    await expect(og('og:url')).toHaveAttribute('content', `${site}${lang}/components/`);
    await expect(og('og:title')).toHaveAttribute('content', lang === 'ar' ? 'المكوّنات' : 'Components');
    await expect(og('og:type')).toHaveAttribute('content', 'article');
    await expect(og('og:site_name')).toHaveAttribute('content', lang === 'ar' ? 'هوية' : 'Hawiyah');
    await expect(og('og:locale')).toHaveAttribute('content', lang === 'ar' ? 'ar_SA' : 'en_US');
    await expect(og('og:locale:alternate')).toHaveAttribute('content', lang === 'ar' ? 'en_US' : 'ar_SA');
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary');
    await expect(og('og:image')).toHaveCount(0);
    // A client navigation updates the tags in place: one og:url, equal to the new canonical.
    await page.evaluate(() => ((window as unknown as { guideMarker: number }).guideMarker = 1));
    await page.locator(`main a[href="${lang}/components/button/"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`/${lang}/components/button/?$`));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${site}${lang}/components/button/`);
    await expect(og('og:url')).toHaveCount(1);
    await expect(og('og:url')).toHaveAttribute('content', `${site}${lang}/components/button/`);
    await expect(og('og:title')).toHaveAttribute('content', lang === 'ar' ? 'زر' : 'Button');
    await expect(og('og:description')).toHaveAttribute('content', (await page.locator('meta[name="description"]').getAttribute('content')) ?? '-');
    expect(await page.evaluate(() => (window as unknown as { guideMarker?: number }).guideMarker)).toBe(1);
  });
}
