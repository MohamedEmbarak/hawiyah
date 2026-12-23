import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { HwSummaryListActionEvent, HwSummaryListItem } from '@hawiyah/angular';
import { attributesOf, markup, page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });

const items: HwSummaryListItem[] = [
  { id: 'name', term: 'Full name', value: 'Sara Ali', actions: [{ value: 'change', label: 'Change', href: '/name' }, { value: 'remove', label: 'Remove' }] },
  { id: 'phone', term: 'Phone' },
];
const name = (action: { label: string }, item: { term: string }) => `${action.label} ${item.term.toLowerCase()}`;
const texts = 'missingMessage="Not provided" [getActionLabel]="name"';
const expected = '<dl class="hw-summary-list" tabindex="-1"><div class="hw-summary-row"><dt class="hw-summary-term">Full name</dt><dd class="hw-summary-value"><bdi>Sara Ali</bdi></dd>'
  + '<dd class="hw-summary-actions"><a class="hw-link" href="/name" aria-label="Change full name">Change</a><button type="button" class="hw-button" data-variant="link" data-hw-action="remove" aria-label="Remove full name">Remove</button></dd></div>'
  + '<div class="hw-summary-row"><dt class="hw-summary-term">Phone</dt><dd class="hw-summary-value" data-missing="true">Not provided</dd></div></dl>';

it('[sl-markup] renders the documented dl, isolates a value in bdi and states a missing one in text', () => {
  const { root } = page(`<hw-summary-list [items]="items" ${texts} (action)="last = $event" />`, { items, name, last: undefined });
  expect(markup(root.querySelector('dl')!)).toBe(markup(expected));
});

it('[sl-root] forwards the three aria attributes to the dl and keeps class and id on the host', () => {
  const { root } = page(`<p id="note">Note</p><hw-summary-list class="own" id="answers" aria-label="Answers" aria-describedby="note" [items]="[]" ${texts} />`, { name });
  const host = root.querySelector('hw-summary-list')!; expect([host.className, host.id, host.getAttribute('aria-label'), host.getAttribute('aria-describedby')]).toEqual(['own', 'answers', null, null]);
  expect(attributesOf(root.querySelector('dl')!)).toEqual({ class: 'hw-summary-list', 'aria-label': 'Answers', 'aria-describedby': 'note' });
});

it('[sl-action] a button reports the item and the action once; it exists only while a listener is bound, a link always', () => {
  const events: HwSummaryListActionEvent[] = [];
  const { root } = page(`<hw-summary-list [items]="items" ${texts} (action)="events.push($event)" />`, { items, name, events });
  root.querySelector('a')!.addEventListener('click', event => event.preventDefault());
  root.querySelector('a')!.click(); expect(events).toEqual([]);
  root.querySelector('button')!.click(); expect(events).toEqual([{ item: 'name', action: 'remove' }]);
  const { root: unbound } = page(`<hw-summary-list [items]="items" ${texts} /><hw-summary-list id="buttons" [items]="buttons" ${texts} />`, { items, name, buttons: [{ id: 'a', term: 'A', value: 'a', actions: [{ value: 'remove', label: 'Remove' }] }] });
  expect(unbound.querySelector('button')).toBeNull(); expect(unbound.querySelectorAll('.hw-summary-actions a')).toHaveLength(1); expect(unbound.querySelector('#buttons .hw-summary-actions')).toBeNull();
});

it('[sl-focus] when the application removes the row, focus moves to the same action of the next row, else the previous one, else to the list', () => {
  const people: HwSummaryListItem[] = ['a', 'b', 'c'].map(id => ({ id, term: id.toUpperCase(), value: id, actions: [{ value: 'change', label: 'Change' }, { value: 'remove', label: 'Remove' }] }));
  const { root, state, update } = page(`<hw-summary-list [items]="items" ${texts} (action)="act($event)" />`, { name, items: people, act(this: { items: HwSummaryListItem[] }, { item, action }: HwSummaryListActionEvent) { if (action === 'remove' && item !== 'c') this.items = this.items.filter(row => row.id !== item); } });
  const button = (label: string) => root.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const press = (label: string) => { button(label).focus(); button(label).click(); update(); return document.activeElement; };
  expect(press('Change a')).toBe(button('Change a')); expect(press('Remove a')).toBe(button('Remove b')); expect(press('Remove b')).toBe(button('Remove c'));
  // The row may leave later, for example after a confirmation; the list then takes focus.
  expect(press('Remove c')).toBe(button('Remove c')); state.items = []; update(); expect(document.activeElement).toBe(root.querySelector('dl')); expect(root.querySelector('dl')!.tabIndex).toBe(-1);
});

