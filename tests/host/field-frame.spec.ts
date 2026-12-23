import { expect, test, type Page } from '@playwright/test';
import { rendered } from './fields';
import { qualityCases } from './quality';
import { ADAPTERS, box, openCase, type Adapter } from './support';

// field-frame: the controls of one form, each with its label, hint and error from the frame of its adapter.
const FIELDS = ['name', 'email', 'number', 'office', 'notes', 'branch', 'distance', 'files', 'terms', 'news', 'code', 'view'] as const;
const control = (page: Page, adapter: Adapter, id: (typeof FIELDS)[number]) => page.locator(`#${adapter}-${id}`);

// React and Vue write the value of a slider as an attribute, Angular and Vue its step, and Vue the value that a checkbox sends.
qualityCases('field-frame', { ignoreAttributes: ['step', 'value'] });

test('[frame-attributes] a text field writes the same attributes in every adapter', async ({ page }) => {
  await openCase(page, 'field-frame');
  // data-hw-filled is the note of a controller for its stylesheet.
  const attributes = (adapter: Adapter, id: (typeof FIELDS)[number]) => control(page, adapter, id).evaluate((node, own) => Object.fromEntries([...node.attributes].filter(({ name }) => name !== 'data-hw-filled').map(({ name, value }) => [name, value.replaceAll(own, '')]).sort()), `${adapter}-`);
  for (const id of ['name', 'email', 'number', 'office'] as const) {
    const vanilla = await attributes('vanilla', id); expect(Object.keys(vanilla)).toContain('data-size');
    for (const adapter of ['react', 'vue', 'angular'] as const) expect.soft(await attributes(adapter, id), `${adapter} ${id}`).toEqual(vanilla);
  }
});

for (const adapter of ['react', 'vue', 'angular'] as const)
  test(`[frame-focus] ${adapter}: a message that comes and goes while the reader types leaves the field, its focus and its caret`, async ({ page }) => {
    await openCase(page, 'field-frame', { adapters: [adapter] });
    const input = control(page, adapter, 'name'), error = page.locator(`#${adapter}-name-error`), same = await input.elementHandle();
    await input.click(); await page.keyboard.type('S');
    await expect(error).toBeVisible(); await expect(input).toHaveAttribute('aria-describedby', `${adapter}-name-hint ${adapter}-name-error`);
    // The caret stands before the letter: a control that was replaced, or a value that was written again, would lose the place.
    await page.keyboard.press('Home'); await page.keyboard.type('Ma'); await expect(error).toHaveCount(0); await expect(input).toHaveAttribute('aria-describedby', `${adapter}-name-hint`);
    await page.keyboard.press('Backspace'); await expect(error).toBeVisible(); await page.keyboard.type('i');
    await expect(input).toHaveValue('MiS'); await expect(input).toBeFocused();
    expect(await input.evaluate((node: HTMLInputElement, before) => [node === before, node.selectionStart], same)).toEqual([true, 2]);
  });

for (const adapter of ADAPTERS)
  test(`[frame-scroll] ${adapter}: what leads to a field shows it below a sticky header, from its label on`, async ({ page, browserName }) => {
    await openCase(page, 'field-frame', { adapters: [adapter], viewport: { width: 800, height: 480 } });
    // The page can scroll until the last field stands at the upper edge, and a bar of 64 px stays there.
    await page.evaluate(() => { document.documentElement.style.setProperty('--hw-sticky-offset', '64px'); document.body.style.paddingBlock = '100vh'; });
    for (const id of FIELDS) {
      const field = control(page, adapter, id).locator('xpath=ancestor-or-self::*[self::fieldset or contains(concat(" ", @class, " "), " hw-field ")][last()]');
      await field.evaluate((node) => node.scrollIntoView({ block: 'start', behavior: 'instant' }));
      expect(Math.abs((await box(field)).top - 72), `${id} below the header`).toBeLessThanOrEqual(1);
    }
    // The reader comes back from below: the browser scrolls to the control alone, and the label comes with it. Safari goes to
    // the caret of a text field and reads no margin of the field: there the line that the reader types in is what must show.
    for (const id of FIELDS.filter((name) => name !== 'number' && name !== 'view')) {
      const input = control(page, adapter, id), caret = browserName === 'webkit' && ['name', 'email', 'office', 'notes', 'code'].includes(id);
      await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.scrollTo(0, document.documentElement.scrollHeight); });
      await input.focus(); await rendered(page);
      const top = await input.evaluate((node: HTMLInputElement, line) => line ? node.getBoundingClientRect().top + 20 : node.labels![0]!.getBoundingClientRect().top, caret), what = `the ${caret ? 'line' : 'label'} of ${id}`;
      expect(top, what).toBeGreaterThanOrEqual(63); expect(top, what).toBeLessThan(480);
    }
  });
