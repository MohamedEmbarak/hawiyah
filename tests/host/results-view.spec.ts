import { expect, test, type Page } from '@playwright/test';
import { markup, qualityCases } from './quality';
import { accessibilityTree, clipped, doubleTextSize, expectFocus, findRoles, NARROW, reported, tabOrder, WIDE } from './request-parts';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

const STATES = ['results-view', 'results-view-loading', 'results-view-empty', 'results-view-error', 'results-view-more'] as const;
const root = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-results');
const header = (page: Page, adapter: Adapter) => root(page, adapter).locator('.hw-results-header');
const status = (page: Page, adapter: Adapter) => root(page, adapter).locator('.hw-results-status');
const select = (page: Page, adapter: Adapter, index: number) => header(page, adapter).locator('select').nth(index);

// The existing selects differ in these attributes: Angular writes an empty name, a size and a variant, React a value.
// RESULTS-VIEW-09 compares every other element with nothing left out.
for (const state of STATES) qualityCases(state, { ignoreAttributes: ['name', 'value', 'data-size', 'data-variant'] });

/** The y position of the first line of text in each element. */
const baselines = (page: Page, adapter: Adapter, ...selectors: string[]) => root(page, adapter).evaluate((view, names) => names.map((name) => {
  const element = view.querySelector(name)!, probe = document.createElement('span');
  probe.style.cssText = 'display:inline-block;inline-size:0;block-size:0';
  element.prepend(probe);
  const { bottom } = probe.getBoundingClientRect();
  probe.remove();
  return Math.round(bottom);
}), selectors);

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) {
    test(`RESULTS-VIEW-01 ${adapter}: the header stands on one line at 1280 px and wraps at 320 px (${lang})`, async ({ page }) => {
      const start = lang === 'ar' ? 'right' : 'left', end = lang === 'ar' ? 'left' : 'right';
      await openCase(page, 'results-view', { lang, adapters: [adapter], viewport: WIDE });
      const outer = await box(header(page, adapter));
      expect(outer.height).toBe(40);
      expect((await box(header(page, adapter).locator('.hw-results-title')))[start]).toBe(outer[start]);
      expect((await box(header(page, adapter).locator('.hw-results-controls')))[end]).toBe(outer[end]);
      const lines = await baselines(page, adapter, '.hw-results-title', '.hw-results-status', '.hw-results-control label');
      expect(Math.max(...lines) - Math.min(...lines), 'one line of text').toBeLessThanOrEqual(1);
      expect(await clipped(page, adapter)).toEqual([]);

      await page.setViewportSize(NARROW);
      expect(await clipped(page, adapter)).toEqual([]);
      const narrow = await box(header(page, adapter)), controls = await box(header(page, adapter).locator('.hw-results-controls'));
      expect(controls.top).toBeGreaterThan((await box(status(page, adapter))).bottom);
      const first = await box(select(page, adapter, 0)), second = await box(select(page, adapter, 1));
      expect(Math.abs(first[start] - second[start]), 'the selects start at one line').toBeLessThan(1);
      for (const index of [0, 1]) {
        const { left, right } = await box(select(page, adapter, index));
        expect(left).toBeGreaterThanOrEqual(narrow.left - 0.5);
        expect(right).toBeLessThanOrEqual(narrow.right + 0.5);
      }
    });

    test(`RESULTS-VIEW-02 ${adapter}: text of twice the size is neither cut off nor beside the page (${lang})`, async ({ page }) => {
      for (const state of STATES) {
        await openCase(page, state, { lang, adapters: [adapter], viewport: WIDE });
        await doubleTextSize(page);
        expect(await clipped(page, adapter), `${state} at 1280 px`).toEqual([]);
        await page.setViewportSize({ width: 640, height: 900 });
        expect(await clipped(page, adapter), `${state} at 640 px`).toEqual([]);
      }
    });
  }

  test(`RESULTS-VIEW-03 ${adapter}: the controls stay where they are when the status text changes`, async ({ page }) => {
    await openCase(page, 'results-view', { adapters: [adapter], viewport: WIDE });
    const place = async () => { const { left, top } = await box(select(page, adapter, 0)); return { left, top, height: (await box(header(page, adapter))).height }; };
    for (let width = 1280; width >= 500; width -= 60) {
      await page.setViewportSize({ width, height: 900 });
      const before = await place();
      await status(page, adapter).evaluate((node) => { (node as HTMLElement & { ready: string }).ready = node.textContent!; node.firstChild!.nodeValue = 'Loading the requests'; });
      expect(await place(), `${width} px`).toEqual(before);
      await status(page, adapter).evaluate((node) => { node.firstChild!.nodeValue = (node as HTMLElement & { ready: string }).ready; });
    }
  });

  test(`RESULTS-VIEW-04 ${adapter}: the keyboard changes the selects, which keep focus and pass a disabled option`, async ({ page }) => {
    await openCase(page, 'results-view', { adapters: [adapter], viewport: WIDE });
    expect(await tabOrder(page)).toEqual(['sort', 'page size', 'toolbar', 'page previous', 'page 1', 'page 2', 'page 3', 'page next']);
    await select(page, adapter, 0).focus();
    for (let press = 0; press < 4; press++) await page.keyboard.press('ArrowDown');
    await expect(select(page, adapter, 0)).toHaveValue('number');
    await expectFocus(page, 'sort');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowUp');
    await expect(select(page, adapter, 1)).toHaveValue('5');
    await expectFocus(page, 'page size');
    expect(await reported(page, adapter)).toEqual([{ sort: 'oldest' }, { sort: 'number' }, { pageSize: 5 }]);
  });

  test(`RESULTS-VIEW-05 ${adapter}: a page change moves focus to the heading, which is no tab stop`, async ({ page }) => {
    await openCase(page, 'results-view', { adapters: [adapter], viewport: { width: 1280, height: 400 } });
    await root(page, adapter).locator('[data-hw-page="2"]').focus();
    await page.keyboard.press('Enter');
    await expectFocus(page, 'title');
    const title = header(page, adapter).locator('.hw-results-title');
    await expect(title).toBeInViewport();
    expect(await title.evaluate((node) => { const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(node); return [outlineStyle, outlineWidth, outlineOffset]; })).toEqual(['solid', '2px', '2px']);
    await page.keyboard.press('Tab');
    await expectFocus(page, 'sort');
    expect(await reported(page, adapter)).toEqual([{ page: 2 }]);
  });

  test(`RESULTS-VIEW-06 ${adapter}: the states read as text, with one status and headings in order`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium hands out its accessibility tree.');
    const long = 'Requests submitted to the General Directorate of Construction Licences this year';
    for (const [state, name, words, headings] of [
      ['results-view', 'My requests', '28 requests', ['My requests']],
      ['results-view-loading', long, 'Loading the requests', [long]],
      ['results-view-empty', long, 'No request matches the filters', [long, 'No request matches the filters']],
      ['results-view-error', long, '', [long]],
    ] as const) {
      await openCase(page, state, { adapters: [adapter], viewport: WIDE });
      const tree = await accessibilityTree(page), [region] = findRoles(tree, 'region').filter((node) => node.name === name);
      const text = (node: { role: string; name: string; children: typeof tree }): string => (node.role === 'StaticText' ? node.name : node.children.map(text).join(''));
      expect(region, state).toBeDefined();
      const statuses = findRoles([region!], 'status');
      expect(statuses.map(text), state).toEqual(words ? [words] : ['']);
      expect(findRoles([region!], 'heading').map((node) => node.name), state).toEqual(headings);
      expect(findRoles([region!], 'alert').map(text), state).toEqual(state === 'results-view-error' ? ['The requests could not be loaded. Check your connection and try again.Try again'] : []);
      expect(await root(page, adapter).locator('.hw-results-content').getAttribute('aria-busy')).toBe(state === 'results-view-loading' ? 'true' : null);
    }
  });

  test(`RESULTS-VIEW-07 ${adapter}: a native reset of the form around the list shows and reports the first values`, async ({ page }) => {
    await openCase(page, 'results-view', { adapters: [adapter], viewport: WIDE });
    await section(page, adapter).locator('.fixture-root').evaluate((node) => {
      const form = document.createElement('form'), button = document.createElement('button');
      button.type = 'reset'; button.textContent = 'Reset';
      node.before(form); form.append(node, button);
    });
    await select(page, adapter, 0).selectOption('oldest');
    await select(page, adapter, 1).selectOption('25');
    expect(await page.evaluate(() => [...new FormData(document.querySelector('form')!)]), 'the selects submit nothing').toEqual([]);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(select(page, adapter, 0)).toHaveValue('newest');
    await expect(select(page, adapter, 1)).toHaveValue('10');
    await expect.poll(() => reported(page, adapter)).toEqual([{ sort: 'oldest' }, { pageSize: 25 }, { sort: 'newest' }, { pageSize: 10 }]);
  });

  for (const viewport of [NARROW, WIDE]) test(`RESULTS-VIEW-08 ${adapter}: the parts keep even distances, also beside a taller column (${viewport.width} px)`, async ({ page }) => {
    for (const state of STATES) {
      await openCase(page, state, { adapters: [adapter], viewport });
      const distances = () => root(page, adapter).evaluate((view) => {
        const boxes = [...view.children].map((node) => node.getBoundingClientRect()).filter((rect) => rect.height > 0);
        return boxes.slice(1).map((rect, index) => Math.round(rect.top - boxes[index]!.bottom));
      });
      const before = await distances();
      expect(new Set(before), state).toEqual(new Set([16]));
      // Between the lines of the header too: a status without text takes no line of its own.
      const title = await box(header(page, adapter).locator('.hw-results-title')), controls = await box(header(page, adapter).locator('.hw-results-controls'));
      if (viewport === NARROW && /empty|error/.test(state)) expect(Math.round(controls.top - title.bottom), state).toBe(12);
      // The space a pagination has on its own counts once, and none of it is left below, where the view ends.
      const pages = root(page, adapter).locator('.hw-pagination');
      if (await pages.isVisible()) {
        const buttons = await box(pages), content = await box(root(page, adapter).locator('.hw-results-content'));
        expect([Math.round(buttons.top - content.bottom), Math.round((await box(root(page, adapter))).bottom - buttons.bottom)], state).toEqual([40, 0]);
      }
      await section(page, adapter).locator('.fixture-root').evaluate((node) => { (node as HTMLElement).style.cssText = 'display: grid; grid-template-rows: 1600px'; });
      expect(await distances(), `${state} in a row of 1600 px`).toEqual(before);
    }
  });

  test(`RESULTS-VIEW-13 ${adapter}: a retry with the mouse leads to the heading when its button goes`, async ({ page, context }) => {
    await openCase(page, 'request-list', { adapters: [adapter], viewport: WIDE });
    await context.setOffline(true);
    await select(page, adapter, 0).selectOption('oldest');
    const retry = root(page, adapter).locator('.hw-alert button');
    await expect(retry).toBeVisible();
    await page.evaluate(() => { document.body.dataset.hold = ''; });
    await context.setOffline(false);
    await retry.click();
    await expect(root(page, adapter)).toHaveAttribute('data-status', 'loading');
    await expectFocus(page, 'title');
  });

  test(`RESULTS-VIEW-10 ${adapter}: the text of the status is in view while no empty message shows`, async ({ page }) => {
    await openCase(page, 'results-view-empty', { adapters: [adapter], viewport: WIDE });
    const width = async () => (await box(status(page, adapter))).width, text = 'No request matches the filters';
    await expect(status(page, adapter)).toHaveText(text);
    expect(await width(), 'the message says the same').toBe(1);
    // As when a region of the application takes its place and renders nothing.
    await root(page, adapter).locator('.hw-empty').evaluate((message) => { message.remove(); });
    expect(await width()).toBeGreaterThan(100);
    expect(await clipped(page, adapter)).toEqual([]);
  });
}

