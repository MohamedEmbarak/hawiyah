import { act, StrictMode, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { SummaryCard, SummaryList } from './src/index.js';
import type { SummaryListActionEvent, SummaryListItem } from './src/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
async function mount(node: ReactNode) {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  const render = (next: ReactNode) => act(() => root.render(next));
  await render(node); return { container, render };
}
const warnings = (name: string) => warn.mock.calls.map(([message]: unknown[]) => String(message)).filter((message: string) => message.includes(`"${name}"`));

const items: SummaryListItem[] = [
  { id: 'name', term: 'Full name', value: 'Sara Ali', actions: [{ value: 'change', label: 'Change', href: '/name' }, { value: 'remove', label: 'Remove' }] },
  { id: 'phone', term: 'Phone' },
];
const texts = { missingMessage: 'Not provided', getActionLabel: (action: { label: string }, item: { term: string }) => `${action.label} ${item.term.toLowerCase()}` };
const markup = '<dl class="hw-summary-list" tabindex="-1"><div class="hw-summary-row"><dt class="hw-summary-term">Full name</dt><dd class="hw-summary-value"><bdi>Sara Ali</bdi></dd>'
  + '<dd class="hw-summary-actions"><a class="hw-link" href="/name" aria-label="Change full name">Change</a><button type="button" class="hw-button" data-variant="link" data-hw-action="remove" aria-label="Remove full name">Remove</button></dd></div>'
  + '<div class="hw-summary-row"><dt class="hw-summary-term">Phone</dt><dd class="hw-summary-value" data-missing="true">Not provided</dd></div></dl>';

it('[sl-markup] renders the documented dl, isolates a value in bdi and states a missing one in text', async () => {
  const { container } = await mount(<SummaryList {...texts} items={items} onAction={() => {}} />);
  expect(container.innerHTML).toBe(markup); expect(warn).not.toHaveBeenCalled();
});

it('[sl-root] passes className, native attributes and ref to the dl', async () => {
  const ref = vi.fn(); const { container } = await mount(<SummaryList {...texts} items={items} ref={ref} className="own" id="answers" />);
  const list = container.querySelector('dl')!;
  expect([list.className, list.id]).toEqual(['hw-summary-list own', 'answers']); expect(ref).toHaveBeenCalledWith(list);
});

it('[sl-action] a button reports the item and the action once; it exists only while the handler is bound, a link always', async () => {
  const onAction = vi.fn<(event: SummaryListActionEvent) => void>();
  const { container, render } = await mount(<SummaryList {...texts} items={items} onAction={onAction} />);
  container.querySelector('a')!.addEventListener('click', event => event.preventDefault());
  await act(() => container.querySelector('a')!.click()); expect(onAction).not.toHaveBeenCalled();
  await act(() => container.querySelector('button')!.click()); expect(onAction.mock.calls).toEqual([[{ item: 'name', action: 'remove' }]]);
  await render(<SummaryList {...texts} items={items} />);
  expect(container.querySelector('button')).toBeNull(); expect(container.querySelectorAll('.hw-summary-actions a')).toHaveLength(1);
  await render(<SummaryList {...texts} items={[{ id: 'a', term: 'A', value: 'a', actions: [{ value: 'remove', label: 'Remove' }] }]} />);
  expect(container.querySelector('.hw-summary-actions')).toBeNull();
});

it('[sl-focus] when the application removes the row, focus moves to the same action of the next row, else the previous one, else to the list', async () => {
  const people: SummaryListItem[] = ['a', 'b', 'c'].map(id => ({ id, term: id.toUpperCase(), value: id, actions: [{ value: 'change', label: 'Change' }, { value: 'remove', label: 'Remove' }] }));
  let removed: (id: string) => void = () => {};
  function Answers() { const [shown, setShown] = useState(people); removed = id => setShown(rows => rows.filter(row => row.id !== id)); return <SummaryList {...texts} items={shown} onAction={({ item, action }) => { if (action === 'remove' && item !== 'c') removed(item); }} />; }
  const { container } = await mount(<Answers />); const button = (name: string) => container.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
  const press = async (name: string) => { button(name).focus(); await act(() => button(name).click()); return document.activeElement; };
  expect(await press('Change a')).toBe(button('Change a')); expect(await press('Remove a')).toBe(button('Remove b')); expect(await press('Remove b')).toBe(button('Remove c'));
  // The row may leave later, for example after a confirmation; the list then takes focus.
  expect(await press('Remove c')).toBe(button('Remove c')); await act(() => removed('c')); expect(document.activeElement).toBe(container.querySelector('dl')); expect(container.querySelector('dl')!.tabIndex).toBe(-1);
});

it('[sl-focus] focus that the reader or the application placed elsewhere stays there', async () => {
  const people: SummaryListItem[] = ['a', 'b', 'c'].map(id => ({ id, term: id.toUpperCase(), value: id, actions: [{ value: 'change', label: 'Change' }, { value: 'remove', label: 'Remove' }] }));
  const view = (rows: SummaryListItem[]) => <><input /><SummaryList {...texts} items={rows} onAction={() => {}} /></>; const { container, render } = await mount(view(people));
  const button = container.querySelector<HTMLButtonElement>('button[aria-label="Remove b"]')!; button.focus(); await act(() => button.click()); container.querySelector('input')!.focus();
  await render(view(people.filter(row => row.id !== 'b'))); expect(document.activeElement).toBe(container.querySelector('input'));
});

it('[sl-rich] rich content of a value is not wrapped in bdi; zero is a value, blank text is not', async () => {
  const { container } = await mount(<SummaryList {...texts} items={[{ id: 'files', term: 'Files', value: <ul><li>plan.pdf</li></ul> }, { id: 'count', term: 'Count', value: 0 }, { id: 'blank', term: 'Blank', value: '  ' }]} />);
  expect([...container.querySelectorAll('.hw-summary-value')].map(value => value.innerHTML)).toEqual(['<ul><li>plan.pdf</li></ul>', '<bdi>0</bdi>', 'Not provided']);
});

it('[sl-missing-text] a missing text renders nothing in its place and warns once', async () => {
  const Untyped = SummaryList as unknown as (props: Record<string, unknown>) => ReactNode;
  const many = [...items, { ...items[0]!, id: 'other' }, { id: 'fax', term: 'Fax' }];
  const { container, render } = await mount(<Untyped items={many} />); await render(<Untyped items={many} />);
  expect(container.querySelector('[data-missing]')!.textContent).toBe(''); expect(container.querySelector('a')!.hasAttribute('aria-label')).toBe(false); expect(container.querySelector('a')!.textContent).toBe('Change');
  expect(warnings('missingMessage')).toEqual([expect.stringMatching(/^Hawiyah: SummaryList requires "missingMessage" when an item has no value/)]);
  expect(warnings('getActionLabel')).toEqual([expect.stringMatching(/^Hawiyah: SummaryList requires "getActionLabel" when an item has actions/)]);
});

it('[sl-label-in-name] a full name without the visible label is reported once and still used', async () => {
  const { container } = await mount(<SummaryList {...texts} getActionLabel={() => 'Edit'} items={items} onAction={() => {}} />);
  expect(container.querySelector('a')!.getAttribute('aria-label')).toBe('Edit'); expect(warnings('getActionLabel')).toHaveLength(1); expect(warnings('getActionLabel')[0]).toContain('does not contain the visible label');
});

it('[sl-distinct-name] one name for the actions of two rows is reported once; a name that moved to another row is not', async () => {
  const [name, phone] = ['Full name', 'Phone'].map(term => ({ id: term, term, value: 'x', actions: [{ value: 'change', label: 'Change', href: '/x' }] })) as [SummaryListItem, SummaryListItem];
  const { container, render } = await mount(<SummaryList {...texts} items={[name, phone]} />); await render(<SummaryList {...texts} items={[{ ...name, term: 'Phone' }, { ...phone, term: 'Fax' }]} />);
  expect([...container.querySelectorAll('a')].map(link => link.getAttribute('aria-label'))).toEqual(['Change phone', 'Change fax']); expect(warn).not.toHaveBeenCalled();
  for (const label of ['Change', 'Change it']) await render(<SummaryList {...texts} items={[name, phone]} getActionLabel={() => label} />);
  expect(warnings('getActionLabel')).toEqual([expect.stringContaining('gives the name "Change" to actions of more than one row')]);
});

it('[sl-rtl] Arabic answers keep the given direction and isolate Latin data', async () => {
  const { container } = await mount(<div dir="rtl"><SummaryList missingMessage="غير مدخل" getActionLabel={(action, item) => `${action.label} ${item.term}`} items={[{ id: 'email', term: 'البريد الإلكتروني', value: 'sara@example.org', actions: [{ value: 'change', label: 'تغيير', href: '/email' }] }, { id: 'phone', term: 'الجوال' }]} /></div>);
  expect(container.querySelector('bdi')!.textContent).toBe('sara@example.org'); expect(container.querySelector('a')!.getAttribute('aria-label')).toBe('تغيير البريد الإلكتروني');
  expect(container.querySelector('[data-missing]')!.textContent).toBe('غير مدخل'); expect(container.querySelector('dl')!.hasAttribute('dir')).toBe(false); expect(warn).not.toHaveBeenCalled();
});

it('[sc-markup] a card is a section named by its heading, with the actions beside it and the content after', async () => {
  const { container, render } = await mount(<SummaryCard id="applicant" title="Applicant" className="own" actions={<a className="hw-link" href="/applicant">Change applicant</a>}><SummaryList {...texts} items={[]} /></SummaryCard>);
  expect(container.innerHTML).toBe('<section id="applicant" class="hw-card hw-summary-card own" aria-labelledby="applicant-title"><div class="hw-summary-card-header"><h3 class="hw-summary-card-title" id="applicant-title">Applicant</h3><div class="hw-summary-card-actions"><a class="hw-link" href="/applicant">Change applicant</a></div></div><dl class="hw-summary-list"></dl></section>');
  await render(<><SummaryCard title="One" headingLevel={2} /><SummaryCard title="Two" aria-label="Own" actions={false} /></>);
  const [first, second] = [...container.querySelectorAll('section')];
  expect(first!.querySelector('h2')!.id).toBe(first!.getAttribute('aria-labelledby')); expect(first!.querySelector('.hw-summary-card-actions')).toBeNull();
  expect(second!.getAttribute('aria-label')).toBe('Own'); expect(second!.hasAttribute('aria-labelledby')).toBe(false); expect(second!.querySelector('h3')!.id).not.toBe(first!.querySelector('h2')!.id); expect(second!.querySelector('.hw-summary-card-actions')).toBeNull();
});

it('[sc-missing-text] a card without a title renders no heading and no reference and warns once', async () => {
  const Untyped = SummaryCard as unknown as (props: Record<string, unknown>) => ReactNode;
  const { container, render } = await mount(<Untyped><p>Body</p></Untyped>); await render(<Untyped><p>Body</p></Untyped>);
  expect(container.innerHTML).toBe('<section class="hw-card hw-summary-card"><p>Body</p></section>'); expect(warnings('title')).toHaveLength(1);
  // A blank title is a missing one: the section refers to no heading that does not exist.
  await render(<SummaryCard title=" " />); expect(container.querySelector('section')!.hasAttribute('aria-labelledby')).toBe(false);
});

it('[sl-ssr] renders on the server and hydrates without a mismatch', async () => {
  const onAction = vi.fn(); const error = vi.spyOn(console, 'error').mockImplementation(() => {}); const recovered = vi.fn();
  const page = <StrictMode><SummaryCard title="Applicant" actions={<a href="/applicant">Change applicant</a>}><SummaryList {...texts} items={items} onAction={onAction} /></SummaryCard></StrictMode>;
  const container = document.createElement('div'); document.body.append(container); container.innerHTML = renderToString(page);
  const button = container.querySelector('button')!, id = container.querySelector('h3')!.id;
  await act(async () => { roots.push(hydrateRoot(container, page, { onRecoverableError: recovered })); });
  expect(recovered).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.querySelector('button')).toBe(button); expect(container.querySelector('h3')!.id).toBe(id);
  await act(() => button.click()); expect(onAction).toHaveBeenCalledWith({ item: 'name', action: 'remove' });
});
