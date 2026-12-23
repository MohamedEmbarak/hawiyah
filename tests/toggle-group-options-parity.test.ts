// What the segments of a ToggleGroup hold, how they are laid out, and what the group does with its answer: the same cases in
// the four adapters. Each case describes a group once, by the names that the frameworks share.
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { createElement as r, act, type ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString as renderReact } from 'react-dom/server';
import { createApp, createSSRApp, h, nextTick, shallowReactive, type VNode } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../packages/core/dist/index.js';
import { toggleMarkup, type SegmentShape, type ToggleShape } from '../apps/fixture-host/src/shared/toggle-markup';
import { provideHawiyah } from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import { page } from '../packages/angular/test/fixtures/page';
import { HawiyahProvider as ReactProvider, ToggleGroup as ReactToggle } from '../packages/react/src/index';
import { createToggleGroup, enhance, type ToggleGroupController } from '../packages/vanilla/src/index';
import { HawiyahProvider as VueProvider, ToggleGroup as VueToggle } from '../packages/vue/src/index';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const frameworks = ['react', 'vue', 'angular'] as const, adapters = ['vanilla', ...frameworks] as const;
type Adapter = typeof adapters[number];
type Drawn = (item: SegmentShape, index: number) => string;
interface Mounted { host: HTMLElement; form: HTMLFormElement; group: () => HTMLFieldSetElement; segments: () => HTMLElement[]; controls: () => HTMLElement[]; changes: unknown[]; records: unknown[]; set: (props: Partial<ToggleShape>) => Promise<void>; press: (control: HTMLElement) => Promise<void>; controller?: ToggleGroupController }
const cleanup: Array<() => unknown> = [];
let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));

beforeAll(() => { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); });
beforeEach(() => {
  vi.useFakeTimers(); resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  // jsdom takes no focus for a visible one. In these tests every focus comes from the keyboard.
  const { matches } = Element.prototype; vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) { return selector === ':focus-visible' ? this === document.activeElement : matches.call(this, selector); });
});
afterEach(async () => {
  for (const end of cleanup.splice(0).reverse()) await end();
  vi.runAllTimers(); TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.useRealTimers();
});

const view: ToggleShape = { id: 'view', label: 'View', options: [{ value: 'list', label: 'List', icon: 'left-to-right-list-bullet' }, { value: 'grid', label: 'Cards', icon: 'grid-view' }, { value: 'map', label: 'Map', icon: 'location-01' }] };
const [list, grid, map] = view.options as [SegmentShape, SegmentShape, SegmentShape];
const why = 'The map opens in January.', closed: SegmentShape = { ...map, disabled: true, disabledReason: why };

const reactProps = ({ value, ...shape }: ToggleShape, drawn?: Drawn) => ({ ...shape, defaultValue: value, ...(drawn ? { renderItem: (item: SegmentShape, index: number): ReactNode => r('b', null, drawn(item, index)) } : {}) });
const vueProps = ({ id: _id, value, readOnly, ...shape }: ToggleShape) => ({ ...shape, defaultValue: value, readonly: readOnly });
const angularInputs = ['controlId', 'label', 'options', 'multiple', 'name', 'variant', 'orientation', 'fullWidth', 'iconOnly', 'labelHidden', 'required', 'disabled', 'readOnly', 'hint', 'error', 'clearLabel', 'clearedMessage', 'requiredMessage'] as const;

