import { expect, test, type Locator, type Page } from '@playwright/test';
import { openLook, ratio, rings, wear } from './look';
import { qualityCases } from './quality';
import { inChromium, NARROW, reported } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

/* Button, IconButton and ButtonGroup. LOOK-01 in look.spec.ts holds the sizes, the colours of every variant and state, and the
   ring of a busy button; busy-motion.spec.ts its motion. */
qualityCases('button');
qualityCases('button-ground');
// data-look is the fixture's own name for a scene, which the card of Angular carries on its host.
// The layout components of Vue write the defaults of Split on every element.
qualityCases('button-layout', { ignoreAttributes: ['data-look', 'data-side', 'data-collapse-at'] });

const at = (page: Page, adapter: Adapter, name: string) => section(page, adapter).locator(`[data-look="${name}"] .hw-button`).first();
const languages = ['en', 'ar'] as const;

for (const adapter of ADAPTERS) {
  test(`button ${adapter} [BUTTON-30] every button has its role, its name, its state and what describes it`, async ({ page }) => {
    await openCase(page, 'button', { adapters: [adapter] });
    const expected: Record<string, string> = {
      both: 'button "Requests"', busy: 'button "Save" [disabled]', 'busy-alone': 'button "Refresh the list" [disabled]', disabled: 'button "Save" [disabled]', reachable: 'button "Send the request" [disabled]',
      pressed: 'button "Pin" [pressed]', 'pressed-alone': 'button "Pin" [pressed]', 'link-off': 'link "Requests" [disabled]', 'link-reachable': 'link "Requests" [disabled]', 'mark-1': 'button "Notifications 3 unread notifications"', 'mark-3': 'button "Notifications 99 unread notifications"', 'mark-dot': 'button "Notifications Unread notifications"',
    };
    for (const [name, snapshot] of Object.entries(expected)) await expect(section(page, adapter).locator(`[data-look="${name}"]`), name).toMatchAriaSnapshot(`- ${snapshot}`);
    await expect(at(page, adapter, 'link')).toHaveRole('link'); await expect(at(page, adapter, 'link')).toHaveAccessibleName('Requests');
    await expect(at(page, adapter, 'link-new-tab')).toHaveAccessibleName('Guide opens in a new tab');
    for (const [name, words] of [['reachable', 'The request can be sent when every document is there.'], ['mark-1', ''], ['alone-md', '']] as const) await expect(at(page, adapter, name), name).toHaveAccessibleDescription(words);
  });

  test(`button ${adapter} [BUTTON-31] the keyboard reaches what can be explained and passes what is switched off`, async ({ page }) => {
    await openCase(page, 'button', { adapters: [adapter] });
    const order: string[] = []; await page.evaluate(() => { const start = document.createElement('button'); document.body.prepend(start); start.focus(); });
    for (let step = 0; step < 40; step++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => document.activeElement?.closest<HTMLElement>('[data-look]')?.dataset.look ?? '')); }
    for (const name of ['busy', 'busy-icon', 'busy-alone', 'reachable', 'link-reachable', 'link']) expect(order, name).toContain(name);
    for (const name of ['disabled', 'link-off', 'mark-off']) expect(order, name).not.toContain(name);
  });

  for (const lang of languages) test(`button ${adapter} [BUTTON-32] icons stand before and after the label, an arrow turns, and both keep their size beside a label that wraps (${lang})`, async ({ page }) => {
    await openCase(page, 'button', { adapters: [adapter], lang, viewport: NARROW });
    for (const name of ['both', 'long']) {
      const button = at(page, adapter, name), whole = await box(button), [first, last] = [await box(button.locator('.hw-icon').first()), await box(button.locator('.hw-icon').last())];
      expect([first.width, first.height, last.width, last.height], name).toEqual([20, 20, 20, 20]);
      expect(lang === 'ar' ? first.left > last.right : first.right < last.left, name).toBe(true);
      for (const icon of [first, last]) expect(Math.abs((icon.top + icon.bottom) / 2 - (whole.top + whole.bottom) / 2), name).toBeLessThanOrEqual(1);
      expect([(await computed(button.locator('.hw-icon').first(), ['transform'])).transform, (await computed(button.locator('.hw-icon').last(), ['transform'])).transform !== 'none'], name).toEqual(['none', lang === 'ar']);
    }
    expect((await box(at(page, adapter, 'long'))).height).toBeGreaterThan(50);
  });

  for (const lang of languages) test(`button ${adapter} [BUTTON-33] a mark lies on the upper end corner of the icon and never widens the button (${lang})`, async ({ page }) => {
    await openCase(page, 'button', { adapters: [adapter], lang });
    for (const name of ['mark-1', 'mark-2', 'mark-3', 'mark-dot', 'mark-pressed', 'mark-off']) {
      const button = at(page, adapter, name), whole = await box(button), icon = await box(button.locator('.hw-icon')), mark = await box(button.locator('.hw-indicator-mark'));
      expect([whole.width, whole.height], name).toEqual([40, 40]);
      // The corner of the icon lies under the mark, whose middle is higher than the icon's.
      const corner = lang === 'ar' ? icon.left : icon.right; expect(mark.left <= corner && mark.right >= corner, `${name}: ${JSON.stringify({ mark, icon })}`).toBe(true);
      expect(mark.top <= icon.top && mark.bottom > icon.top, name).toBe(true);
    }
  });

  test(`button ${adapter} [BUTTON-34] without :has(), as in Firefox 120, what loads still shows its ring`, async ({ page }) => {
    // A browser drops a rule whose selector it does not know, and answers @supports with it.
    await page.route('**/*.css', async (route) => { const response = await route.fetch(); await route.fulfill({ response, body: (await response.text()).replaceAll(':has(', ':hw-unknown(') }); });
    await openCase(page, 'button', { adapters: [adapter] });
    for (const [name, side] of [['busy', '20px'], ['busy-icon', '20px'], ['busy-alone', '20px']] as const) {
      const ring = await computed(at(page, adapter, name), ['content', 'inline-size', 'block-size', 'border-inline-start-style', 'animation-name'], '::after');
      expect(ring, name).toEqual({ content: '""', 'inline-size': side, 'block-size': side, 'border-inline-start-style': 'solid', 'animation-name': 'hw-spin' });
    }
    // An icon button has room for one of the two, and the mark of another one stays on its icon.
    await expect(at(page, adapter, 'busy-alone').locator('.hw-icon')).toBeHidden(); expect((await box(at(page, adapter, 'busy-alone'))).width).toBe(40);
    const icon = await box(at(page, adapter, 'mark-1').locator('.hw-icon')), mark = await box(at(page, adapter, 'mark-1').locator('.hw-indicator-mark')); expect(mark.left < icon.right && mark.top <= icon.top).toBe(true);
  });

  test(`button ${adapter} [BUTTON-35] forced colours tell pressed, unavailable and busy apart`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active' }); await openCase(page, 'button', { adapters: [adapter] });
    const system = await page.evaluate(() => Object.fromEntries(['Highlight', 'HighlightText', 'GrayText', 'ButtonText', 'CanvasText'].map((name) => { const probe = document.createElement('i'); probe.style.cssText = `color: ${name}; forced-color-adjust: none`; document.body.append(probe); const { color } = getComputedStyle(probe); probe.remove(); return [name, color]; })));
    const look = async (name: string) => Object.values(await computed(at(page, adapter, name), ['color', 'border-inline-start-color']));
    for (const name of ['disabled', 'reachable', 'mark-off']) expect(await look(name), name).toEqual([system.GrayText, system.GrayText]);
    for (const name of ['busy', 'busy-icon', 'busy-alone']) expect(await look(name), name).toEqual([system.ButtonText, system.ButtonText]);
    for (const name of ['pressed', 'pressed-alone', 'mark-pressed']) expect((await computed(at(page, adapter, name), ['background-color']))['background-color'], name).toBe(system.Highlight);
    for (const variant of ['ghost', 'soft', 'ghost-danger', 'link']) expect((await computed(at(page, adapter, `variant-${variant}`), ['border-inline-start-style']))['border-inline-start-style'], variant).toBe('solid');
  });

  for (const lang of languages) test(`button-layout ${adapter} [BUTTON-36] a button fills its form, its row or its card, always or on a phone alone (${lang})`, async ({ page }) => {
    const share = async (name: string) => section(page, adapter).locator(`[data-look="${name}"]`).evaluate((node) => {
      const button = node.querySelector('.hw-button')!, holder = button.parentElement!, style = getComputedStyle(holder), text = document.createRange(); text.selectNodeContents(button);
      const own = button.getBoundingClientRect(), inner = holder.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd), boxes = [...text.getClientRects()].filter((rect) => rect.width);
      // The label and its icon stay together in the middle.
      return { full: Math.abs(own.width - inner) < 1, middle: Math.abs((Math.min(...boxes.map((rect) => rect.left)) + Math.max(...boxes.map((rect) => rect.right))) / 2 - (own.left + own.right) / 2) < 12, height: Math.round(own.height) };
    });
    for (const [width, inline] of [[320, true], [639, true], [640, false], [1280, false]] as const) {
      await openCase(page, 'button-layout', { adapters: [adapter], lang, viewport: { width, height: 900 } });
      for (const [name, full] of [['form', true], ['card', true], ['inline', inline]] as const) expect(await share(name), `${name} at ${width}`).toEqual({ full, middle: true, height: 40 });
    }
  });

  for (const lang of languages) test(`button-layout ${adapter} [BUTTON-GROUP-10] below 40rem a group stacks when it says so or when it is joined with text (${lang})`, async ({ page }) => {
    const shape = (name: string) => section(page, adapter).locator(`[data-look="${name}"] .hw-button`).evaluateAll((buttons) => {
      const boxes = buttons.map((button) => button.getBoundingClientRect()), group = buttons[0]!.closest('.hw-button-group')!.getBoundingClientRect(), same = (side: 'left' | 'right' | 'top') => new Set(boxes.map((part) => Math.round(part[side]))).size === 1;
      return same('top') ? 'row' : same('left') && same('right') ? `column${boxes.every((part, index) => !index || part.top >= boxes[index - 1]!.top) ? '' : ' out of order'}${Math.abs(group.width - document.querySelector('.fixture-root')!.clientWidth) < 1 ? ', whole width' : ''}` : 'wraps';
    });
    for (const [width, narrow] of [[320, true], [639, true], [640, false]] as const) {
      await openCase(page, 'button-layout', { adapters: [adapter], lang, viewport: { width, height: 900 } });
      expect(await shape('stack'), `stack at ${width}`).toBe(narrow ? 'column, whole width' : 'row'); expect((await shape('joined')).split(',')[0], `joined at ${width}`).toBe(narrow ? 'column' : 'row');
      for (const name of ['icons', 'icons-stack', 'joined-row']) expect(await shape(name), `${name} at ${width}`).toBe('row');
      expect((await shape('column')).split(',')[0]).toBe('column'); if (width === 320) expect(await shape('wrap')).toBe('wraps');
    }
    // A narrow place on a wide page: the labels wrap inside the row, whose buttons share one height, and nothing leaves the place.
    const joined = section(page, adapter).locator('[data-look="joined"]');
    const measured = await joined.evaluate((node) => {
      const all = [...node.querySelectorAll('.hw-button')], group = all[0]!.parentElement!, heights = () => new Set(all.map((button) => Math.round(button.getBoundingClientRect().height))), whole = group.getBoundingClientRect().width, before = [...heights()]; (node as HTMLElement).style.inlineSize = `${whole * 0.8}px`;
      const own = node.getBoundingClientRect(), after = [...heights()]; return { before, oneHeight: after.length === 1 && after[0]! > before[0]!, inside: all.every((button) => { const { left, right } = button.getBoundingClientRect(); return left >= own.left - 1 && right <= own.right + 1; }) };
    });
    expect(measured).toEqual({ before: [40], oneHeight: true, inside: true }); expect(await shape('joined')).toBe('row');
  });
}

