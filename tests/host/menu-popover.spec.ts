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

// POPUP-FOCUS-01: focus that is inside a popup returns to its trigger when the popup closes, whoever closes it, and focus
// elsewhere on the page stays. A browser drops the focus of an element that is hidden, which no DOM emulation shows.
for (const adapter of ADAPTERS) {
  test(`POPUP-FOCUS-01 ${adapter}: a popup gives focus back when a control inside it, a key or the application closes it`, async ({ page }) => {
    await openCase(page, 'POPUP-FOCUS-01', { adapters: [adapter] });
    const root = section(page, adapter), field = root.locator('input');
    const trigger = (popup: 'popover' | 'menu') => root.locator(`.hw-${popup} button[aria-expanded]`);
    const application = (popup: 'popover' | 'menu', open: boolean) => root.locator('.fixture-row').evaluate((node, detail) => node.dispatchEvent(new CustomEvent('popup', { detail, bubbles: true })), { popup, open });
    const done = root.locator('.hw-popover-panel button'), items = root.locator('[role="menuitem"]');

    // A control inside the popover closes it.
    await trigger('popover').focus();
    await page.keyboard.press('Enter');
    await expect(done).toBeVisible();
    await done.focus();
    await page.keyboard.press('Enter');
    await expect(done).toBeHidden();
    await expect(trigger('popover')).toBeFocused();

    // The application closes it while focus is inside, and while focus is on the page.
    await page.keyboard.press('Enter');
    await expect(done).toBeVisible();
    await done.focus();
    await application('popover', false);
    await expect(done).toBeHidden();
    await expect(trigger('popover')).toBeFocused();
    await field.focus();
    await application('popover', true);
    await expect(done).toBeVisible();
    await expect(field).toBeFocused();
    await application('popover', false);
    await expect(done).toBeHidden();
    await expect(field).toBeFocused();

    // A menu that the application opens takes focus, and gives it to its trigger.
    await application('menu', true);
    await expect(items.first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(items.last()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(items.first()).toBeHidden();
    await expect(trigger('menu')).toBeFocused();
    await application('menu', true);
    await expect(items.first()).toBeFocused();
    await application('menu', false);
    await expect(items.first()).toBeHidden();
    await expect(trigger('menu')).toBeFocused();
  });
}
