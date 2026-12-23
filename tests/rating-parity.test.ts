// The answer of a Rating: its markup, its role and name, the way back from it and the words for a missing one. The same cases
// in the four adapters.
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { createElement as r, act } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString as renderReact } from 'react-dom/server';
import { createApp, createSSRApp, h, nextTick, shallowReactive } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../packages/core/dist/index.js';
import { ratingMarkup, type RatingShape } from '../apps/fixture-host/src/shared/rating-markup';
import { provideHawiyah } from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import { page } from '../packages/angular/test/fixtures/page';
import { HawiyahProvider as ReactProvider, Rating as ReactRating } from '../packages/react/src/index';
import { createRating, enhance, type RatingController } from '../packages/vanilla/src/index';
import { HawiyahProvider as VueProvider, Rating as VueRating } from '../packages/vue/src/index';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const frameworks = ['react', 'vue', 'angular'] as const, adapters = ['vanilla', ...frameworks] as const;
type Adapter = typeof adapters[number];
interface Mounted { form: HTMLFormElement; group: () => HTMLFieldSetElement; stars: () => HTMLInputElement[]; changes: unknown[]; set: (props: Partial<RatingShape>) => Promise<void>; press: (control: HTMLElement) => Promise<void>; controller?: RatingController }
const cleanup: Array<() => unknown> = [], nameOf = (value: number, max: number) => `${value} of ${max}`;
let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));

beforeAll(() => { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); });
beforeEach(() => { vi.useFakeTimers(); resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(async () => {
  for (const end of cleanup.splice(0).reverse()) await end();
  vi.runAllTimers(); TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.useRealTimers();
});

const score: RatingShape = { id: 'score', label: 'How was the service?', name: 'score' };
const reactProps = ({ value, ...shape }: RatingShape) => ({ ...shape, defaultValue: value, getRatingLabel: nameOf });
const vueProps = ({ value, readOnly, ...shape }: RatingShape) => ({ ...shape, defaultValue: value, readonly: readOnly, getRatingLabel: nameOf });
const angularInputs = ['controlId', 'label', 'name', 'max', 'required', 'disabled', 'readOnly', 'hint', 'error', 'clearLabel', 'clearedMessage', 'requiredMessage'] as const;

async function mount(adapter: Adapter, shape: RatingShape): Promise<Mounted> {
  const host = document.createElement('div'), changes: unknown[] = []; document.body.append(host);
  const group = () => host.querySelector<HTMLFieldSetElement>('.hw-rating')!, stars = () => [...group().querySelectorAll<HTMLInputElement>('input[type="radio"]')], base = { group, stars, changes };
  let current = shape;
  if (adapter === 'vanilla') {
    host.innerHTML = `<form>${ratingMarkup(shape, nameOf)}</form>`;
    const controller = createRating(group(), { onValueChange: value => changes.push(value) }); cleanup.push(() => controller.destroy());
    return { ...base, form: host.querySelector('form')!, controller, press: async control => { control.click(); await Promise.resolve(); }, set: async props => {
      if ('disabled' in props) group().disabled = Boolean(props.disabled); if ('readOnly' in props) group().dataset.hwReadonly = String(Boolean(props.readOnly)); await Promise.resolve();
    } };
  }
  if (adapter === 'react') {
    const root = createRoot(host), draw = () => act(async () => root.render(r('form', null, r(ReactRating, { ...reactProps(current), onValueChange: value => changes.push(value) }))));
    await draw(); cleanup.push(() => act(async () => root.unmount()));
    return { ...base, form: host.querySelector('form')!, press: control => act(async () => control.click()), set: async props => { current = { ...current, ...props }; await draw(); } };
  }
  if (adapter === 'vue') {
    const state = shallowReactive({ shape }), app = createApp({ render: () => h('form', null, [h(VueRating, { ...vueProps(state.shape), 'onUpdate:modelValue': (value: number) => { changes.push(value); } })]) });
    app.mount(host); await nextTick(); cleanup.push(() => app.unmount());
    return { ...base, form: host.querySelector('form')!, press: async control => { control.click(); await nextTick(); await nextTick(); }, set: async props => { state.shape = { ...state.shape, ...props }; await nextTick(); } };
  }
  const inputs = (next: RatingShape) => ({ max: 5, hint: '', error: '', clearLabel: '', clearedMessage: '', requiredMessage: '', name: '', ...next, controlId: next.id });
  const scene = page(`<form><hw-rating [getRatingLabel]="nameOf" ${angularInputs.map(name => `[${name}]="p.${name}"`).join(' ')} [(value)]="value" (valueChange)="changes.push($event)" /></form>`, { p: inputs(shape), value: shape.value ?? 0, nameOf, changes });
  host.append(scene.fixture.nativeElement); cleanup.push(() => scene.fixture.destroy());
  return { ...base, form: host.querySelector('form')!, press: async control => { control.click(); scene.update(); }, set: async props => { current = { ...current, ...props }; scene.update({ p: inputs(current) }); } };
}
/** The markup of the group, with every id of the group as its place in the page. */
function markup(group: HTMLElement): string {
  const ids = [...group.querySelectorAll('[id]')].map(element => element.id), known = (value: string) => value.split(' ').map(id => ids.includes(id) ? `#${ids.indexOf(id)}` : id).join(' ');
  const write = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const element = node as HTMLElement, names = [...element.attributes].filter(({ name }) => !/^(_ng|ng-|data-hw|hwbutton$|checked$|value$|variant$|size$|class$)/.test(name) && !(element === group && name === 'id')).map(({ name, value }) => ` ${name}="${/^(id|aria-labelledby|aria-describedby)$/.test(name) ? known(value) : value}"`).sort();
    return `<${element.localName}.${[...element.classList].sort().join('.')}${names.join('')}>${[...element.childNodes].map(write).join('')}</${element.localName}>`;
  };
  return write(group);
}
const answer = ({ stars, group }: Mounted) => [stars().findIndex(star => star.checked) + 1, group().querySelectorAll('label[data-selected="true"]').length];
const clearButton = ({ group }: Mounted) => group().querySelector<HTMLButtonElement>('.hw-choice-clear');
const said = () => [...document.querySelectorAll('[data-hw-announcer]')].map(region => region.textContent).join('');
const wait = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };

