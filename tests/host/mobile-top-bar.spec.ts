import { expect, test, type Page } from '@playwright/test';
import { openLook, ratio, rings, wear } from './look';
import { qualityCases } from './quality';
import { NARROW, reported } from './request-parts';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

// The bar at the top of a phone page: back to an address or inside the page, with and without a printed word.
const bar = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-look="${name}"] header`);
const back = (page: Page, adapter: Adapter, name: string) => bar(page, adapter, name).locator('.hw-mobile-top-bar-back');

qualityCases('mobile-top-bar');

for (const lang of ['en', 'ar'] as const)
  test(`[mobile-top-bar-back] back is a link where it has an address and a button where it has none (${lang})`, async ({ page }) => {
    await openCase(page, 'mobile-top-bar', { lang, viewport: NARROW });
    const word = lang === 'ar' ? 'رجوع' : 'Back';
    for (const adapter of ADAPTERS) {
      for (const name of ['link', 'both']) { await expect.soft(back(page, adapter, name), `${adapter} ${name}`).toHaveRole('link'); await expect.soft(back(page, adapter, name), `${adapter} ${name}`).toHaveAttribute('href', '#requests'); }
      await expect.soft(back(page, adapter, 'button'), adapter).toHaveRole('button');
      for (const name of ['link', 'button']) await expect.soft(back(page, adapter, name), `${adapter} ${name}`).toHaveAccessibleName(word);
      // The printed word is the name, so what is said is what is seen.
      await expect.soft(back(page, adapter, 'button').getByText(word), adapter).toBeVisible(); await expect.soft(back(page, adapter, 'button'), adapter).not.toHaveAttribute('aria-label');
      await expect.soft(bar(page, adapter, 'plain').locator('.hw-mobile-top-bar-leading:visible'), adapter).toHaveCount(0);
      const address = page.url();
      await back(page, adapter, 'button').click();
      expect.soft(page.url(), `${adapter}: the bar never moves the history`).toBe(address); expect.soft(await reported(page, adapter), adapter).toEqual(['back']);
      const turned = await back(page, adapter, 'link').locator('.hw-icon').evaluate((node) => getComputedStyle(node).transform);
      expect.soft(turned, adapter).toBe(lang === 'ar' ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none');
    }
  });

for (const lang of ['en', 'ar'] as const)
  test(`[mobile-top-bar-place] the arrow starts where the page does, targets have 44px, and a long title wraps beside the word (${lang})`, async ({ page }) => {
    await openCase(page, 'mobile-top-bar', { lang, viewport: NARROW });
    for (const adapter of ADAPTERS) {
      const start = (outer: { left: number; right: number }, part: { left: number; right: number }) => lang === 'en' ? part.left - outer.left : outer.right - part.right, end = (outer: { left: number; right: number }, part: { left: number; right: number }) => lang === 'en' ? outer.right - part.right : part.left - outer.left;
      for (const name of ['link', 'button', 'own']) {
        const outer = await box(bar(page, adapter, name)), control = bar(page, adapter, name).locator('.hw-mobile-top-bar-leading :is(a, button)'), target = await box(control), glyph = await box(control.locator('.hw-icon'));
        expect.soft(start(outer, glyph), `${adapter} ${name}`).toBeCloseTo(16, 0); expect.soft(Math.min(target.width, target.height), `${adapter} ${name}`).toBeGreaterThanOrEqual(44); expect.soft(glyph.width, `${adapter} ${name}`).toBe(24);
      }
      for (const name of ['link', 'own']) {
        const last = bar(page, adapter, name).locator('.hw-mobile-top-bar-actions button').last(), target = await box(last);
        expect.soft(end(await box(bar(page, adapter, name)), await box(last.locator('.hw-icon'))), `${adapter} ${name}`).toBeCloseTo(16, 0); expect.soft([target.width, target.height], `${adapter} ${name}`).toEqual([44, 44]);
      }
      const word = await box(back(page, adapter, 'button')), title = await box(bar(page, adapter, 'button').locator('h3'));
      expect.soft(title.height, adapter).toBeGreaterThan(30); expect.soft(lang === 'en' ? title.left - word.right : word.left - title.right, adapter).toBeGreaterThanOrEqual(7.5);
      expect.soft(Math.abs((word.top + word.bottom) / 2 - (title.top + title.bottom) / 2), adapter).toBeLessThanOrEqual(1);
    }
  });

for (const theme of ['dga', 'hawiyah']) for (const mode of ['light', 'dark'] as const)
  test(`[mobile-top-bar-look] back and the buttons react alike and show the focus (${theme}, ${mode})`, async ({ page }) => {
    await openLook(page, 'mobile-top-bar', { mode, viewport: NARROW }); await wear(page, theme);
    for (const adapter of ADAPTERS) for (const [name, { ring, around, covers }] of Object.entries(await rings(page, adapter, [['link', '.hw-mobile-top-bar-back'], ['button', '.hw-mobile-top-bar-back'], ['own', '.hw-mobile-top-bar-actions button']]))) {
      expect.soft([ring, covers], `${adapter} ${name}`).toEqual([{ style: 'solid', width: '2px', offset: '2px' }, []]); expect.soft(around, `${adapter} ${name}`).toBeGreaterThanOrEqual(3);
    }
    // The button is let go where it was pressed: elsewhere it would drag the link.
    const controls = { back: back(page, 'vanilla', 'link'), action: bar(page, 'vanilla', 'own').locator('.hw-mobile-top-bar-actions button') }, seen: Record<string, string[]> = {};
    for (const [name, control] of Object.entries(controls)) {
      const read = async () => { const { text, fill } = await control.evaluate((node) => window.hwLook.look(node)); expect.soft(ratio(text, fill), name).toBeGreaterThanOrEqual(7); return fill; };
      const rest = await read(); await control.hover(); const hover = await read(); await page.mouse.down(); const pressed = await read(); await page.mouse.up(); await page.mouse.move(0, 0);
      seen[name] = [rest, hover, pressed];
    }
    expect(new Set(seen['back']).size).toBe(3); expect(seen['action']).toEqual(seen['back']);
  });
