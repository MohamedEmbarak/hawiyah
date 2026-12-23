import { expect, test } from '@playwright/test';
import { openFixture } from './style-fixture';

const list = (count: number, style = '') => `<div class="hw-combobox"${style ? ` style="${style}"` : ''}><input class="hw-input" aria-label="Component"><ul class="hw-listbox" role="listbox" aria-label="Components">${
  Array.from({ length: count }, (_, index) => `<li class="hw-option" role="option" aria-selected="${index === 1}"${index === 2 ? ' data-active' : ''}>Option ${index}</li>`).join('')}</ul></div>`;

for (const lang of ['en', 'ar'] as const)
  test(`an option row is as tall as a control, and the variable sizes the list (${lang})`, async ({ page }) => {
    await openFixture(page, list(12) + '<div style="block-size:22rem"></div>' + list(12, '--hw-listbox-max-block-size: 10rem'), { lang });
    const [first, second] = await page.locator('.hw-listbox').evaluateAll(nodes => nodes.map(node => {
      const control = parseFloat(getComputedStyle(node.parentElement!.querySelector('.hw-input')!).minBlockSize);
      const rows = [...node.querySelectorAll('.hw-option')].map(option => option.getBoundingClientRect().height);
      return { control, rows, list: node.getBoundingClientRect().height, rem: parseFloat(getComputedStyle(document.documentElement).fontSize) };
    }));
    for (const row of first!.rows) expect(row).toBeCloseTo(first!.control, 1);
    expect(first!.control).toBeCloseTo(40, 1);
    expect(first!.list).toBeCloseTo(18 * first!.rem, 1);
    expect(second!.list).toBeCloseTo(10 * second!.rem, 1);
  });