const shapes: Record<string, RatingShape> = {
  'an answer with a hint': { ...score, value: 3, hint: 'Your answer has no name on it.' }, 'no answer yet': { ...score, max: 3 }, 'a required answer that is missing': { ...score, required: true, error: 'Choose a number of stars.' },
  'an answer that can be taken back': { ...score, value: 2, clearLabel: 'Clear the answer', hint: 'Your answer has no name on it.' }, 'a read-only answer': { ...score, value: 4, readOnly: true, clearLabel: 'Clear the answer' }, 'an answer that is unavailable': { ...score, value: 4, disabled: true, clearLabel: 'Clear the answer' },
};
it.each(frameworks.flatMap(adapter => Object.keys(shapes).map(name => [adapter, name] as const)))('[RATING-20] %s writes the documented markup: %s', async (adapter, name) => {
  const reference = await mount('vanilla', shapes[name]!), own = await mount(adapter, shapes[name]!);
  expect(markup(own.group())).toBe(markup(reference.group())); expect(answer(own)).toEqual([shapes[name]!.value ?? 0, shapes[name]!.value ?? 0]); expect(warnings()).toEqual([]);
});

it.each(adapters)('[RATING-21] %s is a radiogroup with the name of its legend and what it requires', async adapter => {
  const { group, set } = await mount(adapter, { ...score, required: true }), legend = group().querySelector('legend')!;
  expect(legend.id).not.toBe(''); expect(['role', 'aria-labelledby', 'aria-required'].map(name => group().getAttribute(name))).toEqual(['radiogroup', legend.id, 'true']);
  if (adapter !== 'vanilla') { await set({ required: false }); expect(group().hasAttribute('aria-required')).toBe(false); }
});
it('[RATING-21] vanilla adds the role, the name and what it requires to markup without them, and takes them back', () => {
  document.body.innerHTML = '<fieldset class="hw-rating"><legend>Score</legend><label><input type="radio" name="score" value="1" required checked>1</label><label><input type="radio" name="score" value="2" required>2</label></fieldset>';
  const written = document.body.innerHTML, group = document.querySelector('fieldset')!, controller = createRating(group);
  expect([group.getAttribute('role'), group.getAttribute('aria-labelledby') === group.querySelector('legend')!.id, group.getAttribute('aria-required')]).toEqual(['radiogroup', true, 'true']); controller.destroy(); expect(document.body.innerHTML).toBe(written);
});
it.each(frameworks)('[RATING-21] %s keeps the name that the application gives, and writes no empty legend', async adapter => {
  const host = document.createElement('div'); document.body.append(host); host.innerHTML = '<h2 id="heading">Score</h2><div></div>'; const place = host.lastElementChild as HTMLElement, own = { 'aria-labelledby': 'heading', getRatingLabel: nameOf };
  if (adapter === 'react') { const root = createRoot(place); cleanup.push(() => act(async () => root.unmount())); await act(async () => root.render(r(ReactRating, own))); }
  if (adapter === 'vue') { const app = createApp({ render: () => h(VueRating, own) }); app.mount(place); cleanup.push(() => app.unmount()); }
  if (adapter === 'angular') place.append(page('<hw-rating aria-labelledby="heading" [getRatingLabel]="nameOf" />', { nameOf }).fixture.nativeElement);
  expect(place.querySelector('fieldset')!.getAttribute('aria-labelledby')).toBe('heading'); expect(place.querySelector('legend')).toBeNull();
});

