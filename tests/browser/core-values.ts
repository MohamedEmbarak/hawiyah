// What the shared helpers of @hawiyah/core/internal do in a real browser and jsdom cannot show: in which order a press, the
// focus and the click come, what a native select does with a key and a press, and where the Tab key stops. The pages hold
// authored markup and the built modules of core only, taken from the disk, so the cases need no adapter and run on whatever
// server the configuration starts: core-values.spec.ts here, and the one of tests/host in the three engines.
import { expect, test, type Page } from '@playwright/test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

type Core = typeof import('../../packages/core/src/internal');
type Fixture = typeof globalThis & { core: Core; log: string[] };

const dist = fileURLToPath(new URL('../../packages/core/dist/', import.meta.url)).replaceAll('\\', '/');
const stylesheet = fileURLToPath(new URL('../../packages/styles/dist/styles.css', import.meta.url)).replaceAll('\\', '/');
const dates = createRequire(`${dist}index.js`).resolve('@internationalized/date').replaceAll('\\', '/').replace(/\.cjs$/, '.mjs');
const address = (file: string) => `/@fs/${encodeURI(file)}`;

async function openPage(page: Page, body: string, lang: 'ar' | 'en' = 'en') {
  const imports = JSON.stringify({ imports: { '@internationalized/date': address(dates) } });
  const html = `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fixture</title><link rel="stylesheet" href="${address(stylesheet)}"><script type="importmap">${imports}</script></head><body style="margin:0;padding:16px">${body}</body></html>`;
  await page.route('**/@fs/**', (route) => route.fulfill({ path: decodeURIComponent(new URL(route.request().url()).pathname).slice('/@fs/'.length) }));
  await page.route('**/__core-values.html', (route) => route.fulfill({ contentType: 'text/html', body: html }));
  await page.route('**/__sent.html*', (route) => route.fulfill({ contentType: 'text/html', body: '<title>Sent</title>' }));
  await page.goto('/__core-values.html');
  await page.evaluate(async (path) => { Object.assign(globalThis, { core: await import(path), log: [] }); }, address(`${dist}internal.js`));
}
const read = (page: Page) => page.evaluate(() => (globalThis as Fixture).log);
const focusedId = (page: Page) => page.evaluate(() => document.activeElement?.id || document.activeElement?.localName);
async function centre(page: Page, selector: string): Promise<[number, number]> {
  const box = (await page.locator(selector).boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2];
}
async function hold(page: Page, selector: string) { await page.mouse.move(...await centre(page, selector)); await page.mouse.down(); }

/** Records what `observeFieldFocus` tells and what the page hears of the press on `#next`. */
const observeField = (page: Page) => page.evaluate(() => {
  const { core, log } = globalThis as Fixture;
  core.observeFieldFocus(document.getElementById('field')!, { enter: () => { log.push('enter'); }, release: () => { log.push('release'); }, leave: () => { log.push('leave'); } });
  for (const type of ['mousedown', 'mouseup', 'click', 'focus']) document.getElementById('next')!.addEventListener(type, () => { log.push(type); });
});
const field = '<label for="text" id="label">Keyword</label><div id="field"><input id="text"><button type="button" id="inside">Clear</button></div><button type="button" id="next">Next</button>';

const cities = '<option value="riyadh">Riyadh</option><option value="jeddah" selected>Jeddah</option><option value="tabuk">Tabuk</option>';
const select = (attributes: string) => `<form id="form" action="/__sent.html"><button type="button" id="before">Before</button><select class="hw-select" id="city" name="city" aria-label="City" ${attributes}>${cities}</select><button id="after">Send</button></form>`;
const readonly = 'data-hw-readonly="true" aria-readonly="true"';
const guard = (page: Page) => page.evaluate(() => {
  const { core, log } = globalThis as Fixture, city = document.getElementById('city') as HTMLSelectElement;
  core.observeReadonlySelect(city);
  for (const type of ['input', 'change']) for (const target of [document, city]) target.addEventListener(type, () => { log.push(type); }, true);
});
const city = (page: Page) => page.locator('#city').inputValue();
/** Whether the list is open, where the browser can say so. */
const isOpen = (page: Page) => page.locator('#city').evaluate((node) => CSS.supports('selector(:open)') && node.matches(':open'));

