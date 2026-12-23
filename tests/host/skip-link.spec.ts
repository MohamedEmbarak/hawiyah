import { expect, test } from '@playwright/test';
import { ADAPTERS, box, openCase, section } from './support';

// Two skip links in front of a header that stays in view. They belong to the start of a page, so each adapter is opened alone.
for (const adapter of ADAPTERS) for (const lang of ['en', 'ar'] as const)
  test(`[skip-link] ${adapter}: moves the focus and leaves the address, one link shows at a time (${lang})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCase(page, 'skip-link', { adapters: [adapter], lang });
    const links = section(page, adapter).locator('.hw-skip-link'), content = links.nth(0), search = links.nth(1), header = section(page, adapter).locator('.hw-portal-header'), address = page.url();
    /** Whether the reader sees the link: something else may lie over it, such as the header. */
    const seen = () => links.evaluateAll((all) => all.map((link) => { const { left, top, width, height } = link.getBoundingClientRect(); return document.elementFromPoint(left + width / 2, top + height / 2) === link; }));
    expect(await seen()).toEqual([false, false]);
    await page.evaluate(() => { const start = document.createElement('button'); start.id = 'start'; document.body.prepend(start); start.focus(); });
    await page.keyboard.press('Tab');
    await expect(content).toBeFocused(); expect(await seen()).toEqual([true, false]);
    await page.keyboard.press('Tab');
    await expect(search).toBeFocused(); expect(await seen()).toEqual([false, true]);
    // The field behind the long text has the focus and stands clear of the header.
    await page.keyboard.press('Enter');
    const field = section(page, adapter).locator('#fixture-search');
    await expect(field).toBeFocused(); expect(page.url()).toBe(address);
    await expect.poll(async () => (await box(field)).top >= (await box(header)).bottom).toBe(true); expect((await box(field)).bottom).toBeLessThanOrEqual(page.viewportSize()!.height);
    // A landmark receives the focus only here: it is no stop of the keyboard.
    await content.focus(); await page.keyboard.press('Enter');
    const landmark = section(page, adapter).locator('#fixture-content');
    await expect(landmark).toBeFocused(); expect(page.url()).toBe(address); expect(await landmark.evaluate((node) => (node as HTMLElement).tabIndex)).toBe(-1);
    await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
  });
