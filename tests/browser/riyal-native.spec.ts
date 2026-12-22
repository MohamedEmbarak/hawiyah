import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// The built styles package as a plain static origin, with no fonts.css and no
// hw-riyal class: what any page that links dist/styles.css receives.
const dist = fileURLToPath(new URL('../../packages/styles/dist/', import.meta.url));
const origin = 'http://published-riyal.test';

async function open(page: Page, body: string) {
  expect(existsSync(`${dist}styles.css`), 'packages/styles/dist/styles.css is missing. Build the packages first: pnpm build:packages').toBe(true);
  const requests: string[] = [];
  const missing: string[] = [];
  await page.route(`${origin}/**`, route => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname.replace(/^\/+/, ''));
    requests.push(path);
    if (path === 'index.html') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>Riyal</title><link rel="stylesheet" href="./styles.css"></head><body style="font-family:var(--hw-font-sans);font-size:24px">${body}</body></html>` });
    if (!existsSync(dist + path)) { missing.push(path); return route.fulfill({ status: 404, body: '' }); }
    return route.fulfill({ path: dist + path });
  });
  await page.goto(`${origin}/index.html`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');
  return { requests, missing };
}

// The fonts Chromium actually drew a node's text with, and how many glyphs each drew.
async function renderedFonts(page: Page, selector: string) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  await cdp.detach();
  return fonts;
}

test('a bare U+20C1 in Hawiyah text draws with the bundled riyal face, in each font stack and weight', async ({ page }) => {
  const loaded = await open(page, `<p id="sans">المبلغ 1,250 ⃁</p>
    <p id="bold" style="font-weight:700">⃁</p>
    <p id="mono" style="font-family:var(--hw-font-mono)">⃁ 1,250</p>`);
  expect(loaded.missing).toEqual([]);
  // The one file the character needs, fetched once and from inside the package.
  expect(loaded.requests.filter(path => path.endsWith('.woff2'))).toEqual(['assets/fonts/riyal.woff2']);
  for (const id of ['sans', 'bold', 'mono']) {
    const fonts = await renderedFonts(page, `#${id}`);
    const riyal = fonts.filter(font => font.isCustomFont);
    // Only the sign comes from the riyal face; the letters, digits and spaces keep their own fonts.
    expect(riyal, id).toHaveLength(1);
    expect(riyal[0].glyphCount, id).toBe(1);
    expect(riyal[0].familyName, id).toMatch(/Riyal|Noto Naskh Arabic/);
  }
  // One face covers every weight, so bold text is not drawn with a synthesized symbol.
  const bold = await page.evaluate(() => [...document.fonts].filter(face => face.family.replaceAll('"', '') === 'HawiyahRiyal').map(face => ({ weight: face.weight, status: face.status })));
  expect(bold).toEqual([{ weight: '100 900', status: 'loaded' }]);
});

test('a page without U+20C1 never downloads the riyal face', async ({ page }) => {
  const loaded = await open(page, '<p>هوية Hawiyah 1,250</p>');
  expect(loaded.missing).toEqual([]);
  expect(loaded.requests.filter(path => path.endsWith('.woff2'))).toEqual([]);
});

test('the saudi-riyal icon masks the bundled SVG in the current colour', async ({ page }) => {
  const loaded = await open(page, `<span id="icon" class="hw-icon" data-icon="saudi-riyal" aria-hidden="true" style="--hw-icon-size:48px;color:rgb(0, 0, 0)"></span>
    <span id="solid" class="hw-icon" aria-hidden="true" style="--hw-icon-size:48px;color:rgb(0, 0, 0)"></span>
    <span id="clear" class="hw-icon" aria-hidden="true" style="--hw-icon-size:48px;color:transparent"></span>`);
  expect(loaded.missing).toEqual([]);
  expect(loaded.requests).toContain('assets/saudi-riyal.svg');
  const icon = page.locator('#icon');
  await expect(icon).toHaveCSS('mask-image', /assets\/saudi-riyal\.svg/);
  await expect(icon).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  expect(await icon.evaluate(node => [node.getBoundingClientRect().width, node.getBoundingClientRect().height])).toEqual([48, 48]);
  // The mask draws the outline: the icon is neither the unmasked square nor an empty box,
  // which is what a mask that failed to load would leave.
  const drawn = await icon.screenshot();
  expect(drawn.equals(await page.locator('#solid').screenshot())).toBe(false);
  expect(drawn.equals(await page.locator('#clear').screenshot())).toBe(false);
});
