import { expect, test, type Locator, type Page } from '@playwright/test';
import { openLook, tokens } from './look';
import { qualityCases } from './quality';
import { reported } from './sliders';
import { ADAPTERS, box, computed, keyboardFocus, middleRow, openCase, paintedColour, section, type Adapter } from './support';

// rating: what a browser draws of the stars, and what the pointer and the keys do with them. The adapters of the case hold the
// same five ratings and the same two scores.
const LANGUAGES = ['en', 'ar'] as const;
const rating = (page: Page, adapter: Adapter, id: string) => section(page, adapter).locator(`fieldset:has(input[name="${id}"])`);
const radio = (root: Locator, value: number) => root.locator(`input[value="${value}"]`);
/** What is painted in the middle of every star. WebKit computes the colour of the shape from an earlier state than it paints. */
async function colours(page: Page, root: Locator) {
  await root.scrollIntoViewIfNeeded(); const cells = await root.locator('label').evaluateAll((all) => all.map((cell) => { const { left, top, width, height } = cell.getBoundingClientRect(); return { left, top, width, height }; })), { left, top, height } = cells[0]!, { left: end, width } = cells.at(-1)!;
  const row = await middleRow(page, await page.screenshot({ clip: { x: left, y: top, width: end + width - left, height }, animations: 'disabled' })), scale = row.length / (end + width - left);
  return cells.map((cell) => row[Math.floor((cell.left - left + cell.width / 2) * scale)]);
}
const upTo = (count: number, full: string, empty: string, all = 5) => Array.from({ length: all }, (_, index) => index < count ? full : empty);
const submitted = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator('form').evaluate((form: HTMLFormElement, key) => new FormData(form).getAll(key), name);

// React writes the attribute checked, the other adapters only the property.
qualityCases('rating', { ignoreAttributes: ['checked'] });

for (const mode of ['light', 'dark'] as const) test(`[rating-pressed] the pressed star wins over the one under the pointer, and both over the answer (${mode})`, async ({ page }) => {
  await openLook(page, 'rating', { mode });
  const named = await tokens(page, 'rating-fill', 'rating-empty', 'rating-pressed', 'surface-hover'), [full, empty, pressed] = [await paintedColour(page, named['rating-fill']!), await paintedColour(page, named['rating-empty']!), await paintedColour(page, named['rating-pressed']!)];
  for (const adapter of ADAPTERS) {
    const root = rating(page, adapter, 'service'), star = (value: number) => root.locator('label').nth(value - 1);
    await page.mouse.move(0, 0); expect(await colours(page, root), adapter).toEqual(upTo(3, full, empty));
    await star(1).hover(); expect(await colours(page, root), `${adapter} over the first`).toEqual(upTo(1, full, empty));
    await star(4).hover(); expect(await colours(page, root), `${adapter} over the fourth`).toEqual(upTo(4, full, empty));
    await page.mouse.down(); expect(await colours(page, root), `${adapter} pressed`).toEqual(upTo(4, pressed, empty)); await page.mouse.up(); await page.mouse.move(0, 0);
    expect(await colours(page, root), `${adapter} chosen`).toEqual(upTo(4, full, empty)); expect(await reported(page, adapter, 'service')).toEqual([['value', 4]]); expect(await submitted(page, adapter, 'service')).toEqual(['4']);
    // A star has no box, and a read-only one stands on the fill of a read-only field.
    for (const [id, fill] of [['service', 'rgba(0, 0, 0, 0)'], ['sent', named['surface-hover']!]] as const) expect(await rating(page, adapter, id).locator('label').evaluateAll((cells) => [...new Set(cells.map((cell) => getComputedStyle(cell).backgroundColor))]), `${adapter} ${id}`).toEqual([fill]);
    const fixed = rating(page, adapter, 'sent'); await fixed.locator('label').first().hover(); await page.mouse.down(); expect(await colours(page, fixed), `${adapter} read-only`).toEqual(upTo(4, full, empty)); await page.mouse.up();
    expect(await reported(page, adapter, 'sent')).toEqual([]); expect(await submitted(page, adapter, 'sent')).toEqual(['4']);
  }
});

