import { expect, test, type Locator, type Page } from '@playwright/test';
import { wear } from './look';
import { qualityCases } from './quality';
import { inChromium, NARROW, reported, WIDE } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

/* What the segments of a ToggleGroup hold and how they are laid out. LOOK-03 in look.spec.ts holds the colours of every state,
   with the markup of 0.4 in its vanilla case; toggle-group.spec.ts the four adapters against each other. */
// Angular sets `checked` as a property.
qualityCases('toggle-group-options', { ignoreAttributes: ['checked'] });

const id = 'toggle-group-options', languages = ['en', 'ar'] as const, themes = ['dga', 'hawiyah'] as const;
const at = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-look="${name}"]`);
const segments = (page: Page, adapter: Adapter, name: string) => at(page, adapter, name).locator('.hw-toggle-group-list > :is(label, button)');
const boxes = (all: Locator) => all.evaluateAll((nodes) => nodes.map((node) => { const { left, right, top, bottom, width, height } = node.getBoundingClientRect(); return { left, right, top, bottom, width, height }; }));
/** Where the words of a segment stand. */
const textBoxes = (all: Locator) => all.evaluateAll((nodes) => nodes.map((node) => { const range = document.createRange(); range.selectNodeContents([...node.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && child.textContent!.trim())!); const { left, right } = range.getBoundingClientRect(); return { left, right }; }));
/** Between a segment and its bubble, which stands above the segment, or below it when there is no room. */
const gap = (own: { top: number; bottom: number }, label: { top: number; bottom: number }) => Math.max(own.top - label.bottom, label.top - own.bottom);
const rounded = (values: readonly number[]) => [...new Set(values.map((value) => Math.round(value)))];
const said = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[role="status"]')].map((region) => region.textContent!.trim()).filter(Boolean));

for (const adapter of ADAPTERS) {
  for (const lang of languages) test(`${id} ${adapter} [TOGGLE-GROUP-50] an icon stands before the text or alone, and the segment keeps its measured size (${lang})`, async ({ page }) => {
    await openCase(page, id, { adapters: [adapter], lang, viewport: WIDE });
    for (const name of ['icons', 'alone']) {
      const all = segments(page, adapter, name); expect(rounded((await boxes(all)).map(({ height }) => height)), name).toEqual([36]);
      for (const [index, segment] of (await boxes(all)).entries()) {
        const icon = await box(all.nth(index).locator('.hw-icon')); expect(segment.width, name).toBeGreaterThanOrEqual(76); expect([icon.width, icon.height, Math.abs(Math.round((icon.top + icon.bottom - segment.top - segment.bottom) / 2))], name).toEqual([20, 20, 0]);
        if (name === 'alone') expect(Math.abs((icon.left + icon.right - segment.left - segment.right) / 2)).toBeLessThanOrEqual(1);
        else { const text = (await textBoxes(all))[index]!; expect(Math.round(lang === 'ar' ? icon.left - text.right : text.left - icon.right)).toBe(8); }
      }
    }
    await page.setViewportSize(NARROW); for (const name of ['icons', 'alone']) expect(rounded((await boxes(segments(page, adapter, name))).map(({ height }) => height)), name).toEqual([48]);
  });

  for (const lang of languages) test(`${id} ${adapter} [TOGGLE-GROUP-52] a column has segments of one width, joined above and below, with round corners at both ends (${lang})`, async ({ page }) => {
    for (const viewport of [WIDE, NARROW]) {
      await openCase(page, id, { adapters: [adapter], lang, viewport });
      for (const theme of themes) {
        await wear(page, theme);
        for (const [name, joint] of [['column', theme === 'dga' ? 0 : 4], ['column-several', -1]] as const) {
          const all = await boxes(segments(page, adapter, name)), where = `${theme} ${viewport.width} ${name}`; expect([rounded(all.map(({ left }) => left)).length, rounded(all.map(({ width }) => width)).length], where).toEqual([1, 1]);
          expect(all.slice(1).map((segment, index) => Math.round(segment.top - all[index]!.bottom)), where).toEqual([joint, joint]);
          const corners = await segments(page, adapter, name).evaluateAll((nodes) => nodes.map((node) => { const style = getComputedStyle(node); return [style.borderStartStartRadius, style.borderStartEndRadius, style.borderEndEndRadius, style.borderEndStartRadius].map(Number.parseFloat); })), [outer, inner] = [corners[0]![0]!, corners[1]![0]!];
          expect(corners, where).toEqual([[outer, outer, inner, inner], [inner, inner, inner, inner], [inner, inner, outer, outer]]); expect(outer, where).toBeGreaterThan(0);
          // The text starts at the edge where reading starts.
          const texts = await textBoxes(segments(page, adapter, name)); expect(rounded(texts.map((text, index) => lang === 'ar' ? all[index]!.right - text.right : text.left - all[index]!.left)), where).toHaveLength(1);
        }
      }
    }
    await expect(at(page, adapter, 'column').getByRole('radiogroup')).toHaveAttribute('aria-orientation', 'vertical');
  });

  for (const lang of languages) test(`${id} ${adapter} [TOGGLE-GROUP-53] equal columns fill the width of the container on every screen, and a long label wraps in its own (${lang})`, async ({ page }) => {
    for (const viewport of [WIDE, NARROW]) {
      await openCase(page, id, { adapters: [adapter], lang, viewport });
      for (const theme of themes) {
        await wear(page, theme);
        for (const name of ['full', 'full-outline']) {
          const all = await boxes(segments(page, adapter, name)), holder = await box(at(page, adapter, name)), where = `${theme} ${viewport.width} ${name}`, group = await box(at(page, adapter, name).locator('.hw-toggle-group-list'));
          expect([group.left, group.right].map(Math.round), where).toEqual([holder.left, holder.right].map(Math.round)); expect(rounded(all.map(({ top }) => top)), where).toHaveLength(1); expect(rounded(all.map(({ height }) => height)), where).toHaveLength(1);
          expect(Math.max(...all.map(({ width }) => width)) - Math.min(...all.map(({ width }) => width)), where).toBeLessThanOrEqual(1);
          expect(await segments(page, adapter, name).evaluateAll((nodes) => nodes.filter((node) => node.scrollWidth > node.clientWidth + 1).map((node) => node.textContent)), where).toEqual([]);
        }
      }
    }
  });

  test(`${id} ${adapter} [TOGGLE-GROUP-54] an icon alone says its name to a screen reader, and shows it for the pointer and the keyboard`, async ({ page }) => {
    await openCase(page, id, { adapters: [adapter], viewport: WIDE });
    await expect(at(page, adapter, 'alone')).toMatchAriaSnapshot('- radiogroup "View":\n  - radio "List"\n  - radio "Cards" [checked]\n  - radio "Map"'); await expect(at(page, adapter, 'alone-several')).toMatchAriaSnapshot('- group "View":\n  - button "List" [pressed]\n  - button "Cards"\n  - button "Map" [pressed]');
    for (const name of ['alone', 'alone-several']) {
      const all = segments(page, adapter, name), bubble = (index: number) => all.nth(index).locator('.hw-tooltip');
      await expect(bubble(0)).toBeHidden(); await all.nth(0).hover(); await expect(bubble(0)).toBeVisible(); const [own, label] = [await box(all.nth(0)), await box(bubble(0))];
      expect(Math.abs(gap(own, label) - 8), name).toBeLessThanOrEqual(1); expect(Math.abs((own.left + own.right - label.left - label.right) / 2), name).toBeLessThanOrEqual(1);
      // Nothing of the group covers it or cuts it off.
      expect(await bubble(0).evaluate((node) => { const { left, top, width, height } = node.getBoundingClientRect(); (node as HTMLElement).style.pointerEvents = 'auto'; const found = [0.05, 0.5, 0.95].map((part) => document.elementFromPoint(left + width * part, top + height / 2) === node); (node as HTMLElement).style.pointerEvents = ''; return found; }), name).toEqual([true, true, true]);
      await page.mouse.move(0, 0); await expect(bubble(0)).toBeHidden();
    }
    // The radio buttons are one stop, the buttons are three.
    const first = segments(page, adapter, 'alone-several').nth(0); await page.keyboard.press('Shift'); await first.focus(); await expect(first.locator('.hw-tooltip')).toBeVisible(); await page.keyboard.press('Escape'); await expect(first.locator('.hw-tooltip')).toBeHidden(); await expect(first).toBeFocused();
    await page.keyboard.press('ArrowRight'); const second = segments(page, adapter, 'alone-several').nth(1); await expect(second).toBeFocused(); await expect(second.locator('.hw-tooltip')).toBeVisible(); await expect(second).toHaveAttribute('aria-pressed', 'false'); expect(await reported(page, adapter)).toEqual([]);
    const radio = at(page, adapter, 'alone').getByRole('radio', { name: 'Cards' }); await radio.focus(); await expect(segments(page, adapter, 'alone').nth(1).locator('.hw-tooltip')).toBeVisible(); await page.keyboard.press('ArrowRight'); await expect(at(page, adapter, 'alone').getByRole('radio', { name: 'Map' })).toBeChecked(); await expect(segments(page, adapter, 'alone').nth(2).locator('.hw-tooltip')).toBeVisible(); expect(await reported(page, adapter)).toEqual(['map']);
  });

  for (const lang of languages) test(`${id} ${adapter} [TOGGLE-GROUP-55] the arrow keys follow the direction of the text, choose one and walk through several (${lang})`, async ({ page }) => {
    await openCase(page, id, { adapters: [adapter], lang }); const forward = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight', several = segments(page, adapter, 'column-several');
    await page.keyboard.press('Shift'); await several.nth(0).focus(); for (const [key, index] of [['ArrowDown', 1], [forward, 2], [forward, 0], ['End', 2], ['Home', 0], ['ArrowUp', 2]] as const) { await page.keyboard.press(key); await expect(several.nth(index), key).toBeFocused(); }
    expect(await reported(page, adapter)).toEqual([]); await page.keyboard.press('Space'); expect(await reported(page, adapter)).toEqual([['email', 'sms', 'post']]);
    // An option that says why it is unavailable is reached and does nothing.
    const closed = segments(page, adapter, 'several'); await closed.nth(1).focus(); await page.keyboard.press(forward); await expect(closed.nth(2)).toBeFocused(); await expect(closed.nth(2)).toHaveAccessibleDescription(lang === 'ar' ? 'تتاح الخريطة في يناير.' : 'The map opens in January.'); expect((await computed(closed.nth(2), ['outline-style']))['outline-style']).toBe('solid'); await page.keyboard.press('Space'); await closed.nth(2).click({ force: true }); expect(await reported(page, adapter)).toHaveLength(1);
  });

  test(`${id} ${adapter} [TOGGLE-GROUP-56] taking the answer back moves the focus to the first option and says so, and the segments stay where they are`, async ({ page }) => {
    await openCase(page, id, { adapters: [adapter] }); const group = at(page, adapter, 'icons'), clear = group.getByRole('button', { name: 'Clear the view' });
    for (const theme of themes) {
      await wear(page, theme); await group.getByRole('radio', { name: 'Cards' }).check({ force: true }); await expect(clear).toBeVisible(); await expect(clear).toHaveAccessibleDescription('View');
      const before = await boxes(segments(page, adapter, 'icons')), list = await box(group.locator('.hw-toggle-group-list')); expect((await box(clear)).height).toBeGreaterThanOrEqual(24);
      await clear.focus(); await page.keyboard.press('Enter'); await expect(clear).toBeHidden(); await expect(group.getByRole('radio', { name: 'List' })).toBeFocused(); await expect(group.getByRole('radio', { checked: true })).toHaveCount(0); expect(await boxes(segments(page, adapter, 'icons'))).toEqual(before); expect(await box(group.locator('.hw-toggle-group-list'))).toEqual(list); await expect.poll(() => said(page)).toEqual(['The view is cleared']);
    }
    expect((await reported(page, adapter)).filter((value) => value === '')).toEqual(['', '']);
  });

  test(`${id} ${adapter} [TOGGLE-GROUP-57] without :has() and without the top layer, as in Firefox 120, the chosen segment, the focus and the name are seen`, async ({ page }) => {
    await page.route('**/*.css', async (route) => { const response = await route.fetch(); await route.fulfill({ response, body: (await response.text()).replaceAll(':has(', ':hw-unknown(').replaceAll(':popover-open', ':hw-unknown') }); });
    await page.addInitScript(() => { Reflect.deleteProperty(HTMLElement.prototype, 'showPopover'); });
    await openCase(page, id, { adapters: [adapter] }); const all = segments(page, adapter, 'alone'), fill = async (index: number) => (await computed(all.nth(index), ['background-color']))['background-color'];
    expect(await fill(1)).not.toBe(await fill(0)); await page.keyboard.press('Shift'); await all.nth(1).locator('input').focus();
    expect(await computed(all.nth(1).locator('input'), ['outline-style', 'outline-width'])).toEqual({ 'outline-style': 'solid', 'outline-width': '2px' }); expect(await boxes(all.nth(1).locator('input'))).toEqual(await boxes(all.nth(1)));
    const bubble = all.nth(1).locator('.hw-tooltip'); await expect(bubble).toBeVisible(); const [own, label] = [await box(all.nth(1)), await box(bubble)]; expect(Math.abs(gap(own, label) - 8)).toBeLessThanOrEqual(1); expect((await computed(at(page, adapter, 'alone').locator('.hw-toggle-group-list'), ['clip-path']))['clip-path']).toBe('none');
    await page.keyboard.press('ArrowRight'); expect(await fill(2)).not.toBe(await fill(1)); await expect(at(page, adapter, 'alone').getByRole('radio', { name: 'Map' })).toBeChecked();
    // The frame of the outline variant and the grey text of an unavailable option.
    const look = (name: string, index: number, property: string) => computed(segments(page, adapter, name).nth(index), [property]).then((style) => style[property]);
    expect(await look('full-outline', 0, 'border-top-color')).not.toBe(await look('full-outline', 1, 'border-top-color')); expect(await look('icons', 2, 'color')).not.toBe(await look('icons', 0, 'color')); expect(await look('icons', 2, 'cursor')).toBe('not-allowed');
  });

  test(`${id} ${adapter} [TOGGLE-GROUP-58] on touch a tap chooses, and a long press on an icon alone shows its name and chooses nothing`, async ({ page }) => {
    test.skip(!inChromium(page), 'Only Chromium sends touches of a chosen length.');
    await openCase(page, id, { adapters: [adapter] }); const map = segments(page, adapter, 'alone').nth(2), { left, top, width, height } = await box(map), touches = await page.context().newCDPSession(page), radio = at(page, adapter, 'alone').getByRole('radio', { name: 'Map' });
    const touch = (type: 'touchStart' | 'touchEnd') => touches.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x: left + width / 2, y: top + height / 2 }] : [] });
    await touch('touchStart'); await expect(map.locator('.hw-tooltip')).toBeVisible(); await touch('touchEnd'); await page.waitForTimeout(100); await expect(radio).not.toBeChecked(); expect(await reported(page, adapter)).toEqual([]);
    await page.waitForTimeout(500); await map.click(); await expect(radio).toBeChecked();
  });
}

test(`${id} [TOGGLE-GROUP-51] the segments stand where they stood in the markup of 0.4, at every width`, async ({ page }) => {
  await openCase(page, id, { adapters: ['vanilla'], viewport: WIDE });
  for (const theme of themes) {
    await wear(page, theme);
    for (const width of [1280, 577, 576, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const different = await section(page, 'vanilla').evaluate((root) => {
        const differences: string[] = [], words = ['Day', 'Week of the year', 'Month', 'Quarter', 'The whole period of the report'];
        for (const lang of ['ltr', 'rtl']) for (const count of [1, 2, 3, 4, 5]) for (const variant of ['segmented', 'outline']) for (const legend of ['hw-label', 'hw-label hw-sr-only']) for (const kind of ['radio', 'button']) for (const text of ['', '<p class="hw-hint">As in your record</p>', '<p class="hw-hint">As in your record</p><p class="hw-error">Choose one</p>']) {
          const all = words.slice(0, count).map((word, index) => kind === 'radio' ? `<label><input type="radio" name="n" ${index ? '' : 'checked'}>${word}</label>` : `<button class="hw-button" type="button" data-variant="secondary" data-size="md" aria-pressed="${!index}">${word}</button>`).join('');
          const [flat, list] = [all, `<div class="hw-toggle-group-list">${all}</div>`].map((content, index) => {
            const holder = document.createElement('div'); holder.dir = lang; holder.innerHTML = `<fieldset class="hw-toggle-group" data-variant="${variant}"${index ? ' data-orientation="horizontal"' : ''}><legend class="${legend}">Period</legend>${content}${text}</fieldset>`; root.append(holder);
            const from = holder.getBoundingClientRect(), group = holder.firstElementChild!.getBoundingClientRect(), found = [...holder.querySelectorAll('label, button, .hw-hint, .hw-error')].map((node) => { const own = node.getBoundingClientRect(); return [lang === 'rtl' ? from.right - own.right : own.left - from.left, own.top - from.top, node.matches('label, button') ? own.width : 0, own.height].map((value) => Math.round(value * 2) / 2).join(' '); });
            holder.remove(); return [`height ${Math.round(group.height)}`, ...found];
          });
          const name = `${lang} ${count} ${variant} ${legend} ${kind} ${text.length}`; if (JSON.stringify(flat) !== JSON.stringify(list)) differences.push(`${name}: ${flat!.join(' | ')} against ${list!.join(' | ')}`);
        }
        return differences;
      });
      expect(different.slice(0, 5), `${theme} ${width}: ${different.length}`).toEqual([]);
    }
  }
});
