import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, ref } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { SummaryCard, SummaryList } from '../src/index.js';
import type { SummaryListActionEvent, SummaryListItem } from '../src/index.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(render: () => VNodeChild) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render }); apps.push(app); app.mount(container); return container;
}
const warnings = (name: string) => warn.mock.calls.map(([message]: unknown[]) => String(message)).filter((message: string) => message.startsWith('Hawiyah:') && message.includes(`"${name}"`));

const items: SummaryListItem[] = [
  { id: 'name', term: 'Full name', value: 'Sara Ali', actions: [{ value: 'change', label: 'Change', href: '/name' }, { value: 'remove', label: 'Remove' }] },
  { id: 'phone', term: 'Phone' },
];
const texts = { missingMessage: 'Not provided', getActionLabel: (action: { label: string }, item: { term: string }) => `${action.label} ${item.term.toLowerCase()}` };
const markup = '<dl class="hw-summary-list" tabindex="-1"><div class="hw-summary-row"><dt class="hw-summary-term">Full name</dt><dd class="hw-summary-value"><bdi>Sara Ali</bdi></dd>'
  + '<dd class="hw-summary-actions"><a class="hw-link" href="/name" aria-label="Change full name">Change</a><button type="button" class="hw-button" data-variant="link" data-hw-action="remove" aria-label="Remove full name">Remove</button></dd></div>'
  + '<div class="hw-summary-row"><dt class="hw-summary-term">Phone</dt><dd class="hw-summary-value" data-missing="true">Not provided</dd></div></dl>';
/** Vue leaves a comment where a conditional child is absent; it is not part of the contract. */
const html = (container: Element) => container.innerHTML.replace(/<!--.*?-->/g, '');

it('[sl-markup] renders the documented dl, isolates a value in bdi and states a missing one in text', () => {
  const container = mount(() => h(SummaryList, { ...texts, items, onAction: () => {} }));
  expect(html(container)).toBe(markup); expect(warn).not.toHaveBeenCalled();
});

it('[sl-root] passes class and native attributes to the dl', () => {
  const list = mount(() => h(SummaryList, { ...texts, items, class: 'own', id: 'answers' })).querySelector('dl')!;
  expect([[...list.classList].sort(), list.id]).toEqual([['hw-summary-list', 'own'], 'answers']);
});

it('[sl-action] a button reports the item and the action once; it exists only while the listener is bound, a link always', async () => {
  const onAction = vi.fn<(event: SummaryListActionEvent) => void>(); const bound = ref(true);
  const container = mount(() => h(SummaryList, { ...texts, items, ...(bound.value ? { onAction } : {}) }));
  container.querySelector('a')!.addEventListener('click', event => event.preventDefault());
  container.querySelector('a')!.click(); expect(onAction).not.toHaveBeenCalled();
  container.querySelector('button')!.click(); expect(onAction.mock.calls).toEqual([[{ item: 'name', action: 'remove' }]]);
  bound.value = false; await nextTick();
  expect(container.querySelector('button')).toBeNull(); expect(container.querySelectorAll('.hw-summary-actions a')).toHaveLength(1);
  expect(mount(() => h(SummaryList, { ...texts, items: [{ id: 'a', term: 'A', value: 'a', actions: [{ value: 'remove', label: 'Remove' }] }] })).querySelector('.hw-summary-actions')).toBeNull();
});

it('[sl-focus] when the application removes the row, focus moves to the same action of the next row, else the previous one, else to the list', async () => {
  const people = ref<SummaryListItem[]>(['a', 'b', 'c'].map(id => ({ id, term: id.toUpperCase(), value: id, actions: [{ value: 'change', label: 'Change' }, { value: 'remove', label: 'Remove' }] })));
  const remove = (id: string) => { people.value = people.value.filter(row => row.id !== id); };
  const container = mount(() => h(SummaryList, { ...texts, items: people.value, onAction: ({ item, action }: SummaryListActionEvent) => { if (action === 'remove' && item !== 'c') remove(item); } }));
  const button = (name: string) => container.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
  const press = async (name: string) => { button(name).focus(); button(name).click(); await nextTick(); return document.activeElement; };
  expect(await press('Change a')).toBe(button('Change a')); expect(await press('Remove a')).toBe(button('Remove b')); expect(await press('Remove b')).toBe(button('Remove c'));
  // The row may leave later, for example after a confirmation; the list then takes focus.
  expect(await press('Remove c')).toBe(button('Remove c')); remove('c'); await nextTick(); expect(document.activeElement).toBe(container.querySelector('dl')); expect(container.querySelector('dl')!.tabIndex).toBe(-1);
});

