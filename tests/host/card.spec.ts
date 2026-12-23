import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { ADAPTERS, box, computed, keyboardFocus, middleRow, openCase, section, type Adapter } from './support';

// The link of a card is as large as the card: its ::after covers it, whatever the size of its own box. The two attributes
// are those that the Grid of Vue always writes.
qualityCases('card', { smallTargets: ['.hw-card-link'], ignoreAttributes: ['data-collapse-at', 'data-side'] });

const look = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-look="${name}"]`);
const card = (page: Page, adapter: Adapter, name: string) => look(page, adapter, name).locator('article.hw-card');
const link = (page: Page, adapter: Adapter, name: string) => look(page, adapter, name).locator('.hw-card-link');
/** Gives the place of a card a width of its own. */
const wide = (page: Page, adapter: Adapter, name: string, width: number) => look(page, adapter, name).evaluate((node, size) => { (node as HTMLElement).style.inlineSize = `${size}px`; }, width);
/** Presses a point of a card, counted from its corner, with the mouse. A corner itself is round, so nothing is there. */
const pressAt = async (page: Page, adapter: Adapter, name: string, at: (area: { width: number; height: number }) => { x: number; y: number }) => {
  const area = card(page, adapter, name); await area.scrollIntoViewIfNeeded(); await area.click({ position: at(await box(area)) });
};

for (const adapter of ADAPTERS) {
  test(`card ${adapter} [card-area] the whole card is the target of its one link, and every other control in it keeps its own`, async ({ page }) => {
    await openCase(page, 'card', { adapters: [adapter] });
    for (const [name, address] of [['service', '#permit'], ['title', '#events'], ['parts', '#parks'], ['speaking', '#news'], ['featured', '#featured']] as const) for (const corner of [() => ({ x: 12, y: 12 }), ({ width, height }: { width: number; height: number }) => ({ x: width - 12, y: height - 12 })]) {
      await page.evaluate(() => { history.replaceState(null, '', '#none'); }); await pressAt(page, adapter, name, corner); expect(new URL(page.url()).hash, name).toBe(address);
    }
    const saved = card(page, adapter, 'service').getByRole('button', { name: 'Save' });
    await page.evaluate(() => { history.replaceState(null, '', '#none'); }); await saved.click(); expect(new URL(page.url()).hash).toBe('#none');
    await card(page, adapter, 'service').getByRole('link', { name: 'Read the guide' }).click(); expect(new URL(page.url()).hash).toBe('#guide');
    // A disabled card leads nowhere.
    await page.evaluate(() => { history.replaceState(null, '', '#none'); }); await pressAt(page, adapter, 'closed', () => ({ x: 10, y: 10 })); expect(new URL(page.url()).hash).toBe('#none');
  });

  test(`card ${adapter} [card-names] a screen reader hears one link for each card, with its title`, async ({ page }) => {
    await openCase(page, 'card', { adapters: [adapter] });
    const links = async (name: string) => [...(await card(page, adapter, name).ariaSnapshot()).matchAll(/- link "([^"]+)"/g)].map(([, text]) => text);
    const events = 'Events of the municipality and of its partners in the parks and the squares of the city';
    expect(await links('service')).toEqual(['Start the service Building permit', 'Read the guide']); expect(await links('title')).toEqual([events]); expect(await links('parts')).toEqual(['Open the page Parks']);
    expect(await links('speaking')).toEqual(['News of the city']); expect(await links('featured')).toEqual([`Start the service ${events}`]); expect(await links('plain')).toEqual([]);
    await expect(link(page, adapter, 'closed')).toHaveAccessibleDescription('Your account has no company yet.');
    // Neither the card nor its icon is anything else.
    await expect(section(page, adapter).getByRole('article')).toHaveCount(12); await expect(card(page, adapter, 'title').getByRole('img')).toHaveCount(1);
  });

  for (const dir of ['ltr', 'rtl'] as const) test(`card ${adapter} [card-start] a picture at the start stands beside the text at 480 and 900px of card width and above it at 280px (${dir})`, async ({ page }) => {
    await openCase(page, 'card', { adapters: [adapter], dir, viewport: { width: 1100, height: 900 } });
    for (const width of [280, 480, 900]) {
      await wide(page, adapter, 'title', width);
      const [whole, picture, drawn, content] = await Promise.all(['', ' > .hw-card-media', ' > .hw-card-media img', ' > .hw-card-content'].map((part) => box(part ? look(page, adapter, 'title').locator(`article${part}`) : card(page, adapter, 'title'))));
      expect(whole!.width).toBe(width); expect([drawn!.width, drawn!.height]).toEqual([picture!.width, picture!.height]);
      // Inside the edge of 1px of an outlined card.
      if (width === 280) { expect(picture!.bottom).toBeLessThanOrEqual(content!.top + 0.5); expect([picture!.width, content!.width]).toEqual([278, 278]); expect(picture!.top).toBe(whole!.top + 1); }
      else {
        expect([picture!.top, picture!.bottom]).toEqual([whole!.top + 1, whole!.bottom - 1]); expect([content!.top, content!.bottom]).toEqual([whole!.top + 1, whole!.bottom - 1]);
        const [first, second] = dir === 'ltr' ? [picture!, content!] : [content!, picture!]; expect(first.left).toBe(whole!.left + 1); expect(first.right).toBeCloseTo(second.left, 0); expect(second.right).toBe(whole!.right - 1);
        expect(content!.width / picture!.width).toBeGreaterThan(1.5);
      }
    }
  });

  test(`card ${adapter} [card-picture] a picture reaches the edges of the card in the ratio that is asked for, at the top and at the bottom`, async ({ page }) => {
    await openCase(page, 'card', { adapters: [adapter] });
    for (const [name, ratio] of [['service', 16 / 9], ['parts', 4]] as const) {
      const [whole, picture, drawn] = await Promise.all([card(page, adapter, name), card(page, adapter, name).locator('.hw-card-media'), card(page, adapter, name).locator('img')].map(box));
      // Inside the edge of 2px that the card has in the theme of the Platforms Code.
      expect([picture!.left, picture!.right]).toEqual([whole!.left + 2, whole!.right - 2]); expect(picture!.width / picture!.height).toBeCloseTo(ratio, 1); expect([drawn!.width, drawn!.height]).toEqual([picture!.width, picture!.height]);
      if (name === 'service') expect(picture!.top).toBe(whole!.top + 2); else expect(picture!.bottom).toBe(whole!.bottom - 2);
      await expect(card(page, adapter, name).locator('img')).toHaveCSS('object-fit', 'cover');
    }
  });

  test(`card ${adapter} [card-ring] the ring of the link goes around the card and changes nothing else; that of a button in the corner is whole`, async ({ page }) => {
    await openCase(page, 'card', { adapters: [adapter] });
    for (const name of ['service', 'title', 'parts', 'speaking', 'closed', 'compact']) {
      const area = card(page, adapter, name), rest = await computed(area, ['background-color', 'box-shadow', 'border-color']), { width, height } = await box(area);
      await keyboardFocus(page, link(page, adapter, name)); const ring = await computed(link(page, adapter, name), ['outline-style', 'outline-width', 'inline-size', 'block-size'], '::after');
      expect([ring['outline-style'], ring['outline-width']], name).toEqual(['solid', '2px']); expect(Math.abs(Number.parseFloat(ring['inline-size']!) - width), name).toBeLessThan(0.6); expect(Math.abs(Number.parseFloat(ring['block-size']!) - height), name).toBeLessThan(0.6);
      expect(await computed(area, ['background-color', 'box-shadow', 'border-color']), name).toEqual(rest); await expect(link(page, adapter, name)).toHaveCSS('outline-style', 'none');
    }
    const save = card(page, adapter, 'service').getByRole('button'); await keyboardFocus(page, save);
    // Nothing around the button cuts what stands out of it.
    expect(await save.evaluate((node) => { const cut: string[] = []; for (let parent = node.parentElement; parent && !parent.matches('[data-look]'); parent = parent.parentElement) if (getComputedStyle(parent).overflow !== 'visible' || getComputedStyle(parent).contain !== 'none') cut.push(parent.className); return cut; })).toEqual([]);
  });

  test(`card ${adapter} [card-corner] the actions stand at the end of the title and move nothing, in both directions`, async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openCase(page, 'card', { adapters: [adapter], dir });
      const [head, title, save, text] = await Promise.all(['.hw-card-header', '.hw-card-title', '.hw-card-actions', '.hw-card-description'].map((part) => box(card(page, adapter, 'service').locator(part))));
      expect(title!.top).toBe(head!.top); expect(text!.top - title!.bottom).toBe(8); expect((save!.top + save!.bottom) / 2).toBeCloseTo((title!.top + title!.bottom) / 2, 0);
      if (dir === 'ltr') { expect(save!.right).toBe(head!.right); expect(title!.right).toBeLessThan(save!.left); } else { expect(save!.left).toBe(head!.left); expect(title!.left).toBeGreaterThan(save!.right); }
    }
  });

  test(`card ${adapter} [card-group] cards in a list are as high as their row, their buttons stand on one line, and each button is read with its title`, async ({ page }) => {
    await openCase(page, 'card', { adapters: [adapter] }); const list = section(page, adapter).getByRole('list', { name: 'Places of the city' }), items = list.getByRole('listitem');
    await expect(items).toHaveCount(3); const cards = await Promise.all([0, 1, 2].map(async (at) => ({ item: await box(items.nth(at)), card: await box(items.nth(at).getByRole('article')), button: await box(items.nth(at).getByRole('link')) })));
    for (const { item, card: own, button } of cards) { expect([own.top, own.bottom, own.width]).toEqual([item.top, item.bottom, item.width]); expect(item.height).toBe(cards[0]!.item.height); expect([button.top, own.bottom - button.bottom]).toEqual([cards[0]!.button.top, 18]); }
    expect(new Set(cards.map(({ item }) => item.left)).size).toBe(3);
    await expect(list.getByRole('link')).toHaveCount(3); for (const title of ['Libraries', 'Museums', 'Markets of the quarters and of the harbour']) await expect(list.getByRole('link', { name: `Open the page ${title}`, exact: true })).toBeVisible();
  });

  test(`card ${adapter} [card-opens] the button opens the details and keeps the focus; a search of the browser finds and opens them`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await openCase(page, 'card', { adapters: [adapter] });
    const area = card(page, adapter, 'opens'), details = area.locator('.hw-card-details'), before = (await box(area)).height;
    const button = area.getByRole('button', { name: 'Show the fees Fees of a permit' }); await expect(button).toHaveAttribute('aria-expanded', 'false');
    // Without the closed part the card ends where its button does.
    expect(before - ((await box(button)).bottom - (await box(area)).top)).toBeLessThanOrEqual(19);
    await button.focus(); await page.keyboard.press('Enter');
    const open = area.getByRole('button', { name: 'Hide the fees Fees of a permit' }); await expect(open).toBeFocused(); await expect(open).toHaveAttribute('aria-expanded', 'true'); await expect(details.getByRole('link', { name: 'Table of fees' })).toBeVisible();
    await page.keyboard.press('Tab'); await expect(details.getByRole('link')).toBeFocused(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Space'); await expect(details.getByRole('link')).toBeHidden(); await expect(details).toHaveAttribute('hidden', 'until-found');
    expect((await box(area)).height).toBe(before);
    // Moving to a fragment inside is what a browser does for its search, too.
    if (await page.evaluate(() => 'onbeforematch' in document.body)) {
      await details.getByRole('link', { includeHidden: true }).evaluate((node) => { node.id = 'found'; location.hash = '#found'; });
      await expect(details.getByRole('link')).toBeVisible(); await expect(open).toHaveAttribute('aria-expanded', 'true');
    }
  });

  test(`card ${adapter} [card-moves] the details open and close with a motion of their height`, async ({ page }) => {
    await openCase(page, 'card', { adapters: [adapter] }); const area = card(page, adapter, 'opens'), details = area.locator('.hw-card-details');
    const moving = () => details.evaluate((node) => node.getAnimations().length);
    // The region as it is when the motion starts. A slow machine draws no frame before the motion is over, so none is waited for.
    const pressed = () => area.evaluate(async (node) => {
      const region = node.querySelector('.hw-card-details')!; node.querySelector('button')!.click();
      for (let turn = 0; turn < 200 && !region.getAnimations().length; turn += 1) await new Promise((done) => { setTimeout(done); });
      return { motions: region.getAnimations().length, inert: region.hasAttribute('inert'), hidden: region.getAttribute('hidden') };
    });
    expect(await pressed()).toEqual({ motions: 1, inert: false, hidden: null }); await expect.poll(moving).toBe(0); await expect(details.getByRole('link')).toBeVisible();
    expect(await pressed()).toEqual({ motions: 1, inert: true, hidden: null }); await expect.poll(moving).toBe(0); await expect(details).toHaveAttribute('hidden', 'until-found'); await expect(details).not.toHaveAttribute('inert');
  });

  test(`card ${adapter} [card-double] at 320px with text of twice the size nothing leaves the card`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'card', { adapters: [adapter], lang, viewport: { width: 640, height: 900 } }); await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      const outside = await section(page, adapter).locator('article').evaluateAll((cards) => cards.flatMap((item) => { const own = item.getBoundingClientRect(); return [...item.querySelectorAll('*')].filter((part) => { const area = part.getBoundingClientRect(); return area.width > 0 && (area.left < own.left - 1 || area.right > own.right + 1); }).map((part) => `${part.localName}.${part.className}`); }));
      expect(outside).toEqual([]);
    }
  });

  test(`card ${adapter} [card-forced] in forced colours every card has an edge, the disabled one another, and the arrow of a title stays`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' }); await openCase(page, 'card', { adapters: [adapter] });
    for (const name of ['service', 'title', 'plain', 'featured']) { const style = await computed(card(page, adapter, name), ['border-top-style', 'border-top-width', 'border-top-color']); expect([style['border-top-style'], style['border-top-width']], name).toEqual(['solid', '1px']); }
    expect((await computed(card(page, adapter, 'closed'), ['border-top-color']))['border-top-color']).not.toBe((await computed(card(page, adapter, 'service'), ['border-top-color']))['border-top-color']);
    const arrow = await computed(link(page, adapter, 'title'), ['background-color', 'inline-size', 'mask-image'], '::before'); expect(arrow['inline-size']).toBe('20px'); expect(arrow['mask-image']).toContain('url('); expect(arrow['background-color']).not.toBe('rgba(0, 0, 0, 0)');
    // The tile of an icon has lost its fill, so it has an edge.
    for (const name of ['title', 'featured']) expect((await computed(card(page, adapter, name).locator('.hw-card-icon'), ['outline-style']))['outline-style'], name).toBe('solid');
  });
}

test('card [card-rhythm] a service card has one distance from its category to its link, and its icon keeps its size beside a long title', async ({ page }) => {
  await openCase(page, 'card', { adapters: ['vanilla'] });
  for (const [name, foot] of [['compact', 8], ['featured', 16]] as const) {
    const [badge, title, head, body, text, facts, action] = await Promise.all(['.hw-badge', '.hw-card-title', '.hw-card-header', '.hw-card-body', '.hw-card-body p', 'dl', '.hw-card-link'].map((part) => box(card(page, 'vanilla', name).locator(part))));
    expect([title!.top - badge!.bottom, body!.top - head!.bottom, facts!.top - text!.bottom, action!.top - body!.bottom].map(Math.round), name).toEqual([8, 8, 16, foot]);
    expect(await computed(card(page, 'vanilla', name).locator('.hw-card-title'), ['font-size', 'line-height', 'font-weight'])).toEqual({ 'font-size': '18px', 'line-height': '28px', 'font-weight': '700' });
    expect(await computed(card(page, 'vanilla', name).locator('.hw-card-body p'), ['font-size', 'line-height'])).toEqual({ 'font-size': '16px', 'line-height': '24px' });
  }
  for (const name of ['title', 'parts', 'compact', 'featured']) {
    await wide(page, 'vanilla', name, 280); const tile = await box(card(page, 'vanilla', name).locator('.hw-card-icon')), title = await box(card(page, 'vanilla', name).locator('.hw-card-title'));
    expect([tile.width, tile.height], name).toEqual([48, 48]); if (name !== 'parts') expect(title.height).toBeGreaterThanOrEqual(4 * 28);
    // Above the title of a card, beside that of a service.
    if (name === 'title' || name === 'parts') expect(title.top - tile.bottom).toBe(12); else expect(title.left).toBeGreaterThan(tile.right);
  }
});

for (const dir of ['ltr', 'rtl'] as const) test(`card [card-arrow] the arrow stands at the end of the first line of the title and points onwards (${dir})`, async ({ page }) => {
  await openCase(page, 'card', { adapters: ['vanilla'], dir }); await wide(page, 'vanilla', 'title', 600); const title = link(page, 'vanilla', 'title');
  await expect.poll(async () => (await computed(title, ['transform'], '::before'))['transform']).toBe(dir === 'ltr' ? 'matrix(1, 0, 0, 1, 0, 0)' : 'matrix(-1, 0, 0, 1, 0, 0)');
  // The last 20px of the first line, 4px below its upper edge, are drawn in the green of a link, as thin as a line of the icon.
  await title.scrollIntoViewIfNeeded(); const place = await box(title), drawn = await middleRow(page, await page.screenshot({ clip: { x: dir === 'ltr' ? place.right - 20 : place.left, y: place.top + 4, width: 20, height: 20 } }));
  expect(drawn.filter((colour) => { const [red, green] = colour.split(',').map(Number); return green! - red! > 20; }).length).toBeGreaterThan(8);
  // Every line of the title leaves its place free.
  const [lines, own] = await title.evaluate((node) => { const range = document.createRange(); range.selectNodeContents(node); return [[...range.getClientRects()].map((area) => [area.left, area.right]), node.getBoundingClientRect().toJSON() as DOMRect] as const; });
  expect(lines.length).toBeGreaterThan(1); for (const [left, right] of lines) if (dir === 'ltr') expect(right).toBeLessThanOrEqual(own.right - 27); else expect(left).toBeGreaterThanOrEqual(own.left + 27);
});
