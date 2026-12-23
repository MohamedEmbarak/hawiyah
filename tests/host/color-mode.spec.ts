// color-mode: `data-hw-mode="system"` has the colours of "light" or of "dark", as the device says, and follows the device while
// the page is open. A page without the attribute is light on every device, and so is paper.
import { expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { CONTENT_POLICY, serve, watch } from './serve';
import { middleRow, openCase, section, type OpenOptions } from './support';

type Mode = NonNullable<OpenOptions['mode']>;
type Device = 'light' | 'dark';
/** Between them these cases show every control, the fields, the tracks, the ring of the steps, the panels and the footer. */
const CASES = ['LOOK-01', 'LOOK-02', 'LOOK-03', 'busy-motion', 'METER-03', 'step-progress-views', 'summary-list', 'confirmation-panel', 'results-view', 'error-summary', 'date-fields', 'print-service'];

/** Without motion a colour is there at once. */
const device = (page: Page, colorScheme: Device) => page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
/** Writes the attribute on the four adapters, or takes it away. `inner` stands on a part inside them, which is a surface of its
 * own: a colour of the page that is inherited has been computed outside. */
const wear = (page: Page, mode: Mode | null, inner: Mode | null = null) => page.evaluate(([outside, inside]) => {
  const write = (selector: string, value: string | null | undefined) => { for (const node of document.querySelectorAll(selector)) if (value) node.setAttribute('data-hw-mode', value); else node.removeAttribute('data-hw-mode'); };
  write('section[data-adapter]', outside); write('.fixture-root', inside);
  for (const node of document.querySelectorAll<HTMLElement>('.fixture-root')) node.style.cssText = 'background: var(--hw-color-canvas); color: var(--hw-color-text)';
}, [mode, inner]);
/** What has a colour in the four adapters, also the marks before and after an element, as the browser computes it. `outer`
 * leaves out what has the colours of a mode only where a theme begins, when the browser does not know light-dark(): a part with a
 * theme of its own, and a tab, whose colour the default theme sets. */
const colours = (page: Page, outer = false) => page.evaluate((skip) => {
  const properties = ['color', 'background-color', 'background-image', 'border-block-start-color', 'border-inline-start-color', 'border-block-end-color', 'outline-color', 'box-shadow', 'fill', 'stroke', 'caret-color', 'accent-color', 'text-decoration-color'];
  return [...document.querySelectorAll('.fixture-root *')].filter((node) => !skip || !node.closest('.fixture-root :is([data-hw-theme], .hw-tab)')).flatMap((node, index) => ['', '::before', '::after', '::placeholder'].flatMap((pseudo) => {
    const style = getComputedStyle(node, pseudo || null);
    if (pseudo && pseudo !== '::placeholder' && ['none', 'normal'].includes(style.content)) return [];
    return [`${index} ${node.closest('[data-adapter]')!.getAttribute('data-adapter')} ${node.localName}.${node.getAttribute('class')}${pseudo}: ${properties.map((name) => style.getPropertyValue(name)).join(' | ')}`];
  }));
}, outer);
/** The first elements whose colours are not the expected ones. */
const others = (found: string[], expected: string[]) => { expect(found.length).toBe(expected.length); return found.filter((line, index) => line !== expected[index]).slice(0, 5); };

for (const id of CASES) {
  test(`[mode-system] ${id}: "system" is light on a light device and dark on a dark one, also when the device changes`, async ({ page }) => {
    await device(page, 'light');
    await openCase(page, id, { mode: 'light' });
    const light = await colours(page);
    await wear(page, 'dark');
    const dark = await colours(page);
    expect(others(dark, light).length, 'the two modes differ').toBeGreaterThan(0);
    await wear(page, 'system');
    // The same page, without a reload, on one device after the other.
    for (const [scheme, expected] of [['light', light], ['dark', dark], ['light', light]] as const) {
      await device(page, scheme);
      expect(others(await colours(page), expected), `"system" on a ${scheme} device`).toEqual([]);
    }
    await device(page, 'dark');
    for (const [mode, expected] of [['light', light], ['dark', dark], [null, light]] as const) {
      await wear(page, mode);
      expect(others(await colours(page), expected), `${mode ?? 'no attribute'} on a dark device`).toEqual([]);
    }
  });

  test(`[mode-inner] ${id}: a part of the page has the mode that stands on it`, async ({ page }) => {
    await device(page, 'dark');
    await openCase(page, id);
    await wear(page, 'light');
    const light = await colours(page);
    await wear(page, 'dark');
    const dark = await colours(page);
    for (const [outside, inside, expected] of [['system', 'light', light], ['dark', 'light', light], ['light', 'system', dark], ['light', 'dark', dark], ['dark', 'system', dark]] as const) {
      await wear(page, outside, inside);
      expect(others(await colours(page), expected), `"${inside}" inside "${outside}"`).toEqual([]);
    }
    await device(page, 'light');
    for (const [outside, inside, expected] of [['dark', 'system', light], ['system', 'dark', dark]] as const) {
      await wear(page, outside, inside);
      expect(others(await colours(page), expected), `"${inside}" inside "${outside}" on a light device`).toEqual([]);
    }
  });

  test(`[mode-old] ${id}: a browser without light-dark() has the same colours`, async ({ page }) => {
    await device(page, 'light');
    await openCase(page, id, { mode: 'dark' });
    const dark = await colours(page, true);
    // The page as such a browser reads it: the condition names a function that no browser knows.
    let changed = 0;
    await page.route(/\.css(\?|$)/u, async (route) => {
      const response = await route.fetch(), text = await response.text();
      await route.fulfill({ response, body: text.replace(/(@supports (?:not )?\(color: ?)light-dark\([^()]*\)/gu, (_, condition: string) => { changed += 1; return `${condition}hw-unknown(white, black)`; }) });
    });
    await openCase(page, id, { mode: 'light' });
    expect(changed, 'conditions in the stylesheet').toBeGreaterThan(5);
    const light = await colours(page, true);
    await wear(page, 'dark');
    expect(others(await colours(page, true), dark), '"dark"').toEqual([]);
    await wear(page, 'system');
    expect(others(await colours(page, true), light), '"system" on a light device').toEqual([]);
    await device(page, 'dark');
    expect(others(await colours(page, true), dark), '"system" on a dark device').toEqual([]);
    await wear(page, 'system', 'light');
    expect(others(await colours(page, true), light), '"light" inside "system"').toEqual([]);
  });
}

test('[mode-paper] a page that follows the device is light on paper', async ({ page }) => {
  await device(page, 'dark');
  await openCase(page, 'LOOK-01', { mode: 'light' });
  await page.emulateMedia({ media: 'print' });
  const light = await colours(page);
  await wear(page, 'system');
  expect(others(await colours(page), light)).toEqual([]);
  await expect(section(page, 'vanilla')).toHaveCSS('color-scheme', 'light');
});

test('[mode-loader] the loader shows one picture, that of the nearest mode', async ({ page }) => {
  await openCase(page, 'busy-motion', { adapters: ['vanilla'] });
  await page.locator('.fixture-root').evaluate((root) => { root.innerHTML = '<span class="hw-brand-loader" role="status"><span class="hw-brand-loader-light">light</span><span class="hw-brand-loader-dark">dark</span></span>'; });
  for (const [scheme, outside, inside, expected] of [['light', 'system', null, 'light'], ['dark', 'system', null, 'dark'], ['dark', null, null, 'light'], ['light', 'dark', null, 'dark'], ['dark', 'dark', 'light', 'light'], ['dark', 'light', 'system', 'dark'], ['light', 'dark', 'system', 'light']] as const) {
    await device(page, scheme); await wear(page, outside, inside);
    expect(await page.locator('.hw-brand-loader').evaluate((node) => [...node.children].filter((child) => getComputedStyle(child).display !== 'none').map((child) => child.textContent)), `"${outside}", inside "${inside}", on a ${scheme} device`).toEqual([expected]);
  }
});

test('[mode-footer] the links of the footer keep their full colour in dark, where the source is too faint', async ({ page }) => {
  await device(page, 'dark');
  await openCase(page, 'print-service', { adapters: ['vanilla'], mode: 'light' });
  const link = page.locator('.hw-portal-footer .hw-portal-footer-group a').first();
  await link.hover();
  for (const [outside, inside, expected] of [['light', null, '0.8'], ['dark', null, '1'], ['system', null, '1'], ['dark', 'light', '0.8'], [null, null, '0.8']] as const) {
    await wear(page, outside, inside);
    await expect(link, `"${outside}", inside "${inside}"`).toHaveCSS('opacity', expected);
  }
});

// The guide moves from docs/unreleased to docs with the release.
const guide = readFileSync(['unreleased/guides', 'guides'].map((folder) => new URL(`../../docs/${folder}/theming.md`, import.meta.url)).find((file) => existsSync(file))!, 'utf8').replaceAll('\r\n', '\n');
/** A listing of the guide by its title; the last one when several have it. */
const listing = (title: string) => guide.split(`title="${title}"\n`).at(-1)!.split('\n```')[0]!;

test('[mode-choice] the script of the guide shows the choice of the reader before the page is painted, under a content policy', async ({ page, context }) => {
  const styles = new URL('../../packages/styles/dist/', import.meta.url), head = guide.split('title="index.html"\n').map((part) => part.split('\n```')[0]!).find((part) => part.startsWith('<head>'))!;
  const server = await serve((path) => {
    if (path === '/') return `<!doctype html><html lang="en" data-hw-mode="system">${head}<body><button class="hw-button" type="button">Continue</button></body></html>`;
    if (path === '/colour-mode.js') return listing('public/colour-mode.js');
    const file = new URL(path.slice(1), styles);
    return existsSync(file) ? readFileSync(file) : undefined;
  }, () => ({ 'content-security-policy': CONTENT_POLICY }));
  const bars = () => page.evaluate(() => [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].filter((bar) => matchMedia(bar.media).matches).map((bar) => bar.content));
  try {
    const problems = await watch(page);
    // What the attribute says when the first element of the page is there.
    await page.addInitScript(() => { const seen = new MutationObserver(() => { if (!document.body) return; Object.assign(window, { modeAtStart: document.documentElement.dataset.hwMode }); seen.disconnect(); }); seen.observe(document, { childList: true, subtree: true }); });
    const start = () => page.evaluate(() => (window as unknown as { modeAtStart: string }).modeAtStart);
    await device(page, 'light');
    await page.goto(server.address);
    expect([await start(), await bars()], 'without a choice the page is as the server wrote it').toEqual(['system', ['#ffffff']]);
    await device(page, 'dark');
    expect(await bars()).toEqual(['#1f2a37']);
    for (const [mode, scheme, bar] of [['light', 'dark', '#ffffff'], ['dark', 'light', '#1f2a37'], ['system', 'dark', '#1f2a37'], ['system', 'light', '#ffffff']] as const) {
      await device(page, scheme);
      await page.evaluate((value) => (window as unknown as { chooseMode(mode: string): void }).chooseMode(value), mode);
      const shown = async () => [await page.locator('html').getAttribute('data-hw-mode'), await bars(), await page.locator('html').evaluate((node) => { const probe = document.createElement('i'); probe.style.color = 'var(--hw-color-surface)'; node.append(probe); const { color } = getComputedStyle(probe); probe.remove(); return color; })];
      const expected = [mode, [bar], bar === '#ffffff' ? 'rgb(255, 255, 255)' : 'rgb(31, 42, 55)'];
      expect(await shown(), `"${mode}" on a ${scheme} device`).toEqual(expected);
      await page.reload();
      expect(await start(), 'kept for the next page').toBe(mode);
      expect(await shown(), 'after a reload').toEqual(expected);
    }
    expect((await context.cookies()).map(({ name, value, path, sameSite }) => ({ name, value, path, sameSite }))).toEqual([{ name: 'colour-mode', value: 'system', path: '/', sameSite: 'Lax' }]);
    expect(await problems()).toEqual([]);
  } finally { await server.close(); }
});

test('[mode-brand] a brand of the application writes both colours once, and follows the three modes and paper', async ({ page }) => {
  await openCase(page, 'density', { adapters: ['vanilla'], mode: 'light' });
  await page.addStyleTag({ content: listing('src/agency-theme.css') });
  await section(page, 'vanilla').evaluate((node) => node.setAttribute('data-hw-theme', 'custom'));
  const button = page.locator('.hw-button').first(), light = 'rgb(23, 84, 166)', dark = 'rgb(138, 180, 240)';
  for (const [scheme, outside, inside, expected] of [['dark', 'light', null, light], ['light', 'dark', null, dark], ['light', 'system', null, light], ['dark', 'system', null, dark], ['dark', 'system', 'light', light], ['dark', 'light', 'system', dark]] as const) {
    await device(page, scheme); await wear(page, outside, inside);
    await expect(button, `"${outside}", inside "${inside}", on a ${scheme} device`).toHaveCSS('background-color', expected);
  }
  await wear(page, 'system'); await page.emulateMedia({ media: 'print' });
  expect(await section(page, 'vanilla').evaluate((node) => { const probe = document.createElement('i'); probe.style.color = 'var(--hw-color-primary)'; node.append(probe); return getComputedStyle(probe).color; }), 'on paper').toBe(light);
});

test('[mode-arrow] the arrow of a Select stands out from the field on every device', async ({ page }) => {
  await openCase(page, 'density', { mode: 'light', adapters: ['vanilla'] });
  const field = page.locator('.hw-select').first(), seen: Record<string, string> = {};
  for (const scheme of ['light', 'dark'] as const) for (const mode of ['light', 'dark', 'system'] as const) {
    await device(page, scheme); await wear(page, mode);
    const row = (await middleRow(page, await field.screenshot())).map((colour) => colour.split(',').slice(0, 3).reduce((sum, value) => sum + Number(value), 0) / 3);
    // The arrow is a thin line in the last 40 pixels, with the edge of the field left out.
    const end = row.slice(-40, -4), fill = row.at(-6)!;
    seen[`${mode} on ${scheme}`] = `${fill > 128 ? 'light' : 'dark'} field, ${end.some((value) => Math.abs(value - fill) > 90) ? 'visible' : 'faint'} arrow`;
  }
  expect(seen).toEqual({
    'light on light': 'light field, visible arrow', 'dark on light': 'dark field, visible arrow', 'system on light': 'light field, visible arrow',
    'light on dark': 'light field, visible arrow', 'dark on dark': 'dark field, visible arrow', 'system on dark': 'dark field, visible arrow',
  });
});
