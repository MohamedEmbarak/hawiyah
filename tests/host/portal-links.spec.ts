import { expect, test } from '@playwright/test';
import { openLook } from './look';
import { qualityCases } from './quality';
import { ADAPTERS, box, openCase, section } from './support';

// Counts and links to another site in the header of a portal, in the row and inside a branch.
qualityCases('portal-links');

for (const lang of ['en', 'ar'] as const)
  test(`[portal-links] a count and the new tab are read with their link, in the row and in a branch (${lang})`, async ({ page }) => {
    const t = (en: string, ar: string) => lang === 'ar' ? ar : en, tab = t('(opens in a new tab)', '(يفتح في علامة تبويب جديدة)');
    await openCase(page, 'portal-links', { lang });
    for (const adapter of ADAPTERS) {
      const header = section(page, adapter).locator('header'), branch = header.locator('summary');
      await expect.soft(header.locator('nav > ul > li > a').first(), adapter).toHaveAccessibleName(t('Requests 3 open', 'الطلبات 3 مفتوحة'));
      await expect.soft(header.locator('nav > ul > li > a').last(), adapter).toHaveAccessibleName(`${t('Regulations', 'الأنظمة')} ${tab}`);
      await branch.click();
      const links = header.locator('.hw-portal-branch-panel li a');
      await expect.soft(links.first(), adapter).toHaveAccessibleName(t('Register a business 2 drafts', 'تسجيل منشأة مسودتان'));
      await expect.soft(links.last(), adapter).toHaveAccessibleName(`${t('Chambers of commerce', 'الغرف التجارية')} ${tab}`);
      for (const link of [links.last(), header.locator('nav > ul > li > a').last()]) { await expect.soft(link, adapter).toHaveAttribute('target', '_blank'); await expect.soft(link, adapter).toHaveAttribute('rel', 'noopener noreferrer'); await expect.soft(link, adapter).not.toHaveAttribute('aria-current'); }
      // The open panel lies over the header of the next adapter.
      await page.keyboard.press('Escape'); await expect(links.first(), adapter).toBeHidden();
    }
  });

test('[portal-links-line] the line under the current page ends at its count', async ({ page }) => {
  await openLook(page, 'portal-links');
  for (const adapter of ADAPTERS) {
    const link = section(page, adapter).locator('header [aria-current="page"]'), [words, count] = [await box(link), await box(link.locator('.hw-badge'))];
    // What is painted above and below the count, and under the words beside it, with the line and without it.
    const painted = async () => { const clip = { y: words.top, height: words.height }; return [await page.screenshot({ clip: { ...clip, x: count.left + 1, width: count.width - 2 } }), await page.screenshot({ clip: { ...clip, x: words.left, width: count.left - words.left - 1 } })]; };
    const before = await painted();
    await link.evaluate((node) => node.style.setProperty('text-decoration', 'none', 'important'));
    const after = await painted();
    expect.soft(before.map((image, index) => image.equals(after[index]!)), adapter).toEqual([true, false]);
  }
});
