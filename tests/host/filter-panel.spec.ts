import { expect, test, type Locator, type Page } from '@playwright/test';
import { markup, qualityCases } from './quality';
import { accessibilityTree, clipped, doubleTextSize, expectFocus, findRoles, focusedPart, inChromium, NARROW, reported, tabOrder, WIDE } from './request-parts';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

const toggle = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-filter-panel-toggle');
const panel = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-filter-panel');
const content = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-filter-panel-content');
const groups = (page: Page, adapter: Adapter) => section(page, adapter).locator('details.hw-filter-group');
const number = (page: Page, adapter: Adapter) => section(page, adapter).locator('input[name="number"]');
const chips = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-chip > button');
const isOpen = (group: Locator) => group.evaluate((node) => (node as HTMLDetailsElement).open);

/** Reads the text of the browser's own validation message, which is not part of the document. */
const validationMessage = async (page: Page) => findRoles(await accessibilityTree(page), 'alert').map((node) => node.name);

/** Opens or closes the panel. Angular renders after the click has been handled, and until then a control in it takes no focus. */
const openPanel = async (page: Page, adapter: Adapter) => { await toggle(page, adapter).click(); await expect(content(page, adapter)).toBeVisible(); };
const closePanel = async (page: Page, adapter: Adapter) => { await toggle(page, adapter).click(); await expect(content(page, adapter)).toBeHidden(); };
// Below 48rem the content is reached through the toggle.
const show = async (page: Page, adapter: Adapter) => { if (await toggle(page, adapter).isVisible()) await openPanel(page, adapter); };
// The existing Angular fields set checked and value as properties and write their size, their variant and autocomplete="off"
// on the control. FILTER-PANEL-14 compares every other element with nothing left out.
qualityCases('filter-panel', { prepare: show, ignoreAttributes: ['checked', 'value', 'autocomplete', 'data-size', 'data-variant'] });

