import { expect, test, type Locator, type Page } from '@playwright/test';
import { view } from './choices';
import { rendered } from './fields';
import { qualityCases } from './quality';
import { ADAPTERS, computed, openCase, section, type Adapter } from './support';

// error-summary: what only a browser shows of ErrorSummary. The case error-summary is a page that opens with its errors.
// The case error-summary-form is a form that the application checks, under a sticky header of 72 px; its last field is
// inside a closed section of an accordion.
const LANGUAGES = ['en', 'ar'] as const;
const FIELDS = ['name', 'delivery', 'documents', 'reason', 'phone'] as const;
type Field = (typeof FIELDS)[number];
/** The control that takes the focus for a field: of a group its first option. */
const control = (page: Page, adapter: Adapter, field: Field) => page.locator(`#${adapter}-${field}${['delivery', 'documents', 'reason'].includes(field) ? '-0' : ''}`);
/** The legend of a group, the label of a control, or the label of the Field around a group. */
const label = (page: Page, adapter: Adapter, field: Field) => page.locator(`#${adapter}-${field} > legend, label[for="${adapter}-${field}"]`);
const summary = (page: Page, adapter: Adapter) => page.locator(`#${adapter}-errors`);
const links = (page: Page, adapter: Adapter) => summary(page, adapter).locator('.hw-error-summary-list a');
const press = async (page: Page, node: Locator) => { await node.focus(); await page.keyboard.press('Enter'); };
const send = (page: Page, adapter: Adapter) => press(page, section(page, adapter).locator('button[type="submit"]'));
const requestSubmit = (page: Page, adapter: Adapter) => section(page, adapter).locator('form').evaluate((form: HTMLFormElement) => form.requestSubmit());

/** Waits for the motion that a link starts, such as an accordion that opens. */
const settled = (page: Page) => page.evaluate(async () => { await Promise.all(document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity).map((animation) => animation.finished.catch(() => undefined))); });

/** The rows of a list item, from its top, in which its mark is drawn: a screenshot of the strip before the text. */
async function markRows(page: Page, item: Locator): Promise<{ first: number; last: number }> {
  await item.scrollIntoViewIfNeeded();
  const clip = await item.evaluate((node) => {
    const own = node.getBoundingClientRect(), list = node.parentElement!.getBoundingClientRect(), rtl = getComputedStyle(node).direction === 'rtl';
    return { x: rtl ? own.right : list.left, y: own.top, width: rtl ? list.right - own.right : own.left - list.left, height: own.height };
  });
  // One row of the picture for one CSS pixel, also on a screen with more device pixels.
  const png = (await page.screenshot({ clip, scale: 'css' })).toString('base64');
  return page.evaluate(async (source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight }), context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height), rows: number[] = [];
    for (let row = 0; row < canvas.height; row++) for (let column = 0; column < canvas.width; column++) {
      const at = (row * canvas.width + column) * 4;
      if (Math.abs(data[at]! - data[0]!) + Math.abs(data[at + 1]! - data[1]!) + Math.abs(data[at + 2]! - data[2]!) > 200) { rows.push(row); break; }
    }
    return { first: rows[0] ?? -1, last: rows.at(-1) ?? -1 };
  }, png);
}

qualityCases('error-summary');
test.describe('with the errors of a submission', () => {
  qualityCases('error-summary-form', { prepare: async (page, adapter) => { await requestSubmit(page, adapter); await expect(links(page, adapter)).toHaveCount(FIELDS.length); } });
});

