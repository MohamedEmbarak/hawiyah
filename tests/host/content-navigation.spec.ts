import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

const list = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-content-nav');
const toggle = (page: Page, adapter: Adapter) => list(page, adapter).locator('.hw-content-nav-toggle');
const title = (page: Page, adapter: Adapter) => list(page, adapter).locator('.hw-content-nav-title');
const entries = (page: Page, adapter: Adapter) => list(page, adapter).locator('.hw-content-nav-list');
const link = (page: Page, adapter: Adapter, id: string) => list(page, adapter).locator(`[data-hw-section="${adapter}-${id}"]`);
const target = (page: Page, adapter: Adapter, id: string) => page.locator(`#${adapter}-${id}`);
/** The page has come to rest with the section below the 80px of the header. WebKit scrolls by whole pixels. */
const stands = async (page: Page, adapter: Adapter, id: string) => { await expect.poll(async () => Math.abs((await box(target(page, adapter, id))).top - 80), `${adapter} ${id}`).toBeLessThanOrEqual(1); };

// Below 1200px the list is open while the checks run, so its links count too.
qualityCases('content-navigation', { prepare: async (page, adapter) => { if (await toggle(page, adapter).isVisible()) await toggle(page, adapter).click(); } });

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) test(`content-navigation ${adapter} [content-navigation-collapsed] below 1200px a button with the title opens the list, and a followed link folds it again (${lang})`, async ({ page }) => {
    await openCase(page, 'content-navigation', { adapters: [adapter], lang, viewport: { width: 1100, height: 700 } });
    const button = toggle(page, adapter), name = lang === 'ar' ? 'في هذه الصفحة' : 'On this page', heading = list(page, adapter).getByRole('heading', { level: 2 });
    await expect(button).toHaveAccessibleName(name); await expect(heading).toHaveAccessibleName(name); await expect(title(page, adapter)).toBeHidden(); await expect(entries(page, adapter)).toBeHidden();
    const closed = await box(button), place = await box(list(page, adapter)); expect(closed.height).toBeGreaterThanOrEqual(44); expect(closed.width).toBe(place.width);
    await button.click(); await expect(button).toHaveAttribute('aria-expanded', 'true'); await expect(entries(page, adapter)).toBeVisible(); expect((await box(button)).top).toBe(closed.top);
    await link(page, adapter, 'steps').click(); await expect(button).toHaveAttribute('aria-expanded', 'false'); await expect(entries(page, adapter)).toBeHidden();
    // The section stands where it should although the list above it has gone, and it has the focus without a ring.
    await stands(page, adapter, 'steps'); await expect(target(page, adapter, 'steps')).toBeFocused(); await expect(link(page, adapter, 'steps')).toHaveAttribute('aria-current', 'location');
    await button.focus(); await page.keyboard.press('Enter'); await expect(entries(page, adapter)).toBeVisible(); await link(page, adapter, 'fees').focus(); await page.keyboard.press('Escape');
    await expect(entries(page, adapter)).toBeHidden(); await expect(button).toBeFocused();
    // From 1200px on it stands open whatever the reader chose, under its title. Following a link reports nothing then.
    await page.setViewportSize({ width: 1280, height: 700 }); await expect(button).toBeHidden(); await expect(title(page, adapter)).toBeVisible(); await expect(entries(page, adapter)).toBeVisible(); await expect(heading).toHaveAccessibleName(name);
    await link(page, adapter, 'documents').click(); await stands(page, adapter, 'documents'); await expect(entries(page, adapter)).toBeVisible(); await expect(list(page, adapter)).toHaveAttribute('data-open', 'false');
  });

  test(`content-navigation ${adapter} a followed link gives the focus to its section, with a ring for the keyboard alone`, async ({ page }) => {
    await openCase(page, 'content-navigation', { adapters: [adapter], viewport: { width: 1280, height: 700 } });
    const ring = (id: string) => target(page, adapter, id).evaluate((node) => node.matches(':focus-visible'));
    await link(page, adapter, 'identity').click(); await expect(target(page, adapter, 'identity')).toBeFocused(); expect(await ring('identity')).toBe(false); await stands(page, adapter, 'identity');
    await link(page, adapter, 'steps').focus(); await page.keyboard.press('Enter'); await expect(target(page, adapter, 'steps')).toBeFocused(); expect(await ring('steps')).toBe(true); await stands(page, adapter, 'steps');
    // The section is no stop of the keyboard once it has lost the focus.
    await expect(target(page, adapter, 'steps')).toHaveAttribute('tabindex', '-1'); await link(page, adapter, 'fees').focus(); await expect(target(page, adapter, 'steps')).not.toHaveAttribute('tabindex');
  });

  test(`content-navigation ${adapter} Back returns to the section before, and scrolling adds nothing to the history`, async ({ page }) => {
    await openCase(page, 'content-navigation', { adapters: [adapter], viewport: { width: 1280, height: 700 } });
    const at = (id: string) => new RegExp(`#${adapter}-${id}$`), current = (id: string) => expect(link(page, adapter, id)).toHaveAttribute('aria-current', 'location'), length = () => page.evaluate(() => history.length), start = await length();
    await current('conditions'); expect(new URL(page.url()).hash).toBe('');
    await link(page, adapter, 'documents').click(); await expect(page).toHaveURL(at('documents')); await stands(page, adapter, 'documents');
    // The list has come along, so the next link is in view.
    expect((await box(list(page, adapter))).top).toBe(145);
    await link(page, adapter, 'steps').click(); await expect(page).toHaveURL(at('steps')); await stands(page, adapter, 'steps'); expect(await length()).toBe(start + 2);
    // The reader scrolls: the address goes along, in the same entry.
    await page.evaluate((id) => { const node = document.getElementById(id)!; scrollBy({ top: node.getBoundingClientRect().top - 60, behavior: 'instant' }); }, `${adapter}-fees`); await current('fees'); await expect(page).toHaveURL(at('fees')); expect(await length()).toBe(start + 2);
    await page.goBack(); await expect(page).toHaveURL(at('documents')); await current('documents'); await stands(page, adapter, 'documents');
    await page.goBack(); await expect.poll(() => new URL(page.url()).hash).toBe(''); await current('conditions'); await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await page.goForward(); await expect(page).toHaveURL(at('documents')); await current('documents'); await stands(page, adapter, 'documents');
  });
}

test('[content-navigation-collapsed] where no script runs the list stands open under its title', async ({ page, browser, baseURL }) => {
  await openCase(page, 'content-navigation', { viewport: { width: 800, height: 700 } }); const source = await page.content();
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 800, height: 700 }, baseURL }), still = await context.newPage();
  await still.route('**/still.html', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: source })); await still.goto('/still.html');
  for (const adapter of ADAPTERS) {
    await expect.soft(list(still, adapter), adapter).toHaveAttribute('data-open', 'false'); await expect.soft(entries(still, adapter), adapter).toBeVisible(); await expect.soft(title(still, adapter), adapter).toBeVisible(); await expect.soft(toggle(still, adapter), adapter).toBeHidden();
    await link(still, adapter, 'fees').click(); await expect.soft(still, adapter).toHaveURL(new RegExp(`#${adapter}-fees$`));
  }
  await context.close();
});
