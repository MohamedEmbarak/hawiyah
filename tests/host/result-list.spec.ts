import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { accessibilityTree, clipped, doubleTextSize, findRoles, inChromium } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

qualityCases('result-list');

const list = (page: Page, adapter: Adapter, look: string) => section(page, adapter).locator(`[data-look="${look}"] .hw-result-list`).first();
const entry = (page: Page, adapter: Adapter, look: string, index: number) => list(page, adapter, look).locator('> li').nth(index);

for (const adapter of ADAPTERS) {
  test(`result-list ${adapter} [rsl-name] the lists have their names, each entry a heading, and marked words do not divide the name of a link`, async ({ page }) => {
    await openCase(page, 'result-list', { adapters: [adapter] });
    const root = section(page, adapter);
    await expect(root.getByRole('list', { name: 'Search results', exact: true }).locator('> li')).toHaveCount(2);
    await expect(root.getByRole('heading', { level: 3, name: 'Issue a building permit', exact: true }).getByRole('link', { name: 'Issue a building permit', exact: true })).toHaveAttribute('href', '#permit');
    const region = root.getByRole('region', { name: 'Documents of the municipality', exact: true });
    await expect(region.getByRole('heading', { level: 3 })).toHaveText('Documents of the municipality'); await expect(region.getByRole('heading', { level: 4 })).toHaveText(['Requirements for building in historic districts', 'Archive of plans (on request)']);
    await expect(root.getByRole('region')).toHaveCount(2); await expect(root.getByRole('img')).toHaveCount(2);
    if (!inChromium(page)) return;
    // Every row of details is a list too, with its number of details.
    const [results] = findRoles(await accessibilityTree(page), 'list').filter(({ name }) => name === 'Search results');
    expect(findRoles(results!.children, 'list').map(({ children }) => children.length)).toEqual([3, 2]);
  });

  test(`result-list ${adapter} [rsl-words] the words of the search are marked where they stand, by a colour and a line that move no letter`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'result-list', { adapters: [adapter], lang });
      const marks = list(page, adapter, 'search').locator('mark');
      expect(await marks.allTextContents(), lang).toEqual(lang === 'en' ? ['building', 'permit', 'permit', 'building', 'permit', 'Permit', 'building'] : ['رخصة', 'رخصة', 'رخصة', 'البناء']);
      expect(await marks.first().evaluate((node) => getComputedStyle(node).textDecorationLine), lang).toBe('underline');
      // A box, a gap or a heavier weight would change the width, and so would letters that no longer join at the edge of a mark.
      for (const part of ['.hw-link', '.hw-result-description']) {
        const widths = await entry(page, adapter, 'search', 0).locator(part).evaluate((node) => {
          Object.assign((node as HTMLElement).style, { display: 'inline-block', whiteSpace: 'nowrap', inlineSize: 'max-content' });
          const marked = node.getBoundingClientRect().width; node.textContent = node.textContent; return [marked, node.getBoundingClientRect().width];
        });
        expect(Math.abs(widths[0]! - widths[1]!), `${lang} ${part}: ${widths.join(' and ')}`).toBeLessThanOrEqual(0.5);
      }
    }
  });

  test(`result-list ${adapter} [rsl-picture] the picture follows the width of the list: beside the text, or in a row of its own when it says something`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'result-list', { adapters: [adapter], lang, viewport: { width: 1280, height: 900 } });
      const [telling, decorative] = [0, 1].map((index) => entry(page, adapter, 'search', index)), rem = 16;
      for (const width of [600, 480, 470, 300]) {
        await section(page, adapter).locator('[data-look="search"]').evaluate((node, size) => { (node as HTMLElement).style.inlineSize = `${size}px`; }, width);
        const at = `${lang} ${width}`, wide = width >= 30 * rem;
        for (const [item, telled] of [[telling!, true], [decorative!, false]] as const) {
          const [text, picture] = [await box(item.locator('.hw-result-body')), await box(item.locator('img'))];
          if (wide) { expect(picture.width, at).toBe(10 * rem); expect(Math.abs(picture.top - text.top), at).toBeLessThanOrEqual(1); expect(lang === 'en' ? picture.left - text.right : text.left - picture.right, at).toBe(rem); expect(text.width + picture.width + rem, at).toBe(width); }
          else { expect(text.width, at).toBe(width); expect(picture.width, at).toBe(telled ? width : 0); if (telled) expect(picture.top, at).toBeGreaterThanOrEqual(text.bottom); }
        }
      }
    }
  });

  test(`result-list ${adapter} [rsl-text] a doubled text size hides nothing, and the icon stays in the middle of the first line`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'result-list', { adapters: [adapter], lang, viewport: { width: 320, height: 900 } });
      const placed = async () => { const [icon, title] = [await box(entry(page, adapter, 'documents', 0).locator('.hw-icon')), entry(page, adapter, 'documents', 0).locator('.hw-result-title')], { top } = await box(title), line = parseFloat((await computed(title, ['line-height']))['line-height']!); return Math.abs((icon.top + icon.bottom) / 2 - (top + line / 2)); };
      expect(await placed(), lang).toBeLessThanOrEqual(1);
      await doubleTextSize(page); expect(await placed(), `${lang}: doubled`).toBeLessThanOrEqual(1);
      expect(await clipped(page, adapter), lang).toEqual([]);
    }
  });
}