for (const adapter of ADAPTERS) {
  test(`[es-submit] ${adapter}: a failed submission brings the reader to the summary, which is seen from its title to its last link`, async ({ page }) => {
    for (const lang of LANGUAGES) for (const width of [1280, 320]) {
      await openCase(page, 'error-summary-form', { lang, adapters: [adapter], viewport: { width, height: 800 } });
      await expect(summary(page, adapter)).toBeHidden();
      await send(page, adapter);
      await expect(summary(page, adapter)).toBeFocused();
      await expect(links(page, adapter)).toHaveCount(FIELDS.length);
      expect(await view(summary(page, adapter)), `${lang} ${width}`).toBe('seen');
      // The focus was moved by a script after a press on a button: the ring shows where it went.
      const ring = await computed(summary(page, adapter), ['outline-style', 'outline-width']);
      expect([ring['outline-style'], Number.parseFloat(ring['outline-width']!) >= 2]).toEqual(['solid', true]);
      await expect(page.getByRole('group', { name: lang === 'ar' ? 'لم يُرسل الطلب' : 'The request was not sent', exact: true })).toBeFocused();
    }
  });

  // Two tests: each follows a link to every field in both languages.
  for (const width of [1280, 320]) test(`[es-links] ${adapter} at ${width} px: a link moves the focus to the control and shows its label below the sticky header`, async ({ page }) => {
    for (const lang of LANGUAGES) {
      await openCase(page, 'error-summary-form', { lang, adapters: [adapter], viewport: { width, height: 800 } });
      await send(page, adapter);
      await expect(links(page, adapter)).toHaveCount(FIELDS.length);
      const address = page.url();
      for (const [index, field] of FIELDS.entries()) {
        await press(page, links(page, adapter).nth(index));
        await expect(control(page, adapter, field)).toBeFocused();
        await settled(page);
        expect.soft(await view(label(page, adapter, field)), `the label of ${field}, ${lang}`).toBe('seen');
        expect.soft(await view(control(page, adapter, field)), `the control of ${field}, ${lang}`).toBe('seen');
      }
      // Tab goes on from the control, and the address is left to the application.
      await page.keyboard.press('Tab');
      await expect(section(page, adapter).locator('button[type="submit"]')).toBeFocused();
      expect(page.url()).toBe(address);
      // A press with the pointer does the same.
      await links(page, adapter).nth(1).click();
      await expect(control(page, adapter, 'delivery')).toBeFocused();
      expect(await view(label(page, adapter, 'delivery'))).toBe('seen');
    }
  });

  test(`[es-again] ${adapter}: a repeated submission comes back to a summary that is out of view or partly covered, and leaves the page where it is when the summary is seen`, async ({ page }) => {
    await openCase(page, 'error-summary-form', { adapters: [adapter], viewport: { width: 1280, height: 800 } });
    await send(page, adapter);
    await expect(summary(page, adapter)).toBeFocused();
    const submitFrom = async (top: number) => {
      await control(page, adapter, 'name').evaluate((node) => node.focus({ preventScroll: true }));
      await summary(page, adapter).evaluate((node, place) => { window.scrollBy({ top: node.getBoundingClientRect().top - place, behavior: 'instant' }); }, top);
      const from = await page.evaluate(() => scrollY);
      await requestSubmit(page, adapter);
      await expect(summary(page, adapter)).toBeFocused();
      await rendered(page);
      return { moved: (await page.evaluate(() => scrollY)) !== from, view: await view(summary(page, adapter)) };
    };
    for (const top of [-500, -100, 0, 40]) expect(await submitFrom(top), `the summary at ${top} px`).toEqual({ moved: true, view: 'seen' });
    expect(await submitFrom(90)).toEqual({ moved: false, view: 'seen' });
  });

  test(`[es-update] ${adapter}: the summary lists what is still wrong, and leaves without the focus when nothing is`, async ({ page }) => {
    await openCase(page, 'error-summary-form', { adapters: [adapter] });
    await send(page, adapter);
    await control(page, adapter, 'name').fill('Applicant');
    await control(page, adapter, 'documents').check();
    await send(page, adapter);
    await expect(links(page, adapter)).toHaveText(['Choose how to receive the document.', 'Choose a reason.', 'Enter the extension number.']);
    await expect(summary(page, adapter)).toBeFocused();
    await expect(section(page, adapter).locator('.hw-error')).toHaveCount(3);
    await press(page, links(page, adapter).nth(2));
    await expect(control(page, adapter, 'phone')).toBeFocused();
    await page.keyboard.type('1024');
    await control(page, adapter, 'delivery').check();
    await control(page, adapter, 'reason').check();
    await send(page, adapter);
    await expect(summary(page, adapter)).toBeHidden();
    await expect(section(page, adapter).locator('.hw-error')).toHaveCount(0);
    await expect(section(page, adapter).locator('button[type="submit"]')).toBeFocused();
  });

  test(`[es-reset] ${adapter}: a reset takes the summary and every message away and leaves no gap`, async ({ page }) => {
    await openCase(page, 'error-summary-form', { adapters: [adapter] });
    const height = () => section(page, adapter).locator('form').evaluate((form) => form.getBoundingClientRect().height), before = await height();
    await send(page, adapter);
    await expect(links(page, adapter)).toHaveCount(FIELDS.length);
    await press(page, section(page, adapter).locator('button[type="reset"]'));
    await expect(summary(page, adapter)).toBeHidden();
    await expect(section(page, adapter).locator('.hw-error')).toHaveCount(0);
    await expect(section(page, adapter).locator('button[type="reset"]')).toBeFocused();
    expect(await height()).toBe(before);
  });

  test(`[es-missing] ${adapter}: a link to a field that is not on the page moves neither the focus nor the address`, async ({ page }) => {
    await openCase(page, 'error-summary-form', { adapters: [adapter] });
    await page.goto(`${page.url()}&missing=1`);
    await page.waitForFunction(() => document.body.dataset.fixtureReady === 'true');
    await send(page, adapter);
    await expect(links(page, adapter)).toHaveCount(FIELDS.length + 1);
    const address = page.url(), last = links(page, adapter).last();
    await press(page, last);
    await expect(last).toBeFocused();
    expect(page.url()).toBe(address);
  });

  test(`[es-details] ${adapter}: a page that opens with its errors keeps the focus at its start, and a link opens a closed section`, async ({ page }) => {
    await openCase(page, 'error-summary', { adapters: [adapter], viewport: { width: 320, height: 640 } });
    expect(await page.evaluate(() => [document.activeElement === document.body, scrollY])).toEqual([true, 0]);
    await press(page, links(page, adapter).last());
    await expect(control(page, adapter, 'phone')).toBeFocused();
    await expect(section(page, adapter).locator('details')).toHaveAttribute('open', '');
    expect(await view(label(page, adapter, 'phone'))).toBe('seen');
  });
}

