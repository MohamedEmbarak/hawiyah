import { expect, test } from '@playwright/test';
import { openLook, ratio, rings, wear } from './look';
import { qualityCases } from './quality';
import { ADAPTERS, box, openCase, section } from './support';

// Links on the brand colour, on a dark surface, on the colour of the footer, on a light card inside the first and on the page.
qualityCases('link-on-color');

const COLOURED = ['primary', 'inverse', 'footer'], KINDS = ['default', 'neutral', 'standalone', 'external'];

for (const theme of ['dga', 'hawiyah']) for (const mode of ['light', 'dark'] as const)
  test(`[link-on-color] a link is readable in every state on every surface (${theme}, ${mode})`, async ({ page }) => {
    await openLook(page, 'link-on-color', { mode }); await wear(page, theme);
    // All links of one adapter at once, by the name of their surface and their kind.
    const read = (adapter: (typeof ADAPTERS)[number], selector = '[data-kind]') => section(page, adapter).evaluate((root, wanted) => Object.fromEntries([...root.querySelectorAll<HTMLElement>(wanted)].map((link) => {
      const surface = link.closest<HTMLElement>('[data-look]')!, { text, around } = window.hwLook.look(link), { textDecorationLine, textDecorationThickness } = getComputedStyle(link);
      return [`${surface.dataset.look} ${link.dataset.kind}`, { text, around, on: window.hwLook.flat(getComputedStyle(surface).color, around), link: window.hwLook.token(surface, 'link'), line: [textDecorationLine, textDecorationThickness] }];
    })), selector);
    for (const adapter of ADAPTERS) {
      const links = await read(adapter);
      for (const name of COLOURED) for (const kind of KINDS) {
        const { text, around, on } = links[`${name} ${kind}`]!;
        expect.soft(text, `${adapter} ${name} ${kind}`).toBe(on); expect.soft(ratio(text, around), `${adapter} ${name} ${kind}`).toBeGreaterThanOrEqual(4.5);
      }
      // A link that says it by itself, and a light card that takes the colour back.
      const self = links['self self']!; expect.soft(self.text, `${adapter} self`).toBe(self.on);
      for (const name of ['card', 'page']) { const link = links[`${name} default`]!; expect.soft(link.text, `${adapter} ${name}`).toBe(link.link); expect.soft(ratio(link.text, link.around), `${adapter} ${name}`).toBeGreaterThanOrEqual(4.5); }
      const found = await rings(page, adapter, [...COLOURED, 'card', 'page'].map((name) => [name, '[data-kind="default"]'] as const));
      for (const [name, { ring, around, covers }] of Object.entries(found)) { expect.soft([ring, covers], `${adapter} ${name}`).toEqual([{ style: 'solid', width: '2px', offset: '2px' }, []]); expect.soft(around, `${adapter} ${name}`).toBeGreaterThanOrEqual(3); }
    }
    // The pointer and the press are the same rules in every adapter. On colour they show in the line, which is 2px thick.
    for (const name of [...COLOURED, 'card', 'page']) for (const kind of KINDS.slice(0, 3)) {
      const link = `[data-look="${name}"] [data-kind="${kind}"]`, on = COLOURED.includes(name), state = async () => (await read('vanilla', link))[`${name} ${kind}`]!;
      await section(page, 'vanilla').locator(link).hover();
      const hover = await state();
      expect.soft(ratio(hover.text, hover.around), `${name} ${kind} hover`).toBeGreaterThanOrEqual(4.5);
      if (on) expect.soft([hover.text, ...hover.line], `${name} ${kind} hover`).toEqual([hover.on, 'underline', '2px']);
      await page.mouse.down();
      const pressed = await state();
      expect.soft(ratio(pressed.text, pressed.around), `${name} ${kind} pressed`).toBeGreaterThanOrEqual(4.5);
      if (on) expect.soft(pressed.text, `${name} ${kind} pressed`).toBe(pressed.on);
      // Let go where it was pressed: elsewhere the pointer would drag the link.
      await page.mouse.up(); await page.mouse.move(0, 0);
    }
  });

test('[link-on-color] with system colours every link has the one of links', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit draws no forced colours');
  await page.emulateMedia({ forcedColors: 'active' });
  await openCase(page, 'link-on-color', { adapters: ['vanilla'] });
  const colours = await section(page, 'vanilla').evaluate((root) => {
    const system = (name: string) => { const probe = document.createElement('i'); probe.style.color = name; root.append(probe); const { color } = getComputedStyle(probe); probe.remove(); return color; };
    return { link: system('LinkText'), grey: system('GrayText'), shown: [...root.querySelectorAll('[data-kind]')].map((link) => [(link as HTMLElement).dataset.kind, getComputedStyle(link).color]) };
  });
  for (const [kind, colour] of colours.shown) expect.soft(colour, kind).toBe(kind === 'disabled' ? colours.grey : colours.link);
});

for (const lang of ['en', 'ar'] as const)
  test(`[link-icons] an icon stands before or after the text, and an arrow points the way the page is read (${lang})`, async ({ page }) => {
    await openCase(page, 'link-on-color', { lang });
    for (const adapter of ADAPTERS) for (const [kind, first] of [['standalone', true], ['forward', false]] as const) {
      const link = section(page, adapter).locator(`[data-look="page"] [data-kind="${kind}"]`), icon = link.locator('.hw-icon'), [outer, inner] = [await box(link), await box(icon)];
      expect.soft([inner.width, inner.height], `${adapter} ${kind}`).toEqual([14, 14]);
      // The icon of the start touches the starting edge of the link, that of the end the other one.
      expect.soft(lang === 'en' === first ? inner.left - outer.left : outer.right - inner.right, `${adapter} ${kind}`).toBeCloseTo(0, 0);
      const turned = await icon.evaluate((node) => { const paint = (['', '::before'] as const).map((pseudo) => getComputedStyle(node, pseudo || undefined)); return paint.some(({ transform, scale }) => /^matrix\(-1/.test(transform) || /^-1/.test(scale)); });
      expect.soft(turned, `${adapter} ${kind} turned`).toBe(lang === 'ar');
    }
  });
