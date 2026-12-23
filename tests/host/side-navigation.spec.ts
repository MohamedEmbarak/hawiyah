import { expect, test, type Locator, type Page } from '@playwright/test';
import { openLook, ratio, wear } from './look';
import { qualityCases } from './quality';
import { reported } from './request-parts';
import { ADAPTERS, box, keyboardFocus, openCase, section, type Adapter } from './support';

// The pages of a service in the four adapters: folded and open, with every kind of entry, on grey and on the page.
const navigation = (page: Page, adapter: Adapter, name: 'full' | 'plain' = 'full') => section(page, adapter).locator(`[data-look="${name}"] nav`);
const toggle = (page: Page, adapter: Adapter) => navigation(page, adapter).locator('.hw-side-navigation-toggle');
const entry = (page: Page, adapter: Adapter, id: string) => navigation(page, adapter).locator(`[data-hw-value="${id}"]`).locator('.hw-navigation-drawer-row').first();
const PARTS = ['header', 'body', 'footer'];

qualityCases('side-navigation', {
  prepare: async (page, adapter) => { if (await toggle(page, adapter).isVisible()) await toggle(page, adapter).click(); },
  // Angular cannot know whether the application gives a header or a footer, so the list always stands in its box there.
  ignoreBoxes: ['hw-side-navigation-body'],
});

for (const lang of ['en', 'ar'] as const)
  test(`[side-navigation-names] every entry is read with its description, its count and where it leads (${lang})`, async ({ page }) => {
    await openCase(page, 'side-navigation', { lang });
    const t = (en: string, ar: string) => lang === 'ar' ? ar : en;
    for (const adapter of ADAPTERS) {
      const list = navigation(page, adapter);
      await expect.soft(list, adapter).toHaveAccessibleName(t('Pages of the service', 'صفحات الخدمة'));
      await expect.soft(entry(page, adapter, 'requests'), adapter).toHaveAccessibleName(t('My requests Open and closed ones 3 open', 'طلباتي المفتوحة والمغلقة 3 مفتوحة'));
      await expect.soft(entry(page, adapter, 'regulations'), adapter).toHaveAccessibleName(t('Regulations (opens in a new tab)', 'الأنظمة (يفتح في علامة تبويب جديدة)'));
      await expect.soft(list.getByRole('list', { name: t('Account', 'الحساب') }), adapter).toBeVisible();
      await expect.soft(list.getByRole('heading', { level: 2, name: t('Account', 'الحساب') }), adapter).toBeVisible();
      await expect.soft(entry(page, adapter, 'sign-out'), adapter).toHaveRole('button');
      await expect.soft(entry(page, adapter, 'permits'), adapter).toHaveAttribute('aria-current', 'page');
    }
  });

test('[side-navigation-fold] below 64rem the list folds behind a button that shows the name of the navigation', async ({ page }) => {
  await openCase(page, 'side-navigation', { viewport: { width: 1000, height: 900 } });
  for (const adapter of ADAPTERS) {
    const list = navigation(page, adapter), button = toggle(page, adapter), parts = PARTS.map((part) => list.locator(`.hw-side-navigation-${part}`));
    await expect.soft(button, adapter).toHaveAccessibleName('Pages of the service'); await expect.soft(button, adapter).toHaveAttribute('aria-expanded', 'false');
    for (const part of parts) await expect.soft(part, adapter).toBeHidden();
    expect.soft((await box(button)).height, adapter).toBeGreaterThanOrEqual(44); expect.soft((await box(button)).width, adapter).toBeGreaterThan((await box(list)).width - 20);
    await button.focus(); await page.keyboard.press('Enter');
    await expect.soft(button, adapter).toHaveAttribute('aria-expanded', 'true');
    for (const part of parts) await expect.soft(part, adapter).toBeVisible();
    await expect.soft(entry(page, adapter, 'permits'), `${adapter}: the current page shows`).toBeVisible();
    // Escape in the list closes it and brings the focus back to the button.
    await entry(page, adapter, 'home').focus(); await page.keyboard.press('Escape');
    await expect.soft(button, adapter).toHaveAttribute('aria-expanded', 'false'); await expect.soft(button, adapter).toBeFocused();
    // So does following a link; an action and a group leave it open.
    await button.click(); await entry(page, adapter, 'sign-out').click(); await entry(page, adapter, 'help').click();
    await expect.soft(button, adapter).toHaveAttribute('aria-expanded', 'true');
    await entry(page, adapter, 'home').click();
    await expect.soft(button, adapter).toHaveAttribute('aria-expanded', 'false');
    expect.soft(await reported(page, adapter), adapter).toEqual([{ open: true }, { open: false }, { open: true }, { action: 'sign-out' }, { expanded: ['help'] }, { open: false }]);
  }
  // From 64rem it stands open, whatever the reader chose, and has no button.
  await page.setViewportSize({ width: 1024, height: 900 });
  for (const adapter of ADAPTERS) { await expect.soft(toggle(page, adapter), adapter).toBeHidden(); for (const part of PARTS) await expect.soft(navigation(page, adapter).locator(`.hw-side-navigation-${part}`), adapter).toBeVisible(); }
});

