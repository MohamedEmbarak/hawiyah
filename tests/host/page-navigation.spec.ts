import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, computed, openCase, section, type Adapter } from './support';

qualityCases('page-navigation');

/** The links of one page and what they show, seen from the inline start of the landmark. */
const links = (page: Page, adapter: Adapter, id: string) => section(page, adapter).locator(`[data-page="${id}"] .hw-page-navigation`).evaluate((nav) => {
  const whole = nav.getBoundingClientRect(), rtl = getComputedStyle(nav).direction === 'rtl';
  const place = ({ left, right, top, bottom, width, height }: DOMRect) => ({ start: rtl ? whole.right - right : left - whole.left, end: rtl ? whole.right - left : right - whole.left, top: top - whole.top, bottom: bottom - whole.top, width, height });
  const text = (element: Element | null) => { if (!element) return undefined; const range = document.createRange(); range.selectNodeContents(element); return place(range.getBoundingClientRect()); };
  return { width: whole.width, links: [...nav.querySelectorAll('a')].map((link) => ({ ...place(link.getBoundingClientRect()), cut: link.scrollWidth - link.clientWidth, icon: place(link.querySelector('.hw-icon')!.getBoundingClientRect()), direction: text(link.querySelector('.hw-page-navigation-direction'))!, title: text(link.querySelector('.hw-page-navigation-title')) })) };
});
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) test(`page-navigation ${adapter} [pagination-neighbour-titles] the direction and the title name each link, whose arrow points to its page (${lang})`, async ({ page }) => {
    await openCase(page, 'page-navigation', { adapters: [adapter], lang });
    const nav = page.getByRole('navigation', { name: lang === 'en' ? 'Pages of the guide' : 'صفحات الدليل' }), found = nav.getByRole('link'); await expect(found).toHaveCount(2);
    for (const [index, [name, href, rel, icon]] of (lang === 'en' ? [['Previous page Conditions', '#conditions', 'prev', 'arrow-left-01'], ['Next page Fees and ways to pay', '#fees', 'next', 'arrow-right-01']] : [['الصفحة السابقة الشروط', '#conditions', 'prev', 'arrow-left-01'], ['الصفحة التالية الرسوم وطرق الدفع', '#fees', 'next', 'arrow-right-01']]).entries()) {
      const link = found.nth(index), arrow = link.locator('.hw-icon'); await expect(link).toHaveAccessibleName(name!); await expect(link).toHaveAttribute('href', href!); await expect(link).toHaveAttribute('rel', rel!); await expect(arrow).toHaveAttribute('data-icon', icon!);
      expect((await computed(arrow, ['transform'])).transform).toBe(lang === 'ar' ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none');
    }
    await expect(section(page, adapter).locator('[data-page="colour"]').getByRole('link').first()).toHaveAccessibleName(lang === 'en' ? 'Previous page' : 'الصفحة السابقة');
  });

  for (const lang of ['en', 'ar'] as const) test(`page-navigation ${adapter} [pagination-neighbour-titles] the links stand side by side from 640 px and one above the other below, and a link alone keeps its side (${lang})`, async ({ page }) => {
    await openCase(page, 'page-navigation', { adapters: [adapter], lang });
    for (const size of ['100%', '200%']) {
      await page.addStyleTag({ content: `:root { font-size: ${size}; }` });
      for (const width of [1000, 640, 639, 320]) {
        await page.setViewportSize({ width, height: 900 }); const at = `${width} px, text ${size}`; expect(await overflow(page), at).toBeLessThanOrEqual(0);
        const { width: whole, links: [previous, next] } = await links(page, adapter, 'middle'), first = (await links(page, adapter, 'first')).links[0]!, last = (await links(page, adapter, 'last')).links[0]!;
        if (width >= 640) {
          expect(previous!.start, at).toBeCloseTo(0, 0); expect(next!.end, at).toBeCloseTo(whole, 0); expect(previous!.width, at).toBeCloseTo(next!.width, 0); expect(next!.start - previous!.end, at).toBeCloseTo(size === '100%' ? 12 : 24, 0); expect([previous!.top, previous!.bottom], at).toEqual([next!.top, next!.bottom]);
          expect(first.start, at).toBeCloseTo(next!.start, 0); expect(first.end, at).toBeCloseTo(whole, 0); expect(last.start, at).toBeCloseTo(0, 0); expect(last.end, at).toBeCloseTo(previous!.end, 0);
        } else { expect(next!.top, at).toBeGreaterThan(previous!.bottom); for (const link of [previous!, next!, first, last]) expect(link.width, at).toBeCloseTo(whole, 0); }
        // The arrow stands at the outer side of its link, and the texts beside it, the title under the direction.
        for (const link of [previous!, next!, first, last]) { expect(link.height, at).toBeGreaterThanOrEqual(44); expect(link.cut, at).toBeLessThanOrEqual(0); expect(link.title!.top, at).toBeGreaterThanOrEqual(link.direction.bottom - 1); expect((link.icon.top + link.icon.bottom) / 2, at).toBeCloseTo((link.top + link.bottom) / 2, 0); }
        for (const link of [previous!, last]) { expect(link.icon.start - link.start, at).toBeCloseTo(size === '100%' ? 17 : 33, 0); for (const text of [link.direction, link.title!]) expect(text.start, at).toBeCloseTo(link.icon.end + (size === '100%' ? 12 : 24), 0); }
        for (const link of [next!, first]) { expect(link.end - link.icon.end, at).toBeCloseTo(size === '100%' ? 17 : 33, 0); for (const text of [link.direction, link.title!]) expect(text.end, at).toBeCloseTo(link.icon.start - (size === '100%' ? 12 : 24), 0); }
      }
    }
  });
}
