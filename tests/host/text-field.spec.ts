import { expect, test, type Locator, type Page } from '@playwright/test';
import { openLook } from './look';
import { qualityCases } from './quality';
import { ADAPTERS, box, openCase, type Adapter } from './support';

// text-field: what stands inside a text field beside its text. The fields of the case are name (no icon), email (an icon at
// the start), address (one at the end), both-sm, both-md and both-lg, locked (disabled), fixed (read-only), identity (an
// IdentifierField, whose input is written from left to right in both languages) and password.
const field = (page: Page, adapter: Adapter, id: string) => page.locator(`#${adapter}-${id}`);
const icons = (input: Locator) => input.locator('xpath=..').locator('> .hw-input-icon');

// React and Vue write the default text of a controlled input as an attribute, the vanilla markup its own, Angular none.
qualityCases('text-field', { ignoreAttributes: ['value'] });

/** Where the icons of a field stand, and how far its text stays away from them, in pixels. */
const room = (input: Locator) => input.evaluate((node) => {
  const style = getComputedStyle(node), area = node.getBoundingClientRect(), side = (name: 'Left' | 'Right') => Number.parseFloat(style[`border${name}Width`]) + Number.parseFloat(style[`padding${name}`]);
  const left = area.left + side('Left'), right = area.right - side('Right'), round = (value: number) => Math.round(value * 10) / 10;
  return [...node.parentElement!.querySelectorAll(':scope > .hw-input-icon')].map((icon) => {
    const own = icon.getBoundingClientRect(), first = own.left - area.left < area.right - own.right;
    return { position: icon.getAttribute('data-position'), side: first ? 'left' : 'right', size: round(own.width), edge: round(first ? own.left - area.left : area.right - own.right), text: round(first ? left - own.right : own.left - right), off: round((own.top + own.bottom - area.top - area.bottom) / 2) };
  });
});

for (const adapter of ADAPTERS) {
  test(`[tf-icon-room] ${adapter}: an icon stands where the text would begin or end, and the text stays 8 px away from it`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'text-field', { lang, adapters: [adapter] });
      const start = lang === 'en' ? 'left' : 'right', end = lang === 'en' ? 'right' : 'left';
      const icon = (position: 'start' | 'end', size = 20) => ({ position, side: position === 'start' ? start : end, size, edge: 17, text: 8, off: 0 });
      for (const [id, expected] of [['email', [icon('start')]], ['address', [icon('end')]], ['both-sm', [icon('start', 16), icon('end', 16)]], ['both-md', [icon('start'), icon('end')]], ['both-lg', [icon('start'), icon('end')]], ['locked', [icon('start')]], ['identity', [icon('start')]], ['password', [icon('start')]]] as const)
        expect.soft(await room(field(page, adapter, id)), `${lang} ${id}`).toEqual(expected);
      expect((await box(field(page, adapter, 'email'))).height, 'the height of a field without an icon').toBe((await box(field(page, adapter, 'name'))).height);
    }
  });

  test(`[tf-icon-text] ${adapter}: no letter of a long text is painted under an icon`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openLook(page, 'text-field', { lang, adapters: [adapter], viewport: { width: 375, height: 900 } });
      for (const id of ['both-sm', 'both-md', 'both-lg'] as const) {
        const input = field(page, adapter, id), areas = await icons(input).evaluateAll((nodes) => nodes.map((node) => { const { left, top, width, height } = node.getBoundingClientRect(); return { x: left - 6, y: top + scrollY, width: width + 12, height }; }));
        // Between its two ends the text is cut off on both sides.
        expect(await input.evaluate((node) => { node.scrollLeft = (getComputedStyle(node).direction === 'rtl' ? -1 : 1) * (node.scrollWidth - node.clientWidth) / 2; return node.scrollWidth - node.clientWidth; }), 'a text that is longer than the field').toBeGreaterThan(40);
        const shot = () => Promise.all(areas.map(async (clip) => (await page.screenshot({ clip, fullPage: true })).toString('base64')));
        const full = await shot();
        await input.evaluate((node: HTMLInputElement) => { node.value = ''; });
        expect(await shot(), `${lang} ${id}`).toEqual(full);
      }
    }
  });

  test(`[tf-icon-press] ${adapter}: a press on an icon reaches the input`, async ({ page }) => {
    await openCase(page, 'text-field', { lang: 'ar', adapters: [adapter] });
    for (const id of ['email', 'address', 'both-sm', 'fixed', 'identity', 'password'] as const) for (const icon of await icons(field(page, adapter, id)).all()) {
      await icon.scrollIntoViewIfNeeded();
      const { left, top, width, height } = await box(icon);
      await page.mouse.click(left + width / 2, top + height / 2);
      await expect(field(page, adapter, id), id).toBeFocused();
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    }
  });
}

for (const mode of ['light', 'dark'] as const)
  test(`[tf-icon-look] an icon has the quiet colour of the field, and that of a disabled one with it (${mode})`, async ({ page }) => {
    await openLook(page, 'text-field', { mode });
    for (const adapter of ADAPTERS) for (const [id, token] of [['email', 'field-helper'], ['locked', 'on-disabled']] as const) {
      const [colour, expected] = await icons(field(page, adapter, id)).evaluate((node, name) => [window.hwLook.flat(getComputedStyle(node).backgroundColor, 'rgb(255, 255, 255)'), window.hwLook.token(node.parentElement!, name)], token);
      expect(colour, `${adapter} ${id}`).toBe(expected);
    }
  });
test('[tf-icon-forced] an icon takes a system colour in forced colours', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await openCase(page, 'text-field');
  const painted = (name: string) => page.evaluate((value) => { const probe = document.createElement('i'); probe.style.color = value; document.body.append(probe); const { color } = getComputedStyle(probe); probe.remove(); return color; }, name);
  for (const adapter of ADAPTERS) for (const [id, colour] of [['email', 'CanvasText'], ['locked', 'GrayText']] as const)
    expect(await icons(field(page, adapter, id)).evaluate((node) => getComputedStyle(node).backgroundColor), `${adapter} ${id}`).toBe(await painted(colour));
});
