import { expect, test, type Locator } from '@playwright/test';
import { ADAPTERS, box, computed, openCase, section } from './support';

// MENU-04: with the default examples, the packaged Vue and Angular triggers of
// Menu and Popover have the same computed background.
for (const adapter of ['vue', 'angular'] as const) {
  test(`MENU-04 ${adapter}: the packaged Menu and Popover triggers have the background of the other framework`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCase(page, 'MENU-04', { adapters: ['vue', 'angular'] });
    const other = adapter === 'vue' ? 'angular' : 'vue';
    const trigger = (name: 'vue' | 'angular', kind: string) =>
      section(page, name).locator(kind === 'menu' ? '.hw-menu > button.hw-button' : '.hw-popover > button.hw-button');
    const backgrounds: string[] = [];
    for (const kind of ['menu', 'popover']) {
      const own = (await computed(trigger(adapter, kind), ['background-color']))['background-color'];
      const theirs = (await computed(trigger(other, kind), ['background-color']))['background-color'];
      expect(own, kind).toBe(theirs);
      await expect(trigger(adapter, kind)).toHaveAttribute('data-variant', 'secondary');
      backgrounds.push(own!);
    }
    expect(backgrounds[0], 'menu and popover triggers').toBe(backgrounds[1]);
  });
}

// POPOVER-04: the panel padding and the margins of the first and last child of
// the panel are the same in the four adapters.
const properties = ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'];
const margins = ['margin-top', 'margin-bottom'];
for (const adapter of ADAPTERS) {
  test(`POPOVER-04 ${adapter}: panel padding and first and last child margins equal the other adapters`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCase(page, 'POPOVER-04');
    const measure = async (name: typeof adapter) => {
      const root = section(page, name);
      const panel = root.locator('.hw-popover-panel');
      const trigger = root.locator('.hw-popover button[aria-expanded]').first();
      // Panels are positioned over the next sections: one is open at a time.
      await trigger.click();
      await expect(panel).toBeVisible();
      await expect(panel).toHaveAttribute('role', 'region');
      await expect(panel.locator('> p')).toHaveCount(2);
      const result = {
        panel: await computed(panel, properties),
        first: await computed(panel.locator('> p').first(), margins),
        last: await computed(panel.locator('> p').last(), margins),
      };
      await trigger.click();
      await expect(panel).toBeHidden();
      return result;
    };
    const own = await measure(adapter);
    for (const other of ADAPTERS.filter((name) => name !== adapter)) expect(own, `${adapter} against ${other}`).toEqual(await measure(other));
  });
}

// PANEL-01: at 320px the open panel stays inside the viewport, on opening and
// after a resize, in both directions, and the page gains no horizontal scroll:
// at the ends of a row and inside a line of text. Escape closes what a click has
// opened, also in the browsers that do not focus a clicked button.
for (const adapter of ADAPTERS) {
  for (const lang of ['en', 'ar'] as const) {
    test(`PANEL-01 ${adapter}: an open panel stays inside a 320px viewport (${lang})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openCase(page, 'PANEL-01', { lang, viewport: { width: 320, height: 1200 } });
      const inside = async (panel: Locator) => {
        await expect.poll(async () => { const { left, right } = await box(panel); return left >= 0 && right <= 320; }).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      };
      for (const [root, content] of [['.hw-menu', '[role="menu"]'], ['.fixture-ends .hw-popover', '.hw-popover-panel'], ['.fixture-line .hw-popover', '.hw-popover-panel']] as const) {
        const trigger = section(page, adapter).locator(`${root} button[aria-expanded]`);
        const panel = section(page, adapter).locator(`${root} ${content}`);
        await trigger.click();
        await expect(panel).toBeVisible();
        await expect(trigger).toHaveAttribute('aria-controls', (await panel.getAttribute('id'))!);
        await inside(panel);
        await page.setViewportSize({ width: 900, height: 1200 });
        await page.setViewportSize({ width: 320, height: 1200 });
        await inside(panel);
        await page.keyboard.press('Escape');
        await expect(panel).toBeHidden();
        await expect(trigger).toBeFocused();
      }
    });
  }
}
