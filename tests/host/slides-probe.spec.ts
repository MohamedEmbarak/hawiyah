// Temporary: what happens after Back. Never committed.
import { expect, test } from '@playwright/test';
import { openCase } from './support';

for (const adapter of ['angular', 'react', 'vanilla'] as const) test(`probe ${adapter}`, async ({ page }) => {
  await page.addInitScript(() => {
    const log: string[] = []; Object.assign(window, { log }); const note = (what: string) => { log.push(`${Math.round(performance.now())} ${what} y=${Math.round(scrollY)} ${location.hash} height=${document.documentElement?.scrollHeight}`); };
    for (const name of ['popstate', 'hashchange', 'scroll', 'scrollend', 'pageshow', 'pagehide', 'load', 'focusin', 'resize']) addEventListener(name, (event) => note(`${name} ${(event.target as Element).id ?? ''}`), true);
    for (const method of ['pushState', 'replaceState'] as const) { const own = history[method]; history[method] = function (this: History, ...rest: Parameters<History['pushState']>) { note(`${method}(${String(rest[2]).replace(/.*#/, '#')}) ${(new Error().stack ?? '').split('\n').slice(1, 5).map((line) => line.trim().replace(/.*assets./, '').slice(0, 60)).join(' < ')}`); return own.apply(this, rest); }; }
    const to = window.scrollTo.bind(window); window.scrollTo = ((...rest: [ScrollToOptions]) => { note(`scrollTo ${JSON.stringify(rest[0])}`); to(...rest); }) as typeof window.scrollTo;
    note(`start restoration=${history.scrollRestoration}`);
  });
  await openCase(page, 'content-navigation', { adapters: [adapter], viewport: { width: 1280, height: 700 } });
  const link = (id: string) => page.locator(`[data-hw-section="${adapter}-${id}"]`), rest = () => page.waitForTimeout(1500);
  await rest(); await link('documents').click(); await rest(); await link('steps').click(); await rest();
  await page.evaluate((id) => { const node = document.getElementById(id)!; scrollBy({ top: node.getBoundingClientRect().top - 60, behavior: 'instant' }); }, `${adapter}-fees`); await rest();
  await page.evaluate(() => { (window as unknown as { log: string[] }).log.push('--- back'); }); await page.goBack(); await rest();
  const log = await page.evaluate(() => (window as unknown as { log: string[] }).log.filter((line) => !/^\d+ scroll  y/.test(line) || /back/.test(line)));
  expect(log.join('\n')).toBe('');
});
