import { expect, test, type Locator, type Page } from '@playwright/test';
import { copyText, hold, loneMarks, openOtherWindow, rendered, typeAndSubmit, watchSubmissions } from './fields';
import { qualityCases } from './quality';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

// identifier-field: what only a browser shows of IdentifierField. The fields of the case are national (required),
// residency (a placeholder), commercial (an error of the application), holder (a rule object: 1 or 2), account (an IBAN
// in groups), paid (disabled), guardian (read-only) and companion (named by a Field inside a narrow card).
const plain = 'SA5300000000001234567890', grouped = 'SA53 0000 0000 0012 3456 7890', other = 'SA8511111111111111111111';
const LANGUAGES = ['en', 'ar'] as const;
const field = (page: Page, adapter: Adapter, id: string) => page.locator(`#${adapter}-${id}`);
const message = (page: Page, adapter: Adapter, id: string) => page.locator(`.hw-field:has(> #${adapter}-${id}) > .hw-error`);
/** The text of the field and its selection. */
const selected = (input: Locator) => input.evaluate((node: HTMLInputElement) => [node.value, node.selectionStart, node.selectionEnd]);
/** Leaves the field for the edge of the page. */
const leave = (page: Page) => page.mouse.click(2, 2);
/** The point in front of the character with this index of the text that the field shows. */
const point = (input: Locator, index: number) => input.evaluate((node: HTMLInputElement, at) => {
  const style = getComputedStyle(node), context = document.createElement('canvas').getContext('2d')!, area = node.getBoundingClientRect();
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  return { x: area.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft) + context.measureText(node.value.slice(0, at)).width, y: (area.top + area.bottom) / 2 };
}, index);

/** Where the written text ends at the right, which a block that fills its row does not tell. */
const rightEdge = (text: Locator) => text.evaluate((node) => { const range = document.createRange(); range.selectNodeContents(node); return range.getBoundingClientRect().right; });

// The `value` attribute is the default value, which nobody perceives: it is authored in the vanilla markup, React and
// Vue write the shown text there, Angular nothing. The texts and what is submitted are compared below.
const ignoreAttributes = ['value'];

qualityCases('identifier-field', { ignoreAttributes });
test.describe('with the messages of the component', () => {
  qualityCases('identifier-field', {
    ignoreAttributes,
    prepare: async (page, adapter) => {
      for (const [id, text] of [['national', '2000000000'], ['residency', '20000'], ['holder', '30000000001'], ['account', 'SA5300000000001234567891'], ['companion', '1000']] as const) await field(page, adapter, id).fill(text);
      await leave(page);
      await expect(section(page, adapter).locator('.hw-error')).toHaveCount(6);
    },
  });
});