test('[rating-ring] the ring stands inside the cell of its star and covers no other one', async ({ page }) => {
  await openLook(page, 'rating');
  const { 'focus-contrast': ring } = await tokens(page, 'focus-contrast');
  for (const adapter of ADAPTERS) for (const [id, value, before, after] of [['service', 3, 2, 4], ['visit', 3.5, 3, 4]] as const) {
    const root = rating(page, adapter, id), cell = (of: number) => root.locator('label').filter({ has: page.locator(`input[value="${of}"]`) }), where = `${adapter} ${id}`;
    const beside = async () => Promise.all([before, after].map((of) => cell(of).screenshot({ animations: 'disabled' }))), rest = await beside();
    await keyboardFocus(page, radio(root, value)); const focused = await beside(); rest.forEach((picture, index) => expect(picture.equals(focused[index]!), `${where} beside the ring`).toBe(true));
    expect(await computed(cell(value).locator('span'), ['outline-style', 'outline-width', 'outline-offset', 'outline-color']), where).toEqual({ 'outline-style': 'solid', 'outline-width': '2px', 'outline-offset': '-2px', 'outline-color': ring });
    expect(await box(cell(value).locator('span')), where).toEqual(await box(cell(value)));
  }
});

for (const lang of LANGUAGES) test(`[rating-half] each half of a star is a target of its own, the first one at the start of the line (${lang})`, async ({ page }) => {
  await openCase(page, 'rating', { lang, viewport: { width: 320, height: 1200 } });
  for (const adapter of ADAPTERS) {
    const root = rating(page, adapter, 'visit'), halves = root.locator('label'), whole = rating(page, adapter, 'service').locator('label'); await expect(halves).toHaveCount(10);
    for (const [name, cells, width] of [['halves', halves, 24], ['stars', whole, 40]] as const) {
      const places = await cells.evaluateAll((all) => all.map((cell) => { const { left, right, top, width: wide, height } = cell.getBoundingClientRect(); return { left, right, top, wide, height }; })), where = `${adapter} ${name}`;
      for (const place of places) { expect(place.wide, where).toBeGreaterThanOrEqual(width - 0.1); expect(place.height, where).toBeGreaterThanOrEqual(40); expect(place.left, where).toBeGreaterThanOrEqual(0); expect(place.right, where).toBeLessThanOrEqual(320); }
      // All in one line, from the start of the line to its end.
      expect(new Set(places.map((place) => Math.round(place.top))).size, where).toBe(1); const order = places.map((place) => lang === 'ar' ? -place.left : place.left); expect(order, where).toEqual([...order].sort((a, b) => a - b));
    }
    expect(await submitted(page, adapter, 'visit')).toEqual(['3.5']);
    await halves.nth(8).click(); expect(await submitted(page, adapter, 'visit')).toEqual(['4.5']); await page.keyboard.press('ArrowDown'); expect(await submitted(page, adapter, 'visit')).toEqual(['5']);
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); expect(await submitted(page, adapter, 'visit')).toEqual(['4']); expect(await reported(page, adapter, 'visit')).toEqual([4.5, 5, 4.5, 4].map((value) => ['value', value]));
  }
});

test('[rating-half] a half shows its own side of the star, and the two make a whole one', async ({ page }) => {
  await openLook(page, 'rating');
  for (const adapter of ADAPTERS) {
    const root = rating(page, adapter, 'visit'), third = root.locator('.hw-rating-item').nth(2), picture = async (value: number) => { await radio(root, value).evaluate((node: HTMLInputElement) => node.click()); await page.mouse.move(0, 0); await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); return third.screenshot({ animations: 'disabled' }); };
    await third.scrollIntoViewIfNeeded(); const { x, y, width, height } = (await third.boundingBox())!, inside = async (value: number, side: 'left' | 'right') => { await picture(value); return page.screenshot({ clip: { x: side === 'left' ? x : x + width / 2 + 1, y, width: width / 2 - 1, height }, animations: 'disabled' }); };
    // With 2.5 the left side of the third star looks as in a full one, and the right side as in an empty one.
    expect((await inside(2.5, 'left')).equals(await inside(3, 'left')), `${adapter} left`).toBe(true); expect((await inside(2.5, 'right')).equals(await inside(2, 'right')), `${adapter} right`).toBe(true); expect((await inside(2.5, 'left')).equals(await inside(2, 'left')), `${adapter} filled`).toBe(false);
  }
});

