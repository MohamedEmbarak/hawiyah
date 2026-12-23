import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createButton, enhance, type ButtonOptions } from '../src/index.js';

/* What only the plain controller has: loading that starts with the submission of the form, a page that comes from the server
   or back from the history, the attributes, and an end that leaves the authored markup. What the four adapters share is in
   tests/button-parity.test.ts. */
const message = 'Sending your request';
const ends: Array<() => void> = []; let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0]));
const states = (node: Element) => ['aria-busy', 'aria-disabled', 'aria-pressed'].map(name => node.getAttribute(name));
const mount = (html: string) => { document.body.insertAdjacentHTML('beforeend', html); return document.body.lastElementChild as HTMLElement; };
function start(node: HTMLElement, options?: ButtonOptions) { const controller = createButton(node, options); ends.push(() => controller.destroy()); return controller; }
const settle = () => vi.advanceTimersByTimeAsync(1000);
/** What a screen reader hears at this moment. */
const said = () => [...document.querySelectorAll('[role="status"]')].map(region => region.textContent!.trim()).filter(Boolean);

beforeEach(() => { vi.useFakeTimers(); resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { for (const end of ends.splice(0).reverse()) end(); vi.runAllTimers(); vi.restoreAllMocks(); vi.useRealTimers(); document.body.replaceChildren(); });

describe('loading', () => {
  it('[BUTTON-20] reports each change once, as an event and then to the option, and never without a change', () => {
    const node = mount('<button class="hw-button" type="button">Send</button>'), log: unknown[] = [];
    node.addEventListener('hw:change', event => log.push((event as CustomEvent).detail));
    const controller = start(node, { loadingMessage: message, onLoadingChange: loading => log.push(loading) });
    expect(controller.loading).toBe(false); controller.setLoading(false); expect(log).toEqual([]);
    controller.setLoading(true); controller.setLoading(true); expect(controller.loading).toBe(true); expect(states(node)).toEqual(['true', 'true', null]);
    controller.setLoading(false); expect(states(node)).toEqual([null, null, null]); expect(log).toEqual([{ loading: true }, true, { loading: false }, false]);
  });
  it('[BUTTON-20] gives back the state that the button had before', () => {
    const unavailable = mount('<button class="hw-button" type="button" aria-disabled="true">Send</button>'), native = mount('<button class="hw-button" type="button" disabled>Send</button>');
    for (const node of [unavailable, native]) { const controller = start(node, { loadingMessage: message }); controller.setLoading(true); controller.setLoading(false); }
    expect(states(unavailable)).toEqual([null, 'true', null]); expect(states(native)).toEqual([null, null, null]); expect(native.hasAttribute('disabled')).toBe(true);
  });
  it('[BUTTON-21] a button that comes from the server while it loads takes no press, says its message and can be ended', async () => {
    const node = mount(`<button class="hw-button" type="button" aria-busy="true" aria-disabled="true" data-hw-loading-message="${message}">Send</button>`), press = vi.fn();
    node.addEventListener('click', press); const controller = start(node); expect(controller.loading).toBe(true);
    await settle(); expect(said()).toEqual([message]); node.click(); expect(press).not.toHaveBeenCalled();
    controller.setLoading(false); expect(states(node)).toEqual([null, null, null]); node.click(); expect(press).toHaveBeenCalledTimes(1);
  });
  it('[BUTTON-22] takes its message from the attribute, the option or the texts of the page, and reports a missing one', async () => {
    const page = mount(`<main><button class="hw-button" type="button" data-hw="button" data-hw-loading-message="From the attribute">A</button><button class="hw-button" type="button" data-hw="button">B</button></main>`);
    ends.push(enhance(page, { texts: { loadingMessage: 'From the page' } })); const [first, second] = [...page.querySelectorAll('button')].map(node => createButton(node));
    ends.push(() => first!.destroy(), () => second!.destroy());
    first!.setLoading(true); await settle(); expect(said()).toEqual(['From the attribute']); second!.setLoading(true); await settle(); expect(said()).toEqual(['From the page']); expect(warnings()).toEqual([]);
    start(mount('<button class="hw-button" type="button">C</button>')).setLoading(true); expect(warnings()).toEqual([expect.stringContaining('Button requires "loadingMessage" when loading is true')]);
  });
});

describe('loading that starts with the submission', () => {
  /** A form that the browser would send. The page of the test never leaves. */
  function form(attributes = '', button = '', options: ButtonOptions = { loadingMessage: message, loadOnSubmit: true }) {
    const root = mount(`<form action="/requests" ${attributes}><input name="name"><button class="hw-button" type="submit" ${button}>Send</button><button type="submit" name="draft">Save a draft</button></form>`) as HTMLFormElement;
    const [node, other] = root.querySelectorAll('button') as unknown as [HTMLButtonElement, HTMLButtonElement], controller = start(node, options);
    const submit = (submitter = node) => { const event = new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter }); root.dispatchEvent(event); return event; };
    return { root, node, other, controller, submit };
  }

  it('[BUTTON-23] starts when its form is submitted and stops the second press', async () => {
    const { node, controller, submit } = form(); submit(); await settle();
    expect(controller.loading).toBe(true); expect(said()).toEqual([message]);
    const press = new MouseEvent('click', { bubbles: true, cancelable: true }); expect(node.dispatchEvent(press)).toBe(false);
  });
  it('[BUTTON-23] a second press that comes before the page is idle is stopped too', () => {
    const { node, controller, submit } = form(); submit(); expect(controller.loading).toBe(false);
    expect(node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))).toBe(false); expect(controller.loading).toBe(true);
  });
  it('[BUTTON-23] does not start when a listener prevents the submission, however late it runs', async () => {
    const { root, controller, submit } = form(); const late = (event: Event) => event.preventDefault(); window.addEventListener('submit', late); ends.push(() => window.removeEventListener('submit', late));
    submit(); await settle(); expect(controller.loading).toBe(false); expect(root.querySelector('[aria-busy]')).toBeNull();
  });
  it('[BUTTON-23] does not start for another button, for a dialog, for another window, or when it is not asked for', async () => {
    const other = form(); other.submit(other.other); const cases = [other, form('method="dialog"'), form('target="_blank"'), form('', 'formtarget="report"'), form('', 'formmethod="dialog"'), form('', '', { loadingMessage: message })];
    for (const { submit } of cases.slice(1)) submit(); await settle(); expect(cases.map(({ controller }) => controller.loading)).toEqual(cases.map(() => false));
    const same = form('target="_blank"', 'formtarget="_self"'); same.submit(); await settle(); expect(same.controller.loading).toBe(true);
  });
  it('[BUTTON-23] reads both attributes of the markup and asks for the message at once', async () => {
    const { controller, submit } = form('', `data-hw-load-on-submit="true" data-hw-loading-message="${message}"`, {}); expect(warnings()).toEqual([]); submit(); await settle(); expect(controller.loading).toBe(true); expect(said()).toEqual([message]);
    form('', 'data-hw-load-on-submit="true"', {}); expect(warnings()).toEqual([expect.stringContaining('requires "loadingMessage" when loadOnSubmit is set')]);
  });
  it('[BUTTON-24] ends when the browser brings the page back from its history, and only what the submission started', async () => {
    const { controller, submit } = form(), own = start(mount('<button class="hw-button" type="button">Refresh</button>'), { loadingMessage: message });
    const back = (persisted: boolean) => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted }));
    submit(); own.setLoading(true); await settle(); back(false); expect(controller.loading).toBe(true); back(true); expect(controller.loading).toBe(false); expect(own.loading).toBe(true);
  });
});

