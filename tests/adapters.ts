import '@angular/compiler';
import { Component, signal, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, h, nextTick, shallowRef } from 'vue';
import { afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { resetTextWarnings } from '../packages/core/dist/index.js';

/* One component in React, Vue and Angular, given the same props and asked for the same reports. A test file imports what it
   needs from here; the hooks below then run for it. */

export const adapters = ['react', 'vue', 'angular'] as const;
export type Adapter = typeof adapters[number];
export type Props = Record<string, unknown>;
export interface Subject {
  react: unknown; vue: unknown; angular: unknown;
  /** The element of Angular, with the attribute of its component where it is not an element of its own: `a hwSkipLink`. */
  tag: string;
  /** What the component reports, under one name for the test: the listener prop of React, that of Vue, the output of Angular. */
  events?: Record<string, readonly [string, string, string]>;
}
/** What stands inside the component: slots in Vue, and in Angular the projected markup and the templates beside it. */
export interface Inside { slots?: Record<string, (scope: never) => unknown>; content?: string; beside?: string; bindings?: string }
export interface View {
  host: HTMLElement; reports: [string, unknown][];
  set(props: Props): Promise<void>;
  /** Runs an action of the reader and waits for what follows from it. */
  run(action: () => void): Promise<void>;
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const cleanups: (() => unknown)[] = [];
let warn: ReturnType<typeof vi.spyOn>;
/** The development warnings since the start of the test. */
export const warnings = (): string[] => warn.mock.calls.map(([message]) => String(message)).filter(message => message.startsWith('Hawiyah:'));
beforeAll(() => { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); });
beforeEach(() => {
  resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  // jsdom has no modal dialogs.
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')); } });
});
afterEach(async () => { for (const cleanup of cleanups.splice(0)) await cleanup(); TestBed.resetTestingModule(); document.body.replaceChildren(); warn.mockRestore(); });

/** Lets timers and microtasks run: a followed link and a toggled group report later. */
const settle = async () => { for (let turn = 0; turn < 3; turn++) await new Promise(resolve => setTimeout(resolve)); };
/** `props` may hold `undefined` for a listener under its test name: the application then does not listen. */
export async function show(adapter: Adapter, subject: Subject, given: Props, { slots, content = '', beside = '', bindings = '' }: Inside = {}): Promise<View> {
  const host = document.createElement('div'), reports: View['reports'] = [], unheard = (name: string) => name in given && given[name] === undefined, events = Object.entries(subject.events ?? {}).filter(([name]) => !unheard(name)); document.body.append(host);
  const props = Object.fromEntries(Object.entries(given).filter(([name]) => !(name in (subject.events ?? {}) && unheard(name)))), report = (name: string) => (value: unknown) => { reports.push([name, value]); };
  const listeners = Object.fromEntries(events.map(([name, names]) => [names[adapter === 'react' ? 0 : 1], report(name)]));
  let set: View['set'], run: View['run'];
  if (adapter === 'react') {
    const root = createRoot(host); let all = props;
    run = async action => { await act(async () => { action(); await settle(); }); };
    set = async next => { all = { ...all, ...next }; await run(() => root.render(createElement(subject.react as never, { ...listeners, ...all }))); };
    cleanups.push(() => act(() => root.unmount()));
  } else if (adapter === 'vue') {
    const all = shallowRef(props), app = createApp({ render: () => h(subject.vue as never, { ...listeners, ...all.value }, slots as never) }); app.mount(host);
    run = async action => { action(); await settle(); await nextTick(); };
    set = next => run(() => { all.value = { ...all.value, ...next }; });
    cleanups.push(() => app.unmount());
  } else {
    class Page { props = signal<Props>(props); report(name: string, value: unknown) { report(name)(value); } }
    const inputs = Object.keys(props).map(name => `[${name}]="props()['${name}']"`), outputs = events.map(([name, names]) => `(${names[2]})="report('${name}', $event)"`);
    Component({ standalone: true, imports: [subject.angular as Type<unknown>], template: `${beside}<${subject.tag} ${[...inputs, ...outputs, bindings].join(' ')}>${content}</${subject.tag.split(' ')[0]}>` })(Page);
    const fixture = TestBed.createComponent(Page); host.append(fixture.nativeElement as HTMLElement);
    run = async action => { action(); fixture.detectChanges(); await settle(); fixture.detectChanges(); };
    set = next => { for (const name of Object.keys(next)) if (!(name in props)) throw new Error(`Angular binds the inputs of the first render: give ${name} there too`); return run(() => fixture.componentInstance.props.update(all => ({ ...all, ...next }))); };
  }
  await set({}); reports.length = 0;
  return { host, reports, set, run };
}

/** The markup without what a framework adds: comments, host elements (a span here) and ids, which are numbered as they come. */
export function markup(element: Element): string {
  const ids = new Map<string, number>(), id = (value: string) => value.split(' ').map(part => { if (!ids.has(part)) ids.set(part, ids.size + 1); return `#${ids.get(part)}`; }).join(' ');
  const walk = (node: Node): string => {
    if (node.nodeType !== Node.ELEMENT_NODE) return node.nodeType === Node.TEXT_NODE ? node.textContent! : '';
    const { attributes, localName, childNodes } = node as Element, tag = localName.startsWith('hw-') ? 'span' : localName;
    const written = [...attributes].filter(({ name }) => !/^(ng-|_ng)/.test(name)).map(({ name, value }) => ` ${name}="${['id', 'name', 'aria-labelledby', 'aria-controls'].includes(name) ? id(value) : value}"`).sort();
    return `<${tag}${written.join('')}>${[...childNodes].map(walk).join('')}</${tag}>`;
  };
  return walk(element);
}
/** The words that name an element with the text in it: hidden words count, what is hidden from assistive technology does not. */
export function contentName(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  return copy.textContent!.replace(/\s+/g, ' ').trim();
}