const bar = (content: string) => `<button id="before">Before</button><div id="bar" role="toolbar" aria-label="Text">${content}</div><button id="after">After</button>`;
const rove = (page: Page, orientation?: 'horizontal' | 'vertical') => page.evaluate((orientation) => { (globalThis as Fixture).core.createRovingFocus(document.getElementById('bar')!, { orientation }); }, orientation);
const three = '<button id="a">A</button><button id="b">B</button><button id="c">C</button>';
async function path(page: Page, ...keys: string[]) { const ids: unknown[] = []; for (const key of keys) { await page.keyboard.press(key); ids.push(await focusedId(page)); } return ids; }

export function coreValueCases() {
  test('[CORE-VALUES-01] a press that takes the focus away: release before its click, leave after it', async ({ page }) => {
    await openPage(page, field); await observeField(page);
    await page.locator('#text').focus(); await hold(page, '#next');
    expect((await read(page)).filter((entry) => entry !== 'focus')).toEqual(['enter', 'mousedown']);
    await page.mouse.up();
    await expect.poll(async () => (await read(page)).filter((entry) => entry !== 'focus')).toEqual(['enter', 'mousedown', 'release', 'mouseup', 'click', 'leave']);
  });

  test('[CORE-VALUES-02] a key takes the focus away: release and leave at once, before the next control has it', async ({ page }) => {
    await openPage(page, field.replace('<button type="button" id="inside">Clear</button>', '')); await observeField(page);
    await page.locator('#text').focus(); await page.keyboard.press('Tab');
    expect(await read(page)).toEqual(['enter', 'release', 'leave', 'focus']);
  });

  test('[CORE-VALUES-03] a press on the label or on a button of the field is no leaving', async ({ page }) => {
    await openPage(page, field); await observeField(page);
    await page.evaluate(() => { document.getElementById('inside')!.addEventListener('click', () => { document.getElementById('text')!.focus(); }); });
    await page.locator('#text').focus();
    for (const target of ['#label', '#inside']) { await page.locator(target).click(); await expect.poll(() => focusedId(page)).toBe('text'); }
    // The task after the click is over when the next one has run.
    await page.evaluate(() => new Promise((resolve) => { setTimeout(resolve, 50); }));
    expect(new Set(await read(page))).toEqual(new Set(['enter']));
  });

  test('[CORE-VALUES-04] what release writes is sent by the button that was pressed, although the button has moved', async ({ page }) => {
    await openPage(page, '<form action="/__sent.html"><div id="field"><div id="tags"></div><input id="draft" aria-label="Keyword"></div><button id="send">Send</button></form>');
    await page.evaluate(() => {
      const draft = document.getElementById('draft') as HTMLInputElement, tags = document.getElementById('tags')!; draft.setCustomValidity('Enter a word');
      (globalThis as Fixture).core.observeFieldFocus(document.getElementById('field')!, { release: () => { tags.innerHTML = `<input name="tag" type="hidden" value="${draft.value}"><p style="height:120px">${draft.value}</p>`; draft.setCustomValidity(''); } });
    });
    await page.locator('#draft').fill('permits'); await hold(page, '#send'); await page.mouse.up();
    await page.waitForURL('**/__sent.html?tag=permits');
  });

  test('[CORE-VALUES-05] a submission is heard before the browser reads the form', async ({ page }) => {
    await openPage(page, '<form id="form" action="/__sent.html"><button id="send">Send</button></form><input id="secret" name="secret" value="open" form="form" aria-label="Secret">');
    await page.evaluate(() => { const secret = document.getElementById('secret') as HTMLInputElement; (globalThis as Fixture).core.observeFormSubmit(secret, () => { secret.value = 'closed'; }); });
    await page.locator('#send').click(); await page.waitForURL('**/__sent.html?secret=closed');
  });

  test('[CORE-VALUES-06] the first invalid control is the one that the browser goes to', async ({ page }) => {
    await openPage(page, '<input id="outside" form="form" required aria-label="Outside"><form id="form"><input id="full" required value="x" aria-label="Full"><select id="list" required aria-label="List"><option value="">-</option><option>a</option></select><input id="off" required disabled aria-label="Off"><input id="last" required aria-label="Last"><button id="send">Send</button></form>');
    const first = () => page.evaluate(() => (globalThis as Fixture).core.getFirstInvalidControl(document.querySelector('form'))?.id);
    for (const [id, value] of [['outside', 'x'], ['list', 'a'], ['last', 'x']] as const) {
      expect(await first()).toBe(id); await page.locator('#send').click(); await expect.poll(() => focusedId(page)).toBe(id);
      await page.locator(`#${id}`).evaluate((node, text) => { (node as HTMLInputElement).value = text; }, value);
    }
    expect(await first()).toBeUndefined();
  });

  test('[CORE-VALUES-07] a read-only select keeps its value and its closed list with every key, and Tab leaves it', async ({ page }) => {
    await openPage(page, select(readonly)); await guard(page);
    await page.locator('#before').focus(); await page.keyboard.press('Tab'); expect(await focusedId(page)).toBe('city');
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'PageDown', 'PageUp', 't', 'r', 'Space', 'Enter', 'F4', 'Alt+ArrowDown', 'Alt+ArrowUp']) {
      await page.keyboard.press(key); expect(await isOpen(page), key).toBe(false); expect(await city(page), key).toBe('jeddah'); expect(await focusedId(page), key).toBe('city');
    }
    expect(await read(page)).toEqual([]); expect(page.url(), 'Enter sends nothing').toContain('__core-values');
    await page.keyboard.press('Tab'); expect(await focusedId(page)).toBe('after'); await page.keyboard.press('Shift+Tab'); expect(await focusedId(page)).toBe('city');
  });

  test('[CORE-VALUES-08] the same select can be changed as soon as it is not read-only', async ({ page }) => {
    await openPage(page, select(readonly)); await guard(page);
    await page.locator('#city').focus(); await page.keyboard.press('t'); expect(await city(page)).toBe('jeddah');
    await page.locator('#city').evaluate((node) => { node.removeAttribute('data-hw-readonly'); });
    await page.keyboard.press('t'); await expect.poll(() => city(page)).toBe('tabuk'); expect(await read(page)).toContain('change');
  });

  test('[CORE-VALUES-09] the mouse focuses a read-only select and opens nothing', async ({ page }) => {
    await openPage(page, select(readonly)); await guard(page);
    await hold(page, '#city'); await page.mouse.up(); expect(await focusedId(page)).toBe('city'); expect(await isOpen(page)).toBe(false);
    // With an open list the next keys would choose in it.
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); expect(await city(page)).toBe('jeddah'); expect(await read(page)).toEqual([]);
    await page.locator('#after').click(); await page.waitForURL('**/__sent.html?city=jeddah');
  });

  test('[CORE-VALUES-10] a choice made all the same is taken back, and nobody hears of it', async ({ page }) => {
    await openPage(page, select(readonly)); await guard(page);
    // A picker sets the value and sends both events, as selectOption does.
    await page.locator('#city').selectOption('tabuk'); expect(await city(page)).toBe('jeddah'); expect(await read(page)).toEqual([]);
    await page.evaluate(() => { const form = document.querySelector('form')!; (form.elements.namedItem('city') as HTMLSelectElement).value = 'riyadh'; form.reset(); });
    await page.locator('#city').selectOption('tabuk'); expect(await city(page)).toBe('jeddah');
  });

  test('[CORE-VALUES-11] a required message is the validation message of the browser, also for a radio button outside the form element', async ({ page }) => {
    await openPage(page, '<form id="form"><label><input type="radio" name="x" value="1" id="one" required>One</label><button id="send">Send</button></form><label><input type="radio" name="x" value="2" id="two" form="form">Two</label>');
    await page.evaluate(() => { (globalThis as Fixture).core.observeRequiredMessage([document.getElementById('one') as HTMLInputElement], () => 'Choose one'); });
    const messages = () => page.evaluate(() => ['one', 'two'].map((id) => (document.getElementById(id) as HTMLInputElement).validationMessage));
    expect(await messages()).toEqual(['Choose one', 'Choose one']);
    await page.locator('#two').click(); expect(await messages()).toEqual(['', '']); expect(await page.evaluate(() => document.querySelector('form')!.checkValidity())).toBe(true);
    await page.evaluate(() => { document.querySelector('form')!.reset(); }); await expect.poll(messages).toEqual(['Choose one', 'Choose one']);
  });

  test('[CORE-VALUES-12] a required message leaves nothing behind when it is long or the control was disabled', async ({ page }) => {
    await openPage(page, '<form><select id="city" required aria-label="City"><option value="">-</option><option value="a">A</option></select></form>');
    const result = await page.evaluate(() => {
      const control = document.getElementById('city') as HTMLSelectElement, custom: boolean[] = [], note = () => { custom.push(control.validity.customError); };
      const observer = (globalThis as Fixture).core.observeRequiredMessage([control], () => 'Choose the city where the office is. '.repeat(20)); observer.refresh(); note();
      control.value = 'a'; control.dispatchEvent(new Event('change', { bubbles: true })); note();
      control.value = ''; observer.refresh(); control.disabled = true; observer.refresh(); control.disabled = false; note(); observer.refresh(); note();
      control.disabled = true; observer.destroy(); control.disabled = false; note();
      return custom;
    });
    expect(result).toEqual([true, false, false, true, false]);
  });

  test('[CORE-VALUES-13] a toolbar is one stop of Tab, at the control that had the focus last', async ({ page }) => {
    await openPage(page, bar(three)); await rove(page); await page.locator('#before').focus();
    expect(await path(page, 'Tab', 'ArrowRight', 'Tab', 'Shift+Tab', 'ArrowRight', 'ArrowRight', 'Shift+Tab', 'Tab')).toEqual(['a', 'b', 'after', 'b', 'c', 'a', 'before', 'a']);
  });

  test('[CORE-VALUES-13] the arrow keys follow the direction of the page', async ({ page }) => {
    await openPage(page, bar(three), 'ar'); await rove(page); await page.locator('#before').focus();
    expect(await path(page, 'Tab', 'ArrowLeft', 'ArrowLeft', 'ArrowRight', 'End', 'Home')).toEqual(['a', 'b', 'c', 'b', 'c', 'a']);
  });

  for (const [how, take] of Object.entries({ removed: (node: Element) => { node.remove(); }, hidden: (node: Element) => { (node as HTMLElement).hidden = true; }, disabled: (node: Element) => { (node as HTMLButtonElement).disabled = true; } }))
    test(`[CORE-VALUES-14] the focus goes on when the control that has it is ${how}`, async ({ page }) => {
      await openPage(page, bar(three)); await rove(page); await page.locator('#b').focus();
      await page.locator('#b').evaluate(take); await expect.poll(() => focusedId(page)).toBe('c');
      expect(await path(page, 'Tab', 'Shift+Tab', 'ArrowLeft')).toEqual(['after', 'c', 'a']);
    });

  test('[CORE-VALUES-15] a text field keeps its arrow keys until the caret is at the edge of the text', async ({ page }) => {
    await openPage(page, bar('<button id="a">A</button><input id="text" value="abc" aria-label="Size"><button id="c">C</button>')); await rove(page);
    await page.locator('#text').evaluate((node) => { (node as HTMLInputElement).focus(); (node as HTMLInputElement).setSelectionRange(1, 1); });
    expect(await path(page, 'ArrowRight', 'ArrowRight', 'ArrowRight')).toEqual(['text', 'text', 'c']);
    await page.locator('#text').evaluate((node) => { (node as HTMLInputElement).focus(); (node as HTMLInputElement).setSelectionRange(1, 1); });
    expect(await path(page, 'ArrowLeft', 'ArrowLeft')).toEqual(['text', 'a']);
  });

  test('[CORE-VALUES-15] every arrow leaves a read-only text field, in which not every browser moves a caret', async ({ page }) => {
    await openPage(page, bar('<button id="a">A</button><input id="text" value="abc" readonly aria-label="Number"><button id="c">C</button>')); await rove(page);
    await page.locator('#a').focus(); expect(await path(page, 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft')).toEqual(['text', 'c', 'text', 'a']);
    await page.locator('#text').click(); expect(await path(page, 'ArrowRight')).toEqual(['c']);
  });

  test('[CORE-VALUES-15] a number field keeps the arrows while its text is no number, and steps from nothing', async ({ page }) => {
    const content = bar('<button id="a">A</button><input id="count" type="number" aria-label="Count"><button id="c">C</button>');
    await openPage(page, content); await rove(page); await page.locator('#count').focus(); expect(await path(page, 'ArrowRight', 'ArrowLeft')).toEqual(['c', 'count']);
    await page.keyboard.type('1e'); expect(await page.locator('#count').inputValue()).toBe(''); expect(await path(page, 'ArrowLeft', 'ArrowRight')).toEqual(['count', 'count']);
    await openPage(page, content); await rove(page, 'vertical'); await page.locator('#count').focus();
    expect(await path(page, 'ArrowUp')).toEqual(['count']); expect(await page.locator('#count').inputValue()).toBe('1');
  });

  test('[CORE-VALUES-16] a control that a stylesheet hides at another width gives the tab stop away', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await openPage(page, `<style>@media (max-width: 600px) { #a { display: none } }</style>${bar(three)}`); await rove(page);
    await page.locator('#before').focus(); await page.setViewportSize({ width: 400, height: 600 });
    await expect.poll(() => page.locator('#b').getAttribute('tabindex')).toBe('0'); expect(await path(page, 'Tab')).toEqual(['b']);
  });

  test('[CORE-VALUES-19] a control that has moved into the menu of the toolbar gives its tab stop away', async ({ page }) => {
    await openPage(page, `<style>[data-hw-overflow-hidden='true'] { position: absolute; visibility: hidden }</style>${bar(three)}`); await rove(page);
    await page.locator('#c').focus(); await page.locator('#before').focus();
    await page.locator('#c').evaluate((node) => { node.setAttribute('data-hw-overflow-hidden', 'true'); node.setAttribute('aria-hidden', 'true'); node.setAttribute('tabindex', '-1'); });
    expect(await path(page, 'Tab', 'ArrowRight', 'Tab')).toEqual(['b', 'a', 'after']);
  });

  test('[CORE-VALUES-20] a text that the browser cannot read is not called a missing answer', async ({ page }) => {
    await openPage(page, '<input id="count" type="number" required aria-label="Count">');
    await page.evaluate(() => { (globalThis as Fixture).core.observeRequiredMessage(document.getElementsByTagName('input'), () => 'Enter a count'); });
    const state = () => page.locator('#count').evaluate((node) => [(globalThis as Fixture).core.getValidationIssue((node as HTMLInputElement).validity), (node as HTMLInputElement).validationMessage === 'Enter a count']);
    expect(await state()).toEqual(['valueMissing', true]); await page.locator('#count').focus(); await page.keyboard.type('1e'); expect(await state()).toEqual(['badInput', false]);
    await page.keyboard.press('Backspace'); expect(await state()).toEqual([undefined, false]); await page.keyboard.press('Backspace'); expect(await state()).toEqual(['valueMissing', true]);
  });

  test.describe('with a finger', () => {
    test.use({ hasTouch: true });

    test('[CORE-VALUES-17] a tap does not focus a read-only select and opens nothing', async ({ page }) => {
      await openPage(page, select(readonly)); await guard(page);
      await page.touchscreen.tap(...await centre(page, '#city')); await page.evaluate(() => new Promise((resolve) => { setTimeout(resolve, 100); }));
      expect(await focusedId(page)).toBe('body'); expect(await isOpen(page)).toBe(false); expect(await city(page)).toBe('jeddah'); expect(await read(page)).toEqual([]);
    });

    test('[CORE-VALUES-18] a tap that takes the focus away: release before the click, leave after it', async ({ page }) => {
      await openPage(page, field); await observeField(page); await page.locator('#text').focus();
      await page.touchscreen.tap(...await centre(page, '#next'));
      await expect.poll(async () => (await read(page)).filter((entry) => ['release', 'click', 'leave'].includes(entry))).toEqual(['release', 'click', 'leave']);
    });
  });
}
