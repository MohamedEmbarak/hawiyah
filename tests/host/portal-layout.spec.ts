import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { wear } from './look';
import { accessibilityTree, clipped, findRoles, inChromium } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

/** The page as wide as the window, as an application shows it. */
async function openPage(page: Page, options: Parameters<typeof openCase>[2] = {}): Promise<void> {
  await openCase(page, 'portal-layout', options);
  await page.locator('#fixture').evaluate((node) => { node.style.padding = '0'; });
}

const PARTS = {
  stamp: '.hw-site-verification summary',
  brand: '.hw-portal-brand',
  secondary: '.hw-secondary-nav li:first-child a > span',
  content: '.hw-portal-layout-main > .hw-page-header, .hw-portal-layout-main > hw-page-header',
  footer: '.hw-portal-footer-main',
} as const;

/** How far each part starts from the edge of the page, and how far those that fill a row end from the other one. */
function edges(page: Page, adapter: Adapter): Promise<{ width: number; start: Record<keyof typeof PARTS, number>; end: Record<'stamp' | 'content' | 'footer', number> }> {
  return section(page, adapter).evaluate((root, parts) => {
    const area = root.getBoundingClientRect(), rtl = getComputedStyle(root).direction === 'rtl', round = (value: number) => Math.round(value);
    const measure = (selector: string) => {
      const box = root.querySelector(selector)!.getBoundingClientRect();
      const left = box.left - area.left, right = area.right - box.right;
      return rtl ? { start: round(right), end: round(left) } : { start: round(left), end: round(right) };
    };
    const all = Object.fromEntries(Object.entries(parts).map(([name, selector]) => [name, measure(selector)]));
    return {
      width: Math.round(area.width),
      start: Object.fromEntries(Object.entries(all).map(([name, { start }]) => [name, start])),
      end: Object.fromEntries((['stamp', 'content', 'footer'] as const).map((name) => [name, all[name]!.end])),
    } as never;
  }, PARTS);
}

