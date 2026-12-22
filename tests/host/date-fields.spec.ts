import { expect, test, type Locator, type Page } from '@playwright/test';
import { copyText, hold, loneMarks, openOtherWindow, rendered, typeAndSubmit, watchSubmissions } from './fields';
import { qualityCases } from './quality';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

// date-fields: what only a browser shows of DateFields. The groups of the case are birth (required, with limits and
// autofill), issued (Umm al-Qura), expiry (an error of the application), entry (disabled), approved (read-only), travel
// (named by a Field) and return (a hidden legend inside a narrow card).
const PARTS = ['day', 'month', 'year'] as const;
const LANGUAGES = ['en', 'ar'] as const;
const group = (page: Page, adapter: Adapter, id: string) => page.locator(`#${adapter}-${id}`);
const part = (page: Page, adapter: Adapter, id: string, name: (typeof PARTS)[number]) => group(page, adapter, id).locator(`[data-part="${name}"] input`);
const texts = (page: Page, adapter: Adapter, id: string) => group(page, adapter, id).locator('.hw-input').evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
const message = (page: Page, adapter: Adapter, id: string) => group(page, adapter, id).locator('.hw-error');
const caret = (input: Locator) => input.evaluate((node: HTMLInputElement) => [node.selectionStart, node.selectionEnd]);
/** Types over the texts of a group, with Tab between the inputs. */
async function typeDate(page: Page, adapter: Adapter, id: string, ...date: string[]): Promise<void> {
  await part(page, adapter, id, 'day').focus();
  await page.keyboard.press('ControlOrMeta+A');
  for (const [index, text] of date.entries()) {
    if (index) await page.keyboard.press('Tab');
    await page.keyboard.type(text);
  }
}
/** Three texts in one go, then a press beside the form. */
async function fillDate(page: Page, adapter: Adapter, id: string, ...date: string[]): Promise<void> {
  for (const [index, name] of PARTS.entries()) await part(page, adapter, id, name).fill(date[index] ?? '');
  await page.mouse.click(2, 2);
}
/** How many rows the inputs of a group take. */
const rows = (page: Page, adapter: Adapter, id: string) => group(page, adapter, id).locator('.hw-input').evaluateAll((inputs) => new Set(inputs.map((input) => Math.round(input.getBoundingClientRect().bottom))).size);

// React and Vue write the text of an input as its `value` attribute too, vanilla and Angular as the property alone. The
// attribute is the default value and nobody perceives it; the texts of each adapter are compared below.
const ignoreAttributes = ['value'];

qualityCases('date-fields', { ignoreAttributes });
test.describe('with the messages of the component', () => {
  qualityCases('date-fields', {
    ignoreAttributes,
    prepare: async (page, adapter) => {
      await fillDate(page, adapter, 'issued', '1', '1', '1100');
      await fillDate(page, adapter, 'travel', '12');
      await fillDate(page, adapter, 'return', '31', '2', '2026');
      await section(page, adapter).locator('form').evaluate((form: HTMLFormElement) => form.requestSubmit());
      await expect(section(page, adapter).locator('.hw-error')).toHaveCount(5);
    },
  });
});

