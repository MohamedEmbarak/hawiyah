// Button, IconButton and ButtonGroup: the same cases in the four adapters. Each case describes a button once, by the names
// that the frameworks share; `mount` writes it as an application of the adapter would.
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { createElement as r, act, StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString as renderReact } from 'react-dom/server';
import { createApp, createSSRApp, h, nextTick, shallowReactive } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../packages/core/dist/index.js';
import { buttonMarkup, type ButtonShape } from '../apps/fixture-host/src/shared/button-markup';
import { provideHawiyah } from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import { page } from '../packages/angular/test/fixtures/page';
import { Button as ReactButton, ButtonGroup as ReactGroup, HawiyahProvider as ReactProvider, IconButton as ReactIconButton, Menu as ReactMenu, Tooltip as ReactTooltip } from '../packages/react/src/index';
import { createButton, enhance, getController, type ButtonController } from '../packages/vanilla/src/index';
import { Button as VueButton, ButtonGroup as VueGroup, HawiyahProvider as VueProvider, IconButton as VueIconButton, Menu as VueMenu, Tooltip as VueTooltip } from '../packages/vue/src/index';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Props = Record<string, unknown>;
interface Scene { icon?: boolean; props: Props; text?: string; onPress?: (event: Event) => void; onPressedChange?: (pressed: boolean) => void }
interface Mounted { host: HTMLElement; button: () => HTMLElement; set: (props: Props) => Promise<void>; controller?: ButtonController }
const frameworks = ['react', 'vue', 'angular'] as const, adapters = ['vanilla', ...frameworks] as const;
type Adapter = typeof adapters[number];
const cleanup: Array<() => unknown> = [];
/** What an Angular application does after an event of its page. */
let refresh: Array<() => void> = [];
let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));

beforeAll(() => { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); });
beforeEach(() => {
  vi.useFakeTimers(); resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  // jsdom takes no focus for a visible one. In these tests every focus comes from the keyboard.
  const { matches } = Element.prototype; vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) { return selector === ':focus-visible' ? this === document.activeElement : matches.call(this, selector); });
});
afterEach(async () => {
  refresh = []; for (const end of cleanup.splice(0).reverse()) await end();
  vi.runAllTimers(); TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.useRealTimers();
});

const isAttribute = (name: string) => /^(aria-|data-|id$|name$|value$|form$|href$|rel$|class$)/.test(name);
/** The markup that an application writes for the vanilla adapter. `loading` belongs to the controller. */
const authored = ({ props: { loading: _loading, loadingMessage: _message, ...props }, text }: Scene) => buttonMarkup({ ...props, text } as ButtonShape);
/** The attributes that Angular binds: an input of the component by its name, everything else as an attribute. */
const angularButton = ({ icon, props, text = '' }: Scene, listens: { press: boolean; change: boolean }) => {
  const tag = props.href === undefined ? 'button' : 'a', bound = [...new Set([...Object.keys(props), 'loading', 'loadingMessage', 'disabled', ...(icon ? ['label', 'badge', 'badgeLabel'] : [])])].filter(name => name !== 'defaultPressed');
  return `<${tag} ${icon ? 'hwIconButton' : 'hwButton'} ${bound.map(name => name === 'class' ? '[class]="p[\'class\']"' : `[${isAttribute(name) ? 'attr.' : ''}${name}]="p['${name}']"`).join(' ')}${listens.press ? ' (click)="press($event)"' : ''}${listens.change ? ' (pressedChange)="change($event)"' : ''}>${text}</${tag}>`;
};
const reactProps = ({ props, onPress, onPressedChange }: Scene) => ({ ...props, ...(props.class ? { className: props.class, class: undefined } : {}), onClick: onPress && ((event: { nativeEvent: Event; preventDefault(): void }) => { onPress(event as unknown as Event); }), ...(onPressedChange ? { onPressedChange } : {}) });
const vueProps = ({ props, onPress, onPressedChange }: Scene) => ({ ...props, ...(onPress ? { onClick: onPress } : {}), ...(onPressedChange ? { 'onUpdate:pressed': onPressedChange } : {}) });

