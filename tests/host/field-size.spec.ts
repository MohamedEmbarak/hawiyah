import { expect, test, type Page } from '@playwright/test';
import { rendered } from './fields';
import { ADAPTERS, box, computed, openCase, type Adapter } from './support';

// field-size: what a browser paints of `size` and `variant`. A row of the case holds a TextField, an IdentifierField and
// a DateFields of one size and one variant.
const SIZES = ['sm', 'md', 'lg'] as const, VARIANTS = ['outline', 'filled', 'filled-darker'] as const;
type Variant = (typeof VARIANTS)[number]; type Size = (typeof SIZES)[number];
const LOOK = ['background-color', 'border-top-color', 'border-top-width', 'border-start-start-radius', 'font-size', 'line-height', 'padding-block-start', 'padding-block-end'];

/** The height and the look of the visible inputs of one field. */
async function inputs(page: Page, adapter: Adapter, field: 'text' | 'identifier' | 'date', variant: Variant, size: Size) {
  const root = page.locator(`#${adapter}-${field}-${variant}-${size}`), found = field === 'date' ? await root.locator('.hw-date-fields-part > input').all() : [root];
  return Promise.all(found.map(async (input) => ({ height: (await box(input)).height, ...(await computed(input, LOOK)) })));
}

for (const adapter of ADAPTERS) {
  test(`[field-size] ${adapter}: IdentifierField and DateFields have the height and the background of a TextField of the same size and variant`, async ({ page }) => {
    await openCase(page, 'field-size', { adapters: [adapter] });
    const heights: Record<string, number[]> = {}, backgrounds: Record<string, Set<string>> = {};
    for (const variant of VARIANTS) {
      for (const size of SIZES) {
        const [text] = await inputs(page, adapter, 'text', variant, size);
        expect(await inputs(page, adapter, 'identifier', variant, size), `identifier ${variant} ${size}`).toEqual([text]);
        expect(await inputs(page, adapter, 'date', variant, size), `date ${variant} ${size}`).toEqual([text, text, text]);
        (heights[variant] ??= []).push(text!.height);
        (backgrounds[variant] ??= new Set()).add((text as Record<string, unknown>)['background-color'] as string);
      }
    }
    // The comparison above would hold for fields that ignore both, so a size and a variant must make a difference. In the
    // DGA theme of the page a large field is as tall as a medium one.
    expect(heights.outline![0]).toBeLessThan(heights.outline![1]!);
    expect(heights.outline![1]).toBeLessThanOrEqual(heights.outline![2]!);
    for (const variant of VARIANTS) {
      expect(heights[variant], variant).toEqual(heights.outline);
      expect([...backgrounds[variant]!], variant).toHaveLength(1);
    }
    expect(new Set(VARIANTS.flatMap((variant) => [...backgrounds[variant]!])).size).toBe(VARIANTS.length);
  });

  test(`[field-size-edge] ${adapter}: a filled field without a stroke has an edge in forced colours`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openCase(page, 'field-size', { adapters: [adapter] });
    const edge = async (variant: Variant) => (await inputs(page, adapter, 'text', variant, 'md'))[0]!;
    const outline = await edge('outline');
    for (const variant of ['filled', 'filled-darker'] as const) for (const name of ['border-top-color', 'border-top-width'] as const)
      expect((await edge(variant) as Record<string, unknown>)[name], `${variant} ${name}`).toBe((outline as Record<string, unknown>)[name]);
  });

  test(`[field-size-labels] ${adapter}: the labels of the day, the month and the year follow a small DateFields and never outgrow its legend`, async ({ page }) => {
    await openCase(page, 'field-size', { adapters: [adapter] });
    const sizes = (size: Size) => page.locator(`#${adapter}-date-outline-${size} .hw-label`).evaluateAll((labels) => labels.map((label) => parseFloat(getComputedStyle(label).fontSize)));
    const [small, medium, large] = [await sizes('sm'), await sizes('md'), await sizes('lg')];
    const [legend] = medium;
    expect(medium).toEqual([legend, legend, legend, legend]);
    expect(large).toEqual(medium);
    expect(small[0]).toBe(legend);
    for (const label of small.slice(1)) expect(label).toBeLessThan(legend!);
  });

  for (const variant of VARIANTS) test(`[field-size-red] ${adapter}: an input of a DateFields (${variant}) turns red together with the message, not while the reader still types the date`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCase(page, 'field-size', { adapters: [adapter] });
    const root = page.locator(`#${adapter}-date-${variant}-md`), message = root.locator('[role="alert"]');
    const red = () => root.evaluate((node) => {
      const probe = node.appendChild(document.createElement('i'));
      probe.style.color = 'var(--hw-color-danger)';
      const danger = getComputedStyle(probe).color;
      probe.remove();
      return [...node.querySelectorAll('.hw-date-fields-part')].filter((part) => getComputedStyle(part.querySelector('.hw-input')!).borderTopColor === danger).map((part) => part.getAttribute('data-part'));
    });
    await root.locator('[data-part="day"] input').focus();
    for (const [index, text] of ['45', '3', '1990'].entries()) {
      if (index) await page.keyboard.press('Tab');
      await page.keyboard.type(text);
    }
    await rendered(page);
    expect([await red(), await message.count()], 'the date is complete and wrong, the focus is in the year').toEqual([[], 0]);
    await page.keyboard.press('Tab');
    await expect(message).toHaveCount(1);
    await expect.poll(red).toEqual(['day']);
  });
}
