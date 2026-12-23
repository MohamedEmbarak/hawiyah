import { expect, test, type Locator } from '@playwright/test';
import { button, choiceCases, choices, group, LANGUAGES, option, view, watchValidation } from './choices';
import { watchSubmissions } from './fields';
import { qualityCases } from './quality';
import { ADAPTERS, openCase } from './support';

// radio-group: what only a browser shows of RadioGroup. The groups of the case are delivery (required, with descriptions;
// its second option is not available), language (horizontal), validity (an error of the application), applicant
// (disabled), priority (read-only), reason (named by a Field) and photo (a hidden legend inside a narrow card).

// Vanilla markup and React write the first choice as the `checked` attribute too, Vue and Angular as the property alone.
// The attribute is the default that a reset takes; the choices of each adapter are compared below.
qualityCases('radio-group', { ignoreAttributes: ['checked'] });
choiceCases({ prefix: 'rg', id: 'radio-group', plain: 'language', invalid: 'validity', disabled: 'applicant', readOnly: 'priority' });

const INITIAL = { delivery: [], language: ['ar'], validity: ['10'], applicant: ['self'], priority: ['normal'], reason: [], photo: ['keep'] };

for (const adapter of ADAPTERS) {
  test(`[rg-arrows] ${adapter}: the arrows move the choice in the direction of the text, past an option that is not available, and the group is one Tab stop`, async ({ page, browserName }) => {
    for (const lang of LANGUAGES) {
      await openCase(page, 'radio-group', { lang, adapters: [adapter] });
      const [first, second, third] = [0, 1, 2].map((index) => option(page, adapter, 'language', index)) as [Locator, Locator, Locator];
      const chosen = async (value: string) => expect((await choices(page, adapter)).language).toEqual([value]);
      // A group without a choice is one stop too: its first option on the way down the page.
      await page.keyboard.press('Tab');
      await expect(option(page, adapter, 'delivery', 0)).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(first).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(second).toBeFocused();
      await chosen('en');
      await page.keyboard.press('ArrowDown');
      await expect(third).toBeFocused();
      await page.keyboard.press('ArrowUp');
      await expect(second).toBeFocused();
      await chosen('en');
      // The next option stands to the left in Arabic. WebKit goes there with the right arrow all the same: it takes the
      // right arrow for the next radio in both directions of the text.
      const [next, previous] = lang === 'ar' && browserName !== 'webkit' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
      await page.keyboard.press(next!);
      await expect(third).toBeFocused();
      await chosen('both');
      await page.keyboard.press(previous!);
      await expect(second).toBeFocused();
      await chosen('en');
      // Tab leaves the group and comes back to the choice.
      await page.keyboard.press('Tab');
      await expect(option(page, adapter, 'validity', 1)).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(second).toBeFocused();
      const [wallet, embassy, post] = [0, 1, 2].map((index) => option(page, adapter, 'delivery', index)) as [Locator, Locator, Locator];
      await wallet.focus();
      expect((await choices(page, adapter)).delivery, 'focus alone chooses nothing').toEqual([]);
      await page.keyboard.press('Space');
      await expect(wallet).toBeChecked();
      await page.keyboard.press('ArrowDown');
      await expect(post).toBeFocused();
      await expect(post).toBeChecked();
      await expect(embassy).not.toBeChecked();
      await page.keyboard.press('ArrowUp');
      await expect(wallet).toBeFocused();
    }
  });

  test(`[rg-submit] ${adapter}: the browser reports an empty required group at its first radio, and a choice sends one entry for each group`, async ({ page }) => {
    const refused = watchValidation(page);
    await openCase(page, 'radio-group', { adapters: [adapter] });
    const sent = await watchSubmissions(page, adapter), delivery = group(page, adapter, 'delivery');
    await button(page, adapter, 'Send the request').focus();
    await page.keyboard.press('Enter');
    await expect(option(page, adapter, 'delivery', 0)).toBeFocused();
    // The browser scrolls no further than it must, WebKit a moment after it has set the focus. The question comes into view with the first answer.
    await expect.poll(async () => [await view(delivery.locator('legend')), await view(option(page, adapter, 'delivery', 0))]).toEqual(['seen', 'seen']);
    await expect(delivery).toHaveAttribute('aria-invalid', 'true');
    expect(await sent()).toBeNull();
    // Where a browser finds no place for its message, it says so in the console.
    expect(refused).toEqual([]);
    await delivery.getByText('By post to the national address').click();
    await expect(option(page, adapter, 'delivery', 2)).toBeChecked();
    await expect(delivery).not.toHaveAttribute('aria-invalid', 'true');
    await group(page, adapter, 'language').getByText('English', { exact: true }).click();
    // The description belongs to the option: a press on it chooses the option too.
    await delivery.getByText('Available as soon as the request is approved.').click();
    await button(page, adapter, 'Send the request').focus();
    await page.keyboard.press('Enter');
    await expect.poll(sent).toEqual([['delivery', 'wallet'], ['language', 'en'], ['validity', '10'], ['priority', 'normal'], ['photo', 'keep']]);
  });

  test(`[rg-reset] ${adapter}: a reset brings every choice back and ends the failed submission`, async ({ page }) => {
    await openCase(page, 'radio-group', { adapters: [adapter] });
    const delivery = group(page, adapter, 'delivery'), send = button(page, adapter, 'Send the request'), clear = button(page, adapter, 'Clear the form');
    const press = async (node: typeof send) => { await node.focus(); await page.keyboard.press('Enter'); };
    expect(await choices(page, adapter)).toEqual(INITIAL);
    await press(send);
    await expect(delivery).toHaveAttribute('aria-invalid', 'true');
    await press(clear);
    await expect(delivery).not.toHaveAttribute('aria-invalid', 'true');
    for (const [id, index] of [['delivery', 2], ['language', 2], ['validity', 0], ['reason', 1], ['photo', 1]] as const) await option(page, adapter, id, index).locator('..').click();
    expect(await choices(page, adapter)).toEqual({ ...INITIAL, delivery: ['post'], language: ['both'], validity: ['5'], reason: ['lost'], photo: ['new'] });
    await press(clear);
    await expect.poll(() => choices(page, adapter)).toEqual(INITIAL);
    await expect(clear).toBeFocused();
    // The group works on after a reset, and is required again.
    await press(send);
    await expect(option(page, adapter, 'delivery', 0)).toBeFocused();
    await expect(delivery).toHaveAttribute('aria-invalid', 'true');
    await option(page, adapter, 'language', 1).locator('..').click();
    expect((await choices(page, adapter)).language).toEqual(['en']);
  });
}
