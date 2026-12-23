import '@angular/compiler';
import { ChangeDetectorRef, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, h, nextTick, shallowReactive } from 'vue';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as angular from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import * as react from '../packages/react/dist/index.js';
import * as vanilla from '../packages/vanilla/dist/index.js';
import * as vue from '../packages/vue/dist/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
beforeAll(() => {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  if (!HTMLDialogElement.prototype.close) HTMLDialogElement.prototype.close = function () { this.open = false; };
});
const stops: (() => Promise<void> | void)[] = [];
afterEach(async () => { for (const stop of stops.splice(0)) await stop(); TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });

type Props = Record<string, unknown>;
interface Control {
  react?: string; vue?: string; angular?: string; vanilla: string;
  /** What every framework adapter is given besides the id, the name and the label. */
  props?: Props;
  /** The element that carries aria-invalid; the native control by default. */
  target?: string;
  /** The element that carries an error of the application, where a failed submission marks another one. */
  group?: string;
  /** What the reader does to make the control valid. */
  fix(host: HTMLElement): void;
  /** The first step towards it, which leaves the control without a valid value. */
  begin?(host: HTMLElement): void;
  /** A value the application sets to make it valid: absent for a native selection, `undefined` props for the empty state. */
  value?: { empty: unknown; valid: unknown; react?: string };
  /** HTML has no constraint for the control, so the application sets a custom validity. */
  custom?: true;
}
const event = (element: Element, type: string, init: EventInit = {}) => element.dispatchEvent(new Event(type, { bubbles: true, ...init }));
const field = (host: HTMLElement) => host.querySelector<HTMLInputElement>('#field')!;
/** Writes through the prototype, as a browser does, so that React sees the change. */
const type = (element: HTMLInputElement, value: string, kind = 'input') => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value')!.set!.call(element, value); event(element, kind); };
const key = (element: HTMLElement, name: string) => element.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
const typed = (value: string) => (host: HTMLElement) => type(field(host), value);
const pick = (selector: string) => (host: HTMLElement) => host.querySelector<HTMLElement>(selector)!.click();
const accept = (kind: string) => (host: HTMLElement) => { for (const input of host.querySelectorAll('input')) input.setCustomValidity(''); event(host.querySelector('input')!, kind); };
const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }];
const label = '<label class="hw-label" for="field">Field</label>', common = 'id="field" name="field"';
const date = { locale: 'en-GB', calendarLabel: 'Choose a date', openLabel: 'Open', closeLabel: 'Close', previousLabel: 'Previous', nextLabel: 'Next', calendarSystemLabel: 'Calendar', gregorianLabel: 'Gregorian', hijriLabel: 'Hijri', rangeLabel: 'Range', invalidMessage: 'Enter a valid date.', unsupportedMessage: 'Unsupported' };
const dateAttributes = Object.entries(date).map(([name, value]) => `data-hw-${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}="${value}"`).join(' ');

