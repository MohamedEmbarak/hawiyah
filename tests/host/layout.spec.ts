import { expect, test, type Locator, type Page } from '@playwright/test';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';
import { accessibilityTree, clipped, findRoles, inChromium, NARROW } from './request-parts';
import { qualityCases } from './quality';

const part = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-part="${name}"]`);
const width = (page: Page, value: number, height = 900) => page.setViewportSize({ width: value, height });
/** The width just below each step and the four at which one begins. */
const STEPS = [[639, 'base'], [640, 'sm'], [768, 'md'], [1024, 'lg'], [1280, 'xl']] as const;

/** Column in which an item begins and how many it takes, counted from the start of the line. */
const place = (item: Locator) => item.evaluate((node) => {
  const grid = node.parentElement!, style = getComputedStyle(grid), columns = style.gridTemplateColumns.split(' ').length, gap = parseFloat(style.columnGap);
  const outer = grid.getBoundingClientRect(), own = node.getBoundingClientRect(), track = (outer.width - gap * (columns - 1)) / columns;
  const first = (style.direction === 'rtl' ? outer.right - own.right : own.left - outer.left) / (track + gap) + 1;
  return `${first.toFixed(1)}+${((own.width + gap) / (track + gap)).toFixed(1)} of ${columns}`;
});
const placed = (first: number, span: number, columns: number) => `${first.toFixed(1)}+${span.toFixed(1)} of ${columns}`;

/** The line that each child of a layout shows before it: "-", or its direction and its distance from the child. */
const lines = (layout: Locator) => layout.evaluate((node) => [...node.children].map((child) => {
  const own = getComputedStyle(child), line = getComputedStyle(child, '::before');
  if (own.display === 'none') return 'hidden';
  if (line.content === 'none' || line.content === 'normal') return '-';
  const row = parseFloat(line.borderInlineStartWidth) > 0, size = child.getBoundingClientRect();
  // The line is as long as the child it stands before, and one pixel wide.
  const fits = row ? Math.abs(parseFloat(line.blockSize) - size.height) < 1 : Math.abs(parseFloat(line.inlineSize) - size.width) < 1;
  return `${row ? 'row' : 'column'} ${parseFloat(row ? line.insetInlineStart : line.insetBlockStart)}${fits ? '' : ' of another length'}`;
}));

for (const lang of ['en', 'ar'] as const) {
  test(`layout: each value counts from its step on, and a layout inside begins with its own values (${lang})`, async ({ page }) => {
    await openCase(page, 'layout', { lang });
    for (const [index, [size, step]] of STEPS.entries()) {
      await width(page, size);
      for (const adapter of ADAPTERS) {
        const expected = {
          'align-items': ['start', 'center', 'end', 'baseline', 'stretch'][index], 'justify-content': ['start', 'center', 'end', 'space-between', 'space-evenly'][index],
          'row-gap': `${4 * (index + 1)}px`, 'column-gap': `${4 * (index + 1)}px`,
        };
        const wrap = index % 2 ? 'wrap' : 'nowrap', message = `[LAYOUT-34] ${adapter} at ${step}`;
        expect.soft(await computed(part(page, adapter, 'stack'), [...Object.keys(expected), 'flex-direction', 'flex-wrap']), `${message}, Stack`).toEqual({ ...expected, 'flex-direction': index % 2 ? 'row' : 'column', 'flex-wrap': wrap });
        expect.soft(await computed(part(page, adapter, 'inline'), [...Object.keys(expected), 'flex-direction', 'flex-wrap']), `${message}, Inline`).toEqual({ ...expected, 'flex-direction': 'row', 'flex-wrap': wrap });
        expect.soft(await computed(part(page, adapter, 'steps-grid'), Object.keys(expected)), `${message}, Grid`).toEqual(expected);
        expect.soft(await computed(part(page, adapter, 'steps-columns'), Object.keys(expected)), `${message}, Columns`).toEqual(expected);
        expect.soft((await computed(part(page, adapter, 'steps-grid'), ['grid-template-columns']))['grid-template-columns']!.split(' '), `${message}, columns`).toHaveLength(index + 1);
        expect.soft(await computed(part(page, adapter, 'nested'), ['flex-direction', 'align-items', 'justify-content', 'flex-wrap', 'row-gap']), `${message}, nested Stack`).toEqual({ 'flex-direction': 'column', 'align-items': 'stretch', 'justify-content': 'start', 'flex-wrap': 'nowrap', 'row-gap': '16px' });
        // rowGap and columnGap, paddingBlock and paddingInline win over the common value at their own step and at every wider one.
        expect.soft(await computed(part(page, adapter, 'axes'), ['row-gap', 'column-gap', 'padding-block-start', 'padding-block-end', 'padding-inline-start', 'padding-inline-end']), `[LAYOUT-61] ${adapter} at ${step}`).toEqual({
          'row-gap': index < 2 ? '16px' : '24px', 'column-gap': index < 3 ? '8px' : '32px', 'padding-block-start': index < 1 ? '8px' : '20px', 'padding-block-end': index < 1 ? '8px' : '20px', 'padding-inline-start': index < 3 ? '8px' : '48px', 'padding-inline-end': index < 3 ? '8px' : '48px',
        });
        expect.soft(await computed(part(page, adapter, 'plain'), ['row-gap', 'column-gap', 'padding-top', 'padding-left']), `${adapter} at ${step}, one value of two lengths`).toEqual({ 'row-gap': '16px', 'column-gap': '32px', 'padding-top': index < 2 ? '8px' : '16px', 'padding-left': index < 2 ? '8px' : '16px' });
      }
    }
  });

  test(`layout: a cell takes no more columns than there are and begins at the start of the line (${lang})`, async ({ page }) => {
    await openCase(page, 'layout', { lang });
    const expected = {
      base: { grows: [1, 1, 1], 'too-wide': [1, 1, 1], starts: [1, 1, 1], 'row-then-end': [1, 1, 1], 'too-far': [1, 1, 1], holder: [1, 1, 1] },
      sm: { grows: [1, 2, 2], 'too-wide': [1, 2, 2], starts: [2, 1, 2], 'row-then-end': [1, 2, 2], 'too-far': [2, 1, 2], holder: [1, 2, 2] },
      lg: { grows: [1, 3, 4], 'too-wide': [1, 3, 4], starts: [2, 1, 4], 'row-then-end': [3, 2, 4], 'too-far': [4, 1, 4], holder: [1, 2, 4] },
    } as const;
    for (const [size, step] of [[320, 'base'], [639, 'base'], [640, 'sm'], [1023, 'sm'], [1024, 'lg']] as const) {
      await width(page, size);
      for (const adapter of ADAPTERS) {
        for (const [name, [first, span, columns]] of Object.entries(expected[step])) expect.soft(await place(part(page, adapter, name)), `[LAYOUT-33] ${adapter} ${name} at ${size}`).toBe(placed(first, span, columns));
        // A grid inside a cell counts its own columns.
        expect.soft([await place(part(page, adapter, 'inner-item')), await place(part(page, adapter, 'inner-plain'))], `[LAYOUT-33] ${adapter} nested grid at ${size}`).toEqual([placed(1, 2, 3), placed(3, 1, 3)]);
        expect.soft(await place(part(page, adapter, 'adaptive-full')), `[LAYOUT-33] ${adapter} whole row of an adaptive grid at ${size}`).toMatch(/^1\.0\+(\d+)\.0 of \1$/);
        expect.soft(await place(part(page, adapter, 'adaptive-item')), `[LAYOUT-33] ${adapter} span in an adaptive grid at ${size}`).toMatch(/^1\.0\+1\.0 of/);
      }
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `page at ${size}`).toBeLessThanOrEqual(0);
    }
  });

  test(`layout: a form with cells has one column at 320 px and no cut text (${lang})`, async ({ page }) => {
    await openCase(page, 'layout', { lang, viewport: NARROW });
    for (const adapter of ADAPTERS) {
      const form = await box(part(page, adapter, 'form'));
      for (const name of ['name', 'number', 'address']) expect.soft((await box(part(page, adapter, name))).width, `[LAYOUT-33] ${adapter} ${name}`).toBeCloseTo(form.width, 0);
      expect.soft(await clipped(page, adapter), adapter).toEqual([]);
    }
    await width(page, 640);
    for (const adapter of ADAPTERS) expect.soft(await Promise.all(['name', 'number', 'address'].map((name) => place(part(page, adapter, name)))), `[LAYOUT-33] ${adapter} at 640`).toEqual([placed(1, 3, 4), placed(4, 1, 4), placed(1, 4, 4)]);
  });

  test(`layout: a container has three widths, and a line of 75 characters fits into the narrow one (${lang})`, async ({ page }) => {
    await openCase(page, 'layout', { lang });
    for (const size of [320, 1280, 1920]) {
      await width(page, size);
      const room = size - 32, gutter = size < 600 ? 16 : 32;
      for (const adapter of ADAPTERS) {
        const read = async (name: string) => (await box(part(page, adapter, name))).width;
        expect.soft([await read('narrow'), await read('default'), await read('fluid'), await read('own-width')], `[LAYOUT-60] ${adapter} at ${size}`).toEqual([Math.min(832, room - 2 * gutter), Math.min(1280, room - 2 * gutter), room, Math.min(320, room)]);
        const rows = await part(page, adapter, 'line').evaluate((node) => new Set([...node.getClientRects()].map(({ top }) => Math.round(top))).size);
        if (size > 1000) expect.soft(rows, `${adapter} rows at ${size}`).toBe(1); else expect.soft(rows, `${adapter} rows at ${size}`).toBeGreaterThan(1);
        // The container stands in the middle.
        const [inner, outer] = [await box(part(page, adapter, 'narrow')), await box(section(page, adapter))];
        expect.soft(Math.abs(inner.left - outer.left - (outer.right - inner.right)), `${adapter} middle`).toBeLessThanOrEqual(1);
      }
    }
  });

  test(`layout: lines stand between visible children and turn with the direction (${lang})`, async ({ page }) => {
    await openCase(page, 'layout', { lang });
    for (const [size, wide] of [[767, false], [768, true]] as const) {
      await width(page, size);
      for (const adapter of ADAPTERS) {
        const read = (name: string) => lines(part(page, adapter, name)), at = `[LAYOUT-62] ${adapter} at ${size}`;
        expect.soft(await read('lines'), at).toEqual(['-', 'hidden', 'column -8', 'column -8']);
        expect.soft(await read('lines-after-hidden'), at).toEqual(['hidden', '-', 'column -8']);
        expect.soft(await read('lines-by-width'), at).toEqual(wide ? ['-', 'column -8', 'column -8'] : ['hidden', '-', 'column -8']);
        expect.soft(await read('lines-turning'), at).toEqual(wide ? ['-', 'row -12', 'row -12'] : ['-', 'column -4', 'column -4']);
        expect.soft(await read('lines-row'), at).toEqual(['-', 'row -8', 'row -8']);
        expect.soft(await read('lines-nested'), at).toEqual(['-', 'column -8']);
        for (const name of ['lines-inner', 'lines-inner-second']) expect.soft(await read(name), at).toEqual(['-', 'row -16']);
        expect.soft((await computed(part(page, adapter, 'lines-row'), ['flex-wrap']))['flex-wrap'], at).toBe('nowrap');
      }
    }
  });
}

test('layout: the margins of the browser do not add to the space between the children', async ({ page }) => {
  await openCase(page, 'layout');
  for (const adapter of ADAPTERS) {
    const gaps = await part(page, adapter, 'texts').evaluate((node) => [...node.children].map((child) => child.getBoundingClientRect()).flatMap((rect, index, all) => index ? [Math.round(rect.top - all[index - 1]!.bottom)] : []));
    expect.soft(gaps, `[LAYOUT-65] ${adapter}`).toEqual([16, 16, 16]);
    const inside = await part(page, adapter, 'section').evaluate((node) => {
      const outer = node.getBoundingClientRect(), first = node.firstElementChild!.getBoundingClientRect(), last = node.lastElementChild!.getBoundingClientRect();
      return [first.top - outer.top, outer.bottom - last.bottom, first.left - outer.left, outer.right - first.right].map(Math.round);
    });
    expect.soft(inside, `[LAYOUT-65] ${adapter} Section`).toEqual([24, 24, 24, 24]);
    // A Divider between two children: the gap is the space at each of its sides.
    for (const [name, sides] of [['rule', ['top', 'bottom']], ['rule-row', ['left', 'right']]] as const) {
      const space = await part(page, adapter, name).evaluate((node, [start, end]) => {
        const [before, line, after] = [node.children[0]!, node.querySelector('hr')!, node.lastElementChild!].map((child) => child.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
        return [line[start as 'top'] - before[end as 'bottom'], after[start as 'top'] - line[end as 'bottom']].map(Math.round);
      }, sides);
      expect.soft(space, `[LAYOUT-62] ${adapter} ${name}`).toEqual([16, 16]);
    }
  }
});

test('layout: a list keeps its role without its markers, and a group of fields loses its frame', async ({ page }) => {
  await openCase(page, 'layout');
  for (const adapter of ADAPTERS) {
    for (const name of ['list', 'ordered']) {
      const list = part(page, adapter, name);
      await expect.soft(list, `[LAYOUT-32] ${adapter} ${name}`).toHaveRole('list');
      expect.soft(await computed(list, ['list-style-type', 'margin-top', 'padding-left', 'padding-right']), `${adapter} ${name}`).toEqual({ 'list-style-type': 'none', 'margin-top': '0px', 'padding-left': '0px', 'padding-right': '0px' });
      await expect.soft(list.getByRole('listitem')).toHaveCount(3);
    }
    expect.soft(await computed(part(page, adapter, 'group'), ['border-top-width', 'margin-left', 'padding-top', 'min-inline-size']), `${adapter} fieldset`).toEqual({ 'border-top-width': '0px', 'margin-left': '0px', 'padding-top': '0px', 'min-inline-size': '0px' });
  }
  if (inChromium(page)) expect(findRoles(await accessibilityTree(page), 'list').filter(({ children }) => findRoles(children, 'listitem').length === 3)).toHaveLength(8);
});

test('layout: what is hidden by width is gone for the Tab key too, also when it had the focus', async ({ page }) => {
  await openCase(page, 'layout');
  for (const [name, edge] of [['sm', 640], ['md', 768], ['lg', 1024], ['xl', 1280]] as const) {
    for (const size of [edge - 1, edge, edge + 1]) {
      await width(page, size);
      for (const adapter of ADAPTERS) {
        expect.soft(await part(page, adapter, `below-${name}`).isVisible(), `[LAYOUT-63] ${adapter} hideBelow ${name} at ${size}`).toBe(size >= edge);
        expect.soft(await part(page, adapter, `from-${name}`).isVisible(), `[LAYOUT-63] ${adapter} hideFrom ${name} at ${size}`).toBe(size < edge);
      }
    }
  }
  for (const adapter of ADAPTERS) {
    await width(page, 700);
    const visible = () => part(page, adapter, 'widths').locator('a').evaluateAll((links) => links.filter((link) => link.checkVisibility()).map((link) => link.textContent));
    await part(page, adapter, 'from-lg').getByRole('link').focus();
    await width(page, 1100);
    await expect.poll(() => part(page, adapter, 'from-lg').isVisible()).toBe(false);
    // The next key press reaches something that the reader sees.
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => (document.activeElement as HTMLElement).textContent);
    expect.soft(await visible(), `[LAYOUT-63] ${adapter} at 1100`).toHaveLength(4);
    expect.soft(await page.evaluate(() => document.activeElement!.checkVisibility()), `[LAYOUT-63] ${adapter} focus on ${focused}`).toBe(true);
  }
});

test('layout-query: a layout inside a container counts the width of the container', async ({ page }) => {
  await openCase(page, 'layout-query', { viewport: { width: 1440, height: 900 } });
  const tracks = async (locator: Locator) => (await computed(locator, ['grid-template-columns']))['grid-template-columns']!.split(' ').length;
  for (const adapter of ADAPTERS) {
    for (const [size, columns, wide] of [['30', 1, false], ['50', 2, true], ['70', 3, true]] as const) {
      const at = `[LAYOUT-64] ${adapter} in ${size}rem`, grid = part(page, adapter, `grid-${size}`);
      expect.soft((await box(part(page, adapter, `box-${size}`))).width, at).toBe(Number(size) * 16);
      expect.soft([await tracks(grid), (await computed(grid, ['row-gap']))['row-gap'], await place(part(page, adapter, `item-${size}`))], `${at}, Grid`).toEqual([columns, wide ? '24px' : '8px', placed(1, columns, columns)]);
      expect.soft([await tracks(part(page, adapter, `sidebar-${size}`)), await tracks(part(page, adapter, `sidebar-end-${size}`)), await tracks(part(page, adapter, `columns-${size}`))], `${at}, Sidebar and Columns`).toEqual([wide ? 2 : 1, wide ? 2 : 1, columns === 3 ? 2 : 1]);
      const [side, main] = await Promise.all([0, 1].map((index) => box(part(page, adapter, `sidebar-end-${size}`).locator('> *').nth(index))));
      expect.soft(wide ? main!.left < side!.left && main!.top === side!.top : side!.top < main!.top, `${at}, the narrow column at the end`).toBe(true);
      expect.soft([(await computed(part(page, adapter, `stack-${size}`), ['flex-direction']))['flex-direction'], await lines(part(page, adapter, `stack-${size}`))], `${at}, Stack`).toEqual(wide ? ['row', ['-', 'row -8']] : ['column', ['-', 'column -8']]);
      expect.soft([await part(page, adapter, `below-${size}`).isVisible(), await part(page, adapter, `from-${size}`).isVisible()], `${at}, hidden by width`).toEqual([wide, !wide]);
    }
    // A container inside another one follows the outer one itself, and what stands in it follows the inner one.
    expect.soft((await computed(part(page, adapter, 'around'), ['flex-direction']))['flex-direction'], `[LAYOUT-64] ${adapter} nested`).toBe('row');
    expect.soft([(await computed(part(page, adapter, 'inner'), ['padding-top']))['padding-top'], await tracks(part(page, adapter, 'grid-inner'))], `[LAYOUT-64] ${adapter} nested`).toEqual(['16px', 1]);
    expect.soft(await tracks(part(page, adapter, 'grid-window')), `[LAYOUT-64] ${adapter} outside`).toBe(3);
    // A dialog stands over the page, not in the container around its element.
    const dialog = part(page, adapter, 'dialog');
    await dialog.evaluate((node) => (node as HTMLDialogElement).showModal());
    const [panel, body] = [await box(dialog), await box(part(page, adapter, 'dialog-body'))];
    expect.soft(Math.abs(panel.left - (1440 - panel.right)), `[LAYOUT-64] ${adapter} dialog in the middle`).toBeLessThanOrEqual(1);
    expect.soft(await tracks(part(page, adapter, 'grid-dialog')), `[LAYOUT-64] ${adapter} dialog of ${body.width}`).toBe(body.width >= 1024 ? 3 : body.width >= 640 ? 2 : 1);
    expect.soft(body.width, 'narrower than the window').toBeLessThan(1024);
    await dialog.evaluate((node) => (node as HTMLDialogElement).close());
  }
  await width(page, 700);
  for (const adapter of ADAPTERS) expect.soft([await tracks(part(page, adapter, 'grid-70')), await tracks(part(page, adapter, 'grid-window'))], `[LAYOUT-64] ${adapter} in a narrow window`).toEqual([1, 2]);
});

for (const lang of ['en', 'ar'] as const)
  test(`layout-columns: a main column with a narrower one beside it (${lang})`, async ({ page }) => {
    await openCase(page, 'layout-columns', { lang });
    for (const [size, both, second] of [[320, false, false], [767, false, false], [768, false, true], [1023, false, true], [1024, true, true], [1280, true, true], [1312, true, true], [1440, true, true]] as const) {
      await width(page, size);
      const room = size - 32;
      for (const adapter of ADAPTERS) {
        const at = `[LAYOUT-35] ${adapter} at ${size}`, read = (name: string) => box(part(page, adapter, name));
        const [main, aside, first, last] = [await read('main'), await read('aside'), await read('aside-first'), await read('main-second')];
        if (both) {
          // 832 and 416 pixels in the 1280 of the service template.
          expect.soft([main.width, aside.width].map(Math.round), at).toEqual(room === 1280 ? [832, 416] : [Math.round((room - 32) * 2 / 3), Math.round((room - 32) / 3)]);
          expect.soft(lang === 'ar' ? main.right > aside.right : main.left < aside.left, `${at}, the main column first`).toBe(true);
        } else {
          expect.soft([main.width, aside.width], at).toEqual([room, room]); expect.soft(aside.top, at).toBeGreaterThanOrEqual(main.bottom);
          expect.soft(await computed(part(page, adapter, 'aside'), ['max-height', 'overflow-y']), at).toEqual({ 'max-height': 'none', 'overflow-y': 'visible' });
        }
        // A gap and a width of its own.
        if (second) expect.soft([first.width, last.width, Math.round((lang === 'ar' ? first.left - last.right : last.left - first.right))].map(Math.round), at).toEqual([Math.round((room - 16) / 3), Math.round((room - 16) * 2 / 3), 16]);
        else expect.soft([first.width, last.width, Math.round(last.top - first.bottom)], at).toEqual([room, room, 16]);
      }
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `page at ${size}`).toBeLessThanOrEqual(0);
    }
  });

test('layout-columns: the narrow column stays in view, scrolls by itself and with the keyboard, and stands still on paper and in a low window', async ({ page }) => {
  await openCase(page, 'layout-columns', { viewport: { width: 1280, height: 700 } });
  for (const adapter of ADAPTERS) {
    const main = part(page, adapter, 'main'), aside = part(page, adapter, 'aside');
    await main.evaluate((node) => window.scrollTo(0, node.getBoundingClientRect().top + window.scrollY + 300));
    const place = await box(aside);
    expect.soft([place.top, place.height <= 700], `[LAYOUT-35] ${adapter} in view`).toEqual([0, true]);
    expect.soft(await aside.evaluate((node) => node.scrollHeight > node.clientHeight), `[LAYOUT-35] ${adapter} longer than the window`).toBe(true);
    // Tab brings a link at the end of the column into view, whole and without moving the page.
    const before = await page.evaluate(() => window.scrollY);
    await aside.locator('a').nth(37).focus();
    await page.keyboard.press('Tab');
    const link = await aside.locator('a').nth(38).evaluate((node) => { const { top, bottom } = node.getBoundingClientRect(); return [document.activeElement === node, top >= 0, bottom <= window.innerHeight]; });
    expect.soft(link, `[LAYOUT-35] ${adapter} with the keyboard`).toEqual([true, true, true]);
    expect.soft(await page.evaluate(() => window.scrollY), `[LAYOUT-35] ${adapter} the page stands still`).toBe(before);
  }
  const state = () => Promise.all(ADAPTERS.map(async (adapter) => computed(part(page, adapter, 'aside'), ['position', 'max-height', 'overflow-y'])));
  const still = ADAPTERS.map(() => ({ position: 'static', 'max-height': 'none', 'overflow-y': 'visible' }));
  await page.emulateMedia({ media: 'print' }); expect.soft(await state(), '[LAYOUT-35] on paper').toEqual(still);
  await page.emulateMedia({ media: 'screen' }); await width(page, 1280, 479); expect.soft(await state(), '[LAYOUT-35] in a low window').toEqual(still);
  await width(page, 1280, 480); expect.soft((await state()).map(({ position }) => position)).toEqual(ADAPTERS.map(() => 'sticky'));
});

qualityCases('layout');
qualityCases('layout-columns');
qualityCases('layout-query');
