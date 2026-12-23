import { computed, createApp, createSSRApp, defineComponent, h, nextTick, provide, shallowReactive, type App, type VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { afterEach, expect, it, vi } from 'vitest';
import { describeFieldFrame, type Props } from '../../core/test/fixtures/field-frame';
import { labelledControls, type LabelledControl } from '../../core/test/fixtures/labelled-controls';
import { fieldKey } from '../src/field.js';
import * as kit from '../src/index.js';

const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });
const settle = async () => { await nextTick(); await nextTick(); };
function box() { const host = document.createElement('div'); document.body.append(host); return host; }
async function mount(render: () => VNodeChild) { const host = box(), app = createApp({ render }); apps.push(app); app.mount(host); await settle(); return host; }
const named = ({ id, readOnly, ...props }: Props): Props => ({ ...props, ...(id === undefined ? {} : { id }), ...(readOnly === undefined ? {} : { readonly: readOnly }) });
function shown(control: LabelledControl, props: Props, field?: Props): VNodeChild {
  const element = () => h((kit as unknown as Record<string, never>)[control.name]!, { ...control.props, ...named(props) });
  if (!field) return element();
  const { id, ...around } = field; return h(kit.Field, { ...around, ...(id === undefined ? {} : { controlId: id as string }) }, { default: element });
}
/** Shows what `content` renders from the props, which `show` replaces. */
async function open(content: (props: Props, field?: Props) => VNodeChild, props: Props, field?: Props) {
  const state = shallowReactive({ props, field }), host = await mount(() => content(state.props, state.field));
  return { host, show: async (next: Props, around?: Props) => { state.props = next; state.field = around; await settle(); }, focus: async (element: HTMLElement) => { element.focus(); await settle(); } };
}

describeFieldFrame({
  ownFalseWins: true,
  show: (control, props, field) => open((own, around) => shown(control, own, around), props, field),
  showInside(control, props, state) {
    const Around = defineComponent({ setup(_props, { slots }) { provide(fieldKey, computed(() => ({ id: 'field', ...state }))); return () => slots.default?.(); } });
    return open(own => h(Around, null, { default: () => shown(control, own) }), props);
  },
});

it.each(labelledControls.map(control => [control.name, control] as const))('[frame-server] %s: the browser takes over the markup of the server, with its hint and its error', async (_name, control) => {
  const render = () => [shown(control, { label: 'Label', hint: 'Hint', error: 'Error', required: true }), shown(control, { hint: 'Own hint' }, { label: 'Field', hint: 'Field hint' })];
  const reports: string[] = []; for (const level of ['warn', 'error'] as const) vi.spyOn(console, level).mockImplementation((...values: unknown[]) => { reports.push(values.map(String).join(' ')); });
  const host = box(); host.innerHTML = await renderToString(createSSRApp({ render })); const before = [...host.querySelectorAll('*')];
  const app = createSSRApp({ render }); apps.push(app); app.mount(host); await settle();
  vi.restoreAllMocks(); expect(reports).toEqual([]);
  const after = [...host.querySelectorAll('*')]; expect(after).toHaveLength(before.length); expect(after.every((element, index) => element === before[index])).toBe(true);
});

it('[frame-nested] a control that the application puts inside another one does not take the Field of the outer one', async () => {
  const host = await mount(() => h(kit.Field, { controlId: 'files', label: 'Documents' }, { default: () => h(kit.FileDropzone, { dropLabel: 'Drop files here' }, { default: () => h(kit.TextField, { label: 'Note' }) }) }));
  expect(host.querySelectorAll('#files')).toHaveLength(1); expect(host.querySelector<HTMLInputElement>('#files')!.type).toBe('file');
  const note = host.querySelector<HTMLInputElement>('input:not([type=file])')!; expect(note.labels![0]!.textContent).toBe('Note'); expect(note.hasAttribute('aria-labelledby')).toBe(false);
});

it('[frame-bare] stands without a frame of its own inside a Field, and in one from the first render on where a message can come', async () => {
  const frames = async (own: Props, field?: Props) => (await mount(() => shown(textField, own, field))).querySelectorAll('.hw-field').length, textField = labelledControls[0]!, around = { id: 'field', label: 'Label' };
  expect([await frames({}, around), await frames({ label: undefined }, around)]).toEqual([1, 1]);
  expect([await frames({ error: undefined }, around), await frames({ hint: '' }, around)]).toEqual([2, 2]);
  expect([await frames({ label: undefined }), await frames({ 'aria-label': 'Name', error: undefined }), await frames({ 'aria-label': 'Name' })]).toEqual([1, 1, 0]);
});