describe('the end', () => {
  it('[BUTTON-25] leaves the authored markup and listens no longer', async () => {
    const html = '<button class="hw-button hw-icon-button" type="submit" aria-label="Pin" aria-pressed="false"><span aria-hidden="true"></span><span class="hw-tooltip hw-icon-button-tooltip" aria-hidden="true" hidden="">Pin</span></button>';
    const form = mount(`<form>${html}</form>`), node = form.querySelector('button')!, press = vi.fn(); form.addEventListener('submit', event => event.preventDefault());
    const controller = createButton(node, { loadingMessage: message, onPressedChange: press }); node.click(); expect(press).toHaveBeenCalledWith(true); controller.setLoading(true); await settle();
    controller.destroy(); expect(form.innerHTML).toBe(html); controller.setLoading(true); controller.setPressed(true); node.click(); expect(form.innerHTML).toBe(html); expect(press).toHaveBeenCalledTimes(1);
  });
  it('[BUTTON-25] a button without aria-pressed is no toggle', () => {
    const node = mount('<button class="hw-button" type="button">Send</button>'), press = vi.fn(), controller = start(node, { onPressedChange: press });
    node.click(); controller.setPressed(true); expect(press).not.toHaveBeenCalled(); expect(node.hasAttribute('aria-pressed')).toBe(false); expect(controller.pressed).toBe(false);
  });
});
