// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { Alert, Button, Link } from '../src/index.js';
import { alertMarkup, alertShape } from '../../core/test/fixtures/alert-markup.js';
import type { AlertCase } from '../../core/test/fixtures/alert-markup.js';

// The ids are those of the other adapters. ALERT-01 to ALERT-03 stand in feedback-status-parity.test.ts.
let host: HTMLElement, app: App | undefined, warn: ReturnType<typeof vi.spyOn>;
const $ = <T extends Element = HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
const mount = (render: () => VNodeChild, make = createApp) => { app?.unmount(); app = make(defineComponent(() => render)); app.mount(host); };
const click = async (element: HTMLElement) => { element.focus(); element.click(); await nextTick(); };
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); host = document.createElement('div'); document.body.append(host); });
afterEach(() => { app?.unmount(); app = undefined; document.body.replaceChildren(); warn.mockRestore(); });

const details = () => h(Link, { href: '/status' }, () => 'Details'), close = { onDismiss: () => undefined, closeLabel: 'Close' };
const cases: Record<AlertCase, () => VNodeChild> = {
  plain: () => h(Alert, { id: 'm' }, () => h('p', 'Saved')),
  titled: () => h(Alert, { id: 'm', tone: 'danger', title: 'Not sent' }, () => h('p', 'Try again later.')),
  heading: () => h(Alert, { id: 'm', tone: 'success', headingLevel: 3, title: 'The slot wins' }, { title: () => ['Request ', h('bdi', 'HW-1024'), ' was returned'], default: () => h('p', 'Add the missing page.') }),
  word: () => h(Alert, { id: 'm', tone: 'warning', toneLabel: 'Warning:', title: 'The service stops at 22:00' }, { title: () => false, actions: () => [false] }),
  'other icon': () => h(Alert, { id: 'm', tone: 'neutral', variant: 'outline', icon: 'calendar-03' }, () => h('p', 'Closed on Friday')),
  'no icon': () => h(Alert, { id: 'm', tone: 'neutral', icon: false }, () => h('p', 'Closed on Friday')),
  actions: () => h(Alert, { id: 'm', tone: 'danger', size: 'sm', ...close }, { default: () => h('p', 'The list could not be loaded.'), actions: () => [h(Button, { variant: 'secondary', size: 'sm' }, () => 'Try again'), details()] }),
  page: () => h(Alert, { id: 'm', tone: 'warning', placement: 'page', title: 'The service stops at 22:00', ...close }, { default: () => h('p', 'It opens again on Sunday.'), actions: details }),
  'page without a title': () => h(Alert, { id: 'm', tone: 'neutral', placement: 'page', size: 'sm', icon: false, headingLevel: 2, title: '' }, () => h('p', 'This service is new.')),
  'page with a name': () => h(Alert, { id: 'm', placement: 'page', headingLevel: 1, title: 'New opening hours', 'aria-label': 'Notice' }),
};
it.each(Object.keys(alertMarkup) as AlertCase[])('[ALERT-04] prints the markup of every adapter: %s', name => {
  mount(cases[name]); expect(alertShape($('.hw-alert'))).toBe(alertShape(alertMarkup[name])); expect(warn).not.toHaveBeenCalled();
});

it('[ALERT-05] the title names a page notice by a generated id, on the server as in the browser, and the attributes of the application win', async () => {
  const view = () => h('div', [h(Alert, { placement: 'page', title: 'First' }), h(Alert, { title: 'Second' }), h(Alert, { placement: 'page', title: 'Third', 'aria-labelledby': 'own', role: 'note' }), h(Alert, { placement: 'page', 'aria-labelledby': 'own' })]);
  host.innerHTML = await renderToString(createSSRApp(defineComponent(() => view))); const server = host.innerHTML;
  mount(view, createSSRApp); await nextTick(); expect(host.innerHTML).toBe(server); expect(warn).not.toHaveBeenCalled();
  const ids = [...host.querySelectorAll('.hw-alert-title')].map(title => title.id);
  expect(new Set(ids).size).toBe(3); expect(ids.every(id => id.endsWith('-title') && id.length > 6)).toBe(true);
  expect([...host.querySelectorAll('.hw-alert')].map(alert => [alert.getAttribute('role'), alert.getAttribute('aria-labelledby')])).toEqual([['region', ids[0]], ['status', null], ['note', 'own'], ['region', 'own']]);
});

const settled = () => new Promise(done => setTimeout(done, 60));
function page({ focus = true, later = false } = {}) {
  const shown = ref(true), heading = ref<HTMLElement>(), seen = vi.fn();
  const remove = () => { seen(); if (later) setTimeout(() => { shown.value = false; }, 30); else shown.value = false; };
  mount(() => h('section', [h('h2', { ref: heading }, 'Requests'), shown.value && h(Alert, { title: 'Saved', onDismiss: remove, closeLabel: 'Close', finalFocus: focus ? () => heading.value ?? null : undefined }, { actions: () => h(Button, { size: 'sm', onClick: remove }, () => 'Undo') }), h('input')]));
  return seen;
}
it.each([['at once', false], ['later', true]])('[ALERT-06] when the alert has gone after a press in it, %s, the focus goes to finalFocus', async (_, later) => {
  for (const name of ['.hw-alert-dismiss', '.hw-alert-actions button']) {
    const seen = page({ later }); await click($(name)); if (later) { expect($('.hw-alert')).not.toBeNull(); expect(document.activeElement).toBe($(name)); }
    await settled(); expect(seen).toHaveBeenCalledTimes(1); expect($('.hw-alert')).toBeNull(); expect(document.activeElement).toBe($('h2'));
    // The heading is no stop for Tab, and no longer focusable when the focus has moved on.
    expect($('h2').getAttribute('tabindex')).toBe('-1'); $('input').focus(); expect($('h2').hasAttribute('tabindex')).toBe(false);
  }
});
it('[ALERT-07] without finalFocus the application places the focus, and a focus that has moved on stays where it is', async () => {
  page({ focus: false }); await click($('.hw-alert-dismiss')); await settled(); expect(document.activeElement).toBe(document.body);
  page({ later: true }); await click($('.hw-alert-dismiss')); $('input').focus(); await settled(); expect($('.hw-alert')).toBeNull(); expect(document.activeElement).toBe($('input'));
});
it('[ALERT-08] finalFocus takes an element too, and the listener of the application stays', async () => {
  const outside = document.createElement('button'), capture = vi.fn(), shown = ref(true); document.body.append(outside);
  mount(() => shown.value ? h(Alert, { onClickCapture: capture, onDismiss: () => { shown.value = false; }, closeLabel: 'Close', finalFocus: outside }, () => 'Saved') : null);
  await click($('.hw-alert-dismiss')); await settled(); expect(document.activeElement).toBe(outside); expect(capture).toHaveBeenCalledTimes(1);
});
