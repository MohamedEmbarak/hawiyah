import { expect, test } from '@playwright/test';
import { getRangeMidpoint } from '../../packages/core/src/slider';
import { qualityCases } from './quality';
import { ADAPTERS, box, keyboardFocus, openCase, paintedColour, section, type Adapter } from './support';
import { besideThumb, centre, drag, EDGE, painted, reported, THUMB } from './sliders';

// slider: what a browser draws of a Slider and what the pointer and the keys do in it. The adapters of the case hold the same
// five sliders.
const LANGUAGES = ['en', 'ar'] as const;
const control = (page: Parameters<typeof section>[0], adapter: Adapter, id: string) => page.locator(`#${adapter}-${id}`);
const near = (value: number, wanted: number, what: string, reach = 1.5) => expect(Math.abs(value - wanted), `${what}: ${value} instead of ${wanted}`).toBeLessThanOrEqual(reach);

// React hands the current value to the attribute too, the other adapters only to the property.
qualityCases('slider', { ignoreAttributes: ['value'] });

for (const lang of LANGUAGES) test(`[slider-fill] the filled part reaches from the start of the scale, or from the origin, to the thumb (${lang})`, async ({ page }) => {
  await openCase(page, 'slider', { lang });
  for (const adapter of ADAPTERS) {
    const { width } = await box(control(page, adapter, 'volume')), at = (share: number) => THUMB / 2 + share * (width - THUMB), reach = THUMB / 2 + EDGE;
    const [start, end] = await painted(page, control(page, adapter, 'volume')); near(start, 0, `${adapter} start`, 3); near(end, at(0.5) + reach, `${adapter} thumb`);
    const [origin, thumb] = await painted(page, control(page, adapter, 'change')); near(origin, at(0.5), `${adapter} origin`); near(thumb, at(0.7) + reach, `${adapter} thumb after the origin`);
    await control(page, adapter, 'change').fill('-6'); const [back, zero] = await painted(page, control(page, adapter, 'change')); near(back, at(0.2) - reach, `${adapter} thumb before the origin`); near(zero, at(0.5), `${adapter} end at the origin`);
    await control(page, adapter, 'volume').fill('100'); near((await painted(page, control(page, adapter, 'volume')))[1], width, `${adapter} end of the scale`, 3);
  }
});

for (const lang of LANGUAGES) test(`[slider-value] the value stays over the thumb and inside the width, and moves nothing (${lang})`, async ({ page }) => {
  await openCase(page, 'slider', { lang, viewport: { width: 420, height: 900 } });
  for (const adapter of ADAPTERS) {
    const input = control(page, adapter, 'rent'), output = section(page, adapter).locator('.hw-field[data-value-placement="thumb"] > output'), field = section(page, adapter).locator('.hw-field[data-value-placement="thumb"]'), { height } = await box(field);
    for (const value of [1000, 5000, 9000]) {
      await input.fill(String(value)); await expect(output).toContainText(String(value));
      const track = await box(input), bubble = await box(output), thumb = await centre(input), where = `${adapter} at ${value}`, begins = lang === 'ar' ? value === 9000 : value === 1000;
      if (value === 5000) near((bubble.left + bubble.right) / 2, thumb.x, `${where} centre`); else near(begins ? bubble.left : bubble.right, begins ? track.left : track.right, `${where} end`, 11);
      expect(bubble.left, where).toBeGreaterThanOrEqual(track.left - 0.5); expect(bubble.right, where).toBeLessThanOrEqual(track.right + 0.5); expect(bubble.bottom, where).toBeLessThanOrEqual(thumb.y - THUMB / 2 - EDGE);
      expect((await box(field)).height, where).toBe(height);
    }
    // Beside the label it ends with the line, and the label keeps the rest of it.
    const beside = await box(section(page, adapter).locator('.hw-field[data-value-placement="label"] > output').first()), label = await box(section(page, adapter).locator('.hw-field[data-value-placement="label"] > .hw-label').first()), track = await box(control(page, adapter, 'volume'));
    near(lang === 'ar' ? beside.left : beside.right, lang === 'ar' ? track.left : track.right, `${adapter} beside the label`); expect(beside.top).toBeLessThan(label.bottom); expect(label.top).toBeLessThan(beside.bottom);
  }
});

