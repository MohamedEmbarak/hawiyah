// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { createAlert, enhance } from '../src/index.js';
import type { AlertOptions } from '../src/index.js';
import { alertMarkup, alertShape } from '../../core/test/fixtures/alert-markup.js';
import type { AlertCase } from '../../core/test/fixtures/alert-markup.js';

// The ids are those of the other adapters.
let warn: ReturnType<typeof vi.spyOn>;
const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const closable = (markup: string) => markup.replaceAll('hw-alert-dismiss"', 'hw-alert-dismiss" data-hw-dismiss');
const alert = (attributes = '', button = '<button class="hw-button hw-alert-dismiss" data-variant="ghost" aria-label="Close" data-hw-dismiss></button>') => `<div class="hw-alert" data-hw="alert" data-tone="success" role="status" ${attributes}><div class="hw-alert-content"><div class="hw-alert-text">Saved</div><div class="hw-alert-actions"><button type="button" class="hw-button" data-size="sm" id="undo">Undo</button></div></div>${button}</div>`;
const mount = (markup: string) => { document.body.innerHTML = markup; return $('.hw-alert'); };
const press = (selector: string) => { $(selector).focus(); $(selector).click(); };
const settled = () => new Promise(done => setTimeout(done, 60));
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { document.body.replaceChildren(); warn.mockRestore(); });

it.each(Object.keys(alertMarkup) as AlertCase[])('[ALERT-04] the controller takes the markup of every adapter and leaves it as it is: %s', name => {
  const root = mount(closable(alertMarkup[name])), before = root.outerHTML, controller = createAlert(root, { finalFocus: () => null });
  expect(alertShape(root)).toBe(alertShape(alertMarkup[name])); controller.destroy(); expect(root.outerHTML).toBe(before); expect(warn).not.toHaveBeenCalled();
});

it('[ALERT-03] each press on the close button is reported once, by the option and by the event, and the alert stays until the application removes it', () => {
  const root = mount(alert()), onDismiss = vi.fn(), details: unknown[] = []; document.body.addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
  const controller = createAlert(root, { onDismiss }); expect($<HTMLButtonElement>('.hw-alert-dismiss').getAttribute('type')).toBe('button');
  press('.hw-alert-dismiss'); press('.hw-alert-dismiss'); press('#undo'); expect(onDismiss.mock.calls).toEqual([[], []]); expect(details).toEqual([{ dismiss: true }, { dismiss: true }]); expect(root.isConnected).toBe(true);
  controller.destroy(); press('.hw-alert-dismiss'); expect(onDismiss).toHaveBeenCalledTimes(2); expect($('.hw-alert-dismiss').hasAttribute('type')).toBe(false);
});

it('[TEXT-01] a close button without a name takes it from the markup, the option or enhance; without all three one warning asks for it', () => {
  const bare = '<button class="hw-button hw-alert-dismiss" data-hw-dismiss><span class="hw-icon" data-icon="cancel-01" aria-hidden="true"></span></button>', name = () => $('.hw-alert-dismiss').getAttribute('aria-label');
  const start = (attributes: string, options?: AlertOptions) => { const controller = createAlert(mount(alert(attributes, bare)), options), given = name(); controller.destroy(); expect(name()).toBeNull(); return given; };
  expect([start('data-hw-close-label="Hide"'), start('data-hw-close-label="Hide"', { closeLabel: 'Close it' })]).toEqual(['Hide', 'Close it']);
  mount(alert('', bare)); const end = enhance(document, { texts: { closeLabel: 'Close' } }); expect(name()).toBe('Close'); end(); expect(name()).toBeNull(); expect(warn).not.toHaveBeenCalled();
  createAlert(mount(alert('', '<button class="hw-button hw-alert-dismiss" data-hw-dismiss>Close</button>'))); expect(name()).toBeNull(); expect(warn).not.toHaveBeenCalled();
  expect(start('')).toBeNull(); expect(warn.mock.calls.map(call => String(call[0]))).toEqual([expect.stringMatching(/^Hawiyah: Alert requires "closeLabel" when the close button has no name/)]);
});

const page = (attributes = '') => `<section><h2 id="requests">Requests</h2>${alert(attributes)}<input></section>`;
it.each([['at once', 0], ['later', 30]])('[ALERT-06] when the alert has gone after a press in it, %s, the focus goes to the element that the markup or the option names', async (_, wait) => {
  for (const name of ['.hw-alert-dismiss', '#undo']) for (const [attributes, options] of [['data-hw-final-focus="#requests"', {}], ['data-hw-final-focus="input"', { finalFocus: () => $('h2') }], ['', { finalFocus: null }]] as [string, AlertOptions][]) {
    const root = mount(page(attributes)), controller = createAlert(root, options);
    const remove = () => { controller.destroy(); root.remove(); }; root.addEventListener('click', () => { if (wait) setTimeout(remove, wait); else remove(); });
    press(name); if (wait) { expect(root.isConnected).toBe(true); expect(document.activeElement).toBe($(name)); }
    await settled(); expect(root.isConnected).toBe(false); expect(document.activeElement).toBe(attributes ? $('h2') : document.body);
    if (attributes) { $('input').focus(); expect($('h2').hasAttribute('tabindex')).toBe(false); }
  }
});
it('[ALERT-07] the focus stays where it is when the reader has moved on, and while the alert stays', async () => {
  const root = mount(page('data-hw-final-focus="#requests"')); createAlert(root);
  press('.hw-alert-dismiss'); await settled(); expect(document.activeElement).toBe($('.hw-alert-dismiss'));
  $('input').focus(); root.remove(); await settled(); expect(document.activeElement).toBe($('input'));
});
it('[ALERT-08] a message without a close button is a mistake in the markup, unless it says where the focus goes', () => {
  expect(() => createAlert(mount(alert('', '')))).toThrow('[data-hw-dismiss]');
  expect(() => createAlert(mount(alert('data-hw-final-focus="body"', '')))).not.toThrow(); expect(() => createAlert(mount(alert('', '')), { finalFocus: document.body })).not.toThrow();
});
