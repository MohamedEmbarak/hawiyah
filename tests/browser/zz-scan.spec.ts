import { expect, test } from '@playwright/test';
test('scan', async ({ page }) => {
  test.setTimeout(600_000);
  await page.setViewportSize({ width: 320, height: 900 });
  const lines = new Set<string>();
  await page.goto('/#overview');
  const views = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#"]')].map((link) => link.getAttribute('href')!))]);
  lines.add(`views ${views.join(' ')}`);
  for (const view of views) {
    await page.goto(`/${view}`); await page.waitForTimeout(300);
    for (const line of await page.evaluate(() => {
      document.documentElement.dataset.hwDensity = 'auto';
      for (const node of document.querySelectorAll('body [data-hw-density]')) node.removeAttribute('data-hw-density');
      return [...document.querySelectorAll<HTMLElement>('input:not([type="checkbox"], [type="radio"], [type="hidden"], [type="file"], [type="range"]), textarea, select')].flatMap((node) => {
        const text = parseFloat(getComputedStyle(node).fontSize), height = Math.round((node.closest('.hw-tag-input') ?? node).getBoundingClientRect().height);
        return text < 16 || (height && height < 44) ? [`${node.localName}.${node.className} in ${node.parentElement!.className} text ${text} height ${height}`] : [];
      });
    })) lines.add(`${view}: ${line}`);
  }
  expect([...lines]).toEqual([]);
});
