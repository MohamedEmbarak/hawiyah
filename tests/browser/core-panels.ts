// The helpers of core for everything that opens, moves or scrolls, in a real browser: layout, the top layer, the focus of a
// dialog, touch and scroll bars, which the unit tests cannot have. The pages hold authored markup, the published stylesheet and
// the built modules of core, all taken from the disk, so the cases need no adapter and run on whatever server the
// configuration starts: core-panels.spec.ts here, and the one of tests/host in the three engines.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

type Core = typeof import('../../packages/core/src/index.js') & typeof import('../../packages/core/src/internal.js');
declare global { interface Window { core: Core; log: string[]; undo: () => void; show(panel: string, anchor: string, options?: Partial<Parameters<Core['placePanel']>[2]>): () => void } }

const fileOf = (path: string) => fileURLToPath(new URL(path, import.meta.url)).replaceAll('\\', '/');
const address = (file: string) => `/@fs/${encodeURI(file)}`;
const dist = fileOf('../../packages/core/dist/');
const dates = createRequire(`${dist}index.js`).resolve('@internationalized/date').replaceAll('\\', '/').replace(/\.cjs$/, '.mjs');
/** What the helpers expect from the stylesheets of the components. */
const rules = `
  @media screen { html[data-hw-scroll-locked] { overflow: hidden; } html[data-hw-scroll-locked='gutter'] { scrollbar-gutter: stable; } }
  .hw-dialog[data-hw-covered][data-hw-covered]::backdrop, .hw-drawer[data-hw-covered][data-hw-covered]::backdrop { background: transparent; backdrop-filter: none; }
  .root { position: relative; display: inline-block; }
  .panel { position: absolute; inset-block-start: calc(100% + 8px); inset-inline-start: 0; box-sizing: border-box; inline-size: 200px; max-block-size: var(--hw-panel-available-block-size, none); overflow: auto; overscroll-behavior: contain; margin: 0; padding: 0; border: 1px solid; background: white; color: black; translate: var(--hw-panel-shift, 0px) 0; }
  .panel[data-side='top'] { inset-block: auto calc(100% + 8px); }
  .panel[data-side='start'] { inset-block-start: 0; inset-inline: auto calc(100% + 8px); translate: 0 var(--hw-panel-shift, 0px); }
  .panel[data-side='end'] { inset-block-start: 0; inset-inline-start: calc(100% + 8px); translate: 0 var(--hw-panel-shift, 0px); }
  .panel[popover] { position: fixed; inset: auto; left: var(--hw-panel-x); top: var(--hw-panel-y); }
  .panel[data-hw-anchor-hidden]:not(:focus-within) { visibility: hidden; }
  .panel[hidden] { display: none; }`;

const start = `import * as main from '${address(`${dist}index.js`)}'; import * as internal from '${address(`${dist}internal.js`)}';
  window.log = []; window.core = { ...main, ...internal };
  window.show = (panel, anchor, options) => { const element = document.querySelector(panel); element.hidden = false; const leave = internal.openInTopLayer(element); const stop = internal.placePanel(element, document.querySelector(anchor), { placement: 'bottom', align: 'start', ...options }); return () => { stop(); leave(); element.hidden = true; }; };`;

async function open(page: Page, body: string, { lang = 'en' }: { lang?: 'ar' | 'en' } = {}): Promise<void> {
  const html = `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fixture</title><link rel="stylesheet" href="${address(fileOf('../../packages/styles/dist/styles.css'))}"><style>${rules}</style><script type="importmap">${JSON.stringify({ imports: { '@internationalized/date': address(dates) } })}</script></head><body style="margin:0;padding:16px">${body}<script type="module">${start}</script></body></html>`;
  await page.route('**/@fs/**', route => route.fulfill({ path: decodeURIComponent(new URL(route.request().url()).pathname).slice('/@fs/'.length) }));
  await page.route('**/__core-panels.html', route => route.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('/__core-panels.html'); await page.waitForFunction(() => Boolean(window.core));
}
/** After the next two frames, when the helpers have answered a scroll or a change of size. */
const settle = (page: Page) => page.evaluate(() => new Promise<void>(resolve => { requestAnimationFrame(() => requestAnimationFrame(() => resolve())); }));
const box = (target: Locator) => target.evaluate(element => { const { left, top, right, bottom, width, height } = element.getBoundingClientRect(); return { left, top, right, bottom, width, height }; });
/** What the reader sees and touches in the middle of the lower part of an element. */
const onTop = (target: Locator) => target.evaluate(element => { const { left, bottom, width } = element.getBoundingClientRect(); const seen = document.elementFromPoint(left + width / 2, bottom - 6); return element === seen || element.contains(seen); });
/** What the page has noted since the last question. */
const log = (page: Page) => page.evaluate(() => window.log.splice(0));
/** The width that the page has beside its scroll bar. Some engines show one that takes space. */
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.clientWidth);
/** Waits for exactly these notes and forgets them. */
const logged = async (page: Page, ...expected: string[]) => { await expect.poll(() => page.evaluate(() => [...window.log])).toEqual(expected); await log(page); };