for (const lang of LANGUAGES) test(`[rating-text] a word follows the pointer, returns to the answer and moves nothing (${lang})`, async ({ page }) => {
  const words = lang === 'ar' ? ['سيئة جدًا', 'سيئة', 'مقبولة مع بعض الملاحظات', 'جيدة', 'ممتازة'] : ['Very poor', 'Poor', 'Acceptable, with a few remarks', 'Good', 'Excellent'];
  for (const width of [1100, 320]) {
    await openCase(page, 'rating', { lang, viewport: { width, height: 1200 } });
    for (const adapter of ADAPTERS) {
      const root = rating(page, adapter, 'service'), word = root.locator('.hw-rating-text'), where = `${adapter} at ${width}`, places = () => root.evaluate((field) => [field, ...field.querySelectorAll('label, p')].map((part) => { const { left, top, height } = part.getBoundingClientRect(); return [left, top + window.scrollY, height].map(Math.round).join(); }));
      await page.mouse.move(0, 0); await expect(word, where).toHaveText(words[2]!); await expect(word).toHaveAttribute('aria-hidden', 'true'); const rest = await places();
      for (const [index, text] of words.entries()) { await root.locator('label').nth(index).hover(); await expect(word, where).toHaveText(text); expect(await places(), where).toEqual(rest); }
      await page.mouse.move(0, 0); await expect(word, where).toHaveText(words[2]!); expect(await reported(page, adapter, 'service')).toEqual([]);
      // Beside the stars where there is room, else under them.
      const [text, star] = await Promise.all([box(word), box(root.locator('label').first())]); if (width === 320) expect(text.top, where).toBeGreaterThanOrEqual(star.bottom); else expect(text.top, where).toBeLessThan(star.bottom);
      await root.locator('label').nth(3).click(); await page.mouse.move(0, 0); await expect(word, where).toHaveText(words[3]!);
    }
  }
});

test('[rating-size] one variable gives a star, its cell and its fill their size', async ({ page }) => {
  await openCase(page, 'rating');
  for (const adapter of ADAPTERS) {
    const root = rating(page, adapter, 'service'), score = section(page, adapter).locator('.hw-rating-display').first(), star = (of: Locator) => computed(of, ['mask-size'], '::before');
    for (const [id, size] of [['service', '30px'], ['visit', '40px'], ['page', '20px']] as const) expect(await star(rating(page, adapter, id).locator('label > span').first()), `${adapter} ${id}`).toEqual({ 'mask-size': `${size} auto` });
    expect((await box(score.locator('.hw-rating-star').first())).width, adapter).toBe(20); expect((await box(rating(page, adapter, 'page').locator('label').first())).width, `${adapter} a small star keeps its cell`).toBe(40);
    for (const part of [root, score]) await part.evaluate((node) => (node as HTMLElement).style.setProperty('--hw-rating-star-size', '3rem'));
    expect(await star(root.locator('label > span').first()), adapter).toEqual({ 'mask-size': '48px auto' }); expect((await box(root.locator('label').first())).width, adapter).toBe(56);
    const display = score.locator('.hw-rating-star'); expect((await box(display.first())).width, adapter).toBe(48); expect((await box(display.nth(3).locator('.hw-rating-fill'))).width, `${adapter} half of the fourth`).toBe(24); expect(await star(display.nth(3).locator('.hw-rating-fill')), adapter).toEqual({ 'mask-size': '48px auto' });
  }
});