const PANEL = ['group 1', 'review', 'documents', 'approved', 'group 2', 'number', 'region', 'group 3', 'apply', 'clear'];
const CHIPS = ['chip 1', 'chip 2', 'chip 3'];

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) {
    test(`FILTER-PANEL-01 ${adapter}: below 48rem the keyboard opens and closes the panel, and a closed panel is one tab stop (${lang})`, async ({ page }) => {
      await openCase(page, 'filter-panel', { lang, adapters: [adapter], viewport: NARROW });
      expect(await tabOrder(page), 'closed').toEqual(['toggle', ...CHIPS]);
      await expect(content(page, adapter)).toBeHidden();
      await toggle(page, adapter).focus();
      for (const [key, open] of [['Enter', true], ['Space', false], ['Enter', true]] as const) {
        await page.keyboard.press(key);
        await expect(toggle(page, adapter)).toHaveAttribute('aria-expanded', String(open));
        await expect(content(page, adapter)).toBeVisible({ visible: open });
        await expectFocus(page, 'toggle');
      }
      // Escape belongs to the page: the panel is no dialog.
      await page.keyboard.press('Escape');
      await expect(content(page, adapter)).toBeVisible();
      expect(await tabOrder(page), 'open').toEqual(['toggle', ...PANEL, ...CHIPS]);
      expect(await toggle(page, adapter).getAttribute('aria-controls')).toBe(await content(page, adapter).getAttribute('id'));
      expect(await reported(page, adapter)).toEqual([{ open: true }, { open: false }, { open: true }]);
    });

    test(`FILTER-PANEL-02 ${adapter}: from 48rem the content of a closed panel shows and the toggle does not (${lang})`, async ({ page }) => {
      await openCase(page, 'filter-panel', { lang, adapters: [adapter], viewport: { width: 768, height: 900 } });
      await expect(panel(page, adapter)).toHaveAttribute('data-open', 'false');
      await expect(toggle(page, adapter)).toBeHidden();
      expect(await tabOrder(page)).toEqual([...PANEL, ...CHIPS]);
      await page.setViewportSize({ width: 767, height: 900 });
      await expect(toggle(page, adapter)).toBeVisible();
      await expect(content(page, adapter)).toBeHidden();
    });

    test(`FILTER-PANEL-03 ${adapter}: removing filters with the keyboard moves focus from chip to chip, then to the panel (${lang})`, async ({ page }) => {
      await openCase(page, 'filter-panel', { lang, adapters: [adapter], viewport: NARROW });
      const remove = async (key: string, left: number) => { await page.keyboard.press(key); await expect(chips(page, adapter)).toHaveCount(left); };
      await chips(page, adapter).nth(1).focus();
      await remove('Enter', 2);
      await expectFocus(page, 'chip 2', 'the next chip');
      await remove('Space', 1);
      await expectFocus(page, 'chip 1', 'the previous chip');
      await remove('Enter', 0);
      await expectFocus(page, 'toggle', 'the toggle of a closed panel');
      expect(await reported(page, adapter)).toEqual([{ remove: 'approved' }, { remove: 'entity' }, { remove: 'review' }]);
      await expect(section(page, adapter).locator('.hw-applied-filters')).toBeHidden();
      await expect(section(page, adapter).locator('.hw-filter-panel-count')).toBeHidden();
      if (inChromium(page)) expect(findRoles(await accessibilityTree(page), 'group').map((node) => node.name), 'no empty group is left').toEqual([]);

      await openCase(page, 'filter-panel', { lang, adapters: [adapter], viewport: WIDE });
      await chips(page, adapter).nth(0).focus();
      for (const left of [2, 1, 0]) await remove('Enter', left);
      await expectFocus(page, 'review', 'the first control beside the list');
    });

    test(`FILTER-PANEL-04 ${adapter}: the parts keep to their edges at 320 and 1280 px (${lang})`, async ({ page }) => {
      const start = lang === 'ar' ? 'right' : 'left', end = lang === 'ar' ? 'left' : 'right';
      for (const viewport of [NARROW, WIDE]) {
        await openCase(page, 'filter-panel', { lang, adapters: [adapter], viewport });
        await show(page, adapter);
        const form = await box(panel(page, adapter)), first = await box(groups(page, adapter).nth(0).locator('summary'));
        expect(form.width).toBe(288);
        if (viewport === NARROW) {
          const button = await box(toggle(page, adapter));
          expect(button[start]).toBe(form[start]);
          expect(button.height).toBe(44);
        } else expect(first.top, 'no space above the first group').toBe(form.top);
        // The arrow stands at the end of the row and points up while the group is open.
        expect(first[end]).toBe(form[end]);
        const arrow = (index: number) => groups(page, adapter).nth(index).locator('summary').evaluate((node) => { const { rotate, inlineSize } = getComputedStyle(node, '::after'); return `${rotate} ${inlineSize}`; });
        expect([await arrow(0), await arrow(2)]).toEqual(['180deg 20px', 'none 20px']);
        // The title of a group stands above the labels of the fields in it.
        const [title, label] = await groups(page, adapter).nth(1).evaluate((node) => ['summary', '.hw-label'].map((name) => { const { fontSize, fontWeight } = getComputedStyle(node.querySelector(name)!); return [parseFloat(fontSize), Number(fontWeight)]; }));
        expect(title![0]).toBeGreaterThan(label![0]!);
        expect(title![1]).toBeGreaterThanOrEqual(label![1]!);
        // A closed group has the same space above and below its text.
        const [above, below] = await groups(page, adapter).nth(2).evaluate((node) => {
          const row = node.querySelector('summary')!, range = document.createRange();
          range.selectNodeContents(row);
          const text = range.getBoundingClientRect(), before = row.closest('.hw-filter-panel-content')!.querySelectorAll('.hw-filter-group')[1]!.getBoundingClientRect();
          return [text.top - before.bottom, node.getBoundingClientRect().bottom - 1 - text.bottom];
        });
        expect(Math.abs(above! - below!)).toBeLessThanOrEqual(1);
        const list = await box(section(page, adapter).locator('.hw-applied-filters'));
        for (const chip of await section(page, adapter).locator('.hw-chip').all()) {
          const { left, right } = await box(chip);
          expect(left).toBeGreaterThanOrEqual(list.left - 0.5);
          expect(right).toBeLessThanOrEqual(list.right + 0.5);
        }
        expect(await clipped(page, adapter)).toEqual([]);
      }
    });

    test(`FILTER-PANEL-05 ${adapter}: text of twice the size is neither cut off nor beside the page (${lang})`, async ({ page }) => {
      await openCase(page, 'filter-panel', { lang, adapters: [adapter], viewport: NARROW });
      await openPanel(page, adapter);
      await doubleTextSize(page);
      // 640 px at 200 % are the 320 px of a zoomed page.
      for (const width of [1280, 640]) {
        await page.setViewportSize({ width, height: 900 });
        // 48rem are 1536 px now, so the panel has its toggle at both widths.
        if (inChromium(page)) await expect(toggle(page, adapter)).toBeVisible();
        await expect(content(page, adapter)).toBeVisible();
        expect(await clipped(page, adapter), `${width} px`).toEqual([]);
      }
    });
  }

  test(`FILTER-PANEL-06 ${adapter}: the state outlives a resize, and a control with focus stays in the page`, async ({ page }) => {
    await openCase(page, 'filter-panel', { adapters: [adapter], viewport: NARROW });
    await openPanel(page, adapter);
    await page.setViewportSize(WIDE);
    await expect(toggle(page, adapter)).toBeHidden();
    await page.setViewportSize(NARROW);
    await expect(content(page, adapter), 'still open').toBeVisible();
    await closePanel(page, adapter);
    // The toggle has focus and leaves the page: the next tab stop is the first one of the panel.
    await page.setViewportSize(WIDE);
    await page.keyboard.press('Tab');
    await expectFocus(page, 'group 1');
    expect(await reported(page, adapter)).toEqual([{ open: true }, { open: false }]);

    // A reader who types in the closed panel of a wide window zooms in, and goes on typing.
    await number(page, adapter).fill('REQ-10');
    await page.setViewportSize({ width: 640, height: 450 });
    await expect(toggle(page, adapter)).toHaveAttribute('aria-expanded', 'true');
    await expect(panel(page, adapter)).toHaveAttribute('data-open', 'true');
    await expect(number(page, adapter)).toBeFocused();
    await page.keyboard.type('08');
    await expect(number(page, adapter)).toHaveValue('REQ-1008');
    expect(await reported(page, adapter)).toEqual([{ open: true }, { open: false }, { open: true }]);

    // Without focus in it the panel closes, as its state says.
    await closePanel(page, adapter);
    await page.setViewportSize(WIDE);
    await chips(page, adapter).nth(0).focus();
    await page.setViewportSize(NARROW);
    await expect(content(page, adapter)).toBeHidden();
    await expectFocus(page, 'chip 1');
  });

  test(`FILTER-PANEL-06 ${adapter}: the control gets its focus back when the browser drops it before the narrower width is reported`, async ({ page }) => {
    // Chrome does so now and then, once anything has read a style in between. Here the report is late every time. The other
    // engines may keep the focus until the report, and then the panel opens around the control.
    await page.addInitScript(() => {
      const Native = window.ResizeObserver;
      window.ResizeObserver = class extends Native { constructor(callback: ResizeObserverCallback) { super((entries, observer) => { setTimeout(() => callback(entries, observer), 100); }); } };
      document.addEventListener('focusout', event => { if (document.body) document.body.dataset.dropped = (event.target as HTMLInputElement).name; });
    });
    await openCase(page, 'filter-panel', { adapters: [adapter], viewport: WIDE });
    await number(page, adapter).fill('REQ-10');
    await page.setViewportSize({ width: 640, height: 450 });
    await expect(toggle(page, adapter)).toHaveAttribute('aria-expanded', 'true');
    if (inChromium(page)) await expect(page.locator('body'), 'the browser dropped the focus').toHaveAttribute('data-dropped', 'number');
    await expect(number(page, adapter)).toBeFocused();
    await page.keyboard.type('08');
    await expect(number(page, adapter)).toHaveValue('REQ-1008');
    expect(await reported(page, adapter)).toEqual([{ open: true }]);
  });

  for (const how of ['a click', 'Enter on the button', 'Enter in the field'] as const) {
    test(`FILTER-PANEL-07 ${adapter}: applying with ${how} hands over the data, and closes the panel with focus on the toggle below 48rem`, async ({ page, browserName }) => {
      const data = [['status', 'review'], ['status', 'approved'], ['number', 'REQ-9999'], ['region', '']];
      const submit = async () => {
        const button = section(page, adapter).locator('.hw-filter-panel [type="submit"]');
        if (how === 'a click') { await button.click(); return; }
        await (how === 'Enter in the field' ? number(page, adapter) : button).focus();
        await page.keyboard.press('Enter');
      };
      await openCase(page, 'filter-panel', { adapters: [adapter], viewport: NARROW });
      await openPanel(page, adapter);
      await submit();
      await expectFocus(page, 'toggle');
      await expect(toggle(page, adapter)).toBeInViewport();
      await expect(content(page, adapter)).toBeHidden();
      expect(await reported(page, adapter)).toEqual([{ open: true }, { open: false }, { apply: data }]);

      await openCase(page, 'filter-panel', { adapters: [adapter], viewport: WIDE });
      await submit();
      // Safari leaves the focus where it was when a button is clicked, WebKit on Linux moves it to the button.
      const focus = how === 'Enter in the field' ? ['number'] : how === 'a click' && browserName === 'webkit' ? ['body', 'apply'] : ['apply'];
      await expect.poll(async () => focus.includes(await focusedPart(page))).toBe(true);
      expect(await reported(page, adapter)).toEqual([{ apply: data }]);
      expect(new URL(page.url()).searchParams.get('case'), 'no native submission').toBe('filter-panel');
    });
  }

  for (const how of ['a script', 'the button'] as const) {
    test(`FILTER-PANEL-08 ${adapter}: submitting with ${how} shows, focuses and explains an invalid control in a closed panel and a closed group`, async ({ page }) => {
      await openCase(page, 'filter-panel', { adapters: [adapter], viewport: NARROW });
      await openPanel(page, adapter);
      await number(page, adapter).fill('42');
      await groups(page, adapter).nth(1).locator('summary').click();
      expect(await isOpen(groups(page, adapter).nth(1))).toBe(false);
      if (how === 'a script') {
        await closePanel(page, adapter);
        await page.evaluate(() => { (document.activeElement as HTMLElement).blur(); document.querySelector<HTMLFormElement>('.hw-filter-panel')!.requestSubmit(); });
      } else await section(page, adapter).locator('.hw-filter-panel [type="submit"]').click();
      await expect(number(page, adapter)).toBeFocused();
      await expect(number(page, adapter)).toBeInViewport();
      expect(await isOpen(groups(page, adapter).nth(1))).toBe(true);
      await expect(toggle(page, adapter)).toHaveAttribute('aria-expanded', 'true');
      if (inChromium(page)) await expect.poll(() => validationMessage(page)).toEqual([await number(page, adapter).evaluate((node) => (node as HTMLInputElement).validationMessage)]);
      expect(JSON.stringify(await reported(page, adapter))).not.toContain('apply');
      await number(page, adapter).fill('REQ-1008');
      await page.keyboard.press('Enter');
      await expectFocus(page, 'toggle');
      expect(JSON.stringify(await reported(page, adapter))).toContain('REQ-1008');
    });
  }

  test(`FILTER-PANEL-08 ${adapter}: with several invalid controls the first one gets the focus, and all of them can be reached`, async ({ page }) => {
    await openCase(page, 'filter-panel', { adapters: [adapter], viewport: NARROW });
    await openPanel(page, adapter);
    await number(page, adapter).fill('42');
    for (const index of [0, 1]) await groups(page, adapter).nth(index).locator('summary').click();
    await closePanel(page, adapter);
    await page.evaluate(() => {
      document.querySelector<HTMLInputElement>('[value="documents"]')!.setCustomValidity('Choose another status.');
      document.querySelector<HTMLFormElement>('.hw-filter-panel')!.requestSubmit();
    });
    await expectFocus(page, 'documents');
    expect(await Promise.all([0, 1, 2].map((index) => isOpen(groups(page, adapter).nth(index))))).toEqual([true, true, false]);
  });

  test(`FILTER-PANEL-09 ${adapter}: clearing leaves the controls to the application and focus on the button`, async ({ page }) => {
    await openCase(page, 'filter-panel', { adapters: [adapter], viewport: NARROW });
    await openPanel(page, adapter);
    const clear = section(page, adapter).locator('.hw-filter-panel-actions [type="button"]');
    await clear.focus();
    await page.keyboard.press('Enter');
    await expectFocus(page, 'clear');
    await expect(chips(page, adapter)).toHaveCount(0);
    await expect(content(page, adapter)).toBeVisible();
    await expect(number(page, adapter)).toHaveValue('REQ-9999');
    expect(await reported(page, adapter)).toEqual([{ open: true }, { clear: true }]);
  });

  test(`FILTER-PANEL-10 ${adapter}: a group names the controls in it, and Tab passes a closed one`, async ({ page }) => {
    await openCase(page, 'filter-panel', { adapters: [adapter], viewport: WIDE });
    const named = inChromium(page) ? findRoles(await accessibilityTree(page), 'group').filter((node) => findRoles(node.children, 'DisclosureTriangle').length) : [];
    if (inChromium(page)) expect(named.map((node) => [node.name, ...findRoles(node.children, 'checkbox', 'textbox', 'combobox').map((control) => control.name)])).toEqual([
      ['Status', 'Under review', 'Awaiting documents', 'Approved', 'Rejected'],
      ['Request details', 'Request number', 'Region'],
      ['Entities that take part in the review and approval of the request'],
    ]);
    const status = groups(page, adapter).nth(0);
    await status.locator('summary').focus();
    for (const [key, open] of [['Enter', false], ['Space', true], ['Space', false]] as const) {
      await page.keyboard.press(key);
      await expect.poll(() => isOpen(status), key).toBe(open);
      await expectFocus(page, 'group 1');
    }
    await page.keyboard.press('Tab');
    await expectFocus(page, 'group 2');
    // The controls of a closed group are still submitted.
    await number(page, adapter).focus();
    await page.keyboard.press('Enter');
    expect(await reported(page, adapter)).toEqual([{ apply: [['status', 'review'], ['status', 'approved'], ['number', 'REQ-9999'], ['region', '']] }]);
  });

  test(`FILTER-PANEL-11 ${adapter}: beside a taller column the rows of the panel keep their height`, async ({ page }) => {
    await openCase(page, 'filter-panel', { adapters: [adapter], viewport: WIDE });
    const measure = () => section(page, adapter).evaluate((node) => [...node.querySelectorAll('.hw-filter-group, .hw-filter-panel-actions > button')].map((part) => { const { top, height } = part.getBoundingClientRect(); return [top, height]; }));
    const before = await measure();
    await section(page, adapter).evaluate((node) => { (node.querySelector('.hw-applied-filters')!.closest('.hw-sidebar > *') as HTMLElement).style.blockSize = '1400px'; });
    expect((await box(section(page, adapter).locator('.hw-sidebar'))).height).toBe(1400);
    expect(await measure()).toEqual(before);
  });

  test(`FILTER-PANEL-12 ${adapter}: without handlers the browser submits and resets the form`, async ({ page }) => {
    await openCase(page, 'filter-panel-native', { adapters: [adapter], viewport: NARROW });
    await openPanel(page, adapter);
    const search = section(page, adapter).locator('input[name="q"]'), status = section(page, adapter).locator('input[name="status"]');
    await search.fill('address');
    await groups(page, adapter).nth(1).locator('summary').click();
    await status.uncheck();
    const values = () => panel(page, adapter).evaluate((form) => new URLSearchParams([...new FormData(form as HTMLFormElement)] as [string, string][]).toString());
    const sorted = (query: string) => [...new URLSearchParams(query)].map(([name, value]) => `${name}=${value}`).sort();
    expect(sorted(await values())).toEqual(['days=20', 'days=5', 'from=2026-01-01', 'q=address', 'to=']);
    const reset = section(page, adapter).locator('[type="reset"]');
    expect((await box(reset)).width, 'a button among the controls keeps its width').toBeLessThan((await box(content(page, adapter))).width / 2);
    await reset.click();
    const defaults = ['days=20', 'days=5', 'from=2026-01-01', 'q=licence', 'status=approved', 'to='];
    await expect.poll(async () => sorted(await values())).toEqual(defaults);
    await expect(search).toHaveValue('licence');
    await expect(content(page, adapter), 'a reset leaves the panel as it is').toBeVisible();

    let requested = '';
    await page.route('**/requests*', (route) => { requested = route.request().url(); return route.fulfill({ contentType: 'text/html', body: '<title>Results</title>' }); });
    await section(page, adapter).locator('.hw-filter-panel [type="submit"]').click();
    await page.waitForURL('**/requests?*');
    expect(new URL(requested).pathname).toBe('/requests');
    expect(sorted(new URL(requested).search)).toEqual(defaults);
  });

  test(`FILTER-PANEL-15 ${adapter}: a closed group that the browser opens for a link to a control in it closes with one press`, async ({ page }) => {
    await openCase(page, 'filter-panel', { adapters: [adapter], viewport: WIDE });
    const group = groups(page, adapter).nth(2);
    expect(await isOpen(group)).toBe(false);
    await group.locator('input').evaluate((control) => { location.hash = `#${encodeURIComponent(control.id)}`; });
    await expect.poll(() => isOpen(group)).toBe(true);
    await expect(group.locator('input')).toBeVisible();
    await group.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => isOpen(group)).toBe(false);
    await page.keyboard.press('Enter');
    await expect.poll(() => isOpen(group)).toBe(true);
  });

  test(`FILTER-PANEL-16 ${adapter}: a calendar that is open in the panel stays open, and closes to its button, when the window becomes narrower`, async ({ page }) => {
    await openCase(page, 'filter-panel-native', { adapters: [adapter], viewport: WIDE });
    const button = section(page, adapter).locator('.hw-date-picker button').first(), calendar = page.locator('dialog[open]');
    // With the keyboard: a click gives a button no focus in WebKit.
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(calendar).toBeVisible();
    await page.setViewportSize({ width: 640, height: 700 });
    await expect(toggle(page, adapter)).toHaveAttribute('aria-expanded', 'true');
    await expect(calendar).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(calendar).toHaveCount(0);
    await expect(button).toBeFocused();
  });
}