it.each(adapters)('[RATING-22] %s takes the answer back: 0 is reported once, the focus moves to the first star and the message is said', async adapter => {
  const mounted = await mount(adapter, { ...score, clearLabel: 'Clear the answer', clearedMessage: 'The answer is cleared' }), { stars, changes, form, press, set, group } = mounted;
  expect(clearButton(mounted)).toBeNull(); await press(stars()[3]!); expect(changes).toEqual([4]); expect(answer(mounted)).toEqual([4, 4]);
  const button = clearButton(mounted)!; expect([button.textContent, button.type, button.dataset.variant, button.dataset.size, button.getAttribute('aria-describedby'), button.previousElementSibling!.localName]).toEqual(['Clear the answer', 'button', 'link', 'sm', group().querySelector('legend')!.id, 'label']);
  await act(async () => button.focus()); await press(button); await wait(200);
  expect(changes).toEqual([4, 0]); expect(answer(mounted)).toEqual([0, 0]); expect(new FormData(form).get('score')).toBeNull(); expect(clearButton(mounted)).toBeNull(); expect(document.activeElement).toBe(stars()[0]); expect(said()).toBe('The answer is cleared');
  await press(stars()[1]!); expect(clearButton(mounted)).not.toBeNull(); await set({ readOnly: true }); expect(clearButton(mounted)).toBeNull(); await set({ readOnly: false, disabled: true }); expect(clearButton(mounted)).toBeNull(); expect(warnings()).toEqual([]);
});
it.each(adapters)('[RATING-22] %s says nothing without a message, and offers no way back from a required answer', async adapter => {
  const quiet = await mount(adapter, { ...score, value: 2, clearLabel: 'Clear the answer' }); await quiet.press(clearButton(quiet)!); await wait(200); expect(said()).toBe(''); expect(quiet.changes).toEqual([0]);
  const required = await mount(adapter, { ...score, id: 'needed', name: 'needed', value: 2, required: true, clearLabel: 'Clear the answer' }); expect(clearButton(required)).toBeNull(); expect(warnings()).toEqual([expect.stringMatching(/ating ignores "clearLabel" while required is set/)]);
});
it.each(adapters)('[RATING-22] %s: a reset gives the first answer back, also after it was taken back', async adapter => {
  const mounted = await mount(adapter, { ...score, value: 3, clearLabel: 'Clear the answer' }), { form, press, changes } = mounted; await press(clearButton(mounted)!); expect(answer(mounted)).toEqual([0, 0]);
  await act(async () => { form.reset(); await Promise.resolve(); await Promise.resolve(); }); await mounted.set({}); expect(answer(mounted)).toEqual([3, 3]); expect(changes).toEqual([0, 3]); expect(clearButton(mounted)).not.toBeNull();
});