for (const adapter of ADAPTERS) {
  test(`[df-keys] ${adapter}: Tab follows day, month, year in both directions and the arrows stay in an input`, async ({ page }) => {
    for (const lang of LANGUAGES) {
      await openCase(page, 'date-fields', { lang, adapters: [adapter] });
      const [day, month, year] = PARTS.map((name) => part(page, adapter, 'birth', name)) as [Locator, Locator, Locator];
      const [first, second, third] = [await box(day), await box(month), await box(year)];
      if (lang === 'ar') expect([first.left > second.right, second.left > third.right]).toEqual([true, true]);
      else expect([first.right < second.left, second.right < third.left]).toEqual([true, true]);
      await day.focus();
      await page.keyboard.type('15');
      await page.keyboard.press('ArrowRight');
      await expect(day).toBeFocused();
      expect(await caret(day)).toEqual([2, 2]);
      await page.keyboard.press('ArrowLeft');
      expect(await caret(day)).toEqual([1, 1]);
      await page.keyboard.press('Tab');
      await expect(month).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(year).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(part(page, adapter, 'issued', 'day')).toBeFocused();
      for (let step = 0; step < 3; step++) await page.keyboard.press('Shift+Tab');
      await expect(day).toBeFocused();
      expect(await caret(day)).toEqual([0, 2]);
      // The disabled group is left out; a read-only one is reached and keeps its text.
      await part(page, adapter, 'expiry', 'year').focus();
      await page.keyboard.press('Tab');
      await expect(part(page, adapter, 'approved', 'day')).toBeFocused();
      await page.keyboard.type('9');
      expect(await texts(page, adapter, 'approved')).toEqual(['15', '1', '2026']);
    }
  });

  test(`[df-paste] ${adapter}: a pasted text loses its spaces and marks, and nothing of it is cut`, async ({ page }) => {
    await openCase(page, 'date-fields', { lang: 'ar', adapters: [adapter] });
    for (const [name, text, expected] of [['day', ' 15', '15'], ['day', '\u200f15', '15'], ['day', '\u0661\u0665', '15'], ['month', '\u00a003 ', '03'], ['year', '\u200e 1990', '1990'], ['year', '19905', '19905'], ['day', '15/03/1990', '15/03/1990']] as const) {
      const input = part(page, adapter, 'birth', name);
      await input.fill('');
      await copyText(page, text);
      await input.focus();
      await page.keyboard.press('ControlOrMeta+V');
      await expect(input, JSON.stringify(text)).toHaveValue(expected);
    }
    await page.keyboard.press('Shift+Tab');
    await expect(message(page, adapter, 'birth')).toHaveText('أدخل تاريخًا صحيحًا من 1900-01-01 إلى 2026-12-31.');
    await expect(part(page, adapter, 'birth', 'day')).toHaveAttribute('aria-invalid', 'true');
  });

  test(`[df-press] ${adapter}: a message that appears when focus leaves takes no click from the button below`, async ({ page }) => {
    await openCase(page, 'date-fields', { adapters: [adapter] });
    await fillDate(page, adapter, 'birth', '5', '3', '1990');
    await part(page, adapter, 'travel', 'day').click();
    await page.keyboard.type('12');
    expect(await hold(page, section(page, adapter).getByRole('button', { name: 'Send the request' }))).toBe(0);
    await expect(message(page, adapter, 'travel')).toHaveCount(0);
    await page.mouse.up();
    // The click arrived: the browser refuses the submission and takes the reader to the empty month.
    await expect(part(page, adapter, 'travel', 'month')).toBeFocused();
    await expect(message(page, adapter, 'travel')).toHaveText('Enter the day, the month and the four digits of the year.');
  });

  test(`[df-label] ${adapter}: the label of a Field leads to the day, the label of an input to that input without a message`, async ({ page }) => {
    await openCase(page, 'date-fields', { lang: 'ar', adapters: [adapter] });
    await section(page, adapter).getByText('تاريخ السفر', { exact: true }).click();
    await expect(part(page, adapter, 'travel', 'day')).toBeFocused();
    await page.keyboard.type('12');
    await group(page, adapter, 'travel').getByText('الشهر', { exact: true }).click();
    await expect(part(page, adapter, 'travel', 'month')).toBeFocused();
    await rendered(page);
    await expect(message(page, adapter, 'travel')).toHaveCount(0);
    await page.mouse.click(2, 2);
    await expect(message(page, adapter, 'travel')).toHaveCount(1);
  });

  test(`[df-window] ${adapter}: a look at another window leaves an unfinished date alone`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only the DevTools protocol of Chromium can take the focus from a window.');
    await openCase(page, 'date-fields', { adapters: [adapter] });
    await part(page, adapter, 'travel', 'day').click();
    await page.keyboard.type('12');
    const other = await openOtherWindow(page);
    await expect(message(page, adapter, 'travel')).toHaveCount(0);
    await other.back();
    await expect(part(page, adapter, 'travel', 'day')).toBeFocused();
    await expect(message(page, adapter, 'travel')).toHaveCount(0);
    await page.keyboard.press('Shift+Tab');
    await expect(message(page, adapter, 'travel')).toHaveCount(1);
  });

  test(`[df-submit] ${adapter}: Enter submits ISO dates, and an impossible date leads back to the input to correct`, async ({ page }) => {
    await openCase(page, 'date-fields', { adapters: [adapter] });
    const sent = await watchSubmissions(page, adapter), day = part(page, adapter, 'birth', 'day');
    await part(page, adapter, 'expiry', 'day').focus();
    await page.keyboard.press('Enter');
    await expect(day).toBeFocused();
    await expect(message(page, adapter, 'birth')).toHaveText('Enter your date of birth.');
    await typeDate(page, adapter, 'birth', '31', '2', '1990');
    await page.keyboard.press('Enter');
    await expect(day).toBeFocused();
    await expect(message(page, adapter, 'birth')).toHaveText('Enter a real date from 1900-01-01 to 2026-12-31.');
    await expect(day).toHaveAccessibleDescription('');
    await expect(group(page, adapter, 'birth')).toHaveAccessibleDescription('As written in your passport, for example 5 3 1990. Enter a real date from 1900-01-01 to 2026-12-31.');
    expect(await sent()).toBeNull();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('\u0662\u0668');
    await expect(message(page, adapter, 'birth')).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect.poll(sent).toEqual([['birth', '1990-02-28'], ['issued', '2025-06-26'], ['expiry', '2024-02-29'], ['approved', '2026-01-15'], ['travel', ''], ['return', '2026-03-09']]);
  });

  test(`[df-enter] ${adapter}: Enter right behind the last digit submits the whole date`, async ({ page }) => {
    await openCase(page, 'date-fields', { adapters: [adapter] });
    const sent = await watchSubmissions(page, adapter), year = part(page, adapter, 'birth', 'year');
    await typeDate(page, adapter, 'birth', '5', '3', '199');
    await rendered(page);
    await typeAndSubmit(year, '0');
    expect((await sent())?.[0]).toEqual(['birth', '1990-03-05']);
  });

  test(`[df-reset] ${adapter}: the reset button brings back the dates and takes the messages away`, async ({ page }) => {
    await openCase(page, 'date-fields', { adapters: [adapter] });
    await fillDate(page, adapter, 'issued', '31', '1', '1447');
    await fillDate(page, adapter, 'travel', '12', '1');
    await expect(message(page, adapter, 'issued')).toHaveCount(1);
    await expect(message(page, adapter, 'travel')).toHaveCount(1);
    await section(page, adapter).getByRole('button', { name: 'Clear the form' }).click();
    await expect(message(page, adapter, 'issued')).toHaveCount(0);
    await expect(message(page, adapter, 'travel')).toHaveCount(0);
    expect(await texts(page, adapter, 'issued')).toEqual(['1', '1', '1447']);
    expect(await texts(page, adapter, 'travel')).toEqual(['', '', '']);
    expect(await section(page, adapter).locator('form').evaluate((form: HTMLFormElement) => new FormData(form).get('issued'))).toBe('2025-06-26');
    await expect(section(page, adapter).locator('[aria-invalid="true"]')).toHaveCount(1);
  });

  test(`[df-autofill] ${adapter}: the inputs carry the three birthday tokens and take texts that are written without focus`, async ({ page }) => {
    await openCase(page, 'date-fields', { adapters: [adapter] });
    const tokens = section(page, adapter).locator('.hw-input[autocomplete]');
    expect(await tokens.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).autocomplete))).toEqual(['bday-day', 'bday-month', 'bday-year']);
    // As a browser fills: past the value that React keeps on the element, one input after the other, without focus.
    await tokens.evaluateAll((inputs) => inputs.forEach((input, index) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, ['05', '03', '1990'][index]);
      for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }));
    }));
    await expect.poll(() => section(page, adapter).locator('form').evaluate((form: HTMLFormElement) => new FormData(form).get('birth'))).toBe('1990-03-05');
    expect(await texts(page, adapter, 'birth')).toEqual(['05', '03', '1990']);
    await expect(message(page, adapter, 'birth')).toHaveCount(0);
  });

  test(`[df-lines] ${adapter}: the line of an input turns to the colour of success with the whole date only`, async ({ page }) => {
    await openCase(page, 'date-fields', { adapters: [adapter] });
    /** The tokens of the colour each line has; it is drawn while its input has focus. */
    const lines = () => group(page, adapter, 'birth').locator('.hw-input').evaluateAll((inputs) => inputs.map((input) => {
      const image = getComputedStyle(input).backgroundImage, probe = input.parentElement!.appendChild(document.createElement('i'));
      const names = ['field-active', 'primary-text', 'danger'].filter((name) => { probe.style.color = `var(--hw-color-${name})`; return image.includes(getComputedStyle(probe).color); });
      probe.remove();
      return names.join(' ');
    }));
    expect(await lines()).toEqual(['field-active', 'field-active', 'field-active']);
    await typeDate(page, adapter, 'birth', '45', '3');
    await expect.poll(lines).toEqual(['field-active', 'field-active', 'field-active']);
    await typeDate(page, adapter, 'birth', '15', '3', '1990');
    await expect.poll(lines).toEqual(['primary-text', 'primary-text', 'primary-text']);
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('1800');
    await page.keyboard.press('Tab');
    await expect.poll(lines).toEqual(['field-active', 'field-active', 'danger']);
  });

  test(`[df-red] ${adapter}: an input turns red together with the message, not while the reader still types the date`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCase(page, 'date-fields', { adapters: [adapter] });
    /** The inputs whose border or line is red. */
    const red = () => group(page, adapter, 'birth').evaluate((node) => {
      const probe = node.appendChild(document.createElement('i'));
      probe.style.color = 'var(--hw-color-danger)';
      const danger = getComputedStyle(probe).color;
      probe.remove();
      return [...node.querySelectorAll('[data-part]')].filter((label) => {
        const style = getComputedStyle(label.querySelector('.hw-input')!);
        return style.borderTopColor === danger || style.backgroundImage.includes(danger);
      }).map((label) => label.getAttribute('data-part'));
    });
    await typeDate(page, adapter, 'birth', '45', '3', '1990');
    await rendered(page);
    expect([await red(), await message(page, adapter, 'birth').count()], 'the date is complete and wrong, the focus is in the year').toEqual([[], 0]);
    await page.keyboard.press('Tab');
    await expect(message(page, adapter, 'birth')).toHaveCount(1);
    await expect.poll(red).toEqual(['day']);
    // A new day: the old message is gone, and the browser would keep the red of the input.
    await part(page, adapter, 'birth', 'day').focus();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await expect(message(page, adapter, 'birth')).toHaveCount(0);
    expect(await red()).toEqual([]);
    await page.keyboard.type('15');
    await page.mouse.click(2, 2);
    await rendered(page);
    expect([await red(), await message(page, adapter, 'birth').count()]).toEqual([[], 0]);
  });

  test(`[df-message] ${adapter}: a date in a message is never broken at the end of a line`, async ({ page }) => {
    for (const lang of LANGUAGES) {
      await openCase(page, 'date-fields', { lang, adapters: [adapter], viewport: { width: 320, height: 800 } });
      await fillDate(page, adapter, 'issued', '1', '1', '1100');
      const dates = message(page, adapter, 'issued').locator('bdi');
      await expect(dates).toHaveText(['1924-08-01', '2077-11-16']);
      // The widths at which one of the two dates meets the end of the line.
      for (let width = 320; width <= 480; width += 8) {
        await page.setViewportSize({ width, height: 800 });
        expect(await dates.evaluateAll((nodes) => nodes.map((node) => node.getClientRects().length)), `${lang} at ${width} px`).toEqual([1, 1]);
      }
    }
  });

  test(`[df-narrow] ${adapter}: the three inputs stay in one row at 320 px and in a card of 16rem`, async ({ page }) => {
    for (const [lang, width] of [['en', 320], ['ar', 320], ['ar', 1280]] as const) {
      await openCase(page, 'date-fields', { lang, adapters: [adapter], viewport: { width, height: 800 } });
      const row = await box(group(page, adapter, 'birth').locator('.hw-date-fields-inputs'));
      const widths = async (id: string) => group(page, adapter, id).locator('.hw-input').evaluateAll((inputs) => inputs.map((input) => Math.round(input.getBoundingClientRect().width)));
      expect(await widths('birth')).toEqual([80, 80, 112]);
      expect(await rows(page, adapter, 'birth')).toBe(1);
      const day = await box(part(page, adapter, 'birth', 'day'));
      expect(Math.abs(lang === 'ar' ? row.right - day.right : day.left - row.left)).toBeLessThanOrEqual(0.5);
      const [short, middle, long] = await widths('return');
      expect([await rows(page, adapter, 'return'), short === middle, short! >= 60, long! >= 84]).toEqual([1, true, true, true]);
      // The hidden legend leaves no gap above the inputs.
      expect((await box(group(page, adapter, 'return').locator('.hw-date-fields-inputs'))).top - (await box(group(page, adapter, 'return'))).top).toBeLessThanOrEqual(0.5);
    }
  });

  test(`[df-text-size] ${adapter}: text of 200 % keeps every date readable at 320 px`, async ({ page }) => {
    await openCase(page, 'date-fields', { lang: 'ar', adapters: [adapter], viewport: { width: 320, height: 800 } });
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'sideways overflow').toBeLessThanOrEqual(0);
    expect(await loneMarks(section(page, adapter)), 'required marks on a line of their own').toEqual([]);
    for (const id of ['issued', 'expiry', 'entry', 'approved', 'return']) {
      // The year moves below the day and the month; in the card, whose padding grows too, each input has a row.
      expect(await rows(page, adapter, id), id).toBe(id === 'return' ? 3 : 2);
      expect(await group(page, adapter, id).locator('.hw-input, .hw-label').evaluateAll((nodes) => nodes.filter((node) => !node.classList.contains('hw-sr-only') && node.scrollWidth > node.clientWidth).length), `${id}: clipped texts`).toBe(0);
    }
  });
}