/** Draws the group in a form. `drawn` is the own content of a segment, a text in <b>. */
async function mount(adapter: Adapter, shape: ToggleShape, drawn?: Drawn): Promise<Mounted> {
  const host = document.createElement('div'), changes: unknown[] = [], records: unknown[] = []; host.dir = document.documentElement.dir || 'ltr'; document.body.append(host);
  const heard = (value: unknown, record?: unknown) => { changes.push(value); records.push(record); };
  const group = () => host.querySelector<HTMLFieldSetElement>('.hw-toggle-group')!, segments = () => [...group().querySelectorAll<HTMLElement>('.hw-toggle-group-list > :is(label, button)')], controls = () => [...group().querySelectorAll<HTMLElement>('.hw-toggle-group-list :is(input[type="radio"], button)')];
  const base = { host, group, segments, controls, changes, records };
  let current = shape;
  if (adapter === 'vanilla') {
    host.innerHTML = `<form>${toggleMarkup(shape, drawn && ((item, index) => `<b>${drawn(item, index)}</b>`))}</form>`;
    const controller = createToggleGroup(group(), { onValueChange: value => heard(value) }); cleanup.push(() => controller.destroy());
    return { ...base, form: host.querySelector('form')!, controller, press: async control => { control.click(); await Promise.resolve(); }, set: async props => {
      if ('disabled' in props) group().disabled = Boolean(props.disabled); if ('readOnly' in props) group().dataset.hwReadonly = String(Boolean(props.readOnly)); await Promise.resolve();
    } };
  }
  if (adapter === 'react') {
    const root = createRoot(host), draw = () => act(async () => root.render(r('form', null, r(ReactToggle, { ...reactProps(current, drawn), onValueChange: heard } as never))));
    await draw(); cleanup.push(() => act(async () => root.unmount()));
    return { ...base, form: host.querySelector('form')!, press: control => act(async () => control.click()), set: async props => { current = { ...current, ...props }; await draw(); } };
  }
  if (adapter === 'vue') {
    const state = shallowReactive({ shape }), app = createApp({ render: () => h('form', null, [h(VueToggle as never, { ...vueProps(state.shape), 'onUpdate:modelValue': heard }, drawn ? { item: ({ item, index }: { item: SegmentShape; index: number }): VNode => h('b', null, drawn(item, index)) } : undefined)]) });
    app.mount(host); await nextTick(); cleanup.push(() => app.unmount());
    return { ...base, form: host.querySelector('form')!, press: async control => { control.click(); await nextTick(); await nextTick(); }, set: async props => { state.shape = { ...state.shape, ...props }; await nextTick(); } };
  }
  const inputs = (next: ToggleShape) => ({ variant: 'segmented', orientation: 'horizontal', options: [], label: '', hint: '', error: '', clearLabel: '', clearedMessage: '', requiredMessage: '', name: '', ...next, controlId: next.id }), scene = page(`<form><hw-toggle-group ${angularInputs.map(name => `[${name}]="p.${name}"`).join(' ')} [(value)]="value" (valueChange)="heard($event)"${drawn ? ' [itemTemplate]="own"' : ''} /></form><ng-template #own let-item let-index="index"><b>{{ drawn(item, index) }}</b></ng-template>`, { p: inputs(shape) as Record<string, unknown>, value: (shape.value ?? (shape.multiple ? [] : '')) as unknown, heard, drawn: drawn ?? (() => '') });
  host.append(scene.fixture.nativeElement); cleanup.push(() => scene.fixture.destroy());
  return { ...base, form: host.querySelector('form')!, press: async control => { control.click(); scene.update(); }, set: async props => { current = { ...current, ...props }; scene.update({ p: inputs(current) } as never); } };
}
/** The markup of the group, without the parts of a form and with every id of the group as its place in the page. */
function markup(group: HTMLElement): string {
  const ids = [...group.querySelectorAll('[id]')].map(element => element.id), known = (value: string) => value.split(' ').map(id => ids.includes(id) ? `#${ids.indexOf(id)}` : id).join(' ');
  const write = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? '').trim() && node.textContent!;
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const element = node as HTMLElement, tag = element.localName === 'hw-icon' ? 'span' : element.localName;
    if (element.matches('input[type="hidden"], input.hw-sr-only') || element instanceof HTMLSpanElement && element.hidden && !element.className) return '';
    const names = [...element.attributes].filter(({ name, value }) => !/^(_ng|ng-|data-hw|hwbutton$|name$|checked$|value$|disabled$|focuseswhendisabled|focusablewhendisabled$|variant$|size$|class$)/.test(name) && !(name === 'aria-invalid' && value === 'false') && !(element === group && name === 'id')).map(({ name, value }) => `${name}="${/^(id|aria-labelledby|aria-describedby)$/.test(name) ? known(value) : value}"`);
    if ((element as HTMLInputElement).disabled && !element.closest('fieldset:disabled')) names.push('disabled');
    return `<${tag}.${[...element.classList].filter(name => name.startsWith('hw-')).sort().join('.')}${names.sort().map(name => ` ${name}`).join('')}>${[...element.childNodes].map(write).join('')}</${tag}>`;
  };
  return write(group);
}
/** The markup without the two marks that a script sets: a bubble that it opens, and a control that it asks for its value. */
const asWritten = (host: HTMLElement) => host.innerHTML.replace(/ data-hw-(?:bound|filled)="[^"]*"/g, '');
const checked = ({ controls }: Mounted) => controls().map(control => control.localName === 'input' ? (control as HTMLInputElement).checked : control.getAttribute('aria-pressed') === 'true');
const clearButton = ({ group }: Mounted) => group().querySelector<HTMLButtonElement>('.hw-choice-clear');
const said = () => [...document.querySelectorAll('[data-hw-announcer]')].map(region => region.textContent).join('');
const wait = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };

const shapes: Record<string, [ToggleShape, Drawn?]> = {
  'one choice with icons, a reason and a hint': [{ ...view, options: [list, grid, closed], value: 'grid', hint: 'Your choice is kept.' }],
  'a required choice': [{ ...view, required: true, error: 'Choose a view' }],
  'several choices with a reason': [{ ...view, options: [list, grid, closed], multiple: true, value: ['grid'] }],
  'icons alone': [{ ...view, options: [list, grid, closed], value: 'list', iconOnly: true, labelHidden: true }],
  'several icons alone': [{ ...view, multiple: true, value: ['map'], iconOnly: true }],
  'one column': [{ ...view, orientation: 'vertical', variant: 'outline', value: 'list' }],
  'several in one column over the whole width': [{ ...view, orientation: 'vertical', fullWidth: true, multiple: true }],
  'equal columns': [{ ...view, fullWidth: true }],
  'own content': [{ ...view, value: 'map' }, item => `${item.label} view`],
  'own content alone': [{ ...view, multiple: true, iconOnly: true }, item => item.value],
  'an answer that can be taken back': [{ ...view, value: 'list', clearLabel: 'Clear the view' }],
  'a read-only answer': [{ ...view, value: 'list', readOnly: true, clearLabel: 'Clear the view' }],
};
it.each(frameworks.flatMap(adapter => Object.keys(shapes).map(name => [adapter, name] as const)))('[TOGGLE-GROUP-20] %s writes the documented markup: %s', async (adapter, name) => {
  const [shape, drawn] = shapes[name]!, reference = await mount('vanilla', shape, drawn), own = await mount(adapter, shape, drawn);
  expect(markup(own.group())).toBe(markup(reference.group())); expect(warnings()).toEqual([]);
});

it.each(adapters)('[TOGGLE-GROUP-21] %s: one choice is a radiogroup with the name of its legend and what it requires, several are a group', async adapter => {
  const { group, set } = await mount(adapter, { ...view, required: true });
  const legend = group().querySelector('legend')!; expect(legend.id).not.toBe(''); expect([group().getAttribute('role'), group().getAttribute('aria-labelledby'), group().getAttribute('aria-required')]).toEqual(['radiogroup', legend.id, 'true']);
  if (adapter !== 'vanilla') { await set({ required: false }); expect(group().hasAttribute('aria-required')).toBe(false); }
  const several = (await mount(adapter, { ...view, multiple: true, required: true, requiredMessage: 'Choose a view' })).group(); expect(['role', 'aria-labelledby', 'aria-required'].filter(name => several.hasAttribute(name))).toEqual([]);
});
it('[TOGGLE-GROUP-21] vanilla adds the role, the name and what it requires to markup without them, and takes them back', () => {
  document.body.innerHTML = '<fieldset class="hw-toggle-group"><legend>View</legend><label><input type="radio" name="view" value="list" required checked>List</label><label><input type="radio" name="view" value="grid" required>Cards</label></fieldset><fieldset class="hw-toggle-group" aria-label="Size"><legend>Size</legend><label><input type="radio" name="size" value="s">S</label></fieldset>';
  const written = document.body.innerHTML, [group, named] = document.querySelectorAll<HTMLFieldSetElement>('fieldset') as unknown as [HTMLFieldSetElement, HTMLFieldSetElement], controllers = [group, named].map(element => createToggleGroup(element));
  expect([group.getAttribute('role'), group.getAttribute('aria-labelledby') === group.querySelector('legend')!.id, group.getAttribute('aria-required')]).toEqual(['radiogroup', true, 'true']); expect([named.getAttribute('role'), named.hasAttribute('aria-labelledby'), named.hasAttribute('aria-required')]).toEqual(['radiogroup', false, false]);
  expect([...group.querySelectorAll('label')].map(label => label.dataset.selected)).toEqual(['true', undefined]);
  for (const controller of controllers) controller.destroy(); expect(document.body.innerHTML).toBe(written);
});
it.each(frameworks)('[TOGGLE-GROUP-21] %s keeps the name that the application gives', async adapter => {
  const host = document.createElement('div'); document.body.append(host); host.innerHTML = '<h2 id="heading">View</h2><div></div>'; const place = host.lastElementChild as HTMLElement, own = { options: view.options, 'aria-labelledby': 'heading' };
  if (adapter === 'react') { const root = createRoot(place); cleanup.push(() => act(async () => root.unmount())); await act(async () => root.render(r(ReactToggle, own))); }
  if (adapter === 'vue') { const app = createApp({ render: () => h(VueToggle as never, own) }); app.mount(place); cleanup.push(() => app.unmount()); }
  if (adapter === 'angular') place.append(page('<hw-toggle-group aria-labelledby="heading" [options]="options" />', { options: view.options }).fixture.nativeElement);
  expect(place.querySelector('fieldset')!.getAttribute('aria-labelledby')).toBe('heading'); expect(place.querySelector('legend')).toBeNull(); expect(warnings()).toEqual([]);
});