it('[sl-focus] focus that the reader or the application placed elsewhere stays there', () => {
  const people: HwSummaryListItem[] = ['a', 'b', 'c'].map(id => ({ id, term: id.toUpperCase(), value: id, actions: [{ value: 'change', label: 'Change' }, { value: 'remove', label: 'Remove' }] }));
  const { root, update } = page(`<input><hw-summary-list [items]="items" ${texts} (action)="last = $event" />`, { name, items: people, last: undefined });
  const button = root.querySelector<HTMLButtonElement>('button[aria-label="Remove b"]')!; button.focus(); button.click(); root.querySelector('input')!.focus();
  update({ items: people.filter(row => row.id !== 'b') }); expect(document.activeElement).toBe(root.querySelector('input'));
});

it('[sl-rich] itemTemplate shows the value: it receives item and index and is not wrapped in bdi; an item without a value stays missing', () => {
  const { root } = page(`<ng-template #value let-item let-index="index"><ul><li>{{ index }} {{ item.value }}</li></ul></ng-template><hw-summary-list [items]="items" [itemTemplate]="value" ${texts} />`, { name, items: [{ id: 'files', term: 'Files', value: 'plan.pdf' }, { id: 'blank', term: 'Blank', value: '  ' }] });
  expect([...root.querySelectorAll('.hw-summary-value')].map(value => markup(value))).toEqual(['<dd class="hw-summary-value"><ul><li>0 plan.pdf</li></ul></dd>', '<dd class="hw-summary-value" data-missing="true">Not provided</dd>']);
});

it('[sl-missing-text] a missing text renders nothing in its place and warns once', () => {
  const warnings = missingTextWarnings();
  const { root, update } = page(`<hw-summary-list [items]="items" />`, { items: [...items, { ...items[0]!, id: 'other' }] }); update({ items: [...items, { id: 'fax', term: 'Fax' }] });
  expect(root.querySelector('[data-missing]')!.textContent).toBe(''); expect(root.querySelector('a')!.hasAttribute('aria-label')).toBe(false); expect(root.querySelector('a')!.textContent).toBe('Change');
  expect(warnings).toHaveLength(2);
  expect(warnings).toEqual(expect.arrayContaining([expect.stringMatching(/^Hawiyah: hw-summary-list requires "missingMessage" when an item has no value/), expect.stringMatching(/^Hawiyah: hw-summary-list requires "getActionLabel" when an item has actions/)]));
});

it('[sl-label-in-name] a full name without the visible label is reported once and still used', () => {
  const warnings = missingTextWarnings();
  const { root } = page(`<hw-summary-list [items]="items" missingMessage="Not provided" [getActionLabel]="name" (action)="last = $event" />`, { items, name: () => 'Edit', last: undefined });
  expect(root.querySelector('a')!.getAttribute('aria-label')).toBe('Edit'); expect(warnings).toHaveLength(1); expect(warnings[0]).toContain('does not contain the visible label');
});

it('[sl-distinct-name] one name for the actions of two rows is reported once; a name that moved to another row is not', () => {
  const warnings = missingTextWarnings();
  const [first, second] = ['Full name', 'Phone'].map(term => ({ id: term, term, value: 'x', actions: [{ value: 'change', label: 'Change', href: '/x' }] })) as [HwSummaryListItem, HwSummaryListItem];
  const { root, update } = page(`<hw-summary-list [items]="items" ${texts} />`, { items: [first, second], name }); update({ items: [{ ...first, term: 'Phone' }, { ...second, term: 'Fax' }] });
  expect([...root.querySelectorAll('a')].map(link => link.getAttribute('aria-label'))).toEqual(['Change phone', 'Change fax']); expect(warnings).toEqual([]);
  for (const label of ['Change', 'Change it']) update({ name: () => label });
  expect(warnings).toEqual([expect.stringContaining('hw-summary-list "getActionLabel" gives the name "Change" to actions of more than one row')]);
});

