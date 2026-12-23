import { expect, test } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { openCase } from './support';
const ids = readdirSync(new URL('../../apps/fixture-host/src/cases/', import.meta.url)).filter((name) => name.endsWith('.ts')).map((name) => name.slice(0, -3));
test('scan', async ({ page }) => {
  test.setTimeout(600_000);
  const lines = new Set<string>();
  for (const id of ids) {
    try { await openCase(page, id, { density: 'auto', viewport: { width: 320, height: 900 } }); } catch (error) { lines.add(`${id}: ${(error as Error).message.slice(0, 200)}`); continue; }
    for (const line of await page.locator('#fixture').evaluate((root) => [...root.querySelectorAll<HTMLElement>('input:not([type="checkbox"], [type="radio"], [type="hidden"], [type="file"], [type="range"]), textarea, select')].flatMap((node) => {
      const text = parseFloat(getComputedStyle(node).fontSize), height = Math.round((node.closest('.hw-tag-input') ?? node).getBoundingClientRect().height);
      return text < 16 || (height && height < 44) ? [`${node.localName}.${node.className} in ${node.parentElement!.className} text ${text} height ${height}`] : [];
    }))) lines.add(`${id}: ${line}`);
  }
  expect([...lines]).toEqual([]);
});
