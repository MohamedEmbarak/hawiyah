import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { looks, openLook, paintedEdge, ratio, rings, tokens, wear } from './look';
import { ADAPTERS, computed, openCase, section, type Adapter } from './support';

const modes = ['light', 'dark'] as const, themes = ['dga', 'hawiyah', 'custom'] as const, languages = ['en', 'ar'] as const;
const at = (page: Page, adapter: Adapter, name: string, selector: string) => section(page, adapter).locator(`[data-look="${name}"] ${selector}`).first();
/** 2px wide, and 2px away from the control or inside the edge of a joined one. */
const outside = { style: 'solid', width: '2px', offset: '2px' }, joined = { style: 'solid', width: '2px', offset: '-4px' };
// Each page shows every state in the four adapters, which WebKit draws and axe reads slowly.
test.describe.configure({ timeout: 120_000 });

test.describe('LOOK-01 buttons and links', () => {
  const variants = ['primary', 'default', 'secondary', 'outline', 'ghost', 'soft', 'light', 'danger', 'link'];
  for (const mode of modes) test(`LOOK-01 a busy button keeps the colours of its variant, an unavailable one is quiet (${mode})`, async ({ page }) => {
    await openLook(page, 'LOOK-01', { mode });
    for (const theme of themes) {
      await wear(page, theme);
      const quiet = await tokens(page, 'on-disabled', 'border'), reference = await looks(page, 'vanilla', 'button');
      for (const adapter of ADAPTERS) {
        const all = await looks(page, adapter, 'button'); expect(all, `${theme} ${adapter} against vanilla`).toEqual(reference);
        for (const variant of variants) {
          const [rest, busy, off] = ['rest', 'busy', 'disabled'].map((state) => all[`${variant} ${state}`]!), name = `${theme} ${adapter} ${variant}`;
          expect({ ...busy, cursor: '' }, name).toEqual({ ...rest, cursor: '' });
          expect(ratio(rest!.text, rest!.fill), name).toBeGreaterThanOrEqual(4.5);
          expect(off!.text, name).toBe(quiet['on-disabled']); expect(off!.fill === off!.around, name).toBe(rest!.fill === rest!.around);
          if (variant === 'outline') expect(off!.edge, name).toBe(quiet.border);
        }
      }
    }
  });
  for (const mode of modes) test(`LOOK-01 the pointer changes every button and its label stays readable (${mode})`, async ({ page }) => {
    await openLook(page, 'LOOK-01', { mode });
    for (const theme of ['dga', 'hawiyah']) {
      await page.mouse.move(0, 0); await wear(page, theme);
      const { primary } = await tokens(page, 'primary'), rest = await looks(page, 'vanilla', 'button');
      for (const name of [...variants.map((variant) => `${variant} rest`), 'pressed rest']) {
        const button = at(page, 'vanilla', name, 'button'); await button.hover();
        const under = await button.evaluate((element) => window.hwLook.look(element));
        if (name !== 'link rest') expect(under.fill, `${theme} ${name}`).not.toBe(rest[name]!.fill);
        expect(ratio(under.text, under.fill), `${theme} ${name}`).toBeGreaterThanOrEqual(4.5);
      }
      // A pressed button is not a hovered one: it has the edge of a chosen control.
      expect(rest['pressed rest']!.edge, theme).toBe(primary); expect(rest['alone-md rest']!.edge, theme).not.toBe(primary);
    }
  });
  for (const mode of modes) test(`LOOK-01 one ring: 2px, 2px away, seen on the page, and inside a joined button (${mode})`, async ({ page }) => {
    await openLook(page, 'LOOK-01', { mode });
    for (const theme of themes) {
      await wear(page, theme);
      for (const adapter of ADAPTERS) {
        const names = [...variants.map((variant) => `${variant} rest`), 'alone-md rest', 'pressed rest', 'external'];
        const { joined: inner, ...outer } = await rings(page, adapter, [...names.map((name) => [name, 'button, a'] as const), ['joined', 'button:nth-of-type(2)']]);
        for (const [name, { around, inside: _inside, ...ring }] of Object.entries(outer)) { expect(ring, `${theme} ${adapter} ${name}`).toEqual(outside); expect(around, `${theme} ${adapter} ${name}`).toBeGreaterThanOrEqual(3); }
        expect(inner, `${theme} ${adapter}`).toMatchObject(joined); expect(inner!.inside, `${theme} ${adapter}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
  for (const lang of languages) test(`LOOK-01 sizes, the busy ring and a label that wraps (${lang})`, async ({ page }) => {
    await openLook(page, 'LOOK-01', { lang, motion: true });
    const sizes = (adapter: Adapter) => section(page, adapter).evaluate((root) => Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-look]')].flatMap((holder) => {
      const button = holder.querySelector('button'); if (!button) return [];
      const own = button.getBoundingClientRect(), text = button.textContent!.trim() ? window.hwLook.line(button, 'first') : null;
      // From the start of the button to its text, in the direction of reading.
      return [[holder.dataset.look!, { height: own.height, width: own.width, start: text && (getComputedStyle(button).direction === 'rtl' ? own.right - text.right : text.left - own.left) }]];
    })));
    for (const [density, heights] of [['compact', { sm: 24, md: 32, lg: 40 }], ['comfortable', { sm: 32, md: 40, lg: 44 }]] as const) {
      await wear(page, 'dga', density);
      for (const adapter of ADAPTERS) {
        const all = await sizes(adapter);
        for (const [size, height] of Object.entries(heights)) for (const kind of ['icon', 'alone']) {
          const rest = all[`${kind}-${size} rest`]!, busy = all[`${kind}-${size} busy`]!, name = `${density} ${adapter} ${kind} ${size}`;
          expect([rest.height, busy.height], name).toEqual([height, height]); if (kind === 'alone') expect(rest.width, name).toBe(height);
          expect(Math.abs(busy.width - rest.width), name).toBeLessThanOrEqual(0.5); if (kind === 'icon') expect(Math.abs(busy.start! - rest.start!), name).toBeLessThanOrEqual(0.5);
        }
        for (const variant of variants) expect(Math.abs(all[`${variant} busy`]!.start! - all[`${variant} rest`]!.start!), `${density} ${adapter} ${variant}`).toBeLessThanOrEqual(0.5);
      }
    }
    for (const adapter of ADAPTERS) {
      for (const name of ['primary busy', 'icon-md busy', 'alone-md busy']) await expect(at(page, adapter, name, 'button'), `${adapter} ${name}`).toHaveAccessibleName(lang === 'en' ? 'Send request' : 'إرسال الطلب');
      // The ring is the icon, or follows the text.
      for (const [name, selector, pseudo] of [['icon-sm busy', '.hw-icon', undefined], ['icon-md busy', '.hw-icon', undefined], ['alone-md busy', '.hw-icon', undefined], ['primary busy', 'button', '::after']] as const) {
        const side = name.startsWith('icon-sm') ? '16px' : '20px';
        expect(await computed(at(page, adapter, name, selector), ['inline-size', 'block-size', 'border-inline-start-style', 'animation-name', 'mask-image'], pseudo), `${adapter} ${name}`).toEqual({ 'inline-size': side, 'block-size': side, 'border-inline-start-style': 'solid', 'animation-name': 'hw-spin', 'mask-image': 'none' });
      }
      const room = await at(page, adapter, 'wrapped', 'button').evaluate((element) => { const own = element.getBoundingClientRect(), first = window.hwLook.line(element, 'first'), last = window.hwLook.line(element, 'last'); return { above: first.top - own.top, below: own.bottom - last.bottom, wraps: last.top > first.top + 1 }; });
      expect(room.wraps, adapter).toBe(true); expect(room.above, adapter).toBeGreaterThanOrEqual(5); expect(room.below, adapter).toBeGreaterThanOrEqual(5);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const adapter of ADAPTERS) for (const [name, selector, pseudo] of [['icon-md busy', '.hw-icon', undefined], ['primary busy', 'button', '::after']] as const) expect(await computed(at(page, adapter, name, selector), ['animation-name', 'border-inline-start-style'], pseudo), `${adapter} ${name}`).toEqual({ 'animation-name': 'hw-pulse', 'border-inline-start-style': 'solid' });
  });
  for (const lang of languages) test(`LOOK-01 a joined group is a row with room and a column on a phone (${lang})`, async ({ page }) => {
    await openLook(page, 'LOOK-01', { lang });
    const parts = (adapter: Adapter) => section(page, adapter).locator('[data-look="joined"] button').evaluateAll((buttons) => buttons.map((button) => { const { left, right, top, bottom } = button.getBoundingClientRect(), style = getComputedStyle(button); return { left, right, top, bottom, corners: [style.borderStartStartRadius, style.borderStartEndRadius, style.borderEndEndRadius, style.borderEndStartRadius].map((radius) => Number.parseFloat(radius) > 0) }; }));
    for (const adapter of ADAPTERS) { const row = await parts(adapter); expect(new Set(row.map((part) => part.top)).size, adapter).toBe(1); expect(row.map((part) => part.corners), adapter).toEqual([[true, false, false, true], [false, false, false, false], [false, true, true, false]]); }
    await page.setViewportSize({ width: 320, height: 800 });
    for (const adapter of ADAPTERS) {
      const column = await parts(adapter); expect(new Set(column.map((part) => Math.round(part.left))).size, adapter).toBe(1); expect(new Set(column.map((part) => Math.round(part.right))).size, adapter).toBe(1);
      expect(column.map((part) => part.corners), adapter).toEqual([[true, true, false, false], [false, false, false, false], [false, false, true, true]]);
      for (const [index, part] of column.entries()) if (index) expect(Math.abs(part.top - column[index - 1]!.bottom + 1), adapter).toBeLessThanOrEqual(0.5);
    }
  });
  for (const lang of languages) test(`LOOK-01 the arrow of an external link stays with the last word, and an unavailable link gains no line (${lang})`, async ({ page }) => {
    await openLook(page, 'LOOK-01', { lang });
    for (const adapter of ADAPTERS) {
      for (const name of ['external', 'external-neutral']) {
        const alone = await at(page, adapter, name, 'a').evaluate((link) => {
          const column = link.closest<HTMLElement>('[data-fixture-column]')!, size = Number.parseFloat(getComputedStyle(link).fontSize), widths: number[] = [];
          for (let width = 90; width <= 330; width += 6) {
            column.style.inlineSize = `${width}px`;
            const all = [...link.getClientRects()].filter((part) => part.width), last = all.at(-1)!, line = all.filter((part) => Math.abs(part.top - last.top) < last.height / 2);
            if (Math.max(...line.map((part) => part.right)) - Math.min(...line.map((part) => part.left)) < size * 1.6) widths.push(width);
          }
          column.style.inlineSize = ''; return widths;
        });
        expect(alone, `${adapter} ${name}`).toEqual([]);
        expect((await computed(at(page, adapter, name, 'a'), ['mask-image'], '::after'))['mask-image'], `${adapter} ${name}`).toContain('url(');
      }
      expect((await computed(at(page, adapter, 'link-neutral-disabled', 'a'), ['text-decoration-line']))['text-decoration-line'], adapter).toBe('none');
      expect((await computed(at(page, adapter, 'link-disabled', 'a'), ['text-decoration-line']))['text-decoration-line'], adapter).toBe('underline');
    }
  });
});

test.describe('LOOK-02 fields', () => {
  /** The element that draws the box of each field. */
  const frame = '.hw-tag-input, .hw-multi-select, .hw-input, .hw-textarea, .hw-select';
  const single = ['text', 'filled', 'select', 'amount', 'date', 'password', 'search'];
  for (const mode of modes) test(`LOOK-02 read-only, unavailable and in error differ from the field at rest (${mode})`, async ({ page }) => {
    await openLook(page, 'LOOK-02', { mode });
    for (const theme of themes) {
      await wear(page, theme);
      const named = await tokens(page, 'on-disabled', 'border', 'border-strong', 'danger', 'surface-hover', 'text'), reference = await looks(page, 'vanilla', frame);
      for (const adapter of ADAPTERS) {
        const all = await looks(page, adapter, frame), addons = await looks(page, adapter, '.hw-input-addon');
        for (const [name, look] of Object.entries(all)) {
          const [control, state] = name.split(' ') as [string, string], where = `${theme} ${adapter} ${name}`;
          expect({ ...look, height: 0 }, `${where} against vanilla`).toEqual({ ...reference[name]!, height: 0 });
          if (state === 'disabled') { expect([look.text, look.edge], where).toEqual([control === 'multi' ? named.text : named['on-disabled'], named.border]); continue; }
          expect(ratio(look.text, look.fill), where).toBeGreaterThanOrEqual(4.5);
          if (state === 'error') { expect(look.edge, where).toBe(named.danger); expect(ratio(look.edge, look.around), where).toBeGreaterThanOrEqual(3); }
          // The frame of a multi-select marks the group: its rows and its filter show the state. A filled field has no edge.
          else if (control !== 'multi' && name !== 'filled rest') { expect(look.edge, where).toBe(named['border-strong']); expect(ratio(look.edge, look.around), where).toBeGreaterThanOrEqual(3); }
          if (state === 'read-only' && control !== 'multi') { expect(look.fill, where).toBe(named['surface-hover']); expect(look.cursor, where).not.toBe('pointer'); if (control !== 'filled') expect(look.fill, where).not.toBe(all[`${control} rest`]!.fill); }
        }
        for (const [name, addon] of Object.entries(addons)) expect(addon.edge, `${theme} ${adapter} ${name}`).toBe(all[name]!.edge);
      }
    }
  });
  for (const lang of languages) test(`LOOK-02 fields in one row have one height and one radius (${lang})`, async ({ page }) => {
    await openLook(page, 'LOOK-02', { lang });
    for (const theme of themes) for (const [density, height] of [['comfortable', 40], ['compact', 32]] as const) {
      await wear(page, theme, density);
      for (const adapter of ADAPTERS) {
        const all = await looks(page, adapter, frame), radius = all['text rest']!.radius;
        for (const [name, look] of Object.entries(all)) {
          const where = `${theme} ${density} ${adapter} ${name}`; expect(look.radius, where).toBe(radius);
          // WebKit draws the select of a theme without a chevron itself, with a least height of its own.
          if (single.includes(name.split(' ')[0]!) && !(theme === 'hawiyah' && name.startsWith('select'))) expect(look.height, where).toBe(height);
        }
      }
    }
  });
  for (const lang of languages) test(`LOOK-02 the legend of a multi-select is the first row inside its frame (${lang})`, async ({ page }) => {
    await openLook(page, 'LOOK-02', { lang });
    for (const theme of ['dga', 'hawiyah'] as const) {
      await wear(page, theme);
      for (const adapter of ADAPTERS) for (const state of ['rest', 'read-only', 'disabled', 'error']) {
        const rows = await at(page, adapter, `multi ${state}`, 'fieldset').evaluate((group) => {
          const frame = group.getBoundingClientRect(), rtl = getComputedStyle(group).direction === 'rtl';
          return [...group.children].map((row) => ({ row, box: row.getBoundingClientRect() })).filter(({ row, box: own }) => own.height && !row.matches('.hw-sr-only, input[type="hidden"], :empty:not(input)'))
            .map(({ row, box: own }) => ({ row: row.localName, start: Math.round(rtl ? frame.right - own.right : own.left - frame.left), top: own.top - frame.top, bottom: own.bottom - frame.top, held: own.bottom <= frame.bottom - 16 && own.right <= frame.right && own.left >= frame.left }));
        }), where = `${theme} ${adapter} ${state}`;
        expect(rows[0]!.row, where).toBe('legend'); expect(Math.round(rows[0]!.top), where).toBe(17); expect(rows[0]!.start, where).toBe(17);
        for (const [index, row] of rows.entries()) { expect(row.held, `${where} ${row.row}`).toBe(true); if (index) { const gap = row.top - rows[index - 1]!.bottom; expect(gap, `${where} ${row.row}`).toBeGreaterThanOrEqual(3); expect(gap, `${where} ${row.row}`).toBeLessThanOrEqual(20); } }
      }
    }
  });
  for (const mode of modes) test(`LOOK-02 a read-only field and the button in a field have the ring of the other controls (${mode})`, async ({ page }) => {
    await openLook(page, 'LOOK-02', { mode });
    const trailing = '.hw-date-picker-control button, .hw-password-control button, .hw-search-control button';
    for (const theme of themes) {
      await wear(page, theme); const reference = await looks(page, 'vanilla', trailing);
      for (const adapter of ADAPTERS) {
        expect(await looks(page, adapter, trailing), `${theme} ${adapter} against vanilla`).toEqual(reference);
        const found = await rings(page, adapter, [['text read-only', 'input'], ['filled read-only', 'input'], ['textarea read-only', 'textarea'], ['code read-only', 'input'], ['amount read-only', 'input'], ['tags rest', 'input:not([type="hidden"])', '.hw-tag-input'], ['date rest', '.hw-date-picker-control button'], ['password rest', '.hw-password-control button'], ['search rest', '.hw-search-control button']]);
        for (const [name, { around, inside, ...ring }] of Object.entries(found)) {
          const along = /^(?:date|password|search)/.test(name), inner = along || name.startsWith('amount');
          expect(ring, `${theme} ${adapter} ${name}`).toEqual(along ? { ...outside, offset: '-2px' } : inner ? joined : outside); expect(inner ? inside : around, `${theme} ${adapter} ${name}`).toBeGreaterThanOrEqual(3);
        }
        // The ring of a button in a field stays inside the frame of the field.
        for (const name of ['date', 'password', 'search']) expect(await at(page, adapter, `${name} rest`, `.hw-${name === 'date' ? 'date-picker' : name}-control button`).evaluate((button) => { const own = button.getBoundingClientRect(), field = button.parentElement!.querySelector('input')!.getBoundingClientRect(); return own.top >= field.top && own.bottom <= field.bottom && own.left >= field.left && own.right <= field.right; }), `${theme} ${adapter} ${name}`).toBe(true);
      }
    }
  });
});

test.describe('LOOK-03 choices and groups', () => {
  for (const mode of modes) test(`LOOK-03 a choice shows read-only, unavailable and an error in its own way (${mode})`, async ({ page }) => {
    await openLook(page, 'LOOK-03', { mode });
    for (const theme of themes) {
      await wear(page, theme);
      const named = await tokens(page, 'on-disabled', 'border', 'border-strong', 'danger', 'surface-hover', 'text'), reference = await looks(page, 'vanilla', '.hw-choice > input', '.hw-choice');
      for (const adapter of ADAPTERS) {
        const all = await looks(page, adapter, '.hw-choice > input', '.hw-choice'); expect(all, `${theme} ${adapter} against vanilla`).toEqual(reference);
        for (const control of ['checkbox-off', 'checkbox-on', 'switch-off', 'switch-on', 'radio-group', 'checkbox-group']) {
          const [rest, locked, off, wrong] = ['rest', 'read-only', 'disabled', 'error'].map((state) => all[`${control} ${state}`]!), where = `${theme} ${adapter} ${control}`;
          expect([rest!.text, locked!.text, off!.text, wrong!.text], where).toEqual([named.text, named.text, named['on-disabled'], named.text]);
          expect([locked!.edge, locked!.fill], where).toEqual([named['border-strong'], named['surface-hover']]); expect(ratio(locked!.edge, locked!.around), where).toBeGreaterThanOrEqual(3);
          // The platform draws the checkbox and the radio button of the hawiyah theme, except read-only.
          if (theme === 'hawiyah' && !control.startsWith('switch')) continue;
          expect(off!.edge, where).toBe(named.border); expect(wrong!.edge, where).toBe(named.danger);
          expect(Math.max(ratio(rest!.edge, rest!.around), ratio(rest!.fill, rest!.around)), where).toBeGreaterThanOrEqual(3);
          expect(new Set([rest, locked, off, wrong].map((look) => `${look!.edge} ${look!.fill}`)).size, where).toBe(4);
        }
        if (mode === 'dark' && theme === 'dga') expect(ratio(all['switch-off rest']!.fill, all['switch-off rest']!.around), adapter).toBeLessThanOrEqual(ratio(all['switch-on rest']!.fill, all['switch-on rest']!.around));
      }
    }
  });
  for (const lang of languages) test(`LOOK-03 a control stands beside the first line of a long label (${lang})`, async ({ page }) => {
    await openLook(page, 'LOOK-03', { lang });
    for (const theme of ['dga', 'hawiyah'] as const) for (const density of ['comfortable', 'compact']) {
      await wear(page, theme, density);
      for (const adapter of ADAPTERS) for (const [name, { apart, wraps }] of Object.entries(await section(page, adapter).evaluate((root) => Object.fromEntries(['checkbox-on', 'switch-on', 'radio-group', 'checkbox-group'].map((control) => {
        const label = root.querySelector(`[data-look="${control} rest"] .hw-choice`)!, input = label.querySelector('input')!.getBoundingClientRect(), first = window.hwLook.line(label, 'first'), last = window.hwLook.line(label, 'last');
        return [control, { apart: Math.abs((input.top + input.bottom) / 2 - (first.top + first.bottom) / 2), wraps: last.top > first.top + 1 }];
      }))))) { expect(wraps, `${theme} ${density} ${adapter} ${name}`).toBe(true); expect(apart, `${theme} ${density} ${adapter} ${name}`).toBeLessThanOrEqual(1.5); }
    }
  });
  for (const mode of modes) test(`LOOK-03 both variants of a toggle group show every state (${mode})`, async ({ page }) => {
    await openLook(page, 'LOOK-03', { mode });
    for (const theme of themes) {
      await wear(page, theme);
      const named = await tokens(page, 'on-disabled', 'danger', 'surface-hover', 'text');
      for (const adapter of ADAPTERS) for (const group of ['segments', 'segments-outline', 'several', 'several-outline']) {
        const where = `${theme} ${adapter} ${group}`, segments = (state: string) => section(page, adapter).locator(`[data-look="${group} ${state}"] fieldset > :is(label, button)`);
        for (const [index, segment] of (await segments('read-only').evaluateAll((all) => all.map((element) => window.hwLook.look(element)))).entries()) {
          const chosen = group.startsWith('several') ? index < 2 : index === 1;
          expect(ratio(segment.text, segment.fill), `${where} ${index}`).toBeGreaterThanOrEqual(4.5); expect(segment.cursor, where).toBe('default');
          if (chosen) expect([segment.text, segment.fill], `${where} ${index}`).toEqual([named.text, named['surface-hover']]);
        }
        for (const segment of await segments('disabled').evaluateAll((all) => all.map((element) => window.hwLook.look(element)))) expect(segment.text, where).toBe(named['on-disabled']);
        // The error is the frame of the group: on the segments, or on the box around them.
        const frames = await segments('error').evaluateAll((all) => all.map((element) => element.matches('[data-variant="outline"] > *') ? getComputedStyle(element) : getComputedStyle(element, '::after').content === 'none' ? getComputedStyle(element.parentElement!, '::before') : getComputedStyle(element, '::after')).map((style) => window.hwLook.flat(style.borderTopColor, 'white')));
        expect(new Set(frames), where).toEqual(new Set([named.danger]));
      }
    }
  });
  for (const lang of languages) test(`LOOK-03 the label of a toggle group stands above its segments, which share their edges (${lang})`, async ({ page }) => {
    await openLook(page, 'LOOK-03', { lang });
    const measure = (adapter: Adapter, name: string) => at(page, adapter, name, 'fieldset').evaluate((group) => {
      const rtl = getComputedStyle(group).direction === 'rtl', edge = (own: DOMRect) => rtl ? -own.right : own.left, end = (own: DOMRect) => rtl ? -own.left : own.right;
      const legend = group.querySelector('legend')!.getBoundingClientRect(), all = [...group.querySelectorAll(':scope > :is(label, button)')].map((segment) => segment.getBoundingClientRect()), drawn = getComputedStyle(group, '::before');
      const rows = [...new Set(all.map((segment) => Math.round(segment.top)))].map((top) => all.filter((segment) => Math.round(segment.top) === top));
      return { above: all[0]!.top - legend.bottom, box: drawn.content === 'none' ? null : Number.parseFloat(drawn.height), group: group.getBoundingClientRect().height, label: legend.height, starts: rows.map((row) => Math.round((edge(row[0]!) - edge(legend)) * 10) / 10), joints: rows.flatMap((row) => row.slice(1).map((segment, index) => Math.round((edge(segment) - end(row[index]!)) * 10) / 10)), heights: [...new Set(all.map((segment) => Math.round(segment.height * 10) / 10))] };
    });
    for (const theme of themes) for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 900 }); await wear(page, theme);
      for (const adapter of ADAPTERS) for (const group of ['segments', 'segments-outline', 'several', 'several-outline']) {
        const found = await measure(adapter, `${group} rest`), where = `${theme} ${width} ${adapter} ${group}`, boxed = theme === 'hawiyah' && !group.endsWith('outline');
        expect(found.above, where).toBeGreaterThanOrEqual(boxed ? 12 : 7); expect(found.above, where).toBeLessThanOrEqual(boxed ? 14 : 9);
        // The segments start where the label does. The box of the hawiyah theme has its own room around them.
        for (const start of found.starts) expect(Math.abs(start - (boxed ? 5 : 0)), where).toBeLessThanOrEqual(0.5);
        if (group.endsWith('outline')) for (const joint of found.joints) expect(joint, where).toBe(-1);
        expect(found.heights.length, where).toBe(1);
        if (boxed) expect(Math.abs(found.box! - (found.group - found.label - 8)), where).toBeLessThanOrEqual(1.5); else expect(found.box, where).toBeNull();
      }
    }
  });
  for (const lang of languages) test(`LOOK-03 a line stands between two segments, and none where a row begins (${lang})`, async ({ page }) => {
    await openLook(page, 'LOOK-03', { lang });
    const { border } = await tokens(page, 'border'), channels = (color: string) => color.match(/\d+/g)!.map(Number);
    const lined = async (segment: Locator) => (await paintedEdge(page, segment)).some((color) => channels(color).every((value, index) => Math.abs(value - channels(border!)[index]!) <= 3));
    for (const adapter of ADAPTERS) for (const name of ['segments rest', 'several rest']) {
      const group = at(page, adapter, name, 'fieldset'), segments = group.locator('> :is(label, button)'), third = segments.nth(2);
      // The chosen segment has no line beside it, so the first one is the only one chosen.
      await segments.nth(name.startsWith('several') ? 1 : 0).click(); await page.mouse.move(0, 0);
      expect(await lined(third), `${adapter} ${name} in a row`).toBe(true);
      await group.evaluate((node) => { node.closest<HTMLElement>('[data-look]')!.style.inlineSize = '11rem'; });
      const [second, below] = [await segments.nth(1).boundingBox(), await third.boundingBox()]; expect(below!.y, `${adapter} ${name}`).toBeGreaterThanOrEqual(second!.y + second!.height);
      expect(await lined(third), `${adapter} ${name} at the start of a row`).toBe(false);
      await group.locator('legend').evaluate((legend) => legend.classList.add('hw-sr-only'));
      expect(await lined(third), `${adapter} ${name} without a visible label`).toBe(false);
    }
  });
  for (const mode of modes) test(`LOOK-03 the ring of a choice lies outside, the ring of a segment inside its edge (${mode})`, async ({ page }) => {
    await openLook(page, 'LOOK-03', { mode });
    for (const theme of themes) {
      await wear(page, theme);
      for (const adapter of ADAPTERS) {
        const outer = await rings(page, adapter, ['checkbox-off', 'checkbox-on', 'switch-off', 'switch-on', 'slider', 'range'].map((name) => [`${name} rest`, 'input'] as const));
        for (const [name, { around, inside: _inside, ...ring }] of Object.entries(outer)) { expect(ring, `${theme} ${adapter} ${name}`).toEqual(outside); expect(around, `${theme} ${adapter} ${name}`).toBeGreaterThanOrEqual(3); }
        const inner = await rings(page, adapter, [['segments rest', 'input:checked', 'label'], ['segments-outline rest', 'input:checked', 'label'], ['segments read-only', 'input:checked', 'label'], ['several rest', 'button:last-of-type'], ['several-outline rest', 'button:last-of-type'], ['several-outline read-only', 'button:first-of-type']]);
        for (const [name, { inside, around: _around, ...ring }] of Object.entries(inner)) { expect(ring, `${theme} ${adapter} ${name}`).toEqual(joined); expect(inside, `${theme} ${adapter} ${name}`).toBeGreaterThanOrEqual(3); }
      }
    }
  });
});

for (const id of ['LOOK-01', 'LOOK-02', 'LOOK-03']) {
  for (const mode of modes) test(`${id} the text of every state is readable for axe (${mode})`, async ({ page }) => {
    await openCase(page, id, { mode });
    // WCAG leaves out what is unavailable. axe knows that of a control and its label, not of the tags in a field or of the unit
    // beside it. Whether it measures the unit at all depends on the width of the group, which follows the fonts of the machine.
    const { violations } = await new AxeBuilder({ page }).include('#fixture').exclude('[data-look="tags disabled"] li').exclude('[data-look="amount disabled"] .hw-input-addon').withRules(['color-contrast', 'target-size']).analyze();
    expect(violations.map((rule) => ({ rule: rule.id, nodes: rule.nodes.map((node) => `${node.target.join(' ')} ${node.failureSummary}`) }))).toEqual([]);
  });
  for (const lang of languages) test(`${id} fits 320 px in every theme and density (${lang})`, async ({ page }) => {
    await openLook(page, id, { lang, viewport: { width: 320, height: 800 } });
    for (const theme of themes) for (const density of ['comfortable', 'compact']) {
      await wear(page, theme, density);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${theme} ${density}`).toBeLessThanOrEqual(0);
    }
  });
}
