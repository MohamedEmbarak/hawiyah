import { expect, test, type ConsoleMessage, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

qualityCases('icon');

const shown = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-look="${name}"]`);
const icon = (page: Page, adapter: Adapter, name: string) => shown(page, adapter, name).locator('.hw-icon');
const arrows = ['arrow-left-01', 'arrow-left-02', 'arrow-right-01', 'arrow-right-02', 'arrow-up-right-01'];

for (const adapter of ADAPTERS) {
  test(`icon ${adapter} [ICON-04] without a name it is hidden from assistive technology, with one it is an image`, async ({ page }) => {
    await openCase(page, 'icon', { adapters: [adapter] });
    const root = section(page, adapter);
    await expect(root.getByRole('img')).toHaveCount(1);
    await expect(root.getByRole('img', { name: 'Download', exact: true })).toHaveClass('hw-icon');
    // The text beside an icon is the whole content of its paragraph and the whole name of its button.
    await expect(shown(page, adapter, 'beside')).toMatchAriaSnapshot('- paragraph: Home');
    await expect(root.getByRole('button', { name: 'Download', exact: true })).toHaveCount(3);
    expect(await shown(page, adapter, 'alone').ariaSnapshot()).toBe('');
  });

  test(`icon ${adapter} [ICON-07] the sizes are 14, 20 and 24px, and without one the component around it decides`, async ({ page }) => {
    await openCase(page, 'icon', { adapters: [adapter] });
    const size = async (name: string) => { const { width, height } = await box(icon(page, adapter, name)); return [width, height]; };
    expect(await Promise.all(['alone', 'size-sm', 'size-md', 'size-lg', 'beside', 'button-sm', 'button-md', 'button-lg'].map(size))).toEqual([24, 14, 20, 24, 24, 16, 20, 20].map((value) => [value, value]));
  });

  test(`icon ${adapter} [ICON-06] the Featured icon has the recorded sizes of container and artwork, and keeps them beside a long title`, async ({ page }) => {
    await openCase(page, 'icon', { adapters: [adapter] });
    const tile = async (name: string) => { const node = shown(page, adapter, name).locator('.hw-icon-background'); return [(await box(node)).width, (await box(node)).height, (await box(node.locator('.hw-icon'))).width, (await computed(node, ['border-start-start-radius']))['border-start-start-radius']]; };
    // docs/dga-featured-icons.md holds the values of the Platforms Code.
    expect(await Promise.all(['tile-sm', 'tile-md', 'tile-lg', 'tile-xl'].map(tile))).toEqual([[32, 32, 16, '9999px'], [40, 40, 20, '9999px'], [48, 48, 24, '9999px'], [56, 56, 28, '9999px']]);
    expect(await tile('tile-square')).toEqual([48, 48, 24, '8px']); expect((await tile('tile-long')).slice(0, 3)).toEqual([48, 48, 24]);
  });

  for (const mode of ['light', 'dark'] as const) test(`icon ${adapter} [ICON-06] each tone of the Featured icon has the colours of its role, and none is the primary one (${mode})`, async ({ page }) => {
    await openCase(page, 'icon', { adapters: [adapter], mode });
    const colours = async (name: string) => Object.values(await computed(shown(page, adapter, name).locator('.hw-icon-background'), ['color', 'background-color']));
    const role = (name: string) => section(page, adapter).evaluate((root, token) => { const probe = document.createElement('i'); probe.style.color = `var(--hw-color-${token})`; root.append(probe); const { color } = getComputedStyle(probe); probe.remove(); return color; }, name);
    const card = await role('surface');
    for (const [tone, text, ground] of [['neutral', 'text-muted', 'surface-subtle'], ['primary', 'primary-text', 'primary-subtle'], ['info', 'info', 'info-subtle'], ['success', 'success', 'success-subtle'], ['warning', 'warning', 'warning-subtle'], ['danger', 'danger', 'danger-subtle']] as const) {
      expect(await colours(`tile-${tone}-light`), tone).toEqual([await role(text), await role(ground)]);
      // On a card the tile is still a tile.
      expect(await role(ground), tone).not.toBe(card);
    }
    expect(await colours('tile-md')).toEqual(await colours('tile-primary-light'));
  });

  for (const dir of ['ltr', 'rtl'] as const)
    test(`icon ${adapter} [ICON-05] in ${dir} the five arrows and an own one ${dir === 'rtl' ? 'turn' : 'stand as drawn'}, and one that is meant physically never turns`, async ({ page }) => {
      await openCase(page, 'icon', { adapters: [adapter], dir });
      const turned = async (name: string) => (await computed(icon(page, adapter, name), ['transform'])).transform !== 'none';
      for (const name of [...arrows, 'own-arrow', 'tile-square']) expect(await turned(name), name).toBe(dir === 'rtl');
      for (const name of ['physical', 'alone', 'own']) expect(await turned(name), name).toBe(false);
    });

  test(`icon ${adapter} [ICON-08] in forced colours an icon has the colour of text and a tile an edge`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openCase(page, 'icon', { adapters: [adapter] });
    const system = await page.evaluate(() => { const probe = document.createElement('i'); probe.style.cssText = 'color: CanvasText; background-color: Canvas; forced-color-adjust: none'; document.body.append(probe); const { color, backgroundColor } = getComputedStyle(probe); probe.remove(); return { text: color, page: backgroundColor }; });
    expect(system.text).not.toBe(system.page);
    for (const name of ['alone', 'named', 'arrow-left-01', 'tile-danger-light', 'tile-info-dark']) expect((await computed(icon(page, adapter, name), ['background-color']))['background-color'], name).toBe(system.text);
    for (const name of ['tile-danger-light', 'tile-info-dark']) expect(await computed(shown(page, adapter, name).locator('.hw-icon-background'), ['background-color', 'outline-style', 'outline-color']), name).toEqual({ 'background-color': system.page, 'outline-style': 'solid', 'outline-color': system.text });
  });
}

// Vanilla markup is written by the application, so nothing looks at it.
for (const [adapter, label] of [['react', 'Icon'], ['vue', 'Icon'], ['angular', 'hw-icon']] as const) {
  /** What the library says. The fixture host is built as in development. */
  const listen = (page: Page) => {
    const messages: string[] = [];
    page.on('console', (message: ConsoleMessage) => { if (message.text().startsWith('Hawiyah:')) messages.push(message.text()); });
    return messages;
  };

  test(`icon ${adapter} [ICON-03] in development one warning names the icon without artwork, and an own drawing needs none`, async ({ page }) => {
    const messages = listen(page);
    await openCase(page, 'icon', { adapters: [adapter] });
    await expect.poll(() => messages).toEqual([`Hawiyah: ${label} has no artwork for "own-icon". Use a packaged name, which the type IconName lists, or set --hw-icon-image for this name in a CSS rule of the application.`]);
    // The same page with the drawing of the application: a class that sets the property.
    messages.length = 0;
    await page.route('**/*', async (route) => {
      if (route.request().resourceType() !== 'document') return route.fallback();
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace('</head>', `<style>.fixture-own-icon { --hw-icon-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3C/svg%3E"); }</style></head>`) });
    });
    await openCase(page, 'icon', { adapters: [adapter] });
    expect((await computed(icon(page, adapter, 'own'), ['mask-image']))['mask-image']).toContain('circle');
    await page.waitForTimeout(1500); expect(messages).toEqual([]);
  });

  test(`icon ${adapter} [ICON-03] in development one warning says that the page has no styles for icons`, async ({ page }) => {
    const messages = listen(page);
    await page.route('**/*.css', (route) => route.abort());
    await openCase(page, 'icon', { adapters: [adapter] });
    await expect.poll(() => messages).toEqual([`Hawiyah: ${label} finds no styles for icons on this page, so none is drawn. Import @hawiyah/styles/styles.css once in the application.`]);
  });
}
