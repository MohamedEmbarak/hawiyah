import { act, createElement, type ReactNode } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { describeFieldFrame, type Props } from '../core/test/fixtures/field-frame';
import { labelledControls, type LabelledControl } from '../core/test/fixtures/labelled-controls';
import { FieldContext, splitDecoration } from './src/field.js';
import * as kit from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: Root[] = [];
afterEach(async () => { for (const root of roots.splice(0)) await act(async () => root.unmount()); document.body.replaceChildren(); });
function box() { const host = document.createElement('div'); document.body.append(host); return host; }
async function mount(node: ReactNode) {
  const host = box(), root = createRoot(host); roots.push(root); await act(async () => root.render(node));
  return { host, render: (next: ReactNode) => act(async () => root.render(next)), focus: (element: HTMLElement) => act(async () => element.focus()) };
}
const component = (name: string) => (kit as unknown as Record<string, never>)[name]!;
const inField = ({ id, ...field }: Props, control: ReactNode) => createElement(kit.Field, { ...field, controlId: id as string }, control);
function shown(control: LabelledControl, props: Props, field?: Props): ReactNode {
  const element = createElement(component(control.name), { ...control.props, ...props } as never);
  return field ? inField(field, element) : element;
}

describeFieldFrame({
  ownFalseWins: true,
  async show(control, props, field) {
    const { render, ...page } = await mount(shown(control, props, field));
    return { ...page, show: (next, around) => render(shown(control, next, around)) };
  },
  async showInside(control, props, state) {
    const inside = (own: Props) => <FieldContext.Provider value={{ id: 'field', ...state }}>{shown(control, own)}</FieldContext.Provider>;
    const { render, ...page } = await mount(inside(props)); return { ...page, show: next => render(inside(next)) };
  },
});

it.each(labelledControls.map(control => [control.name, control] as const))('[frame-server] %s: the browser takes over the markup of the server, with its hint and its error', async (_name, control) => {
  const page = <>{shown(control, { label: 'Label', hint: 'Hint', error: 'Error', required: true })}{shown(control, { hint: 'Own hint' }, { label: 'Field', hint: 'Field hint' })}</>;
  const failures: unknown[] = [], report = vi.spyOn(console, 'error').mockImplementation((...values) => { failures.push(values); }); const host = box(); host.innerHTML = renderToString(page);
  const before = [...host.querySelectorAll('*')];
  await act(async () => { roots.push(hydrateRoot(host, page, { onRecoverableError: error => failures.push(error) })); });
  report.mockRestore(); expect(failures).toEqual([]);
  const after = [...host.querySelectorAll('*')]; expect(after).toHaveLength(before.length); expect(after.every((element, index) => element === before[index])).toBe(true);
});

it('[frame-nested] a control that the application puts inside another one does not take the Field of the outer one', async () => {
  const { host } = await mount(inField({ id: 'files', label: 'Documents' }, <kit.FileDropzone label={undefined} dropLabel="Drop files here"><kit.TextField label="Note" /></kit.FileDropzone>));
  expect(host.querySelectorAll('#files')).toHaveLength(1); expect(host.querySelector<HTMLInputElement>('#files')!.type).toBe('file');
  const note = host.querySelector<HTMLInputElement>('input:not([type=file])')!; expect(note.labels![0]!.textContent).toBe('Note'); expect(note.hasAttribute('aria-labelledby')).toBe(false);
});

it('[frame-bare] stands without a frame of its own inside a Field, and in one from the first render on where a message can come', async () => {
  const frames = (host: Element) => host.querySelectorAll('.hw-field').length, around = { id: 'field', label: 'Label' };
  const inside = await mount(inField(around, <kit.TextField label={undefined} />)); expect(frames(inside.host)).toBe(1);
  const control = inside.host.querySelector('input'); await inside.render(inField({ ...around, hint: 'Hint', error: 'Error' }, <kit.TextField label={undefined} />)); expect(inside.host.querySelector('input')).toBe(control);
  for (const own of [<kit.TextField label={undefined} error={undefined} />, <kit.TextField hint="" />]) expect(frames((await mount(inField(around, own))).host)).toBe(2);
  for (const own of [<kit.TextField label={undefined} />, <kit.TextField aria-label="Name" error={undefined} />]) expect(frames((await mount(own)).host)).toBe(1);
  expect(frames((await mount(<kit.TextField aria-label="Name" />)).host)).toBe(0);
});

it('[frame-split] divides the props into what stands around a control and the rest, and adds no name that was not written', () => {
  expect(splitDecoration({ label: 'Label', error: undefined, id: 'a', disabled: true } as Props)).toEqual([{ label: 'Label', error: undefined }, { id: 'a', disabled: true }]);
  expect(Object.keys(splitDecoration({ error: undefined, id: 'a' } as Props)[0])).toEqual(['error']); expect(splitDecoration({})).toEqual([{}, {}]);
});