it.each(adapters)('[TOGGLE-GROUP-22] %s takes the answer back: it is reported once, the focus moves to the first option and the message is said', async adapter => {
  const mounted = await mount(adapter, { ...view, options: [{ ...list, disabled: true }, grid, map], clearLabel: 'Clear the view', clearedMessage: 'The view is cleared' }), { controls, changes, form, press, set, group } = mounted;
  expect(clearButton(mounted)).toBeNull(); await press(controls()[2]!); expect(changes).toEqual(['map']);
  const button = clearButton(mounted)!; expect([button.textContent, button.type, button.dataset.variant, button.dataset.size, button.getAttribute('aria-describedby')]).toEqual(['Clear the view', 'button', 'link', 'sm', group().querySelector('legend')!.id]);
  // A second press on the chosen option is none.
  await press(controls()[2]!); expect(changes).toEqual(['map']);
  await act(async () => button.focus()); await press(button); await wait(200);
  expect(changes).toEqual(['map', '']); expect(checked(mounted)).toEqual([false, false, false]); expect(new FormData(form).get('view')).toBeNull(); expect(clearButton(mounted)).toBeNull(); expect(document.activeElement).toBe(controls()[1]); expect(said()).toBe('The view is cleared');
  await press(controls()[1]!); expect(clearButton(mounted)).not.toBeNull(); await set({ readOnly: true }); expect(clearButton(mounted)).toBeNull(); await set({ readOnly: false, disabled: true }); expect(clearButton(mounted)).toBeNull(); expect(warnings()).toEqual([]);
});
it.each(adapters)('[TOGGLE-GROUP-22] %s says nothing without a message, and offers no way back from a required answer', async adapter => {
  const quiet = await mount(adapter, { ...view, value: 'list', clearLabel: 'Clear the view' }); await quiet.press(clearButton(quiet)!); await wait(200); expect(said()).toBe(''); expect(quiet.changes).toEqual(['']);
  const required = await mount(adapter, { ...view, id: 'needed', value: 'list', required: true, clearLabel: 'Clear the view' }); expect(clearButton(required)).toBeNull(); expect(warnings()).toEqual([expect.stringMatching(/ignores "clearLabel" while required is set/)]);
});