test('[side-navigation-groups] the group of the current page is open and marked when it closes; one group is open at a time', async ({ page }) => {
  await openLook(page, 'side-navigation');
  for (const adapter of ADAPTERS) {
    const group = (id: string) => navigation(page, adapter).locator(`[data-hw-value="${id}"] > details`), services = entry(page, adapter, 'services');
    const marker = () => services.evaluate((row) => [getComputedStyle(row, '::before').content !== 'none' && getComputedStyle(row, '::before').backgroundColor, window.hwLook.token(row, 'primary-text')] as const);
    await expect.soft(group('services'), adapter).toHaveAttribute('open', ''); expect.soft((await marker())[0], `${adapter} open`).not.toBe((await marker())[1]);
    await entry(page, adapter, 'help').click();
    await expect.soft(group('help'), adapter).toHaveAttribute('open', ''); await expect.soft(group('services'), adapter).not.toHaveAttribute('open');
    const [shown, green] = await marker(); expect.soft(shown, `${adapter} closed`).toBe(green);
    // The second navigation knows no such rule, and nothing is reported for it.
    await navigation(page, adapter, 'plain').locator('summary').click();
    expect.soft(await reported(page, adapter), adapter).toEqual([{ expanded: ['help'] }]);
    // An entry that is not available is no stop of the keyboard and does nothing.
    await entry(page, adapter, 'archive').click({ force: true }); expect.soft(await entry(page, adapter, 'archive').evaluate((row) => (row as HTMLElement).tabIndex), adapter).toBe(-1);
    expect.soft((await reported(page, adapter)).length, adapter).toBe(1);
  }
});

// The navigation stays in the window beside a long page, so a test opens one adapter.
for (const adapter of ADAPTERS)
  test(`[side-navigation-sticky] ${adapter}: the list alone scrolls between its header and its footer, and in a low window the three scroll together`, async ({ page }) => {
    const nav = section(page, adapter).locator('[data-look="page"] .hw-side-navigation'), current = nav.locator('[aria-current="page"]'), part = (name: string) => nav.locator(`.hw-side-navigation-${name}`);
    // Whether a box is lower than its content, and whether it has been scrolled.
    const scroll = (locator: Locator) => locator.evaluate((node) => [node.scrollHeight > node.clientHeight, node.scrollTop > 0]), end = (locator: Locator, top: number) => locator.evaluate((node, to) => { node.scrollTop = to; }, top);
    const within = async (inner: Locator, outer: Locator) => { const [small, large] = [await box(inner), await box(outer)]; return small.top >= large.top - 0.5 && small.bottom <= large.bottom + 0.5; };

    await openCase(page, 'side-navigation-sticky', { adapters: [adapter], viewport: { width: 1100, height: 600 } });
    expect([await scroll(nav), await scroll(part('body'))]).toEqual([[false, false], [true, true]]);
    expect(await within(current, part('body')), 'the list starts at the current page').toBe(true);
    // The page moves on, and the navigation stands whole in the window, wherever its list is.
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect.poll(async () => { const { top, bottom } = await box(nav); return [top, bottom]; }).toEqual([16, 584]);
    for (const top of [0, 9999]) { await end(part('body'), top); for (const name of ['header', 'footer']) expect(await within(part(name), nav), `${name} at ${top}`).toBe(true); }

    // A window lower than 30rem has no room for two parts that stay.
    await openCase(page, 'side-navigation-sticky', { adapters: [adapter], viewport: { width: 1100, height: 440 } });
    expect([await scroll(nav), await scroll(part('body'))]).toEqual([[true, true], [false, false]]);
    expect(await within(current, nav), 'the navigation starts at the current page').toBe(true);
    await end(nav, 9999); expect([await within(part('header'), nav), await within(part('footer'), nav)]).toEqual([false, true]);

    // Below 64rem it is as high as its content and leaves with the page.
    await page.setViewportSize({ width: 1000, height: 600 });
    expect([await scroll(nav), await scroll(part('body'))]).toEqual([[false, false], [false, false]]);
  });