async function mount(adapter: Adapter, scene: Scene, around: (button: HTMLElement | null) => HTMLElement = button => { const host = document.createElement('div'); if (button) host.append(button); return host; }): Promise<Mounted> {
  const place = around(null); document.body.append(place); const host = (place.querySelector('[data-place]') ?? place) as HTMLElement;
  const button = () => host.querySelector<HTMLElement>('.hw-button')!;
  let current = scene;
  if (adapter === 'vanilla') {
    host.innerHTML = authored(scene); const node = button();
    if (scene.onPress) node.addEventListener('click', scene.onPress);
    const controller = createButton(node, { loadingMessage: scene.props.loadingMessage as string | undefined, onPressedChange: scene.onPressedChange });
    cleanup.push(() => controller.destroy()); if (scene.props.loading) controller.setLoading(true);
    return { host, button, controller, set: async props => {
      if ('loading' in props) controller.setLoading(Boolean(props.loading));
      if ('pressed' in props) controller.setPressed(Boolean(props.pressed));
      if ('disabled' in props) node.toggleAttribute('disabled', Boolean(props.disabled));
    } };
  }
  if (adapter === 'react') {
    const root = createRoot(host), component = scene.icon ? ReactIconButton : ReactButton;
    const draw = () => act(async () => root.render(r(StrictMode, null, r(component as typeof ReactButton, reactProps(current) as never, scene.icon ? undefined : current.text))));
    await draw(); cleanup.push(() => act(async () => root.unmount()));
    return { host, button, set: async props => { current = { ...current, props: { ...current.props, ...props } }; await draw(); } };
  }
  if (adapter === 'vue') {
    const state = shallowReactive({ scene }), component = scene.icon ? VueIconButton : VueButton;
    const app = createApp({ render: () => h(component as typeof VueButton, vueProps(state.scene), state.scene.icon ? undefined : () => state.scene.text) });
    app.mount(host); await nextTick(); cleanup.push(() => app.unmount());
    return { host, button, set: async props => { state.scene = { ...state.scene, props: { ...state.scene.props, ...props } }; await nextTick(); } };
  }
  const props = { ...scene.props }; if ('defaultPressed' in props) props.pressed = props.defaultPressed;
  const listens = { press: Boolean(scene.onPress), change: Boolean(scene.onPressedChange) || 'defaultPressed' in scene.props };
  const view = page(angularButton({ ...scene, props }, listens), { p: props, press: (event: Event) => scene.onPress?.(event), change: (pressed: boolean) => scene.onPressedChange?.(pressed) });
  host.append(view.fixture.nativeElement); cleanup.push(() => view.fixture.destroy()); refresh.push(() => view.update());
  return { host, button, set: async next => { view.update({ p: { ...view.state.p, ...next } } as never); } };
}
/** Markup with the attributes in name order. The generated id of a button is written as "hw-button" in every adapter. */
function markup(node: Node, id?: string): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const element = node as Element, own = id ?? ['aria-labelledby', 'aria-describedby'].flatMap(name => (element.getAttribute(name) ?? '').split(' ')).map(part => /^(.*)-(badge|external)$/.exec(part)?.[1]).find(Boolean);
  const value = (attribute: Attr) => own && ['id', 'aria-labelledby', 'aria-describedby'].includes(attribute.name) ? attribute.value.replaceAll(own, 'hw-button') : attribute.name === 'class' ? [...element.classList].sort().join(' ') : attribute.value;
  // hw-icon is the span of the icon in Angular, whose selector hwButton stays on the element as an attribute.
  const tag = element.localName === 'hw-icon' ? 'span' : element.localName;
  return `<${tag}${[...element.attributes].filter(({ name, value }) => !/^(_ng|ng-|data-hw-bound$|hwbutton$|hwiconbutton$)/.test(name) && !(name === 'class' && !value)).map(attribute => ` ${attribute.name}="${value(attribute)}"`).sort().join('')}>${[...element.childNodes].map(child => markup(child, own ?? 'none')).join('')}</${tag}>`;
}
const written = (scene: Scene) => { const template = document.createElement('template'); template.innerHTML = authored(scene); return markup(template.content.firstElementChild!); };
// The clock of the tests stands still. A button of Vue with a guard among its own listeners would lose every press here.
const press = async (button: HTMLElement) => { let through = true; await act(async () => { through = button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })); }); for (const update of refresh) update(); await nextTick(); return through; };
/** What the page has announced so far, in the order in which it was written. */
function listen(): string[] {
  const said: string[] = [];
  const observer = new MutationObserver(records => { for (const { target, addedNodes } of records) for (const node of [...addedNodes, target]) { const region = (node.nodeType === 1 ? node as Element : node.parentElement)?.closest('[aria-live], [role="status"], [role="log"]'); const text = region?.textContent?.trim(); if (text && said.at(-1) !== text) said.push(text); } });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true }); cleanup.push(() => observer.disconnect());
  return said;
}
const settle = async (time = 1000) => { await act(async () => { await vi.advanceTimersByTimeAsync(time); }); };
const scenes: Record<string, Scene> = {
  plain: { props: {}, text: 'Save' },
  look: { props: { variant: 'secondary', size: 'lg', type: 'submit', fullWidth: true, onColor: true, 'data-testid': 'save' }, text: 'Save' },
  narrow: { props: { variant: 'outline-danger', size: 'sm', fullWidth: 'narrow', onColor: false }, text: 'Delete this draft' },
  icons: { props: { icon: 'download-01', iconEnd: 'arrow-right-01' }, text: 'Download' },
  disabled: { props: { disabled: true }, text: 'Save' },
  reachable: { props: { disabled: true, focusableWhenDisabled: true, 'aria-describedby': 'why' }, text: 'Save' },
  pressed: { props: { variant: 'ghost', defaultPressed: true }, text: 'Bold' },
  link: { props: { href: '#requests', variant: 'outline', iconEnd: 'arrow-right-01' }, text: 'Requests' },
  linkDisabled: { props: { href: '#requests', disabled: true }, text: 'Requests' },
  linkReachable: { props: { href: '#requests', disabled: true, focusableWhenDisabled: true }, text: 'Requests' },
  external: { props: { href: '#guide', external: true, externalLabel: 'opens in a new tab' }, text: 'Guide' },
  iconButton: { icon: true, props: { label: 'Search', icon: 'search-01' } },
  iconButtonAll: { icon: true, props: { label: 'Notifications', icon: 'message-01', id: 'news', variant: 'outline', size: 'sm', shape: 'circle', badge: '3', badgeLabel: '3 unread notifications', tooltipPlacement: 'bottom', 'aria-describedby': 'hint' } },
  iconButtonDot: { icon: true, props: { label: 'Notifications', icon: 'message-01', badgeLabel: 'Unread notifications', tooltip: false } },
  iconButtonLink: { icon: true, props: { label: 'Guide', icon: 'arrow-right-01', href: '#guide', external: true, externalLabel: 'opens in a new tab' } },
};