/** Collects what the status of the view says from now on, and holds the answers of the application back. */
const watchStatus = (page: Page, adapter: Adapter) => status(page, adapter).evaluate((node) => {
  document.body.dataset.hold = '';
  const said: string[] = (node as HTMLElement & { said?: string[] }).said = [];
  new MutationObserver(() => said.push(node.textContent!)).observe(node, { characterData: true, childList: true, subtree: true });
});
const said = (page: Page, adapter: Adapter) => status(page, adapter).evaluate((node) => (node as HTMLElement & { said: string[] }).said);
const answer = (page: Page) => page.evaluate(() => { delete document.body.dataset.hold; });
const ring = (page: Page, adapter: Adapter) => root(page, adapter).locator('.hw-results-more button').evaluate((button) => { const { content, borderTopWidth, inlineSize } = getComputedStyle(button, '::after'); return content === 'none' ? null : [borderTopWidth, inlineSize]; });

for (const adapter of ADAPTERS) {
  test(`RESULTS-VIEW-11 ${adapter}: the button that loads more keeps the focus while it is busy, then the first new result has it`, async ({ page }) => {
    await openCase(page, 'results-view-more', { adapters: [adapter], viewport: { width: 1280, height: 500 } });
    const button = root(page, adapter).locator('.hw-results-more button'), links = root(page, adapter).locator('.hw-results-content a');
    await watchStatus(page, adapter);
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-busy', 'true');
    expect(await ring(page, adapter)).toEqual(['2px', '20px']);
    await expect(button).toHaveCSS('cursor', 'progress');
    await page.keyboard.press('Enter');
    await expectFocus(page, 'more');
    expect(await reported(page, adapter)).toEqual([{ loadMore: true }]);
    await answer(page);
    await expect(links).toHaveCount(18);
    await expectFocus(page, 'link 9');
    await expect(links.nth(8)).toBeInViewport();
    expect(await said(page, adapter), 'read once').toEqual(['18 of 28 requests']);
    await expect(button).not.toHaveAttribute('aria-busy');
    expect(await ring(page, adapter)).toBeNull();
  });

  test(`RESULTS-VIEW-12 ${adapter}: after a click the page stays where it is, and the last batch takes the button away`, async ({ page }) => {
    await openCase(page, 'results-view-more', { adapters: [adapter], viewport: { width: 1280, height: 500 } });
    const button = root(page, adapter).locator('.hw-results-more button'), links = root(page, adapter).locator('.hw-results-content a');
    await button.click();
    await expect(links).toHaveCount(18);
    await expectFocus(page, 'link 9');
    // The reader has scrolled up to read while the answer is on its way.
    await page.evaluate(() => { document.body.dataset.hold = ''; });
    await button.click();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await answer(page);
    await expect(links).toHaveCount(28);
    await expect(button).toBeHidden();
    await expectFocus(page, 'link 19');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.keyboard.press('Tab');
    await expectFocus(page, 'link 20');
  });
}

test('RESULTS-VIEW-09: apart from the fields the four adapters render the same elements and attributes', async ({ page }) => {
  for (const state of STATES) {
    await openCase(page, state);
    const own = async (adapter: Adapter) => (await markup(page, adapter)).filter((line) => !/^\s*(input|select)\./.test(line));
    const reference = await own('vanilla');
    for (const adapter of ADAPTERS) expect.soft(await own(adapter), `${state} ${adapter}`).toEqual(reference);
  }
});
