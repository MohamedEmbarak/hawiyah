import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, computed, openCase, section, type Adapter } from './support';

/* One property, --hw-animation-busy, moves every ring that says "busy" (packages/styles/src/components/foundations.css). */

// The frameworks write the default size of a button, authored markup leaves it out.
qualityCases('busy-motion', { ignoreAttributes: ['data-size'] });

const rings = [['spinner', '.hw-spinner', undefined], ['button', '.hw-button', '::after'], ['icon', '.hw-icon', undefined]] as const;
const motion = ['animation-name', 'animation-duration', 'animation-timing-function', 'animation-iteration-count'];
const shown = (page: Page, adapter: Adapter, name: string, selector: string) => section(page, adapter).locator(`[data-look="${name}"] ${selector}`).first();
const moves = async (page: Page, adapter: Adapter, name: string, selector: string, pseudo?: string) => Object.values(await computed(shown(page, adapter, name, selector), motion, pseudo)).join(' ');

for (const adapter of ADAPTERS) {
  test(`busy-motion ${adapter} [BUSY-01] every ring turns, and under reduced motion it stands still and fades; the text stays`, async ({ page }) => {
    await openCase(page, 'busy-motion', { adapters: [adapter] });
    const status = await shown(page, adapter, 'spinner', '.hw-spinner').ariaSnapshot();
    expect(status).toContain('Loading requests');
    for (const [name, selector, pseudo] of rings) expect(await moves(page, adapter, name, selector, pseudo), name).toBe('hw-spin 1s linear infinite');
    expect(await moves(page, adapter, 'theme', '.hw-spinner')).toBe('hw-spin 0.7s linear infinite');
    // The preference can change while the page is open.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [name, selector, pseudo] of rings) {
      expect(await moves(page, adapter, name, selector, pseudo), name).toBe('hw-pulse 2s ease-in-out infinite');
      const [start, middle] = await shown(page, adapter, name, selector).evaluate((node, part) => {
        const [animation] = node.getAnimations({ subtree: true }), look = () => { const { opacity, transform } = getComputedStyle(node, part ?? undefined); return `${Number(opacity).toFixed(2)} ${transform}`; };
        animation!.pause();
        return [0, 1000].map((time) => { animation!.currentTime = time; return look(); });
      }, pseudo);
      expect([start, middle], name).toEqual(['1.00 none', '0.45 none']);
    }
    expect(await moves(page, adapter, 'theme', '.hw-spinner')).toBe('hw-pulse 2s ease-in-out infinite');
    // The shape of a skeleton and the stripes of a bar without a value say enough without a motion.
    for (const [name, selector] of [['skeleton', '.hw-skeleton'], ['progress', 'progress']] as const) expect((await computed(shown(page, adapter, name, selector), ['animation-name']))['animation-name'], name).toBe('none');
    expect(await shown(page, adapter, 'spinner', '.hw-spinner').ariaSnapshot()).toBe(status);
  });

  test(`busy-motion ${adapter} [BUSY-02] an application switches all of them off with one property`, async ({ page }) => {
    await openCase(page, 'busy-motion', { adapters: [adapter] });
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      await page.emulateMedia({ reducedMotion });
      for (const [selector, pseudo] of [['.hw-spinner', undefined], ['.hw-button', '::after']] as const) expect((await computed(shown(page, adapter, 'none', selector), ['animation-name'], pseudo))['animation-name'], `${selector} ${reducedMotion}`).toBe('none');
    }
  });

  test(`busy-motion ${adapter} [BUSY-03] forced colours keep the ring in view, turning and fading`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      await page.emulateMedia({ forcedColors: 'active', reducedMotion });
      await openCase(page, 'busy-motion', { adapters: [adapter] });
      for (const [name, selector, pseudo] of rings) {
        const ring = await computed(shown(page, adapter, name, selector), ['border-inline-start-style', 'border-inline-start-color', 'animation-name', 'opacity'], pseudo), behind = (await computed(shown(page, adapter, name, name === 'spinner' ? '.hw-spinner' : '.hw-button'), ['background-color']))['background-color'];
        expect([ring['border-inline-start-style'], ring['animation-name']], `${name} ${reducedMotion}`).toEqual(['solid', reducedMotion === 'reduce' ? 'hw-pulse' : 'hw-spin']);
        expect(ring['border-inline-start-color'], `${name} ${reducedMotion}`).not.toBe(behind);
      }
    }
  });
}