it.each(adapters.flatMap(adapter => Object.keys(scenes).map(name => [adapter, name] as const)))('[BUTTON-05] %s renders "%s" with the documented markup', async (adapter, name) => {
  const { button } = await mount(adapter, scenes[name]!);
  expect(markup(button())).toBe(written(scenes[name]!)); expect(warnings()).toEqual([]);
});
it.each(Object.keys(scenes))('[BUTTON-06] React and Vue write "%s" on the server as in the browser, and hydrate it', async name => {
  const scene = scenes[name]!, expected = written(scene), read = (html: string) => { const host = document.createElement('div'); host.innerHTML = html; document.body.append(host); return host; };
  const node = r(StrictMode, null, r((scene.icon ? ReactIconButton : ReactButton) as typeof ReactButton, reactProps(scene) as never, scene.icon ? undefined : scene.text));
  const react = read(renderReact(node)); expect(markup(react.querySelector('.hw-button')!)).toBe(expected);
  const recovered = vi.fn(), problems = vi.spyOn(console, 'error').mockImplementation(() => undefined); let root: ReturnType<typeof hydrateRoot>;
  await act(async () => { root = hydrateRoot(react, node, { onRecoverableError: recovered }); }); cleanup.push(() => act(async () => root.unmount()));
  const view = () => h((scene.icon ? VueIconButton : VueButton) as typeof VueButton, vueProps(scene), scene.icon ? undefined : () => scene.text);
  const vue = read(await renderVue(createSSRApp({ render: view }))); expect(markup(vue.querySelector('.hw-button')!)).toBe(expected);
  const app = createSSRApp({ render: view }); app.mount(vue); await nextTick(); cleanup.push(() => app.unmount());
  for (const host of [react, vue]) expect(markup(host.querySelector('.hw-button')!)).toBe(expected);
  expect(recovered).not.toHaveBeenCalled(); expect(problems.mock.calls).toEqual([]); expect(warnings()).toEqual([]);
});
it.each(adapters)('[BUTTON-07] %s keeps the focus, the place in the tab order and the label of a button that loads', async adapter => {
  const { button, set } = await mount(adapter, { props: { loadingMessage: 'Sending your request' }, text: 'Send' });
  const node = button() as HTMLButtonElement; node.focus(); await set({ loading: true });
  expect(button()).toBe(node); expect(document.activeElement).toBe(node); expect(node.disabled).toBe(false); expect(node.tabIndex).toBe(0); expect(node.textContent).toBe('Send');
  expect([node.getAttribute('aria-busy'), node.getAttribute('aria-disabled')]).toEqual(['true', 'true']);
  await set({ loading: false }); expect([node.getAttribute('aria-busy'), node.getAttribute('aria-disabled')]).toEqual([null, null]); expect(document.activeElement).toBe(node);
});
it.each(adapters)('[BUTTON-08] %s stops a press while it loads before the application, the form and the page hear of it', async adapter => {
  const heard: string[] = []; let start = () => {};
  const { button, set } = await mount(adapter, { props: { type: 'submit', loadingMessage: 'Sending your request' }, text: 'Send', onPress: () => { heard.push('press'); start(); } }, () => {
    const form = document.createElement('form'); form.addEventListener('submit', event => { event.preventDefault(); heard.push('submit'); }); form.addEventListener('click', () => heard.push('form')); return form;
  });
  let loading: Promise<void> | undefined; start = () => { loading = set({ loading: true }); };
  // A double click: the application starts to load with the first one.
  await press(button()); await loading; expect(await press(button())).toBe(false); expect(heard.sort()).toEqual(['form', 'press', 'submit']);
  await set({ loading: false }); start = () => {}; await press(button()); expect(heard.sort()).toEqual(['form', 'form', 'press', 'press', 'submit', 'submit']);
});
it.each(adapters)('[BUTTON-09] %s says the message once when it starts to load, and reports a missing one', async adapter => {
  const said = listen(), { set } = await mount(adapter, { props: { loadingMessage: 'Sending your request' }, text: 'Send' });
  await settle(); expect(said).toEqual([]);
  await set({ loading: true }); await settle(); await set({ 'data-round': '2' }); await settle(); expect(said).toEqual(['Sending your request']); expect(warnings()).toEqual([]);
  await (await mount(adapter, { props: { loading: true }, text: 'Send' })).set({}); await settle();
  expect(said).toEqual(['Sending your request']); expect(warnings().map(message => message.split('. ')[0])).toEqual([expect.stringMatching(/^Hawiyah: (hw)?Button requires "loadingMessage" when loading is true$/)]);
});
it.each(adapters)('[BUTTON-10] %s: a disabled button that loads stays natively disabled', async adapter => {
  const { button, set } = await mount(adapter, { props: { disabled: true, loadingMessage: 'Sending your request' }, text: 'Send' }); await set({ loading: true });
  const node = button() as HTMLButtonElement; expect(node.disabled).toBe(true); expect(node.hasAttribute('aria-disabled')).toBe(false); expect(node.getAttribute('aria-busy')).toBe('true');
});
it.each(adapters)('[BUTTON-11] %s: an unavailable button that keeps its place in the tab order takes no press', async adapter => {
  const onPress = vi.fn(), submitted = vi.fn((event: Event) => event.preventDefault());
  const { button } = await mount(adapter, { props: { disabled: true, focusableWhenDisabled: true, type: 'submit', defaultPressed: false }, text: 'Send', onPress }, () => { const form = document.createElement('form'); form.addEventListener('submit', submitted); return form; });
  const node = button() as HTMLButtonElement; node.focus(); expect(document.activeElement).toBe(node); expect(node.disabled).toBe(false); expect(node.getAttribute('aria-disabled')).toBe('true');
  expect(await press(node)).toBe(false); expect(onPress).not.toHaveBeenCalled(); expect(submitted).not.toHaveBeenCalled(); expect(node.getAttribute('aria-pressed')).toBe('false');
});
it.each(adapters)('[BUTTON-12] %s: a toggle changes by itself, reports each change once and leaves a prevented press alone', async adapter => {
  const changes = vi.fn(); let prevent = false;
  const { button, controller } = await mount(adapter, { props: { variant: 'outline', defaultPressed: false }, text: 'Bold', onPress: event => { if (prevent) event.preventDefault(); }, onPressedChange: changes });
  const state = () => button().getAttribute('aria-pressed'); expect(state()).toBe('false');
  await press(button()); expect(state()).toBe('true'); await press(button()); expect(state()).toBe('false'); expect(changes.mock.calls).toEqual([[true], [false]]);
  prevent = true; await press(button()); expect(state()).toBe('false'); expect(changes).toHaveBeenCalledTimes(2);
  if (controller) { const detail = vi.fn(); button().addEventListener('hw:change', event => detail((event as CustomEvent).detail)); controller.setPressed(true); controller.setPressed(true); expect(controller.pressed).toBe(true); expect(detail.mock.calls).toEqual([[{ pressed: true }]]); expect(changes).toHaveBeenCalledTimes(3); }
});
it.each(['react', 'vue'] as const)('[BUTTON-13] %s: a controlled toggle shows what the application decides', async adapter => {
  const changes = vi.fn(), { button, set } = await mount(adapter, { props: { variant: 'outline', pressed: false }, text: 'Bold', onPressedChange: changes });
  await press(button()); expect(changes.mock.calls).toEqual([[true]]); expect(button().getAttribute('aria-pressed')).toBe('false');
  await set({ pressed: true }); expect(button().getAttribute('aria-pressed')).toBe('true'); await press(button()); expect(changes.mock.calls).toEqual([[true], [false]]);
});
it('[BUTTON-13] angular: [(pressed)] follows both ways, and [pressed] alone only shows', async () => {
  const both = page<{ on: boolean | null }>('<button hwButton variant="outline" [(pressed)]="on">Bold</button>', { on: false }), node = both.root.querySelector('button')!; cleanup.push(() => both.fixture.destroy());
  node.click(); both.update(); expect([both.state.on, node.getAttribute('aria-pressed')]).toEqual([true, 'true']); both.update({ on: null }); expect(node.hasAttribute('aria-pressed')).toBe(false);
  const shown = page<{ on: boolean }>('<button hwIconButton label="Saved" icon="star" [pressed]="on" (click)="on = !on"></button>', { on: false }), icon = shown.root.querySelector('button')!; cleanup.push(() => shown.fixture.destroy());
  icon.click(); shown.update(); expect([shown.state.on, icon.getAttribute('aria-pressed')]).toEqual([true, 'true']);
});
it.each(frameworks)('[BUTTON-14] %s: a native aria-pressed and aria-disabled of the application stay', async adapter => {
  const onPress = vi.fn(), { button } = await mount(adapter, { props: { 'aria-pressed': 'true', 'aria-disabled': 'true' }, text: 'Bold', onPress });
  await press(button()); expect(onPress).toHaveBeenCalledTimes(1); expect([button().getAttribute('aria-pressed'), button().getAttribute('aria-disabled')]).toEqual(['true', 'true']);
});
it.each(frameworks)('[BUTTON-15] %s: an unavailable link has no address, takes no press and gets its address back', async adapter => {
  const onPress = vi.fn((event: Event) => event.preventDefault()), { button, set } = await mount(adapter, { props: { href: '#requests', disabled: true }, text: 'Requests', onPress });
  expect(button().hasAttribute('href')).toBe(false); expect(await press(button())).toBe(false); expect(onPress).not.toHaveBeenCalled();
  await set({ disabled: false }); expect(button().getAttribute('href')).toBe('#requests'); expect(['role', 'aria-disabled', 'tabindex'].map(name => button().getAttribute(name))).toEqual([null, null, null]);
  await press(button()); expect(onPress).toHaveBeenCalledTimes(1);
});
it.each(frameworks)('[BUTTON-16] %s: an external link without its words reports them and is still a new tab', async adapter => {
  const { button } = await mount(adapter, { props: { href: '#guide', external: true }, text: 'Guide' });
  expect([button().getAttribute('target'), button().getAttribute('rel'), button().textContent!.trim()]).toEqual(['_blank', 'noopener noreferrer', 'Guide']);
  expect(warnings().map(message => /requires "(\w+)"/.exec(message)?.[1])).toEqual(['externalLabel']);
});
it.each(['vue', 'angular'] as const)('[BUTTON-17] %s reports the states that a link does not have', async adapter => {
  const { button } = await mount(adapter, { props: { href: '#guide', loading: true, pressed: true }, text: 'Guide' });
  expect(['aria-busy', 'aria-pressed', 'aria-disabled'].map(name => button().getAttribute(name))).toEqual([null, null, null]);
  expect(warnings().map(message => /ignores "(\w+)" on a link/.exec(message)?.[1])).toEqual(['loading', 'pressed']);
});
it.each(adapters)('[BUTTON-18] %s says the message that the application gives once for all buttons', async adapter => {
  const said = listen(), texts = { components: { Button: { loadingMessage: 'Sending your request' } } }, host = document.createElement('div'); document.body.append(host);
  if (adapter === 'vanilla') { host.innerHTML = buttonMarkup({ text: 'Send', 'data-hw': 'button' }); cleanup.push(enhance(host, { texts })); getController(host.firstElementChild!, 'button')!.setLoading(true); }
  if (adapter === 'react') { const root = createRoot(host); cleanup.push(() => act(async () => root.unmount())); await act(async () => root.render(r(ReactProvider, { texts }, r(ReactButton, { loading: true }, 'Send')))); }
  if (adapter === 'vue') { const app = createApp({ render: () => h(VueProvider, { texts }, () => h(VueButton, { loading: true }, () => 'Send')) }); app.mount(host); cleanup.push(() => app.unmount()); }
  if (adapter === 'angular') { TestBed.configureTestingModule({ providers: [provideHawiyah({ texts })] }); page('<button hwButton loading>Send</button>', {}); }
  await settle(); expect(said).toEqual(['Sending your request']); expect(warnings()).toEqual([]);
});
it.each(adapters)('[ICON-BUTTON-01] %s shows its name for the keyboard, follows a new one and hides it on Escape and on a press', async adapter => {
  const { button, set } = await mount(adapter, { icon: true, props: { label: 'Search', icon: 'search-01' } });
  const bubble = () => button().querySelector<HTMLElement>('.hw-icon-button-tooltip')!; expect(bubble().hidden).toBe(true);
  await act(async () => button().focus()); expect(bubble().hidden).toBe(false); expect(button().getAttribute('aria-label')).toBe('Search'); expect(button().hasAttribute('aria-describedby')).toBe(false);
  if (adapter !== 'vanilla') { await set({ label: 'Search the requests' }); expect([bubble().hidden, bubble().textContent, button().getAttribute('aria-label')]).toEqual([false, 'Search the requests', 'Search the requests']); }
  await act(async () => { button().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); }); expect(bubble().hidden).toBe(true);
  await act(async () => { button().blur(); button().focus(); }); expect(bubble().hidden).toBe(false); await press(button()); expect(bubble().hidden).toBe(true);
});
it.each(frameworks)('[ICON-BUTTON-02] %s: a button without a name reports it and has no bubble, and an aria-label is shown', async adapter => {
  const { button } = await mount(adapter, { icon: true, props: { icon: 'search-01' } });
  expect(button().hasAttribute('aria-label')).toBe(false); expect(button().querySelector('.hw-tooltip')).toBeNull(); expect(warnings().map(message => /requires "(\w+)"/.exec(message)?.[1])).toEqual(['label']);
  const named = await mount(adapter, { icon: true, props: { icon: 'search-01', 'aria-label': 'Search' } }); expect(named.button().querySelector('.hw-tooltip')!.textContent).toBe('Search'); expect(warnings()).toHaveLength(1);
});
it.each(frameworks)('[ICON-BUTTON-03] %s: a mark without its words reports them, and the words alone draw a dot', async adapter => {
  const { button, set } = await mount(adapter, { icon: true, props: { label: 'Notifications', icon: 'message-01', badge: '3' } });
  expect(button().querySelector('.hw-indicator-mark')!.textContent).toBe('3'); expect(button().hasAttribute('aria-labelledby')).toBe(false); expect(warnings().map(message => /requires "(\w+)" when badge is given/.exec(message)?.[1])).toEqual(['badgeLabel']);
  await set({ badge: undefined, badgeLabel: 'Unread notifications' }); const mark = button().querySelector('.hw-indicator-mark')!; expect([mark.textContent, mark.hasAttribute('data-dot')]).toEqual(['', true]);
  // The number is a visible text, so the name holds it: the button names itself, whose aria-label counts, and then the words.
  const names = button().getAttribute('aria-labelledby')!.split(' ').map(id => document.getElementById(id)!); expect(names).toEqual([button(), button().querySelector('[id$="-badge"]')]); expect(names[1]!.textContent).toBe('Unread notifications');
  await set({ badgeLabel: undefined }); expect(button().querySelector('.hw-indicator-mark, [id$="-badge"]')).toBeNull(); expect(button().hasAttribute('aria-labelledby')).toBe(false);
});
it('[ICON-BUTTON-04] inside a Tooltip of the application only that one shows', async () => {
  const react = document.createElement('div'), vue = document.createElement('div'); document.body.append(react, vue);
  const root = createRoot(react); await act(async () => root.render(r(ReactTooltip, { content: 'Search the archive', children: r(ReactIconButton, { label: 'Search', icon: 'search-01' }) } as never))); cleanup.push(() => act(async () => root.unmount()));
  const app = createApp({ render: () => h(VueTooltip, { content: 'Search the archive' }, () => h(VueIconButton, { label: 'Search', icon: 'search-01' })) }); app.mount(vue); cleanup.push(() => app.unmount());
  const angular = page('<hw-tooltip content="Search the archive"><button hwIconButton hwTooltipTrigger label="Search" icon="search-01"></button></hw-tooltip>'); cleanup.push(() => angular.fixture.destroy());
  for (const host of [react, vue, angular.root]) { expect(host.querySelector('.hw-icon-button')!.getAttribute('aria-label')).toBe('Search'); expect(host.querySelectorAll('.hw-icon-button .hw-tooltip')).toHaveLength(0); expect(host.querySelectorAll('.hw-tooltip')).toHaveLength(1); }
});
it.each(frameworks)('[ICON-BUTTON-05] %s: as the trigger of a menu it opens the menu, whose place its name leaves free, and gets the focus back', async adapter => {
  const host = document.createElement('div'), items = [{ value: 'copy', label: 'Copy' }], chosen: string[] = []; document.body.append(host);
  if (adapter === 'react') { const root = createRoot(host); await act(async () => root.render(r(ReactMenu, { label: 'Request actions', items, onAction: (value: string) => chosen.push(value), trigger: r(ReactIconButton, { label: 'Actions', icon: 'menu-01' }) }))); cleanup.push(() => act(async () => root.unmount())); }
  if (adapter === 'vue') { const app = createApp({ render: () => h(VueMenu, { label: 'Request actions', items, onAction: (value: string) => { chosen.push(value); } }, { trigger: ({ attrs, open }: { attrs: Props; open: boolean }) => h(VueIconButton, { label: 'Actions', icon: open ? 'cancel-01' : 'menu-01', ...attrs }) }) }); app.mount(host); cleanup.push(() => app.unmount()); }
  if (adapter === 'angular') { const view = page('<hw-menu label="Request actions" [items]="items" (action)="chosen.push($event)"><button hwIconButton hwMenuTrigger label="Actions" icon="menu-01"></button></hw-menu>', { items, chosen }); host.append(view.fixture.nativeElement); cleanup.push(() => view.fixture.destroy()); refresh.push(() => view.update()); }
  const button = () => host.querySelector<HTMLElement>('.hw-icon-button')!, bubble = () => button().querySelector<HTMLElement>('.hw-icon-button-tooltip')!, open = () => host.querySelector('[role="menu"]:not([hidden])');
  expect([button().getAttribute('aria-haspopup'), button().getAttribute('aria-expanded')]).toEqual(['menu', 'false']); await act(async () => button().focus()); expect(bubble().hidden).toBe(false);
  await press(button()); await settle(); expect(open()).not.toBeNull(); expect([button().getAttribute('aria-expanded'), bubble().hidden]).toEqual(['true', true]); if (adapter === 'vue') expect(button().querySelector('[data-icon]')!.getAttribute('data-icon')).toBe('cancel-01');
  const item = host.querySelector<HTMLElement>('[role="menuitem"]')!; await press(item); await settle(); expect(chosen).toEqual(['copy']); expect([open(), document.activeElement === button(), button().getAttribute('aria-expanded')]).toEqual([null, true, 'false']);
});

