import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createSummaryList, enhance } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
const warnings = (name: string) => warn.mock.calls.map(([message]: unknown[]) => String(message)).filter((message: string) => message.includes(name));

/** The documented markup, without the names, with the hooks of the controller. */
const markup = (attributes = '') => `<dl class="hw-summary-list" ${attributes}><div class="hw-summary-row" data-hw-item="name"><dt class="hw-summary-term">Full name</dt><dd class="hw-summary-value"><bdi>Sara Ali</bdi></dd>
  <dd class="hw-summary-actions"><a class="hw-link" href="#name" data-hw-action="change">Change</a><button type="button" class="hw-button" data-variant="link" data-hw-action="remove">Remove</button></dd></div>
  <div class="hw-summary-row" data-hw-item="phone"><dt class="hw-summary-term">Phone</dt><dd class="hw-summary-value" data-missing="true">Not provided</dd></div></dl>`;
function setup(source = markup('data-hw-action-label="{label}: {term}"')) { document.body.innerHTML = source; return document.querySelector<HTMLElement>('dl')!; }
const names = (root: Element) => [...root.querySelectorAll('a, button')].map(control => control.getAttribute('aria-label'));

it('[sl-markup] names the actions from the template and leaves the visible label and the rest of the list as written', () => {
  const root = setup(); const before = root.cloneNode(true) as HTMLElement; const list = createSummaryList(root);
  expect(names(root)).toEqual(['Change: Full name', 'Remove: Full name']); expect([...root.querySelectorAll('a, button')].map(control => control.textContent)).toEqual(['Change', 'Remove']);
  for (const control of root.querySelectorAll('a, button')) control.removeAttribute('aria-label');
  // The list can take focus when the last row with an action is removed.
  expect(root.getAttribute('tabindex')).toBe('-1'); root.removeAttribute('tabindex');
  expect(root.isEqualNode(before)).toBe(true); expect(warn).not.toHaveBeenCalled(); list.destroy();
});

it('[sl-list-focus] a list of links takes no focus; one whose buttons come later does', () => {
  const root = setup(markup('data-hw-action-label="{label}: {term}"').replace(/<button.*?<\/button>/u, '')); const list = createSummaryList(root); expect(root.hasAttribute('tabindex')).toBe(false);
  root.querySelector('.hw-summary-actions')!.insertAdjacentHTML('beforeend', '<button type="button" data-hw-action="remove">Remove</button>'); root.querySelector('button')!.click(); expect(root.getAttribute('tabindex')).toBe('-1');
  list.destroy(); expect(root.hasAttribute('tabindex')).toBe(false);
});

it('[sl-name] the option receives the action and the item and wins over the template; an authored name is kept', () => {
  const root = setup(); const link = root.querySelector('a')!; link.innerHTML = 'Change<span class="hw-sr-only"> full name</span>';
  const getActionLabel = vi.fn((action: { label: string }, item: { term: string }) => `${action.label} ${item.term.toLowerCase()}`);
  const list = createSummaryList(root, { getActionLabel });
  expect(names(root)).toEqual([null, 'Remove full name']); expect(getActionLabel.mock.calls).toEqual([[{ value: 'remove', label: 'Remove', href: undefined }, { id: 'name', term: 'Full name', value: 'Sara Ali' }]]);
  list.destroy(); expect(names(root)).toEqual([null, null]);
});

it('[sl-action] a button reports the item and the action once through the event and the option; a link stays a link', () => {
  const root = setup(); const events: unknown[] = []; const onAction = vi.fn();
  document.body.addEventListener('hw:change', event => events.push((event as CustomEvent).detail), { once: false });
  const list = createSummaryList(root, { onAction }); root.querySelector('a')!.click(); expect(onAction).not.toHaveBeenCalled();
  const button = root.querySelector('button')!; button.click();
  expect(onAction.mock.calls).toEqual([[{ item: 'name', action: 'remove' }]]); expect(events).toEqual([{ action: { item: 'name', action: 'remove' } }]);
  button.setAttribute('aria-disabled', 'true'); button.click(); expect(onAction).toHaveBeenCalledTimes(1); button.removeAttribute('aria-disabled');
  list.destroy(); button.click(); expect(onAction).toHaveBeenCalledTimes(1);
});

it('[sl-focus] when the application removes the row, focus moves to the same action of the next row, else the previous one, else to the list', () => {
  const row = (id: string) => `<div class="hw-summary-row" data-hw-item="${id}"><dt class="hw-summary-term">${id}</dt><dd class="hw-summary-value"><bdi>${id}</bdi></dd><dd class="hw-summary-actions"><button type="button" data-hw-action="change">Change</button><button type="button" data-hw-action="remove">Remove</button></dd></div>`;
  const root = setup(`<dl class="hw-summary-list" data-hw-action-label="{label} {term}">${['a', 'b', 'c'].map(row).join('')}</dl><input>`);
  const remove = (id: string) => root.querySelector(`[data-hw-item=${id}]`)!.remove();
  const list = createSummaryList(root, { onAction: ({ item, action }) => { if (action === 'remove' && item !== 'c') remove(item); } });
  const button = (name: string) => root.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
  const press = (name: string) => { button(name).focus(); button(name).click(); return document.activeElement; };
  expect(press('Change a')).toBe(button('Change a')); expect(press('Remove a')).toBe(button('Remove b')); expect(press('Remove b')).toBe(button('Remove c'));
  // A row that leaves later is followed by refresh(); the list then takes focus.
  expect(press('Remove c')).toBe(button('Remove c')); remove('c'); list.refresh(); expect(document.activeElement).toBe(root); expect(root.tabIndex).toBe(-1);
  list.destroy(); expect(root.hasAttribute('tabindex')).toBe(false);
});