for (const theme of ['dga', 'hawiyah']) for (const mode of ['light', 'dark'] as const)
  test(`[side-navigation-look] rows can be read and told apart on grey and on the page (${theme}, ${mode})`, async ({ page }) => {
    await openLook(page, 'side-navigation', { mode }); await wear(page, theme);
    const colours = (adapter: Adapter, name: 'full' | 'plain', id: string) => navigation(page, adapter, name).locator(`[data-hw-value="${id}"]`).locator('.hw-navigation-drawer-row').first().evaluate((row) => {
      const description = row.querySelector('.hw-navigation-drawer-description'), badge = row.querySelector('.hw-badge'), under = window.hwLook.fill(row);
      return { panel: window.hwLook.fill(row.closest('nav')), under, height: row.getBoundingClientRect().height, text: window.hwLook.look(row).text, marker: window.hwLook.flat(getComputedStyle(row, '::before').backgroundColor, under), quiet: description && window.hwLook.flat(getComputedStyle(description).color, under), count: badge && [window.hwLook.flat(getComputedStyle(badge).color, window.hwLook.fill(badge)), window.hwLook.fill(badge)] };
    });
    for (const adapter of ADAPTERS) for (const name of ['full', 'plain'] as const) {
      const requests = await colours(adapter, name, 'requests'), current = await colours(adapter, name, 'permits'), note = `${adapter} ${name}`;
      expect.soft(requests.height, note).toBeGreaterThanOrEqual(44); expect.soft(requests.under, note).toBe(requests.panel); expect.soft(current.under, note).not.toBe(current.panel);
      expect.soft(ratio(requests.text, requests.under), note).toBeGreaterThanOrEqual(7); expect.soft(ratio(current.text, current.under), note).toBeGreaterThanOrEqual(7);
      expect.soft(ratio(requests.quiet!, requests.under), note).toBeGreaterThanOrEqual(4.5); expect.soft(ratio(requests.count![0]!, requests.count![1]!), note).toBeGreaterThanOrEqual(4.5);
      expect.soft(ratio(current.marker, current.under), note).toBeGreaterThanOrEqual(3);
    }
    // The ring lies inside the row, which touches its neighbours. It comes before the pointer: after a click a script gives
    // no focus of the keyboard in Firefox and WebKit.
    const home = (name: 'full' | 'plain') => navigation(page, 'vanilla', name).locator('[data-hw-value="home"] > a');
    for (const name of ['full', 'plain'] as const) {
      await keyboardFocus(page, home(name));
      const ring = await home(name).evaluate((node) => { const { outlineStyle, outlineWidth, outlineOffset, outlineColor } = getComputedStyle(node), under = window.hwLook.fill(node); return { line: [outlineStyle, outlineWidth, outlineOffset], colour: window.hwLook.flat(outlineColor, under), under }; });
      expect.soft(ring.line, name).toEqual(['solid', '2px', '-2px']); expect.soft(ratio(ring.colour, ring.under), name).toBeGreaterThanOrEqual(3);
    }
    // The pointer and the press have a fill of their own.
    for (const name of ['full', 'plain'] as const) {
      const row = home(name), rest = await colours('vanilla', name, 'home');
      await row.hover(); const hover = await colours('vanilla', name, 'home'); await page.mouse.down(); const pressed = await colours('vanilla', name, 'home'); await page.mouse.up(); await page.mouse.move(0, 0);
      expect.soft(new Set([rest.under, hover.under, pressed.under]).size, name).toBe(3); expect.soft(ratio(hover.text, hover.under), name).toBeGreaterThanOrEqual(7); expect.soft(ratio(pressed.text, pressed.under), name).toBeGreaterThanOrEqual(7);
    }
  });

for (const lang of ['en', 'ar'] as const)
  test(`[side-navigation-row] icon, words and count stand in one row, and a long label wraps inside it (${lang})`, async ({ page }) => {
    await openLook(page, 'side-navigation', { lang, viewport: { width: 1280, height: 900 } });
    for (const adapter of ADAPTERS) {
      const row = entry(page, adapter, 'requests'), outer = await box(row), icon = await box(row.locator('.hw-icon')), label = await box(row.locator('.hw-navigation-drawer-label')), more = await box(row.locator('.hw-navigation-drawer-description')), badge = await box(row.locator('.hw-badge'));
      const start = (part: typeof outer) => lang === 'en' ? part.left - outer.left : outer.right - part.right, end = (part: typeof outer) => lang === 'en' ? outer.right - part.right : part.left - outer.left;
      expect.soft(start(icon), adapter).toBeCloseTo(16, 0); expect.soft(start(label), adapter).toBeCloseTo(start(more), 0); expect.soft(more.top, adapter).toBeGreaterThanOrEqual(label.bottom - 1);
      // The count stands at the end of the row, halfway down.
      expect.soft(end(badge), adapter).toBeCloseTo(16, 0); expect.soft(Math.abs((badge.top + badge.bottom) / 2 - (outer.top + outer.bottom) / 2), adapter).toBeLessThanOrEqual(1);
      expect.soft(await entry(page, adapter, 'licences').evaluate((node) => node.scrollWidth <= node.clientWidth), adapter).toBe(true);
    }
  });
