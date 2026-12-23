import { expect, test } from '@playwright/test';
import { qualityCases } from './quality';
import { clipped, doubleTextSize, NARROW, WIDE } from './request-parts';
import { ADAPTERS, box, computed, openCase, section } from './support';

const id = 'page-header', NEXT = 'Documents of the request';

qualityCases(id);

for (const adapter of ADAPTERS) {
  test(`${id} ${adapter}: after a change of the route the title has the focus, with a ring only for a reader with the keyboard`, async ({ page }) => {
    for (const keyboard of [false, true]) {
      await openCase(page, id, { adapters: [adapter] });
      const root = section(page, adapter), title = root.getByRole('heading', { level: 1 }), next = root.getByRole('button', { name: 'Open the documents' });
      if (keyboard) { await next.focus(); await page.keyboard.press('Enter'); } else await next.click();
      await expect(title).toHaveText(NEXT);
      await expect(title).toBeFocused();
      expect(await title.getAttribute('id')).toBe(`${adapter}-page-title`);
      expect(await page.title()).toBe(NEXT);
      const { 'outline-style': style, 'outline-width': width } = await computed(title, ['outline-style', 'outline-width']);
      expect(style === 'none' ? 'none' : `${style} ${width}`, keyboard ? 'keyboard' : 'pointer').toBe(keyboard ? 'solid 2px' : 'none');
      // The title is no stop of its own.
      await page.keyboard.press('Tab');
      await expect(title).not.toBeFocused();
    }
  });
}

test(`${id}: the size of the title keeps to two steps of the type scale, and a section stands one step below the page`, async ({ page }) => {
  await openCase(page, id);
  for (const [width, h1, h2] of [[767, ['24px', '32px'], ['20px', '30px']], [768, ['30px', '38px'], ['24px', '32px']], [1440, ['30px', '38px'], ['24px', '32px']]] as const) {
    await page.setViewportSize({ width, height: 900 });
    for (const adapter of ADAPTERS) for (const [level, expected] of [[1, h1], [2, h2]] as const) {
      const look = await computed(section(page, adapter).locator('.hw-page-header').getByRole('heading', { level }), ['font-size', 'line-height', 'font-weight', 'margin-top', 'margin-bottom']);
      expect.soft([look['font-size'], look['line-height']], `${adapter} h${level} at ${width}px`).toEqual(expected);
      expect.soft([look['font-weight'], look['margin-top'], look['margin-bottom']]).toEqual(['700', '0px', '0px']);
    }
  }
});

for (const lang of ['ar', 'en'] as const) {
  test(`${id}: the actions stand at the end of the title line and below 40rem under the description (${lang})`, async ({ page }) => {
    await openCase(page, id, { lang, viewport: WIDE });
    for (const adapter of ADAPTERS) {
      const root = section(page, adapter), head = root.locator('.hw-page-header').first();
      const part = (selector: string) => box(head.locator(selector));
      await page.setViewportSize(WIDE);
      const [frame, actions, title] = [await box(head), await part('.hw-page-header-actions'), await part('.hw-page-header-title')];
      expect.soft(actions.top, adapter).toBe(title.top);
      expect.soft(Math.abs(lang === 'ar' ? actions.left - frame.left : actions.right - frame.right), adapter).toBeLessThan(1);
      await page.setViewportSize({ width: 639, height: 900 });
      const [below, description] = [await part('.hw-page-header-actions'), await part('.hw-page-header-main p')];
      expect.soft(below.top, adapter).toBeGreaterThanOrEqual(description.bottom);
      expect.soft(below.width, `${adapter}: the whole width`).toBe((await box(head)).width);
    }
  });

  test(`${id}: a long title and three actions fit 320px, also with text of twice the size (${lang})`, async ({ page }) => {
    for (const params of [{}, { stack: '1' }] as Record<string, string>[]) {
      await openCase(page, id, { lang, viewport: NARROW, params });
      for (const doubled of [false, true]) {
        if (doubled) await doubleTextSize(page);
        for (const adapter of ADAPTERS) {
          const head = section(page, adapter).locator('.hw-page-header').first(), actions = head.locator('.hw-page-header-actions');
          await expect(actions.getByRole('button')).toHaveCount(3);
          expect.soft(await clipped(page, adapter), `${adapter} ${JSON.stringify(params)}${doubled ? ' at 200%' : ''}`).toEqual([]);
          // The title takes several lines, whole words and all of them.
          expect.soft((await box(head.locator('.hw-page-header-title'))).height, adapter).toBeGreaterThan(doubled ? 128 : 64);
          if (!params.stack) continue;
          const width = (await box(actions)).width, buttons = await actions.getByRole('button').evaluateAll((nodes) => nodes.map((node) => [node.getBoundingClientRect().width, node.getBoundingClientRect().top]));
          expect.soft(buttons.map(([own]) => own), adapter).toEqual([width, width, width]);
          expect.soft(new Set(buttons.map(([, top]) => top)).size, `${adapter}: one below the other`).toBe(3);
        }
      }
    }
  });
}

test(`${id}: a header with a title alone is as high as its title`, async ({ page }) => {
  await openCase(page, id);
  for (const adapter of ADAPTERS) {
    const head = section(page, adapter).locator('.hw-page-header').last();
    // Angular cannot tell whether something was projected: the regions are in the document and not on the page.
    await expect(head.locator('.hw-page-header-meta, .hw-page-header-actions'), adapter).toHaveCount(adapter === 'angular' ? 2 : 0);
    expect((await box(head)).height, adapter).toBe((await box(head.locator('h2'))).height);
  }
});
