import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { accessibilityTree, findRoles, inChromium, reported } from './request-parts';
import { ADAPTERS, box, computed, middleRow, openCase, paintedColour, section, type Adapter } from './support';

qualityCases('code-snippet');

const snippet = (page: Page, adapter: Adapter, look: string) => section(page, adapter).locator(`[data-look="${look}"] .hw-code-snippet`);
const listing = (page: Page, adapter: Adapter, look: string) => snippet(page, adapter, look).locator('pre');
const copy = (page: Page, adapter: Adapter, look: string) => snippet(page, adapter, look).locator('.hw-copy button');
const middle = ({ top, bottom }: { top: number; bottom: number }) => (top + bottom) / 2;
/** The first line of code as it is painted. */
const firstLine = (page: Page, adapter: Adapter, look: string) => listing(page, adapter, look).evaluate((node) => {
  const text = document.createTreeWalker(node, NodeFilter.SHOW_TEXT).nextNode() as Text, range = document.createRange(); range.setStart(text, 0); range.setEnd(text, 1);
  const { left, top, bottom } = range.getBoundingClientRect(); return { left, top, bottom };
});

for (const adapter of ADAPTERS) {
  test(`code-snippet ${adapter} [csh-name] a screen reader hears the name of the listing and its code, and no line number`, async ({ page }) => {
    await openCase(page, 'code-snippet', { adapters: [adapter] });
    const root = section(page, adapter);
    for (const [name, button] of [['Request body', 'Copy the request body'], ['Example of a request', 'Copy the example'], ['Address of the list', 'Copy the address']] as const) {
      await expect(root.getByRole('group', { name, exact: true })).toHaveCount(1); await expect(root.getByRole('button', { name: button, exact: true })).toHaveCount(1);
    }
    expect((await computed(listing(page, adapter, 'folded').locator('.hw-code-line').nth(2), ['content'], '::before')).content).toContain('""');
    if (!inChromium(page)) return;
    const [group] = findRoles(await accessibilityTree(page), 'group').filter(({ name }) => name === 'Example of a request');
    expect(findRoles([group!], 'StaticText').map(({ name }) => name.trim()).slice(0, 2)).toEqual(['{', '"service": "temporary-event-permit",']);
  });

  test(`code-snippet ${adapter} [csh-stop] Tab stops at a listing only while its code goes on beside it, and a listing in use keeps the focus`, async ({ page }) => {
    await openCase(page, 'code-snippet', { adapters: [adapter] });
    for (const look of ['titled', 'folded', 'address']) await expect(listing(page, adapter, look), look).toHaveAttribute('data-overflow', 'end');
    for (const look of ['coloured', 'command']) await expect(listing(page, adapter, look), look).toHaveAttribute('data-overflow', 'none');
    const stops = () => section(page, adapter).locator('pre').evaluateAll((nodes) => nodes.map((node) => [node.closest<HTMLElement>('[data-look]')!.dataset.look, node.tabIndex, node.getAttribute('role')].join(' ')));
    expect(await stops()).toEqual(['titled 0 group', 'folded 0 group', 'coloured -1 ', 'wrapped -1 ', 'command -1 ', 'address 0 group']);
    // The code of an application changes while a reader is in the listing.
    const area = listing(page, adapter, 'address'); await area.focus();
    await area.locator('code').evaluate((node) => { node.style.setProperty('inline-size', '10px'); node.style.setProperty('overflow', 'hidden'); node.style.setProperty('min-inline-size', '0'); });
    await expect(area).toHaveAttribute('data-overflow', 'none'); await expect(area).toBeFocused();
    await page.keyboard.press('Tab'); await expect(copy(page, adapter, 'address')).toBeFocused(); await expect(area).not.toHaveAttribute('tabindex');
  });

  test(`code-snippet ${adapter} [csh-more] a shadow lies at the sides where the code goes on, in both directions of the page`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) for (const mode of ['light', 'dark'] as const) {
      await openCase(page, 'code-snippet', { adapters: [adapter], lang, mode });
      const area = listing(page, adapter, 'address');
      // The padding above the code holds no letters, and the round corners end before the fifth pixel. The code runs from left to
      // right on every page.
      const sides = async () => { const { left, top, width } = await box(area), row = await middleRow(page, await page.screenshot({ clip: { x: left, y: top + 2, width, height: 3 } })), centre = row[Math.round(row.length / 2)]; return [row[4] !== centre, row.at(-5) !== centre]; };
      await area.scrollIntoViewIfNeeded(); await expect(area).toHaveAttribute('data-overflow', 'end'); expect(await sides(), `${lang} ${mode}: at the start`).toEqual([false, true]);
      await area.evaluate((node) => { node.scrollLeft = 80; }); await expect(area).toHaveAttribute('data-overflow', 'both'); expect(await sides(), `${lang} ${mode}: between`).toEqual([true, true]);
      await area.evaluate((node) => { node.scrollLeft = node.scrollWidth; }); await expect(area).toHaveAttribute('data-overflow', 'start'); expect(await sides(), `${lang} ${mode}: at the end`).toEqual([true, false]);
    }
  });

  test(`code-snippet ${adapter} [csh-place] the copy button covers no code and stands in the middle of the first line`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) for (const width of [1280, 320]) {
      await openCase(page, 'code-snippet', { adapters: [adapter], lang, viewport: { width, height: 900 } });
      for (const look of ['folded', 'coloured', 'wrapped', 'command', 'address']) {
        const [area, button, line] = [await box(listing(page, adapter, look)), await box(copy(page, adapter, look)), await firstLine(page, adapter, look)], at = `${lang} ${width} ${look}`;
        if (lang === 'en') expect(area.right, at).toBeLessThanOrEqual(button.left); else expect(button.right, at).toBeLessThanOrEqual(area.left);
        expect(Math.abs(middle(button) - middle(line)), `${at}: one line`).toBeLessThanOrEqual(1);
      }
      // One line of code is as high as a control beside it.
      for (const look of ['command', 'address']) expect((await box(snippet(page, adapter, look))).height, `${lang} ${width} ${look}`).toBe(parseFloat((await computed(snippet(page, adapter, look), ['min-height']))['min-height']!));
    }
  });

  test(`code-snippet ${adapter} [csh-copy] the button copies all of the folded code without its numbers, and a selection has none either`, async ({ page, context, browserName }) => {
    // Firefox and WebKit let a page write after a key or a click, and know no permission of this name.
    if (browserName === 'chromium') await context.grantPermissions(['clipboard-write']);
    await page.addInitScript(() => {
      const write = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = async (text) => { await write(text); document.documentElement.dataset.copied = text; };
    });
    await openCase(page, 'code-snippet', { adapters: [adapter] });
    const button = copy(page, adapter, 'folded'), code = (await listing(page, adapter, 'folded').textContent())!;
    expect(code.split('\n')).toHaveLength(9);
    await button.focus(); await page.keyboard.press('Enter');
    await expect(snippet(page, adapter, 'folded').getByRole('status')).toHaveText('Copied'); await expect(page.locator('html')).toHaveAttribute('data-copied', code); await expect(button).toBeFocused();
    await snippet(page, adapter, 'folded').getByRole('button', { name: 'Show all lines' }).click();
    const selected = await listing(page, adapter, 'folded').evaluate((node) => { getSelection()!.selectAllChildren(node); return getSelection()!.toString(); });
    expect(selected.trimEnd()).toBe(code.trimEnd());
  });

  test(`code-snippet ${adapter} [csh-denied] a refused copy says so in a row below the code, and the button keeps its place`, async ({ page }) => {
    await page.addInitScript(() => { navigator.clipboard.writeText = () => Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError')); });
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'code-snippet', { adapters: [adapter], lang, viewport: { width: 320, height: 900 } });
      for (const look of ['titled', 'wrapped', 'command']) {
        const button = copy(page, adapter, look), before = await box(button), message = snippet(page, adapter, look).getByRole('status');
        await button.click(); await expect(message).toBeVisible(); await expect(message).not.toBeEmpty();
        const [after, text, code, root] = [await box(button), await box(message), await box(listing(page, adapter, look)), await box(snippet(page, adapter, look))], at = `${lang} ${look}`;
        expect([after.left, after.top], at).toEqual([before.left, before.top]);
        expect(text.top, `${at}: below`).toBeGreaterThanOrEqual(look === 'titled' ? after.bottom : code.bottom); expect(text.bottom, `${at}: inside`).toBeLessThanOrEqual(root.bottom);
        expect(text.width, `${at}: the whole row`).toBeGreaterThan(root.width * 0.8);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), lang).toBeLessThanOrEqual(0);
    }
  });

  test(`code-snippet ${adapter} [csh-fold] a long block shows the lines asked for; its button shows the others, keeps the focus and brings the block back`, async ({ page }) => {
    await openCase(page, 'code-snippet', { adapters: [adapter], viewport: { width: 1280, height: 300 } });
    const root = snippet(page, adapter, 'folded'), area = listing(page, adapter, 'folded'), lines = area.locator('.hw-code-line'), more = root.locator('.hw-code-block-more button');
    const shown = () => area.evaluate((node) => { const { bottom } = node.firstElementChild!.getBoundingClientRect(); return [...node.querySelectorAll('.hw-code-line')].filter((line) => line.getBoundingClientRect().bottom <= bottom + 1).length; });
    await expect(root).toHaveAttribute('data-expanded', 'false'); await expect(lines).toHaveCount(8); expect(await shown()).toBe(4);
    await expect(more).toHaveText('Show all lines'); await expect(more).toHaveAttribute('aria-expanded', 'false');
    await more.focus(); await page.keyboard.press('Enter');
    await expect(more).toHaveText('Show fewer lines'); await expect(more).toHaveAttribute('aria-expanded', 'true'); await expect(more).toBeFocused(); expect(await shown()).toBe(8);
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-expanded', 'false'); await expect(more).toBeFocused(); await expect(more).toBeInViewport({ ratio: 1 }); expect(await shown()).toBe(4);
    expect(await reported(page, adapter)).toEqual([true, false]);
  });

  test(`code-snippet ${adapter} [csh-print] paper shows the whole code and no button`, async ({ page }) => {
    await openCase(page, 'code-snippet', { adapters: [adapter] });
    await page.emulateMedia({ media: 'print' });
    for (const look of ['titled', 'folded', 'address']) {
      await expect(copy(page, adapter, look)).toBeHidden();
      expect(await listing(page, adapter, look).evaluate((node) => { const code = node.firstElementChild!; return [node.scrollWidth <= node.clientWidth + 1, code.scrollHeight <= code.clientHeight + 1, getComputedStyle(node).backgroundImage]; }), look).toEqual([true, true, 'none']);
    }
    await expect(snippet(page, adapter, 'folded').locator('.hw-code-block-more')).toBeHidden();
  });

  test(`code-snippet ${adapter} [csh-forced] forced colours, which remove the shadow, mark the side where a single line goes on`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active' });
    await openCase(page, 'code-snippet', { adapters: [adapter] });
    const area = listing(page, adapter, 'address'), ink = await paintedColour(page, 'CanvasText'), dashes = async () => {
      const { left, top, width, height } = await box(area), column = async (x: number) => { let dark = 0; for (let y = 3; y < height - 6; y += 3) if ((await middleRow(page, await page.screenshot({ clip: { x, y: top + y, width: 1, height: 1 } })))[0] === ink) dark++; return dark > 0; };
      return [await column(Math.ceil(left)), await column(Math.floor(left + width) - 1)];
    };
    expect(await dashes()).toEqual([false, true]);
    await area.evaluate((node) => { node.scrollLeft = node.scrollWidth; }); await expect(area).toHaveAttribute('data-overflow', 'start'); expect(await dashes()).toEqual([true, false]);
  });
}