const controls: Record<string, Control> = {
  TextField: { react: 'TextField', vue: 'TextField', angular: 'hw-text-field', vanilla: `${label}<input class="hw-input" ${common} required>`, fix: typed('text'), value: { empty: '', valid: 'text' } },
  Textarea: { react: 'Textarea', vue: 'Textarea', angular: 'hw-textarea', vanilla: `${label}<textarea class="hw-textarea" ${common} required></textarea>`, fix: typed('text'), value: { empty: '', valid: 'text' } },
  Select: { react: 'Select', vue: 'Select', angular: 'hw-select', props: { options, placeholder: 'Choose' }, vanilla: `${label}<select class="hw-select" ${common} required><option value="">Choose</option><option value="a">Alpha</option></select>`, fix: host => type(field(host), 'a', 'change'), value: { empty: '', valid: 'a' } },
  PasswordField: { react: 'PasswordField', vue: 'PasswordField', angular: 'hw-password-field', props: { showLabel: 'Show', hideLabel: 'Hide' }, vanilla: `<div data-hw="password-field" data-hw-hide-label="Hide">${label}<input class="hw-input" type="password" ${common} required data-hw-password-input><button type="button" data-hw-password-toggle aria-label="Show"></button></div>`, fix: typed('text'), value: { empty: '', valid: 'text' } },
  NumberField: { react: 'NumberField', vue: 'NumberField', angular: 'hw-number-field', vanilla: `<div data-hw="number-field">${label}<input class="hw-input" type="number" ${common} required data-hw-number-input></div>`, fix: typed('2'), value: { empty: null, valid: 2 } },
  SearchField: { react: 'SearchField', vue: 'SearchField', angular: 'hw-search-field', props: { clearLabel: 'Clear' }, vanilla: `<div data-hw="search-field">${label}<input class="hw-input" type="search" ${common} required data-hw-search-input><button type="button" data-hw-search-clear aria-label="Clear"></button></div>`, fix: typed('text'), value: { empty: '', valid: 'text' } },
  Combobox: { react: 'Combobox', vue: 'Combobox', angular: 'hw-combobox', props: { options, emptyMessage: 'None', getResultsMessage: String, requiredMessage: 'Choose an option.' }, vanilla: `<div class="hw-combobox" data-hw="combobox" data-hw-results-message="{count}" data-hw-required-message="Choose an option.">${label}<input class="hw-input" id="field" required data-hw-combobox-input><input type="hidden" name="field" data-hw-combobox-value><ul class="hw-listbox" data-hw-combobox-list><li role="option" data-hw-option data-hw-value="a">Alpha</li></ul></div>`,
    begin: typed('Alp'),
    fix: host => { field(host).focus(); type(field(host), 'Alpha'); key(field(host), 'ArrowDown'); key(field(host), 'Enter'); }, value: { empty: '', valid: 'a' } },
  DatePicker: { react: 'DatePicker', vue: 'DatePicker', angular: 'hw-date-picker', props: date, vanilla: `<div class="hw-date-picker" data-hw="date-picker" ${dateAttributes}>${label}<input class="hw-input" ${common} required data-hw-date-input><button type="button" data-hw-date-trigger aria-label="Open"></button><dialog data-hw-date-dialog aria-label="Date"><button type="button" data-hw-date-close>Close</button><div data-hw-date-calendar></div></dialog></div>`, fix: typed('2026-10-28'), begin: typed('2026-'), value: { empty: '', valid: '2026-10-28' } },
  PinInput: { react: 'PinInput', vue: 'PinInput', angular: 'hw-pin-input', vanilla: `<div data-hw="pin-input">${label}<input class="hw-input" ${common} required data-hw-pin-input></div>`, fix: typed('123456'), begin: typed('123'), value: { empty: '', valid: '123456' } },
  TagInput: { react: 'TagInput', vue: 'TagInput', angular: 'hw-tag-input', props: { getRemoveLabel: String, requiredMessage: 'Add a tag.' }, vanilla: `<div class="hw-tag-input" data-hw="tag-input" data-hw-remove-label="Remove {tag}" data-hw-required-message="Add a tag."><ul data-hw-tags></ul>${label}<input class="hw-input" ${common} required data-hw-tag-input></div>`, fix: host => { type(field(host), 'one'); key(field(host), 'Enter'); }, value: { empty: [], valid: ['one'] } },
  MultiSelect: { react: 'MultiSelect', vue: 'MultiSelect', angular: 'hw-multi-select', props: { options, searchLabel: 'Search', emptyMessage: 'None', getResultsMessage: String, getSelectedMessage: String, requiredMessage: 'Choose one.' }, target: 'fieldset.hw-multi-select, input[type=search]',
    vanilla: '<fieldset class="hw-multi-select" data-hw="multi-select" data-hw-required="true" data-hw-results-message="{count}" data-hw-required-message="Choose one."><legend>Field</legend><input class="hw-input" type="search" aria-label="Search" data-hw-multiselect-search><label data-hw-option><input class="hw-checkbox" type="checkbox" name="field" value="a">Alpha</label></fieldset>', fix: pick('input[type=checkbox]'), value: { empty: [], valid: ['a'] } },
  Checkbox: { react: 'Checkbox', vue: 'Checkbox', angular: 'hw-checkbox', vanilla: `<label class="hw-choice"><input class="hw-checkbox" type="checkbox" ${common} required>Field</label>`, fix: pick('#field'), value: { empty: false, valid: true, react: 'checked' } },
  Switch: { react: 'Switch', vue: 'Switch', angular: 'hw-switch', vanilla: `<label class="hw-choice"><input class="hw-switch" type="checkbox" role="switch" ${common} required>Field</label>`, fix: pick('#field'), value: { empty: false, valid: true, react: 'checked' } },
  RadioGroup: { react: 'RadioGroup', vue: 'RadioGroup', angular: 'hw-radio-group', props: { options }, target: 'fieldset', vanilla: `<fieldset class="hw-field hw-radio-group" data-hw="radio-group"><legend>Field</legend>${options.map(option => `<label class="hw-choice"><input class="hw-radio" type="radio" name="field" value="${option.value}" required>${option.label}</label>`).join('')}</fieldset>`, fix: pick('input[type=radio]'), value: { empty: '', valid: 'a' } },
  CheckboxGroup: { react: 'CheckboxGroup', vue: 'CheckboxGroup', angular: 'hw-checkbox-group', props: { options, requiredMessage: 'Choose one.' }, target: 'fieldset', vanilla: `<fieldset class="hw-field hw-checkbox-group" data-hw="checkbox-group" data-hw-required="true" data-hw-required-message="Choose one."><legend>Field</legend>${options.map(option => `<label class="hw-choice"><input class="hw-checkbox" type="checkbox" name="field" value="${option.value}">${option.label}</label>`).join('')}</fieldset>`, fix: pick('input[type=checkbox]'), value: { empty: [], valid: ['a'] } },
  DateFields: { react: 'DateFields', vue: 'DateFields', angular: 'hw-date-fields', props: { dayLabel: 'Day', monthLabel: 'Month', yearLabel: 'Year', requiredMessage: 'Enter the date.', incompleteMessage: 'Complete the date.', invalidMessage: 'Enter a valid date.' }, target: '[data-part="day"] input, [data-hw-part="day"]', group: 'fieldset',
    vanilla: `<fieldset class="hw-field hw-date-fields" data-hw="date-fields" data-hw-name="field" data-hw-required="true" data-hw-required-message="Enter the date." data-hw-incomplete-message="Complete the date." data-hw-invalid-message="Enter a valid date."><legend>Field</legend>${['day', 'month', 'year'].map(part => `<label>${part}<input class="hw-input" data-hw-part="${part}"></label>`).join('')}</fieldset>`,
    begin: host => type(host.querySelector('input:not([type=hidden])')!, '5'),
    fix: host => [...host.querySelectorAll<HTMLInputElement>('input:not([type=hidden])')].forEach((input, index) => type(input, ['5', '3', '2026'][index]!)), value: { empty: '', valid: '2026-03-05' } },
  IdentifierField: { react: 'IdentifierField', vue: 'IdentifierField', angular: 'hw-identifier-field', props: { format: { length: 10, characters: 'digits' }, invalidMessage: 'Enter ten digits.' }, vanilla: `<div data-hw="identifier-field" data-hw-format='{"length":10,"characters":"digits"}' data-hw-invalid-message="Enter ten digits.">${label}<input class="hw-input" ${common} required data-hw-identifier-input></div>`, fix: typed('1012345678'), begin: typed('10'), value: { empty: '', valid: '1012345678' } },
  Rating: { react: 'Rating', vue: 'Rating', angular: 'hw-rating', props: { getRatingLabel: String }, target: 'fieldset', vanilla: `<fieldset class="hw-rating" data-hw="rating"><legend>Field</legend>${[1, 2, 3].map(value => `<label><input type="radio" name="field" value="${value}" required aria-label="${value}"><span aria-hidden="true"></span></label>`).join('')}</fieldset>`, fix: pick('input[value="2"]'), value: { empty: 0, valid: 2 } },
  ToggleGroup: { react: 'ToggleGroup', vue: 'ToggleGroup', angular: 'hw-toggle-group', props: { options }, target: 'fieldset', vanilla: `<fieldset class="hw-toggle-group" data-hw="toggle-group"><legend>Field</legend>${options.map(option => `<label><input type="radio" name="field" value="${option.value}" required>${option.label}</label>`).join('')}</fieldset>`, fix: pick('input[value=a]'), value: { empty: '', valid: 'a' } },
  Slider: { react: 'Slider', vue: 'Slider', angular: 'hw-slider', custom: true, vanilla: `${label}<input class="hw-slider" type="range" ${common}>`, fix: accept('input') },
  RangeSlider: { react: 'RangeSlider', vue: 'RangeSlider', angular: 'hw-range-slider', props: { lowerLabel: 'From', upperLabel: 'To' }, target: 'fieldset', custom: true, vanilla: '<fieldset class="hw-range-slider" data-hw="range-slider"><legend>Field</legend><input class="hw-slider" type="range" name="field" aria-label="From" data-hw-lower value="0"><input class="hw-slider" type="range" name="field" aria-label="To" data-hw-upper value="100"></fieldset>', fix: accept('input') },
  FileUpload: { react: 'FileUpload', vue: 'FileUpload', angular: 'hw-file-upload', custom: true, vanilla: `<div class="hw-upload" data-hw="file-upload">${label}<input class="hw-input" type="file" ${common}></div>`, fix: accept('change') },
  FileDropzone: { react: 'FileDropzone', vue: 'FileDropzone', angular: 'hw-file-dropzone', props: { dropLabel: 'Drop files' }, custom: true, vanilla: `<div class="hw-file-dropzone" data-hw="file-dropzone">${label}<input class="hw-input" type="file" ${common} data-hw-file-input></div>`, fix: accept('change') },
};
type Adapter = 'react' | 'vue' | 'angular' | 'vanilla';
interface View { form: HTMLFormElement; set(change: Props): Promise<void>; settle(run: () => void): Promise<void> }
const imports = Object.values(angular).filter(value => typeof value === 'function' && ('ɵcmp' in value || 'ɵdir' in value)) as never[];

