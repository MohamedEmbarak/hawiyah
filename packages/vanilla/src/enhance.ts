import { observeFieldValue, type FieldValueElement, type HawiyahSettings } from '@hawiyah/core';
import { createCleanup, observeReadonlyChoice, undoOnError } from '@hawiyah/core/internal';
import { markFailedSubmission } from './failed-submission.js';
import { provideSettings } from './provider.js';

export interface Controller { destroy(): void }
type Factories = Record<string, (element: never, options?: never) => Controller>;

/** The texts, the language and the calendar are for every controller in the root. A value that is not given stays that of the
 * `enhance` around it. A later `enhance` on the same root with other values updates the controllers in place, so that a
 * dialog stays open. */
export interface EnhanceOptions extends HawiyahSettings {
  /** Called for each element whose controller cannot start, with the name of its hook. The element stays as it was written
   * and all others start. Also called for one that runs and cannot take the texts, the language or the calendar of this
   * `enhance`. Without this option the error goes to the console. When the callback throws while `enhance` runs,
   * everything is released and `enhance` throws that error, which suits a test. */
  onError?: (error: unknown, context: { element: HTMLElement; name: string }) => void;
  /** True also starts the hooks in content that a script adds inside the root later, and releases those in content that it
   * removes. An element that only moves keeps its controller. The content comes as it was written, not as a copy of a page
   * whose controllers run. Never on a tree of React, Vue or Angular. */
  observe?: boolean;
}

/** The controllers that run, one for each element however many calls hold it. */
const registry = new WeakMap<Element, { name: string; controller: Controller; references: number }>();
/** The elements whose controller could not start. */
const refused = new WeakSet<Element>();
/** What a group of choices answers for. Any other control inside it, such as a text field for another answer, is not its own. */
const choices: Record<string, string> = { 'checkbox-group': 'input[type="checkbox"]', 'radio-group': 'input[type="radio"]' };
/** What enhance() adds to native controls, one line for each helper. */
const controls: [selector: string, observe: (control: never, ownValidity: string) => { destroy(): void } | undefined][] = [
  ['.hw-input, .hw-textarea, .hw-select', (control: FieldValueElement) => observeFieldValue(control)],
  ['.hw-checkbox, .hw-radio, .hw-switch', (control: HTMLInputElement) => observeReadonlyChoice(control)],
  ['.hw-input, .hw-textarea, .hw-select, .hw-checkbox, .hw-radio, .hw-switch, .hw-slider', (control: HTMLElement, ownValidity: string) => {
    for (let owner = control.closest<HTMLElement>(ownValidity); owner; owner = owner.parentElement?.closest<HTMLElement>(ownValidity) ?? null)
      if (!refused.has(owner) && control.matches(choices[owner.dataset.hw!] ?? '*')) return;
    return markFailedSubmission(control);
  }],
];

function find(part: ParentNode, selector: string): HTMLElement[] {
  const found = [...part.querySelectorAll<HTMLElement>(selector)];
  if ('matches' in part && (part as HTMLElement).matches(selector)) found.unshift(part as HTMLElement);
  return found;
}

/** Holds the controller of an element, which starts it when it does not run yet. Returns the release of this hold. */
function hold(element: HTMLElement, name: string, factory: Factories[string]): () => void {
  let entry = registry.get(element);
  if (!entry) {
    try { entry = { name, controller: undoOnError(() => factory(element as never)), references: 0 }; } catch (error) { refused.add(element); throw error; }
    refused.delete(element); registry.set(element, entry);
  }
  const held = entry; held.references++;
  return () => { if (--held.references === 0) { registry.delete(element); held.controller.destroy(); } };
}

/** The controller that runs on an element for a hook. */
export function runningController(element: Element, name: string): Controller | undefined {
  const entry = registry.get(element);
  return entry?.name === name ? entry.controller : undefined;
}

