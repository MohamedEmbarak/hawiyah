import '@angular/compiler';
import { ChangeDetectorRef, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { act, createElement } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { renderToString as renderVue } from 'vue/server-renderer';
import { createApp, createSSRApp, h, nextTick, shallowReactive } from 'vue';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { FileUploadList as ReactList, type FileUploadListProps } from '../packages/react/src/file-upload-list';
import { FileUploadList as VueList } from '../packages/vue/src/file-upload-list';
import { createFileUploadList } from '../packages/vanilla/src/file-upload-list';
import { HwFileUploadListComponent } from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import { fileUploadProgress, resetTextWarnings, type FileUploadItem } from '../packages/core/dist/index.js';
import * as core from '../packages/core/dist/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
let warn: ReturnType<typeof vi.spyOn>;
const stops: (() => Promise<void> | void)[] = [];
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(async () => { for (const stop of stops.splice(0)) await stop(); TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));

const texts = { label: 'Your documents', selectedLabel: 'Ready', uploadingLabel: 'Uploading', completeLabel: 'Uploaded', errorLabel: 'Failed', removeLabel: 'Remove', retryLabel: 'Try again', getProgressLabel: (name: string) => `Uploading ${name}`, getRemoveLabel: (name: string) => `Remove ${name}`, getRetryLabel: (name: string) => `Try again: ${name}` };
type Texts = Partial<typeof texts> & Record<string, unknown>;
interface State { files: readonly FileUploadItem[]; disabled?: boolean; texts?: Texts; onRemove?: (id: string) => void; onRetry?: (id: string) => void }
interface View { host: HTMLElement; set(change: Partial<State>): Promise<void> }
const adapters = ['react', 'vue', 'angular'] as const;
type Adapter = typeof adapters[number] | 'vanilla';

/** The rows an application without a framework writes. */
function write(list: HTMLElement, state: State) {
  const element = (tag: string, className: string, text?: string) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
  const rows = new Map(Array.from(list.children, row => [(row as HTMLElement).dataset['hwFile']!, row as HTMLElement])), words = { ...texts, ...state.texts };
  for (const file of state.files) {
    const row = rows.get(file.id) ?? list.appendChild(document.createElement('li')); rows.delete(file.id);
    row.className = 'hw-upload-item'; row.dataset['hwFile'] = file.id; row.toggleAttribute('data-message', Boolean(file.message)); if (row.dataset['status'] !== file.status) row.dataset['status'] = file.status;
    const button = (kind: 'remove' | 'retry') => { const node = row.querySelector<HTMLButtonElement>(`[data-hw-${kind}]`) ?? element('button', `hw-button hw-upload-${kind}`, texts[`${kind}Label`]) as HTMLButtonElement; node.type = 'button'; node.dataset['variant'] = 'ghost'; node.dataset['size'] = 'sm'; node.setAttribute(`data-hw-${kind}`, ''); node.setAttribute('aria-label', (kind === 'remove' ? texts.getRemoveLabel : texts.getRetryLabel)(file.name)); node.disabled = !!state.disabled; return node; };
    if (!row.firstChild) { const name = element('span', 'hw-upload-name'); name.append(element('bdi', '', file.name)); row.append(name, element('span', 'hw-upload-status')); if (state.onRemove && file.removable !== false) row.append(button('remove')); }
    const status = row.querySelector('.hw-upload-status')!, text = file.message ?? words[`${file.status}Label`]!; if (status.textContent !== text) status.textContent = text;
    const retry = row.querySelector('[data-hw-retry]'); if (state.onRetry && file.status === 'error') { if (!retry) status.after(button('retry')); } else retry?.remove();
  }
  for (const row of rows.values()) row.remove();
}

async function mount(adapter: Adapter, initial: State): Promise<View> {
  const host = document.createElement('div'); document.body.append(host); let state = initial;
  const props = () => { const { texts: own, ...rest } = state; return { ...texts, ...own, ...rest }; };
  if (adapter === 'react') {
    const root: Root = createRoot(host); const render = () => act(() => root.render(createElement(ReactList, props() as unknown as FileUploadListProps)));
    await render(); stops.push(() => act(() => root.unmount())); return { host, set: change => { state = { ...state, ...change }; return render(); } };
  }
  if (adapter === 'vue') {
    const live = shallowReactive<{ props: Record<string, unknown> }>({ props: props() }); const app = createApp({ render: () => h(VueList, live.props as never) });
    app.mount(host); stops.push(() => app.unmount()); return { host, set: async change => { state = { ...state, ...change }; live.props = props(); await nextTick(); await nextTick(); } };
  }
  if (adapter === 'angular') {
    class Host { props = props(); }
    const inputs = Object.keys(texts).map(name => `[${name}]="$any(props).${name}"`).join(' ');
    Component({ standalone: true, imports: [HwFileUploadListComponent], template: `<hw-file-upload-list [files]="props.files" ${inputs} [disabled]="!!props.disabled" ${initial.onRemove ? '(removed)="props.onRemove!($event)"' : ''} ${initial.onRetry ? '(retried)="props.onRetry!($event)"' : ''} />` })(Host);
    const fixture = TestBed.createComponent(Host); host.append(fixture.nativeElement); fixture.detectChanges();
    return { host, set: async change => { state = { ...state, ...change }; fixture.componentInstance.props = props(); fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck(); fixture.detectChanges(); } };
  }
  host.innerHTML = `<div class="hw-file-upload-list"><ul class="hw-upload-list" role="list" aria-label="${texts.label}"></ul></div>`;
  const root = host.firstElementChild as HTMLElement, list = root.querySelector('ul')!; write(list, state);
  const controller = createFileUploadList(root, { onRemove: id => state.onRemove?.(id), onRetry: id => state.onRetry?.(id) }); stops.push(() => controller.destroy());
  return { host, set: async change => { state = { ...state, ...change }; write(list, state); await Promise.resolve(); await Promise.resolve(); } };
}
const files: readonly FileUploadItem[] = [
  { id: 'one', name: '<unsafe>.pdf', status: 'uploading', progress: 150 },
  { id: 'two', name: 'failure.pdf', status: 'error', message: 'No connection' },
  { id: 'three', name: 'stored.pdf', size: '1.2 MB', href: '/files/3', status: 'complete' },
  { id: 'four', name: 'fixed.pdf', status: 'selected', removable: false },
];
const failed = (...ids: string[]): FileUploadItem[] => ids.map(id => ({ id, name: `${id}.pdf`, status: 'error' }));
const rows = (view: View) => [...view.host.querySelectorAll<HTMLElement>('ul > li')];
const button = (view: View, kind: 'remove' | 'retry', index: number) => rows(view)[index]!.querySelector<HTMLButtonElement>(`[data-hw-${kind}]`)!;
const press = async (control: HTMLElement) => { control.focus(); await act(async () => { control.click(); }); };
const said = (view: View) => [...view.host.querySelectorAll('[role=status] p')].map(line => line.textContent);

it('[ful-progress] bounds progress without turning unknown progress into completion', () => {
  expect(fileUploadProgress(undefined)).toBeUndefined(); expect(fileUploadProgress(NaN)).toBeUndefined(); expect(fileUploadProgress(150)).toBe(100); expect(fileUploadProgress(-1)).toBe(0);
});

describe.each(adapters)('%s renders the list', adapter => {
  it('[ful-markup] renders a named list with isolated names, the size, the link, the status and the progress', async () => {
    const view = await mount(adapter, { files }), list = view.host.querySelector('.hw-file-upload-list > ul.hw-upload-list')!;
    expect([list.getAttribute('role'), list.getAttribute('aria-label')]).toEqual(['list', 'Your documents']); expect(rows(view).map(row => row.dataset['status'])).toEqual(['uploading', 'error', 'complete', 'selected']);
    expect(rows(view).map(row => row.querySelector('.hw-upload-name bdi')!.textContent)).toEqual(['<unsafe>.pdf', 'failure.pdf', 'stored.pdf', 'fixed.pdf']); expect(view.host.querySelector('unsafe')).toBeNull();
    expect(rows(view).map(row => row.querySelector('.hw-upload-status')!.textContent)).toEqual(['Uploading', 'No connection', 'Uploaded', 'Ready']); expect(rows(view).map(row => row.hasAttribute('data-message'))).toEqual([false, true, false, false]);
    expect(rows(view).map(row => row.querySelector('.hw-file-size')?.textContent)).toEqual([undefined, undefined, '1.2 MB', undefined]); expect([...view.host.querySelectorAll('a.hw-link')].map(link => [link.getAttribute('href'), link.firstElementChild!.localName])).toEqual([['/files/3', 'bdi']]);
    const progress = view.host.querySelectorAll('progress'); expect(progress).toHaveLength(1); expect(progress[0]!.value).toBe(100); expect(progress[0]!.getAttribute('aria-label')).toBe('Uploading <unsafe>.pdf');
    await view.set({ files: [{ ...files[0]!, progress: undefined }] }); expect(view.host.querySelector('progress')!.hasAttribute('value')).toBe(false); expect(warnings()).toEqual([]);
  });
  it('[ful-buttons] renders a button only while its handler is bound, retry only on a failed file, and no remove button for removable: false', async () => {
    expect((await mount(adapter, { files })).host.querySelector('button')).toBeNull();
    const view = await mount(adapter, { files, onRemove: vi.fn(), onRetry: vi.fn() }), kinds = rows(view).map(row => [...row.querySelectorAll('button')].map(item => item.hasAttribute('data-hw-retry') ? 'retry' : 'remove'));
    expect(kinds).toEqual([['remove'], ['retry', 'remove'], ['remove'], []]);
    expect([button(view, 'retry', 1), button(view, 'remove', 1)].map(item => [item.type, item.dataset['variant'], item.textContent!.trim(), item.getAttribute('aria-label')])).toEqual([['button', 'ghost', 'Try again', 'Try again: failure.pdf'], ['button', 'ghost', 'Remove', 'Remove failure.pdf']]);
  });
  it('[ful-text] renders nothing for missing texts and warns once for each', async () => {
    const view = await mount(adapter, { files: [{ id: 'a', name: 'a.pdf', status: 'uploading' }, { id: 'b', name: 'b.pdf', status: 'uploading' }], onRemove: vi.fn(), texts: { label: undefined, uploadingLabel: undefined, removeLabel: undefined, getProgressLabel: undefined, getRemoveLabel: undefined, completeLabel: undefined, retryLabel: undefined } });
    expect(view.host.querySelector('ul')!.hasAttribute('aria-label')).toBe(false); expect(rows(view).map(row => row.querySelector('.hw-upload-status')!.textContent)).toEqual(['', '']); expect(view.host.querySelector('progress')!.hasAttribute('aria-label')).toBe(false); expect(button(view, 'remove', 0).hasAttribute('aria-label')).toBe(false); expect(button(view, 'remove', 0).textContent!.trim()).toBe('');
    const missing = warnings().map(message => /requires "(\w+)"/.exec(message)![1]).sort(); expect(missing).toEqual(['getProgressLabel', 'getRemoveLabel', 'label', 'removeLabel', 'uploadingLabel']);
  });
  it('[ful-rtl] renders the Arabic texts of the application in a right-to-left document', async () => {
    document.body.dir = 'rtl'; try {
      const view = await mount(adapter, { files: [{ id: 'a', name: 'plan.pdf', status: 'complete' }], onRemove: vi.fn(), texts: { label: 'المستندات', completeLabel: 'اكتمل الرفع', removeLabel: 'إزالة', getRemoveLabel: (name: string) => `إزالة ${name}` } });
      expect(view.host.querySelector('ul')!.getAttribute('aria-label')).toBe('المستندات'); expect(rows(view)[0]!.querySelector('.hw-upload-status')!.textContent).toBe('اكتمل الرفع'); expect(button(view, 'remove', 0).getAttribute('aria-label')).toBe('إزالة plan.pdf');
    } finally { document.body.removeAttribute('dir'); }
  });
});

describe.each([...adapters, 'vanilla'] as const)('%s keeps focus and announces', adapter => {
  it('[ful-remove] reports the id once, changes nothing itself, and moves focus to the next file, the previous file, then the list', async () => {
    const removed = vi.fn(); const view = await mount(adapter, { files: failed('a', 'b', 'c'), onRemove: removed });
    await press(button(view, 'remove', 1)); expect(removed.mock.calls).toEqual([['b']]); expect(rows(view)).toHaveLength(3); expect(document.activeElement).toBe(button(view, 'remove', 1));
    // The application answers after its server has: the button was still there when it was pressed.
    await view.set({ files: failed('a', 'c') }); expect(document.activeElement).toBe(button(view, 'remove', 1));
    await press(button(view, 'remove', 1)); await view.set({ files: failed('a') }); expect(document.activeElement).toBe(button(view, 'remove', 0));
    await press(button(view, 'remove', 0)); await view.set({ files: [] }); expect(document.activeElement).toBe(view.host.querySelector('ul')); expect(view.host.querySelector('ul')!.tabIndex).toBe(-1);
  });
  it('[ful-remove] moves focus when the application removes the file at once, and leaves it alone elsewhere', async () => {
    let view!: View; const elsewhere = document.createElement('button'); document.body.append(elsewhere);
    const onRemove = (id: string) => { void view.set({ files: rows(view).map((_row, index) => failed('a', 'b', 'c')[index]!).filter(file => file.id !== id) }); };
    view = await mount(adapter, { files: failed('a', 'b', 'c'), onRemove }); await press(button(view, 'remove', 0)); await view.set({}); expect(rows(view)).toHaveLength(2); expect(document.activeElement).toBe(button(view, 'remove', 0));
    elsewhere.focus(); await view.set({ files: failed('c') }); expect(document.activeElement).toBe(elsewhere);
  });
  it('[ful-retry] reports the id once and keeps focus in the list when the retry button leaves', async () => {
    const retried = vi.fn(); const view = await mount(adapter, { files: failed('a', 'b'), onRetry: retried, onRemove: vi.fn() });
    await press(button(view, 'retry', 0)); expect(retried.mock.calls).toEqual([['a']]);
    await view.set({ files: [{ id: 'a', name: 'a.pdf', status: 'uploading' }, ...failed('b')] }); expect(button(view, 'retry', 0)).toBeNull(); expect(document.activeElement).toBe(button(view, 'retry', 1));
    await press(button(view, 'retry', 1)); await view.set({ files: [{ id: 'a', name: 'a.pdf', status: 'uploading' }, { id: 'b', name: 'b.pdf', status: 'uploading' }] }); expect(document.activeElement).toBe(view.host.querySelector('ul'));
  });
  it('[ful-announce] says each changed status once in one polite region, and neither progress nor the rest of the list', async () => {
    const start: FileUploadItem[] = [{ id: 'a', name: 'a.pdf', status: 'uploading', progress: 10 }, { id: 'b', name: 'b.pdf', status: 'complete' }], view = await mount(adapter, { files: start });
    const region = view.host.querySelector('[role=status]')!; expect(view.host.querySelectorAll('[role=status], [role=alert], [aria-live]')).toHaveLength(1); expect(region.className).toBe('hw-sr-only'); expect(region.textContent).toBe('');
    await view.set({ files: [{ ...start[0]!, progress: 60 }, start[1]!] }); expect(said(view)).toEqual([]);
    await view.set({ files: [{ ...start[0]!, status: 'complete' }, start[1]!] }); expect(said(view)).toEqual(['a.pdf Uploaded']); expect(region.querySelector('bdi')!.textContent).toBe('a.pdf');
    const line = region.firstElementChild; await view.set({ files: [{ ...start[0]!, status: 'complete' }, start[1]!] }); expect(region.firstElementChild).toBe(line);
    await view.set({ files: [start[1]!] }); expect(said(view)).toEqual([]);
  });
  it('[ful-announce] says a changed message, and nothing when only the words change with the language', async () => {
    const start: FileUploadItem[] = [{ id: 'a', name: 'a.pdf', status: 'uploading' }, { id: 'b', name: 'b.pdf', status: 'complete' }, { id: 'c', name: 'c.pdf', status: 'error', message: 'No connection' }], view = await mount(adapter, { files: start });
    const done: FileUploadItem[] = [{ ...start[0]!, status: 'complete' }, start[1]!, start[2]!]; await view.set({ files: done }); expect(said(view)).toEqual(['a.pdf Uploaded']);
    const arabic = { uploadingLabel: 'جارٍ الرفع', completeLabel: 'اكتمل الرفع', errorLabel: 'تعذر الرفع' }; await view.set({ texts: arabic });
    expect(rows(view).map(row => row.querySelector('.hw-upload-status')!.textContent)).toEqual(['اكتمل الرفع', 'اكتمل الرفع', 'No connection']); expect(said(view)).toEqual([]);
    await view.set({ files: [done[0]!, done[1]!, { ...done[2]!, message: 'الملف كبير' }] }); expect(said(view)).toEqual(['c.pdf الملف كبير']);
    await view.set({ files: [done[0]!, done[1]!, { ...done[2]!, message: undefined }] }); expect(said(view)).toEqual(['c.pdf تعذر الرفع']);
  });
  it('[ful-disabled] keeps the buttons and ignores them while the list is disabled', async () => {
    const removed = vi.fn(), retried = vi.fn(); const view = await mount(adapter, { files: failed('a'), disabled: true, onRemove: removed, onRetry: retried });
    expect([button(view, 'remove', 0).disabled, button(view, 'retry', 0).disabled]).toEqual([true, true]); button(view, 'remove', 0).click(); button(view, 'retry', 0).click(); expect(removed).not.toHaveBeenCalled(); expect(retried).not.toHaveBeenCalled();
  });
});

describe('[ful-ssr] server rendering', () => {
  const props = { ...texts, files, onRemove: () => {}, onRetry: () => {} };
  it('hydrates in React without a mismatch and with an empty live region', async () => {
    const host = document.createElement('div'); host.innerHTML = renderToString(createElement(ReactList, props)); document.body.append(host); const row = host.querySelector('li'), error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root!: Root; await act(() => { root = hydrateRoot(host, createElement(ReactList, props)); }); stops.push(() => act(() => root.unmount())); expect(error).not.toHaveBeenCalled(); expect(host.querySelector('li')).toBe(row); expect(host.querySelector('[role=status]')!.textContent).toBe('');
  });
  it('hydrates in Vue without a mismatch and with an empty live region', async () => {
    const Application = { render: () => h(VueList, props) }; const host = document.createElement('div'); host.innerHTML = await renderVue(createSSRApp(Application)); document.body.append(host); const row = host.querySelector('li'), error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = createSSRApp(Application); app.mount(host); stops.push(() => app.unmount()); await nextTick(); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled(); expect(host.querySelector('li')).toBe(row); expect(host.querySelector('[role=status]')!.textContent).toBe('');
  });
});

describe('vanilla enhancement', () => {
  const markup = (name = '') => `<div class="hw-file-upload-list" data-hw="file-upload-list" ${name}><ul class="hw-upload-list" role="list"><li class="hw-upload-item" data-hw-file="a" data-status="error"><span class="hw-upload-name"><bdi>a.pdf</bdi></span><span class="hw-upload-status">Failed</span><button type="button" class="hw-button hw-upload-retry" data-variant="ghost" data-hw-retry aria-label="Try again: a.pdf">Try again</button><button type="button" class="hw-button hw-upload-remove" data-variant="ghost" data-hw-remove aria-label="Remove a.pdf">Remove</button></li></ul></div>`;
  it('[ful-events] reports through hw:change with {removed} or {retried} beside the options', () => {
    document.body.innerHTML = markup(); const root = document.body.firstElementChild as HTMLElement, details: unknown[] = []; root.addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
    const controller = createFileUploadList(root, { label: 'Your documents' }); root.querySelector<HTMLElement>('[data-hw-retry]')!.click(); root.querySelector<HTMLElement>('[data-hw-remove]')!.click(); expect(details).toEqual([{ retried: 'a' }, { removed: 'a' }]); expect(root.querySelector('ul')!.getAttribute('aria-label')).toBe('Your documents'); controller.destroy();
  });
  it('[ful-cleanup] restores the authored markup, and a list without a name warns once', () => {
    document.body.innerHTML = markup(); const root = document.body.firstElementChild as HTMLElement, before = root.outerHTML, removed = vi.fn(); const controller = createFileUploadList(root, { onRemove: removed }); expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain('"label"');
    controller.destroy(); expect(root.outerHTML).toBe(before); root.querySelector<HTMLElement>('[data-hw-remove]')!.click(); expect(removed).not.toHaveBeenCalled();
  });
});
it('core ships no upload copy and no labels object', () => { expect('fileUploadLabels' in core).toBe(false); });
