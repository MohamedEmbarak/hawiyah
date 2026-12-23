import { expect, test, type Locator, type Page } from '@playwright/test';
import { ADAPTERS, computed, openCase, section, type Adapter } from './support';

// What the specs of RadioGroup, CheckboxGroup and ErrorSummary share. The cases of the two groups have the same parts and
// one stylesheet draws both, so the look of the options and of their states is described once.

export const LANGUAGES = ['en', 'ar'] as const;
export const group = (page: Page, adapter: Adapter, id: string): Locator => page.locator(`#${adapter}-${id}`);
export const option = (page: Page, adapter: Adapter, id: string, index: number): Locator => page.locator(`#${adapter}-${id}-${index}`);
export const button = (page: Page, adapter: Adapter, name: string): Locator => section(page, adapter).getByRole('button', { name });

/** The checked values of every group, by the id of the group. */
export const choices = (page: Page, adapter: Adapter): Promise<Record<string, string[]>> => section(page, adapter).locator('fieldset').evaluateAll((groups) =>
  Object.fromEntries(groups.map((node) => [node.id.slice(node.id.indexOf('-') + 1), [...node.querySelectorAll('input')].filter((input) => input.checked).map((input) => input.value)])));

/** 'seen' when the reader sees all of an element: it is on the screen, and nothing such as a sticky header is over it. */
export const view = (locator: Locator): Promise<string> => locator.evaluate((node) => {
  const { left, right, top, bottom } = node.getBoundingClientRect(), place = `${Math.round(top)} to ${Math.round(bottom)} of ${innerHeight}`;
  if (top < 0 || bottom > innerHeight) return `outside the screen: ${place}`;
  for (const [x, y] of [[(left + right) / 2, top + 1], [(left + right) / 2, (top + bottom) / 2], [(left + right) / 2, bottom - 1]] as const) {
    const hit = document.elementFromPoint(x, y);
    if (!hit || !(node.contains(hit) || hit.contains(node))) return `under ${hit?.localName}.${hit?.className} at ${Math.round(y)}: ${place}`;
  }
  return 'seen';
});

/** Collects what the browser writes about a control that it cannot show its message at. */
export function watchValidation(page: Page): string[] {
  const refused: string[] = [];
  page.on('console', (message) => { if (/not focusable/i.test(message.text())) refused.push(message.text()); });
  return refused;
}

/** Where the parts of every option stand on the screen. The lines are those of the label. */
const measure = (page: Page, adapter: Adapter) => section(page, adapter).locator('.hw-choice').evaluateAll((options) => options.map((node) => {
  const rect = (part: Element) => { const { left, right, top, bottom } = part.getBoundingClientRect(); return { left, right, top, bottom, middle: (top + bottom) / 2 }; };
  const control = node.querySelector('input')!, range = document.createRange(), description = node.querySelector('.hw-choice-description');
  const label = node.querySelector('[id$="-label"]') ?? [...node.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && child.textContent!.trim())!;
  range.selectNodeContents(label);
  const lines: { left: number; right: number; top: number; bottom: number; middle: number }[] = [];
  for (const { left, right, top, bottom, width } of range.getClientRects()) {
    const line = lines.find((other) => Math.abs(other.top - top) < 4);
    if (line) Object.assign(line, { left: Math.min(line.left, left), right: Math.max(line.right, right) });
    else if (width) lines.push({ left, right, top, bottom, middle: (top + bottom) / 2 });
  }
  return { id: control.id, group: rect(node.closest('fieldset')!), option: rect(node), control: rect(control), lines, description: description && rect(description) };
}));

/** The colours of the chosen or of another option of a group, of its label and of its description. */
const paint = (page: Page, adapter: Adapter, id: string, chosen: boolean) => group(page, adapter, id).locator('input').evaluateAll((inputs, on) => {
  const input = (inputs as HTMLInputElement[]).find((node) => node.checked === on)!, label = input.closest('label')!, description = label.querySelector('.hw-choice-description');
  const control = getComputedStyle(input), text = getComputedStyle(label);
  return { edge: control.borderTopColor, fill: control.backgroundColor, outline: `${control.outlineStyle} ${control.outlineWidth}`, text: text.color, cursor: text.cursor, description: description && getComputedStyle(description).color };
}, chosen);