test('[es-marks] the mark of an entry stands beside the first line of its message', async ({ page }) => {
  for (const lang of LANGUAGES) {
    await openCase(page, 'error-summary', { lang, viewport: { width: 320, height: 800 } });
    for (const adapter of ADAPTERS) {
      const item = summary(page, adapter).locator('.hw-error-summary-list > li').nth(2);
      const { lines, end } = await item.evaluate((node) => {
        const range = document.createRange(), { top } = node.getBoundingClientRect();
        range.selectNodeContents(node.querySelector('a')!);
        const rows = [...range.getClientRects()].map((rect) => rect.bottom - top);
        return { lines: new Set(rows.map(Math.round)).size, end: Math.min(...rows) };
      });
      expect(lines, `${adapter} ${lang}: lines of the message`).toBeGreaterThan(2);
      const mark = await markRows(page, item);
      expect.soft([mark.first >= 0, mark.last <= end], `${adapter} ${lang}: the mark in the rows ${mark.first} to ${mark.last}, the first line down to ${end}`).toEqual([true, true]);
    }
  }
});

test('[es-text-size] text of 200 % keeps the summary and its links on the screen at 320 px', async ({ page }) => {
  for (const lang of LANGUAGES) {
    await openCase(page, 'error-summary', { lang, viewport: { width: 320, height: 800 } });
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${lang}: sideways overflow`).toBeLessThanOrEqual(0);
    for (const adapter of ADAPTERS) {
      const cut = await summary(page, adapter).evaluate((root) => { const around = root.getBoundingClientRect(); return [...root.querySelectorAll('h2, p, a')].filter((node) => { const { left, right } = node.getBoundingClientRect(); return left < around.left || right > around.right || node.scrollWidth > node.clientWidth + 1; }).map((node) => node.textContent); });
      expect.soft(cut, `${adapter} ${lang}: text that leaves the summary`).toEqual([]);
    }
  }
});

test('[es-border] the summary has the same border on every side, also in forced colours', async ({ page, browserName }) => {
  const sides = ['border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width'];
  for (const forcedColors of browserName === 'webkit' ? (['none'] as const) : (['none', 'active'] as const)) {
    await page.emulateMedia({ forcedColors });
    await openCase(page, 'error-summary');
    for (const adapter of ADAPTERS) expect.soft(Object.values(await computed(summary(page, adapter), sides)), `${adapter}, forced colours ${forcedColors}`).toEqual(['1px', '1px', '1px', '1px']);
  }
});
