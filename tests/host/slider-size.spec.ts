import { expect, test } from '@playwright/test';
import { wear } from './look';
import { qualityCases } from './quality';
import { ADAPTERS, box, openCase, section } from './support';

// Angular sets the value as a property and writes an empty name.
qualityCases('slider-size', { ignoreAttributes: ['value', 'name'] });

for (const adapter of ADAPTERS) test(`slider-size ${adapter} [SLIDER-20] the row of a small slider is 32px high, and the pointer still catches the thumb and the track`, async ({ page }) => {
  await openCase(page, 'slider-size', { adapters: [adapter] });
  for (const theme of ['dga', 'hawiyah'] as const) {
    await wear(page, theme);
    for (const [size, height] of [['sm', 32], ['md', 40]] as const) for (const name of ['one', 'two']) for (const slider of await section(page, adapter).locator(`[data-look="${name} ${size}"] input`).all()) expect((await box(slider)).height, `${theme} ${name} ${size}`).toBe(height);
  }
  // Both sizes answer a press at the same place with the same value.
  const pressed: number[] = []; for (const size of ['sm', 'md']) { const slider = section(page, adapter).locator(`[data-look="one ${size}"] input`), { left, top, width, height } = await box(slider); await page.mouse.click(left + width * 0.75, top + height / 2); pressed.push(Number(await slider.inputValue())); }
  expect(pressed[0]).toBe(pressed[1]); expect(pressed[0]).toBeGreaterThan(70);
});