const groups: Record<typeof frameworks[number], (props: Props) => Promise<HTMLElement>> = {
  react: async props => {
    const host = document.createElement('div'); document.body.append(host); const root = createRoot(host); cleanup.push(() => act(async () => root.unmount()));
    await act(async () => root.render(r(ReactGroup, { label: 'Actions', ...props } as never, r(ReactButton, { key: 1, disabled: false }, 'One'), r(ReactButton, { key: 2, size: 'lg' }, 'Two'), r(ReactIconButton, { key: 3, label: 'Three', icon: 'search-01' }), r(ReactGroup, { key: 4, label: 'Inner' }, r(ReactButton, null, 'Four'))))); return host;
  },
  vue: async props => {
    const host = document.createElement('div'); document.body.append(host);
    const app = createApp({ render: () => h(VueGroup, { label: 'Actions', ...props }, () => [h(VueButton, { disabled: false }, () => 'One'), h(VueButton, { size: 'lg' }, () => 'Two'), h(VueIconButton, { label: 'Three', icon: 'search-01' }), h(VueGroup, { label: 'Inner' }, () => h(VueButton, null, () => 'Four'))]) });
    app.mount(host); cleanup.push(() => app.unmount()); return host;
  },
  angular: async props => {
    const { root, fixture } = page(`<hw-button-group label="Actions" ${Object.keys(props).map(name => `[${name}]="p['${name}']"`).join(' ')}><button hwButton [disabled]="false">One</button><button hwButton size="lg">Two</button><button hwIconButton label="Three" icon="search-01"></button><hw-button-group label="Inner"><button hwButton>Four</button></hw-button-group></hw-button-group>`, { p: props });
    cleanup.push(() => fixture.destroy()); return root;
  },
};
it.each(frameworks)('[BUTTON-GROUP-01] %s gives its size and its disabled state to its own buttons only', async adapter => {
  const host = await groups[adapter]({ size: 'sm', disabled: true }), buttons = [...host.querySelectorAll('button')];
  expect(buttons.map(button => [button.dataset.size, button.disabled])).toEqual([['sm', true], ['lg', true], ['sm', true], ['md', false]]);
  const plain = await groups[adapter]({}); expect([...plain.querySelectorAll('button')].map(button => [button.dataset.size, button.disabled])).toEqual([['md', false], ['lg', false], ['md', false], ['md', false]]);
});
it.each(frameworks)('[BUTTON-GROUP-02] %s writes the layout for a narrow page and the coloured surface', async adapter => {
  const group = (await groups[adapter]({ narrowLayout: 'stack', onColor: true, variant: 'attached' })).querySelector('.hw-button-group')!;
  expect(['data-narrow-layout', 'data-on-color', 'data-variant', 'role', 'aria-label'].map(name => group.getAttribute(name))).toEqual(['stack', 'true', 'attached', 'group', 'Actions']);
  const wrap = (await groups[adapter]({ narrowLayout: 'wrap' })).querySelector('.hw-button-group')!; expect(wrap.hasAttribute('data-narrow-layout')).toBe(false); expect(wrap.hasAttribute('data-on-color')).toBe(false);
});
