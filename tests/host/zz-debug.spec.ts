import { expect, test } from '@playwright/test';
import { ADAPTERS, openCase, section } from './support';
test('debug the slides', async ({ page }) => {
  await openCase(page, 'print-service', { viewport: { width: 718, height: 1047 }, lang: 'ar', mode: 'dark' });
  await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
  const out: unknown[] = [];
  for (const adapter of ADAPTERS) out.push(await section(page, adapter).evaluate((root) => {
    const box = (node: Element) => { const { left, right, top, bottom } = node.getBoundingClientRect(); return [left, right, top, bottom].map(Math.round).join(' '); };
    const track = root.querySelector('.hw-carousel-track')!, style = getComputedStyle(track);
    return { root: box(root), viewport: box(root.querySelector('.hw-carousel-viewport')!), track: box(track), slides: [...track.children].map(box), transform: style.transform, transition: style.transition, display: style.display, columns: style.gridTemplateColumns, print: matchMedia('print').matches, animations: document.getAnimations().length };
  }));
  await page.waitForTimeout(700);
  for (const adapter of ADAPTERS) out.push(await section(page, adapter).evaluate((root) => { const track = root.querySelector('.hw-carousel-track')!; return getComputedStyle(track).transform + ' ' + Math.round(track.getBoundingClientRect().left); }));
  expect(JSON.stringify(out, null, 1)).toBe('');
});
