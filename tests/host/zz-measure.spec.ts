import { expect, test } from '@playwright/test';
import { doubleTextSize, NARROW } from './request-parts';
import { openCase, section } from './support';

test('measure', async ({ page }) => {
  await openCase(page, 'feedback', { adapters: ['vanilla'], lang: 'ar', viewport: NARROW }); await doubleTextSize(page);
  const root = section(page, 'vanilla').locator('.hw-feedback').first(); await root.locator('.hw-feedback-actions > button').nth(1).click();
  const list = await section(page, 'vanilla').evaluate((node) => [...node.querySelectorAll<HTMLElement>('.fixture-root *')].filter((part) => part.checkVisibility()).map((part) => {
    const held = part.style.cssText; part.style.setProperty('inline-size', 'min-content', 'important'); part.style.setProperty('min-inline-size', '0', 'important'); part.style.setProperty('flex', 'none', 'important'); part.style.setProperty('justify-self', 'start', 'important');
    const width = part.getBoundingClientRect().width; part.style.cssText = held;
    return `${part.localName}.${part.className} ${width.toFixed(1)} (${part.getBoundingClientRect().width.toFixed(1)}) ${(part.textContent ?? '').trim().slice(0, 24)}`;
  }));
  expect(list).toEqual([]);
});