it.each(adapters)('[RATING-23] %s: a required answer is asked for in the words of the application, only while it is missing', async adapter => {
  const { stars, press, form } = await mount(adapter, { ...score, required: true, requiredMessage: 'Choose a number of stars' });
  expect(form.checkValidity()).toBe(false); expect(stars()[0]!.validationMessage).toBe('Choose a number of stars'); await press(stars()[2]!); expect(form.checkValidity()).toBe(true); expect(stars()[0]!.validationMessage).toBe('');
  const plain = await mount(adapter, { ...score, id: 'plain', name: 'plain', required: true }); expect(plain.stars()[0]!.validity.customError).toBe(false); expect(plain.form.checkValidity()).toBe(false); expect(warnings()).toEqual([]);
});
it.each(adapters)('[RATING-23] %s takes the words from what the application gives once for all', async adapter => {
  const texts = { requiredMessage: 'Give an answer' }, shape = { ...score, required: true }, host = document.createElement('div'); document.body.append(host);
  if (adapter === 'vanilla') { host.innerHTML = ratingMarkup(shape, nameOf); cleanup.push(enhance(host, { texts })); }
  if (adapter === 'react') { const root = createRoot(host); cleanup.push(() => act(async () => root.unmount())); await act(async () => root.render(r(ReactProvider, { texts }, r(ReactRating, reactProps(shape))))); }
  if (adapter === 'vue') { const app = createApp({ render: () => h(VueProvider, { texts }, () => h(VueRating, vueProps(shape))) }); app.mount(host); cleanup.push(() => app.unmount()); await nextTick(); }
  if (adapter === 'angular') { TestBed.configureTestingModule({ providers: [provideHawiyah({ texts })] }); host.append(page('<hw-rating label="Score" name="score" required [getRatingLabel]="nameOf" />', { nameOf }).fixture.nativeElement); }
  expect(host.querySelector('input')!.validationMessage).toBe('Give an answer');
});

it.each(['react', 'vue'] as const)('[RATING-24] %s: the server writes what the browser starts from', async adapter => {
  // A mark that a script sets on a control that it asks for its value.
  const asWritten = (host: HTMLElement) => host.innerHTML.replace(/ data-hw-filled="[^"]*"/g, '');
  for (const [name, shape] of Object.entries(shapes)) {
    const host = document.createElement('div'); document.body.append(host); const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    if (adapter === 'react') { const node = r(ReactRating, reactProps(shape)); host.innerHTML = renderReact(node); const written = host.innerHTML; let root!: ReturnType<typeof hydrateRoot>; await act(async () => { root = hydrateRoot(host, node); }); expect(asWritten(host), name).toBe(written); await act(async () => root.unmount()); }
    else { const render = () => h(VueRating, vueProps(shape)); host.innerHTML = await renderVue(createSSRApp({ render })); const written = host.innerHTML, app = createSSRApp({ render }); app.mount(host); await nextTick(); expect(asWritten(host), name).toBe(written); app.unmount(); }
    expect(errors, name).not.toHaveBeenCalled(); expect(warnings(), name).toEqual([]); errors.mockRestore(); host.remove();
  }
});
it('[RATING-25] vanilla leaves the page as it was written, also with an answer that was taken back', () => {
  const host = document.createElement('div'); document.body.append(host);
  for (const shape of Object.values(shapes)) { host.innerHTML = ratingMarkup(shape, nameOf); const written = host.innerHTML, group = host.firstElementChild as HTMLElement, controller = createRating(group); group.querySelectorAll('input')[1]!.click(); host.querySelector<HTMLButtonElement>('.hw-choice-clear')?.click(); controller.destroy(); expect(host.innerHTML).toBe(written); }
});