it.each(adapters)('[TOGGLE-GROUP-23] %s: a required answer is asked for in the words of the application, only while it is missing', async adapter => {
  const { controls, press, form } = await mount(adapter, { ...view, required: true, requiredMessage: 'Choose how the requests are shown' }), radio = () => controls()[0] as HTMLInputElement;
  expect(form.checkValidity()).toBe(false); expect(radio().validationMessage).toBe('Choose how the requests are shown');
  await press(controls()[1]!); expect(form.checkValidity()).toBe(true); expect(radio().validationMessage).toBe('');
  const plain = await mount(adapter, { ...view, id: 'plain', required: true }); expect((plain.controls()[0] as HTMLInputElement).validity.customError).toBe(false); expect(plain.form.checkValidity()).toBe(false); expect(warnings()).toEqual([]);
});
it.each(adapters)('[TOGGLE-GROUP-23] %s takes the words from what the application gives once for all', async adapter => {
  const texts = { requiredMessage: 'Give an answer' }, shape = { ...view, required: true }, host = document.createElement('div'); document.body.append(host);
  if (adapter === 'vanilla') { host.innerHTML = toggleMarkup(shape); cleanup.push(enhance(host, { texts })); }
  if (adapter === 'react') { const root = createRoot(host); cleanup.push(() => act(async () => root.unmount())); await act(async () => root.render(r(ReactProvider, { texts }, r(ReactToggle, reactProps(shape) as never)))); }
  if (adapter === 'vue') { const app = createApp({ render: () => h(VueProvider, { texts }, () => h(VueToggle as never, vueProps(shape))) }); app.mount(host); cleanup.push(() => app.unmount()); await nextTick(); }
  if (adapter === 'angular') { TestBed.configureTestingModule({ providers: [provideHawiyah({ texts })] }); host.append(page('<hw-toggle-group label="View" name="view" required [options]="options" />', { options: view.options }).fixture.nativeElement); }
  expect(host.querySelector('input')!.validationMessage).toBe('Give an answer');
});

it.each(adapters)('[TOGGLE-GROUP-24] %s reports several values in the order of the options and submits them so', async adapter => {
  const { controls, changes, press, form } = await mount(adapter, { ...view, name: 'views', multiple: true });
  await press(controls()[2]!); await press(controls()[0]!); await press(controls()[1]!); expect(changes).toEqual([['map'], ['list', 'map'], ['list', 'grid', 'map']]); expect(new FormData(form).getAll('views')).toEqual(['list', 'grid', 'map']);
  await press(controls()[0]!); expect(changes.at(-1)).toEqual(['grid', 'map']);
});
it.each(frameworks)('[TOGGLE-GROUP-24] %s shows a value in another order as it is, and keeps one without an option at the end', async adapter => {
  const { controls, changes, press, form } = await mount(adapter, { ...view, name: 'views', multiple: true, value: ['map', 'gone', 'list'] });
  expect(changes).toEqual([]); expect(new FormData(form).getAll('views')).toEqual(['map', 'list']); await press(controls()[1]!); expect(changes).toEqual([['list', 'grid', 'map', 'gone']]);
});

it('[TOGGLE-GROUP-25] React and Vue give the record of the option beside its value, and nothing once the answer is taken back', async () => {
  for (const adapter of ['react', 'vue'] as const) {
    const one = await mount(adapter, { ...view, clearLabel: 'Clear the view' }); await one.press(one.controls()[1]!); await one.press(clearButton(one)!); expect(one.records, adapter).toEqual([grid, undefined]); expect(one.records[0], adapter).toBe(grid);
    const several = await mount(adapter, { ...view, id: 'several', multiple: true }); await several.press(several.controls()[2]!); await several.press(several.controls()[0]!); expect(several.records, adapter).toEqual([[map], [list, map]]);
  }
});

it.each(adapters)('[TOGGLE-GROUP-26] %s: an unavailable option of several can be reached and says why, but does not act; a radio button is passed over', async adapter => {
  const several = await mount(adapter, { ...view, options: [list, grid, closed], multiple: true }), last = several.controls()[2] as HTMLButtonElement;
  expect([last.disabled, last.getAttribute('aria-disabled'), several.segments()[2]!.dataset.disabled]).toEqual([false, 'true', 'true']); expect(document.getElementById(last.getAttribute('aria-describedby')!)!.textContent).toBe(why); expect(document.getElementById(last.getAttribute('aria-describedby')!)!.className).toBe('hw-option-reason');
  await act(async () => last.focus()); expect(document.activeElement).toBe(last); await several.press(last); expect(several.changes).toEqual([]); expect(checked(several)).toEqual([false, false, false]);
  const one = await mount(adapter, { ...view, id: 'one', options: [list, grid, closed] }), radio = one.controls()[2] as HTMLInputElement; expect(radio.disabled).toBe(true); expect(document.getElementById(radio.getAttribute('aria-describedby')!)!.textContent).toBe(why);
  const plain = await mount(adapter, { ...view, id: 'without', options: [list, grid, { ...map, disabled: true }], multiple: true }); expect([(plain.controls()[2] as HTMLButtonElement).disabled, plain.controls()[2]!.hasAttribute('aria-describedby'), plain.group().querySelector('.hw-option-reason')]).toEqual([true, false, null]);
});