test('FILTER-PANEL-13 angular: a submit listener on the host runs after apply; one in the capture phase prevents it', async ({ page }) => {
  for (const capture of [false, true]) {
    await openCase(page, 'filter-panel', { adapters: ['angular'], viewport: NARROW });
    await toggle(page, 'angular').click();
    await page.evaluate((early) => document.querySelector('hw-filter-panel')!.addEventListener('submit', (event) => event.preventDefault(), early), capture);
    await section(page, 'angular').locator('.hw-filter-panel [type="submit"]').click();
    expect((await reported(page, 'angular')).map((entry) => Object.keys(entry as object)[0])).toEqual(capture ? ['open'] : ['open', 'open', 'apply']);
    await expect(content(page, 'angular')).toBeVisible({ visible: capture });
  }
});

test('FILTER-PANEL-14: apart from the fields the four adapters render the same elements and attributes', async ({ page }) => {
  await openCase(page, 'filter-panel');
  const own = async (adapter: Adapter) => (await markup(page, adapter)).filter((line) => !/^\s*(input|select)\./.test(line));
  const reference = await own('vanilla');
  expect(reference.filter((line) => line.includes('button.')).length).toBe(3);
  for (const adapter of ADAPTERS) expect.soft(await own(adapter), adapter).toEqual(reference);
});
