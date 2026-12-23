import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { wear } from './look';
import { qualityCases } from './quality';
import { accessibilityTree, clipped, doubleTextSize, findRoles, inChromium, NARROW } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

const REGIONS = ['header', 'sidebar', 'main', 'aside', 'footer'] as const;
type Region = typeof REGIONS[number];
const region = (page: Page, adapter: Adapter, name: Region) => section(page, adapter).locator(`.hw-app-shell-${name}`);

/** The page as wide as the window, as an application shows it. */
async function openPage(page: Page, id: string, options: Parameters<typeof openCase>[2] = {}): Promise<void> {
  await openCase(page, id, options);
  await page.locator('#fixture').evaluate((node) => { node.style.padding = '0'; });
}

/** Where each region stands in its shell: from and to on the line in the direction of the text, then from and to down the
 * page. A region without a box is left out. */
function places(page: Page, adapter: Adapter): Promise<Partial<Record<Region, [number, number, number, number]>>> {
  return section(page, adapter).locator('.hw-app-shell').evaluate((shell, names) => {
    const outer = shell.getBoundingClientRect(), rtl = getComputedStyle(shell).direction === 'rtl', round = (value: number) => Math.round(value * 10) / 10;
    return Object.fromEntries(names.flatMap((name) => {
      const node = shell.querySelector(`.hw-app-shell-${name}`), box = node?.getBoundingClientRect();
      if (!box?.width) return [];
      const from = rtl ? outer.right - box.right : box.left - outer.left;
      return [[name, [round(from), round(from + box.width), round(box.top - outer.top), round(box.bottom - outer.top)]]];
    }));
  }, REGIONS);
}

/** Where each region belongs on the line at this width of the window. */
function columns(width: number, end: boolean): Record<Region, [number, number]> {
  const sidebar = Math.min(288, width * 0.3), aside = Math.min(320, width * 0.3), whole: [number, number] = [0, width];
  if (width < 1024) return { header: whole, sidebar: whole, main: whole, aside: whole, footer: whole };
  if (width < 1280) {
    const content: [number, number] = end ? [0, width - sidebar] : [sidebar, width];
    return { header: whole, sidebar: end ? [width - sidebar, width] : [0, sidebar], main: content, aside: content, footer: whole };
  }
  return {
    header: whole, sidebar: end ? [width - sidebar, width] : [0, sidebar], main: end ? [aside, width - sidebar] : [sidebar, width - aside],
    aside: end ? [0, aside] : [width - aside, width], footer: whole,
  };
}

for (const lang of ['en', 'ar'] as const) for (const side of ['start', 'end'] as const)
  test(`app-shell: every region in its place from 320 to 1920px, the sidebar at the ${side} (${lang})`, async ({ page }) => {
    await openPage(page, 'app-shell', { lang, params: { side } });
    for (const width of [320, 390, 599, 768, 1023, 1024, 1279, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      for (const adapter of ADAPTERS) {
        const found = await places(page, adapter), name = `[SHELL-02] ${adapter} at ${width}px`;
        expect.soft(Object.fromEntries(Object.entries(found).map(([key, [from, to]]) => [key, [from, to]])), name).toEqual(columns(width, side === 'end'));
        const { header, sidebar, main, aside, footer } = found as Required<typeof found>;
        // Down the page in the order of the document, without a hole. The footer stands at the end of the window at least.
        const [, , sidebarTop, sidebarEnd] = sidebar, [, , mainTop, mainEnd] = main, [, , asideTop, asideEnd] = aside;
        expect.soft([header[2], footer[2] === Math.max(sidebarEnd, asideEnd), footer[3] >= 900], name).toEqual([0, true, true]);
        if (width < 1024) expect.soft([sidebarTop, mainTop, asideTop], name).toEqual([header[3], sidebarEnd, mainEnd]);
        else if (width < 1280) expect.soft([sidebarTop, mainTop, asideTop, sidebarEnd], name).toEqual([header[3], header[3], mainEnd, asideEnd]);
        else expect.soft([sidebarTop, mainTop, asideTop, mainEnd, asideEnd], name).toEqual([header[3], header[3], header[3], sidebarEnd, sidebarEnd]);
      }
    }
  });

test('app-shell: a region that is left out leaves no track and no gap', async ({ page }) => {
  for (const [without, expected] of [
    ['aside', { sidebar: [0, 288], main: [312, 1400] }], ['sidebar', { main: [0, 1056], aside: [1080, 1400] }], ['header,sidebar,aside,footer', { main: [0, 1400] }],
  ] as const) {
    await openPage(page, 'app-shell', { params: { without, gap: '24px' }, viewport: { width: 1400, height: 900 } });
    for (const adapter of ADAPTERS) {
      const found = await places(page, adapter), name = `${adapter} without ${without}`;
      expect.soft(Object.fromEntries(Object.entries(found).filter(([key]) => key in expected).map(([key, [from, to]]) => [key, [from, to]])), name).toEqual(expected);
      expect.soft(Object.keys(found), name).toEqual(REGIONS.filter((region) => !without.split(',').includes(region)));
      expect.soft(found.main![2], name).toBe(found.header ? found.header[3] + 24 : 0);
      if (found.footer) expect.soft(found.footer[2], name).toBe(found.main![3] + 24);
    }
  }
});

test('app-shell: a side area takes no more than 30% of the shell', async ({ page }) => {
  await openPage(page, 'app-shell', { params: { width: '30rem' }, viewport: { width: 1280, height: 900 } });
  for (const adapter of ADAPTERS) expect.soft(await places(page, adapter), adapter).toMatchObject({ sidebar: [0, 384], main: [384, 896], aside: [896, 1280] });
  await openPage(page, 'app-shell', { params: { width: '12rem' }, viewport: { width: 1280, height: 900 } });
  for (const adapter of ADAPTERS) expect.soft(await places(page, adapter), adapter).toMatchObject({ sidebar: [0, 192], main: [192, 1088], aside: [1088, 1280] });
});

test('app-shell: the regions keep the distance of the page to the window', async ({ page }) => {
  await openPage(page, 'app-shell');
  for (const [theme, wide] of [['dga', 32], ['hawiyah', 24]] as const) {
    await wear(page, theme);
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const gutter = `${width < 600 ? 16 : wide}px`;
      for (const adapter of ADAPTERS) for (const [name, block] of [['header', '16px'], ['sidebar', '24px'], ['main', '32px'], ['aside', '24px'], ['footer', '16px']] as const)
        expect.soft(await computed(region(page, adapter, name), ['padding-block-start', 'padding-block-end', 'padding-inline-start', 'padding-inline-end']), `${adapter} ${name}, ${theme}, ${width}px`)
          .toEqual({ 'padding-block-start': block, 'padding-block-end': block, 'padding-inline-start': gutter, 'padding-inline-end': gutter });
    }
  }
});