for (const lang of LANGUAGES) test(`[slider-marks] a mark stands where the thumb stands at its value, and its text stays inside the width (${lang})`, async ({ page }) => {
  for (const width of [700, 320]) {
    await openCase(page, 'slider', { lang, viewport: { width, height: 900 } });
    for (const adapter of ADAPTERS) {
      const input = control(page, adapter, 'place'), marks = section(page, adapter).locator('.hw-slider-mark'), track = await box(input), values = [0, 25, 50, 100];
      for (const [index, value] of values.entries()) near((await box(marks.nth(index))).left, (await centre(input, value)).x, `${adapter} mark ${value}`);
      const shown = await marks.locator('.hw-slider-mark-label').evaluateAll((labels) => labels.filter((label) => (label as HTMLElement).checkVisibility()).map((label) => label.getBoundingClientRect()).map(({ left, right }) => ({ left, right })));
      expect(shown, `${adapter} at ${width}`).toHaveLength(width === 320 ? 2 : 3);
      for (const label of shown) { expect(label.left).toBeGreaterThanOrEqual(track.left - 0.5); expect(label.right).toBeLessThanOrEqual(track.right + 0.5); }
      const inOrder = [...shown].sort((a, b) => a.left - b.left); for (const [index, label] of inOrder.slice(1).entries()) expect(label.left, `${adapter} texts at ${width}`).toBeGreaterThan(inOrder[index]!.right);
      // The first text begins at the end of the track, the last one ends at the other.
      near(inOrder[0]!.left, track.left, `${adapter} first text`, THUMB / 2); near(inOrder.at(-1)!.right, track.right, `${adapter} last text`, THUMB / 2);
    }
  }
});

for (const lang of LANGUAGES) test(`[slider-ring] the focus ring lies around the thumb and is whole at both ends of the scale (${lang})`, async ({ page }) => {
  await openCase(page, 'slider', { lang });
  for (const adapter of ADAPTERS) {
    const input = control(page, adapter, 'volume'), ring = await paintedColour(page, await input.evaluate((node) => getComputedStyle(node).getPropertyValue('--hw-color-focus-contrast').trim()));
    for (const key of ['Home', 'End']) {
      await keyboardFocus(page, input); await page.keyboard.press(key); await expect(input).toHaveValue(key === 'Home' ? '0' : '100');
      // 1px of the thumb, 2px of distance and a line of 2px.
      expect(await besideThumb(page, input, THUMB / 2 + EDGE + 3), `${adapter} at ${key}`).toEqual([ring, ring]);
      await input.blur(); expect(await besideThumb(page, input, THUMB / 2 + EDGE + 3), `${adapter} at ${key} without focus`).not.toContain(ring);
    }
  }
});

