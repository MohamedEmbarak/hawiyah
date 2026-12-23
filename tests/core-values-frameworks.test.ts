// A framework writes to the document at a moment of its own, and the helpers of @hawiyah/core/internal have to know of it in
// time. The components here call them as their comments say: from a layout effect in React, which starts them twice, from
// onUpdated in Vue, and from afterEveryRender and with detectChanges in Angular, here without zones.
import '@angular/compiler';
import { afterEveryRender, ChangeDetectorRef, Component, createComponent, ElementRef, inject, provideZonelessChangeDetection, signal } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { createElement, StrictMode, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { createApp, h, onBeforeUnmount, onMounted, onUpdated, reactive, ref } from 'vue';
import { observeFieldFocus, observeReadonlySelect, observeRequiredMessage } from '../packages/core/src/internal.js';

interface State { city: string; message: string }
interface Mounted { write(state: State): void; end(): void }
type Running = ReturnType<typeof begin>;
const cities = ['riyadh', 'jeddah', 'tabuk'], start: State = { city: 'riyadh', message: 'Agree first' };
function begin(form: HTMLElement, getMessage: () => string, release: () => void) {
  const select = observeReadonlySelect(form.querySelector('select')!), message = observeRequiredMessage(form.getElementsByTagName('input'), getMessage), focus = observeFieldFocus(form.querySelector('.draft')!, { release });
  return { refresh() { select.refresh(); message.refresh(); }, destroy() { for (const helper of [select, message, focus]) helper.destroy(); } };
}

function ReactFields({ city, message }: State) {
  const form = useRef<HTMLFormElement>(null), running = useRef<Running>(undefined), latest = useRef({ message, release() {} }), [draft, setDraft] = useState(''), [tags, setTags] = useState<string[]>([]);
  useLayoutEffect(() => { latest.current = { message, release() { setTags([...tags, draft]); setDraft(''); } }; running.current?.refresh(); });
  useLayoutEffect(() => { const helpers = running.current = begin(form.current!, () => latest.current.message, () => latest.current.release()); return () => helpers.destroy(); }, []);
  return createElement('form', { ref: form }, createElement('select', { value: city, 'data-hw-readonly': 'true', onChange() {} }, cities.map(value => createElement('option', { key: value, value }, value))), createElement('input', { type: 'checkbox', required: true }),
    tags.map(tag => createElement('input', { key: tag, type: 'hidden', name: 'tag', value: tag })), createElement('input', { className: 'draft', value: draft, onChange: (event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value) }), createElement('button', null, 'Send'));
}
const VueFields = { props: ['city', 'message'], setup(props: State) {
  const form = ref<HTMLElement>(), draft = ref(''), tags = ref<string[]>([]); let helpers: Running;
  onMounted(() => { helpers = begin(form.value!, () => props.message, () => { tags.value = [...tags.value, draft.value]; draft.value = ''; }); }); onUpdated(() => helpers.refresh()); onBeforeUnmount(() => helpers.destroy());
  return () => h('form', { ref: form }, [h('select', { 'data-hw-readonly': 'true' }, cities.map(value => h('option', { value, selected: value === props.city }, value))), h('input', { type: 'checkbox', required: true }),
    tags.value.map(tag => h('input', { type: 'hidden', name: 'tag', value: tag })), h('input', { class: 'draft', value: draft.value, onInput: (event: Event) => { draft.value = (event.target as HTMLInputElement).value; } }), h('button', 'Send')]);
} };
class AngularFields {
  cities = cities; city = signal(start.city); message = signal(start.message); draft = signal(''); tags = signal<string[]>([]); helpers?: Running;
  host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement; changes = inject(ChangeDetectorRef);
  constructor() { afterEveryRender(() => this.helpers?.refresh()); }
  ngAfterViewInit() { this.helpers = begin(this.host.querySelector('form')!, () => this.message(), () => { this.tags.update(tags => [...tags, this.draft()]); this.draft.set(''); this.changes.detectChanges(); }); }
  ngOnDestroy() { this.helpers?.destroy(); }
}
Component({ selector: 'x-fields', template: `<form><select data-hw-readonly="true">@for (value of cities; track value) { <option [value]="value" [selected]="value === city()">{{ value }}</option> }</select><input type="checkbox" required>
  @for (tag of tags(); track tag) { <input type="hidden" name="tag" [value]="tag"> }<input class="draft" [value]="draft()" (input)="draft.set($any($event.target).value)"><button>Send</button></form>` })(AngularFields);

const frameworks: Record<string, (host: HTMLElement) => Mounted | Promise<Mounted>> = {
  react(host) { const root = createRoot(host), write = (state: State) => root.render(createElement(StrictMode, null, createElement(ReactFields, state))); write(start); return { write, end: () => root.unmount() }; },
  vue(host) { const state = reactive({ ...start }), app = createApp({ render: () => h(VueFields, { ...state }) }); app.mount(host); return { write: next => { Object.assign(state, next); }, end: () => app.unmount() }; },
  async angular(host) {
    const application = await createApplication({ providers: [provideZonelessChangeDetection()] }), fields = createComponent(AngularFields, { environmentInjector: application.injector, hostElement: host });
    application.attachView(fields.hostView); await application.whenStable();
    return { write: ({ city, message }) => { fields.instance.city.set(city); fields.instance.message.set(message); }, end: () => application.destroy() };
  },
};
const tick = () => new Promise(resolve => setImmediate(resolve));
let mounted: Mounted | undefined;
afterEach(() => { mounted?.end(); mounted = undefined; document.body.replaceChildren(); });

it.each(Object.keys(frameworks))('[CORE-FRAMEWORK-01] %s: the helpers know what was rendered, and what release writes is sent', async name => {
  const host = document.createElement('div'), sent: unknown[][] = []; document.body.append(host); mounted = await frameworks[name]!(host); while (!host.querySelector('form')) await tick(); await tick();
  const form = host.querySelector('form')!, select = form.querySelector('select')!, agree = form.querySelector<HTMLInputElement>('[type=checkbox]')!, draft = form.querySelector<HTMLInputElement>('.draft')!, button = form.querySelector('button')!;
  const choose = (value: string) => { select.value = value; for (const type of ['input', 'change']) select.dispatchEvent(new Event(type, { bubbles: true })); };
  // A picker that is open all the same: the reader chooses at the moment in which the new value stands in the document.
  for (const city of ['jeddah', 'tabuk', 'riyadh']) {
    mounted.write({ city, message: `Agree before ${city}` }); while (select.value !== city) await tick();
    choose(city === 'jeddah' ? 'tabuk' : 'jeddah'); expect(select.value).toBe(city); expect(agree.validationMessage).toBe(`Agree before ${city}`);
  }
  form.addEventListener('submit', event => { event.preventDefault(); sent.push(new FormData(form).getAll('tag')); });
  agree.click(); draft.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(draft, 'permits'); draft.dispatchEvent(new Event('input', { bubbles: true })); await tick(); await tick();
  // A press of the submit button. Between its mouseup and its click a browser runs microtasks and nothing else.
  const press = (type: string) => button.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true })); press('mousedown'); draft.blur(); press('mouseup'); for (let turn = 0; turn < 9; turn++) await Promise.resolve(); press('click');
  expect(sent).toEqual([['permits']]);
  mounted.end(); mounted = undefined; choose('tabuk'); expect(select.value).toBe('tabuk'); expect(agree.validationMessage).toBe('');
});