async function mount(adapter: Adapter, control: Control, initial: Props = {}): Promise<View> {
  const form = document.createElement('form'); document.body.append(form); form.addEventListener('submit', submitted => submitted.preventDefault());
  let state: Props = { label: 'Field', name: 'field', ...(control.custom ? {} : { required: true }), ...control.props, ...initial };
  if (adapter === 'react') {
    const root = createRoot(form), component = (react as unknown as Record<string, never>)[control.react!]!;
    const render = () => act(() => root.render(createElement(component, { id: 'field', ...state })));
    await render(); stops.push(() => act(() => root.unmount()));
    return { form, set: change => { state = { ...state, ...change }; return render(); }, settle: run => act(async () => { run(); }) };
  }
  if (adapter === 'vue') {
    const live = shallowReactive({ props: state }), app = createApp({ render: () => h((vue as unknown as Record<string, never>)[control.vue!]!, { id: 'field', ...live.props }) });
    app.config.warnHandler = () => {}; app.mount(form); stops.push(() => app.unmount());
    const wait = async () => { for (let count = 0; count < 3; count++) await nextTick(); };
    return { form, set: async change => { live.props = { ...live.props, ...change }; await wait(); }, settle: async run => { run(); await wait(); } };
  }
  if (adapter === 'angular') {
    class Host { props = state; }
    const inputs = Object.keys({ ...state, error: '', 'aria-invalid': '' }).map(name => `[${name}]="$any(props)['${name}']"`).join(' '), id = control.angular === 'hw-multi-select' ? '' : 'controlId="field"';
    Component({ standalone: true, imports, template: `<${control.angular} ${id} ${inputs} />` })(Host);
    const fixture = TestBed.createComponent(Host); form.append(fixture.nativeElement); fixture.detectChanges();
    const wait = async () => { for (let count = 0; count < 3; count++) { await Promise.resolve(); fixture.detectChanges(); } };
    return { form, set: async change => { state = { ...state, ...change }; fixture.componentInstance.props = state; fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck(); await wait(); }, settle: async run => { run(); await wait(); } };
  }
  form.innerHTML = `<div class="hw-field">${control.vanilla}</div>`; stops.push(vanilla.enhance(form));
  return { form, set: async () => {}, settle: async run => { run(); await Promise.resolve(); await Promise.resolve(); } };
}
/** The state on each element that carries it. */
const state = (view: View, control: Control, target = control.target ?? '#field') => [...new Set([...view.form.querySelectorAll(target)].map(element => element.getAttribute('aria-invalid')))];
const submit = (view: View, control: Control) => view.settle(() => { if (control.custom) for (const input of view.form.querySelectorAll('input')) input.setCustomValidity('The server refused this value.'); view.form.requestSubmit(); });