for (const lang of ['en', 'ar'] as const)
  test(`portal-layout: every part of the page starts and ends at one edge (${lang})`, async ({ page }) => {
    await openPage(page, { lang });
    for (const [theme, wide, narrow, content] of [['dga', 32, 16, 1280], ['hawiyah', 24, 16, 1248]] as const) {
      await wear(page, theme);
      for (const width of [320, 390, 599, 600, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const gutter = width < 600 ? narrow : wide;
        for (const adapter of ADAPTERS) {
          const { start, end, width: own } = await edges(page, adapter);
          // The header reaches over the whole window. The others keep to the width of the content, in its middle.
          const middle = Math.max(gutter, Math.round((own - content) / 2)), name = `${adapter}, ${theme}, ${width}px`;
          expect.soft(start, name).toEqual({ stamp: middle, brand: gutter, secondary: middle, content: middle, footer: middle });
          expect.soft(end, name).toEqual({ stamp: middle, content: middle, footer: middle });
        }
      }
    }
  });

test('portal-layout: --hw-portal-gutter of the application moves every part', async ({ page }) => {
  await openPage(page, { viewport: { width: 390, height: 900 } });
  await page.locator('#fixture').evaluate((node) => node.style.setProperty('--hw-portal-gutter', '40px'));
  for (const width of [390, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    for (const adapter of ADAPTERS) expect.soft((await edges(page, adapter)).start, `${adapter}, ${width}px`).toEqual({ stamp: 40, brand: 40, secondary: 40, content: 40, footer: 40 });
  }
});

// The region above the header: the stamp of the platform, the question about cookies and a notice.
for (const adapter of ADAPTERS)
  test(`portal-layout ${adapter}: the first Tab reaches the skip link, before the region above the header`, async ({ page }) => {
    await openPage(page, { adapters: [adapter] });
    const root = section(page, adapter), skip = root.locator('.hw-skip-link');
    await expect(skip).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(root.locator('main')).toBeFocused();
    expect(await root.locator('.hw-portal-layout').evaluate((node) => [...node.children].map((child) => (child.matches('[class]') ? child : child.firstElementChild!).classList[0]))).toEqual(['hw-skip-link', 'hw-portal-layout-top', 'hw-portal-header', 'hw-secondary-nav', 'hw-portal-layout-main', 'hw-portal-footer']);
  });

for (const adapter of ADAPTERS)
  test(`portal-layout ${adapter}: every part above the header is a landmark with a name`, async ({ page }) => {
    test.skip(!inChromium(page), 'only Chromium hands out its accessibility tree');
    await openPage(page, { adapters: [adapter] });
    // A header and a footer are landmarks of the page only outside the main element of the fixture.
    await section(page, adapter).locator('.hw-portal-layout').evaluate((node) => document.body.replaceChildren(node));
    const landmarks = findRoles(await accessibilityTree(page), 'complementary', 'region', 'banner', 'navigation', 'main', 'contentinfo');
    expect(landmarks.map(({ role, name }) => `${role} ${name}`.trim())).toEqual([
      'complementary A government website of the Kingdom', 'region Cookies', 'region Notice', 'banner', 'navigation Main navigation',
      'navigation Services pages', 'main', 'navigation Path', 'contentinfo', 'navigation Links of the portal',
    ]);
  });

for (const lang of ['en', 'ar'] as const)
  test(`portal-layout: the three parts above the header fit 320px (${lang})`, async ({ page }) => {
    await openPage(page, { lang, viewport: { width: 320, height: 800 } });
    for (const adapter of ADAPTERS) {
      const root = section(page, adapter), area = await box(root), top = await box(root.locator('.hw-portal-layout-top'));
      expect.soft([top.left, top.right], `${adapter}: the region fills the window`).toEqual([area.left, area.right]);
      for (const part of ['.hw-site-verification', '.hw-cookie-consent', '.hw-alert']) await expect.soft(root.locator(`.hw-portal-layout-top ${part}`), `${adapter} ${part}`).toBeVisible();
      expect.soft(await clipped(page, adapter), adapter).toEqual([]);
    }
  });

test('portal-layout: a region above the header without content takes no space', async ({ page }) => {
  await openPage(page, { params: { top: 'none' } });
  for (const adapter of ADAPTERS) {
    const root = section(page, adapter), top = root.locator('.hw-portal-layout-top');
    // Angular cannot tell whether something was projected, so its region stays in the document and is not shown.
    await expect(top, adapter).toHaveCount(adapter === 'angular' ? 1 : 0);
    if (adapter === 'angular') expect(await computed(top, ['display'])).toEqual({ display: 'none' });
    expect((await box(root.locator('.hw-portal-header'))).top, adapter).toBe((await box(root.locator('.hw-portal-layout'))).top);
  }
});

// The header of Angular sticks as soon as its host has no box of its own (sticky-bars).
for (const adapter of ['vanilla', 'react', 'vue'] as const)
  test(`portal-layout ${adapter}: the region above a sticky header scrolls away and the header stays`, async ({ page }) => {
    await openPage(page, { adapters: [adapter], params: { sticky: '1' } });
    const root = section(page, adapter), header = root.locator('.hw-portal-header'), top = root.locator('.hw-portal-layout-top');
    expect((await box(header)).top).toBe((await box(top)).bottom);
    await page.evaluate(() => window.scrollTo(0, 1200));
    expect((await box(header)).top).toBe(0);
    expect((await box(top)).bottom).toBeLessThan(0);
  });

// Markup and focus of the header, the footer and the notices are checked with those components; here counts the page they make.
for (const lang of ['ar', 'en'] as const) for (const mode of ['light', 'dark'] as const)
  test(`portal-layout: no accessibility violation (${lang}, ${mode})`, async ({ page }) => {
    await openPage(page, { lang, mode });
    const { violations } = await new AxeBuilder({ page }).include('#fixture').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((rule) => ({ rule: rule.id, nodes: rule.nodes.map((node) => `${node.target.join(' ')} ${node.failureSummary}`) }))).toEqual([]);
  });