it.each(adapters.flatMap(adapter => [[adapter, false], [adapter, true]] as const))('[TOGGLE-GROUP-27] %s: an icon alone has its name once and shows it in a bubble (several choices: %s)', async (adapter, multiple) => {
  const mounted = await mount(adapter, { ...view, iconOnly: true, multiple }), { segments, controls, host } = mounted, bubble = (index: number) => segments()[index]!.querySelector<HTMLElement>('.hw-tooltip')!;
  for (const [index, option] of view.options.entries()) { expect(document.getElementById(controls()[index]!.getAttribute('aria-labelledby')!)).toBe(bubble(index)); expect([bubble(index).textContent, bubble(index).getAttribute('role'), bubble(index).hidden, segments()[index]!.lastElementChild === bubble(index), segments()[index]!.textContent]).toEqual([option.label, 'tooltip', true, true, option.label]); }
  await act(async () => controls()[1]!.focus()); expect([0, 1, 2].map(index => bubble(index).hidden)).toEqual([true, false, true]);
  const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); await act(async () => { controls()[1]!.dispatchEvent(escape); }); expect([bubble(1).hidden, escape.defaultPrevented]).toEqual([true, true]);
  await act(async () => { controls()[1]!.blur(); controls()[2]!.focus(); }); expect(bubble(2).hidden).toBe(false); await act(async () => { segments()[2]!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })); }); await mounted.press(controls()[2]!); expect(bubble(2).hidden).toBe(true); expect(mounted.changes).toEqual([multiple ? ['map'] : 'map']);
  for (const end of cleanup.splice(0).reverse()) await end(); if (adapter === 'vanilla') expect(host.querySelectorAll('[data-hw-bound]')).toHaveLength(0);
});

it.each(adapters.flatMap(adapter => [[adapter, 'ltr'], [adapter, 'rtl']] as const))('[TOGGLE-GROUP-28] %s: the arrow keys, Home and End move the focus through several choices without a press (%s)', async (adapter, dir) => {
  document.documentElement.dir = dir; cleanup.unshift(() => { document.documentElement.removeAttribute('dir'); });
  const { controls, changes } = await mount(adapter, { ...view, options: [list, { ...grid, disabled: true }, map, { value: 'table', label: 'Table' }], multiple: true }), at = () => controls().indexOf(document.activeElement as HTMLElement), [forward, back] = dir === 'ltr' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
  const key = async (name: string, more: KeyboardEventInit = {}) => { const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more }); await act(async () => { document.activeElement!.dispatchEvent(event); }); return event.defaultPrevented; };
  await act(async () => controls()[0]!.focus()); const steps: unknown[] = []; for (const name of [forward!, forward!, forward!, back!, 'Home', 'End', 'ArrowDown', 'ArrowUp']) steps.push([await key(name), at()]);
  expect(steps).toEqual([[true, 2], [true, 3], [true, 0], [true, 3], [true, 0], [true, 3], [true, 0], [true, 3]]);
  for (const more of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) expect([await key('Home', more), at()]).toEqual([false, 3]);
  expect(changes).toEqual([]); expect(controls().map(control => control.getAttribute('tabindex'))).toEqual([null, null, null, null]);
});
it.each(adapters)('[TOGGLE-GROUP-28] %s: read-only choices can be walked through too', async adapter => {
  const { controls } = await mount(adapter, { ...view, multiple: true, readOnly: true }); await act(async () => controls()[0]!.focus()); await act(async () => { controls()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); }); expect(document.activeElement).toBe(controls()[1]);
});

it.each(frameworks)('[TOGGLE-GROUP-29] %s reports what a segment cannot show: a description, a value that stands twice, an icon alone that is missing', async adapter => {
  await mount(adapter, { ...view, options: [{ ...list, description: 'A row for each request' } as SegmentShape, { ...grid, value: 'list' }] }); expect(warnings()).toEqual([expect.stringMatching(/more than one option with the value "list"/), expect.stringMatching(/ignores "description" of an option/)]);
  resetTextWarnings(); warn.mockClear(); const { segments } = await mount(adapter, { ...view, options: [list, { value: 'map', label: 'Map' }], iconOnly: true }); expect(warnings()).toEqual([expect.stringMatching(/every option needs an "icon"/)]); expect(segments()[1]!.textContent).toBe('Map'); expect(segments()[1]!.querySelector('.hw-tooltip')).toBeNull();
  // The types of React refuse it.
  resetTextWarnings(); warn.mockClear(); await mount(adapter, { ...view, multiple: true, clearLabel: 'Clear' }); expect(warnings()).toEqual(adapter === 'react' ? [] : [expect.stringMatching(/ignores "clearLabel" with multiple/)]);
});