for (const adapter of ADAPTERS) {
  test(`[if-keys] ${adapter}: Tab selects the number, the keys move in the direction it is written in`, async ({ page }) => {
    for (const lang of LANGUAGES) {
      await openCase(page, 'identifier-field', { lang, adapters: [adapter] });
      const account = field(page, adapter, 'account'), guardian = field(page, adapter, 'guardian');
      await field(page, adapter, 'holder').focus();
      await page.keyboard.press('Tab');
      await expect(account).toBeFocused();
      await expect.poll(() => selected(account)).toEqual([plain, 0, 24]);
      for (const [key, start, end] of [['Home', 0, 0], ['ArrowRight', 1, 1], ['ArrowRight', 2, 2], ['ArrowLeft', 1, 1], ['End', 24, 24], ['ArrowLeft', 23, 23], ['Shift+ArrowLeft', 22, 23]] as const) {
        await page.keyboard.press(key);
        expect(await selected(account), key).toEqual([plain, start, end]);
      }
      // The disabled field is left out; the read-only one is reached and keeps its number.
      await page.keyboard.press('Tab');
      await expect(account).toHaveValue(grouped);
      await expect(guardian).toBeFocused();
      await page.keyboard.type('2');
      await expect(guardian).toHaveValue('1000000000');
    }
  });

  test(`[if-caret] ${adapter}: a click into the groups and a selection reach the characters under the pointer`, async ({ page }) => {
    await openCase(page, 'identifier-field', { lang: 'ar', adapters: [adapter] });
    const account = field(page, adapter, 'account');
    expect(await account.evaluate((node) => getComputedStyle(node).direction)).toBe('ltr');
    // In front of the second group, of the fourth and of the last one, and behind the last character.
    for (const [shown, caret] of [[5, 4], [15, 12], [25, 20], [29, 24]] as const) {
      await leave(page);
      await expect(account).toHaveValue(grouped);
      const { x, y } = await point(account, shown);
      await page.mouse.click(x + (shown === 29 ? 3 : 1), y);
      await expect.poll(() => selected(account), `a click in front of ${shown}`).toEqual([plain, caret, caret]);
    }
    await leave(page);
    await expect(account).toHaveValue(grouped);
    const from = await point(account, 15), to = await point(account, 24);
    await page.mouse.move(from.x + 1, from.y);
    await page.mouse.down();
    await page.mouse.move((from.x + to.x) / 2, to.y, { steps: 4 });
    await page.mouse.move(to.x + 1, to.y, { steps: 4 });
    expect((await selected(account))[0], 'while the button is held').toBe(grouped);
    await page.mouse.up();
    await expect.poll(() => selected(account)).toEqual([plain, 12, 20]);
    await page.keyboard.press('ControlOrMeta+C');
    await leave(page);
    await field(page, adapter, 'residency').focus();
    await page.keyboard.press('ControlOrMeta+V');
    await expect(field(page, adapter, 'residency')).toHaveValue('00123456');
  });

  test(`[if-select] ${adapter}: a script or a password manager that selects the idle field replaces the number`, async ({ page }) => {
    await openCase(page, 'identifier-field', { adapters: [adapter] });
    const sent = await watchSubmissions(page, adapter), account = field(page, adapter, 'account');
    await field(page, adapter, 'national').fill('1000000000');
    await account.fill(other);
    await expect(account).toHaveValue(other);
    await leave(page);
    await expect(account).toHaveValue('SA85 1111 1111 1111 1111 1111');
    await account.evaluate((node: HTMLInputElement) => node.select());
    await expect.poll(() => selected(account)).toEqual([other, 0, 24]);
    await page.keyboard.type(plain);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await sent())?.filter(([name]) => name === 'account')).toEqual([['account', plain]]);
  });

  test(`[if-paste] ${adapter}: a copied number loses its spaces, hyphens and marks, and the caret stays behind it`, async ({ page }) => {
    await openCase(page, 'identifier-field', { lang: 'ar', adapters: [adapter] });
    for (const [id, text, expected] of [['national', '\u200f1000-000 001', '1000000001'], ['residency', '\u0662\u0660\u0660\u0660\u00a0\u0660\u0660\u0660\u00a0\u0660\u0660\u0661 ', '2000000001'], ['account', ' sa10 0000 0000 0000 0000 0000\u200e', 'SA1000000000000000000000']] as const) {
      const input = field(page, adapter, id);
      await copyText(page, text);
      await input.focus();
      await page.keyboard.press('ControlOrMeta+A');
      await page.keyboard.press('ControlOrMeta+V');
      await expect.poll(() => selected(input), id).toEqual([expected, expected.length, expected.length]);
      await page.keyboard.press('Tab');
      await expect(message(page, adapter, id)).toHaveCount(0);
    }
    // Two characters typed in the middle, one of them an Arabic digit, keep the caret behind them.
    const national = field(page, adapter, 'national');
    await national.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.type(' 7\u0668');
    await expect.poll(() => selected(national)).toEqual(['178000000001', 3, 3]);
  });

  test(`[if-press] ${adapter}: a message that appears when focus leaves takes no click from the button below`, async ({ page }) => {
    await openCase(page, 'identifier-field', { adapters: [adapter] });
    const companion = field(page, adapter, 'companion');
    await field(page, adapter, 'national').fill('1000000000');
    await companion.click();
    await page.keyboard.type('1000');
    expect(await hold(page, section(page, adapter).getByRole('button', { name: 'Send the request' }))).toBe(0);
    await expect(message(page, adapter, 'companion')).toHaveCount(0);
    await page.mouse.up();
    // The click arrived: the browser refuses the submission and takes the reader back to the number.
    await expect(companion).toBeFocused();
    await expect(message(page, adapter, 'companion')).toHaveText('Enter the 10 digits of a national ID. The first digit is 1.');
  });

  test(`[if-window] ${adapter}: a look at another window leaves an unfinished number alone`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only the DevTools protocol of Chromium can take the focus from a window.');
    await openCase(page, 'identifier-field', { adapters: [adapter] });
    const account = field(page, adapter, 'account');
    await account.fill('SA85 11');
    const window = await openOtherWindow(page);
    await expect(message(page, adapter, 'account')).toHaveCount(0);
    await expect(account).toHaveValue('SA8511');
    await window.back();
    await expect(account).toBeFocused();
    await page.keyboard.type('1');
    await expect(account).toHaveValue('SA85111');
    await page.keyboard.press('Tab');
    await expect(message(page, adapter, 'account')).toHaveCount(1);
  });

  test(`[if-formats] ${adapter}: ten digits and the first digit decide, nothing else`, async ({ page }) => {
    await openCase(page, 'identifier-field', { adapters: [adapter] });
    for (const [id, first, wrong] of [['national', '1', '2'], ['residency', '2', '7'], ['companion', '1', '7'], ['holder', '1', '3'], ['holder', '2', '7']] as const) {
      const input = field(page, adapter, id);
      for (const [text, valid] of [[`${first}000000000`, true], [`${first}999999999`, true], [`${wrong}000000000`, false], [`${first}00000000`, false], [`${first}0000000000`, false], [`${first}00000000a`, false]] as const) {
        await input.fill(text);
        await leave(page);
        await expect(message(page, adapter, id), `${id} ${text}`).toHaveCount(valid ? 0 : 1);
        expect(await input.evaluate((node: HTMLInputElement) => node.validity.customError), `${id} ${text}`).toBe(!valid);
        await expect(input).toHaveValue(text);
      }
    }
    // The application's own error stays for as long as the application shows it, whatever the number is.
    const commercial = field(page, adapter, 'commercial');
    for (const [text, valid] of [['7000000001', true], ['1000000000', false]] as const) {
      await commercial.fill(text);
      await leave(page);
      await expect(message(page, adapter, 'commercial')).toHaveText('No establishment is registered under this number.');
      expect(await commercial.evaluate((node: HTMLInputElement) => node.validity.customError), text).toBe(!valid);
    }
  });

  test(`[if-submit] ${adapter}: Enter submits canonical numbers once each, and a wrong number leads back to its field`, async ({ page }) => {
    await openCase(page, 'identifier-field', { adapters: [adapter] });
    const sent = await watchSubmissions(page, adapter), national = field(page, adapter, 'national');
    await field(page, adapter, 'holder').focus();
    await page.keyboard.press('Enter');
    await expect(national).toBeFocused();
    expect(await national.evaluate((node: HTMLInputElement) => node.validity.valueMissing)).toBe(true);
    await page.keyboard.type('2000000000');
    await page.keyboard.press('Enter');
    await expect(national).toBeFocused();
    await expect(message(page, adapter, 'national')).toHaveText('Enter the 10 digits of a national ID. The first digit is 1.');
    await expect(national).toHaveAccessibleDescription('10 digits, the first one is 1. Enter the 10 digits of a national ID. The first digit is 1.');
    expect(await sent()).toBeNull();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('\u0661000000000');
    await expect(message(page, adapter, 'national')).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect.poll(sent).toEqual([['national', '1000000000'], ['residency', ''], ['commercial', '7000000000'], ['holder', ''], ['account', plain], ['guardian', '1000000000'], ['companion', '']]);
  });

  test(`[if-enter] ${adapter}: Enter right behind the last character submits the whole number`, async ({ page }) => {
    await openCase(page, 'identifier-field', { adapters: [adapter] });
    const sent = await watchSubmissions(page, adapter), account = field(page, adapter, 'account');
    await field(page, adapter, 'national').fill('1000000000');
    await account.fill(other.slice(0, -1));
    await rendered(page);
    await typeAndSubmit(account, other.slice(-1));
    expect((await sent())?.filter(([name]) => name === 'account')).toEqual([['account', other]]);
  });

  test(`[if-reset] ${adapter}: the reset button brings back the numbers and takes the messages away`, async ({ page }) => {
    await openCase(page, 'identifier-field', { adapters: [adapter] });
    await field(page, adapter, 'account').fill('SA85');
    await field(page, adapter, 'companion').fill('1000');
    await leave(page);
    await expect(message(page, adapter, 'account')).toHaveCount(1);
    await expect(message(page, adapter, 'companion')).toHaveCount(1);
    await section(page, adapter).getByRole('button', { name: 'Clear the form' }).click();
    await expect(field(page, adapter, 'account')).toHaveValue(grouped);
    await expect(field(page, adapter, 'companion')).toHaveValue('');
    await expect(message(page, adapter, 'account')).toHaveCount(0);
    await expect(message(page, adapter, 'companion')).toHaveCount(0);
    expect(await section(page, adapter).locator('form').evaluate((form: HTMLFormElement) => new FormData(form).getAll('account'))).toEqual([plain]);
  });

  test(`[if-groups] ${adapter}: in an Arabic page the number starts at the left, its hint and message at the right`, async ({ page }) => {
    await openCase(page, 'identifier-field', { lang: 'ar', adapters: [adapter] });
    const account = field(page, adapter, 'account');
    await account.fill('SA8511111111111111111112');
    await leave(page);
    await expect(account).toHaveValue('SA85 1111 1111 1111 1111 1112');
    expect(await account.evaluate((node) => [getComputedStyle(node).direction, getComputedStyle(node).textAlign])).toEqual(['ltr', 'start']);
    const shown = message(page, adapter, 'account'), area = await box(account);
    await expect(shown).toHaveText('أدخل رقم آيبان من 24 خانة يبدأ بالحرفين SA.');
    for (const text of [shown, page.locator(`#${adapter}-account-hint`)]) {
      expect(await text.evaluate((node) => getComputedStyle(node).direction)).toBe('rtl');
      expect(Math.abs((await rightEdge(text)) - area.right)).toBeLessThanOrEqual(2);
    }
  });

  test(`[if-narrow] ${adapter}: a grouped IBAN and a number in a card are readable at 320 px, and nothing overflows at 200 %`, async ({ page }) => {
    await openCase(page, 'identifier-field', { lang: 'ar', adapters: [adapter], viewport: { width: 320, height: 800 } });
    await field(page, adapter, 'companion').fill('1000000000');
    await rendered(page);
    const clipped = () => section(page, adapter).locator('.hw-input').evaluateAll((inputs) => inputs.filter((input) => input.scrollWidth > input.clientWidth).map((input) => input.id));
    expect(await clipped()).toEqual([]);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'sideways overflow').toBeLessThanOrEqual(0);
    expect(await loneMarks(section(page, adapter)), 'required marks on a line of their own').toEqual([]);
    // An IBAN, and a number in the card, are longer than their field then: the browser scrolls the text with the caret.
    expect((await clipped()).filter((id) => !/-(?:account|paid|companion)$/.test(id))).toEqual([]);
  });
}