/** `enhance` of index.ts, with its table of the hooks. */
export function enhanceWith(factories: Factories, ownValidity: readonly string[], root?: ParentNode, options: EnhanceOptions = {}): () => void {
  const target = root ?? (typeof document === 'undefined' ? undefined : document);
  if (!target) return () => {};
  const page = target.ownerDocument ?? target as Document, view = page.defaultView;
  const Observer = options.observe ? view?.MutationObserver : undefined;
  const scope = createCleanup(), ownValiditySelector = ownValidity.map(name => `[data-hw="${name}"]`).join(', ');
  // What this call holds, by element, so that content which is removed can be released on its own.
  const started = new Map<Element, () => void>(), observed = new Map<Element, () => void>();
  const orLog = (what: string): NonNullable<EnhanceOptions['onError']> => options.onError ?? ((error, { element, name }) => console.error(`Hawiyah: data-hw="${name}" ${what}`, element, error));
  const report = orLog('could not start, so the element stays as it was written.');
  /** While the parser writes the page, an element that nothing follows can still get children. An observed one starts later. */
  const unfinished = (element: Element) => {
    if (!Observer || page.readyState !== 'loading') return false;
    let node: Node | null = element;
    while (node && !node.nextSibling) { node = node.parentNode; if (node === page) return true; }
    return false;
  };
  /** Starts everything in a part of the page that this call does not hold yet. */
  const start = (part: ParentNode, thrown: (error: unknown) => void) => {
    for (const element of find(part, '[data-hw]')) {
      const name = element.dataset.hw!;
      if (!Object.hasOwn(factories, name) || started.has(element) || unfinished(element)) continue;
      try { started.set(element, scope.add(hold(element, name, factories[name]!))); } catch (error) {
        try { report(error, { element, name }); } catch (failure) { thrown(failure); }
      }
    }
    // After the controllers, because they can write native controls of their own.
    const added = new Map<Element, { destroy(): void }[]>();
    for (const [selector, observe] of controls) for (const control of find(part, selector)) {
      const observer = observed.has(control) ? undefined : observe(control as never, ownValiditySelector);
      if (observer) added.set(control, [...added.get(control) ?? [], observer]);
    }
    for (const [control, observers] of added) observed.set(control, scope.add(() => observers.forEach(observer => observer.destroy())));
  };
  try {
    // First, so that every controller reads them when it starts and they go after the last one has ended.
    provideSettings(scope, target, options, orLog('could not take the texts, the language or the calendar of enhance().'));
    start(target, error => { throw error; });
  } catch (error) {
    try { scope.destroy(); } catch { /* The error of the callback is the one to pass on. */ }
    throw error;
  }
  if (view && Observer) {
    // Later there is no caller to stop: one mistake keeps nothing else from starting or ending, and is thrown at the end.
    const later = (step: (thrown: (error: unknown) => void) => void) => {
      const errors: unknown[] = []; step(error => errors.push(error));
      if (errors.length) throw errors[0];
    };
    const releaseRemoved = (thrown: (error: unknown) => void) => {
      for (const held of [observed, started]) for (const [element, release] of [...held].reverse()) if (!target.contains(element)) {
        held.delete(element); try { release(); } catch (error) { thrown(error); }
      }
    };
    let timer: number | undefined;
    const observer = new Observer(records => later(thrown => {
      // After the task, because an element that moves is removed first.
      if (records.some(({ removedNodes }) => removedNodes.length)) timer ??= view.setTimeout(() => { timer = undefined; later(releaseRemoved); });
      for (const { addedNodes } of records) for (const node of addedNodes) if (node.nodeType === 1 && target.contains(node)) start(node as Element, thrown);
    }));
    scope.add(() => { observer.disconnect(); view.clearTimeout(timer); });
    const watch = () => observer.observe(target, { childList: true, subtree: true });
    if (page.readyState !== 'loading') watch();
    else scope.listen(page, 'DOMContentLoaded', () => later(thrown => { watch(); releaseRemoved(thrown); start(target, thrown); }));
  }
  return () => scope.destroy();
}
