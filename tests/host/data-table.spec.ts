import { expect, test, type Locator, type Page } from '@playwright/test';
import { NARROW, reported } from './request-parts';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

const WIDE = { width: 900, height: 900 };
const root = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-data-table').first();
const area = (page: Page, adapter: Adapter) => root(page, adapter).locator('.hw-table-wrap');
const order = (page: Page, adapter: Adapter) => area(page, adapter).locator('tbody th[scope="row"]').evaluateAll((cells) => cells.map((cell) => /REQ-\d+/.exec(cell.textContent!)![0]));
const scrollTo = (locator: Locator, inline: number, block: number) => locator.evaluate((node, [x, y]) => { node.scrollLeft = (getComputedStyle(node).direction === 'rtl' ? -1 : 1) * x!; node.scrollTop = y!; }, [inline, block]);

for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) {
    const [start, end] = lang === 'ar' ? ['right', 'left'] as const : ['left', 'right'] as const;

    test(`DATA-TABLE-01 ${adapter}: the header, the totals, the first and the last column stay in view (${lang})`, async ({ page }) => {
      await openCase(page, 'data-table', { lang, adapters: [adapter], viewport: WIDE });
      const wrap = area(page, adapter), outer = await box(wrap), at = (selector: string) => box(wrap.locator(selector));
      await scrollTo(wrap, 90, 300);
      expect((await at('thead th:nth-child(4)')).top).toBe(outer.top + 1); expect((await at('tfoot td:nth-child(4)')).bottom).toBe(outer.bottom - 1);
      const row = 'tbody tr[data-selected] + tr + tr', sign = lang === 'ar' ? -1 : 1, edge = outer[start] + sign;
      // The button for the details, the box and the first column stand beside each other, each of the two 48 px wide.
      expect((await at(`${row} > .hw-table-expand`))[start]).toBe(edge); expect((await at(`${row} > .hw-table-select`))[start]).toBe(edge + sign * 48); expect((await at(`${row} > th`))[start]).toBe(edge + sign * 96);
      expect((await at(`${row} > td:last-child`))[end]).toBe(outer[end] - sign);
      expect(sign * (await at(`${row} > td:nth-child(4)`))[start]).toBeLessThan(sign * (edge + sign * (96 + 128)));
    });

    test(`DATA-TABLE-02 ${adapter}: no control with the focus lies beneath what stays in view (${lang})`, async ({ page }) => {
      await openCase(page, 'data-table', { lang, adapters: [adapter], viewport: { width: 700, height: 900 } });
      const wrap = area(page, adapter), total = await wrap.locator('tbody :is(button, input)').count(), hidden: string[] = [];
      await wrap.locator('thead [data-hw-sort="fee"]').focus();
      const look = () => page.evaluate(async () => {
        // Safari scrolls to the control with the next picture.
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const node = document.activeElement as HTMLElement, { left, top, width, height } = node.getBoundingClientRect(), cell = node.closest('td, th');
        // The four corners and the middle, a little inside the control.
        const points = [[left + 3, top + 3], [left + width - 3, top + 3], [left + 3, top + height - 3], [left + width - 3, top + height - 3], [left + width / 2, top + height / 2]];
        return { inBody: !!node.closest('tbody'), name: node.getAttribute('aria-label') ?? node.getAttribute('aria-labelledby'), seen: points.every(([x, y]) => cell?.contains(document.elementFromPoint(x!, y!))) };
      });
      for (const key of ['Tab', 'Shift+Tab']) for (let step = 0; step < total + (key === 'Tab' ? 1 : 0); step++) {
        await page.keyboard.press(key);
        const { inBody, name, seen } = await look();
        if (inBody && !seen) hidden.push(`${key}: ${name}`);
      }
      expect(hidden).toEqual([]);
    });
  }

  test(`DATA-TABLE-03 ${adapter}: in a low window and on paper nothing stays in view, and the rows have their room`, async ({ page }) => {
    await openCase(page, 'data-table', { adapters: [adapter], viewport: { width: 900, height: 440 } });
    const wrap = area(page, adapter), free = async () => { const { height } = await box(wrap); return { whole: await wrap.evaluate((node) => node.scrollHeight - node.clientHeight), tall: height > 500 }; };
    expect(await free()).toEqual({ whole: 0, tall: true });
    await page.evaluate((top) => { document.documentElement.scrollTop = top; }, (await box(wrap)).top + 300);
    expect((await box(wrap.locator('thead th').first())).top).toBeLessThan(0);
    await page.setViewportSize(WIDE);
    expect(await free()).not.toEqual({ whole: 0, tall: true });
    await page.emulateMedia({ media: 'print' });
    expect(await free()).toEqual({ whole: 0, tall: true });
  });

  test(`DATA-TABLE-04 ${adapter}: below 30rem of the table the columns scroll with the others`, async ({ page }) => {
    await openCase(page, 'data-table', { adapters: [adapter], viewport: NARROW });
    const wrap = area(page, adapter), first = wrap.locator('tbody tr').first().locator('> th'), before = (await box(first)).left;
    await scrollTo(wrap, 120, 0);
    expect(Math.round(before - (await box(first)).left)).toBe(120);
    expect((await box(wrap.locator('tbody tr').first().locator('> td').last())).left).toBeGreaterThan(NARROW.width);
  });

  test(`DATA-TABLE-05 ${adapter}: the heading sorts, the open details move with their row, and the focus stays`, async ({ page }) => {
    await openCase(page, 'data-table', { adapters: [adapter], viewport: WIDE });
    const button = area(page, adapter).locator('[data-hw-sort="fee"]');
    await button.focus(); await page.keyboard.press('Enter');
    await expect.poll(() => order(page, adapter)).toEqual(['REQ-1022', 'REQ-1050', 'REQ-1015', 'REQ-1043', 'REQ-1029', 'REQ-1001', 'REQ-1036', 'REQ-1008']);
    await expect(button).toBeFocused(); await expect(area(page, adapter).locator('th[aria-sort="ascending"]')).toHaveCount(1);
    // The value without a fee stands last in both directions.
    await page.keyboard.press('Enter');
    await expect.poll(() => order(page, adapter)).toEqual(['REQ-1036', 'REQ-1001', 'REQ-1029', 'REQ-1043', 'REQ-1015', 'REQ-1050', 'REQ-1022', 'REQ-1008']);
    const open = area(page, adapter).locator('.hw-table-details').filter({ visible: true });
    await expect(open).toHaveCount(1); expect(await open.evaluate((row) => row.previousElementSibling!.querySelector('th')!.textContent)).toContain('REQ-1001');
    expect(await reported(page, adapter)).toEqual([{ sort: { sortKey: 'fee', sortDirection: 'ascending' } }, { sort: { sortKey: 'fee', sortDirection: 'descending' } }]);
  });

  test(`DATA-TABLE-06 ${adapter}: a press anywhere in the first cell chooses the row, and a closed row says why it cannot be chosen`, async ({ page }) => {
    await openCase(page, 'data-table', { adapters: [adapter], viewport: WIDE });
    const wrap = area(page, adapter), cell = wrap.locator('tbody tr').first().locator('.hw-table-select');
    await cell.click({ position: { x: 4, y: 4 } });
    await expect(cell.locator('input')).toBeChecked(); expect(await reported(page, adapter)).toEqual([{ keys: ['REQ-1001', 'REQ-1008', 'REQ-2000'] }]);
    await expect(root(page, adapter).locator('.hw-table-selected')).toHaveText('3 chosen');
    const closed = wrap.getByRole('checkbox', { name: 'Choose request REQ-1015' });
    await closed.focus(); await page.keyboard.press('Space');
    await expect(closed).not.toBeChecked(); await expect(closed).toHaveAccessibleDescription('Closed: it cannot be withdrawn.'); expect(await reported(page, adapter)).toHaveLength(1);
  });

  for (const way of ['the keyboard', 'the pointer'] as const) test(`DATA-TABLE-07 ${adapter}: when the bar for the choice goes with the focus in it, the box for all rows takes it (${way})`, async ({ page }) => {
    await openCase(page, 'data-table', { adapters: [adapter], viewport: WIDE });
    const clear = root(page, adapter).getByRole('button', { name: 'Clear the choice' });
    if (way === 'the pointer') await clear.click(); else { await clear.focus(); await page.keyboard.press('Enter'); }
    await expect(clear).toBeHidden(); await expect(area(page, adapter).getByRole('checkbox', { name: 'Choose all requests' })).toBeFocused();
    expect(await reported(page, adapter)).toEqual([{ keys: [] }]);
  });

  test(`TABLE-STACK-01 ${adapter}: each row is a block of labels and values, and the headings still sort`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'table-stack', { lang, adapters: [adapter], viewport: NARROW });
      const wrap = area(page, adapter), start = lang === 'ar' ? 'right' : 'left', row = wrap.locator('tbody tr[data-selected="true"]');
      expect(await wrap.evaluate((node) => [node.scrollWidth - node.clientWidth, node.scrollHeight - node.clientHeight])).toEqual([0, 0]);
      // Nothing is hidden, so the area is no tab stop once a framework has drawn the first measurement.
      await expect(wrap).not.toHaveAttribute('tabindex');
      const title = await box(row.locator('> th')), value = (column: number) => row.locator(`> td:nth-child(${column})`).evaluate((cell) => {
        const label = cell.querySelector('.hw-table-cell-label')!.getBoundingClientRect(), range = document.createRange();
        range.setStartAfter(cell.querySelector('.hw-table-cell-label')!); range.setEndAfter(cell.lastChild!);
        // A date in Arabic is several pieces in one line.
        const all = [...range.getClientRects()].filter(({ width }) => width > 1), top = Math.min(...all.map((piece) => piece.top)), line = all.filter((piece) => piece.top < top + 8);
        return { label: { left: label.left, right: label.right, top: label.top }, value: { left: Math.min(...line.map(({ left }) => left)), right: Math.max(...line.map(({ right }) => right)), top } };
      });
      // The button and the box stand in the line of the title, before it; the values begin under each other beside their labels.
      const [expand, choose] = [await box(row.locator('.hw-table-expand button')), await box(row.locator('.hw-table-select input'))], sign = lang === 'ar' ? -1 : 1;
      expect(sign * expand[start]).toBeLessThan(sign * choose[start]); expect(sign * choose[start]).toBeLessThan(sign * title[start]);
      for (const part of [expand, choose]) expect(Math.abs((part.top + part.bottom) / 2 - (title.top + title.bottom) / 2)).toBeLessThan(2);
      const lines = [await value(4), await value(5), await value(6), await value(7)];
      expect(new Set(lines.map((line) => Math.round(line.value[start]))).size, JSON.stringify(lines)).toBe(1);
      for (const line of lines) { expect(line.value.top).toBeGreaterThanOrEqual(title.bottom - 1); expect(sign * (line.value[start] - line.label[lang === 'ar' ? 'left' : 'right'])).toBeGreaterThanOrEqual(-0.5); }
    }
    await openCase(page, 'table-stack', { adapters: [adapter], viewport: NARROW });
    const heads = area(page, adapter).locator('thead');
    // A heading without a control is there for screen readers alone; the others can be pressed.
    expect(await heads.locator('th').evaluateAll((cells) => cells.map((cell) => cell.getBoundingClientRect().width > 1))).toEqual([false, true, false, true, false, true, true, false, false]);
    await expect(heads.getByText('Choose all requests')).toBeVisible();
    await heads.getByRole('button', { name: 'Submitted on' }).click();
    await expect.poll(async () => (await order(page, adapter))[0]).toBe('REQ-1001'); await expect(heads.locator('th[aria-sort="descending"]')).toHaveCount(1);
  });

  test(`TABLE-STACK-02 ${adapter}: the width of the table itself decides, not that of the page`, async ({ page }) => {
    await openCase(page, 'table-stack', { adapters: [adapter], viewport: { width: 1200, height: 900 } });
    const wrap = area(page, adapter), shown = () => wrap.locator('tbody tr').first().evaluate((row) => getComputedStyle(row).display);
    expect(await shown()).toBe('table-row');
    await section(page, adapter).evaluate((node) => { node.style.maxInlineSize = '600px'; });
    expect(await shown()).toBe('grid');
    await wrap.evaluate((node) => { node.dataset.stackAt = 'md'; }); await section(page, adapter).evaluate((node) => { node.style.maxInlineSize = '760px'; });
    expect(await shown()).toBe('grid');
    await wrap.evaluate((node) => { delete node.dataset.stackAt; });
    expect(await shown()).toBe('table-row');
  });

  test(`DATA-TABLE-08 ${adapter}: the arrow keys choose one row, and the form holds one key`, async ({ page }) => {
    await openCase(page, 'data-table-choice', { adapters: [adapter], viewport: WIDE });
    const form = section(page, adapter).locator('form'), radios = form.getByRole('radio'), sent = () => form.evaluate((node: HTMLFormElement) => [node.checkValidity(), new FormData(node).getAll('request')]);
    expect(await sent()).toEqual([false, []]);
    await radios.first().focus(); await page.keyboard.press('Space');
    expect(await sent()).toEqual([true, ['REQ-1001']]);
    // The third row cannot be chosen, so the keys pass it.
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
    await expect(radios.nth(3)).toBeFocused(); expect(await sent()).toEqual([true, ['REQ-1022']]);
    expect(await reported(page, adapter)).toEqual([{ keys: ['REQ-1001'] }, { keys: ['REQ-1008'] }, { keys: ['REQ-1022'] }]);
    await form.evaluate((node: HTMLFormElement) => node.reset());
    await expect.poll(sent).toEqual([false, []]);
  });

  test(`DATA-TABLE-09 ${adapter}: a press in a row follows its link, in a new tab with Ctrl or the middle button, and not from a control or while text is marked`, async ({ page, context }) => {
    await openCase(page, 'data-table-choice', { adapters: [adapter], viewport: WIDE });
    const row = area(page, adapter).locator('tbody tr').nth(1), cell = row.locator('td').nth(1), hash = () => page.evaluate(() => location.hash);
    expect(await row.evaluate((node) => [node.getAttribute('role'), node.getAttribute('tabindex'), getComputedStyle(node).cursor])).toEqual([null, null, 'pointer']);
    await row.locator('.hw-table-select').click({ position: { x: 4, y: 4 } });
    expect(await hash()).toBe('');
    await cell.dblclick();
    // The first press of the two leads to the entry, as it does on the link itself.
    expect(await hash()).toBe('#REQ-1008');
    await page.evaluate(() => { history.replaceState(null, '', location.href.split('#')[0]!); getSelection()!.removeAllRanges(); });
    const text = await box(cell);
    await page.mouse.move(text.left + 20, (text.top + text.bottom) / 2); await page.mouse.down(); await page.mouse.move(text.left + 110, (text.top + text.bottom) / 2, { steps: 5 }); await page.mouse.up();
    expect(await page.evaluate(() => getSelection()!.toString().trim().length)).toBeGreaterThan(2); expect(await hash()).toBe('');
    await page.evaluate(() => getSelection()!.removeAllRanges());
    for (const press of [() => cell.click({ modifiers: ['ControlOrMeta'] }), () => cell.click({ button: 'middle' })]) {
      const [opened] = await Promise.all([context.waitForEvent('page'), press()]);
      expect(new URL(opened.url() === 'about:blank' ? await opened.waitForURL(/#/).then(() => opened.url()) : opened.url()).hash).toBe('#REQ-1008');
      await opened.close(); expect(await hash()).toBe('');
    }
  });
}