it('[sl-refresh] rows added later report at once and are named by refresh()', () => {
  const root = setup(); const onAction = vi.fn(); const list = createSummaryList(root, { onAction });
  root.insertAdjacentHTML('beforeend', '<div class="hw-summary-row" data-hw-item="email"><dt class="hw-summary-term">Email</dt><dd class="hw-summary-value"><bdi>a@example.org</bdi></dd><dd class="hw-summary-actions"><button type="button" class="hw-button" data-hw-action="remove">Remove</button></dd></div>');
  root.querySelector('dt')!.textContent = 'Name'; list.refresh();
  expect(names(root)).toEqual(['Change: Name', 'Remove: Name', 'Remove: Email']);
  root.querySelectorAll('button')[1]!.click(); expect(onAction).toHaveBeenCalledWith({ item: 'email', action: 'remove' });
  list.destroy(); expect(names(root)).toEqual([null, null, null]);
});

it('[sl-missing-text] without a template or option the visible label stays the name and one warning is given; a row without an id reports nothing', () => {
  const root = setup(markup()); const onAction = vi.fn(); const list = createSummaryList(root, { onAction });
  expect(names(root)).toEqual([null, null]); expect(warnings('"getActionLabel"')).toEqual([expect.stringMatching(/^Hawiyah: SummaryList requires "getActionLabel" when an item has actions/)]);
  root.querySelector('div')!.removeAttribute('data-hw-item'); root.querySelector('button')!.click(); root.querySelector('button')!.click();
  expect(onAction).not.toHaveBeenCalled(); expect(warnings('data-hw-item')).toHaveLength(1); list.destroy();
});

it('[sl-label-in-name] a written or authored name without the visible label is reported once', () => {
  const root = setup(); createSummaryList(root, { getActionLabel: () => 'Edit' }).destroy(); expect(warnings('does not contain the visible label')).toHaveLength(1);
  resetTextWarnings(); warn.mockClear(); root.querySelector('a')!.setAttribute('aria-label', 'Edit name'); createSummaryList(root).destroy(); expect(warnings('does not contain the visible label')).toHaveLength(1);
});

it('[sl-distinct-name] one name for the actions of two rows is reported once, whether generated or authored; a name that moved to another row is not', () => {
  const row = (term: string, action = '<a class="hw-link" href="#x">Change</a>') => `<div class="hw-summary-row"><dt class="hw-summary-term">${term}</dt><dd class="hw-summary-value">x</dd><dd class="hw-summary-actions">${action}</dd></div>`;
  const root = setup(`<dl class="hw-summary-list" data-hw-action-label="{label} {term}">${row('name')}${row('phone')}</dl>`), list = createSummaryList(root), [first, second] = [...root.querySelectorAll('dt')];
  first!.textContent = 'phone'; second!.textContent = 'fax'; list.refresh(); expect(names(root)).toEqual(['Change phone', 'Change fax']); expect(warn).not.toHaveBeenCalled();
  second!.textContent = 'phone'; list.refresh(); list.refresh(); list.destroy(); expect(warnings('to actions of more than one row')).toEqual([expect.stringContaining('"getActionLabel" gives the name "Change phone"')]);
  for (const authored of ['<a href="#x" aria-label="Change it">Change</a>', '<a href="#x">Change<span class="hw-sr-only"> it</span></a>']) {
    resetTextWarnings(); warn.mockClear(); createSummaryList(setup(`<dl class="hw-summary-list">${row('name', authored)}${row('phone', authored)}</dl>`)).destroy();
    expect(warnings('gives the name "Change it" to actions of more than one row')).toHaveLength(1);
  }
});

it('[sl-cleanup] [sl-rtl] enhance() binds the Arabic list once, and cleanup restores the markup so that it can be enhanced again', () => {
  const root = setup('<dl dir="rtl" class="hw-summary-list" data-hw="summary-list" data-hw-action-label="{label} {term}"><div class="hw-summary-row" data-hw-item="email"><dt class="hw-summary-term">البريد الإلكتروني</dt><dd class="hw-summary-value"><bdi>sara@example.org</bdi></dd><dd class="hw-summary-actions"><button type="button" class="hw-button" data-hw-action="change">تغيير</button></dd></div></dl>');
  const before = root.cloneNode(true); const listener = vi.fn(); root.addEventListener('hw:change', listener);
  for (let turn = 1; turn <= 2; turn++) {
    const cleanup = enhance(document.body); expect(names(root)).toEqual(['تغيير البريد الإلكتروني']);
    root.querySelector('button')!.click(); expect(listener).toHaveBeenCalledTimes(turn); cleanup(); expect(root.isEqualNode(before)).toBe(true);
  }
});