for (const adapter of ADAPTERS) {
  test(`[slider-commit] ${adapter}: a finished change is reported once at the release, after the values on the way`, async ({ page }) => {
    await openCase(page, 'slider', { adapters: [adapter] });
    const volume = control(page, adapter, 'volume'); await drag(page, volume, 50, 70, 80);
    const calls = await reported(page, adapter, 'volume'); expect(calls.at(-1)).toEqual(['commit', 80]); expect(calls.at(-2)).toEqual(['value', 80]); expect(calls.filter(([kind]) => kind === 'commit')).toHaveLength(1); expect(calls.length).toBeGreaterThan(2);
    // A movement that ends where it began is none, and each key is one.
    await drag(page, volume, 80, 60, 80); expect((await reported(page, adapter, 'volume')).filter(([kind]) => kind === 'commit')).toEqual([]);
    await volume.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Home'); expect(await reported(page, adapter, 'volume')).toEqual([['value', 85], ['commit', 85], ['value', 0], ['commit', 0]]);
  });

  test(`[slider-stops] ${adapter}: a thumb that is dragged stands at marks only, and its change is reported once`, async ({ page }) => {
    await openCase(page, 'slider', { adapters: [adapter] });
    const place = control(page, adapter, 'place'), start = await centre(place, 50); await expect(place).toHaveAttribute('aria-valuetext', 'Town');
    await page.mouse.move(start.x, start.y); await page.mouse.down();
    for (const [value, stop] of [[60, 50], [70, 50], [80, 100], [90, 100]] as const) { const { x, y } = await centre(place, value); await page.mouse.move(x, y, { steps: 4 }); await expect(place).toHaveValue(String(stop)); }
    await page.mouse.up(); await expect(place).toHaveValue('100'); await expect(place).toHaveAttribute('aria-valuetext', 'Large city'); expect(await reported(page, adapter, 'place')).toEqual([['value', 100], ['commit', 100]]);
    // Back at the first mark within one movement: nothing is finished.
    await drag(page, place, 100, 40, 100); expect((await reported(page, adapter, 'place')).filter(([kind]) => kind === 'commit')).toEqual([]);
    await drag(page, place, 100, 10); expect((await reported(page, adapter, 'place')).at(-1)).toEqual(['commit', 0]);
  });

  test(`[slider-fixed] ${adapter}: a read-only thumb follows neither the pointer nor a key, and takes the focus`, async ({ page }) => {
    await openCase(page, 'slider', { adapters: [adapter] });
    const fixed = control(page, adapter, 'fixed'); await drag(page, fixed, 30, 80); await fixed.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('End');
    await expect(fixed).toHaveValue('30'); await expect(fixed).toBeFocused(); expect(await reported(page, adapter, 'fixed')).toEqual([]);
  });
}

for (const lang of LANGUAGES) test(`[slider-keys] the keys go from mark to mark in the direction in which the browser moves a thumb (${lang})`, async ({ page }) => {
  await openCase(page, 'slider', { lang });
  for (const adapter of ADAPTERS) {
    const volume = control(page, adapter, 'volume'), place = control(page, adapter, 'place'), way: Record<string, [free: number, marks: number]> = {};
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']) {
      way[key] = [0, 0];
      for (const [index, input] of [volume, place].entries()) { await input.fill('50'); await input.press(key); way[key]![index] = Math.sign(Number(await input.inputValue()) - 50); }
      expect(way[key]![1], `${adapter} ${key}`).toBe(way[key]![0]);
    }
    expect(way.ArrowRight![0], adapter).toBe(lang === 'ar' ? -1 : 1); await place.fill('50'); await place.press('ArrowDown'); await expect(place).toHaveValue('25');
  }
});

test('[slider-start] a slider without a value starts where the browser would put it', async ({ page }) => {
  await openCase(page, 'slider', { adapters: ['vanilla'] });
  const scales = [[0, 100, 1], [0, 5, 1], [1, 10, 1], [0, 1, 0.1], [0, 0.7, 0.1], [-3, 4, 0.5], [0, 10, 3], [0, 10, 4], [0, 10, 20], [-20, 20, 5], [0.1, 0.8, 0.1], [0, 5, 'any'], [0, 5, 0], [9, 1, 1], [4, 4, 1]] as const;
  const found = await page.evaluate((list) => list.map(([min, max, step]) => { const input = document.createElement('input'); input.type = 'range'; Object.entries({ min, max, step }).forEach(([name, value]) => input.setAttribute(name, String(value))); return input.valueAsNumber; }), scales);
  expect(scales.map(([min, max, step]) => getRangeMidpoint(min, max, step))).toEqual(found);
});