export function corePanelCases() {
  test.use({ viewport: { width: 800, height: 600 } });

  test.describe('a panel', () => {
    const long = '<div style="position:relative;height:1600px"><button id="trigger" style="position:absolute;top:500px;inset-inline-start:650px;width:100px;height:40px">Open</button></div><div id="panel" class="panel" hidden><div id="content" style="height:200px">Content</div></div>';
    for (const lang of ['en', 'ar'] as const) test(`[PANEL-30] flips, shifts and keeps its side (${lang})`, async ({ page }) => {
      await open(page, long, { lang }); const panel = page.locator('#panel'); const trigger = page.locator('#trigger');
      await page.evaluate(() => { window.scrollTo(0, 200); window.undo = window.show('#panel', '#trigger'); });
      let [at, anchor] = [await box(panel), await box(trigger)]; await expect(panel).toHaveAttribute('data-side', 'bottom'); expect(at.top).toBeCloseTo(anchor.bottom + 8, 1);
      // The start edges would line up, but the panel is wider than what is left there.
      if (lang === 'ar') expect(at.left).toBeCloseTo(8, 1); else expect(at.right).toBeCloseTo(await pageWidth(page) - 8, 1);
      await page.evaluate(() => window.scrollTo(0, 150)); await settle(page); [at, anchor] = [await box(panel), await box(trigger)]; await expect(panel).toHaveAttribute('data-side', 'top'); expect(at.bottom).toBeCloseTo(anchor.top - 8, 1);
      // A list that becomes shorter while the reader types stays on its side, and against its trigger.
      await page.locator('#content').evaluate(content => { content.style.height = '60px'; }); await settle(page); at = await box(panel); await expect(panel).toHaveAttribute('data-side', 'top'); expect(at.height).toBeCloseTo(62, 1); expect(at.bottom).toBeCloseTo(anchor.top - 8, 1);
      await page.locator('#content').evaluate(content => { content.style.height = '900px'; }); await settle(page); at = await box(panel); expect(at.top).toBeCloseTo(8, 1); expect(at.bottom).toBeCloseTo(anchor.top - 8, 1); await expect(panel).toHaveAttribute('data-side', 'top');
      // The reader scrolls in the panel, and the page after it: the position inside stays.
      await panel.evaluate(element => { element.scrollTop = 120; }); await page.evaluate(() => window.scrollBy(0, 10)); await settle(page); expect(await panel.evaluate(element => element.scrollTop)).toBe(120);
      await page.evaluate(() => window.undo()); expect(await panel.evaluate(element => element.getAttributeNames())).toEqual(['id', 'class', 'hidden']);
    });

    test('[PANEL-30] lines up on every side, in both directions of text', async ({ page }) => {
      for (const lang of ['en', 'ar'] as const) {
        await open(page, '<button id="trigger" style="position:fixed;left:350px;top:280px;width:100px;height:40px">Open</button><div id="panel" class="panel" style="inline-size:60px" hidden><div style="height:20px"></div></div>', { lang }); const rtl = lang === 'ar';
        const at = (placement: string, align: string) => page.evaluate(([placement, align]) => { const stop = window.show('#panel', '#trigger', { placement, align } as never); const { left, top, right, bottom } = document.querySelector('#panel')!.getBoundingClientRect(); const side = document.querySelector<HTMLElement>('#panel')!.dataset.side; stop(); return [side, left, top, right, bottom]; }, [placement, align] as const);
        const left = [350, 410]; const right = [390, 450]; const [start, end] = rtl ? [right, left] : [left, right]; const below = [328, 350]; const above = [250, 272]; const mix = (side: string, [x1, x2]: number[], [y1, y2]: number[]) => [side, x1, y1, x2, y2];
        expect(await at('bottom', 'start')).toEqual(mix('bottom', start!, below)); expect(await at('bottom', 'center')).toEqual(mix('bottom', [370, 430], below)); expect(await at('bottom', 'end')).toEqual(mix('bottom', end!, below)); expect(await at('top', 'end')).toEqual(mix('top', end!, above));
        const beside = rtl ? [458, 518] : [282, 342]; const after = rtl ? [282, 342] : [458, 518]; expect(await at('start', 'start')).toEqual(mix('start', beside, [280, 302])); expect(await at('start', 'end')).toEqual(mix('start', beside, [298, 320])); expect(await at('end', 'center')).toEqual(mix('end', after, [289, 311]));
      }
    });

    test('[PANEL-31] points at the middle of its trigger, and is as wide as the trigger when the stylesheet asks for it', async ({ page }) => {
      for (const lang of ['en', 'ar'] as const) {
        await open(page, '<style>.panel::before { content: ""; position: absolute; inset-inline-start: var(--hw-panel-beak-offset); inline-size: 0; block-size: 4px; } #list { inline-size: var(--hw-panel-anchor-inline-size); }</style><button id="trigger" style="position:fixed;inset-inline-end:20px;top:100px;width:90.5px;height:40px">Open</button><div id="panel" class="panel" style="overflow:visible" hidden><div style="height:60px"></div></div><div id="list" class="panel" hidden><div style="height:60px"></div></div>', { lang });
        // No size of the panel itself: the marker of its ::before is measured with a copy that has the same style.
        const middle = await page.evaluate(() => { window.show('#panel', '#trigger'); const panel = document.querySelector<HTMLElement>('#panel')!; const mark = document.createElement('i'); mark.style.cssText = 'position:absolute;inset-inline-start:var(--hw-panel-beak-offset);inline-size:0;block-size:4px'; panel.append(mark); return mark.getBoundingClientRect().left; });
        const anchor = await box(page.locator('#trigger')); expect(middle).toBeCloseTo((anchor.left + anchor.right) / 2, 0); await page.evaluate(() => { window.show('#list', '#trigger'); }); expect((await box(page.locator('#list'))).width).toBeCloseTo(90.5, 1);
      }
    });

    test('[PANEL-32] is not cut off by a container that scrolls, follows its trigger there and hides with it', async ({ page }) => {
      await open(page, '<div id="box" style="overflow:auto;height:200px;width:300px;border:1px solid"><div style="height:900px;padding-top:120px"><button id="trigger">Open</button><div id="panel" class="panel" hidden><button>Inside</button><div style="height:150px"></div></div></div></div>'); const panel = page.locator('#panel'); const trigger = page.locator('#trigger');
      await page.evaluate(() => { window.undo = window.show('#panel', '#trigger'); }); expect((await box(panel)).bottom).toBeGreaterThan((await box(page.locator('#box'))).bottom + 50); expect(await onTop(panel)).toBe(true);
      await page.locator('#box').evaluate(element => { element.scrollTop = 60; }); await settle(page); expect((await box(panel)).top).toBeCloseTo((await box(trigger)).bottom + 8, 1); await expect(panel).toBeVisible();
      await page.locator('#box').evaluate(element => { element.scrollTop = 500; }); await expect(panel).toHaveAttribute('data-hw-anchor-hidden', ''); await expect(panel).toBeHidden(); await page.locator('#box').evaluate(element => { element.scrollTop = 60; }); await expect(panel).toBeVisible();
      // A panel that holds the focus stays, so that nobody loses the place while reading.
      await panel.getByRole('button').focus(); await page.locator('#box').evaluate(element => { element.scrollTop = 500; }); await expect(panel).toHaveAttribute('data-hw-anchor-hidden', ''); await expect(panel).toBeVisible();
    });

    test('[PANEL-32] follows its trigger when something appears above it', async ({ page }) => {
      await open(page, '<div id="notice" hidden style="height:70px">Notice</div><p><button id="trigger">Open</button></p><div id="panel" class="panel" hidden>Content</div>'); await page.evaluate(() => { window.show('#panel', '#trigger'); document.querySelector<HTMLElement>('#notice')!.hidden = false; }); await settle(page);
      expect((await box(page.locator('#panel'))).top).toBeCloseTo((await box(page.locator('#trigger'))).bottom + 8, 1);
    });

    test('[PANEL-33] stands in front of a modal dialog that it opened in, and behind one that opened after it', async ({ page }) => {
      await open(page, '<button id="outside" style="margin-inline-start:250px">Outside</button><div id="under" class="panel" hidden><div style="height:80px">Under</div></div><p style="position:relative;z-index:99999;background:gold">Page</p><dialog id="dialog" style="overflow:hidden;width:300px;height:90px;padding:0"><button id="trigger">Open</button><div id="panel" class="panel" hidden><div style="height:140px">Panel</div></div></dialog>');
      await page.evaluate(() => { window.show('#under', '#outside'); }); expect(await onTop(page.locator('#under'))).toBe(true); await page.evaluate(() => { document.querySelector<HTMLDialogElement>('#dialog')!.showModal(); }); expect(await onTop(page.locator('#under'))).toBe(false);
      await page.evaluate(() => { window.undo = window.show('#panel', '#trigger'); }); expect((await box(page.locator('#panel'))).bottom).toBeGreaterThan((await box(page.locator('#dialog'))).bottom); expect(await onTop(page.locator('#panel'))).toBe(true); await page.evaluate(() => window.undo()); expect(await page.locator('#panel').getAttribute('popover')).toBeNull();
    });

    for (const around of ['panel', 'dialog'] as const) test(`[PANEL-33] stands in front of the ${around} around it also when both open at once, from the inside out`, async ({ page }) => {
      const inner = '<button id="trigger">Open</button><div id="panel" class="panel" hidden><button id="entry">Entry</button><div style="height:80px">Panel</div></div>';
      await open(page, around === 'dialog' ? `<dialog id="around" style="width:400px;height:300px">${inner}</dialog>` : `<button id="outside">Outside</button><div id="around" class="panel" style="inline-size:400px" hidden><div style="height:300px">${inner}</div></div>`);
      // A framework changes the page first, then the effects run, those of a child before those of its parent. So the focus is in
      // the panel already when the panel around it opens. A dialog holds no focus before it opens: there the entry is its target.
      const focus = await page.evaluate(around => {
        document.querySelector<HTMLElement>('#around')!.hidden = false;
        const close = (name: string, end: () => void) => { const stop = window.core.watchCloseRequest(document.querySelector(name)!, () => { window.log.push(name); stop(); end(); }); }; close('#panel', window.show('#panel', '#trigger')); document.querySelector<HTMLElement>('#entry')!.focus();
        if (around === 'dialog') { const dialog = document.querySelector<HTMLDialogElement>('#around')!; window.core.openWithFocus(dialog, document.querySelector<HTMLElement>('#entry')); window.core.lockPageScroll(dialog); } else close('#around', window.show('#around', '#outside')); return document.activeElement!.id;
      }, around);
      await settle(page); expect(focus).toBe('entry'); await expect(page.locator('#entry')).toBeFocused(); expect(await onTop(page.locator('#panel'))).toBe(true); expect((await box(page.locator('#panel'))).top).toBeCloseTo((await box(page.locator('#trigger'))).bottom + 8, 1);
      await page.keyboard.press('Escape'); expect((await log(page))[0]).toBe('#panel'); await expect(page.locator('#panel')).toBeHidden();
    });

    test('[PANEL-33] a dialog stays in front of the panel around it that opens after it, or once more while the reader is in the dialog', async ({ page, browserName }) => {
      await open(page, '<button id="trigger">Open</button><div id="around" class="panel" style="inline-size:420px;background:gold" hidden><p style="height:400px">Around</p><dialog id="dialog" aria-labelledby="title" style="width:300px;height:160px;overflow:auto;background:white"><h2 id="title">Title</h2><div style="height:400px"></div><input id="field" value="abcdef" style="width:80px"><div style="height:400px"></div></dialog></div>'); const field = page.locator('#field');
      /** What is painted in the dialog where the panel lies too. A press, and so elementFromPoint, passes over what is inert. */
      const painted = async () => { await settle(page); return (await page.screenshot({ clip: { x: 400, y: 340, width: 4, height: 4 } })).toString('base64'); };
      const [panel, dialog] = [() => { window.undo = window.show('#around', '#trigger'); }, () => { document.querySelector<HTMLElement>('#around')!.hidden = false; const dialog = document.querySelector<HTMLDialogElement>('#dialog')!; dialog.onclose = () => window.log.push(`close ${dialog.open}`); window.core.openWithFocus(dialog, 'title'); }];
      await page.evaluate(panel); const covered = await painted(); await page.evaluate(dialog); const { left, top, right, bottom } = await box(page.locator('#dialog')); expect(left < 390 && right > 410 && top < 330 && bottom > 350).toBe(true); const inFront = await painted(); expect(inFront).not.toBe(covered); await page.evaluate(() => { document.querySelector<HTMLDialogElement>('#dialog')!.close(); window.undo(); }); await logged(page, 'close false');
      await page.evaluate(dialog); await page.evaluate(panel); expect(await painted()).toBe(inFront); await expect(page.locator('#title')).toBeFocused();
      await field.focus(); await page.locator('#dialog').evaluate(dialog => { dialog.scrollTop += 25; }); const { top: before } = await box(field); await field.evaluate(field => { (field as HTMLInputElement).setSelectionRange(2, 4); window.undo(); window.undo = window.show('#around', '#trigger', { align: 'end' }); }); expect(await painted()).toBe(inFront);
      // Whether a dialog remembers how far it was scrolled while it is closed is up to the browser; Firefox has not been asked.
      expect(await onTop(field)).toBe(true); if (browserName !== 'firefox') expect((await box(field)).top).toBeCloseTo(before, 0); await page.keyboard.type('X'); await expect(field).toHaveValue('abXef'); expect(await log(page)).toEqual([]);
    });

    test('[PANEL-34] without the top layer it is moved beside its trigger, and the page gains no space to scroll', async ({ page }) => {
      for (const lang of ['en', 'ar'] as const) {
        await open(page, '<p style="text-align:end;white-space:nowrap">A line of text <span class="root"><button id="trigger" style="width:60px">Open</button><span id="panel" class="panel" style="inline-size:300px" hidden>Content</span></span></p>', { lang }); const width = await page.evaluate(() => document.documentElement.scrollWidth);
        await page.evaluate(() => { const panel = document.querySelector<HTMLElement>('#panel')!; panel.hidden = false; window.undo = window.core.placePanel(panel, document.querySelector('#trigger')!, { placement: 'bottom', align: 'start' }); }); const panel = page.locator('#panel'); const at = await box(panel);
        if (lang === 'ar') expect(at.left).toBeCloseTo(8, 1); else expect(at.right).toBeCloseTo(await pageWidth(page) - 8, 1); expect(at.top).toBeCloseTo((await box(page.locator('#trigger'))).bottom + 8, 0); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width); expect(await panel.evaluate(element => element.style.position)).toBe('');
        await page.evaluate(() => window.undo()); expect(await panel.getAttribute('style')).toBe('inline-size: 300px;');
      }
      await open(page, '<div style="height:520px"></div><span class="root" style="margin-inline-start:300px"><button id="trigger" style="width:60px">Open</button><span id="panel" class="panel" hidden><span style="display:block;height:150px">Content</span></span></span>');
      await page.evaluate(() => { const panel = document.querySelector<HTMLElement>('#panel')!; panel.hidden = false; window.core.placePanel(panel, document.querySelector('#trigger')!, { placement: 'end', align: 'start' }); }); await expect(page.locator('#panel')).toHaveAttribute('data-side', 'end'); const beside = await box(page.locator('#panel')); expect(beside.bottom).toBeCloseTo(592, 1); expect(beside.left).toBeCloseTo((await box(page.locator('#trigger'))).right + 8, 1);
    });

    test('[PANEL-34] without the top layer it has its place in the task that opens it, and keeps it while the page scrolls', async ({ page }) => {
      await open(page, '<style>.panel[popover]:not([data-side]) { position: absolute; }</style><div style="height:300px"></div><span class="root" style="margin-inline-start:300px"><button id="trigger" style="width:60px">Open</button><span id="panel" class="panel" hidden><span style="display:block;height:60px">Content</span></span></span><div style="height:900px"></div>');
      /** From the trigger to the panel. It is asked in the same task, before a later measurement can put a wrong place right. */
      const gap = (layer: boolean) => page.evaluate(layer => { const panel = document.querySelector<HTMLElement>('#panel')!; const trigger = document.querySelector('#trigger')!; panel.hidden = false; const leave = layer ? window.core.openInTopLayer(panel) : () => {}; const stop = window.core.placePanel(panel, trigger, { placement: 'bottom', align: 'start' }); window.undo = () => { stop(); leave(); panel.hidden = true; }; return panel.getBoundingClientRect().top - trigger.getBoundingClientRect().bottom; }, layer);
      expect(await gap(false)).toBeCloseTo(8, 0);
      for (const step of [37, 60]) { await page.evaluate(step => window.scrollBy(0, step), step); await settle(page); expect((await box(page.locator('#panel'))).top - (await box(page.locator('#trigger'))).bottom).toBeCloseTo(8, 0); }
      // A stylesheet that takes the panel out of its line only for a side is asked when the side is there.
      await page.evaluate(() => window.undo()); await settle(page); expect(await gap(true)).toBeCloseTo(8, 0);
    });

    test('[PANEL-35] says once whether it has room', async ({ page }) => {
      await open(page, long); expect(await page.evaluate(async () => { const said: boolean[] = []; window.scrollTo(0, 200); document.querySelector<HTMLElement>('#content')!.style.height = '900px'; const stop = window.show('#panel', '#trigger', { onPlace: fits => said.push(fits) }); const before = said.length; await Promise.resolve(); stop(); return [before, said]; })).toEqual([0, [false]]);
    });
  });

  test.describe('closing', () => {
    const two = '<input id="field"><p id="text">Some text on the page</p><button id="other" style="position:fixed;right:20px;bottom:20px">Other</button><button id="trigger">Open</button><div id="first" class="panel" hidden><p>First panel with a text</p><input id="inside"></div><div id="second" class="panel" hidden>Second</div>';
    test('[PANEL-36] Escape closes the panel that opened last, wherever the focus is', async ({ page }) => {
      await open(page, two); await page.evaluate(() => { for (const name of ['first', 'second']) { const hide = window.show(`#${name}`, '#trigger'); const stop = window.core.watchCloseRequest(document.querySelector(`#${name}`)!, () => { window.log.push(name); stop(); hide(); }); } let used = false; document.querySelector('#inside')!.addEventListener('keydown', event => { if (!used) { used = true; window.log.push('used'); event.preventDefault(); } }); });
      await page.locator('#field').focus(); await page.keyboard.press('Escape'); await logged(page, 'second'); await page.locator('#inside').focus(); await page.keyboard.press('Escape'); expect(await page.evaluate(() => window.log)).toEqual(['used']); await page.keyboard.press('Escape'); await logged(page, 'used', 'first'); await page.keyboard.press('Escape'); expect(await log(page)).toEqual([]);
    });

    test('[PANEL-36] Escape closes a panel in a dialog before the dialog, and a dialog before the panel behind it', async ({ page }) => {
      await open(page, `${two}<dialog id="dialog"><input id="search" type="search" value="abc"><button id="in-dialog">Open</button><div id="third" class="panel" hidden>Third</div></dialog>`);
      await page.evaluate(() => { const watch = (name: string, anchor: string) => { const hide = window.show(`#${name}`, anchor); const stop = window.core.watchCloseRequest(document.querySelector(`#${name}`)!, () => { window.log.push(name); stop(); hide(); }); }; watch('first', '#trigger'); const dialog = document.querySelector<HTMLDialogElement>('#dialog')!; dialog.addEventListener('close', () => window.log.push('dialog')); for (const type of ['cancel', 'close']) dialog.addEventListener(type, event => { if (type === 'cancel') window.log.push('cancel'); event.stopPropagation(); }); window.core.openWithFocus(dialog, document.querySelector<HTMLElement>('#search')); const release = window.core.lockPageScroll(dialog); dialog.addEventListener('close', release); watch('third', '#in-dialog'); });
      await page.keyboard.press('Escape'); await logged(page, 'third'); expect(await page.locator('#dialog').evaluate(dialog => (dialog as HTMLDialogElement).open)).toBe(true); await expect(page.locator('#search')).toHaveValue('abc');
      await page.locator('#in-dialog').focus(); await page.keyboard.press('Escape'); await logged(page, 'cancel', 'dialog'); await page.keyboard.press('Escape'); await logged(page, 'first');
    });

    test('[PANEL-36] Escape closes a panel first in a dialog that the application has opened above one of the library', async ({ page }) => {
      await open(page, '<dialog id="application"><button id="trigger">Open</button><div id="panel" class="panel" hidden><button id="entry">Entry</button></div></dialog><dialog id="library"><button>Close</button></dialog>');
      // Without a gesture, as for a tooltip and in a browser that has no CloseWatcher: only the order of the dialogs decides.
      await page.evaluate(() => { const [application, library] = ['#application', '#library'].map(name => document.querySelector<HTMLDialogElement>(name)!); application!.addEventListener('close', () => window.log.push('application')); library!.showModal(); window.core.lockPageScroll(library!); application!.showModal(); window.core.announce('Saved'); const hide = window.show('#panel', '#trigger'); const stop = window.core.watchCloseRequest(document.querySelector('#panel')!, () => { window.log.push('panel'); stop(); hide(); }, { gesture: false }); });
      await expect(page.locator('[data-hw-announcer][role="status"]')).toHaveText('Saved'); expect(await page.locator('[data-hw-announcer][role="status"]').evaluate(element => element.parentElement!.id)).toBe('application');
      await page.locator('#entry').focus(); await page.keyboard.press('Escape'); await logged(page, 'panel'); expect(await page.locator('#application').evaluate(dialog => (dialog as HTMLDialogElement).open)).toBe(true); await page.keyboard.press('Escape'); await logged(page, 'application');
    });

    test('[PANEL-37] a press that starts in the panel and ends outside does not close it, and a press outside works where it lands', async ({ page }) => {
      await open(page, two); await page.evaluate(() => { const panel = document.querySelector('#first')!; window.show('#first', '#trigger'); window.core.observeOutsidePress(document, target => panel.contains(target), event => { window.log.push(`outside ${event.button}`); }); document.querySelector('#other')!.addEventListener('click', () => window.log.push('clicked')); });
      const text = await box(page.locator('#first p')); await page.mouse.move(text.left + 4, text.top + 8); await page.mouse.down(); await page.mouse.move(500, 400, { steps: 5 }); await page.mouse.up(); expect(await log(page)).toEqual([]); expect(await page.evaluate(() => getSelection()!.isCollapsed), 'the press has selected text').toBe(false);
      await page.mouse.move(500, 400); await page.mouse.down(); await page.mouse.move(text.left + 4, text.top + 8, { steps: 3 }); await page.mouse.up(); expect(await log(page)).toEqual([]); await page.locator('#other').click(); await logged(page, 'outside 0', 'clicked'); await page.locator('#text').click({ button: 'right' }); await logged(page, 'outside 2');
    });
  });

  test.describe('modals', () => {
    const dialogs = '<button id="opener">Open</button><div style="height:3000px"><div id="centre" style="width:200px;margin:0 auto">Centre</div></div><dialog id="lower" class="hw-dialog" aria-labelledby="lower-title"><button>Close</button><h2 id="lower-title">Lower</h2><input></dialog><dialog id="upper" class="hw-dialog" data-variant="notification"><button>Close</button></dialog><dialog id="drawer" class="hw-drawer"><button>Close</button></dialog>';
    const backdrop = (page: Page, id: string) => page.locator(id).evaluate(dialog => getComputedStyle(dialog, '::backdrop').backgroundColor);
    const lock = (page: Page, id: string) => page.evaluate(id => { const dialog = document.querySelector<HTMLDialogElement>(id)!; dialog.showModal(); const release = window.core.lockPageScroll(dialog); dialog.addEventListener('close', release, { once: true }); }, id);
    const close = (page: Page, id: string) => page.locator(id).evaluate(dialog => new Promise<void>(resolve => { dialog.addEventListener('close', () => resolve(), { once: true }); (dialog as HTMLDialogElement).close(); }));

    test('[MODAL-10] the page stays where it is while one of two modals is open, and only one of them darkens it', async ({ page }) => {
      await open(page, dialogs); const root = page.locator('html'); const value = await pageWidth(page) < 800 ? 'gutter' : ''; await page.evaluate(() => window.scrollTo(0, 400)); const before = await box(page.locator('#centre')); const clear = 'rgba(0, 0, 0, 0)';
      await lock(page, '#lower'); await expect(root).toHaveAttribute('data-hw-scroll-locked', value); const colour = await backdrop(page, '#lower'); expect(colour).not.toBe(clear); await lock(page, '#upper'); expect(await backdrop(page, '#lower')).toBe(clear); expect(await backdrop(page, '#upper')).not.toBe(clear);
      await page.mouse.move(20, 300); await page.mouse.wheel(0, 500); await page.waitForTimeout(150); expect(await page.evaluate(() => scrollY)).toBe(400); expect(await box(page.locator('#centre'))).toEqual(before);
      // The rule also wins over the backdrop of the notification variant, and in a drawer.
      await lock(page, '#drawer'); expect(await backdrop(page, '#upper')).toBe(clear); expect(await backdrop(page, '#drawer')).not.toBe(clear); await close(page, '#drawer'); await close(page, '#upper'); expect(await backdrop(page, '#lower')).toBe(colour); await expect(root).toHaveAttribute('data-hw-scroll-locked', value);
      await close(page, '#lower'); expect(await root.getAttribute('data-hw-scroll-locked')).toBeNull(); expect(await page.evaluate(() => [scrollY, document.documentElement.getAttribute('style'), document.body.style.overflow])).toEqual([400, null, '']); await page.mouse.wheel(0, 100); await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(400);
    });

    test('[MODAL-10] nothing moves sideways when the scroll bar of the page takes space', async ({ playwright, launchOptions, baseURL, browserName }) => {
      // Playwright hides every scroll bar of Chromium, so this test needs a browser of its own, which takes time to start and to end.
      test.skip(browserName !== 'chromium', 'only Chromium takes the option that shows its scroll bars again'); test.slow();
      const browser = await playwright.chromium.launch({ ...launchOptions, ignoreDefaultArgs: ['--hide-scrollbars'] });
      try {
        const page = await browser.newPage({ viewport: { width: 800, height: 600 }, baseURL }); await open(page, dialogs); expect(await page.evaluate(() => innerWidth - document.documentElement.clientWidth), 'the scroll bar takes space').toBeGreaterThan(8);
        await page.evaluate(() => window.scrollTo(0, 400)); const before = await box(page.locator('#centre')); await lock(page, '#lower'); await expect(page.locator('html')).toHaveAttribute('data-hw-scroll-locked', 'gutter'); expect(await box(page.locator('#centre'))).toEqual(before); await lock(page, '#upper'); expect(await box(page.locator('#centre'))).toEqual(before);
        await page.mouse.move(20, 300); await page.mouse.wheel(0, 500); await page.waitForTimeout(150); expect(await page.evaluate(() => scrollY)).toBe(400); await close(page, '#upper'); await close(page, '#lower'); expect(await box(page.locator('#centre'))).toEqual(before);
      } finally { await browser.close(); }
    });

    test('[MODAL-11] a dialog opens with the focus on its title, without a stop at the close button', async ({ page }) => {
      await open(page, dialogs); const lower = page.locator('#lower'); await page.evaluate(() => { document.addEventListener('focusin', event => window.log.push((event.target as Element).localName)); });
      /** Opens the dialog with a button, which has the focus before and gets it back, and says where the focus goes. */
      const opens = async (target: 'title' | 'field' | undefined, ...expected: string[]) => { await page.locator('#opener').focus(); await log(page); await page.evaluate(target => { window.core.openWithFocus(document.querySelector<HTMLDialogElement>('#lower')!, target === 'field' ? () => document.querySelector<HTMLElement>('#lower input') : target); }, target); await logged(page, ...expected); };
      await opens('title', 'h2'); await expect(lower.locator('h2')).toBeFocused(); await page.keyboard.press('Tab'); await expect(lower.locator('input')).toBeFocused(); expect(await lower.locator('h2').getAttribute('tabindex')).toBeNull(); await close(page, '#lower');
      await opens('field', 'input'); await close(page, '#lower'); await opens(undefined, 'button');
    });

    test('[MODAL-12] what is announced stands in the modal in front, also in one that the application opened itself', async ({ page }) => {
      await open(page, dialogs); const status = page.locator('[data-hw-announcer][role="status"]'); const parent = () => status.evaluate(element => element.parentElement!.id || element.parentElement!.localName); await page.evaluate(() => window.core.announce('Saved')); await expect(status).toHaveText('Saved'); expect(await parent()).toBe('body'); expect(await box(status)).toMatchObject({ width: 1, height: 1 });
      // A text that is younger than 150 ms when the regions move is said again with the next one, because nobody can have heard it.
      await page.waitForTimeout(200);
      await page.locator('#lower').evaluate(dialog => { (dialog as HTMLDialogElement).showModal(); window.core.announce('Added'); }); expect(await parent()).toBe('lower'); await expect(status).toHaveText('Added'); await lock(page, '#upper'); expect(await parent()).toBe('upper'); await close(page, '#upper'); expect(await parent()).toBe('lower'); await close(page, '#lower'); expect(await parent()).toBe('body');
    });

    test('[MODAL-14] a dialog stands in front of the one around it also when both open at once, and closes first', async ({ page }) => {
      await open(page, '<button id="opener">Open</button><dialog id="outer" class="hw-dialog"><button>Close</button><p style="height:300px">Outer</p><dialog id="inner" class="hw-dialog" aria-labelledby="title" style="width:200px"><button>Close</button><h2 id="title">Inner</h2></dialog></dialog>'); await page.locator('#opener').focus();
      // As the effects of a framework do it, from the inside out.
      await page.evaluate(() => { for (const name of ['inner', 'outer']) { const dialog = document.querySelector<HTMLDialogElement>(`#${name}`)!; window.core.openWithFocus(dialog, name === 'inner' ? 'title' : undefined); const release = window.core.lockPageScroll(dialog); dialog.addEventListener('close', () => { window.log.push(`${name} ${dialog.open}`); release(); }); } window.core.announce('Saved'); });
      await settle(page); expect(await onTop(page.locator('#inner'))).toBe(true); await expect(page.locator('#title')).toBeFocused(); expect([await backdrop(page, '#outer'), await backdrop(page, '#inner') === 'rgba(0, 0, 0, 0)']).toEqual(['rgba(0, 0, 0, 0)', false]); expect(await page.locator('[data-hw-announcer][role="status"]').evaluate(element => element.parentElement!.id)).toBe('inner');
      await page.keyboard.press('Escape'); await logged(page, 'inner false'); expect(await page.evaluate(() => document.querySelector('#outer')!.contains(document.activeElement))).toBe(true); await page.keyboard.press('Escape'); await logged(page, 'outer false'); await expect(page.locator('#opener')).toBeFocused();
    });

    test('[MODAL-13] the keyboard reaches and scrolls the body of a dialog that holds only text', async ({ page }) => {
      await open(page, '<dialog id="dialog" class="hw-dialog"><h2 id="title">Terms</h2><div id="body" style="height:150px;overflow:auto"><p style="height:900px">Text</p></div><button>Close</button></dialog>'); const body = page.locator('#body');
      await page.evaluate(() => { const dialog = document.querySelector<HTMLDialogElement>('#dialog')!; dialog.showModal(); window.undo = window.core.observeScrollableBody(document.querySelector('#body')!, 'title'); dialog.querySelector('button')!.focus(); }); await expect(page.getByRole('group', { name: 'Terms' })).toHaveCount(1); await page.keyboard.press('Shift+Tab'); await expect(body).toBeFocused();
      await page.keyboard.press('PageDown'); await expect(page.locator('#dialog')).toHaveAttribute('data-hw-body-scrolled', ''); await page.keyboard.press('Home'); await expect(page.locator('#dialog')).not.toHaveAttribute('data-hw-body-scrolled');
      // It stays a stop while it has the focus, and goes when a button inside takes over.
      await body.evaluate(element => { element.firstElementChild!.innerHTML = '<button>Inside</button>'; }); await settle(page); await expect(body).toBeFocused(); await page.keyboard.press('Tab'); await expect(page.getByRole('button', { name: 'Inside' })).toBeFocused(); await expect(body).not.toHaveAttribute('tabindex'); await page.evaluate(() => window.undo()); expect(await body.evaluate(element => element.getAttributeNames())).toEqual(['id', 'style']);
    });
  });

  test.describe('touch', () => {
    test.use({ hasTouch: true }); test.skip(({ browserName }) => browserName !== 'chromium', 'only Chromium lets a test move a finger or a pen');
    /** A finger, as the browser gets it from the screen: it decides itself between scrolling, a tap and pointer events. */
    async function finger(page: Page) {
      const session = await page.context().newCDPSession(page); const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: Array<{ x: number; y: number; id?: number }>) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
      const move = async (from: { x: number; y: number }, to: { x: number; y: number }, steps: number, pause: number) => { for (let step = 1; step <= steps; step += 1) { await send('touchMove', { x: from.x + (to.x - from.x) * step / steps, y: from.y + (to.y - from.y) * step / steps }); await page.waitForTimeout(pause); } };
      return { send, move, swipe: async (from: { x: number; y: number }, to: { x: number; y: number }, { steps = 8, pause = 16, rest = 0 } = {}) => { await send('touchStart', from); await move(from, to, steps, pause); if (rest) await page.waitForTimeout(rest); await send('touchEnd'); } };
    }

    for (const lang of ['en', 'ar'] as const) test(`[SWIPE-20] turns the page under a finger and leaves the page to scroll (${lang})`, async ({ page }) => {
      await open(page, '<div id="viewport" style="touch-action:pan-y pinch-zoom;width:400px;height:200px;background:#eee"><a id="link" href="#opened" style="display:block;height:200px">Slide</a></div><div style="height:2000px"></div>', { lang });
      await page.evaluate(() => { let index = 1; window.core.createSwipe(document.querySelector('#viewport')!, { getIndex: () => index, getCount: () => 3, canMove: direction => index + direction >= 0 && index + direction < 3, onMove: px => { (window as unknown as { px: number }).px = px; }, onEnd: direction => { index += direction; window.log.push(String(direction)); } }); document.querySelector('#link')!.addEventListener('click', () => window.log.push('click')); });
      const { swipe } = await finger(page); const start = (await box(page.locator('#viewport'))).left + 300; await swipe({ x: start, y: 100 }, { x: start - 150, y: 104 }); await logged(page, lang === 'ar' ? '-1' : '1'); expect(await page.evaluate(() => (window as unknown as { px: number }).px)).toBeCloseTo(-150, 0);
      // At the end of the row the page follows a third of the way and comes back.
      await swipe({ x: start, y: 100 }, { x: start - 150, y: 100 }); await logged(page, '0'); expect(await page.evaluate(() => (window as unknown as { px: number }).px)).toBeCloseTo(-50, 0); await swipe({ x: start - 40, y: 100 }, { x: start, y: 100 }, { steps: 8, pause: 40, rest: 200 }); await logged(page, '0'); expect(page.url()).not.toContain('#opened');
      // Up and down belongs to the browser: the page scrolls and nothing turns. The finger rests before it leaves, because a tap on a page that still moves only stops it.
      await swipe({ x: start, y: 180 }, { x: start - 10, y: 40 }, { rest: 200 }); await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50); expect(await log(page)).toEqual([]);
      await page.evaluate(() => window.scrollTo(0, 0)); await page.touchscreen.tap(start, 100); await logged(page, 'click');
    });

    test('[SWIPE-20] a pen turns the page too, over a link and an image, and nobody hears the click that ends its movement', async ({ page }) => {
      const session = await page.context().newCDPSession(page); const pen = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', x: number) => session.send('Input.dispatchMouseEvent', { type, x, y: 100, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });
      for (const slide of ['<a id="slide" href="#opened" style="display:block;height:200px">Slide</a>', '<img id="slide" alt="" src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'400\' height=\'200\'/%3E" style="display:block;width:400px;height:200px">']) {
        await open(page, `<div id="viewport" style="touch-action:pan-y pinch-zoom;width:400px;height:200px;background:#eee">${slide}</div>`);
        await page.evaluate(() => { window.core.createSwipe(document.querySelector('#viewport')!, { getIndex: () => 0, getCount: () => 3, canMove: () => true, onMove: () => {}, onEnd: direction => window.log.push(String(direction)) }); document.addEventListener('pointerdown', event => window.log.push(event.pointerType)); document.addEventListener('click', event => window.log.push(`click ${(event.target as Element).id}`)); });
        // Outside of Windows the browser would drag the link and the image away here, as it does under a mouse. A finger that
        // has moved brings no click in this browser; a pen does, to the area that holds the pointer at the end.
        await pen('mousePressed', 300); for (const x of [290, 270, 230, 150]) await pen('mouseMoved', x); await pen('mouseReleased', 150); await settle(page); await logged(page, 'pen', '1'); expect(page.url()).not.toContain('#opened');
        await pen('mousePressed', 300); await pen('mouseReleased', 300); await logged(page, 'pen', 'click slide');
      }
    });

    test('[SWIPE-20] begins over an area inside that scrolls up and down or has nothing to scroll, and leaves one that still scrolls sideways alone', async ({ page }) => {
      const area = (id: string, content: string) => `<div id="${id}" style="height:180px;overflow:auto">${content}</div>`; await open(page, `<div id="viewport" style="touch-action:pan-y pinch-zoom;width:400px;background:#eee">${area('long', '<p style="height:900px">Long</p>')}${area('short', '<p>Short</p>')}${area('wide', '<div style="width:900px;height:150px">Wide</div>')}</div>`);
      await page.evaluate(() => { window.core.createSwipe(document.querySelector('#viewport')!, { getIndex: () => 1, getCount: () => 3, canMove: () => true, onMove: () => {}, onEnd: direction => window.log.push(String(direction)) }); }); const { swipe } = await finger(page);
      const middle = async (id: string) => { const { left, top } = await box(page.locator(`#${id}`)); return { x: left + 300, y: top + 90 }; }; const sideways = async (id: string) => { const from = await middle(id); await swipe(from, { x: from.x - 200, y: from.y + 4 }, { rest: id === 'wide' ? 200 : 0 }); };
      for (const id of ['long', 'short']) { await sideways(id); await logged(page, '1'); }
      await sideways('wide'); await expect.poll(() => page.locator('#wide').evaluate(area => area.scrollLeft)).toBeGreaterThan(50); const { x, y } = await middle('long'); await swipe({ x, y: y + 60 }, { x, y: y - 80 }, { rest: 200 }); await expect.poll(() => page.locator('#long').evaluate(area => area.scrollTop)).toBeGreaterThan(50); expect(await log(page)).toEqual([]);
    });

    test('[SWIPE-20] a second finger ends the swipe', async ({ page }) => {
      await open(page, '<div id="viewport" style="touch-action:pan-y pinch-zoom;width:400px;height:200px;background:#eee">Slide</div>'); await page.evaluate(() => { window.core.createSwipe(document.querySelector('#viewport')!, { getIndex: () => 0, getCount: () => 3, canMove: () => true, onMove: () => {}, onEnd: direction => window.log.push(String(direction)) }); });
      const { send, move } = await finger(page); await send('touchStart', { x: 300, y: 100, id: 0 }); await move({ x: 300, y: 100 }, { x: 150, y: 100 }, 5, 16); await send('touchStart', { x: 150, y: 100, id: 0 }, { x: 60, y: 60, id: 1 }); await send('touchMove', { x: 60, y: 100, id: 0 }, { x: 160, y: 60, id: 1 }); await send('touchEnd'); await logged(page, '0');
    });

    test('[SWIPE-21] pushes a drawer over its edge and brings it back when that is not wanted', async ({ page }) => {
      await open(page, '<style>#drawer { position: fixed; inset-block: 0; inset-inline-end: 0; inline-size: 300px; background: #eee; touch-action: pan-y pinch-zoom; translate: var(--hw-swipe-offset, 0px); transition: translate 120ms; } #drawer[data-hw-swiping] { transition: none; }</style><div id="drawer"><a href="#opened">A link</a><input></div>');
      await page.evaluate(() => { let keep = true; window.undo = window.core.bindSwipeDismiss(document.querySelector('#drawer')!, { edge: () => 'end', onDismiss: event => { window.log.push(`${event.pointerType} ${keep}`); keep = !keep; return keep === true; } }); }); const drawer = page.locator('#drawer'); const { send, move, swipe } = await finger(page);
      await send('touchStart', { x: 600, y: 300 }); await move({ x: 600, y: 300 }, { x: 680, y: 305 }, 5, 16); await expect(drawer).toHaveAttribute('data-hw-swiping', ''); expect((await box(drawer)).left).toBeCloseTo(580, 0); await page.waitForTimeout(200); await send('touchEnd'); expect(await log(page)).toEqual([]); await expect.poll(async () => (await box(drawer)).left).toBeCloseTo(500, 0); expect(await drawer.getAttribute('style')).toBeNull();
      const link = await box(drawer.locator('a')); await swipe({ x: link.left + 5, y: link.top + 5 }, { x: link.left + 205, y: link.top + 5 }); await logged(page, 'touch true'); await expect.poll(async () => (await box(drawer)).left).toBeCloseTo(500, 0); expect(page.url()).not.toContain('#opened'); await swipe({ x: 560, y: 300 }, { x: 760, y: 300 }); await logged(page, 'touch false'); await expect.poll(() => drawer.getAttribute('style')).toBeNull(); await expect.poll(async () => (await box(drawer)).left).toBeCloseTo(500, 0);
      await page.evaluate(() => window.undo()); await swipe({ x: 560, y: 300 }, { x: 760, y: 300 }); expect(await log(page)).toEqual([]);
    });

    test('[SWIPE-21] nobody hears the click that ends the swipe of a pen, although the drawer closes with it', async ({ page }) => {
      const session = await page.context().newCDPSession(page); const pen = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', x: number) => session.send('Input.dispatchMouseEvent', { type, x, y: 300, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });
      await open(page, '<style>#drawer { inset-inline-start: auto; inline-size: 300px; block-size: 100%; max-block-size: none; margin: 0; padding: 0; border: 0; touch-action: pan-y pinch-zoom; translate: var(--hw-swipe-offset, 0px); }</style><button id="save">Save</button><dialog id="drawer"><a href="#opened" style="display:block;height:600px">A link</a></dialog>');
      // A component gives the drawer up at once or, in React and Vue, in a microtask. Both come before the click.
      for (const later of [false, true]) {
        await page.evaluate(later => { const drawer = document.querySelector<HTMLDialogElement>('#drawer')!; drawer.showModal(); if (!later) { document.addEventListener('click', event => window.log.push(`click ${(event.target as Element).id}`)); } const close = () => { stop(); drawer.close(); }; const stop = window.core.bindSwipeDismiss(drawer, { edge: () => 'end', onDismiss: () => { window.log.push('dismissed'); document.querySelector<HTMLElement>('#save')!.click(); if (later) void Promise.resolve().then(close); else close(); return true; } }); }, later);
        await pen('mousePressed', 560); for (const x of [580, 620, 700, 760]) await pen('mouseMoved', x); await pen('mouseReleased', 760); await page.waitForTimeout(100); await logged(page, 'dismissed', 'click save'); expect(page.url()).not.toContain('#opened');
      }
      // The next press works at once.
      await page.locator('#save').click(); await logged(page, 'click save');
    });

    test('[SWIPE-21] moves nothing under a finger on the backdrop of a modal drawer', async ({ page }) => {
      await open(page, '<style>#drawer { box-sizing: border-box; inset-inline-start: auto; inline-size: 300px; block-size: 100%; max-block-size: none; margin: 0; border: 0; touch-action: pan-y pinch-zoom; translate: var(--hw-swipe-offset, 0px); }</style><dialog id="drawer"><p>Drawer</p></dialog>');
      await page.evaluate(() => { const drawer = document.querySelector<HTMLDialogElement>('#drawer')!; drawer.showModal(); drawer.addEventListener('pointerdown', event => window.log.push(`down ${event.target === drawer}`)); window.core.bindSwipeDismiss(drawer, { edge: () => 'end', onDismiss: () => { window.log.push('dismissed'); return false; } }); }); const drawer = page.locator('#drawer'); const { send, move, swipe } = await finger(page);
      await send('touchStart', { x: 100, y: 300 }); await move({ x: 100, y: 300 }, { x: 300, y: 300 }, 6, 16); expect(await drawer.getAttribute('style')).toBeNull(); expect((await box(drawer)).left).toBeCloseTo(500, 0); await send('touchEnd'); await logged(page, 'down true');
      // The same press on the padding of the drawer has the same target and counts.
      await swipe({ x: 510, y: 400 }, { x: 710, y: 400 }); await logged(page, 'down true', 'dismissed');
    });

    test('[SWIPE-21] pushes a drawer over its edge from its list too, which still scrolls up and down', async ({ page }) => {
      await open(page, '<style>#drawer { position: fixed; inset-block: 0; inset-inline-end: 0; inline-size: 300px; background: #eee; touch-action: pan-y pinch-zoom; translate: var(--hw-swipe-offset, 0px); } #list { block-size: 100%; overflow: auto; }</style><div id="drawer"><div id="list"><a href="#opened" style="display:block;height:1500px">Entry</a></div></div>');
      await page.evaluate(() => { window.core.bindSwipeDismiss(document.querySelector('#drawer')!, { edge: () => 'end', onDismiss: () => { window.log.push('dismissed'); return false; } }); }); const { swipe } = await finger(page);
      await swipe({ x: 650, y: 500 }, { x: 645, y: 300 }, { rest: 200 }); await expect.poll(() => page.locator('#list').evaluate(list => list.scrollTop)).toBeGreaterThan(50); expect(await log(page)).toEqual([]); await swipe({ x: 560, y: 300 }, { x: 760, y: 304 }); await logged(page, 'dismissed'); expect(page.url()).not.toContain('#opened');
    });

    test('[SWIPE-21] pushes a sheet down by its header, while its body scrolls under the finger', async ({ page }) => {
      await open(page, '<style>#sheet { position: fixed; inset: auto 0 0; block-size: 400px; background: #eee; translate: 0 var(--hw-swipe-offset, 0px); transition: translate 120ms; } #sheet[data-hw-swiping] { transition: none; } header { block-size: 60px; touch-action: pinch-zoom; } #body { block-size: 340px; overflow: auto; }</style><div id="sheet"><header>Title</header><div id="body"><p style="height:1500px">Text</p></div></div>');
      await page.evaluate(() => { const header = document.querySelector('header')!; window.core.bindSwipeDismiss(document.querySelector('#sheet')!, { edge: () => 'bottom', canStart: event => header.contains(event.target as Node), onDismiss: () => { window.log.push('dismissed'); return true; } }); }); const sheet = page.locator('#sheet'); const { send, move, swipe } = await finger(page);
      const scrolled = () => page.locator('#body').evaluate(body => body.scrollTop); await swipe({ x: 400, y: 500 }, { x: 400, y: 350 }, { rest: 200 }); await expect.poll(scrolled).toBeGreaterThan(50); await swipe({ x: 400, y: 350 }, { x: 400, y: 390 }, { rest: 200 }); expect(await sheet.getAttribute('style')).toBeNull(); expect(await log(page)).toEqual([]);
      await send('touchStart', { x: 400, y: 230 }); await move({ x: 400, y: 230 }, { x: 405, y: 310 }, 5, 16); await expect(sheet).toHaveAttribute('data-hw-swiping', ''); expect((await box(sheet)).top).toBeCloseTo(280, 0); await page.waitForTimeout(200); await send('touchEnd'); expect(await log(page)).toEqual([]); await expect.poll(async () => (await box(sheet)).top).toBeCloseTo(200, 0);
      await swipe({ x: 400, y: 230 }, { x: 400, y: 430 }); await logged(page, 'dismissed'); await expect.poll(() => sheet.getAttribute('style')).toBeNull();
    });

    test('[HOVER-20] a long press shows the tooltip of a button and does not press it; a tap presses it', async ({ page }) => {
      await open(page, '<div id="area" style="padding:40px"><button id="trigger" style="width:120px;height:44px;user-select:none">Delete</button></div><div id="panel" class="panel" hidden>Delete the request</div>');
      await page.evaluate(() => { const trigger = document.querySelector<HTMLElement>('#trigger')!; let hide: (() => void) | undefined; const timer = window.core.createHoverTimer(document, { openDelay: 300, closeDelay: 120, onChange: open => { window.log.push(open ? 'open' : 'closed'); hide?.(); hide = open ? window.show('#panel', '#trigger') : undefined; } }); timer.bind(trigger, document.querySelector<HTMLElement>('#panel')); trigger.addEventListener('click', () => window.log.push('click')); document.querySelector('#area')!.addEventListener('contextmenu', event => { if (!event.defaultPrevented) window.log.push('menu'); }); });
      const { x, y } = await page.locator('#trigger').evaluate(element => { const { left, top, width, height } = element.getBoundingClientRect(); return { x: left + width / 2, y: top + height / 2 }; }); const { send } = await finger(page);
      await send('touchStart', { x, y }); await page.waitForTimeout(700); await logged(page, 'open'); await send('touchEnd'); await page.waitForTimeout(500); expect(await log(page)).toEqual([]); await expect(page.locator('#panel')).toBeVisible(); await page.touchscreen.tap(600, 500); await logged(page, 'closed'); await page.touchscreen.tap(x, y); await logged(page, 'click');
    });
  });

  test('[HOVER-20] the pointer opens a tooltip after its delay and can move onto it; the keyboard opens it at once', async ({ page }) => {
    await open(page, '<button id="before">Before</button><button id="trigger" style="margin:60px">Save</button><div id="panel" class="panel" hidden><div style="height:60px">Save the draft</div></div>'); const panel = page.locator('#panel');
    await page.evaluate(() => {
      const trigger = document.querySelector<HTMLElement>('#trigger')!; let hide: (() => void) | undefined; let began = 0;
      for (const type of ['pointerenter', 'focusin']) trigger.addEventListener(type, () => { began = performance.now(); });
      const timer = window.core.createHoverTimer(document, { openDelay: 300, closeDelay: 120, onChange: open => { window.log.push(!open ? 'closed' : performance.now() - began >= 295 ? 'open after the delay' : 'open at once'); hide?.(); hide = open ? window.show('#panel', '#trigger') : undefined; } }); timer.bind(trigger, document.querySelector<HTMLElement>('#panel'));
    });
    await page.locator('#trigger').hover(); await logged(page, 'open after the delay'); await panel.hover(); await page.waitForTimeout(400); expect(await log(page)).toEqual([]); await expect(panel).toBeVisible(); await page.mouse.move(700, 500); await logged(page, 'closed');
    // A press closes it, and it stays closed while the pointer stays.
    await page.waitForTimeout(500); await page.locator('#trigger').click(); await page.waitForTimeout(500); await expect(panel).toBeHidden(); await page.mouse.move(700, 500); await log(page);
    await page.locator('#before').focus(); await page.keyboard.press('Tab'); await expect(page.locator('#trigger')).toBeFocused(); await logged(page, 'open at once'); await page.keyboard.press('Shift+Tab'); await logged(page, 'closed');
  });

  test.describe('overflow', () => {
    for (const lang of ['en', 'ar'] as const) test(`[OVERFLOW-10] a table says at which ends it goes on (${lang})`, async ({ page }) => {
      await open(page, '<div id="area" style="overflow:auto;width:300px"><table style="width:900px"><thead><tr><th style="height:40px">Name</th></tr></thead><tbody><tr><td>Value</td></tr></tbody></table></div>', { lang }); await page.evaluate(() => { window.undo = window.core.observeOverflow(document.querySelector('#area')!, { onChange: edges => window.log.push(edges) }).destroy; }); const area = page.locator('#area'); const sign = lang === 'ar' ? -1 : 1; const scrollTo = async (left: number) => { await area.evaluate((element, left) => { element.scrollLeft = left; }, left * sign); await settle(page); return log(page); };
      await logged(page, 'end'); expect(await scrollTo(200)).toEqual(['both']); expect(await scrollTo(600)).toEqual(['start']); expect(await area.evaluate(element => element.style.getPropertyValue('--hw-table-visible-size'))).toBe('300px'); expect(await area.evaluate(element => Number.parseFloat(element.style.getPropertyValue('--hw-table-header-size')))).toBeGreaterThanOrEqual(40);
      await area.evaluate(element => { element.style.width = '1000px'; }); await settle(page); await logged(page, 'none'); await area.locator('table').evaluate(element => { element.style.width = '1500px'; }); await settle(page); await logged(page, 'end'); await page.evaluate(() => window.undo()); expect(await area.getAttribute('style')).not.toContain('--hw');
    });

    test('[OVERFLOW-11] a row hides the entries that do not fit, with exact widths', async ({ page }) => {
      await open(page, `<div id="row" style="display:flex;gap:4px;width:400px">${Array.from({ length: 5 }, (_, index) => `<button style="flex:none;box-sizing:border-box;width:${index === 1 ? 120.4 : 90.3}px">Tab ${index}</button>`).join('')}</div>`);
      await page.evaluate(() => { const row = document.querySelector<HTMLElement>('#row')!; const items = [...row.querySelectorAll('button')]; window.core.observeItemOverflow(row, () => items, 44, hidden => { window.log.push(hidden.join()); items.forEach((item, index) => { item.hidden = hidden.includes(index); item.style.display = item.hidden ? 'none' : ''; }); }); }); await logged(page, '3,4');
      const resize = async (width: number) => { await page.locator('#row').evaluate((row, width) => { row.style.width = `${width}px`; }, width); await settle(page); return log(page); }; expect(await resize(497.6)).toEqual(['']); expect(await resize(490)).toEqual(['4']); expect(await resize(100)).toEqual(['1,2,3,4']); expect(await resize(490)).toEqual(['4']);
    });

    for (const lang of ['en', 'ar'] as const) test(`[OVERFLOW-12] a row brings an entry into view without moving the page (${lang})`, async ({ page }) => {
      await open(page, `<div style="height:700px"></div><div id="row" style="display:flex;overflow:auto;width:300px">${Array.from({ length: 8 }, (_, index) => `<button style="flex:none;width:100px">Tab ${index}</button>`).join('')}</div><div style="height:700px"></div>`, { lang }); const row = page.locator('#row'); const reveal = async (index: number) => { await page.evaluate(index => window.core.revealInline(document.querySelector('#row')!, document.querySelectorAll<HTMLElement>('#row button')[index]!), index); const [outer, inner] = [await box(row), await box(row.locator('button').nth(index))]; return lang === 'ar' ? [Math.round(outer.right - inner.right), Math.round(inner.left - outer.left)] : [Math.round(inner.left - outer.left), Math.round(outer.right - inner.right)]; };
      // The free space before and after the entry, in the direction of the text.
      expect(await reveal(5)).toEqual([168, 32]); expect(await reveal(2)).toEqual([32, 168]); expect(await reveal(7)).toEqual([200, 0]); expect(await reveal(0)).toEqual([0, 200]); expect(await reveal(1)).toEqual([100, 100]); expect(await page.evaluate(() => [scrollY, document.activeElement!.localName])).toEqual([0, 'body']);
    });

    test('[OVERFLOW-13] the page reports no error when it changes its height with the bar while a panel is open', async ({ page }) => {
      await open(page, '<button id="trigger">Open</button><div id="panel" class="panel" hidden>Content</div><main style="padding-block-end:var(--hw-floating-offset)">Page</main><div id="bar" style="position:fixed;inset:auto 0 0">Bar</div>');
      // Where two parts watch each other's size, the window reports "ResizeObserver loop completed with undelivered notifications".
      await page.evaluate(() => { window.addEventListener('error', event => window.log.push(event.message)); window.show('#panel', '#trigger'); window.core.reserveBottomSpace(document.querySelector('#bar')!); }); await settle(page);
      for (const height of [60, 180, 20, 100]) { await page.locator('#bar').evaluate((bar, height) => { bar.style.height = `${height}px`; }, height); await settle(page); await settle(page); expect(await page.locator('main').evaluate(main => getComputedStyle(main).paddingBlockEnd)).toBe(`${height}px`); } expect(await log(page)).toEqual([]);
    });

    test('[OVERFLOW-13] a bar at the bottom keeps its height free on the page', async ({ page }) => {
      await open(page, '<div id="bar" style="position:fixed;inset:auto 0 0;padding:10px"><div style="height:36.5px"></div></div>'); const space = () => page.evaluate(() => document.documentElement.style.getPropertyValue('--hw-floating-offset')); await page.evaluate(() => { window.undo = window.core.reserveBottomSpace(document.querySelector('#bar')!); }); expect(await space()).toBe('56.5px'); await page.locator('#bar').evaluate(bar => { bar.style.padding = '20px'; }); await settle(page); expect(await space()).toBe('76.5px'); await page.locator('#bar').evaluate(bar => { bar.style.display = 'none'; }); await settle(page); expect(await space()).toBe('0px'); await page.evaluate(() => window.undo()); expect(await page.evaluate(() => document.documentElement.hasAttribute('style'))).toBe(false);
    });
  });

  test('[VISIBLE-10] an overlay knows the visible height, and gives it back', async ({ page }) => {
    await open(page, '<div id="overlay"><input></div>'); const overlay = page.locator('#overlay');
    /** What the window says, and what stands on the overlay. */
    const read = () => overlay.evaluate(element => [visualViewport!.height, element.style.getPropertyValue('--hw-visible-block-size'), element.style.getPropertyValue('--hw-keyboard-inset')]);
    await page.evaluate(() => { window.undo = window.core.observeVisibleArea(document.querySelector('#overlay')!); }); expect(await read()).toEqual([600, '600px', '0px']); await page.setViewportSize({ width: 800, height: 420 }); await expect.poll(read).toEqual([420, '420px', '0px']);
    await page.evaluate(() => window.undo()); expect(await overlay.getAttribute('style')).toBeNull(); await page.setViewportSize({ width: 800, height: 500 }); await settle(page); expect(await overlay.getAttribute('style')).toBeNull();
  });

  test('[VISIBLE-10] a pinch zoom does not change the visible height', async ({ browser, baseURL, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chromium lets a test enlarge the page with two fingers');
    const context = await browser.newContext({ baseURL, viewport: { width: 400, height: 700 }, hasTouch: true, isMobile: true });
    try {
      const page = await context.newPage(); await open(page, '<div id="overlay"><input></div><div style="height:1500px"></div>'); const read = () => page.locator('#overlay').evaluate(element => element.style.getPropertyValue('--hw-visible-block-size')); await page.evaluate(() => { window.undo = window.core.observeVisibleArea(document.querySelector('#overlay')!); }); expect(await read()).toBe('700px');
      const session = await context.newCDPSession(page); await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 }); await expect.poll(() => page.evaluate(() => visualViewport!.scale)).toBeCloseTo(2, 1); await settle(page); expect(await read()).toBe('700px');
      await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 }); await page.setViewportSize({ width: 400, height: 500 }); await expect.poll(read).toBe('500px');
    } finally { await context.close(); }
  });
}
