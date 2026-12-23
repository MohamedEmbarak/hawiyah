import { expect, test, type Page } from '@playwright/test';
import { wear } from './look';
import { qualityCases } from './quality';
import { NARROW, reported, WIDE } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

/* The answer of a Rating. LOOK-03 in look.spec.ts holds the colours of every state. */
// Angular sets `checked` as a property.
qualityCases('rating', { ignoreAttributes: ['checked'] });

const id = 'rating', at = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-look="${name}"]`);
const boxes = (page: Page, adapter: Adapter, name: string) => at(page, adapter, name).locator('label').evaluateAll((stars) => stars.map((star) => { const { left, top, width, height } = star.getBoundingClientRect(); return [left, top, width, height].map(Math.round); }));
/** Whether the fourth star has the colour of the first one. */
const fourth = (page: Page, adapter: Adapter) => at(page, adapter, 'answer').locator('label > span').evaluateAll((stars) => getComputedStyle(stars[3]!).color === getComputedStyle(stars[0]!).color);
const said = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[role="status"]')].map((region) => region.textContent!.trim()).filter(Boolean));

for (const adapter of ADAPTERS) {
  test(`${id} ${adapter} [RATING-50] a screen reader hears the question, what is chosen, and that an answer is required`, async ({ page }) => {
    await openCase(page, id, { adapters: [adapter] });
    await expect(at(page, adapter, 'answer')).toMatchAriaSnapshot('- radiogroup "How was the service?":\n  - text: How was the service?\n  - radio "1 of 5"\n  - radio "2 of 5"\n  - radio "3 of 5" [checked]\n  - radio "4 of 5"\n  - radio "5 of 5"\n  - button "Clear the answer"\n  - paragraph: Your answer has no name on it.');
    const required = at(page, adapter, 'error').getByRole('radiogroup', { name: 'How was the service?' }); await expect(required).toHaveAttribute('aria-required', 'true'); await expect(required).toHaveAccessibleDescription('Choose a number of stars');
    const first = required.getByRole('radio', { name: '1 of 5' }), message = () => first.evaluate((radio: HTMLInputElement) => radio.validationMessage); expect(await message()).toBe('Choose from one to five stars'); await required.getByRole('radio', { name: '4 of 5' }).check({ force: true }); expect(await message()).toBe('');
    for (const name of ['open', 'read-only', 'disabled', 'error']) await expect(at(page, adapter, name).getByRole('button'), name).toHaveCount(0);
  });

  for (const lang of ['en', 'ar'] as const) test(`${id} ${adapter} [RATING-51] taking the answer back moves the focus to the first star and says so, and the stars stay where they are (${lang})`, async ({ page }) => {
    for (const viewport of [WIDE, NARROW]) {
      await openCase(page, id, { adapters: [adapter], lang, viewport }); const group = at(page, adapter, 'answer'), clear = group.locator('.hw-choice-clear'), chosen = group.locator('input:checked'), before = await boxes(page, adapter, 'answer');
      expect((await box(clear)).height).toBeGreaterThanOrEqual(24); await page.keyboard.press('Shift'); await chosen.focus(); await page.keyboard.press('Tab'); await expect(clear).toBeFocused(); await page.keyboard.press('Enter');
      await expect(clear).toBeHidden(); await expect(chosen).toHaveCount(0); await expect(group.locator('input').first()).toBeFocused(); expect(await boxes(page, adapter, 'answer')).toEqual(before); expect(await reported(page, adapter)).toEqual([0]);
      await expect.poll(() => said(page)).toEqual([lang === 'ar' ? 'مسحت الإجابة' : 'The answer is cleared']);
      // The first arrow key gives an answer again, and with it the way back.
      await page.keyboard.press('ArrowDown'); await expect(group.locator('input').nth(1)).toBeChecked(); await expect(clear).toBeVisible(); expect(await reported(page, adapter)).toEqual([0, 2]);
    }
  });

  test(`${id} ${adapter} [RATING-52] without :has(), as in Firefox 120, the stars up to the answer, the focus, the error and an unavailable answer are seen`, async ({ page }) => {
    await page.route('**/*.css', async (route) => { const response = await route.fetch(); await route.fulfill({ response, body: (await response.text()).replaceAll(':has(', ':hw-unknown(') }); });
    await openCase(page, id, { adapters: [adapter] });
    for (const theme of ['dga', 'hawiyah'] as const) {
      await wear(page, theme); const color = async (name: string, star: number, property = 'color') => (await computed(at(page, adapter, name).locator('label > span').nth(star), [property]))[property], fill = async (name: string, star: number) => (await computed(at(page, adapter, name).locator('label').nth(star), ['background-color']))['background-color'];
      await at(page, adapter, 'answer').locator('input').nth(2).check({ force: true }); await page.mouse.move(0, 0);
      const filled = await color('answer', 2); await expect.poll(() => color('answer', 0), theme).toBe(filled); await expect.poll(() => color('answer', 3), theme).not.toBe(filled); expect(await fill('answer', 0), theme).toBe(await fill('answer', 2)); expect(await fill('answer', 3), theme).not.toBe(await fill('answer', 2));
      expect(await color('disabled', 1), theme).not.toBe(filled); expect(await color('read-only', 1), theme).toBe(filled); expect(await fill('read-only', 1), theme).not.toBe(await fill('answer', 1));
      expect(await color('error', 0, '-webkit-text-stroke-color'), theme).not.toBe(await color('open', 0, '-webkit-text-stroke-color'));
    }
    const radio = at(page, adapter, 'answer').locator('input').nth(2); await page.keyboard.press('Shift'); await radio.focus(); expect(await computed(radio, ['outline-style', 'outline-width'])).toEqual({ 'outline-style': 'solid', 'outline-width': '2px' }); expect(await box(radio)).toEqual(await box(at(page, adapter, 'answer').locator('label').nth(2)));
    await page.keyboard.press('ArrowDown'); await expect.poll(() => fourth(page, adapter)).toBe(true);
  });
}