const scrollTo = (page: Page, position: number) => page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), position);
const offset = (page: Page) => page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0);

for (const adapter of ADAPTERS) {
  test(`app-shell ${adapter}: the header and the side areas stay in view and end before the footer`, async ({ page }) => {
    await openPage(page, 'app-shell', { adapters: [adapter], params: { sticky: 'all', long: 'main,sidebar,aside' }, viewport: { width: 1440, height: 700 } });
    const header = region(page, adapter, 'header'), sidebar = region(page, adapter, 'sidebar'), aside = region(page, adapter, 'aside'), footer = region(page, adapter, 'footer');
    const { height } = await box(header);
    // An adapter measures the header. Markup written by hand has the height that the stylesheet assumes for one row.
    await expect.poll(() => offset(page)).toBe(adapter === 'vanilla' ? 80 : height);
    const top = await offset(page);
    expect(top).toBeGreaterThanOrEqual(height);
    await scrollTo(page, 600);
    expect((await box(header)).top).toBe(0);
    for (const side of [sidebar, aside]) expect.soft([(await box(side)).top, (await box(side)).height]).toEqual([top, 700 - top]);
    await scrollTo(page, 100_000);
    expect((await box(header)).top).toBe(0);
    const end = await box(footer);
    expect(end.bottom).toBeLessThanOrEqual(700.5);
    for (const side of [sidebar, aside]) expect.soft((await box(side)).bottom).toBeCloseTo(end.top, 0);
  });

  test(`app-shell ${adapter}: "header" and "sidebar" keep only their part in view`, async ({ page }) => {
    for (const [sticky, stays, goes] of [['header', ['header'], ['sidebar', 'aside']], ['sidebar', ['sidebar', 'aside'], ['header']]] as const) {
      await openPage(page, 'app-shell', { adapters: [adapter], params: { sticky, long: 'main' }, viewport: { width: 1440, height: 700 } });
      const before = Object.fromEntries(await Promise.all(REGIONS.map(async (name) => [name, (await box(region(page, adapter, name))).top] as const)));
      await scrollTo(page, 600);
      for (const name of stays) expect.soft((await box(region(page, adapter, name))).top, `${sticky}: ${name}`).toBe(0);
      for (const name of goes) expect.soft((await box(region(page, adapter, name))).top, `${sticky}: ${name}`).toBe(before[name]! - 600);
    }
  });

  test(`app-shell ${adapter}: nothing stays in a narrow window, in a low one and on paper`, async ({ page }) => {
    await openPage(page, 'app-shell', { adapters: [adapter], params: { sticky: 'all', long: 'main,sidebar,aside' }, viewport: { width: 1440, height: 700 } });
    const positions = () => Promise.all((['header', 'sidebar', 'aside'] as const).map(async (name) => { const style = await computed(region(page, adapter, name), ['position', 'overflow-y']); return `${style['position']} ${style['overflow-y']}`; }));
    expect(await positions()).toEqual(['sticky visible', 'sticky auto', 'sticky auto']);
    for (const viewport of [{ width: 1023, height: 700 }, { width: 1440, height: 479 }]) {
      await page.setViewportSize(viewport);
      expect.soft(await positions(), `${viewport.width}x${viewport.height}`).toEqual(['static visible', 'static visible', 'static visible']);
      await expect.poll(() => offset(page), `${viewport.width}x${viewport.height}`).toBe(0);
    }
    // Between 64 and 80rem the second area stands under the content.
    await page.setViewportSize({ width: 1279, height: 700 });
    expect.soft(await positions()).toEqual(['sticky visible', 'sticky auto', 'static visible']);
    await page.setViewportSize({ width: 1440, height: 700 });
    await page.emulateMedia({ media: 'print' });
    expect.soft(await positions(), 'print').toEqual(['static visible', 'static visible', 'static visible']);
    const { header, main, sidebar, aside, footer } = await places(page, adapter) as Record<Region, number[]>;
    expect.soft([main[2], sidebar[2], aside[2], footer[2]], 'print: one column, the content first').toEqual([header[3], main[3], sidebar[3], aside[3]]);
    expect.soft([main[1], sidebar[1], aside[1]], 'print').toEqual([1440, 1440, 1440]);
  });

  test(`app-shell ${adapter}: the header never covers the control that has the focus`, async ({ page }) => {
    await openPage(page, 'app-shell', { adapters: [adapter], params: { sticky: 'all', long: 'main' }, viewport: { width: 1440, height: 700 } });
    const links = region(page, adapter, 'main').locator('a'), last = await links.count() - 1, { height } = await box(region(page, adapter, 'header'));
    await expect.poll(() => offset(page)).toBeGreaterThanOrEqual(height);
    await links.nth(last).focus();
    // Back up the page: each link comes into view from under the header.
    for (let index = last - 1; index >= 0; index--) {
      await page.keyboard.press('Shift+Tab');
      await expect(links.nth(index)).toBeFocused();
      expect.soft((await box(links.nth(index))).top, `link ${index + 1}`).toBeGreaterThanOrEqual(height);
    }
    // The target of the skip link too.
    await scrollTo(page, 900);
    await section(page, adapter).locator('.hw-skip-link').focus();
    await page.keyboard.press('Enter');
    await expect(region(page, adapter, 'main')).toBeFocused();
    await expect.poll(async () => (await box(region(page, adapter, 'main'))).top).toBeGreaterThanOrEqual(height);
  });

  test(`app-shell ${adapter}: a long navigation scrolls by itself, and Tab reaches every link of it`, async ({ page }) => {
    await openPage(page, 'app-shell', { adapters: [adapter], params: { sticky: 'all', long: 'main,sidebar' }, viewport: { width: 1440, height: 700 } });
    const sidebar = region(page, adapter, 'sidebar'), links = sidebar.locator('a'), last = await links.count() - 1;
    const inView = (index: number) => links.nth(index).evaluate((node) => { const own = node.getBoundingClientRect(), outer = node.closest('aside')!.getBoundingClientRect(); return own.top >= outer.top && own.bottom <= outer.bottom; });
    // The link of the current page is the last one. In markup written by hand the page brings it into view itself.
    if (adapter !== 'vanilla') await expect.poll(() => inView(last)).toBe(true);
    await sidebar.evaluate((node) => { node.scrollTop = 0; });
    await links.first().focus();
    for (let index = 1; index <= last; index++) {
      await page.keyboard.press('Tab');
      await expect(links.nth(index)).toBeFocused();
      expect.soft(await inView(index), `link ${index + 1}`).toBe(true);
    }
    expect(await sidebar.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(60);
    // It holds links, so it is no stop of its own.
    await expect(sidebar).not.toHaveAttribute('tabindex');
  });
}

for (const adapter of ['react', 'vue', 'angular'] as const)
  test(`app-shell ${adapter}: a side area without a link is a stop for Tab while it scrolls`, async ({ page }) => {
    await openPage(page, 'app-shell', { adapters: [adapter], params: { sticky: 'sidebar', long: 'main,aside' }, viewport: { width: 1440, height: 700 } });
    const aside = region(page, adapter, 'aside');
    await expect(aside).toHaveAttribute('tabindex', '0');
    await expect(aside).toHaveAccessibleName('Help');
    await expect(aside).toHaveRole('complementary');
    await region(page, adapter, 'main').locator('a').last().focus();
    await page.keyboard.press('Tab');
    await expect(aside).toBeFocused();
    expect((await computed(aside, ['outline-style']))['outline-style']).not.toBe('none');
    await page.keyboard.press('End');
    await expect.poll(() => aside.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
    // It is none in a window in which the area is as long as its content.
    await region(page, adapter, 'main').locator('a').first().focus();
    await page.setViewportSize({ width: 1000, height: 700 });
    await expect(aside).not.toHaveAttribute('tabindex');
  });

for (const adapter of ADAPTERS)
  test(`app-shell ${adapter}: the regions are landmarks with names, in the order of the document`, async ({ page }) => {
    test.skip(!inChromium(page), 'only Chromium hands out its accessibility tree');
    await openPage(page, 'app-shell-page', { adapters: [adapter], viewport: { width: 1440, height: 900 } });
    // A header and a footer are landmarks of the page only outside the main element of the fixture.
    await section(page, adapter).locator('.hw-app-shell').evaluate((node) => document.body.replaceChildren(node));
    const landmarks = findRoles(await accessibilityTree(page), 'banner', 'navigation', 'complementary', 'main', 'contentinfo');
    expect(landmarks.map(({ role, name }) => `${role} ${name}`.trim())).toEqual(['banner', 'navigation Main navigation', 'complementary Service', 'navigation Sections', 'main', 'complementary Help', 'contentinfo']);
  });

for (const lang of ['en', 'ar'] as const)
  test(`app-shell-page: below 64rem a drawer holds the sections and the sidebar is gone (${lang})`, async ({ page }) => {
    await openPage(page, 'app-shell-page', { lang, viewport: { width: 1024, height: 800 } });
    for (const adapter of ADAPTERS) {
      const trigger = section(page, adapter).locator('.hw-portal-header-actions > button');
      await expect(region(page, adapter, 'sidebar'), adapter).toBeVisible();
      await expect(trigger, adapter).toBeHidden();
    }
    await page.setViewportSize({ width: 1023, height: 800 });
    for (const adapter of ADAPTERS) {
      const trigger = section(page, adapter).locator('.hw-portal-header-actions > button'), drawer = section(page, adapter).locator('dialog');
      await expect(region(page, adapter, 'sidebar'), adapter).toBeHidden();
      expect((await places(page, adapter)).main![2], adapter).toBe((await places(page, adapter)).header![3]);
      await trigger.click();
      await expect(drawer.locator('a')).toHaveText(lang === 'ar' ? ['نظرة عامة', 'الطلبات', 'المستندات'] : ['Overview', 'Requests', 'Documents']);
      await expect(drawer).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    }
  });

test('app-shell-page: the parts of the platform keep their own distance to the window, once', async ({ page }) => {
  await openPage(page, 'app-shell-page');
  await wear(page, 'dga');
  for (const width of [390, 1000]) {
    await page.setViewportSize({ width, height: 900 });
    const gutter = width < 600 ? 16 : 32;
    for (const adapter of ADAPTERS) {
      const start = (selector: string) => section(page, adapter).locator(selector).first().evaluate((node) => Math.round(node.getBoundingClientRect().left));
      expect.soft([await start('.hw-portal-brand'), await start('.hw-page-header-title'), await start('.hw-portal-footer-main')], `${adapter}, ${width}px`).toEqual([gutter, gutter, gutter]);
    }
  }
});

for (const lang of ['en', 'ar'] as const)
  test(`app-shell-page: nothing is cut off at 320px and with doubled text (${lang})`, async ({ page }) => {
    await openPage(page, 'app-shell-page', { lang, viewport: NARROW, params: { sticky: 'all' } });
    for (const adapter of ADAPTERS) expect.soft(await clipped(page, adapter), `${adapter} at 320px`).toEqual([]);
    await page.setViewportSize({ width: 1280, height: 900 });
    await doubleTextSize(page);
    for (const adapter of ADAPTERS) expect.soft(await clipped(page, adapter), `${adapter} with doubled text`).toEqual([]);
  });

// Markup and focus of the header, the drawer and the footer are checked with those components; here counts the page they make.
for (const lang of ['ar', 'en'] as const) for (const mode of ['light', 'dark'] as const)
  test(`app-shell-page: no accessibility violation (${lang}, ${mode})`, async ({ page }) => {
    await openPage(page, 'app-shell-page', { lang, mode, viewport: { width: 1440, height: 900 } });
    const { violations } = await new AxeBuilder({ page }).include('#fixture').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((rule) => ({ rule: rule.id, nodes: rule.nodes.map((node) => `${node.target.join(' ')} ${node.failureSummary}`) }))).toEqual([]);
  });

qualityCases('app-shell');
