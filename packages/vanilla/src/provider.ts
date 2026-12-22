// What `enhance` was given for a part of the page: its texts, its language and its calendar. They stay with the root,
// never with this module, and a controller reads them from its own root upwards, so the nearest `enhance` counts.
import type { HawiyahSettings } from '@hawiyah/core';
import { inheritSettings } from '@hawiyah/core/internal';
import type { CleanupScope } from '@hawiyah/core/internal';

/** What `enhance` gives to every controller in its root. A value it does not get stays that of the `enhance` around it.
 * A later `enhance` on the same root with other values updates the controllers in place, so that a dialog stays open. */
export interface EnhanceOptions extends HawiyahSettings {}

/** The settings of each root, the latest first. */
const given = new WeakMap<Node, readonly HawiyahSettings[]>();
/** The controllers on each root: the key of the component in `texts.components`, and what writes its texts again. */
const controllers = new WeakMap<Element, readonly { component: string; update: () => void }[]>();

/** The settings for a node: each value comes from the nearest `enhance` that has it. */
export function settingsOf(node: Node): HawiyahSettings | undefined {
  let settings: HawiyahSettings | undefined;
  for (let holder: Node | null | undefined = node; holder; holder = holder.parentNode ?? (holder as Partial<ShadowRoot>).host)
    for (const outer of given.get(holder) ?? []) settings = inheritSettings(outer, settings ?? {});
  return settings;
}

/** The component of an element, as `texts.components` calls it: the controller on it or around it, else the `data-hw` of the markup, where `date-picker` is DatePicker. */
export function componentOf(element: Element): string {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const component = controllers.get(node)?.at(-1)?.component ?? node.getAttribute('data-hw')?.replace(/(?:^|-)([a-z])/g, (_, letter: string) => letter.toUpperCase());
    if (component) return component;
  }
  return '';
}

/** Tells that `root` is a `component`, and calls `update` when an `enhance` around it brings other texts, another language
 * or another calendar. The function it returns runs a step now, and again before each `update`: for a text that is written
 * once, beside `render`. */
export function bindSettings(scope: CleanupScope, root: Element, component: string, update: () => void = () => {}): (step: () => void) => void {
  const steps: (() => void)[] = [];
  const controller = { component, update() { if (scope.destroyed) return; for (const step of steps) step(); update(); } };
  controllers.set(root, [...controllers.get(root) ?? [], controller]);
  scope.add(() => { controllers.set(root, controllers.get(root)!.filter(other => other !== controller)); });
  return step => { steps.push(step); step(); };
}

/** Holds the options of an `enhance` for its root and updates the controllers that are already there. Returns what takes them back. */
export function provideSettings(target: ParentNode, { texts, locale, calendar }: EnhanceOptions): () => void {
  if (texts === undefined && locale === undefined && calendar === undefined) return () => {};
  const own: HawiyahSettings = { texts, locale, calendar };
  // The elements of a fragment leave it for the page, so they hold the settings themselves.
  const holders = target.nodeType === 11 && !('host' in target) ? [...target.children] : [target];
  const change = (edit: (settings: readonly HawiyahSettings[]) => readonly HawiyahSettings[]) => {
    for (const holder of holders) {
      const before = settingsOf(holder); given.set(holder, edit(given.get(holder) ?? [])); const after = settingsOf(holder);
      if (before?.texts === after?.texts && before?.locale === after?.locale && before?.calendar === after?.calendar) continue;
      for (const element of [holder as Element, ...holder.querySelectorAll('*')]) for (const { update } of controllers.get(element) ?? []) update();
    }
  };
  change(settings => [own, ...settings]);
  return () => change(settings => settings.filter(other => other !== own));
}