it.each(adapters)('[TOGGLE-GROUP-30] %s says how the group is laid out, and a vertical choice of one says so to a screen reader', async adapter => {
  const read = async (shape: Partial<ToggleShape>) => { const { group } = await mount(adapter, { ...view, id: `layout-${Object.values(shape).join('-')}`, ...shape }); return ['data-orientation', 'data-full-width', 'aria-orientation'].map(name => group().getAttribute(name)); };
  expect(await read({})).toEqual(['horizontal', null, null]); expect(await read({ fullWidth: true })).toEqual(['horizontal', 'true', null]); expect(await read({ orientation: 'vertical' })).toEqual(['vertical', null, 'vertical']); expect(await read({ orientation: 'vertical', multiple: true })).toEqual(['vertical', null, null]);
});

it.each(['react', 'vue'] as const)('[TOGGLE-GROUP-31] %s: the server writes what the browser starts from', async adapter => {
  for (const [name, [shape, drawn]] of Object.entries(shapes)) {
    const host = document.createElement('div'); document.body.append(host); const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    if (adapter === 'react') {
      const node = r(ReactToggle, reactProps(shape, drawn) as never); host.innerHTML = renderReact(node); const written = host.innerHTML; let root!: ReturnType<typeof hydrateRoot>;
      await act(async () => { root = hydrateRoot(host, node); }); expect(asWritten(host), name).toBe(written); await act(async () => root.unmount());
    } else {
      const render = () => h(VueToggle as never, vueProps(shape), drawn ? { item: ({ item, index }: { item: SegmentShape; index: number }) => h('b', null, drawn(item, index)) } : undefined); host.innerHTML = await renderVue(createSSRApp({ render })); const written = host.innerHTML;
      const app = createSSRApp({ render }); app.mount(host); await nextTick(); expect(asWritten(host), name).toBe(written); app.unmount();
    }
    expect(errors, name).not.toHaveBeenCalled(); expect(warnings(), name).toEqual([]); errors.mockRestore(); host.remove();
  }
});

it('[TOGGLE-GROUP-32] vanilla leaves the page as it was written, also with an answer that was taken back', async () => {
  const host = document.createElement('div'); document.body.append(host);
  for (const [shape, drawn] of Object.values(shapes)) {
    host.innerHTML = toggleMarkup(shape, drawn); const written = host.innerHTML, controller = createToggleGroup(host.firstElementChild as HTMLElement); controller.select('grid'); host.querySelector<HTMLButtonElement>('.hw-choice-clear')?.click(); controller.destroy(); expect(host.innerHTML).toBe(written);
  }
});
it('[TOGGLE-GROUP-32] vanilla starts from a read-only group as a server writes it: its values are submitted, and it answers again once it is not read-only', async () => {
  const { form, group, controls, changes, press, set } = await mount('vanilla', { ...view, options: [list, grid, closed], name: 'views', multiple: true, value: ['list', 'map'], readOnly: true });
  expect(new FormData(form).getAll('views')).toEqual(['list']); await press(controls()[1]!); expect(changes).toEqual([]);
  await set({ readOnly: false }); expect(controls().map(control => control.getAttribute('aria-disabled'))).toEqual([null, null, 'true']); await press(controls()[1]!); expect(changes).toEqual([['list', 'grid', 'map']]); expect(group().dataset.hwReadonly).toBe('false');
});
it('[TOGGLE-GROUP-32] the vanilla controller takes a choice of one back too, and reports it once', () => {
  const host = document.createElement('div'); document.body.append(host); host.innerHTML = toggleMarkup({ ...view, value: 'list' }); const heard = vi.fn(), details: unknown[] = []; host.addEventListener('hw:change', event => details.push(event.detail));
  const controller = createToggleGroup(host.firstElementChild as HTMLElement, { onValueChange: heard }); cleanup.push(() => controller.destroy()); controller.select(''); controller.select(''); controller.select('unknown');
  expect(heard.mock.calls).toEqual([['']]); expect(details).toEqual([{ value: '' }]); expect(controller.value).toBe('');
});