for (const mode of ['light', 'dark'] as const) test(`button-ground [BUTTON-37] on a coloured ground every ring and every edge is seen (${mode})`, async ({ page }) => {
  test.setTimeout(120_000); await openLook(page, 'button-ground', { mode });
  const names = ['primary', 'default', 'danger', 'outline-danger', 'ghost-danger', 'light', 'secondary', 'outline', 'ghost', 'soft', 'link', 'outline-white', 'pressed', 'alone'];
  for (const theme of ['dga', 'hawiyah']) {
    await wear(page, theme);
    for (const adapter of ADAPTERS) for (const [name, { around }] of Object.entries(await rings(page, adapter, names.map((name) => [`on-${name}`, '.hw-button'] as const)))) expect(around, `${theme} ${adapter} ${name}`).toBeGreaterThanOrEqual(3);
    for (const adapter of ADAPTERS) for (const ground of ['primary', 'inverse']) {
      const edges = await section(page, adapter).locator(`[data-ground="${ground}"]`).evaluate((root) => ['secondary', 'outline', 'pressed'].map((name) => window.hwLook.look(root.querySelector(`[data-look="on-${name}"] .hw-button`)!)));
      for (const { edge, around, text, fill } of edges) { expect(ratio(edge, around), `${theme} ${adapter} ${ground}`).toBeGreaterThanOrEqual(3); expect(ratio(text, fill), `${theme} ${adapter} ${ground}`).toBeGreaterThanOrEqual(4.5); }
    }
  }
});

