import { afterEach, describe, expect, it } from 'vitest';
import { prepareToastDismissFocus } from '../src/internal.js';

afterEach(() => { document.body.replaceChildren(); });
const toast = (id: string, controls = '<button data-hw-dismiss>Dismiss</button>') => `<article data-hw-toast="${id}"><p>${id}</p>${controls}</article>`;
function setup(...toasts: string[]) { document.body.innerHTML = `<input id="field"><section class="hw-toast-region" tabindex="-1">${toasts.join('')}</section>`; return document.querySelector<HTMLElement>('.hw-toast-region')!; }
const find = (id: string) => document.querySelector<HTMLElement>(`[data-hw-toast="${id}"]`)!;
const button = (id: string, selector = '[data-hw-dismiss]') => find(id).querySelector<HTMLElement>(selector)!;
const press = (region: HTMLElement, id: string, selector?: string) => { button(id, selector).focus(); return prepareToastDismissFocus(region, find(id)); };

describe('prepareToastDismissFocus', () => {
  it('[TOAST-FOCUS-01] goes to the next message, then to the one before, then to the region', () => {
    const region = setup(toast('a'), toast('b'), toast('c'));
    for (const [id, next] of [['b', button('c')], ['c', button('a')], ['a', region]] as const) { const settle = press(region, id); find(id).remove(); settle(); expect(document.activeElement).toBe(next); }
  });
  it('[TOAST-FOCUS-02] waits for an application that takes the message away later, and acts once', () => {
    const region = setup(toast('a'), toast('b'), toast('c')); const settle = press(region, 'a');
    settle(); expect(document.activeElement).toBe(button('a')); find('a').remove(); settle(); expect(document.activeElement).toBe(button('b'));
    find('b').remove(); settle(); expect(document.activeElement).toBe(document.body);
  });
  it('[TOAST-FOCUS-03] leaves a focus that somebody has placed elsewhere, before the message goes or while it goes', () => {
    const region = setup(toast('a'), toast('b')); const field = document.querySelector<HTMLElement>('#field')!;
    const moved = press(region, 'a'); field.focus(); moved(); field.blur(); find('a').remove(); moved(); expect(document.activeElement).toBe(document.body);
    const taken = press(region, 'b'); find('b').remove(); field.focus(); taken(); expect(document.activeElement).toBe(field);
  });
  it('[TOAST-FOCUS-04] waits for a dialog that asks first', () => {
    const region = setup(toast('a'), toast('b')); const dialog = document.createElement('dialog'); dialog.open = true; dialog.innerHTML = '<button>Yes</button>'; document.body.append(dialog);
    const settle = press(region, 'a'); dialog.querySelector('button')!.focus(); settle(); find('a').remove(); settle(); expect(document.activeElement).toBe(dialog.querySelector('button'));
    dialog.open = false; dialog.dispatchEvent(new Event('close')); expect(document.activeElement).toBe(button('b'));
  });
  it('[TOAST-FOCUS-05] reaches a message that has come in place of the last one, and the action of a message that cannot be dismissed', () => {
    const region = setup(toast('a')); const settle = press(region, 'a'); find('a').remove(); region.insertAdjacentHTML('beforeend', toast('b', '<button data-hw-toast-action>Undo</button>') + toast('c')); settle();
    expect(document.activeElement).toBe(button('b', '[data-hw-toast-action]'));
  });
  it('[TOAST-FOCUS-06] a message that comes back under its id in a new element keeps its place, and a region inside a message is not touched', () => {
    const region = setup(toast('a'), toast('b')); const settle = press(region, 'a'); find('a').replaceWith(find('a').cloneNode(true)); settle(); expect(document.activeElement).toBe(document.body);
    const outer = setup(`<article data-hw-toast="a"><button data-hw-dismiss>Dismiss</button></article><article data-hw-toast="b"><section class="hw-toast-region">${toast('inner')}</section></article>`);
    const next = press(outer, 'a'); find('a').remove(); next(); expect(document.activeElement).toBe(outer);
  });
});
