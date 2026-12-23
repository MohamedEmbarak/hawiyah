import { expect, test, type Page } from '@playwright/test';
import { openLook, rings } from './look';
import { qualityCases } from './quality';
import { NARROW } from './request-parts';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

// The links of a section: one row on a phone that scrolls, the line of the current page, and the bar at the lower edge.
const navigation = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-look="${name}"] nav`);

qualityCases('secondary-nav');

for (const lang of ['en', 'ar'] as const) {
  test(`[secondary-nav-row] seven links stand in one row on a phone, with the current one in view (${lang})`, async ({ page }) => {
    await openLook(page, 'secondary-nav', { lang, viewport: NARROW });
    for (const adapter of ADAPTERS) {
      for (const name of ['default', 'scroll']) {
        const nav = navigation(page, adapter, name), outer = await box(nav), current = await box(nav.locator('[aria-current="page"]'));
        expect.soft(outer.height, `${adapter} ${name}`).toBeGreaterThanOrEqual(49); expect.soft(await nav.locator('ul').evaluate((list) => list.getBoundingClientRect().height), `${adapter} ${name}`).toBe(48);
        expect.soft(current.left, `${adapter} ${name}`).toBeGreaterThanOrEqual(outer.left - 0.5); expect.soft(current.right, `${adapter} ${name}`).toBeLessThanOrEqual(outer.right + 0.5);
      }
      expect.soft((await box(navigation(page, adapter, 'wrap'))).height, `${adapter} wrap`).toBeGreaterThan(97);
      // The ring runs inside the link, where the edge of the row cannot cut it, also for the first and the last one.
      const found = await rings(page, adapter, ['default', 'scroll', 'wrap'].flatMap((name) => ['first', 'last'].map((place) => [name, `li:${place}-child a`] as const)));
      for (const [name, { ring, inside, covers }] of Object.entries(found)) { expect.soft([ring, covers], `${adapter} ${name}`).toEqual([{ style: 'solid', width: '2px', offset: '-2px' }, []]); expect.soft(inside, `${adapter} ${name}`).toBeGreaterThanOrEqual(3); }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  test(`[secondary-nav-look] the first label starts where the page does, and the line is as wide as the words (${lang})`, async ({ page }) => {
    for (const [width, gutter] of [[1280, 32], [390, 16]] as const) {
      await openLook(page, 'secondary-nav', { lang, viewport: { width, height: 900 } });
      for (const adapter of ADAPTERS) {
        const measured = await navigation(page, adapter, 'default').evaluate((nav) => {
          const outer = nav.getBoundingClientRect(), rtl = getComputedStyle(nav).direction === 'rtl', first = window.hwLook.line(nav.querySelector('a')!, 'first');
          const current = nav.querySelector('[aria-current="page"]')!, words = window.hwLook.line(current, 'first'), line = getComputedStyle(current, '::after'), link = current.getBoundingClientRect();
          return { start: (rtl ? outer.right - first.right : first.left - outer.left) + Math.abs(nav.scrollLeft), size: getComputedStyle(current).fontSize, line: [line.blockSize, line.insetBlockEnd], wide: Number.parseFloat(line.inlineSize) - words.width, place: rtl ? link.right - Number.parseFloat(line.right) - words.right : words.left - link.left - Number.parseFloat(line.left), one: nav.querySelector('ul')!.getBoundingClientRect().height };
        });
        const note = `${adapter} ${width}`;
        expect.soft(measured.start, note).toBeCloseTo(gutter, 0); expect.soft(measured.size, note).toBe('14px'); expect.soft(measured.line, note).toEqual(['2px', '0px']); expect.soft(measured.one, note).toBe(48);
        expect.soft(Math.abs(measured.wide), note).toBeLessThanOrEqual(1); expect.soft(Math.abs(measured.place), note).toBeLessThanOrEqual(1);
      }
    }
  });
}

test('[secondary-nav-room] with less room than the links need they wrap from 48rem, and one row stays where it is asked for', async ({ page }) => {
  await openLook(page, 'secondary-nav', { viewport: { width: 768, height: 900 } });
  for (const adapter of ADAPTERS) {
    const height = async (name: string) => (await box(navigation(page, adapter, name).locator('ul'))).height;
    expect.soft([await height('default'), await height('scroll'), await height('wrap')], adapter).toEqual([96, 48, 96]);
  }
});

/** The count of the second link of the bar stands on the upper corner of its icon, and never makes the bar taller. */
async function expectCorner(page: Page, adapter: Adapter, lang: 'en' | 'ar' = 'en'): Promise<void> {
  const link = navigation(page, adapter, 'mobile').locator('li').nth(1).locator('a'), icon = await box(link.locator('.hw-icon')), mark = await box(link.locator('.hw-indicator-mark'));
  const corner = lang === 'en' ? icon.right : icon.left, middle = (mark.left + mark.right) / 2;
  expect.soft(mark.left, adapter).toBeLessThan(corner); expect.soft(mark.right, adapter).toBeGreaterThan(corner); expect.soft(Math.abs(middle - corner), adapter).toBeLessThan(icon.width / 4);
  expect.soft(mark.top, adapter).toBeLessThan(icon.top); expect.soft(mark.bottom, adapter).toBeGreaterThan(icon.top);
  expect.soft((await box(navigation(page, adapter, 'mobile'))).height, adapter).toBe(70);
}
for (const lang of ['en', 'ar'] as const) test(`[secondary-nav-count] a count stands on the corner of its icon in the bar of a phone and is read once (${lang})`, async ({ page }) => {
  await openLook(page, 'secondary-nav', { lang, viewport: { width: 390, height: 800 } });
  for (const adapter of ADAPTERS) {
    await expect.soft(navigation(page, adapter, 'mobile').locator('li').nth(1).locator('a'), adapter).toHaveAccessibleName(lang === 'en' ? 'Requests 3 open' : 'الطلبات 3 مفتوحة');
    await expectCorner(page, adapter, lang);
    const [current, other] = await navigation(page, adapter, 'mobile').evaluate((nav) => [...nav.querySelectorAll('.hw-indicator-mark')].map((node) => window.hwLook.fill(node)));
    expect.soft(current, adapter).toBe(await section(page, adapter).evaluate((root) => window.hwLook.token(root, 'primary'))); expect.soft(other, adapter).not.toBe(current);
  }
});
test('[secondary-nav-count] the count keeps its corner in a browser without :has()', async ({ page }) => {
  // The sheet as Firefox 120 reads it, the oldest browser of the library: it drops what it does not know.
  await page.route('**/*.css', async (route) => {
    const response = await route.fetch(), css = await response.text();
    await route.fulfill({ response, body: css.replace(/[^{}]*:has\(> \.hw-indicator-mark\)[^{]*\{[^}]*\}/, '').replace(/@supports not selector\(:has\(\*\)\)/, '@media all') });
  });
  await openCase(page, 'secondary-nav', { adapters: ['vanilla'], viewport: { width: 390, height: 800 } });
  await expectCorner(page, 'vanilla');
});

for (const adapter of ADAPTERS)
  test(`[secondary-nav-bottom] ${adapter}: the bar stays at the lower edge of a phone, and what has the focus stays clear of it`, async ({ page }) => {
    await openCase(page, 'secondary-nav-bottom', { adapters: [adapter], viewport: { width: 390, height: 800 } });
    const nav = navigation(page, adapter, 'page'), offset = () => page.evaluate(() => document.documentElement.style.getPropertyValue('--hw-floating-offset'));
    const { bottom, height, top, left, width } = await box(nav);
    expect(bottom).toBe(800); expect([left, width]).toEqual([16, 358]);
    await expect.poll(offset).toBe(`${height}px`);
    // WebKit scrolls a moment after it has set the focus.
    const button = section(page, adapter).locator('.hw-button');
    await button.focus(); await expect(button).toBeInViewport({ ratio: 1 });
    await expect.poll(async () => (await box(button)).bottom <= top).toBe(true);
    // At the end of the page the bar stands under the last words and covers nothing.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(async () => (await box(section(page, adapter).locator('[data-look="end"]'))).bottom <= (await box(nav)).top).toBe(true);
    // A low window and a wide one keep their height for the content: the bar is the last part of the page there.
    for (const size of [{ width: 390, height: 440 }, { width: 1024, height: 800 }]) {
      await page.setViewportSize(size); await page.evaluate(() => window.scrollTo(0, 0));
      expect((await box(nav)).top, `${size.width}x${size.height}`).toBeGreaterThan(size.height);
      await expect.poll(offset, `${size.width}x${size.height}`).toMatch(/^(0px)?$/);
    }
    await page.emulateMedia({ media: 'print' });
    await expect(nav).toBeHidden();
  });
