// Alert: its markup, the name of a page notice and the focus after it has gone. The ids are those of the other adapters.
// ALERT-01 to ALERT-03 stand in feedback-status.test.ts, the server render in ssr.test.ts.
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';
import { alertMarkup, alertShape } from '../../core/test/fixtures/alert-markup';
import type { AlertCase } from '../../core/test/fixtures/alert-markup';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

const details = '<a hwLink hwAlertActions href="/status">Details</a>', close = 'closeLabel="Close" (dismissed)="close()"', state = { close: () => undefined };
const cases: Record<AlertCase, string> = {
  plain: '<hw-alert id="m"><p>Saved</p></hw-alert>',
  titled: '<hw-alert id="m" tone="danger" title="Not sent"><p>Try again later.</p></hw-alert>',
  heading: '<hw-alert id="m" tone="success" [headingLevel]="3"><ng-container ngProjectAs="[hwAlertTitle]">Request <bdi>HW-1024</bdi> was returned</ng-container><p>Add the missing page.</p></hw-alert>',
  word: '<hw-alert id="m" tone="warning" toneLabel="Warning:" title="The service stops at 22:00" />',
  'other icon': '<hw-alert id="m" tone="neutral" variant="outline" icon="calendar-03"><p>Closed on Friday</p></hw-alert>',
  'no icon': '<hw-alert id="m" tone="neutral" [icon]="false"><p>Closed on Friday</p></hw-alert>',
  actions: `<hw-alert id="m" tone="danger" size="sm" ${close}><p>The list could not be loaded.</p><button hwButton hwAlertActions variant="secondary" size="sm">Try again</button>${details}</hw-alert>`,
  page: `<hw-alert id="m" tone="warning" placement="page" title="The service stops at 22:00" ${close}><p>It opens again on Sunday.</p>${details}</hw-alert>`,
  'page without a title': '<hw-alert id="m" tone="neutral" placement="page" size="sm" [icon]="false" [headingLevel]="2" title=""><p>This service is new.</p></hw-alert>',
  'page with a name': '<hw-alert id="m" placement="page" [headingLevel]="1" title="New opening hours" aria-label="Notice" />',
};
it.each(Object.keys(alertMarkup) as AlertCase[])('[ALERT-04] prints the markup of every adapter: %s', name => {
  const warnings = missingTextWarnings(); page(cases[name], state);
  expect(alertShape($('.hw-alert'))).toBe(alertShape(alertMarkup[name])); expect(warnings).toEqual([]);
});

it('[ALERT-05] the title names a page notice by a generated id, follows what the application gives, and its attributes win', () => {
  const { root, update } = page(`<hw-alert placement="page" [title]="title" /><hw-alert title="Second" /><hw-alert placement="page" title="Third" aria-labelledby="own" role="note" /><hw-alert placement="page" aria-labelledby="own" /><hw-alert [placement]="placement" tone="danger"><span hwAlertTitle>{{ projected }}</span></hw-alert>`, { title: 'First', projected: '', placement: 'page' as 'page' | 'inline' });
  const facts = () => [...root.children].map(alert => [alert.getAttribute('role'), alert.getAttribute('aria-labelledby')]), ids = [...root.querySelectorAll('.hw-alert-title')].map(title => title.id);
  expect(new Set(ids).size).toBe(5); expect(ids.every(id => id.endsWith('-title') && id.length > 6)).toBe(true);
  expect(facts()).toEqual([['region', ids[0]], ['status', null], ['note', 'own'], ['region', 'own'], [null, null]]);
  update({ title: '', projected: 'Now with a title' }); expect(facts()).toEqual([[null, null], ['status', null], ['note', 'own'], ['region', 'own'], ['region', ids[4]]]);
  update({ placement: 'inline' }); expect(facts()[4]).toEqual(['alert', null]); expect(root.querySelector('hw-alert:last-child .hw-alert-title')!.localName).toBe('p');
});

const settled = () => new Promise(done => setTimeout(done, 60));
const closing = (focus: string, more = '') => `<section><h2 #heading>Requests</h2>@if (shown) {<hw-alert title="Saved" closeLabel="Close" (dismissed)="remove()" ${focus}><button hwButton hwAlertActions size="sm" (click)="remove()">Undo</button></hw-alert>}<input>${more}</section>`;
function view(template: string, later = false) {
  const made = page(template, { shown: true, removals: 0, remove: () => {} });
  made.state.remove = () => { made.state.removals++; if (later) setTimeout(() => made.update({ shown: false }), 30); else made.update({ shown: false }); };
  return made;
}
const click = (selector: string) => { $(selector).focus(); $(selector).click(); };
it.each([['at once', false], ['later', true]])('[ALERT-06] when the alert has gone after a press in it, %s, the focus goes to finalFocus', async (_, later) => {
  for (const name of ['.hw-alert-dismiss', '.hw-alert-actions button']) {
    const { state, fixture } = view(closing('[finalFocus]="heading"'), later);
    click(name); if (later) { expect($('.hw-alert')).not.toBeNull(); expect(document.activeElement).toBe($(name)); }
    await settled(); expect(state.removals).toBe(1); expect($('.hw-alert')).toBeNull(); expect(document.activeElement).toBe($('h2'));
    // The heading is no stop for Tab, and no longer focusable when the focus has moved on.
    expect($('h2').getAttribute('tabindex')).toBe('-1'); $('input').focus(); expect($('h2').hasAttribute('tabindex')).toBe(false);
    fixture.destroy(); document.body.replaceChildren();
  }
});
it('[ALERT-07] without finalFocus the application places the focus, and a focus that has moved on stays where it is', async () => {
  const { fixture } = view(closing('')); click('.hw-alert-dismiss'); await settled(); expect(document.activeElement).toBe(document.body); fixture.destroy(); document.body.replaceChildren();
  view(closing('[finalFocus]="heading"'), true); click('.hw-alert-dismiss'); $('input').focus(); await settled(); expect($('.hw-alert')).toBeNull(); expect(document.activeElement).toBe($('input'));
});
it('[ALERT-08] finalFocus takes a function that is asked when the alert has gone', async () => {
  const made = page(`@if (shown) {<hw-alert closeLabel="Close" (dismissed)="remove()" [finalFocus]="target">Saved</hw-alert>}<button id="outside">Outside</button>`, { shown: true, asked: 0, remove: () => {}, target: (): HTMLElement | null => null });
  made.state.target = () => { made.state.asked++; expect($('.hw-alert')).toBeNull(); return $('#outside'); }; made.update();
  made.state.remove = () => { expect(made.state.asked).toBe(0); made.update({ shown: false }); };
  click('.hw-alert-dismiss'); await settled(); expect(document.activeElement).toBe($('#outside')); expect(made.state.asked).toBe(1);
});