it('[sl-focus] focus that the reader or the application placed elsewhere stays there', async () => {
  const people = ref<SummaryListItem[]>(['a', 'b', 'c'].map(id => ({ id, term: id.toUpperCase(), value: id, actions: [{ value: 'change', label: 'Change' }, { value: 'remove', label: 'Remove' }] })));
  const container = mount(() => [h('input'), h(SummaryList, { ...texts, items: people.value, onAction: () => {} })]);
  const button = container.querySelector<HTMLButtonElement>('button[aria-label="Remove b"]')!; button.focus(); button.click(); container.querySelector('input')!.focus();
  people.value = people.value.filter(row => row.id !== 'b'); await nextTick(); expect(document.activeElement).toBe(container.querySelector('input'));
});

it('[sl-rich] the item slot shows the value: it receives item and index and is not wrapped in bdi; an item without a value stays missing', () => {
  const container = mount(() => h(SummaryList, { ...texts, items: [{ id: 'files', term: 'Files', value: 'plan.pdf' }, { id: 'blank', term: 'Blank', value: '  ' }] }, { item: ({ item, index }: { item: SummaryListItem; index: number }) => h('ul', h('li', `${index} ${item.value}`)) }));
  expect([...container.querySelectorAll('.hw-summary-value')].map(value => html(value))).toEqual(['<ul><li>0 plan.pdf</li></ul>', 'Not provided']);
});

it('[sl-missing-text] a missing text renders nothing in its place and warns once', async () => {
  const many = ref([...items, { ...items[0]!, id: 'other' }]);
  const container = mount(() => h(SummaryList as never, { items: many.value })); many.value = [...many.value, { id: 'fax', term: 'Fax' }]; await nextTick();
  expect(container.querySelector('[data-missing]')!.textContent).toBe(''); expect(container.querySelector('a')!.hasAttribute('aria-label')).toBe(false); expect(container.querySelector('a')!.textContent).toBe('Change');
  expect(warnings('missingMessage')).toEqual([expect.stringMatching(/^Hawiyah: SummaryList requires "missingMessage" when an item has no value/)]);
  expect(warnings('getActionLabel')).toEqual([expect.stringMatching(/^Hawiyah: SummaryList requires "getActionLabel" when an item has actions/)]);
});

it('[sl-label-in-name] a full name without the visible label is reported once and still used', () => {
  const container = mount(() => h(SummaryList, { ...texts, getActionLabel: () => 'Edit', items, onAction: () => {} }));
  expect(container.querySelector('a')!.getAttribute('aria-label')).toBe('Edit'); expect(warnings('getActionLabel')).toHaveLength(1); expect(warnings('getActionLabel')[0]).toContain('does not contain the visible label');
});

it('[sl-distinct-name] one name for the actions of two rows is reported once; a name that moved to another row is not', async () => {
  const [name, phone] = ['Full name', 'Phone'].map(term => ({ id: term, term, value: 'x', actions: [{ value: 'change', label: 'Change', href: '/x' }] })) as [SummaryListItem, SummaryListItem];
  const items = ref([name, phone]), getActionLabel = ref(texts.getActionLabel); const container = mount(() => h(SummaryList, { ...texts, items: items.value, getActionLabel: getActionLabel.value }));
  items.value = [{ ...name, term: 'Phone' }, { ...phone, term: 'Fax' }]; await nextTick();
  expect([...container.querySelectorAll('a')].map(link => link.getAttribute('aria-label'))).toEqual(['Change phone', 'Change fax']); expect(warn).not.toHaveBeenCalled();
  for (const label of ['Change', 'Change it']) { getActionLabel.value = () => label; await nextTick(); }
  expect(warnings('getActionLabel')).toEqual([expect.stringContaining('gives the name "Change" to actions of more than one row')]);
});

