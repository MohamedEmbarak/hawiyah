import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openLook, ratio, wear } from './look';
import { markup } from './quality';
import { NARROW, reported } from './request-parts';
import { ADAPTERS, box, section, type Adapter, type OpenOptions } from './support';

// The pages of a service in a drawer. It is modal, so each adapter is opened alone; what the rows look like is measured in
// side-navigation.spec.ts, because the two components share the list.
type Name = 'white' | 'grey';
const drawer = (page: Page, adapter: Adapter, name: Name) => section(page, adapter).locator(`[data-look="${name}"] dialog`);
const entry = (page: Page, adapter: Adapter, id: string) => drawer(page, adapter, 'white').locator(`[data-hw-value="${id}"]`).locator('.hw-navigation-drawer-row').first();
const opener = (page: Page, adapter: Adapter, name: Name) => section(page, adapter).locator(`[data-look="${name}"] button.hw-button`).first();
async function show(page: Page, adapter: Adapter, name: Name, options: OpenOptions = {}): Promise<void> {
  await openLook(page, 'navigation-drawer', { ...options, adapters: [adapter] });
  await opener(page, adapter, name).click();
  await expect(drawer(page, adapter, name)).toBeVisible();
}

for (const lang of ['en', 'ar'] as const)
  test(`[navigation-drawer-markup] the four adapters render the same drawer (${lang})`, async ({ page }) => {
    const rendered: Record<string, { lines: string[]; height: number }> = {};
    for (const adapter of ADAPTERS) {
      await show(page, adapter, 'white', { lang });
      rendered[adapter] = { lines: await markup(page, adapter), height: (await box(drawer(page, adapter, 'white').locator('.hw-navigation-drawer-nav'))).height };
    }
    // The dialog of Angular stands in the element of its component, so there the navigation is what has to be the same.
    const list = (lines: string[]) => { const from = lines.findIndex((line) => line.trimStart().startsWith('nav.')), indent = lines[from]!.search(/\S/), after = lines.findIndex((line, index) => index > from && line.search(/\S/) <= indent); return lines.slice(from, after).map((line) => line.slice(indent)); };
    const expected = rendered['vanilla']!;
    expect(list(expected.lines).length).toBeGreaterThan(30);
    for (const adapter of ADAPTERS) {
      const seen = rendered[adapter]!;
      if (adapter === 'angular') expect.soft(list(seen.lines), adapter).toEqual(list(expected.lines)); else expect.soft(seen.lines, adapter).toEqual(expected.lines);
      expect.soft(Math.abs(seen.height - expected.height), adapter).toBeLessThanOrEqual(1);
    }
  });

for (const adapter of ADAPTERS) {
  test(`[navigation-drawer-use] ${adapter}: a page closes the drawer, an action and a page of another site leave it open`, async ({ page, context }) => {
    await show(page, adapter, 'white');
    await expect(drawer(page, adapter, 'white').getByRole('heading', { level: 3, name: 'Account' })).toBeVisible();
    // The group of the current page is open. Opening another one is reported and leaves the first one open.
    await expect(entry(page, adapter, 'permits')).toBeVisible();
    await entry(page, adapter, 'help').click();
    await expect(entry(page, adapter, 'questions')).toBeVisible();
    await entry(page, adapter, 'sign-out').click();
    await expect(entry(page, adapter, 'sign-out')).toBeFocused();
    await context.route('https://example.test/', (route) => route.fulfill({ contentType: 'text/html', body: '<title>Regulations</title>' }));
    const opened = context.waitForEvent('page');
    await entry(page, adapter, 'regulations').click();
    const other = await opened; expect(await other.evaluate(() => window.opener)).toBeNull(); await other.close();
    await expect(drawer(page, adapter, 'white')).toBeVisible();
    expect(await reported(page, adapter)).toEqual([{ expanded: ['services', 'help'] }, { action: 'sign-out' }]);
    // The page that is chosen closes it, and the button that opened it has the focus again. The groups stay as they were.
    await entry(page, adapter, 'questions').click();
    await expect(drawer(page, adapter, 'white')).toBeHidden(); await expect(opener(page, adapter, 'white')).toBeFocused();
    await opener(page, adapter, 'white').click();
    await expect(entry(page, adapter, 'questions')).toBeVisible();
  });

  test(`[navigation-drawer-quality] ${adapter}: no accessibility violation, and everything fits a phone`, async ({ page }) => {
    for (const [lang, mode, name] of [['ar', 'dark', 'grey'], ['en', 'light', 'white']] as const) {
      await show(page, adapter, name, { lang, mode, viewport: NARROW });
      const { violations } = await new AxeBuilder({ page }).include(`[data-look="${name}"] dialog`).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect.soft(violations.map((rule) => ({ rule: rule.id, nodes: rule.nodes.map((node) => `${node.target.join(' ')} ${node.failureSummary}`) })), `${lang} ${mode}`).toEqual([]);
      const { left, right, height } = await box(drawer(page, adapter, name));
      expect.soft(left, lang).toBeGreaterThanOrEqual(0); expect.soft(right, lang).toBeLessThanOrEqual(320); expect.soft(height, lang).toBeLessThanOrEqual(800);
      const cut = await drawer(page, adapter, name).evaluate((node) => [...node.querySelectorAll<HTMLElement>('.hw-navigation-drawer-row, .hw-dialog-body')].filter((part) => part.scrollWidth > part.clientWidth + 1).map((part) => part.className));
      expect.soft(cut, lang).toEqual([]);
    }
  });

  test(`[navigation-drawer-surface] ${adapter}: the grey drawer has rows a step lighter, green that can be read and a white end`, async ({ page }) => {
    for (const theme of ['dga', 'hawiyah']) for (const mode of ['light', 'dark'] as const) {
      await show(page, adapter, 'grey', { mode }); await wear(page, theme);
      const seen = await drawer(page, adapter, 'grey').evaluate((node) => {
        const tools = window.hwLook, row = node.querySelector<HTMLElement>('[aria-current="page"]')!, under = tools.fill(row), root = node.closest<HTMLElement>('section')!;
        return { panel: tools.fill(node), grey: tools.token(root, 'surface-muted'), end: tools.fill(node.querySelector('.hw-dialog-footer')), white: tools.token(root, 'surface'), under, text: tools.look(row).text, marker: tools.flat(getComputedStyle(row, '::before').backgroundColor, under) };
      });
      const note = `${theme} ${mode}`;
      expect.soft(seen.panel, note).toBe(seen.grey); expect.soft(seen.end, note).toBe(seen.white); expect.soft(seen.under, note).not.toBe(seen.panel);
      expect.soft(ratio(seen.text, seen.under), note).toBeGreaterThanOrEqual(7); expect.soft(ratio(seen.marker, seen.under), note).toBeGreaterThanOrEqual(3);
    }
  });
}
