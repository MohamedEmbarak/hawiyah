import { expect, test } from '@playwright/test';
import { button, choiceCases, choices, group, LANGUAGES, option, view, watchValidation } from './choices';
import { watchSubmissions } from './fields';
import { qualityCases } from './quality';
import { ADAPTERS, openCase, section } from './support';

// checkbox-group: what only a browser shows of CheckboxGroup. The groups of the case are documents (required, with
// descriptions; its first option is not available), channels (horizontal), copies (an error of the application), services
// (disabled), checks (read-only), needs (named by a Field) and consent (a hidden legend inside a narrow card).

// Vanilla markup and React write the first choices as the `checked` attribute too, Vue and Angular as the property alone.
// The attribute is the default that a reset takes; the choices of each adapter are compared below.
qualityCases('checkbox-group', { ignoreAttributes: ['checked'] });
choiceCases({ prefix: 'cg', id: 'checkbox-group', plain: 'channels', invalid: 'copies', disabled: 'services', readOnly: 'checks' });

const INITIAL = { documents: [], channels: ['mail', 'message'], copies: ['branch'], services: ['translation'], checks: ['identity'], needs: [], consent: ['reminders'] };

for (const adapter of ADAPTERS) {
  test(`[cg-keys] ${adapter}: Tab stops at every option that is available, in both directions, and Space checks it`, async ({ page }) => {
    for (const lang of LANGUAGES) {
      await openCase(page, 'checkbox-group', { lang, adapters: [adapter] });
      const order = ['documents-1', 'documents-2', 'channels-0', 'channels-1', 'channels-2', 'copies-0', 'copies-1', 'checks-0', 'checks-1', 'needs-0', 'needs-1', 'consent-0', 'consent-1'];
      const at = () => page.evaluate(() => document.activeElement!.id);
      await page.locator(`#${adapter}-${order[0]}`).focus();
      await page.keyboard.press('Space');
      const seen = [await at()];
      for (let step = 1; step < order.length; step++) { await page.keyboard.press('Tab'); seen.push(await at()); }
      expect(seen).toEqual(order.map((id) => `${adapter}-${id}`));
      await page.keyboard.press('Shift+Tab');
      expect(await at()).toBe(`${adapter}-consent-0`);
      await page.keyboard.press('Space');
      // An arrow key is no key of a checkbox: it moves nothing and checks nothing.
      await page.keyboard.press('ArrowDown');
      expect(await at()).toBe(`${adapter}-consent-0`);
      expect(await choices(page, adapter)).toEqual({ ...INITIAL, documents: ['certificate'], consent: [] });
      await page.keyboard.press('Space');
      expect((await choices(page, adapter)).consent).toEqual(['reminders']);
    }
  });

  test(`[cg-submit] ${adapter}: the browser reports an empty required group at its first available checkbox, one choice is enough, and each choice sends an entry`, async ({ page }) => {
    const refused = watchValidation(page);
    await openCase(page, 'checkbox-group', { adapters: [adapter] });
    const sent = await watchSubmissions(page, adapter), documents = group(page, adapter, 'documents'), first = option(page, adapter, 'documents', 1);
    const messages = () => documents.locator('input').evaluateAll((inputs) => (inputs as HTMLInputElement[]).map((input) => input.validationMessage));
    const send = async () => { await button(page, adapter, 'Send the request').focus(); await page.keyboard.press('Enter'); };
    await send();
    await expect(first).toBeFocused();
    // WebKit scrolls a moment after it has set the focus.
    await expect.poll(() => view(first)).toBe('seen');
    await expect(documents).toHaveAttribute('aria-invalid', 'true');
    expect(await sent()).toBeNull();
    // The message is the one of the application. Where a browser finds no place for it, it says so in the console.
    expect(await messages()).toEqual(['', 'Choose at least one document.', '']);
    expect(refused).toEqual([]);
    await documents.getByText('Service record').click();
    await expect(documents).not.toHaveAttribute('aria-invalid', 'true');
    expect(await messages()).toEqual(['', '', '']);
    await send();
    const entries = [['documents', 'record'], ['channels', 'mail'], ['channels', 'message'], ['copies', 'branch'], ['checks', 'identity'], ['consent', 'reminders']];
    await expect.poll(sent).toEqual(entries);
    // Without its last choice the group is required again.
    await section(page, adapter).locator('form').evaluate((form) => form.removeAttribute('data-sent'));
    await documents.getByText('Lists the last five years.').click();
    await send();
    await expect(first).toBeFocused();
    await expect(documents).toHaveAttribute('aria-invalid', 'true');
    expect(await sent()).toBeNull();
  });

  test(`[cg-reset] ${adapter}: a reset brings every choice back and ends the failed submission`, async ({ page }) => {
    await openCase(page, 'checkbox-group', { adapters: [adapter] });
    const documents = group(page, adapter, 'documents'), send = button(page, adapter, 'Send the request'), clear = button(page, adapter, 'Clear the form');
    const press = async (node: typeof send) => { await node.focus(); await page.keyboard.press('Enter'); };
    expect(await choices(page, adapter)).toEqual(INITIAL);
    await press(send);
    await expect(documents).toHaveAttribute('aria-invalid', 'true');
    await press(clear);
    await expect(documents).not.toHaveAttribute('aria-invalid', 'true');
    for (const [id, index] of [['documents', 1], ['documents', 2], ['channels', 0], ['channels', 2], ['copies', 0], ['needs', 1], ['consent', 1]] as const) await option(page, adapter, id, index).locator('..').click();
    expect(await choices(page, adapter)).toEqual({ ...INITIAL, documents: ['certificate', 'record'], channels: ['message', 'call'], copies: [], needs: ['chair'], consent: ['reminders', 'survey'] });
    await press(clear);
    await expect.poll(() => choices(page, adapter)).toEqual(INITIAL);
    await expect(clear).toBeFocused();
    // The group works on after a reset, and is required again.
    await press(send);
    await expect(option(page, adapter, 'documents', 1)).toBeFocused();
    await expect(documents).toHaveAttribute('aria-invalid', 'true');
    await option(page, adapter, 'channels', 1).locator('..').click();
    expect((await choices(page, adapter)).channels).toEqual(['mail']);
  });
}
