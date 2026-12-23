// Temporary: how Safari lays the row of buttons out anew after a resize.
import { expect, test } from '@playwright/test';
import { openCase, section } from './support';

const group = '.hw-cookie-consent > .hw-button-group', variants: Record<string, string> = {
  present: '',
  'align start': `${group} { align-items: start !important; }`,
  'full width': `${group} { inline-size: 100% !important; }`,
  'auto width': `${group} { inline-size: auto !important; justify-content: start; }`,
  'rows 1fr': `${group} { grid-auto-rows: 1fr !important; }`,
  'rows min-content': `${group} { grid-auto-rows: min-content !important; }`,
  'min-content columns': `${group} { grid-template-columns: repeat(2, minmax(min-content, 1fr)) !important; }`,
  'buttons grid': `${group} > .hw-button { display: grid !important; align-content: center; justify-content: center; }`,
  'buttons block': `${group} > .hw-button { display: block !important; }`,
  'buttons 100%': `${group} > .hw-button { block-size: 100% !important; }`,
  'buttons min 100%': `${group} > .hw-button { min-block-size: max(100%, var(--hw-control-height)) !important; }`,
  'flex nowrap': `${group} { display: flex !important; flex-wrap: nowrap !important; align-items: stretch !important; } ${group} > .hw-button { flex: 1 1 0 !important; min-inline-size: 0; }`,
  'no transition': `${group} > .hw-button { transition: none !important; }`,
};
test('ZZ-WEBKIT', async ({ page }) => {
  test.setTimeout(240_000); const found: string[] = [];
  for (const lang of ['en'] as const) for (const [name, css] of Object.entries(variants)) for (const way of ['resize', 'fresh', 'resize, text as it is', 'width by script'] as const) {
    await openCase(page, 'cookie-consent', { lang, adapters: ['vanilla'], viewport: { width: way === 'fresh' ? 660 : 1280, height: 900 } });
    await page.addStyleTag({ content: css || 'x-none { color: red; }' }); const buttons = section(page, 'vanilla').locator('.hw-cookie-consent .hw-button');
    if (way !== 'resize, text as it is') await buttons.evaluateAll((nodes) => nodes.forEach((node, index) => { node.textContent = ['Accept all of the optional cookies of this service', 'Reject all', 'Choose the optional cookies one by one'][index]!; }));
    await buttons.first().boundingBox(); if (way === 'width by script') await page.evaluate(() => { document.body.style.width = '660px'; }); else await page.setViewportSize({ width: way === 'resize, text as it is' ? 420 : 660, height: 900 });
    const read = () => buttons.evaluateAll((nodes) => nodes.map((node) => `${node.clientWidth}x${node.clientHeight}${node.scrollHeight > node.clientHeight + 1 ? `!${node.scrollHeight}` : ''}`).join(' ')), now = await read(); await page.waitForTimeout(400); const later = await read();
    const again = later.includes('!') ? await page.evaluate(() => { const node = document.querySelector<HTMLElement>('.hw-cookie-consent > .hw-button-group')!; node.style.display = 'none'; void node.offsetHeight; node.style.display = ''; return [...node.children].map((part) => `${part.clientWidth}x${part.clientHeight}${part.scrollHeight > part.clientHeight + 1 ? `!${part.scrollHeight}` : ''}`).join(' '); }) : '';
    found.push(`${lang} ${name} / ${way}: ${now}${later === now ? '' : ` later ${later}`}${again && ` again ${again}`}`);
  }
  expect(found.join('\n')).toBe('');
});