it('[sl-rtl] Arabic answers keep the given direction and isolate Latin data', () => {
  const { root } = page(`<div dir="rtl"><hw-summary-list [items]="items" missingMessage="غير مدخل" [getActionLabel]="name" /></div>`, { name: (action: { label: string }, item: { term: string }) => `${action.label} ${item.term}`, items: [{ id: 'email', term: 'البريد الإلكتروني', value: 'sara@example.org', actions: [{ value: 'change', label: 'تغيير', href: '/email' }] }, { id: 'phone', term: 'الجوال' }] });
  expect(root.querySelector('bdi')!.textContent).toBe('sara@example.org'); expect(root.querySelector('a')!.getAttribute('aria-label')).toBe('تغيير البريد الإلكتروني');
  expect(root.querySelector('[data-missing]')!.textContent).toBe('غير مدخل'); expect(root.querySelector('dl')!.hasAttribute('dir')).toBe(false);
});

it('[sc-markup] a card is a section named by its heading, with the actions beside it and the content after', () => {
  const { root } = page(`<hw-summary-card title="Applicant"><a hwSummaryCardActions class="hw-link" href="/applicant">Change applicant</a><hw-summary-list [items]="[]" ${texts} /></hw-summary-card><hw-summary-card title="Two" [headingLevel]="2" aria-label="Own" />`, { name });
  const [first, second] = [...root.querySelectorAll('section')]; const id = first!.querySelector('h3')!.id;
  expect(root.querySelector('hw-summary-card')!.hasAttribute('title')).toBe(false); expect(first!.closest('hw-summary-card')!.childElementCount).toBe(1);
  expect(markup(first!).replace(/<\/?hw-summary-list[^>]*>/g, '')).toBe(markup(`<section class="hw-card hw-summary-card" aria-labelledby="${id}"><div class="hw-summary-card-header"><h3 class="hw-summary-card-title" id="${id}">Applicant</h3><div class="hw-summary-card-actions"><a hwsummarycardactions="" class="hw-link" href="/applicant">Change applicant</a></div></div><dl class="hw-summary-list"></dl></section>`));
  expect(second!.getAttribute('aria-label')).toBe('Own'); expect(second!.hasAttribute('aria-labelledby')).toBe(false); expect(second!.querySelector('h2')!.id).not.toBe(id);
  // The stylesheet hides an empty projected region.
  expect(second!.querySelector('.hw-summary-card-actions')!.matches(':empty')).toBe(true);
});

it('[sc-id] an id on the host stays there and gives the heading its own, as in the other adapters', () => {
  for (const id of ['id="applicant"', '[id]="id"', '[attr.id]="id"']) {
    const { root } = page(`<hw-summary-card ${id} title="Applicant" />`, { id: 'applicant' }), section = root.querySelector('section')!;
    expect([section.id, root.querySelector('h3')!.id, section.getAttribute('aria-labelledby')], id).toEqual(['', 'applicant-title', 'applicant-title']);
  }
});

it('[sc-missing-text] a card without a title renders no heading and no reference and warns once', () => {
  const warnings = missingTextWarnings();
  const { root, update } = page(`<hw-summary-card><p>Body</p></hw-summary-card><hw-summary-card />`); update();
  expect(root.querySelector('h1, h2, h3')).toBeNull(); expect(root.querySelector('section')!.hasAttribute('aria-labelledby')).toBe(false); expect(root.querySelector('section > p')!.textContent).toBe('Body');
  expect(warnings).toEqual([expect.stringMatching(/^Hawiyah: hw-summary-card requires "title"/)]);
  // A blank title is a missing one: the section refers to no heading that does not exist.
  expect(page(`<hw-summary-card title=" " />`).root.querySelector('section')!.hasAttribute('aria-labelledby')).toBe(false);
});