for (const adapter of ['react', 'vue', 'angular', 'vanilla'] as const) describe(`${adapter} form controls`, () => {
  const table = Object.entries(controls).filter(([, control]) => control[adapter]);
  it.each(table)('[validation-submission] %s is invalid after a failed submission, until it is valid or its form resets', async (_name, control) => {
    const view = await mount(adapter, control); expect(state(view, control)).toEqual([null]);
    const prevented: boolean[] = []; view.form.addEventListener('invalid', failure => { prevented.push(failure.defaultPrevented); }, true);
    await submit(view, control); expect(state(view, control)).toEqual(['true']); expect(prevented.length).toBeGreaterThan(0); expect(prevented).not.toContain(true);
    expect([...view.form.querySelectorAll('[aria-invalid="true"]')].filter(element => !element.matches(control.target ?? '#field'))).toEqual([]);
    await view.settle(() => control.fix(view.form)); expect(state(view, control)).toEqual([null]);
    await view.settle(() => view.form.reset()); expect(state(view, control)).toEqual([null]);
    await submit(view, control); expect(state(view, control)).toEqual(['true']);
    await view.settle(() => view.form.reset()); expect(state(view, control)).toEqual([null]);
    // A submission that fails right after a reset, in the same task, is the later of the two.
    await view.settle(() => { view.form.reset(); view.form.requestSubmit(); }); expect(state(view, control)).toEqual(['true']);
  });
  it.each(table.filter(([, control]) => control.begin))('[validation-unfinished] %s stays invalid after a value that does not keep its rule yet', async (_name, control) => {
    const view = await mount(adapter, control); await submit(view, control); await view.settle(() => control.begin!(view.form));
    expect(view.form.querySelectorAll('[aria-invalid="true"]')).toHaveLength(1); expect([...view.form.querySelectorAll('input')].every(input => input.validity.valid)).toBe(false);
    await view.settle(() => control.fix(view.form)); expect(view.form.querySelector('[aria-invalid="true"]')).toBeNull();
  });
  it.each(table)('[validation-custom] %s counts a custom validity of the application, until the application withdraws it', async (_name, control) => {
    const view = await mount(adapter, control, { required: undefined }), natives = () => view.form.querySelectorAll<HTMLInputElement>('input:not([type=hidden]), select, textarea');
    const withdraw = () => { for (const native of natives()) native.setCustomValidity(''); }; view.form.addEventListener('input', withdraw); view.form.addEventListener('change', withdraw);
    await view.settle(() => { for (const native of natives()) native.setCustomValidity('Already used.'); view.form.requestSubmit(); }); expect(state(view, control)).toEqual(['true']);
    const failures = vi.fn(); view.form.addEventListener('invalid', failures, true); await view.settle(() => view.form.requestSubmit()); expect(failures).toHaveBeenCalled(); expect(state(view, control)).toEqual(['true']);
    await view.settle(() => control.fix(view.form)); expect(state(view, control)).toEqual([null]);
  });
  // ToggleGroup blocks the submission with a checkbox of its own, which the application never sees.
  it.each(table.filter(([name]) => name !== 'ToggleGroup'))('[validation-own] %s keeps a custom validity of the application while its own rule holds', async (_name, control) => {
    const view = await mount(adapter, control), natives = () => [...view.form.querySelectorAll<HTMLInputElement>('input:not([type=hidden]), select, textarea')];
    await view.settle(() => control.fix(view.form)); await view.settle(() => { for (const native of natives()) native.setCustomValidity('Already used.'); });
    await view.set({ hint: 'Another hint' }); await view.settle(() => natives()[0]!.dispatchEvent(new Event('change', { bubbles: true })));
    expect(new Set(natives().map(native => native.validationMessage))).toEqual(new Set(['Already used.']));
  });
  it.each(table)('[validation-cleanup] %s leaves no listener on the document after it is removed', async (_name, control) => {
    const held = new Set<string>(), ids = new Map<unknown, number>(); let added = 0;
    const note = (type: string, listener: unknown, options: unknown) => { if (!ids.has(listener)) ids.set(listener, ids.size); return `${type} ${ids.get(listener)} ${typeof options === 'object' ? Boolean((options as AddEventListenerOptions | null)?.capture) : Boolean(options)}`; };
    const { addEventListener: add, removeEventListener: remove } = document;
    // React listens for selectionchange once per document and keeps it.
    vi.spyOn(document, 'addEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => { if (type !== 'selectionchange') { added++; const entry = note(type, listener, options); held.add(entry); if (typeof options === 'object') options.signal?.addEventListener('abort', () => held.delete(entry)); } add.call(document, type, listener, options); });
    vi.spyOn(document, 'removeEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) => { held.delete(note(type, listener, options)); remove.call(document, type, listener, options); });
    const view = await mount(adapter, control, adapter === 'vanilla' ? {} : { label: undefined, 'aria-label': 'Field' });
    await submit(view, control); await view.set({ error: 'Not accepted' }); expect(added).toBeGreaterThan(0);
    for (const stop of stops.splice(0)) await stop(); TestBed.resetTestingModule(); expect([...held]).toEqual([]);
  });
  if (adapter === 'vanilla') return;
  it.each(table.filter(([, control]) => control.value))('[validation-value] %s becomes valid through a value the application sets', async (_name, control) => {
    const name = adapter === 'react' ? control.value!.react ?? 'value' : adapter === 'vue' ? 'modelValue' : 'value';
    const view = await mount(adapter, control, { [name]: control.value!.empty, ...(adapter === 'react' && control.value!.react ? { onChange: () => {} } : {}) });
    await submit(view, control); expect(state(view, control)).toEqual(['true']);
    await view.set({ [name]: control.value!.valid }); expect(state(view, control)).toEqual([null]);
  });
  // Angular has no controlled-only mode: the application writes the former value back.
  if (adapter !== 'angular') it.each(table.filter(([, control]) => control.value))('[validation-refused] %s stays invalid when the application does not accept the value', async (_name, control) => {
    const name = adapter === 'react' ? control.value!.react ?? 'value' : 'modelValue';
    const view = await mount(adapter, control, { [name]: control.value!.empty, ...(adapter === 'react' && control.value!.react ? { onChange: () => {} } : {}) });
    await submit(view, control); expect(state(view, control)).toEqual(['true']); await view.settle(() => control.fix(view.form)); expect(state(view, control)).toEqual(['true']);
  });
  it.each(table)('[validation-application] %s is invalid for an application error and for an explicit aria-invalid', async (_name, control) => {
    const view = await mount(adapter, control, { error: 'Not accepted' }), read = () => state(view, control, control.group); expect(read()).toEqual(['true']);
    await view.set({ error: undefined }); expect(read()).toEqual([null]);
    await view.set({ 'aria-invalid': true }); expect(read()).toEqual(['true']);
    await view.set({ error: 'Not accepted', 'aria-invalid': false }); expect(read()).toEqual(['true']);
  });
  it.each(table)('[validation-late-error] %s without a visible label still follows its form when an error puts it into a wrapper', async (_name, control) => {
    const view = await mount(adapter, control, { label: undefined, 'aria-label': 'Field' });
    await submit(view, control); await view.set({ error: 'Not accepted' }); expect(state(view, control)).toEqual(['true']);
    await view.settle(() => control.fix(view.form)); await view.set({ error: undefined }); expect(state(view, control)).toEqual([null]);
    await view.settle(() => view.form.reset()); await submit(view, control); expect(state(view, control)).toEqual(['true']);
    await view.settle(() => view.form.reset()); expect(state(view, control)).toEqual([null]);
  });
});

for (const adapter of ['react', 'vue', 'vanilla'] as const) it(`[validation-radio] ${adapter} clears every radio of a group when one is chosen`, async () => {
  const form = document.createElement('form'); document.body.append(form); form.addEventListener('submit', submitted => submitted.preventDefault());
  if (adapter === 'react') { const root = createRoot(form); await act(() => root.render(['a', 'b'].map(value => createElement(react.Radio, { key: value, label: value, name: 'field', value, required: true })))); stops.push(() => act(() => root.unmount())); }
  else if (adapter === 'vue') { const app = createApp({ render: () => ['a', 'b'].map(value => h(vue.Radio, { label: value, name: 'field', value, required: true })) }); app.mount(form); stops.push(() => app.unmount()); }
  else { form.innerHTML = '<label class="hw-choice"><input class="hw-radio" type="radio" name="field" value="a" required>a</label><label class="hw-choice"><input class="hw-radio" type="radio" name="field" value="b" required>b</label>'; stops.push(vanilla.enhance(form)); }
  const read = () => [...form.querySelectorAll('input')].map(input => input.getAttribute('aria-invalid')), settle = (run: () => void) => act(async () => { run(); await nextTick(); await nextTick(); });
  expect(read()).toEqual([null, null]); await settle(() => form.requestSubmit()); expect(read()).toEqual(['true', 'true']);
  await settle(() => form.querySelectorAll('input')[1]!.click()); expect(read()).toEqual([null, null]);
});

it('[validation-value] vanilla controllers with a silent setValue end a failed submission through it', () => {
  const form = document.createElement('form'); document.body.append(form); form.addEventListener('submit', submitted => submitted.preventDefault()); form.innerHTML = controls.NumberField!.vanilla + controls.SearchField!.vanilla.replaceAll('"field"', '"query"');
  const number = vanilla.createNumberField(form.querySelector('[data-hw=number-field]')!), search = vanilla.createSearchField(form.querySelector('[data-hw=search-field]')!); stops.push(() => { number.destroy(); search.destroy(); });
  const read = () => ['#field', '#query'].map(selector => form.querySelector(selector)!.getAttribute('aria-invalid'));
  form.requestSubmit(); expect(read()).toEqual(['true', 'true']);
  number.setValue(2); search.setValue('text'); expect(read()).toEqual([null, null]);
});
it('[validation-value] a vanilla ToggleGroup ends a failed submission when the application selects an option', () => {
  const form = document.createElement('form'); document.body.append(form); form.addEventListener('submit', submitted => submitted.preventDefault()); form.innerHTML = controls.ToggleGroup!.vanilla;
  const group = form.querySelector('fieldset')!, controller = vanilla.createToggleGroup(group); stops.push(() => controller.destroy());
  form.requestSubmit(); expect(group.getAttribute('aria-invalid')).toBe('true');
  controller.select('a'); expect(form.checkValidity()).toBe(true); expect(group.getAttribute('aria-invalid')).toBeNull();
});
