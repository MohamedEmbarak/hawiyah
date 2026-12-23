// Renders one component in each of the four adapters and reads its parts, for tests/parts.test.ts.
import '@angular/compiler';
import { Component, provideZonelessChangeDetection, type Type } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { act, createElement, Fragment, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, h, nextTick, type VNodeChild } from 'vue';

export interface Libraries {
  vanilla: typeof import('../../packages/vanilla/src/index');
  react: typeof import('../../packages/react/src/index');
  vue: typeof import('../../packages/vue/src/index');
  angular: typeof import('../../packages/angular/src/public-api');
}
export type Adapter = keyof Libraries;
export const adapters: readonly Adapter[] = ['vanilla', 'react', 'vue', 'angular'];

/** One component in the state that shows all its parts, written for each adapter. The four show the same thing, so the
 * parts, their order and their state attributes are equal. A file of this folder has the id of its component. */
export interface Fixture {
  /** Authored markup, enhanced by enhance(); `start` runs a controller that needs options. */
  vanilla: string;
  start?: (root: HTMLElement, library: Libraries['vanilla']) => unknown;
  react: (library: Libraries['react'], element: typeof createElement) => ReactNode[];
  vue: (library: Libraries['vue'], element: typeof h) => VNodeChild[];
  /** A template; it reads the fields of `state`. */
  angular: string;
  state?: Record<string, unknown>;
  /** Stands in for what jsdom does not have, such as widths; it returns the way back. */
  before?: () => () => void;
  /** Brings the rendering into its state, for example by opening a menu. */
  show?: (root: HTMLElement, adapter: Adapter) => unknown;
  /** Classes and attributes that the comparison of the adapters leaves out here, each with the reason: an inner detail of one
   * adapter, which is private, or something that the adapters do not write alike yet. */
  apart?: Readonly<Record<string, string>>;
}

/** One rendered element with a class of the library: its own classes and what its attributes say. */
export interface Rendered { element: string; classes: string[]; attributes: Record<string, string> }

const settle = async () => { await act(async () => { await new Promise(done => setTimeout(done, 0)); }); await nextTick(); };

/** Renders the fixture in one adapter, hands the root to `read` and takes everything away again. */
export async function render<Result>(fixture: Fixture, adapter: Adapter, library: Libraries, read: (root: HTMLElement) => Result): Promise<Result> {
  const root = document.createElement('div'), after = fixture.before?.(); document.body.append(root);
  let stop: () => unknown;
  if (adapter === 'vanilla') {
    root.innerHTML = fixture.vanilla;
    const enhanced = library.vanilla.enhance(root); fixture.start?.(root, library.vanilla);
    stop = enhanced;
  } else if (adapter === 'react') {
    const app = createRoot(root); await act(async () => app.render(createElement(Fragment, null, ...fixture.react(library.react, createElement))));
    stop = () => act(async () => app.unmount());
  } else if (adapter === 'vue') {
    const app = createApp({ render: () => fixture.vue(library.vue, h) }); app.mount(root); stop = () => app.unmount();
  } else {
    const parts = Object.values(library.angular).filter(value => typeof value === 'function' && ('ɵcmp' in value || 'ɵdir' in value) && ((value as { ɵcmp?: { selectors: unknown[] }; ɵdir?: { selectors: unknown[] } }).ɵcmp ?? (value as { ɵdir?: { selectors: unknown[] } }).ɵdir)!.selectors.length);
    class Page {} Object.assign(Page.prototype, fixture.state);
    Component({ selector: 'parts-page', imports: parts as unknown as Type<unknown>[], template: fixture.angular })(Page);
    const host = document.createElement('div'); root.append(host);
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] }), page = app.bootstrap(Page, host);
    await app.whenStable(); stop = () => { page.destroy(); app.destroy(); };
  }
  await settle();
  if (fixture.show) { await act(async () => { await fixture.show!(root, adapter); }); await settle(); }
  try { return read(root); } finally { await stop(); after?.(); document.body.replaceChildren(); }
}

/** The attributes that say something about a state or a choice. `data-hw-*` are hooks of the controllers, unless a part lists one. */
export const isState = (name: string) => /^(?:data-(?!hw(?:-|$)|v-)|aria-(?:busy|checked|current|disabled|expanded|invalid|orientation|pressed|selected|sort)$)/.test(name);
/** An attribute that says the same as its absence. */
const silent = (name: string, value: string) => value === 'false' && /^aria-(?:busy|disabled|invalid)$/.test(name);

/** The elements with a class of the library, in the order of the document. The order of the classes on one element says nothing. */
export const rendered = (root: HTMLElement, listed: ReadonlySet<string> = new Set()): Rendered[] => [...root.querySelectorAll('[class*="hw-"]')].map(node => ({
  element: node.localName,
  classes: [...node.classList].filter(name => name.startsWith('hw-')).sort(),
  attributes: Object.fromEntries([...node.attributes].filter(({ name, value }) => (isState(name) || listed.has(name)) && !silent(name, value)).map(({ name, value }) => [name, value]).sort(([a], [b]) => a! < b! ? -1 : 1)),
})).filter(({ classes }) => classes.length);

/** The same without what the fixture leaves out of the comparison. */
export const compared = (all: Rendered[], { apart = {} }: Pick<Fixture, 'apart'>): Rendered[] => all.map(({ element, classes, attributes }) => ({
  element, classes: classes.filter(name => !(name in apart)), attributes: Object.fromEntries(Object.entries(attributes).filter(([name]) => !(name in apart))),
})).filter(({ classes }) => classes.length);
