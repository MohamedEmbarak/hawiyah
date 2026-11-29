import { test, expect, hydrated, markDocument, sameDocument } from '../support/fixtures';
import { available } from '../support/routes';

// The portal header prerenders its skip link as href="#main", which resolves against
// <base href> to the root document. The postbuild step (rewriteSkipLinks) writes the
// page's own base-relative path before the fragment, so the link stays on the page
// before hydration and without script.

const targets = [
  { path: 'en/components/button/', lang: 'en', label: 'Skip to main content' },
  { path: available.landing ? 'ar/' : 'ar/components/', lang: 'ar', label: 'الانتقال إلى المحتوى الرئيسي' },
] as const;

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false });

  for (const target of targets) {
    test(`the skip link of ${target.path} stays on the page`, async ({ page }) => {
      await page.goto(target.path);
      const pathname = new URL(page.url()).pathname;
      const skip = page.locator('a.hw-skip-link');
      await expect(skip).toHaveAttribute('href', `${target.path}#main`);
      await page.keyboard.press('Tab');
      await expect(page.locator(':focus')).toHaveText(target.label);
      await page.keyboard.press('Enter');
      await expect.poll(() => new URL(page.url()).hash).toBe('#main');
      expect(new URL(page.url()).pathname).toBe(pathname);
      await expect(page.locator('html')).toHaveAttribute('lang', target.lang);
    });
  }
});

for (const target of targets) {
  test(`with script, the skip link of ${target.path} moves focus to main without a navigation`, async ({ page }) => {
    await page.goto(target.path);
    await hydrated(page);
    await markDocument(page);
    const pathname = new URL(page.url()).pathname;
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveText(target.label);
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => `${document.activeElement?.tagName}#${document.activeElement?.id}`)).toBe('MAIN#main');
    expect(new URL(page.url()).pathname).toBe(pathname);
    expect(await sameDocument(page)).toBe(true);
  });
}