it('[sl-rtl] Arabic answers keep the given direction and isolate Latin data', () => {
  const container = mount(() => h('div', { dir: 'rtl' }, h(SummaryList, { missingMessage: 'غير مدخل', getActionLabel: (action, item) => `${action.label} ${item.term}`, items: [{ id: 'email', term: 'البريد الإلكتروني', value: 'sara@example.org', actions: [{ value: 'change', label: 'تغيير', href: '/email' }] }, { id: 'phone', term: 'الجوال' }] })));
  expect(container.querySelector('bdi')!.textContent).toBe('sara@example.org'); expect(container.querySelector('a')!.getAttribute('aria-label')).toBe('تغيير البريد الإلكتروني');
  expect(container.querySelector('[data-missing]')!.textContent).toBe('غير مدخل'); expect(container.querySelector('dl')!.hasAttribute('dir')).toBe(false); expect(warn).not.toHaveBeenCalled();
});

it('[sc-markup] a card is a section named by its heading, with the actions beside it and the content after', () => {
  const container = mount(() => h(SummaryCard, { id: 'applicant', title: 'Applicant' }, { actions: () => h('a', { class: 'hw-link', href: '/applicant' }, 'Change applicant'), default: () => h(SummaryList, { ...texts, items: [] }) }));
  expect(html(container)).toBe('<section id="applicant" class="hw-card hw-summary-card" aria-labelledby="applicant-title"><div class="hw-summary-card-header"><h3 class="hw-summary-card-title" id="applicant-title">Applicant</h3><div class="hw-summary-card-actions"><a class="hw-link" href="/applicant">Change applicant</a></div></div><dl class="hw-summary-list"></dl></section>');
  const [first, second] = [...mount(() => [h(SummaryCard, { title: 'One', headingLevel: 2 }), h(SummaryCard, { title: 'Two', 'aria-label': 'Own' })]).querySelectorAll('section')];
  expect(first!.querySelector('h2')!.id).toBe(first!.getAttribute('aria-labelledby')); expect(first!.querySelector('.hw-summary-card-actions')).toBeNull();
  expect(second!.getAttribute('aria-label')).toBe('Own'); expect(second!.hasAttribute('aria-labelledby')).toBe(false); expect(second!.querySelector('h3')!.id).not.toBe(first!.querySelector('h2')!.id);
});

it('[sc-missing-text] a card without a title renders no heading and no reference and warns once', () => {
  const container = mount(() => [h(SummaryCard as never, null, () => h('p', 'Body')), h(SummaryCard as never, null, () => h('p', 'Body'))]);
  expect(html(container)).toBe('<section class="hw-card hw-summary-card"><p>Body</p></section>'.repeat(2)); expect(warnings('title')).toHaveLength(1);
  // A blank title is a missing one: the section refers to no heading that does not exist.
  expect(mount(() => h(SummaryCard, { title: ' ' })).querySelector('section')!.hasAttribute('aria-labelledby')).toBe(false);
});

it('[sl-ssr] renders on the server and hydrates without a mismatch', async () => {
  const onAction = vi.fn(); const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const page = { render: () => h(SummaryCard, { title: 'Applicant' }, { actions: () => h('a', { href: '/applicant' }, 'Change applicant'), default: () => h(SummaryList, { ...texts, items, onAction }) }) };
  const container = document.createElement('div'); document.body.append(container); container.innerHTML = await renderToString(createSSRApp(page));
  const button = container.querySelector('button')!, id = container.querySelector('h3')!.id;
  const app = createSSRApp(page); apps.push(app); app.mount(container); await nextTick();
  expect(warn).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.querySelector('button')).toBe(button); expect(container.querySelector('h3')!.id).toBe(id);
  button.click(); expect(onAction).toHaveBeenCalledWith({ item: 'name', action: 'remove' });
});