/* What a press does, and the bubble with the name of an icon button. */
const announced = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[role="status"]')].map((region) => region.textContent!.trim()).filter(Boolean));
const bubble = (button: Locator) => button.locator('.hw-icon-button-tooltip');
const open = (page: Page, adapter: Adapter, options: Parameters<typeof openCase>[2] = {}) => openCase(page, 'button-press', { adapters: [adapter], ...options });

for (const adapter of ADAPTERS) {
  test(`button-press ${adapter} [BUTTON-40] Enter in a field sends once, the field keeps the focus and the message is heard`, async ({ page }) => {
    await open(page, adapter); const field = section(page, adapter).getByRole('textbox'), [send, stop] = [section(page, adapter).getByRole('button', { name: 'Send the request' }), section(page, adapter).getByRole('button', { name: 'Stop' })];
    await field.focus(); await page.keyboard.press('Enter'); await expect(send).toHaveAttribute('aria-busy', 'true'); await expect(field).toBeFocused();
    await expect.poll(() => announced(page)).toEqual(['Sending your request']);
    await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); expect(await reported(page, adapter)).toEqual(['press', 'submit', ['loading', true]]);
    // The button can still be reached, and no key and no pointer does anything on it.
    await page.keyboard.press('Tab'); await expect(send).toBeFocused(); await page.keyboard.press('Enter'); await page.keyboard.press('Space'); await send.click({ force: true });
    await expect(send).toBeFocused(); expect(await reported(page, adapter)).toHaveLength(3);
    await stop.click(); await expect(send).not.toHaveAttribute('aria-disabled'); await send.focus(); await page.keyboard.press('Space'); await expect(send).toBeFocused();
    expect((await reported(page, adapter)).slice(3)).toEqual([['loading', false], 'press', 'submit', ['loading', true]]);
  });

  test(`button-press ${adapter} [BUTTON-41] an unavailable button is reached with its reason and takes no press`, async ({ page }) => {
    await open(page, adapter); const button = section(page, adapter).getByRole('button', { name: 'Confirm' });
    await section(page, adapter).getByRole('button', { name: 'Stop' }).focus(); await page.keyboard.press('Tab'); await expect(button).toBeFocused();
    await expect(button).toHaveAccessibleDescription('The request can be sent when every document is there.'); expect((await computed(button, ['outline-style']))['outline-style']).toBe('solid');
    await page.keyboard.press('Enter'); await page.keyboard.press('Space'); await button.click({ force: true }); expect(await reported(page, adapter)).toEqual([]);
  });

  test(`button-press ${adapter} [BUTTON-42] Enter and Space turn a toggle and its name stays`, async ({ page }) => {
    await open(page, adapter); const button = section(page, adapter).getByRole('button', { name: 'Follow the request' }); await expect(button).toHaveAttribute('aria-pressed', 'false');
    await button.focus(); await page.keyboard.press('Space'); await expect(button).toHaveAttribute('aria-pressed', 'true'); await page.keyboard.press('Enter'); await expect(button).toHaveAttribute('aria-pressed', 'false');
    await button.click(); await expect(button).toHaveAttribute('aria-pressed', 'true'); await expect(button).toHaveAccessibleName('Follow the request'); expect(await reported(page, adapter)).toEqual([true, false, true].map((pressed) => ['pressed', pressed]));
  });

  test(`button-press ${adapter} [ICON-BUTTON-10] the name shows when the pointer rests, at once for the keyboard, and goes on Escape and on a press`, async ({ page }) => {
    await open(page, adapter); const button = at(page, adapter, 'joined'), name = bubble(button);
    await button.hover(); await expect(name).toBeVisible(); await expect(button).toHaveAccessibleName('Show as a list'); await expect(button).toHaveAccessibleDescription('');
    await button.click(); await expect(name).toBeHidden(); await page.mouse.move(0, 0); await page.keyboard.press('Shift');
    await at(page, adapter, 'follow').focus(); await page.keyboard.press('Tab'); await expect(button).toBeFocused(); await expect(name).toBeVisible();
    await page.keyboard.press('Escape'); await expect(name).toBeHidden(); await expect(button).toBeFocused();
    // The next one takes over, and nothing in the joined group covers it.
    await page.keyboard.press('Tab'); const next = bubble(section(page, adapter).locator('[data-look="joined"] .hw-button').nth(1)); await expect(next).toBeVisible(); await expect(name).toBeHidden();
    expect(await next.evaluate((node) => { const { left, top, width, height } = node.getBoundingClientRect(); node.style.pointerEvents = 'auto'; const found = [0.05, 0.5, 0.95].map((part) => document.elementFromPoint(left + width * part, top + height / 2)); node.style.pointerEvents = ''; return found.map((element) => element === node ? 'the name' : element?.outerHTML.slice(0, 120) ?? `outside the window: ${left}, ${top}, ${width} x ${height}`); })).toEqual(['the name', 'the name', 'the name']);
  });

  for (const lang of languages) test(`button-press ${adapter} [ICON-BUTTON-11] a long name stays in the window at both ends of a narrow page, and takes the side it is given (${lang})`, async ({ page }) => {
    await open(page, adapter, { lang, viewport: { width: 320, height: 1200 } });
    for (const button of await section(page, adapter).locator('[data-look="ends"] .hw-button').all()) {
      await page.keyboard.press('Shift'); await button.focus(); await expect(bubble(button)).toBeVisible(); const { left, right, bottom } = await box(bubble(button));
      expect(left).toBeGreaterThanOrEqual(0); expect(right).toBeLessThanOrEqual(320); expect(bottom).toBeLessThanOrEqual((await box(button)).top); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
    await page.setViewportSize({ width: 1000, height: 1200 }); const sides = await section(page, adapter).locator('[data-look="sides"] .hw-button').all();
    for (const [index, place] of ['top', 'bottom', 'start', 'end'].entries()) {
      const button = sides[index]!; await button.focus(); await expect(bubble(button)).toBeVisible(); const own = await box(button), name = await box(bubble(button)), before = place === 'start' === (lang === 'en');
      // 8px beside the button: a bubble that merely lies further down could be outside the window.
      const away = place === 'top' ? own.top - name.bottom : place === 'bottom' ? name.top - own.bottom : before ? own.left - name.right : name.left - own.right; expect(Math.abs(away - 8), `${place}: ${away}`).toBeLessThanOrEqual(1);
    }
  });

  test(`button-press ${adapter} [ICON-BUTTON-12] in a dialog the name lies above it, and Escape closes the name first`, async ({ page }) => {
    // The keyboard opens the dialog: after a press of the mouse Firefox shows no focus that a script moves.
    await open(page, adapter); await section(page, adapter).getByRole('button', { name: 'Request details' }).focus(); await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog'), button = dialog.getByRole('button', { name: 'Copy the reference' }); await expect(dialog).toBeVisible();
    await button.focus(); await expect(bubble(button)).toBeVisible();
    const name = await box(bubble(button)); expect(name.top).toBeGreaterThanOrEqual(0); expect(name.width).toBeGreaterThan(80);
    await page.keyboard.press('Escape'); await expect(bubble(button)).toBeHidden(); await expect(dialog).toBeVisible(); await page.keyboard.press('Escape'); await expect(dialog).toBeHidden();
  });

  test(`button-press ${adapter} [ICON-BUTTON-13] on touch a tap acts and shows nothing, and a long press shows the name`, async ({ page }) => {
    test.skip(!inChromium(page), 'Only Chromium sends touches of a chosen length.');
    await open(page, adapter); const button = at(page, adapter, 'ends'), { left, top, width, height } = await box(button), touches = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchEnd') => touches.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x: left + width / 2, y: top + height / 2 }] : [] });
    await touch('touchStart'); await touch('touchEnd'); await page.waitForTimeout(700); await expect(bubble(button)).toBeHidden();
    await touch('touchStart'); await expect(bubble(button)).toBeVisible(); await touch('touchEnd');
  });
}

test('button-press vanilla [ICON-BUTTON-14] markup without a script shows the name after the same time', async ({ page }) => {
  await open(page, 'vanilla'); await section(page, 'vanilla').evaluate((node) => node.insertAdjacentHTML('beforeend', '<div data-look="static" style="padding: 3rem"><button class="hw-button hw-icon-button" type="button" data-variant="ghost" data-size="md" aria-label="Search"><span aria-hidden="true"><span class="hw-icon" data-icon="search-01"></span></span><span class="hw-tooltip hw-icon-button-tooltip" aria-hidden="true" hidden>Search</span></button></div>'));
  const button = at(page, 'vanilla', 'static'), name = bubble(button); await expect(name).toBeHidden(); await button.hover(); await expect(name).toBeVisible(); expect((await box(name)).bottom).toBeLessThanOrEqual((await box(button)).top);
  await page.mouse.move(0, 0); await expect(name).toBeHidden(); await page.keyboard.press('Shift'); await button.focus(); await expect(name).toBeVisible();
});
