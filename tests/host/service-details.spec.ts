import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, keyboardFocus, openCase, section, type Adapter } from './support';

qualityCases('service-details');

const look = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-look="${name}"]`);
/** Gives the place of a service a width of its own. */
const wide = (page: Page, adapter: Adapter, name: string, width: number) => look(page, adapter, name).evaluate((node, size) => { (node as HTMLElement).style.inlineSize = `${size}px`; }, width);

for (const adapter of ADAPTERS) for (const dir of ['ltr', 'rtl'] as const) {
  test(`service details ${adapter} [service-columns] two thirds and one third from 960px of its own width, and one column below (${dir})`, async ({ page }) => {
    await openCase(page, 'service-details', { adapters: [adapter], dir, viewport: { width: 1280, height: 900 } });
    const parts = () => Promise.all(['.hw-service-layout', '.hw-service-main', '.hw-service-aside'].map((part) => box(look(page, adapter, 'full').locator(part))));
    for (const width of [960, 1100]) {
      await wide(page, adapter, 'full', width); const [layout, main, aside] = await parts();
      expect(aside!.top).toBe(main!.top); expect(main!.width / aside!.width).toBeCloseTo(2, 1); expect(main!.width + aside!.width + 32).toBeCloseTo(layout!.width, 0);
      expect(dir === 'ltr' ? aside!.left - main!.right : main!.left - aside!.right).toBeCloseTo(32, 0);
    }
    await wide(page, adapter, 'full', 940); const [layout, main, aside] = await parts();
    expect([main!.width, aside!.width]).toEqual([layout!.width, layout!.width]); expect(aside!.top - main!.bottom).toBeCloseTo(24, 0);
    // The action is the last element of the card then, and so of the service.
    expect((await box(look(page, adapter, 'full').getByRole('button'))).bottom).toBeGreaterThan((await box(look(page, adapter, 'full').locator('aside a'))).bottom);
    // A part alone has the whole width.
    for (const [name, part, empty] of [['steps', '.hw-service-main', 'aside'], ['facts', '.hw-service-aside', '.hw-service-main']] as const) {
      await wide(page, adapter, name, 1100); expect((await box(look(page, adapter, name).locator(part))).width).toBe(1100); await expect(look(page, adapter, name).locator(empty)).toBeHidden();
    }
  });

  test(`service details ${adapter} [service-lists] numbers and names stand in one line, whatever a step or a document holds (${dir})`, async ({ page }) => {
    await openCase(page, 'service-details', { adapters: [adapter], dir, viewport: { width: 700, height: 900 } });
    const full = look(page, adapter, 'full');
    expect((await full.locator('.hw-service-steps > li').evaluateAll((items) => items.map((item) => { const { inlineSize, blockSize, content } = getComputedStyle(item, '::before'); return `${inlineSize} ${blockSize} ${content}`; })))).toEqual(Array(3).fill('32px 32px counter(hw-service-step)'));
    // The first line of the text of every entry: how far it stands from the edge of the list, and from the middle of its number or icon.
    const lines = (list: string) => full.locator(`${list} > li`).evaluateAll((items) => items.map((item) => {
      const texts = document.createTreeWalker(item, NodeFilter.SHOW_TEXT); let text = texts.nextNode()!; while (!text.textContent!.trim()) text = texts.nextNode()!;
      const range = document.createRange(); range.selectNodeContents(text); const rects = [...range.getClientRects()], own = item.getBoundingClientRect(), icon = item.querySelector('.hw-icon')?.getBoundingClientRect();
      // Words of the other direction split a line into several boxes.
      const first = rects.filter((rect) => Math.abs(rect.top - rects[0]!.top) < 4), line = { top: rects[0]!.top, bottom: rects[0]!.bottom, left: Math.min(...first.map((rect) => rect.left)), right: Math.max(...first.map((rect) => rect.right)) };
      return { start: Math.round(getComputedStyle(item).direction === 'rtl' ? own.right - line.right : line.left - own.left), offset: Math.abs((line.top + line.bottom) / 2 - (icon ? (icon.top + icon.bottom) / 2 : own.top + 16)), icon: icon && Math.round(getComputedStyle(item).direction === 'rtl' ? own.right - icon.right : icon.left - own.left) };
    }));
    const steps = await lines('.hw-service-steps'), documents = await lines('.hw-service-documents');
    expect(steps.map(({ start }) => start)).toEqual([44, 44, 44]); expect(documents.map(({ start }) => start)).toEqual([28, 28, 28]); expect(documents.map(({ icon }) => icon)).toEqual([0, 0, 0]);
    for (const { offset } of [...steps, ...documents]) expect(offset).toBeLessThanOrEqual(2);
  });
}

for (const adapter of ADAPTERS) test(`service details ${adapter} [service-names] what a screen reader hears, and the icon belongs to the link`, async ({ page }) => {
  await openCase(page, 'service-details', { adapters: [adapter] });
  const full = look(page, adapter, 'full'), form = full.getByRole('link', { name: 'Application form', exact: true });
  await expect(form).toHaveAccessibleDescription('PDF, 240 KB'); await expect(full.getByRole('complementary', { name: 'Service details' })).toBeVisible();
  await expect(full.getByRole('list')).toHaveCount(3); await expect(full.getByRole('heading', { level: 3 })).toHaveText(['Steps', 'Requirements', 'Required documents', 'Service details']);
  await keyboardFocus(page, form); expect((await computed(form, ['outline-style', 'outline-width']))).toEqual({ 'outline-style': 'solid', 'outline-width': '2px' });
  await form.locator('.hw-icon').click(); expect(new URL(page.url()).hash).toBe('#form');
});