interface ChoiceCase {
  /** The start of the test ids. */
  prefix: 'rg' | 'cg';
  id: 'radio-group' | 'checkbox-group';
  /** Groups of the case: a horizontal one, one with an error and a choice, one that is disabled and one that is read-only. */
  plain: string;
  invalid: string;
  disabled: string;
  readOnly: string;
}

/** The look of the groups in the four adapters, and what a read-only group does. */
export function choiceCases({ prefix, id, plain, invalid, disabled, readOnly }: ChoiceCase): void {
  test(`[${prefix}-legend] a group has no frame, and its options start as far below the legend as below the label of a field`, async ({ page }) => {
    for (const lang of LANGUAGES) {
      await openCase(page, id, { lang });
      for (const adapter of ADAPTERS) {
        const groups = section(page, adapter).locator('fieldset');
        for (const node of await groups.all()) expect.soft(await computed(node, ['border-top-width', 'border-inline-start-width', 'padding-top', 'padding-inline-start', 'margin-inline-start', 'margin-top']), `${adapter} ${lang} ${await node.getAttribute('id')}`)
          .toEqual({ 'border-top-width': '0px', 'border-inline-start-width': '0px', 'padding-top': '0px', 'padding-inline-start': '0px', 'margin-inline-start': '0px', 'margin-top': '0px' });
        const gaps = await groups.evaluateAll((nodes) => nodes.map((node) => {
          const list = node.querySelector('.hw-choice-list')!.getBoundingClientRect(), legend = node.querySelector('legend'), hidden = Boolean(legend?.classList.contains('hw-sr-only'));
          // A group without a legend has the label of its Field.
          const name = (legend ?? node.parentElement!.closest('.hw-field')!.querySelector('.hw-label')!).getBoundingClientRect();
          return { id: node.id, hidden, gap: Math.round((list.top - (hidden ? node.getBoundingClientRect().top : name.bottom)) * 10) / 10, aligned: hidden || Math.abs(document.dir === 'rtl' ? list.right - name.right : list.left - name.left) < 0.5 };
        }));
        expect.soft(gaps, `${adapter} ${lang}: the room above the options`).toEqual(gaps.map(({ id: name, hidden }) => ({ id: name, hidden, gap: hidden ? 0 : 8, aligned: true })));
        expect.soft(gaps.filter(({ hidden }) => hidden), `${adapter} ${lang}: groups with a hidden legend`).toHaveLength(1);
      }
    }
  });

  test(`[${prefix}-lines] the control stands beside the first line of its label, and the description below the last one`, async ({ page }) => {
    for (const lang of LANGUAGES) for (const width of [320, 1280]) {
      await openCase(page, id, { lang, viewport: { width, height: 800 } });
      for (const adapter of ADAPTERS) {
        const options = await measure(page, adapter), start = (part: { left: number; right: number }) => (lang === 'ar' ? part.right : part.left);
        for (const { id: name, control, lines, description } of options) {
          expect.soft(Math.abs(control.middle - lines[0]!.middle), `${name} ${lang} ${width}: the middle of the control against the first of ${lines.length} lines`).toBeLessThanOrEqual(1);
          if (!description) continue;
          expect.soft(description.top, `${name} ${lang} ${width}: the description is below the label`).toBeGreaterThanOrEqual(lines.at(-1)!.bottom - 1);
          expect.soft(Math.abs(start(description) - start(lines[0]!)), `${name} ${lang} ${width}: the description starts with the label`).toBeLessThanOrEqual(1);
        }
        if (width === 320) expect(Math.max(...options.map(({ lines }) => lines.length)), 'a label with several lines').toBeGreaterThan(1);
      }
    }
  });

  test(`[${prefix}-narrow] a horizontal group is one row at 1280 px and wraps at 320 px, and no option leaves its group`, async ({ page }) => {
    for (const lang of LANGUAGES) for (const width of [320, 1280]) {
      await openCase(page, id, { lang, viewport: { width, height: 800 } });
      for (const adapter of ADAPTERS) {
        const options = await measure(page, adapter), rows = new Set(options.filter(({ id: name }) => name.startsWith(`${adapter}-${plain}-`)).map((node) => Math.round(node.option.top)));
        if (width === 320) expect.soft(rows.size, `${adapter} ${lang}: rows at 320 px`).toBeGreaterThan(1); else expect.soft(rows.size, `${adapter} ${lang}: rows at 1280 px`).toBe(1);
        for (const { id: name, group: around, option: node, lines } of options) {
          expect.soft([node.left >= around.left - 0.5, node.right <= around.right + 0.5], `${name} ${lang} ${width}: the option in its group`).toEqual([true, true]);
          expect.soft(lines.every((line) => line.left >= node.left - 0.5 && line.right <= node.right + 0.5), `${name} ${lang} ${width}: the text in its option`).toBe(true);
        }
      }
    }
  });

  test(`[${prefix}-text-size] text of 200 % keeps every option on the screen and beside its first line at 320 px`, async ({ page }) => {
    for (const lang of LANGUAGES) {
      await openCase(page, id, { lang, viewport: { width: 320, height: 800 } });
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${lang}: sideways overflow`).toBeLessThanOrEqual(0);
      for (const adapter of ADAPTERS) for (const { id: name, option: node, control, lines } of await measure(page, adapter)) {
        expect.soft([node.left >= 0, node.right <= 320], `${name} ${lang}: on the screen`).toEqual([true, true]);
        expect.soft(control.bottom - control.top, `${name} ${lang}: the control grows with the text`).toBeGreaterThanOrEqual(39);
        expect.soft(Math.abs(control.middle - lines[0]!.middle), `${name} ${lang}: the control and the first line`).toBeLessThanOrEqual(1.5);
      }
    }
  });

  for (const mode of ['light', 'dark'] as const)
    test(`[${prefix}-states] a disabled, a read-only and an invalid option look different from the others (${mode})`, async ({ page }) => {
      await openCase(page, id, { mode });
      for (const adapter of ADAPTERS) for (const chosen of [true, false]) {
        const [usual, off, fixed, wrong] = [await paint(page, adapter, plain, chosen), await paint(page, adapter, disabled, chosen), await paint(page, adapter, readOnly, chosen), await paint(page, adapter, invalid, chosen)];
        const at = `${adapter}, ${chosen ? 'chosen' : 'not chosen'}`;
        expect.soft(off.text, `${at}: the text of a disabled option`).not.toBe(usual.text);
        expect.soft([null, off.text], `${at}: the description of a disabled option`).toContain(off.description);
        expect.soft(off.edge, `${at}: the edge of a disabled option`).not.toBe(usual.edge);
        expect.soft(off.cursor, at).toBe('not-allowed');
        expect.soft(`${fixed.edge} ${fixed.fill}`, `${at}: the control of a read-only option`).not.toBe(`${usual.edge} ${usual.fill}`);
        expect.soft([fixed.text, fixed.cursor], `${at}: the text of a read-only option`).toEqual([usual.text, 'default']);
        expect.soft(wrong.edge, `${at}: the edge of an invalid option`).not.toBe(usual.edge);
        expect.soft(wrong.edge, `${at}: every option of an invalid group`).toBe((await paint(page, adapter, invalid, !chosen)).edge);
      }
    });

  test(`[${prefix}-forced-colours] forced colours tell a disabled and an invalid option from the others`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active' });
    await openCase(page, id);
    for (const adapter of ADAPTERS) for (const chosen of [true, false]) {
      const [usual, off, wrong] = [await paint(page, adapter, plain, chosen), await paint(page, adapter, disabled, chosen), await paint(page, adapter, invalid, chosen)];
      expect.soft(off.text, `${adapter}: the text of a disabled option`).not.toBe(usual.text);
      expect.soft(usual.outline, `${adapter}: a valid option`).toMatch(/^none/);
      expect.soft(wrong.outline, `${adapter}: an invalid option`).toBe('dashed 1px');
    }
  });

  for (const adapter of ADAPTERS)
    test(`[${prefix}-readonly] ${adapter}: a read-only group takes focus and refuses the pointer and the keys`, async ({ page }) => {
      await openCase(page, id, { adapters: [adapter] });
      const before = await choices(page, adapter), [first, second] = [option(page, adapter, readOnly, 0), option(page, adapter, readOnly, 1)];
      expect(before[readOnly]).toHaveLength(1);
      // The options are marked as not available, which Playwright waits for; a reader does not.
      for (const node of [first, second]) await node.locator('..').click({ force: true });
      expect(await choices(page, adapter)).toEqual(before);
      await first.focus();
      await expect(first).toBeFocused();
      for (const key of ['Space', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']) await page.keyboard.press(key);
      await expect(first).toBeFocused();
      await second.focus();
      await page.keyboard.press('Space');
      expect(await choices(page, adapter)).toEqual(before);
    });
}
