import { expect, test, type Locator } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, keyboardFocus, openCase, section } from './support';

qualityCases('collapsible');

/** Holds the running movement of a details element at this share of its time and returns the height it has there. */
const holdAt = (details: Locator, share: number) => details.evaluate((node, at) => {
  const [move, ...others] = node.getAnimations(); if (!move || others.length) throw new Error(`${others.length + (move ? 1 : 0)} movements`);
  move.pause(); move.currentTime = Number(move.effect!.getComputedTiming().duration) * at; return node.getBoundingClientRect().height;
}, share);
const finish = (details: Locator) => details.evaluate((node) => node.getAnimations().forEach((move) => move.finish()));

for (const adapter of ADAPTERS) {
  test(`collapsible ${adapter} [coh-row] the row is as wide as its box, at least 48 px high, with its ring and its chevron inside, at 320 px in both directions`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'collapsible', { adapters: [adapter], lang, viewport: { width: 320, height: 800 } });
      const parts = section(page, adapter).locator('details'), row = parts.nth(0).locator('summary');
      for (let index = 0; index < 3; index++) {
        const [outer, inner] = [await box(parts.nth(index)), await box(parts.nth(index).locator('summary'))];
        expect([inner.left - outer.left, outer.right - inner.right], `${lang} ${index}`).toEqual([1, 1]); expect(inner.height).toBeGreaterThanOrEqual(48);
      }
      await keyboardFocus(page, row);
      const ring = await computed(row, ['outline-style', 'outline-width', 'outline-offset']); expect(ring).toEqual({ 'outline-style': 'solid', 'outline-width': '2px', 'outline-offset': '-4px' });
      const [label, chevron] = [await row.evaluate((node) => { const range = document.createRange(); range.selectNodeContents(node); const { left, right } = range.getBoundingClientRect(); return { left, right }; }), await computed(row, ['width', 'height'], '::after')];
      expect(chevron).toEqual({ width: '18px', height: '18px' });
      const inner = await box(row), room = lang === 'ar' ? label.left - inner.left : inner.right - label.right; expect(room, `${lang}: room of the chevron`).toBeGreaterThanOrEqual(16 + 18 + 12 - 1);
    }
  });

  test(`collapsible ${adapter} [coh-motion] the part opens in a movement, and a second press turns it round from where it is`, async ({ page }) => {
    await openCase(page, 'collapsible', { adapters: [adapter] });
    const part = section(page, adapter).locator('details').first(), row = part.locator('summary'), heard = section(page, adapter).locator('output');
    const closed = (await box(part)).height;
    await row.click(); const middle = await holdAt(part, 0.5); expect(middle).toBeGreaterThan(closed + 5); await expect(row).toHaveAttribute('aria-expanded', 'true');
    await row.press('Enter'); await expect(row).toHaveAttribute('aria-expanded', 'false'); expect(await part.evaluate((node: HTMLDetailsElement) => node.open), 'still there while it closes').toBe(true);
    expect(Math.abs(await holdAt(part, 0) - middle), 'it starts where the first movement was').toBeLessThan(1.5); expect(await holdAt(part, 0.6)).toBeLessThan(middle);
    await finish(part); await expect(part).not.toHaveAttribute('open'); expect((await box(part)).height).toBe(closed); await expect(heard).toHaveText('true false');
    await row.press('Space'); await finish(part); await expect(part).toHaveAttribute('open'); await expect(part.getByRole('listitem').first()).toBeVisible(); await expect(row).toBeFocused();
  });

  test(`collapsible ${adapter} [coh-calm] with reduced motion the part opens and closes at once`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCase(page, 'collapsible', { adapters: [adapter] });
    const part = section(page, adapter).locator('details').nth(1), row = part.locator('summary'); await expect(part.getByRole('link')).toBeVisible();
    await row.click(); await expect(part).not.toHaveAttribute('open'); expect(await part.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
  });

  test(`collapsible ${adapter} [coh-off] the unavailable part takes the focus and stays closed for keys and pointer`, async ({ page }) => {
    await openCase(page, 'collapsible', { adapters: [adapter] });
    const part = section(page, adapter).locator('details').nth(2), row = part.locator('summary');
    await keyboardFocus(page, row); await expect(row).toBeFocused(); await page.keyboard.press('Enter'); await page.keyboard.press('Space'); await row.click({ force: true });
    await expect(part).not.toHaveAttribute('open'); await expect(section(page, adapter).locator('output')).toHaveText(''); await expect(row).toHaveAttribute('aria-disabled', 'true');
  });
}

test('collapsible [coh-script] without script the authored element opens with the same row, and its chevron turns', async ({ page }) => {
  await openCase(page, 'collapsible', { adapters: ['vanilla'] });
  // The page of the application before its script has run: the authored markup without a controller.
  const part = section(page, 'vanilla').locator('details').first(), row = part.locator('summary');
  await part.evaluate((node) => { const plain = node.cloneNode(true) as HTMLElement; for (const name of ['data-hw', 'data-hw-expanded']) plain.removeAttribute(name); const [title, content] = [...plain.children]; title!.removeAttribute('aria-expanded'); for (const name of ['inert', 'aria-hidden']) content!.removeAttribute(name); node.replaceWith(plain); });
  expect((await computed(row, ['rotate'], '::after')).rotate).toBe('none'); await row.click();
  await expect(part.getByRole('listitem').first()).toBeVisible(); await expect.poll(async () => (await computed(row, ['rotate'], '::after')).rotate).toBe('180deg');
});
